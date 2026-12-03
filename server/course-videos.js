import { Router } from 'express';
import { role } from './auth.js';
import {staffCourses} from './instructor-courses.js';
import { assert, audit, now, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { access } from './learning.js';
import { getPublicYouTubeVideo,findChannels } from './youtube.js';
import {queueCourseVideos} from './video-recommendations.js';
import { catalogVideo } from './youtube-catalog.js';
import { parseYouTubeVideoId } from '../shared/youtube.js';

export const courseVideos = Router();
const base = '/courses/:courseId/lessons/:lessonId/videos';
const management = '/studio/:courseId/lessons/:lessonId/videos';
const records = () => db('courseVideoAssignments');

function classify(lesson, entries) {
  const official = entries.filter(item => item.status === 'official').map(item => item.video);
  if (lesson.youtubeId && !official.some(item => item.id === lesson.youtubeId)) {
    official.unshift(catalogVideo(lesson.youtubeId) || { id: lesson.youtubeId, title: lesson.title, channel: '', description: '' });
  }
  return { official, entries };
}

async function studioLesson(req) {
  const course = await db('courses').findOne({ _id: req.params.courseId, status: { $ne: 'archived' }, ...staffCourses(req.user) });
  const lesson = course?.sections.flatMap(section => section.lessons).find(item => item._id === req.params.lessonId);
  assert(lesson && lesson.type !== 'quiz', 404, 'Lesson not found.');
  return lesson;
}

async function assigned(courseId, lessonId) {
  return records().find({ courseId, lessonId }).sort({ position: 1, createdAt: 1, _id: 1 }).limit(100).toArray();
}

courseVideos.get(base, async (req, res) => {
  const { course, lesson } = await access(req, true);
  const { official } = classify(lesson, await assigned(course._id, lesson._id));
  res.json({ official });
});

courseVideos.get('/studio/:courseId/video-overview', role('admin','instructor'), async (req, res) => {
  const course = await db('courses').findOne({ _id: req.params.courseId, status: { $ne: 'archived' }, ...staffCourses(req.user) });
  assert(course, 404, 'Course not found.');
  const decisions = Map.groupBy(await records().find({ courseId: course._id }).toArray(), item => item.lessonId);
  const sections = course.sections.map(section => ({ _id: section._id, title: section.title,
    lessons: section.lessons.filter(lesson => lesson.type !== 'quiz').map(lesson => {
      const entries = decisions.get(lesson._id) || [];
      const official = classify(lesson, entries).official.length + Number(lesson.type === 'video' && !!lesson.fileId);
      return {
        _id: lesson._id, title: lesson.title, official, assigned: official + entries.filter(item => item.status === 'approved').length,
        rejected: entries.filter(item => item.status === 'rejected').length, updatedAt: entries.length
          ? new Date(Math.max(...entries.map(item => item.updatedAt.getTime()))) : course.updatedAt,
      };
    }),
  }));
  res.json({ title: course.title, sections, preferredChannel:course.preferredYouTubeChannel||null });
});

courseVideos.put('/studio/:courseId/discovery-settings',role('admin','instructor'),async(req,res)=>{
  await throttle('studio-discovery-settings:'+req.user._id,10,60000);
  const course=await db('courses').findOne({_id:req.params.courseId,status:{$ne:'archived'},...staffCourses(req.user)});
  assert(course,404,'Course not found.');
  const channelId=req.body.channelId;
  assert(channelId===''||(typeof channelId==='string'&&/^UC[A-Za-z0-9_-]{22}$/.test(channelId)),400,'Select an actual YouTube channel.');
  const channel=channelId?(await findChannels(channelId,req.user._id)).find(item=>item.id===channelId):null;
  assert(!channelId||channel,400,'This YouTube channel is unavailable.');
  const preferred=channel?{id:channel.id,title:channel.title}:null;
  const updatedAt=now();
  const updated=await db('courses').findOneAndUpdate({_id:course._id,updatedAt:course.updatedAt},{$set:{updatedAt,...(preferred&&{preferredYouTubeChannel:preferred})},...(!preferred&&{$unset:{preferredYouTubeChannel:''}})},{returnDocument:'after'});
  assert(updated,409,'The course changed. Reload and try again.');
  await queueCourseVideos(updated);
  await audit(req.user._id,'course.discovery_settings_updated',course._id,{channelId});
  res.json({preferredChannel:preferred});
});
courseVideos.get(management, role('admin','instructor'), async (req, res) => {
  const lesson = await studioLesson(req);
  res.json(classify(lesson, await assigned(req.params.courseId, lesson._id)));
});

courseVideos.put(management, role('admin','instructor'), async (req, res) => {
  const lesson = await studioLesson(req);
  await throttle('studio-video:' + req.user._id, 20, 60000);
  const { videos, status, replaceId } = req.body;
  assert(replaceId === undefined || parseYouTubeVideoId(replaceId) === replaceId, 400, 'Choose a valid replacement target.');
  assert(['official', 'approved', 'rejected'].includes(status), 400, 'Choose a video decision.');
  assert(Array.isArray(videos) && videos.length > 0 && videos.length <= 8, 400, 'Choose up to eight videos.');
  const ids = [...new Set(videos.map(value => parseYouTubeVideoId(string(value, 400))))];
  assert(!ids.includes(''), 400, 'Enter YouTube video IDs or links.');
  const courseId = req.params.courseId;
  const lessonId = lesson._id;
  const existing = await assigned(courseId, lessonId);
  if (replaceId) assert(existing.some(item => item.video.id === replaceId) && !ids.includes(replaceId)
    && status !== 'rejected', 400, 'Choose a different video to replace the existing assignment.');
  assert(existing.length + ids.filter(id => !existing.some(item => item.video.id === id)).length <= 100, 409, 'Remove an older video assignment first.');
  const batch = await Promise.all(ids.map(async id => {
    const known = existing.find(item => item.video.id === id)?.video;
    const cached = (await db('lessonVideoRecommendations').findOne({ courseId, lessonId }, { projection: { items: 1 } }))?.items?.find(item => item.id === id);
    const video = known || cached || (status === 'rejected' ? { id, title: 'YouTube video' } : await getPublicYouTubeVideo(id, req.user._id));
    assert(video, 400, 'Choose a public video that allows embedding. Checking other links requires the YouTube API key.');
    return video;
  }));
  const updatedAt = now();
  const operations = batch.map((video,index) => ({ updateOne: {
    filter: { _id: courseId + ':' + lessonId + ':' + video.id },
    update: { $set: { courseId, lessonId, video, status, position:existing.find(item=>item.video.id===video.id)?.position ?? existing.length+index, updatedAt, addedBy: req.user._id }, $setOnInsert: { createdAt: updatedAt } },
    upsert: true,
  } }));
  if (replaceId) operations.push({ deleteOne: { filter: { _id: courseId + ':' + lessonId + ':' + replaceId } } });
  await records().bulkWrite(operations);
  await audit(req.user._id, 'course.video_assignments_updated', courseId, { lessonId, videos: ids, status });
  res.json(classify(lesson, await assigned(courseId, lessonId)));
});

courseVideos.put(management+'/order',role('admin','instructor'),async(req,res)=>{
  const lesson=await studioLesson(req);
  await throttle('studio-video:'+req.user._id,20,60000);
  const entries=await assigned(req.params.courseId,lesson._id);
  const ids=req.body.videoIds;
  assert(Array.isArray(ids)&&ids.length===entries.length&&new Set(ids).size===ids.length&&ids.every(id=>entries.some(item=>item.video.id===id)),400,'Submit each assigned video exactly once.');
  if(ids.length)await records().bulkWrite(ids.map((id,position)=>({updateOne:{filter:{_id:req.params.courseId+':'+lesson._id+':'+id},update:{$set:{position,updatedAt:now()}}}})));
  await audit(req.user._id,'course.videos_reordered',req.params.courseId,{lessonId:lesson._id});
  res.json(classify(lesson,await assigned(req.params.courseId,lesson._id)));
});
courseVideos.delete(management + '/:videoId', role('admin','instructor'), async (req, res) => {
  const lesson = await studioLesson(req);
  const { courseId, videoId } = req.params;
  assert(parseYouTubeVideoId(videoId) === videoId, 400, 'Choose a valid YouTube video.');
  await records().deleteOne({ _id: courseId + ':' + lesson._id + ':' + videoId });
  await audit(req.user._id, 'course.video_assignment_removed', courseId, { lessonId: lesson._id, videoId });
  res.json(classify(lesson, await assigned(courseId, lesson._id)));
});
