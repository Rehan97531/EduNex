import { createHash } from 'node:crypto';
import { duplicate, now } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { discoverYouTubeVideos, youtubeConfigured } from './youtube.js';
import {courseSearchTopic} from '../shared/video-search.js';
import { searchVideoCatalog } from './youtube-catalog.js';

import { courseReadDb } from './tenancy/route-context.js';
import { guardLegacyCourse } from './tenancy/legacy-boundary.js';
const collection = () => db('lessonVideoRecommendations');
const hour = 3600000;

function contextFor(course, lesson) {
  const section = course.sections.find(item => item.lessons.some(entry => entry._id === lesson._id))?.title || '';
  const courseTopic = courseSearchTopic(course.title);
  const source = [course.description, lesson.content].join(' ').toLowerCase();
  const tags = (course.tags || []).filter(tag => tag && source.includes(tag.toLowerCase()));
  const ignored = new Set(['course', 'lesson', 'example', 'examples', 'using', 'through', 'with', 'this', 'these', 'that', 'your', 'from', 'when']);
  const counts = new Map();
  for (const term of (lesson.content || '').slice(0, 8000).toLowerCase().match(/[\p{L}][\p{L}\p{N}_.-]{3,30}/gu) || []) {
    if (!ignored.has(term)) counts.set(term, (counts.get(term) || 0) + 1);
  }
  const repeated = [...counts].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([term]) => term);
  const signals = [...tags, ...repeated].slice(0, 3);
  const words = [...new Set([courseTopic, lesson.title, ...signals].filter(Boolean))];
  const version = createHash('sha256').update(JSON.stringify([course.title, course.description, section,
    course.tags, course.language, lesson.title, lesson.content, lesson.youtubeId, ...(course.preferredYouTubeChannel?[course.preferredYouTubeChannel.id]:[])])).digest('hex');
  return { courseTopic, query: words.join(' ').slice(0, 200), version };
}

export async function queueCourseVideos(course) {
  await guardLegacyCourse(course._id);
  const lessons = course.sections.flatMap(section => section.lessons).filter(lesson => lesson.type !== 'quiz');
  if (course.status === 'archived') return;
  const existing = await collection().find({ courseId: course._id }, { projection: { lessonId: 1, version: 1 } }).toArray();
  const versions = new Map(existing.map(job => [job.lessonId, job.version]));
  await Promise.all(lessons.filter(lesson => versions.get(lesson._id) !== contextFor(course, lesson).version)
    .map(lesson => queueLesson(course, lesson)));
  await collection().deleteMany({ courseId: course._id, lessonId: { $nin: lessons.map(lesson => lesson._id) },
    courseUpdatedAt: { $lte: course.updatedAt || course.createdAt } });
}

async function queueLesson(course, lesson) {
  const { version } = contextFor(course, lesson);
  const _id = course._id + ':' + lesson._id;
  const updatedAt = course.updatedAt || course.createdAt || new Date(0);
  try {
    await collection().updateOne({ _id, version: { $ne: version }, courseUpdatedAt: { $lte: updatedAt } }, {
      $set: {
        courseId: course._id, lessonId: lesson._id, version, courseUpdatedAt: updatedAt, nextAttemptAt: now(),
        expiresAt: new Date(Date.now() + 28 * 24 * hour),
      }, $unset: { items: '', fetchedAt: '', errorCode:'', leaseUntil:'', lastUserAttemptAt:'', refreshRequested:'' },
    }, { upsert: true });
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
}

export async function seedVerifiedLessonRecommendations(course, media) {
  const byLesson = new Map(media.map(entry => [entry.lessonId, entry.candidates]));
  const lessons = course.sections.flatMap(section => section.lessons);
  for (const lesson of lessons) {
    const candidates = byLesson.get(lesson._id) || [];
    const items = candidates.filter(item => item.availability === 'verified-public-embeddable' && item.video.id !== lesson.youtubeId)
      .map(item => item.video);
    if (!items.length || lesson.type === 'quiz') continue;
    await queueLesson(course, lesson);
    const { version } = contextFor(course, lesson);
    const nowAt = now();
    await collection().updateOne({ _id: course._id + ':' + lesson._id, version, items: { $exists: false }, leaseUntil: { $exists: false } }, {
      $set: { items, fetchedAt: nowAt, nextAttemptAt: new Date(+nowAt + 7 * 24 * hour), expiresAt: new Date(+nowAt + 28 * 24 * hour) },
      $unset: { errorCode: '', failedAt: '' },
    });
  }
}

export async function lessonRecommendations(course, lesson, refresh = false, userId) {
  if (lesson.type === 'quiz') return { source: 'catalog', items: [] };
  const context = contextFor(course, lesson);
  await queueLesson(course, lesson);
  const filter = { _id: course._id + ':' + lesson._id, version: context.version };
  if (refresh) await collection().updateOne(filter, { $set: { nextAttemptAt: now(), refreshRequested:true } });
  if(userId)await requestLessonDiscovery(course,lesson,userId,refresh);
  const saved = await collection().findOne(filter);
  const decisions = await db('courseVideoAssignments').find({ courseId: course._id, lessonId: lesson._id }).limit(100).toArray();
  const items = visibleRecommendations(course, lesson, saved, decisions);
  return {
    source: saved?.items?.length ? 'youtube' : 'catalog', items,
    ...(saved?.fetchedAt && { fetchedAt: saved.fetchedAt }),
    refreshing: youtubeConfigured() && !saved?.errorCode && (!saved?.fetchedAt || Boolean(saved?.refreshRequested)),
    status:videoAvailability(saved,items.length), count:items.length,
    ...(saved?.message && {message:saved.message}),
    ...(saved?.errorCode && {errorCode:saved.errorCode,retryAt:saved.nextAttemptAt}),
  };
}

function visibleRecommendations(course, lesson, saved, decisions) {
  const topic = contextFor(course, lesson).courseTopic;
  const catalog = searchVideoCatalog(lesson.title, '', topic);
  if (catalog.length < 2) catalog.push(...searchVideoCatalog(lesson.title, '', topic, { related: true }));
  const excluded = new Set([lesson.youtubeId, ...decisions.filter(item => item.status !== 'approved').map(item => item.video.id)]);
  const approved = decisions.filter(item => item.status === 'approved').map(item => item.video);
  const items = [];
  for (const video of [...approved, ...(saved?.items || []), ...catalog]) {
    if (excluded.has(video.id)) continue;
    excluded.add(video.id);
    items.push(video);
    if (items.length === 12) break;
  }
  return items;
}

export async function lessonVideoStates(course) {
  const cached=await courseReadDb(course,'lessonVideoRecommendations').find({courseId:course._id}).toArray();
  const byId=new Map(cached.map(item=>[item.lessonId,item]));
  return new Map(course.sections.flatMap(section=>section.lessons).filter(lesson=>lesson.type!=='quiz')
    .map(lesson=>{const saved=byId.get(lesson._id);return [lesson._id,videoAvailability(saved?.version===contextFor(course,lesson).version?saved:null)];}));
}
export async function lessonVideoCounts(course) {
  const [cached, assignments] = await Promise.all([
    courseReadDb(course,'lessonVideoRecommendations').find({ courseId: course._id }, { projection: { lessonId: 1, version: 1, items: 1, errorCode:1, fetchedAt:1, refreshRequested:1 } }).toArray(),
    courseReadDb(course,'courseVideoAssignments').find({ courseId: course._id }, { projection: { lessonId: 1, video: 1, status: 1 } }).toArray(),
  ]);
  const byId = new Map(cached.map(item => [item.lessonId, item]));
  const assigned = Map.groupBy(assignments, item => item.lessonId);
  return new Map(course.sections.flatMap(section => section.lessons).map(lesson => {
    if (lesson.type === 'quiz') return [lesson._id, 0];
    const decisions = assigned.get(lesson._id) || [];
    const saved = byId.get(lesson._id);
    const valid = saved?.version === contextFor(course, lesson).version ? saved : null;
    const official = new Set([lesson.youtubeId, ...decisions.filter(item => item.status === 'official').map(item => item.video.id)].filter(Boolean));
    const uploaded = Number(lesson.type === 'video' && Boolean(lesson.fileId));
    return [lesson._id, official.size + uploaded + visibleRecommendations(course, lesson, valid, decisions).length];
  }));
}

export async function primePublishedVideoDiscovery() {
  if (!youtubeConfigured()) return;
  for await (const course of db('courses').find({ status: 'published' })) await queueCourseVideos(course);
}
const activeSearches=new Map();
export function videoAvailability(saved, count=0) {
  if(count>0)return 'available';
  if(!youtubeConfigured())return 'configuration_required';
  if(saved?.errorCode==='configuration_required')return 'configuration_required';
  if(saved?.errorCode)return 'search_failed';
  if(saved?.fetchedAt && !saved?.refreshRequested)return 'no_matches';
  return 'searching';
}
async function discoverLessonJob(job, userId) {
  const course=await db('courses').findOne({_id:job.courseId,status:{$ne:'archived'}});
  const lesson=course?.sections.flatMap(section=>section.lessons).find(item=>item._id===job.lessonId&&item.type!=='quiz');
  const filter={_id:job._id,version:job.version,leaseUntil:job.leaseUntil};
  if(!lesson){await collection().deleteOne(filter);return;}
  const context=contextFor(course,lesson);
  if(context.version!==job.version){await queueLesson(course,lesson);return;}
  try {
    const result=await discoverYouTubeVideos({q:context.query,channelId:course.preferredYouTubeChannel?.id,
      userId,language:({English:'en',Urdu:'ur',Hindi:'hi'})[course.language],
      limit:12,strict:true,maxAttempts:course.preferredYouTubeChannel?4:userId==='lesson-discovery'?2:3});
    const fetchedAt=now();
    await collection().updateOne(filter,{$set:{items:result.items.filter(video=>video.id!==lesson.youtubeId),
      fetchedAt,queryUsed:result.queryUsed,channelFallback:!!result.channelFallback,message:result.message||'',refreshRequested:false,
      nextAttemptAt:new Date(Date.now()+(result.items.length?7*24*hour:6*hour)),
      expiresAt:new Date(Date.now()+28*24*hour)},
      $unset:{errorCode:'',leaseUntil:''}});
  }catch(error){
    const errorCode=error.status===503?'configuration_required':error.status===429?'quota_limited':'search_failed';
    await collection().updateOne(filter,{$set:{errorCode,failedAt:now(),
      nextAttemptAt:new Date(Date.now()+(error.status===429?2:0.25)*hour)},$unset:{leaseUntil:''}});
    if(![429,502,503].includes(error.status))throw error;
  }
}
export async function requestLessonDiscovery(course,lesson,userId,force=false) {
  if(!userId||!youtubeConfigured()||lesson.type==='quiz')return;
  const key=course._id+':'+lesson._id;
  if(activeSearches.has(key))return activeSearches.get(key);
  const run=(async()=>{
    await queueLesson(course,lesson);
    const filter={_id:key,version:contextFor(course,lesson).version};
    const current=await collection().findOne(filter);
    if(!force&&current?.fetchedAt&&current.nextAttemptAt>now()&&!current.errorCode&&!current.refreshRequested)return;
    // An authenticated learner may request an unfinished topic without waiting behind the background queue.
    // A shared lease and cooldown prevent polling or several tabs from repeating the provider request.
    const at=now();
    const job=await collection().findOneAndUpdate({...filter,
      $and:[{$or:[{leaseUntil:{$exists:false}},{leaseUntil:{$lte:at}}]},
        {$or:[{lastUserAttemptAt:{$exists:false}},{lastUserAttemptAt:{$lte:new Date(Date.now()-60000)}}]}]},
      {$set:{leaseUntil:new Date(Date.now()+120000),lastUserAttemptAt:at}},{returnDocument:'after'});
    if(job)await discoverLessonJob(job,userId);
  })();
  activeSearches.set(key,run);
  try{await run;}finally{activeSearches.delete(key);}
}
export async function runVideoDiscoveryBatch(count=2) {
  if(!youtubeConfigured())return;
  for(let index=0;index<count;index++){
    const at=now();
    const job=await collection().findOneAndUpdate({nextAttemptAt:{$lte:at},
      $or:[{leaseUntil:{$exists:false}},{leaseUntil:{$lte:at}}]},
      {$set:{leaseUntil:new Date(Date.now()+120000)}},{sort:{nextAttemptAt:1},returnDocument:'after'});
    if(!job)return;
    await discoverLessonJob(job,'lesson-discovery');
    const saved=await collection().findOne({_id:job._id});
    if(saved?.errorCode==='quota_limited')return;
  }
}
