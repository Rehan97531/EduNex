import {Router} from 'express';
import {role} from './auth.js';
import { activeEnrollment, assert, now, optional, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import {createHash} from 'node:crypto';
import {askTutorProvider,consumeLearningAI,selectTutorProvider} from './ai-providers.js';

export const additionalLearning=Router();
additionalLearning.use('/student/additional-learning',role('student'));
const route='/student/additional-learning';
const records=()=>db('studentAdditionalLearning');
const normalized=value=>value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export function learningRecordId(userId,courseId,topic) {
  return createHash('sha256').update(JSON.stringify([userId,courseId,normalized(topic)])).digest('hex');
}
async function owned(req) {
  const item=await records().findOne({_id:string(req.params.id,64),userId:req.user._id});
  assert(item,404,'Learning topic not found.');
  return item;
}
additionalLearning.get(route,async(req,res)=>{
  const userId=req.user._id;
  await throttle('additional-list:'+userId,45,60000);
  const page=Number(req.query.page||1);
  assert(Number.isSafeInteger(page)&&page>=1&&page<=10000,400,'Choose a valid page.');
  const q=optional(req.query.q,100);
  const filter={userId,...(q&&{topicName:{$regex:q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}})};
  const [items,total]=await Promise.all([records().find(filter,{projection:{userId:0}}).sort({updatedAt:-1,_id:-1}).skip((page-1)*12).limit(12).toArray(),records().countDocuments(filter)]);
  res.json({items,total,page,pages:Math.max(1,Math.ceil(total/12))});
});
additionalLearning.post(route,async(req,res)=>{
  const userId=req.user._id;
  await throttle('additional-save:'+userId,30,60000);
  const topicName=string(req.body.topicName,200);
  const courseId=optional(req.body.courseId,60);
  const lessonId=optional(req.body.lessonId,60);
  let course;
  if(courseId) {
    const enrolled=await db('enrollments').findOne({userId,courseId,...activeEnrollment()},{projection:{_id:1}});
    course=await db('courses').findOne({_id:courseId,...(!enrolled&&{status:'published'})},{projection:{title:1,sections:1}});
    assert(course,404,'Course not found.');
  }
  const lesson=course?.sections.flatMap(section=>section.lessons).find(item=>item._id===lessonId&&item.type!=='quiz');
  const searchType=lesson&&normalized(lesson.title)===normalized(topicName)?'course_topic':'custom_topic';
  const language=optional(req.body.language,10),duration=optional(req.body.duration,10),channel=optional(req.body.channel,200);
  assert(!language||['en','hi','ur'].includes(language),400,'Choose a supported language.');
  assert(!duration||['short','medium','long'].includes(duration),400,'Choose a supported duration.');
  const _id=learningRecordId(userId,courseId,topicName),time=now();
  const item=await records().findOneAndUpdate({_id,userId},{$set:{topicName,courseId,courseTitle:course?.title||'',searchType,
    lessonId:searchType==='course_topic'?lesson._id:'',channel,language,duration,updatedAt:time},
    $inc:{searches:1},$setOnInsert:{createdAt:time,note:''}},{upsert:true,returnDocument:'after',projection:{userId:0}});
  res.status(201).json(item);
});
additionalLearning.get(route+'/:id',async(req,res)=>{
  const item=await owned(req);
  const videos=await db('studentVideos').find({userId:req.user._id,learningIds:item._id},{projection:{userId:0}}).sort({watchedAt:-1,savedAt:-1}).limit(60).toArray();
  const {videoSnapshots}=await import('./youtube.js');
  const snapshots=await videoSnapshots(videos.map(video=>video.videoId),req.user._id);
  const playlists=await db('videoPlaylists').find({userId:req.user._id,$or:[{learningId:item._id},{learningIds:item._id}]},{projection:{name:1}}).sort({updatedAt:-1}).limit(60).toArray();
  const {userId,...publicItem}=item;
  res.json({...publicItem,playlists,videos:videos.map(video=>({...video,video:snapshots.get(video.videoId)||video.video||{id:video.videoId,title:'YouTube video '+video.videoId}}))});
});
additionalLearning.patch(route+'/:id',async(req,res)=>{
  const item=await owned(req);
  await throttle('additional-note:'+req.user._id,30,60000);
  const note=optional(req.body.note,6000);
  await records().updateOne({_id:item._id,userId:req.user._id},{$set:{note,updatedAt:now()}});
  res.json({ok:true});
});
additionalLearning.post(route+'/:id/recommendations',async(req,res)=>{
  const item=await owned(req),platform=await db('settings').findOne({_id:'platform'});
  const provider=selectTutorProvider(req.body.provider,platform?.aiProvider);
  assert(provider!=='reference',503,'An administrator must enable an AI provider for topic suggestions.');
  assert(!await db('enrollments').findOne({userId:req.user._id,...activeEnrollment(),attempts:{$elemMatch:{submittedAt:{$exists:false},$or:[{expiresAt:{$exists:false}},{expiresAt:null},{expiresAt:{$gt:now()}}]}}},{projection:{_id:1}}),409,'Finish your active course quiz before requesting AI suggestions.');
  await consumeLearningAI(req.user._id,platform);
  const result=await askTutorProvider(provider,{question:'Create a learning guide for '+item.topicName+
    '. Include related topics, a beginner explanation, intermediate and advanced study directions, practical exercises, and YouTube channel names to explore. Label channel suggestions as AI suggestions. Provide no video titles, video IDs, or video links. Answer in '+({hi:'Hindi',ur:'Urdu'}[item.language]||'English')+'.',
    mode:'ask',materials:[],history:[],courseTitle:'Independent learning',support:{topic:item.topicName}});
  const suggestions={answer:result.answer,provider:result.provider,createdAt:now()};
  await records().updateOne({_id:item._id,userId:req.user._id},{$set:{suggestions}});
  res.json(suggestions);
});
