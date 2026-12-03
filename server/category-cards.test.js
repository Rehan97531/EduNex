import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import express from 'express';
import mongoose from 'mongoose';
import { categoryCards, runCategoryArtBatch } from './category-cards.js';
import { createIsolatedMongo } from './test-support/isolated-mongo.js';

test('published category discovery, automatic deduplication, and owned manual overrides', async t => {
 const mongo=await createIsolatedMongo();
 await mongoose.connect(mongo.uri);
 t.after(async()=>{await mongoose.disconnect();await mongo.close();});
 const db=mongoose.connection.db;
 const course=db.collection('courses');
 await course.insertMany([
  {_id:'one',ownerId:'teacher-a',category:'Language course',title:'Spoken English',status:'published',createdAt:new Date(0)},
  {_id:'two',ownerId:'teacher-b',category:'Language course',title:'French basics',status:'published',createdAt:new Date(1)},
  {_id:'draft',ownerId:'teacher-a',category:'Draft only',title:'Private draft',status:'draft'},
  {_id:'tagged',ownerId:'teacher-a',tenantId:'tenant',category:'Tenant only',title:'Private tenant',status:'published'},
  {_id:'demo',ownerId:'teacher-a',demoOnly:true,category:'Demo only',title:'Demo course',status:'published'},
 ]);
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+nKtsAAAAASUVORK5CYII=','base64');
 await db.collection('assets').insertMany([
  {_id:'own-image',ownerId:'teacher-a',type:'image/png',bytes:png},
  {_id:'other-image',ownerId:'teacher-b',type:'image/png',bytes:png},
 ]);
 const app=express();
 app.use(express.json());
 app.use((req,res,next)=>{
  const actor=req.get('fixture-user');
  req.user=actor && {_id:actor,role:actor==='pupil'?'student':'instructor',status:'active',verified:true};
  next();
 });
 app.use('/api',categoryCards);
 app.use((err,req,res,next)=>res.status(err.status||500).json({error:err.message}));
 const server=app.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
 const root='http://127.0.0.1:'+server.address().port;
 const request=(path,actor,body)=>fetch(root+path,{method:body?'PUT':'GET',headers:{
  ...(actor&&{'fixture-user':actor}),...(body&&{'Content-Type':'application/json'}),
 },...(body&&{body:JSON.stringify(body)})});
 const path='/api/studio/one/category-card';
 const draft='/api/studio/draft/category-card';
 const catalog=async()=>await (await request('/api/catalog/categories')).json();
 assert.deepEqual(await catalog(),[{name:'Language course',description:'',image:null}]);
 assert.equal((await request(path,'pupil')).status,403);
 assert.equal((await request(path,'teacher-b')).status,404);
 assert.equal((await request('/api/studio/tagged/category-card','teacher-a')).status,404);
 assert.equal((await request(path,'teacher-a',{category:'Language course',imageId:'other-image'})).status,400);
 const artwork=Buffer.from('UklGRhwAAABXRUJQVlA4TBAAAAAvAAAAAAfQ//73v/+BiOh/AAA=','base64');
 let calls=0;
 const options={enabled:true,generate:async info=>{
  calls++;
  assert.equal(info._id,'Language course');
  assert.equal(info.title,'Spoken English');
  return artwork;
 }};
 await Promise.all([runCategoryArtBatch(options),runCategoryArtBatch(options)]);
 assert.equal(calls,1);
 const generated=(await catalog())[0];
 assert.equal((await request(generated.image)).headers.get('content-type'),'image/webp');
 assert.equal((await request(draft,'teacher-a',{category:'Draft only',description:'Draft category',imageId:'own-image'})).status,200);
 assert.equal((await request(draft+'/image','teacher-b')).status,404);
 assert.equal((await request('/api/catalog/categories/image?category=Draft%20only&manual=own-image')).status,404);
 const manual=await request(path,'teacher-a',{category:'Language course',description:'Practice speaking and listening.',imageId:'own-image'});
 assert.equal(manual.status,200);
 const updated=(await catalog())[0];
 assert.equal(updated.description,'Practice speaking and listening.');
 assert.equal((await request(updated.image)).headers.get('content-type'),'image/png');
 assert.equal((await request(path,'teacher-a',{category:'Old category',description:'stale'})).status,409);
 await course.updateOne({_id:'one'},{$set:{status:'unpublished'}});
 assert.equal((await request(updated.image)).status,404);
 assert.equal((await catalog())[0].image,generated.image);
 await course.updateOne({_id:'two'},{$set:{status:'unpublished'}});
 assert.equal((await request(generated.image)).status,404);
 assert.deepEqual(await catalog(),[]);
});
