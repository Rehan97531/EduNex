import {assert} from '../db.js';
export function canonicalId(value,{max=60,compound=false,video=false,job=false}={}){
 assert(typeof value==='string'&&value.length>0&&value.length<=max,400,'Invalid identifier.');
 const valid=compound?/^[A-Za-z0-9_-]+:(?:notes|assignments|file)$/.test(value):video?/^[A-Za-z0-9_-]{11}$/.test(value):job?/^[a-f0-9]{64}$/.test(value):/^[A-Za-z0-9_-]+$/.test(value);
 assert(valid,400,'Invalid identifier.');return value;
}
export function canonicalApiPath(req,res,next){
 const path=req.url.split('?')[0];
 for(const raw of path.split('/')){
  if(!raw)continue;
  let value;try{value=decodeURIComponent(raw);}catch{assert(false,400,'Invalid encoded path.');}
  // Unreserved ID characters must be literal. Keep encoded colon for existing download IDs.
  assert(!/%(?!3[aA])/i.test(raw)&&!/[\\/\x00-\x20\x7f%]/.test(value)&&!['.','..'].includes(value),400,'Noncanonical API path.');
 }
 next();
}
export function guardRouteIds(router){
 for(const name of ['courseId','lessonId','attemptId','messageId','conversationId','playlistId','videoId','code','id','jobId'])router.param(name,(req,res,next,value)=>{
  const route=String(req.route?.path||'');
  const compound=name==='id'&&route.includes('/downloads');
  const video=name==='videoId'||name==='id'&&route.startsWith('/youtube/videos/');
  req.params[name]=canonicalId(value,{max:compound?100:name==='id'||name==='jobId'?64:60,compound,video,job:name==='jobId'});next();
 });
 return router;
}
export function canonicalSelectors(req,res,next){
 for(const source of [req.body,req.query])for(const key of ['courseId','forCourseId','lessonId','userId','instructorId']){
  if(source&&Object.hasOwn(source,key)&&source[key]!=null&&source[key]!=='')canonicalId(source[key]);
 }
 next();
}
