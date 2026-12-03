import {Router} from 'express';
import {role} from './auth.js';
import {activeEnrollment,assert,db,now,optional,string} from './db.js';
import {access} from './learning.js';
import {getPublicYouTubeVideo} from './youtube.js';
import {courseMaterials} from './tutor-context.js';
import {askTutorProvider,consumeLearningAI,selectTutorProvider,tutorProviders} from './ai-providers.js';

export const videoTutor=Router();
const modes=['ask','explain','examples','summary','practice'];
videoTutor.post('/youtube/videos/:id/tutor',role('student'),async(req,res)=>{
  const userId=req.user._id;
  const question=string(req.body.question,1800,3);
  const context=optional(req.body.context,2400);
  const mode=req.body.mode || 'ask';
  const language=req.body.language || 'en';
  assert(modes.includes(mode) && ['en','hi','ur'].includes(language),400,'Choose a supported Tutor action and language.');
  const history=req.body.history ?? [];
  assert(Array.isArray(history) && history.length<=4,400,'The conversation history is too long.');
  const turns=history.map(turn=>({question:string(turn?.question,600),answer:string(turn?.answer,1000)}));
  const exam=await db('enrollments').findOne({userId,...activeEnrollment(),attempts:{$elemMatch:{
    submittedAt:{$exists:false},$or:[{expiresAt:{$exists:false}},{expiresAt:null},{expiresAt:{$gt:now()}}],
  }}},{projection:{_id:1}});
  assert(!exam,409,'Finish your active course quiz before using the Tutor.');
  const platform=await db('settings').findOne({_id:'platform'});
  const configured=tutorProviders().filter(item=>item.configured);
  const candidates=[platform?.aiProvider,'groq',...configured.map(item=>item.id)].filter((item,index,list)=>item && list.indexOf(item)===index && configured.some(provider=>provider.id===item));
  const provider=req.body.provider ? selectTutorProvider(req.body.provider,platform?.aiProvider) : candidates[0];
  assert(provider && provider!=='reference',503,'An administrator must configure an AI provider.');
  const courseId=optional(req.body.courseId,60);
  const lessonId=optional(req.body.lessonId,60);
  assert(!lessonId||courseId,400,'Choose a course for the lesson context.');
  const scope=courseId?await access({...req,params:{courseId,lessonId}}):null;
  const video=await getPublicYouTubeVideo(req.params.id,userId);
  assert(video,404,'This video metadata is unavailable.');
  await consumeLearningAI(userId,platform);
  const lesson=scope?.lesson;
  const selected=lesson && lesson.type!=='quiz' ? [{lesson,section:scope.course.sections.find(section=>section.lessons.some(item=>item._id===lesson._id))?.title}] : [];
  const sources=selected.length?await courseMaterials(scope.course,selected,req.body.includeDocument===true && candidates.some(name=>['openai','anthropic'].includes(name))):[];
  const input={question,mode,history:turns,courseTitle:scope?.course.title,lessonTitle:lesson?.title,
    support:{video:{title:video.title,channel:video.channel,description:video.description},studentContext:context,requestedLanguage:language,
      sourceLimit:'The available video information is metadata only. Student excerpts are unverified input. Explain the topic and cite any authorized lesson text. State that the full video or transcript was not available. Do not claim to have watched it or invent timestamps.'}};
  let answer, materials=[];
  for(const choice of req.body.provider?[provider]:candidates) {
    materials=choice==='groq'?sources.filter(item=>item.text).map(({file,...item})=>item):sources;
    try { answer=await askTutorProvider(choice,{...input,materials}); break; }
    catch(error) { if(req.body.provider || ![429,502,503].includes(error.status) || choice===candidates.at(-1)) throw error; }
  }
  res.json({...answer,source:'Video metadata'+(materials.length?' and authorized course materials':'')});
});
