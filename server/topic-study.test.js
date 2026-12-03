import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import { courses } from './courses.js';
import { courseVideos } from './course-videos.js';
import { learning } from './learning.js';
import { createIsolatedMongo } from './test-support/isolated-mongo.js';

test('teacher-authored questions follow the topic, course ownership, and enrollment', async t => {
  const mongo = await createIsolatedMongo();
  await mongoose.connect(mongo.uri);
  const db = mongoose.connection.db;
  const app = express();
  app.use(express.json(), (req,res,next) => {
    const actor = req.get('fixture-user');
    if (actor) req.user = { _id: actor, role: actor.startsWith('teacher') ? 'instructor' : 'student', name: actor };
    next();
  });
  app.use('/api', courses, courseVideos, learning);
  app.use((error,req,res,next) => res.status(error.status || 500).json({ error: error.message }));
  const server = app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    await mongo.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const req = async (path, actor, method = 'GET', body) => {
    const response = await fetch(base + path, { method, headers: {
      ...(actor && {'fixture-user': actor}), ...(body && {'Content-Type':'application/json'}),
    }, ...(body && {body:JSON.stringify(body)}) });
    return { status:response.status, data:await response.json() };
  };

  await db.collection('users').insertMany(['teacher-one','teacher-two'].map(_id => ({ _id, role:'instructor', status:'active' })));
  const question = { question:'How does a router pick a handler?', answer:'It matches the **method** and path.' };
  const created = await req('/studio','teacher-one','POST',{
    title:'Routing concepts', subtitle:'Topic review', description:'Learn how the router works.',
    category:'Backend', level:'Beginner', language:'English', outcomes:['Explain route matching'],
    certificate:{enabled:false},sections:[{title:'Routing',lessons:[
      { title:'Route matching',type:'text',content:'Match paths and methods.',minutes:7,preview:true,studyQuestions:[question] },
      { title:'Middleware',type:'text',content:'Call middleware in order.',minutes:6,preview:false },
    ]}],
  });
  assert.equal(created.status,201,JSON.stringify(created.data));
  const course = created.data, studio = '/studio/' + course._id;
  const [first,second] = course.sections[0].lessons;
  assert.deepEqual(first.studyQuestions,[question]);

  const oldEditorPayload = structuredClone(course);
  delete oldEditorPayload.sections[0].lessons[0].studyQuestions;
  const draft = await req(studio,'teacher-one','PUT',oldEditorPayload);
  assert.equal(draft.status,200);
  assert.deepEqual(draft.data.sections[0].lessons[0].studyQuestions,[question]);
  assert.equal((await req(studio+'/status','teacher-one','POST',{status:'published'})).status,200);

  const firstPath = '/courses/' + course._id + '/lessons/' + first._id;
  const secondPath = '/courses/' + course._id + '/lessons/' + second._id;
  const preview = await req(firstPath);
  assert.equal(preview.status,200);
  assert.equal(Object.hasOwn(preview.data,'studyQuestions'),false);
  assert.equal((await req(secondPath,'outsider')).status,403);
  await db.collection('enrollments').insertOne({_id:'active-enrollment',courseId:course._id,userId:'student',status:'active',source:'free',completed:[second._id],attempts:[]});
  assert.deepEqual((await req(firstPath,'student')).data.studyQuestions,[question]);
  assert.equal(Object.hasOwn((await req(secondPath,'student')).data,'studyQuestions'),false);

  const official = {id:'abcdefghijk',title:'Official router lesson'};
  await db.collection('courseVideoAssignments').insertMany([
    {courseId:course._id,lessonId:first._id,status:'official',position:1,video:official},
    {courseId:course._id,lessonId:first._id,status:'approved',position:2,video:{id:'lmnopqrstuv',title:'Other recommendation'}},
  ]);
  assert.deepEqual((await req(firstPath+'/videos','student')).data.official,[official]);
  assert.deepEqual((await req(secondPath+'/videos','student')).data.official,[]);

  const edit = studyQuestions => ({...draft.data,sections:[{lessons:[{_id:first._id,studyQuestions}]}]});
  const next = {...question,answer:'Match the method, path, and parameter patterns.'};
  assert.equal((await req(studio,'teacher-two','PUT',edit([next]))).status,404);
  assert.equal((await req(studio,'student','PUT',edit([next]))).status,403);
  assert.equal((await req(studio,'teacher-one','PUT',edit([{question:'Missing answer'}]))).status,400);
  const saved = await req(studio,'teacher-one','PUT',edit([next]));
  assert.equal(saved.status,200,JSON.stringify(saved.data));
  assert.deepEqual(saved.data.sections[0].lessons.map(lesson => lesson._id),[first._id,second._id]);
  assert.deepEqual((await req(firstPath,'student')).data.studyQuestions,[next]);
  assert.deepEqual((await db.collection('enrollments').findOne({_id:'active-enrollment'})).completed,[second._id]);
  assert.equal((await req(studio,'teacher-one','PUT',edit([]))).status,200);
  assert.deepEqual((await req(firstPath,'student')).data.studyQuestions,[]);
});
