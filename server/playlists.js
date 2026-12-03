import {Router} from 'express';
import {role} from './auth.js';
import { activeEnrollment, assert, id, now, optional, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import {getPublicYouTubeVideo,videoSnapshots} from './youtube.js';
import {catalogVideo} from './youtube-catalog.js';
import {parseYouTubeVideoId} from '../shared/youtube.js';

export const playlistRoutes=Router();
const base='/student/playlists';
const collection=()=>db('videoPlaylists');
const normalize=(item)=>({...item,privacy:item.privacy||'private',category:item.category||'',courseId:item.courseId||'',topic:item.topic||'',revision:item.revision||0,totalVideos:item.videoIds.length});
const filterId=req=>({_id:string(req.params.id,60)});
async function read(req,owner=false) {
  const item=await collection().findOne({...filterId(req),...(owner?{userId:req.user._id}:{$or:[{userId:req.user._id},{privacy:'public'}]})});
  assert(item,404,'Playlist not found.');
  return item;
}
const editable=async req=>{
  await throttle('playlist-edit:'+req.user._id,60,60000);
  return read(req,true);
};
async function view(items,userId) {
  const ids=[...new Set(items.flatMap(item=>item.videoIds))];
  const snapshots=await videoSnapshots(ids,userId);
  return items.map(({userId,coverBytes,...item})=>({...normalize(item),isOwner:false,
    cover:item.hasCover?base+'/'+item._id+'/cover?v='+new Date(item.updatedAt).getTime():null,
    videos:item.videoIds.map(videoId=>snapshots.get(videoId)||{id:videoId,title:'YouTube video '+videoId,unavailable:true}),
  }));
}
async function shaped(items,userId) {
  const result=await view(items,userId);
  return result.map((item,index)=>{
    const isOwner=items[index].userId===userId;
    if(!isOwner){delete item.learningIds;delete item.learningId;delete item.courseId;delete item.lastPlayedAt;delete item.lastVideoId;}
    return {...item,isOwner};
  });
}
function coverFields(input) {
  if(input.coverData===undefined)return {};
  if(input.coverData==='')return {hasCover:false,coverBytes:null,coverType:null};
  assert(['image/jpeg','image/png'].includes(input.coverType) && typeof input.coverData==='string' && input.coverData.length<=700000 && /^[A-Za-z0-9+/]+={0,2}$/.test(input.coverData),400,'Choose a PNG or JPEG cover under 512 KB.');
  const bytes=Buffer.from(input.coverData,'base64');
  assert(bytes.length>8&&bytes.length<=512*1024,400,'Choose a PNG or JPEG cover under 512 KB.');
  assert(input.coverType==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes[0]===255&&bytes[1]===216&&bytes[2]===255,400,'This cover has an invalid image format.');
  return {hasCover:true,coverType:input.coverType,coverBytes:bytes};
}
async function fields(input,userId,previous={}) {
  const privacy=input.privacy??previous.privacy??'private';
  assert(['private','public'].includes(privacy),400,'Choose private or public visibility.');
  const courseId=optional(input.courseId??previous.courseId,60);
  if(courseId&&courseId!==previous.courseId)assert(await db('enrollments').findOne({userId,courseId,...activeEnrollment()},{projection:{_id:1}}),403,'Choose an enrolled course.');
  const learningId=optional(input.learningId??previous.learningId,64);
  const learning=learningId&&await db('studentAdditionalLearning').findOne({_id:learningId,userId},{projection:{topicName:1}});
  assert(!learningId||learning,404,'Learning topic not found.');
  return {name:string(input.name??previous.name,80),description:optional(input.description??previous.description,400),privacy,
    category:optional(input.category??previous.category,80),courseId,learningId,topic:learning?.topicName||optional(input.topic??previous.topic,200),...coverFields(input)};
}
async function create(userId,values,videoIds=[]) {
  assert(await collection().countDocuments({userId})<60,409,'Remove a playlist before creating another.');
  const item={_id:id(),userId,...values,videoIds:[...new Set(videoIds)],createdAt:now(),updatedAt:now(),revision:0};
  await collection().insertOne(item);
  return item;
}
playlistRoutes.get(base,role('student'),async(req,res)=>{
  const userId=req.user._id;
  await throttle('playlist-list:'+userId,60,60000);
  const items=await collection().find({userId},{projection:{coverBytes:0}}).sort({updatedAt:-1,_id:1}).limit(60).toArray();
  const shapedItems=await shaped(items,userId);
  if(req.query.dashboard!=='1')return res.json(shapedItems);
  const q=optional(req.query.q,100).toLowerCase(),category=optional(req.query.category,80),privacy=optional(req.query.privacy,10);
  assert(!privacy||['private','public'].includes(privacy),400,'Choose a valid privacy filter.');
  const page=Number(req.query.page||1);
  assert(Number.isInteger(page)&&page>0&&page<=100,400,'Choose a valid page.');
  let filtered=shapedItems.filter(item=>(!q||(item.name+' '+item.description+' '+item.topic).toLowerCase().includes(q))&&(!category||item.category===category)&&(!privacy||item.privacy===privacy));
  if(req.query.sort==='played')filtered=filtered.filter(item=>item.lastPlayedAt).sort((a,b)=>new Date(b.lastPlayedAt)-new Date(a.lastPlayedAt));
  res.json({items:filtered.slice((page-1)*12,page*12),total:filtered.length,totalPlaylists:items.length,page,pages:Math.max(1,Math.ceil(filtered.length/12)),categories:[...new Set(shapedItems.map(item=>item.category).filter(Boolean))].sort()});
});
playlistRoutes.post(base,role('student'),async(req,res)=>{
  await throttle('playlist-edit:'+req.user._id,60,60000);
  const item=await create(req.user._id,await fields(req.body,req.user._id));
  res.status(201).json({_id:item._id});
});
playlistRoutes.get(base+'/:id',role(),async(req,res)=>res.json((await shaped([await read(req)],req.user._id))[0]));
playlistRoutes.get(base+'/:id/cover',role(),async(req,res)=>{
  const item=await read(req);
  assert(item.hasCover&&item.coverBytes,404,'Playlist cover not found.');
  res.set('Cache-Control','private, no-store').type(item.coverType).send(Buffer.from(item.coverBytes.value()));
});
async function membership(req,res,operation,videoId) {
  const item=await editable(req);
  const learningId=optional(req.body.learningId,64);
  if(learningId)assert(await db('studentAdditionalLearning').findOne({_id:learningId,userId:req.user._id},{projection:{_id:1}}),404,'Learning topic not found.');
  assert(['add','remove'].includes(operation)&&typeof videoId==='string'&&parseYouTubeVideoId(videoId)===videoId,400,'Choose a valid playlist action.');
  if(operation==='add') {
    const existing=await db('studentVideos').findOne({_id:req.user._id+':'+videoId});
    if(!existing){
      const video=await getPublicYouTubeVideo(videoId,req.user._id);
      assert(video,404,'This public video is unavailable.');
      const catalog=catalogVideo(videoId);
      await db('studentVideos').updateOne({_id:req.user._id+':'+videoId},{$setOnInsert:{userId:req.user._id,videoId,...(catalog&&{video:catalog}),createdAt:now()}},{upsert:true});
    }
  }
  const condition={...filterId(req),userId:req.user._id,...(operation==='add'&&{$or:[{videoIds:videoId},{'videoIds.99':{$exists:false}}]})};
  const result=await collection().updateOne(condition,{$set:{updatedAt:now()},$inc:{revision:1},...(operation==='add'?{$addToSet:{videoIds:videoId,...(learningId&&{learningIds:learningId})}}:{$pull:{videoIds:videoId}})});
  assert(result.matchedCount,409,'This playlist is full or was removed.');
  const learningIds=[...new Set([item.learningId,learningId].filter(Boolean))];
  if(operation==='add'&&learningIds.length)await db('studentVideos').updateOne({_id:req.user._id+':'+videoId},{$addToSet:{learningIds:{$each:learningIds}}});
  res.json({ok:true});
}
playlistRoutes.put(base+'/:id',role('student'),async(req,res)=>{
  if(req.body.operation!==undefined)return membership(req,res,req.body.operation,req.body.videoId);
  const item=await editable(req);
  const update=await fields(req.body,req.user._id,item);
  const result=await collection().updateOne({...filterId(req),userId:req.user._id,...(item.revision===undefined?{revision:{$exists:false}}:{revision:item.revision})},{$set:{...update,updatedAt:now()},$inc:{revision:1}});
  assert(result.matchedCount,409,'This playlist changed. Refresh before saving.');
  res.json({ok:true});
});
playlistRoutes.post(base+'/:id/videos',role('student'),(req,res)=>membership(req,res,'add',req.body.videoId));
playlistRoutes.delete(base+'/:id/videos/:videoId',role('student'),(req,res)=>membership(req,res,'remove',req.params.videoId));
playlistRoutes.put(base+'/:id/reorder',role('student'),async(req,res)=>{
  const item=await editable(req);
  const {videoIds,revision}=req.body;
  assert(Array.isArray(videoIds)&&videoIds.length===item.videoIds.length&&new Set(videoIds).size===videoIds.length&&videoIds.every(id=>item.videoIds.includes(id)),400,'Send every playlist video once in the new order.');
  assert(revision===(item.revision||0),409,'This playlist changed. Refresh before reordering.');
  const result=await collection().updateOne({...filterId(req),userId:req.user._id,videoIds:{$eq:item.videoIds},...(item.revision===undefined?{revision:{$exists:false}}:{revision:item.revision})},{$set:{videoIds,updatedAt:now()},$inc:{revision:1}});
  assert(result.matchedCount,409,'This playlist changed. Refresh before reordering.');
  res.json({ok:true});
});
playlistRoutes.post(base+'/:id/duplicate',role('student'),async(req,res)=>{
  const original=await editable(req);
  const {userId,_id,createdAt,updatedAt,lastPlayedAt,lastVideoId,revision,videoIds,...metadata}=original;
  const item=await create(req.user._id,{...metadata,name:string(req.body.name??(original.name.slice(0,70)+' copy'),80),privacy:'private'},videoIds);
  res.status(201).json({_id:item._id});
});
playlistRoutes.get(base+'/:id/share',role('student'),async(req,res)=>{
  const item=await read(req,true);
  assert(item.privacy==='public',403,'Set this playlist to public before sharing.');
  res.json({path:'/playlists/'+encodeURIComponent(item._id)});
});
playlistRoutes.post(base+'/:id/play',role(),async(req,res)=>{
  const item=await read(req);
  await throttle('playlist-play:'+req.user._id,90,60000);
  const videoId=string(req.body.videoId,11);
  assert(item.videoIds.includes(videoId),400,'Choose a video from this playlist.');
  if(item.userId===req.user._id)await collection().updateOne({...filterId(req),userId:req.user._id},{$set:{lastPlayedAt:now(),lastVideoId:videoId}});
  res.json({ok:true});
});
playlistRoutes.delete(base+'/:id',role('student'),async(req,res)=>{
  await editable(req);
  assert((await collection().deleteOne({...filterId(req),userId:req.user._id})).deletedCount,404,'Playlist not found.');
  res.json({ok:true});
});
