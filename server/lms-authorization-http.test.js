import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {createIsolatedMongo} from './test-support/isolated-mongo.js';
import {identity,passwordHash} from './auth.js';
import {legacyAuthorization} from './authorization/authorize.js';
import {canonicalApiPath,canonicalSelectors} from './authorization/identifiers.js';
import {courses} from './courses.js';
let run,db,base;const servers=[],profiles={};
const token=who=>createHash('sha256').update('lms-phase1-fixture:'+who).digest('base64url');
const digest=s=>createHash('sha256').update(s).digest('hex');
const stamp=new Date();
const request=async(path,who='ia',{method='GET',body,profile}={})=>{
 const r=await fetch((profile?profiles[profile]:base)+'/api'+path,{method,headers:{...(who?{cookie:'edunex='+token(who)}:{}),...(body!==undefined?{'content-type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 return {status:r.status,data:r.headers.get('content-type')?.includes('application/json')?await r.json():await r.text()};
};
async function listen(app){const server=app.listen(0,'127.0.0.1');servers.push(server);await once(server,'listening');return 'http://127.0.0.1:'+server.address().port;}
function course(_id,instructorId){return {_id,ownerId:'admin',instructorId,title:_id,subtitle:'Fixture course',description:'Fixture educational course',category:'Programming',language:'English',level:'Beginner',price:0,currency:'usd',status:'published',theme:'node',tags:[],outcomes:['Understand functions'],prerequisites:'',certificate:{enabled:true,requireQuizPass:true},createdAt:stamp,updatedAt:stamp,sections:[{_id:'section-'+_id,title:'Learning',lessons:[
 {_id:'intro-'+_id,title:'Functions',type:'text',minutes:5,required:true,preview:true,content:'A function returns a value. Read the supplied example and explain its parameters.'},
 {_id:'file-'+_id,title:'Private resource',type:'resource',minutes:2,required:false,preview:false,fileId:'asset-'+_id},
 {_id:'quiz-'+_id,title:'Quiz',type:'quiz',minutes:3,required:true,preview:false,quiz:{questions:[{_id:'question-'+_id,text:'What is returned?',choices:['A value','A secret'],correct:0}],pass:75,limit:2,time:0}},
 ]}]};}
before(async()=>{
 process.env.NODE_ENV='test';process.env.DEMO_MODE='true';process.env.APP_URL='http://localhost:5173';process.env.SMTP_URL='';
 for(const key of ['OPENAI_API_KEY','ANTHROPIC_API_KEY','GROQ_API_KEY','YOUTUBE_DATA_API_KEY','YOUTUBE_API_KEY','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET'])process.env[key]='';
 run=await createIsolatedMongo();process.env.MONGO_URL=run.uri;await mongoose.connect(run.uri);db=mongoose.connection.db;
 const password=await passwordHash('Phase1-isolated-only-2026!');
 await db.collection('users').insertMany(['admin','ia','ib','sa','sb'].map(_id=>({_id,name:'Fixture '+_id,email:_id+'@phase1.test',role:_id==='admin'?'admin':_id.startsWith('i')?'instructor':'student',status:'active',verified:true,password,privateSecret:'do-not-expose',internalToken:'do-not-expose',createdAt:stamp})));
 await db.collection('sessions').insertMany(['admin','ia','ib','sa','sb'].map(userId=>({_id:digest(token(userId)),userId,expiresAt:new Date(Date.now()+3600000)})));
 await db.collection('courses').insertMany([course('course-a','ia'),course('course-b','ib')]);
 await db.collection('enrollments').insertMany([{_id:'enroll-a',userId:'sa',courseId:'course-a',status:'active',source:'free',completed:[],attempts:[],createdAt:stamp},{_id:'enroll-b',userId:'sb',courseId:'course-b',status:'active',source:'free',completed:[],attempts:[],createdAt:stamp}]);
 await db.collection('assets').insertMany(['a','b'].map(v=>({_id:'asset-course-'+v,ownerId:'admin',name:'notes.txt',type:'text/plain',bytes:Buffer.from('Private course '+v+' notes')})));
 const {app}=await import('./app.js');base=await listen(app);
 for(const [name,permissions] of Object.entries({directory:['courses.read','students.read'],progress:['courses.read','students.read','progress.read'],scores:['courses.read','students.read','assessments.read'],empty:['courses.read']})){
  const limited=express();limited.use('/api',canonicalApiPath,express.json(),identity,legacyAuthorization({restrict:()=>permissions}),canonicalSelectors,courses);
  limited.use((error,req,res,next)=>res.status(error.status||500).json({error:error.message}));profiles[name]=await listen(limited);
 }
});
after(async()=>{for(const server of servers){server.closeAllConnections();await new Promise(r=>server.close(r));}await mongoose.disconnect();if(run)console.log('LMS_PHASE1_CLEANUP '+JSON.stringify(await run.close()));});

test('actual legacy HTTP roles, assignments and unchanged dashboard DTOs remain enforced',async()=>{
 assert.equal((await request('/studio',null)).status,401);assert.equal((await request('/studio','sa')).status,403);assert.equal((await request('/admin/users','ia')).status,403);
 const a=await request('/studio');assert.equal(a.status,200);assert.deepEqual(a.data.items.map(c=>c._id),['course-a']);assert.ok(a.data.items[0].metrics);assert.equal('revenue' in a.data.items[0],true);
 assert.equal((await request('/studio/course-b')).status,404);assert.equal((await request('/studio/course-b/roster')).status,404);
 const roster=await request('/studio/course-a/roster');assert.equal(roster.status,200);assert.equal(roster.data[0].name,'Fixture sa');assert.equal(roster.data[0].percent,0);assert.deepEqual(roster.data[0].quizzes,[]);
 assert.equal((await request('/admin/overview','admin')).status,200);assert.equal((await request('/studio','admin')).data.items.length,2);
});

test('actual roster router independently omits unauthorized directory/progress/assessment fields',async()=>{
 const directory=await request('/studio/course-a/roster','ia',{profile:'directory'});assert.equal(directory.status,200);assert.deepEqual(directory.data,[{_id:'enroll-a',name:'Fixture sa'}]);
 const progress=await request('/studio/course-a/roster','ia',{profile:'progress'});assert.equal(progress.status,200);assert.equal('percent' in progress.data[0],true);assert.equal('quizzes' in progress.data[0],false);
 const scores=await request('/studio/course-a/roster','ia',{profile:'scores'});assert.equal(scores.status,200);assert.equal('quizzes' in scores.data[0],true);assert.equal('percent' in scores.data[0],false);assert.equal('lastAt' in scores.data[0],false);
 assert.equal((await request('/studio/course-a/roster','ia',{profile:'empty'})).status,403);
 const list=await request('/studio','ia',{profile:'directory'});assert.deepEqual(list.data.items[0].metrics,{enrolled:1});assert.equal('revenue' in list.data.items[0],false);
});

test('encoded/malformed route and NoSQL selector cases fail before mutating resources',async()=>{
 const before=JSON.stringify(await db.collection('courses').find().sort({_id:1}).toArray());
 for(const path of ['/studio/%63ourse-a','/studio/course-a%2Froster','/studio/course-a%252Froster','/studio/course-a%5Cother','/courses/course-a/lessons/%00','/admin/users/%24ne'])assert.equal((await request(path,'admin')).status,400,path);
 assert.equal((await request('/admin/access','admin',{method:'PATCH',body:{courseId:{$ne:null},userId:'sa',status:'active'}})).status,400);
 assert.equal((await request('/admin/learning-progress?courseId=course-a&courseId=course-b','admin')).status,400);
 assert.equal(JSON.stringify(await db.collection('courses').find().sort({_id:1}).toArray()),before);
});

test('identity, directory, profile and real login never expose stored user secrets',async()=>{
 for(const path of ['/auth/me','/admin/users']){const result=await request(path,'admin');assert.equal(result.status,200);assert.doesNotMatch(JSON.stringify(result.data),/password|privateSecret|internalToken|do-not-expose/);}
 const login=await request('/auth/login',null,{method:'POST',body:{email:'sa@phase1.test',password:'Phase1-isolated-only-2026!'}});assert.equal(login.status,200);assert.equal(login.data.user._id,'sa');assert.doesNotMatch(JSON.stringify(login.data),/password|do-not-expose/);
 const profile=await request('/auth/profile','sa',{method:'PATCH',body:{name:'Fixture student',role:'admin',permissions:['legacy.admin']}});assert.equal(profile.status,200);assert.equal(profile.data.user.role,'student');assert.doesNotMatch(JSON.stringify(profile.data),/password|do-not-expose/);
 assert.equal((await db.collection('users').findOne({_id:'sa'})).role,'student');
});

test('enrollment, progress, quizzes and certificate IDs remain on the original record',async()=>{
 const enrolled=await request('/courses/course-a/enroll','sa',{method:'POST',body:{}});assert.equal(enrolled.status,200);
 assert.equal((await request('/courses/course-b/player','sa')).status,403);assert.equal((await request('/courses/course-a/player','sa')).status,200);
 assert.equal((await request('/courses/course-a/lessons/intro-course-a/complete','sa',{method:'POST',body:{}})).data.percent,50);
 const attempt=await request('/courses/course-a/lessons/quiz-course-a/attempts','sa',{method:'POST',body:{}});assert.equal(attempt.status,201);assert.equal('correct' in attempt.data.questions[0],false);
 const submitted=await request('/courses/course-a/lessons/quiz-course-a/attempts/'+attempt.data._id,'sa',{method:'POST',body:{answers:[0]}});assert.equal(submitted.status,200);assert.equal(submitted.data.percent,100);
 const e=await db.collection('enrollments').findOne({_id:'enroll-a'});assert.equal(e.userId,'sa');assert.equal(e.courseId,'course-a');assert.equal(e.attempts[0]._id,attempt.data._id);assert.ok(e.certificate.code);
 assert.equal((await request('/certificates/'+e.certificate.code,null)).status,200);assert.equal((await request('/me/learning','sa')).status,200);
});

test('course and Tutor IDOR plus compound download IDs retain the existing access boundaries',async()=>{
 assert.equal((await request('/courses/course-b/tutor','sa')).status,403);
 assert.equal((await request('/courses/course-b/lessons/file-course-b/file','sa')).status,403);
 const tutor=await request('/courses/course-a/tutor','sa');assert.equal(tutor.status,200);
 assert.equal((await request('/courses/course-a/tutor','sa',{method:'POST',body:{question:'Explain functions',provider:'reference',mode:'ask'}})).status,201);
 const file=await request('/courses/course-a/downloads/intro-course-a%3Anotes','sa');assert.equal(file.status,200);assert.match(file.data,/function/i);
 assert.equal((await request('/courses/course-b/downloads/file-course-b%3Afile','sa')).status,403);
 assert.equal((await request('/admin/orders','sa')).status,403);assert.equal((await request('/me/orders','sa')).status,200);
});

test('frontend privilege claims cannot authorize foreign writes or administrator APIs',async()=>{
 const before=JSON.stringify(await db.collection('courses').findOne({_id:'course-b'}));
 assert.equal((await request('/studio/course-b','ia',{method:'PUT',body:{title:'unauthorized',role:'admin',permissions:['legacy.admin']}})).status,404);
 assert.equal((await request('/admin/users/sb','ia',{method:'PATCH',body:{role:'instructor',status:'active'}})).status,403);
 assert.equal((await request('/studio/course-b/roster?role=admin&permissions=students.read')).status,404);
 assert.equal(JSON.stringify(await db.collection('courses').findOne({_id:'course-b'})),before);
});

test('existing cookies observe current disabled-account and changed-role restrictions',async()=>{
 try{
  await db.collection('users').updateOne({_id:'ib'},{$set:{status:'disabled'}});assert.equal((await request('/studio','ib')).status,401);
  await db.collection('users').updateOne({_id:'ib'},{$set:{status:'active',role:'student'}});assert.equal((await request('/studio','ib')).status,403);
 }finally{await db.collection('users').updateOne({_id:'ib'},{$set:{status:'active',role:'instructor'}});}
 assert.equal((await request('/studio','ib')).status,200);
});
