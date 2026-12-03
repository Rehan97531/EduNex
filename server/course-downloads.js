import {Router} from 'express';
import {role} from './auth.js';
import {access} from './learning.js';
import { assert, id, now, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import {makeZip} from './download-zip.js';

export const courseDownloads=Router();
import { courseReadDb, writeDownloadHistory } from './tenancy/route-context.js';
import { ownHistoryDb } from './tenancy/own-reads.js';
const base='/courses/:courseId/downloads';
const maxPackage=32*1024*1024;
const typeFor={notes:'text/plain',assignments:'text/plain'};
const allowedTypes=new Set(['application/pdf','application/zip','text/plain','image/png','image/jpeg','video/mp4','video/webm']);
const categories=new Set(['all','pdf','notes','assignments','resources','videos']);
const filename=(value,length=90)=>String(value).normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu,'_').replace(/^[ .]+|[ .]+$/g,'').slice(0,length)||'material';

async function manifest(req) {
  const {course}=await access(req);
  const ids=course.sections.flatMap(section=>section.lessons
    .filter(lesson=>lesson.fileId && (lesson.type!=='video' || (lesson.downloadAllowed===true && !lesson.youtubeId)))
    .map(lesson=>lesson.fileId));
  const assets=await courseReadDb(course,'assets').aggregate([
    {$match:{_id:{$in:[...new Set(ids)]},ownerId:course.ownerId}},
    {$project:{name:1,type:1,size:{$binarySize:'$bytes'}}},
  ]).toArray();
  const lookup=new Map(assets.map(item=>[item._id,item]));
  const items=course.sections.flatMap((section,index)=>section.lessons.flatMap((lesson,position)=>{
    const header={lessonId:lesson._id,section:section.title};
    const prefix=String(index+1).padStart(2,'0')+'-'+filename(section.title);
    const label=String(position+1).padStart(2,'0')+'-'+filename(lesson.title);
    const text=[['notes',lesson.type!=='quiz' && lesson.content],['assignments',lesson.challenge]].flatMap(([kind,content])=>{
      if (!content) return [];
      const name=label+'.txt';
      const bytes=Buffer.from(lesson.title+'\n\n'+content,'utf8');
      return [{...header,id:lesson._id+':'+kind,title:lesson.title,name,path:prefix+'/'+kind+'/'+name,kind,type:typeFor[kind],size:bytes.length,bytes}];
    });
    const asset=lookup.get(lesson.fileId);
    const isVideo=asset?.type?.startsWith('video/');
    if (asset && allowedTypes.has(asset.type) && asset.size>0 && (isVideo ? lesson.downloadAllowed===true && !lesson.youtubeId : lesson.type!=='video')) {
      const name=filename(asset.name,120);
      const kind=isVideo?'videos':asset.type==='application/pdf'?'pdf':'resources';
      text.push({...header,id:lesson._id+':file',title:lesson.title,name,path:prefix+'/'+kind+'/'+label+'-'+name,kind,type:asset.type,size:asset.size,assetId:asset._id});
    }
    return text;
  }));
  return {course,items};
}
async function read(item,course) {
  if (item.bytes) return item.bytes;
  const asset=await courseReadDb(course,'assets').findOne({_id:item.assetId,ownerId:course.ownerId});
  assert(asset && asset.type===item.type,404,'The file is no longer available.');
  return Buffer.from(asset.bytes.value());
}
async function record(userId,course,items,status) {
  const downloadedAt=now();
  await writeDownloadHistory(course,{_id:id(),userId,courseId:course._id,title:course.title,
    resourceIds:items.map(item=>item.id),status,downloadedAt,expiresAt:new Date(downloadedAt.getTime()+90*86400000)});
}
courseDownloads.get(base,role('student'),async(req,res)=>{
  await throttle('course-download-list:'+req.user._id,60,60000);
  const {course,items}=await manifest(req);
  res.json({course:course.title,items:items.map(({assetId,bytes,path,...item})=>item),maxPackage});
});
courseDownloads.get(base+'/:id',role('student'),async(req,res)=>{
  await throttle('course-download-file:'+req.user._id,150,60000);
  const {course,items}=await manifest(req);
  const item=items.find(resource=>resource.id===string(req.params.id,100));
  assert(item,404,'This resource is unavailable for download.');
  const bytes=await read(item,course);
  await record(req.user._id,course,[item],'prepared');
  res.attachment(item.name).type(item.type).send(bytes);
});
courseDownloads.post('/courses/:courseId/download-package',role('student'),async(req,res)=>{
  await throttle('course-download-zip:'+req.user._id,6,60000);
  const kind=req.body.kind ?? 'all';
  assert(categories.has(kind),400,'Choose a resource type.');
  const {course,items}=await manifest(req);
  const selected=items.filter(item=>kind==='all'||item.kind===kind);
  assert(selected.length,404,'There are no eligible materials in this selection.');
  assert(selected.reduce((sum,item)=>sum+item.size,0)<=maxPackage,413,'This package exceeds 32 MB. Choose a category or download individual files.');
  const inputs=[];
  for (const item of selected) inputs.push({path:item.path,bytes:await read(item,course)});
  const bytes=makeZip(inputs);
  await record(req.user._id,course,selected,'prepared');
  res.attachment(filename(course.title)+'-'+kind+'.zip').type('application/zip').send(bytes);
});
courseDownloads.get('/student/offline-materials',role('student'),async(req,res)=>{
  res.json(await ownHistoryDb(req,'downloadHistory').find({userId:req.user._id},{projection:{userId:0,expiresAt:0}}).sort({downloadedAt:-1}).limit(25).toArray());
});
