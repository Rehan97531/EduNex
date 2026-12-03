import test,{before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createIsolatedMongo} from './test-support/isolated-mongo.js';
import {identity,role} from './auth.js';
import {createAICourseRouter,courseReferences,consumeCourseAI,courseProvider,generateWithCourseFallback,generateCourseWithProviders,nextCourseProviderWindow} from './ai-course-creator.js';
import {videoScore,validatedDraft} from './ai-course-content.js';
import {courses, setCourseStatus} from './courses.js';
let repairCalls=0,seenRankProvider;
let run,db,server,url,mode='ok',release,generateCount=0,seenInput,searchCount=0;
const digest=s=>createHash('sha256').update(s).digest('hex');
const token=who=>createHash('sha256').update('ai-course-fixture-'+who).digest('base64url');
const cookie=who=>'edunex='+token(who);
const video=(id,topic)=>({id,title:'Python '+topic+' tutorial',description:'Python '+topic+' explained with practical examples and exercises for beginners.',channel:'Fixture educational channel',language:'en'});
const v1=video('abcdefghijk','variables'),v2=video('lmnopqrstuv','functions');
const output=()=>({title:'Python skills',subtitle:'Learn Python with exercises',description:'A practical original Python course with worked examples and a final assessment.',category:'Programming',language:'English',level:'Beginner',prerequisites:'A text editor and computer',outcomes:['Use variables','Write functions'],referenceSummary:'Authorized references informed prerequisite review.',missingTopics:['Python-specific syntax'],sections:[{title:'Foundations',level:'Beginner',lessons:[{title:'Python variables',objectives:['Explain variable binding'],content:'Python names refer to values. Assign a value with =, inspect its type, and change the value in a small program. For example, count = 3 creates a name for an integer. Predict values before running each statement.',studyQuestions:[{question:'What does a Python variable represent?',answer:'A variable is a name bound to a value. For example, count = 3 binds count to an integer.'}],challenge:'Create a named counter and explain each update.',minutes:10}]},{title:'Functions',level:'Intermediate',lessons:[{title:'Python functions',objectives:['Write a function'],content:'A Python function groups a reusable sequence of operations. Define it with def, name its parameters, and return a result. For example, def double(x): return x * 2. Compare function arguments with the returned value and test several cases.',studyQuestions:[{question:'Why define a function?',answer:'A function lets you give reusable logic a name and pass different inputs to the same implementation.'}],challenge:'Write and test a function that doubles a number.',minutes:10}]}],questions:[{text:'Which keyword defines a Python function?',choices:['def','class','let'],correct:0}]});
const outlineTopics=['Expressions','Booleans','Loops','Collections','Exceptions','Modules'];
const outlineVideos=outlineTopics.map((topic,index)=>video('outlinev00'+index,topic));
const outlineDraft=()=>({...output(),sections:[{title:'Core Python topics',level:'Beginner',lessons:outlineTopics.map(topic=>({
 title:'Python '+topic,objectives:['Understand '+topic],minutes:10,
 content:'Learn how '+topic+' works in Python. Start with a small example, explain each step, and then predict the output of a variation.',
 studyQuestions:[{question:'How does Python use '+topic+'?',answer:'Work through a short example involving '+topic+' and explain how changing one input changes the output.'}],
 challenge:'Build a small example that uses '+topic+'.',
}))}]});
let serverQueue;
before(async()=>{
 process.env.NODE_ENV='test';process.env.AI_COURSE_DAILY_LIMIT='3';process.env.DEMO_MODE='true';for(const key of ['OPENAI_API_KEY','ANTHROPIC_API_KEY','GROQ_API_KEY','YOUTUBE_API_KEY','YOUTUBE_DATA_API_KEY','SMTP_URL'])process.env[key]='';
 run=await createIsolatedMongo();await mongoose.connect(run.uri);db=mongoose.connection.db;
 await db.collection('users').insertMany(['a','b','admin','student'].map(_id=>({_id,name:_id,role:_id==='admin'?'admin':_id==='student'?'student':'instructor',status:'active',verified:true})));
 await db.collection('sessions').insertMany(['a','b','admin','student'].map(userId=>({_id:digest(token(userId)),userId,expiresAt:new Date(Date.now()+3600000)})));
 const source=(_id,ownerId,status,tenantId)=>({_id,ownerId,title:_id,subtitle:'Reference metadata',category:'Programming',description:'Python foundations',status,...(tenantId&&{tenantId}),sections:[{title:'Study',lessons:[{_id:'preview',title:'Python variables',preview:true,content:'Public preview content'},{_id:'private',title:'PRIVATE SECRET LESSON',preview:false,content:'DO NOT LEAK PRIVATE CONTENT'}]}]});
 await db.collection('courses').insertMany([source('public-source','b','published'),source('private-source','b','draft'),source('owned-source','a','draft'),source('tagged-source','b','published','B')]);
 await db.collection('courseVideoAssignments').insertOne({_id:'existing-video',courseId:'owned-source',lessonId:'preview',status:'official',video:v1});
 const app=express();app.use(express.json());app.use(identity);const queue=createAICourseRouter({answerOutline:async input=>{if(mode==='outline-daily-cap')throw Object.assign(new Error('Daily AI allowance reached'),{code:'AI_COURSE_BUDGET',status:429,dailyRetryAt:Date.now()+60000});return {data:{answers:input.items.map(({number,question})=>({number,lesson:(number%input.lessons.length)+1,answer:'The key idea in '+question+' can be understood by tracing an example step by step.'}))},tokens:100};},providerOptions:()=>[{id:'groq',label:'Groq',configured:true},{id:'openai',label:'GPT',configured:true},{id:'anthropic',label:'Claude',configured:false}],
  generate:async input=>{generateCount++;seenInput=input;if(mode==='invalid-once'&&repairCalls++===0)return {data:{sections:[]},provider:'fixture',tokens:10};if(['format-fail','quota-fail'].includes(mode))throw Object.assign(new Error('private provider response'),{status:mode==='quota-fail'?429:502,code:mode==='quota-fail'?'AI_RATE_LIMITED':'AI_OUTPUT_INVALID'});if(mode==='slow')await new Promise(r=>{release=r;});if(mode==='fail')throw new Error('provider failure');return {data:mode==='invalid'?{sections:[]}:mode==='long-outline'?outlineDraft():output(),provider:input.provider||'fixture',model:'test-only',tokens:100};},
  rank:async({media,provider})=>{seenRankProvider=provider;if(mode==='rank-fail')throw new Error('Ranking unavailable');return {data:{matches:media.map(m=>({lessonId:m.lessonId,videoId:mode==='rank-invalid'?'invented123':m.candidates[0]?.video.id||'',score:90,reason:'Fixture-only relevance review'}))},tokens:20};},
  discover:async input=>{searchCount++;if(mode==='long-outline')return {items:outlineVideos.filter(item=>item.title.startsWith(input.q+' '))};if(mode==='youtube-fail')throw Object.assign(new Error('quota'),{code:'youtube_quota'});return {items:mode==='existing-unavailable'&&input.q.includes('variables')?[video('newvideo123','variables')]:[v2]};},
  verify:async id=>mode==='unavailable'||mode==='existing-unavailable'&&id===v1.id?null:id===v1.id?v1:id===v2.id?v2:id==='newvideo123'?video(id,'variables'):outlineVideos.find(item=>item.id===id)||null,
 });
 app.use(queue);
 serverQueue=queue;
 app.use(courses);
 app.post('/publish/:id',role('admin'),async(req,res)=>res.json(await setCourseStatus(req.params.id,'published',req.user._id,'')));
 app.use((error,req,res,next)=>res.status(error.status||500).json({error:error.message}));
 server=app.listen(0,'127.0.0.1');await once(server,'listening');url='http://127.0.0.1:'+server.address().port;
});
after(async()=>{server?.closeAllConnections();if(server)await new Promise(r=>server.close(r));await mongoose.disconnect();if(run)console.log('AI_COURSE_CLEANUP '+JSON.stringify(await run.close()));});
beforeEach(async()=>{mode='ok';await db.collection('limits').deleteMany({});await db.collection('courses').deleteMany({_id:/^ai-/});await db.collection('aiCourseJobs').deleteMany({});await db.collection('courseVideoAssignments').deleteMany({courseId:/^ai-/});});
async function request(path,who='a',method='GET',body,headers={}){const res=await fetch(url+path,{method,headers:{...(who?{cookie:cookie(who)}:{}),...(body?{'content-type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});return {status:res.status,data:await res.json()};}
const base='/instructor/ai-course';
async function generate(title){return request(base+'/generate','a','POST',{title});}
async function done(jobId,who='a'){for(let i=0;i<300;i++){const r=await request(base+'/jobs/'+jobId,who);if(['completed','failed','cancelled'].includes(r.data.status))return r.data;await new Promise(r=>setTimeout(r,10));}throw new Error('Job timeout');}
async function create(title){const r=await generate(title);assert.equal(r.status,202);const job=await done(r.data.jobId);assert.equal(job.status,'completed',job.error);return {jobId:r.data.jobId,courseId:r.data.courseId,...(await request(base+'/drafts/'+r.data.courseId)).data};}
test('auth, role and tenant selectors reject unauthorized generation',async()=>{
 assert.equal((await request(base+'/drafts',null)).status,401);assert.equal((await request(base+'/generate','student','POST',{title:'Python'})).status,403);
 assert.equal((await request(base+'/generate','a','POST',{title:'Python',tenantId:'B'})).status,403);
 assert.equal((await request(base+'/generate','a','POST',{title:'Python'},{'x-edunex-academy':'B'})).status,403);
 assert.equal((await generate('')).status,400);assert.equal((await generate('x'.repeat(101))).status,400);
});
test('reference retrieval includes only authorized curricula and excludes private or tagged material',async()=>{
 const refs=await courseReferences({_id:'a'},'Python');const json=JSON.stringify(refs.references);
 assert.ok(json.includes('public-source'));assert.ok(json.includes('owned-source'));assert.equal(json.includes('private-source'),false);assert.equal(json.includes('tagged-source'),false);
 const external=refs.references.find(r=>r.courseId==='public-source');assert.equal(JSON.stringify(external).includes('PRIVATE SECRET LESSON'),false);
 assert.ok(refs.videos.some(v=>v.id===v1.id));
});
test('name-only generation creates validated original draft, verified existing/external associations and no publication',async()=>{
 const before=JSON.stringify(await db.collection('courses').find({_id:{$in:['public-source','private-source','owned-source','tagged-source']}}).sort({_id:1}).toArray());
 const c=await create('Python Original Generation');assert.equal(c.course.status,'draft');assert.equal(c.course.ownerId,'a');assert.equal(c.media.length,2);
 assert.equal(c.media[0].candidates[0].source,'edunex');assert.equal(c.media[1].candidates[0].source,'youtube');
 assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId:c.courseId,status:'official'}),2);
 assert.ok(seenInput.request.references.length);assert.equal(JSON.stringify(seenInput.request).includes('private-source'),false);
 assert.equal(JSON.stringify(await db.collection('courses').find({_id:{$in:['public-source','private-source','owned-source','tagged-source']}}).sort({_id:1}).toArray()),before);
 assert.equal(c.course.sections.at(-1).lessons[0].type,'quiz');
});
test('course details reach the provider, stay private and survive retries',async()=>{
 const title='Practice-focused Python';
 const description='Teach beginners in Urdu. '+ 'Include an exercise that builds on the previous lesson. '.repeat(70)+'Finish with a budget tracker project.';
 const invalid=await request(base+'/generate','a','POST',{title,courseDetails:{text:'invalid'}});
 assert.equal(invalid.status,400);
 mode='fail';
 const queued=await request(base+'/generate','a','POST',{title,courseDetails:'  '+description+'  '});
 assert.equal(queued.status,202);
 const failed=await done(queued.data.jobId);
 assert.equal(failed.status,'failed');
 assert.equal(failed.courseDetails,description);
 assert.equal(seenInput.request.courseDetails,description);
 assert.equal((await request(base+'/jobs/'+queued.data.jobId,'b')).status,404);
 assert.equal((await request(base+'/drafts','b')).data.some(row=>row.courseId===queued.data.courseId),false);
 mode='ok';
 const retry=await request(base+'/generate','a','POST',{title,retry:true});
 assert.equal(retry.data.jobId,queued.data.jobId);
 assert.equal((await done(retry.data.jobId)).status,'completed');
 assert.equal(seenInput.request.courseDetails,description);
 assert.equal(await db.collection('courses').countDocuments({_id:retry.data.courseId}),1);
});

test('a topic-only outline receives explanatory answers and a verified video search for every lesson',async()=>{
 mode='long-outline';
 const details=outlineTopics.join('\n'), before=searchCount;
 const started=await request(base+'/generate','a','POST',{title:'Python topics only',courseDetails:details});
 assert.equal(started.status,202);
 const saved=await done(started.data.jobId);
 assert.equal(saved.status,'completed',saved.error);
 assert.equal(seenInput.request.courseDetails,details);
 const {course,media}=(await request(base+'/drafts/'+started.data.courseId)).data;
 const topics=course.sections.flatMap(section=>section.lessons).filter(lesson=>lesson.type!=='quiz');
 assert.equal(topics.length,outlineTopics.length);
 assert.equal(searchCount-before,topics.length);
 assert.ok(topics.every(lesson=>lesson.studyQuestions[0].answer.length>=40));
 assert.deepEqual(media.map(entry=>entry.selected),outlineVideos.map(item=>item.id));
 assert.equal(await db.collection('lessonVideoRecommendations').countDocuments({courseId:course._id,'items.0':{$exists:true}}),topics.length);
 const invalid=outlineDraft();
 invalid.sections[0].lessons[0].studyQuestions=[{question:'How does it work?',answer:'Short.'}];
 await assert.rejects(validatedDraft(invalid,{ownerId:'a',courseId:'invalid-answers',title:'Invalid study answers'}),error=>error.validationIssue==='study_questions');
});

test('saved AI courses can fill a long outline while keeping their published course, videos and lesson IDs',async()=>{
 const created=await create('Python saved outline upgrade');
 await request(base+'/drafts/'+created.courseId+'/submit','a','POST',{});
 assert.equal((await request('/publish/'+created.courseId,'admin','POST',{})).data.status,'published');
 const prior=await db.collection('courseVideoAssignments').find({courseId:created.courseId}).sort({_id:1}).toArray();
 const topics=Array.from({length:47},(_,index)=>'Python concept '+(index+1));
 const details=topics.map(topic=>'- '+topic).join('\n');
 assert.equal((await request(base+'/drafts/'+created.courseId+'/outline-answers','b','POST',{courseDetails:details})).status,404);
 const queued=await request(base+'/drafts/'+created.courseId+'/outline-answers','a','POST',{courseDetails:details});
 assert.equal(queued.status,202,JSON.stringify(queued.data));
 const saved=await done(queued.data.jobId);
 assert.equal(saved.status,'completed',JSON.stringify(saved));
 const course=await db.collection('courses').findOne({_id:created.courseId});
 assert.equal(course.status,'published');
 assert.deepEqual(course.sections.map(s=>s.lessons.map(l=>l._id)),created.course.sections.map(s=>s.lessons.map(l=>l._id)));
 const questions=course.sections.flatMap(s=>s.lessons.flatMap(l=>l.studyQuestions||[]));
 assert.deepEqual(questions.filter(q=>topics.includes(q.question)).map(q=>q.question).sort(),topics.sort());
 assert.deepEqual(await db.collection('courseVideoAssignments').find({courseId:course._id}).sort({_id:1}).toArray(),prior);
});

test('outlined courses wait in the queue and resume when the daily allowance is restored',async()=>{
 const created=await create('Python daily outline resume');
 mode='outline-daily-cap';
 const queued=await request(base+'/drafts/'+created.courseId+'/outline-answers','a','POST',{courseDetails:'- Python retry behavior'});
 assert.equal(queued.status,202);
 let waiting;
 for(let attempt=0;attempt<100;attempt++){
  waiting=await request(base+'/jobs/'+queued.data.jobId);
  if(waiting.data.resumeAt)break;
  await new Promise(resolve=>setTimeout(resolve,15));
 }
 assert.equal(waiting.data.status,'queued');
 assert.ok(waiting.data.resumeAt);
 assert.match(waiting.data.stage,/allowance resets/);
 mode='ok';
 await db.collection('aiCourseJobs').updateOne({_id:queued.data.jobId},{$set:{resumeAt:new Date(0)}});
 const saved=await done(queued.data.jobId);
 assert.equal(saved.status,'completed',JSON.stringify(saved));
});

test('new AI courses complete bulleted outlines beyond the summary questions',async()=>{
 const topics=Array.from({length:43},(_,i)=>'Python topic '+(i+1));
 const result=await request(base+'/generate','a','POST',{title:'Python full coverage draft',courseDetails:topics.map(topic=>'- '+topic).join('\n')});
 assert.equal(result.status,202);
 const job=await done(result.data.jobId);
 assert.equal(job.status,'completed',JSON.stringify(job));
 const draft=(await request(base+'/drafts/'+result.data.courseId)).data.course;
 assert.equal(draft.status,'draft');
 assert.deepEqual(draft.sections.flatMap(s=>s.lessons.flatMap(l=>l.studyQuestions||[])).map(q=>q.question).filter(q=>topics.includes(q)).sort(),topics.sort());
});

test('duplicate and concurrent requests return the same job/course and do not re-run the provider',async()=>{
 const before=generateCount;const [a,b]=await Promise.all([generate('Python Unique Retry'),generate('Python Unique Retry')]);assert.equal(a.data.jobId,b.data.jobId);await done(a.data.jobId);assert.equal(generateCount,before+1);
 assert.equal((await generate('Python Unique Retry')).data.courseId,a.data.courseId);assert.equal(await db.collection('courses').countDocuments({_id:a.data.courseId}),1);
 assert.equal((await generate('owned-source')).status,409);
});
test('invalid output and provider failure do not save a course; safe retry uses the same identity',async()=>{
 mode='invalid';const bad=await generate('Python Invalid Output');assert.equal((await done(bad.data.jobId)).status,'failed');assert.equal(await db.collection('courses').countDocuments({_id:bad.data.courseId}),0);
 mode='fail';const failed=await generate('Python Provider Failure');assert.equal((await done(failed.data.jobId)).status,'failed');assert.equal(await db.collection('courses').countDocuments({_id:failed.data.courseId}),0);
 mode='ok';const retry=await request(base+'/generate','a','POST',{title:'Python Invalid Output',retry:true});assert.equal(retry.data.courseId,bad.data.courseId);assert.equal((await done(retry.data.jobId)).status,'completed');
});
test('YouTube failure and unavailable media preserve lessons and never invent video associations',async()=>{
 mode='youtube-fail';const c=await create('Python Missing External Videos');assert.equal(c.course.status,'draft');assert.ok(c.media.some(m=>m.status==='needs-video'));assert.ok(c.media.some(m=>m.message.includes('quota')));
 mode='unavailable';const d=await create('Python Unavailable Videos');assert.ok(d.media.every(m=>!m.selected));assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId:d.courseId}),0);
 assert.equal(videoScore({title:'Python variables'},{...v1,description:''}),0);assert.equal(videoScore({title:'Python variables'},{...v1,language:'hi'}),0);
});
test('ownership, immutable fields and draft-only guards protect edits and submission',async()=>{
 const c=await create('Python Author Review');const path=base+'/drafts/'+c.courseId;
 assert.equal((await request(path,'b')).status,404);assert.equal((await request(path,'b','PUT',c.course)).status,404);
 assert.equal((await request(path,'a','PUT',{...c.course,ownerId:'b'})).status,403);
 const updated=await request(path,'a','PUT',{...c.course,subtitle:'Edited by author'});assert.equal(updated.status,200);assert.equal(updated.data.subtitle,'Edited by author');
 assert.equal((await request(path,'a','PUT',c.course)).status,409);
 assert.equal((await request(path+'/submit','b','POST',{})).status,404);assert.equal((await request(path+'/submit','a','POST',{})).data.status,'review');
 assert.equal((await request(path,'a','PUT',updated.data)).status,409);
 assert.equal((await request('/publish/'+c.courseId,'a','POST',{})).status,403);assert.equal((await request('/publish/'+c.courseId,'admin','POST',{})).data.status,'published');
});
test('rejected courses can be edited and resubmitted; existing ids are retained on save',async()=>{
 const c=await create('Python Rejection Review');await request(base+'/drafts/'+c.courseId+'/submit','a','POST',{});await setCourseStatus(c.courseId,'rejected','admin','Clarify the examples.');
 const rejected=(await request(base+'/drafts/'+c.courseId)).data.course;
 const saved=await request(base+'/drafts/'+c.courseId,'a','PUT',{...rejected,description:'Revised explanation and clear examples.'});assert.equal(saved.status,200);assert.deepEqual(saved.data.sections.map(s=>s._id),c.course.sections.map(s=>s._id));
 assert.equal((await request(base+'/drafts/'+c.courseId+'/submit','a','POST',{})).data.status,'review');
});
test('video removal/replacement validates availability, duplicate use and ownership',async()=>{
 const c=await create('Python Media Review');const path=base+'/drafts/'+c.courseId+'/videos',first=c.media[0],second=c.media[1];
 assert.equal((await request(path,'b','PUT',{lessonId:first.lessonId,videoId:null})).status,404);
 assert.equal((await request(path,'a','PUT',{lessonId:first.lessonId,videoId:'fake'})).status,400);
 assert.equal((await request(path,'a','PUT',{lessonId:first.lessonId,videoId:v2.id})).status,400); // unrelated to variables
 assert.equal((await request(path,'a','PUT',{lessonId:first.lessonId,videoId:null})).status,200);
 assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId:c.courseId,lessonId:first.lessonId}),0);
 assert.equal((await request(path,'a','PUT',{lessonId:first.lessonId,videoId:v1.id})).status,200);
});
test('cancellation while the real router awaits a provider prevents draft persistence',async()=>{
 mode='slow';const r=await generate('Python Cancelled Generation');
 for(let i=0;i<100&&!release;i++)await new Promise(r=>setTimeout(r,10));assert.ok(release);
 assert.equal((await request(base+'/jobs/'+r.data.jobId+'/cancel','b','POST',{})).status,409);
 assert.equal((await request(base+'/jobs/'+r.data.jobId+'/cancel','a','POST',{})).status,200);release();release=null;
 assert.equal((await done(r.data.jobId)).status,'cancelled');await new Promise(r=>setTimeout(r,30));assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),0);
});
test('selected lesson and whole curriculum regeneration remain private and preserve course identity',async()=>{
 const c=await create('Python Regeneration');const first=c.course.sections[0].lessons[0];
 const r=await request(base+'/drafts/'+c.courseId+'/regenerate','a','POST',{lessonId:first._id});assert.equal(r.status,202);assert.equal((await done(r.data.jobId)).status,'completed');
 const changed=(await request(base+'/drafts/'+c.courseId)).data.course;assert.equal(changed._id,c.courseId);assert.equal(changed.sections[0].lessons[0]._id,first._id);assert.equal(changed.status,'draft');
 const full=await request(base+'/drafts/'+c.courseId+'/regenerate','a','POST',{});assert.equal(full.status,202);assert.equal((await done(full.data.jobId)).status,'completed');
});
test('validation refuses duplicate topics, malformed questions and empty sections',async()=>{
 for(const change of [data=>data.sections[1].lessons[0].title=data.sections[0].lessons[0].title,data=>data.questions[0].correct=99,data=>data.sections[0].lessons=[]]){
  const value=output();change(value);await assert.rejects(validatedDraft(value,{ownerId:'a',courseId:'test-course',title:'Validation Test'}));
 }
});


test('unavailable existing media falls back to verified external discovery for the same topic',async()=>{
 mode='existing-unavailable';const c=await create('Python External Fallback');assert.equal(c.media[0].candidates[0].source,'youtube');assert.equal(c.media[0].selected,'newvideo123');
});
test('generation deadline prevents persistence after a delayed provider response',async()=>{
 mode='slow';const r=await generate('Python Deadline');
 for(let i=0;i<100&&!release;i++)await new Promise(r=>setTimeout(r,10));assert.ok(release);
 await db.collection('aiCourseJobs').updateOne({_id:r.data.jobId},{$set:{deadline:new Date(0)}});
 assert.equal((await request(base+'/jobs/'+r.data.jobId)).data.status,'failed');release();release=null;await new Promise(r=>setTimeout(r,30));
 assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),0);
});
test('database insert failure saves no corrupt course and safe retry is possible',async()=>{
 await db.command({collMod:'courses',validator:{$expr:{$ne:['$title','Python Database Failure']}},validationLevel:'strict'});
 try{const r=await generate('Python Database Failure');assert.equal((await done(r.data.jobId)).status,'failed');assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),0);}
 finally{await db.command({collMod:'courses',validator:{}});}
 const retry=await request(base+'/generate','a','POST',{title:'Python Database Failure',retry:true});assert.equal((await done(retry.data.jobId)).status,'completed');
});
test('interrupted post-save audit recovers the valid draft idempotently without another AI call',async()=>{
 await db.collection('audit').insertOne({action:'test-marker'});
 await db.command({collMod:'audit',validator:{$expr:{$ne:['$action','course.ai_draft_saved']}}});
 const r=await generate('Python Recover Saved Draft');assert.equal((await done(r.data.jobId)).status,'failed');assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),1);
 await db.command({collMod:'audit',validator:{}});const calls=generateCount;
 const retry=await request(base+'/generate','a','POST',{title:'Python Recover Saved Draft',retry:true});assert.equal((await done(retry.data.jobId)).status,'completed');assert.equal(generateCount,calls);
 assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),1);assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId:r.data.courseId}),2);
});
test('admin-created AI drafts remain editable without pretending the admin is an instructor',async()=>{
 const r=await request(base+'/generate','admin','POST',{title:'Python Admin Draft'});assert.equal(r.status,202);
 let result;for(let i=0;i<200;i++){result=await request(base+'/jobs/'+r.data.jobId,'admin');if(['completed','failed'].includes(result.data.status))break;await new Promise(r=>setTimeout(r,10));}
 assert.equal(result.data.status,'completed');const c=(await request(base+'/drafts/'+r.data.courseId,'admin')).data.course;
 assert.equal(Object.hasOwn(c,'instructorId'),false);assert.equal((await request(base+'/drafts/'+r.data.courseId,'admin','PUT',{...c,subtitle:'Admin edited draft'})).status,200);
});

test('AI ranking cannot invent media IDs; ranking outage keeps usable curriculum without automatic associations',async()=>{
 for(const setting of ['rank-invalid','rank-fail']){mode=setting;const c=await create('Python Video Review '+setting);assert.ok(c.media.every(m=>m.selected===null));assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId:c.courseId}),0);}
});
test('existing-video search, external search and removal are scoped to editable owned drafts',async()=>{
 const c=await create('Python Resource Selection');const id=c.media[0].lessonId;
 const local=await request(base+'/drafts/'+c.courseId+'/videos/existing?lessonId='+id);assert.equal(local.status,200);assert.ok(local.data.some(c=>c.video.id===v1.id));
 assert.equal((await request(base+'/drafts/'+c.courseId+'/videos/existing?lessonId='+id,'b')).status,404);
 assert.equal((await request(base+'/drafts/'+c.courseId+'/videos/search','a','POST',{lessonId:c.media[1].lessonId})).status,200);
});

test('saving renamed or removed topics prunes stale video associations without touching source resources',async()=>{
 const c=await create('Python Topic Edit');const first=c.course.sections[0].lessons[0];
 c.course.sections[0].lessons[0].title='SQL relational joins';
 const saved=await request(base+'/drafts/'+c.courseId,'a','PUT',c.course);assert.equal(saved.status,200);
 assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId:c.courseId,lessonId:first._id}),0);
 const next=saved.data;next.sections.splice(1,1);
 assert.equal((await request(base+'/drafts/'+c.courseId,'a','PUT',next)).status,200);
 assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId:c.courseId}),0);
 assert.equal(await db.collection('courseVideoAssignments').countDocuments({_id:'existing-video'}),1);
});

test('draft mutation leases reject overlapping writes and admin publication until expiry',async()=>{
 const c=await create('Python Mutation Lease');
 await db.collection('aiCourseJobs').updateOne({_id:c.jobId},{$set:{editLeaseToken:'held-fixture-token',editLeaseUntil:new Date(Date.now()+60000)}});
 assert.equal((await request(base+'/drafts/'+c.courseId,'a','PUT',c.course)).status,409);
 assert.equal((await request('/publish/'+c.courseId,'admin','POST',{})).status,409);
 await db.collection('aiCourseJobs').updateOne({_id:c.jobId},{$set:{editLeaseUntil:new Date(0)}});
 assert.equal((await request(base+'/drafts/'+c.courseId,'a','PUT',c.course)).status,200);
});

test('draft rename rejects a title in the same workspace and allows another instructor’s title',async()=>{
 const c=await create('Python Rename Guard');
 assert.equal((await request(base+'/drafts/'+c.courseId,'a','PUT',{...c.course,title:'owned-source'})).status,409);
 assert.equal((await request(base+'/drafts/'+c.courseId)).data.course.title,'Python Rename Guard');
 assert.equal((await request(base+'/drafts/'+c.courseId,'a','PUT',{...c.course,title:'public-source'})).status,200);
});

test('job failures expose safe actionable categories, never raw provider details',async()=>{
 for(const [setting,code,fragment] of [['format-fail','AI_OUTPUT_INVALID','invalid course format'],['quota-fail','AI_RATE_LIMITED','temporarily at capacity']]){
  mode=setting;const r=await generate('Python Safe Error '+setting);const job=await done(r.data.jobId);
  assert.equal(job.status,'failed');assert.equal(job.errorCode,code);assert.match(job.error,new RegExp(fragment));assert.doesNotMatch(job.error,/private provider/);
  assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),0);
  assert.equal((await request(base+'/credits')).data.remaining,3);
 }
});


test('one invalid curriculum is repaired before persistence using the same job identity',async()=>{
 mode='invalid-once';repairCalls=0;const before=generateCount;
 const c=await create('Python Content Repair');assert.equal(c.course.status,'draft');assert.equal(generateCount,before+2);
 assert.ok(seenInput.request.validationRepair);assert.equal(await db.collection('courses').countDocuments({_id:c.courseId}),1);
});


test('three distinct daily AI courses can be generated, submitted and published; fourth is rejected',async()=>{
 for(let n=1;n<=3;n++){
  const c=await create('Python Daily Course '+n);
  assert.equal((await request(base+'/drafts/'+c.courseId+'/submit','a','POST',{})).data.status,'review');
  assert.equal((await request('/publish/'+c.courseId,'admin','POST',{})).data.status,'published');
 }
 const fourth=await generate('Python Daily Course 4');assert.equal(fourth.status,429);assert.match(fourth.data.error,/3 new courses per day/);
 const quota=await request(base+'/credits');assert.equal(quota.data.remaining,0);assert.equal(quota.data.limit,3);
 assert.equal(await db.collection('courses').countDocuments({_id:/^ai-/,status:'published'}),3);
 assert.equal((await request(base+'/generate','b','POST',{title:'Python Independent Daily Course'})).status,202);
});

test('safe retries do not consume additional new-course allowance',async()=>{
 mode='fail';const failed=await generate('Python Daily Retry');assert.equal((await done(failed.data.jobId)).status,'failed');
 assert.equal((await request(base+'/credits')).data.remaining,3);
 mode='ok';const retry=await request(base+'/generate','a','POST',{title:'Python Daily Retry',retry:true});assert.equal((await done(retry.data.jobId)).status,'completed');
 assert.equal((await request(base+'/credits')).data.remaining,2);
 for(let n=2;n<=3;n++)await create('Python Retry Quota '+n);
 assert.equal((await generate('Python Retry Quota 4')).status,429);
});

test('course AI allowance covers provider calls independently of exhausted Tutor usage',async()=>{
 await db.collection('limits').insertOne({_id:'tutor:a:fixture',count:999,expiresAt:new Date(Date.now()+86400000)});
 for(let n=0;n<15;n++)await consumeCourseAI('a',{aiLimit:20});
 await assert.rejects(consumeCourseAI('a',{aiLimit:20}),error=>error.status===429&&error.code==='AI_COURSE_BUDGET');
 await assert.rejects(consumeCourseAI('b',{aiLimit:0}),error=>error.status===503);
 assert.equal((await db.collection('limits').findOne({_id:'tutor:a:fixture'})).count,999);
});


test('concurrent duplicate generation requests reserve only one daily course slot',async()=>{
 const requests=await Promise.all([generate('Python Concurrent Allowance'),generate('Python Concurrent Allowance')]);
 assert.equal(requests[0].status,202);assert.equal(requests[1].status,202);await done(requests[0].data.jobId);
 for(let n=2;n<=3;n++)await create('Python Concurrent Quota '+n);
 assert.equal((await generate('Python Concurrent Quota 4')).status,429);
});


test('GPT selection reaches generation, video review and the existing approval flow',async()=>{
 const r=await request(base+'/generate','a','POST',{title:'Python GPT Selection',provider:'openai'});assert.equal(r.status,202);assert.equal((await done(r.data.jobId)).status,'completed');
 assert.equal(seenInput.provider,'openai');assert.equal(seenRankProvider,'openai');
 assert.equal((await request(base+'/drafts/'+r.data.courseId)).data.provider,'openai');
 assert.equal((await request(base+'/drafts/'+r.data.courseId+'/submit','a','POST',{})).data.status,'review');
 assert.equal((await request('/publish/'+r.data.courseId,'admin','POST',{})).data.status,'published');
});

test('failed Groq job can retry with GPT without duplicating the course or its daily slot',async()=>{
 mode='quota-fail';const r=await request(base+'/generate','a','POST',{title:'Python Switch Provider',provider:'groq'});assert.equal((await done(r.data.jobId)).status,'failed');
 mode='ok';const retry=await request(base+'/generate','a','POST',{title:'Python Switch Provider',provider:'openai',retry:true});assert.equal(retry.data.jobId,r.data.jobId);assert.equal((await done(retry.data.jobId)).status,'completed');assert.equal(seenInput.provider,'openai');
 assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),1);
});

test('provider options are protected, unavailable/unknown providers fail before a job is created',async()=>{
 assert.equal((await request(base+'/providers',null)).status,401);const list=await request(base+'/providers');assert.equal(list.status,200);assert.equal(JSON.stringify(list.data).includes('apiKey'),false);
 assert.equal((await request(base+'/generate','a','POST',{title:'Python Invalid Provider',provider:'unknown'})).status,400);
 assert.equal((await request(base+'/generate','a','POST',{title:'Python Unconfigured Provider',provider:'anthropic'})).status,503);
 assert.equal((await request(base+'/generate','a','POST',{title:'Removed Provider',provider:'deepseek'})).status,400);
 assert.equal(courseProvider('openai',[{id:'groq',configured:true},{id:'openai',configured:true}]),'openai');
 assert.equal(courseProvider(undefined,[{id:'groq',configured:true},{id:'openai',configured:true}]),'openai');
});


test('regeneration without a provider clears a previous manual selection and preserves course identity',async()=>{
 const r=await request(base+'/generate','a','POST',{title:'Python GPT Regeneration',provider:'openai'});assert.equal((await done(r.data.jobId)).status,'completed');
 const regen=await request(base+'/drafts/'+r.data.courseId+'/regenerate','a','POST',{});assert.equal(regen.status,202);assert.equal((await done(regen.data.jobId)).status,'completed');assert.equal(seenInput.provider,null);
 assert.equal(await db.collection('courses').countDocuments({_id:r.data.courseId}),1);
});

test('demo AI course needs review and becomes visible only in the demo catalog',async()=>{
 const userId='demo-course-owner';
 const digest=createHash('sha256').update(token(userId)).digest('hex');
 await db.collection('users').insertOne({_id:userId,role:'instructor',status:'active',verified:false,
  demoAccount:true,demoSubscription:true,simulatedSubscription:{months:1,createdAt:new Date()}});
 await db.collection('sessions').insertOne({_id:digest,userId,expiresAt:new Date(Date.now()+3600000)});
 const before=await request(base+'/credits',userId);
 assert.equal(before.status,200);assert.equal(before.data.remaining,3);
 const result=await request(base+'/generate',userId,'POST',{title:'Demo SQL Analytics',provider:'groq'});
 assert.equal(result.status,202);
 const job=await done(result.data.jobId,userId);
 assert.equal(job.status,'completed');
 const draft=await db.collection('courses').findOne({_id:result.data.courseId});
 assert.equal(draft.demoOnly,true);
 assert.equal((await request('/catalog/'+draft._id,null)).status,404);
 assert.equal((await request('/publish/'+draft._id,'admin','POST',{})).status,409);
 assert.equal((await request(base+'/drafts/'+draft._id+'/submit',userId,'POST',{})).data.status,'review');
 assert.equal((await request('/publish/'+draft._id,userId,'POST',{})).status,403);
 assert.equal((await request('/publish/'+draft._id,'admin','POST',{})).data.status,'published');
 assert.equal((await request('/catalog/'+draft._id,null)).status,200);
 process.env.DEMO_MODE='false';
 try { assert.equal((await request('/catalog/'+draft._id,null)).status,404); }
 finally { process.env.DEMO_MODE='true'; }
 assert.equal((await request(base+'/credits',userId)).data.remaining,2);
 await db.collection('users').updateOne({_id:userId},{$set:{'simulatedSubscription.createdAt':new Date('2020-01-01T00:00:00Z')}});
 assert.equal((await request(base+'/credits',userId)).status,401);
});

test('legacy failed jobs release credits only when no course was saved',async()=>{
 const day=new Date();
 await db.collection('limits').insertOne({_id:'ai-course-daily:a:'+day.toISOString().slice(0,10),
  courseIds:['legacy-failed','saved-failed'],expiresAt:new Date(+day+86400000)});
 await db.collection('aiCourseJobs').insertMany([
  {_id:'legacy-failed',ownerId:'a',courseId:'ai-missing-legacy',status:'failed'},
  {_id:'saved-failed',ownerId:'a',courseId:'owned-source',status:'failed'},
 ]);
 assert.equal((await request(base+'/credits')).data.remaining,2);
 assert.equal((await request(base+'/credits')).data.remaining,2);
});

test('GPT and Groq both fall back when the preferred provider returns its own quota error', async()=>{
 const available=[{id:'openai'},{id:'groq'}];
 for(const preferred of ['openai','groq']){
  const calls=[];
  const result=await generateWithCourseFallback(preferred,available,async selected=>{
   calls.push(selected);
   if(selected===preferred)throw Object.assign(new Error('Provider quota'),{code:'AI_RATE_LIMITED'});
   return {provider:selected};
  });
  assert.equal(calls.length,2);assert.equal(result.provider,calls[1]);assert.equal(result.fallbackFrom,preferred);
 }
 const calls=[];
 await assert.rejects(generateWithCourseFallback('openai',available,async selected=>{
  calls.push(selected);
  throw Object.assign(new Error('EduNex internal budget'),{code:'AI_COURSE_BUDGET'});
 }),{code:'AI_COURSE_BUDGET'});
 assert.deepEqual(calls,['openai']);
});

test('old persisted provider failures show current copy rather than a stale quota warning',async()=>{
 const id='test-old-gpt-error';
 await db.collection('aiCourseJobs').insertOne({_id:id,ownerId:'a',courseId:'ai-old-gpt',title:'Old draft',status:'failed',
  stage:'Generation stopped',errorCode:'AI_RATE_LIMITED',error:'AI usage limit reached.'});
 const result=await request(base+'/jobs/'+id);
 assert.equal(result.status,200);
 assert.match(result.data.error,/separate from your EduNex course allowance/);
 assert.doesNotMatch(result.data.error,/AI usage limit reached/);
});

test('default allowance lets an instructor save more than three AI courses',async()=>{
 delete process.env.AI_COURSE_DAILY_LIMIT;
 try{
  assert.deepEqual((await request(base+'/credits')).data,{limit:null,remaining:null,resetAt:null});
  for(const topic of ['Functions','Classes','Modules','Testing'])await create('Python '+topic);
  assert.equal(await db.collection('courses').countDocuments({_id:/^ai-/,ownerId:'a'}),4);
 }finally{process.env.AI_COURSE_DAILY_LIMIT='3';}
});

test('startup queue completes legacy jobs without browser polling and skips tagged jobs',async()=>{
 const job={_id:'queued-on-start',ownerId:'a',courseId:'ai-queued-on-start',title:'Python Queued Course',status:'queued',createdAt:new Date()};
 await db.collection('aiCourseJobs').insertMany([job,{...job,_id:'queued-tagged',courseId:'ai-queued-tagged',tenantId:'fixture'}]);
 const stop=serverQueue.startQueue();
 try{
  for(let i=0;i<300;i++){
   if((await db.collection('aiCourseJobs').findOne({_id:job._id})).status==='completed')break;
   await new Promise(r=>setTimeout(r,10));
  }
  assert.equal((await db.collection('courses').findOne({_id:job.courseId}))?.status,'draft');
  assert.equal((await db.collection('aiCourseJobs').findOne({_id:'queued-tagged'})).status,'queued');
 }finally{stop();}
});

test('production queue falls back across all three providers and saves one validated course',async t=>{
 const previous=Object.fromEntries(['GROQ_API_KEY','OPENAI_API_KEY','ANTHROPIC_API_KEY'].map(name=>[name,process.env[name]]));
 Object.assign(process.env,{GROQ_API_KEY:'gsk_fixture',OPENAI_API_KEY:'sk-fixture',ANTHROPIC_API_KEY:'sk-ant-fixture'});
 t.after(()=>Object.assign(process.env,previous));
 const calls=[],realFetch=globalThis.fetch;
 t.mock.method(globalThis,'fetch',async(input,options)=>{
  const host=new URL(typeof input==='string'?input:input.url||input).hostname;
  if(host==='api.groq.com'){
   calls.push('groq');
   const format=JSON.parse(options.body).response_format;
   assert.equal(format.type,'json_schema');
   assert.equal(format.json_schema.strict,true);
   assert.match(options.body,/practice with a small budget tracker/);
   assert.match(options.body,/Finish with a capstone portfolio/);
   if(calls.filter(id=>id==='groq').length===1)return Response.json({error:{code:'json_validate_failed'}},{status:400});
   assert.match(options.body,/Return one complete, concise JSON object/);
   return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(output())}}],usage:{total_tokens:83}});
  }
  if(host==='api.anthropic.com'){
   calls.push('anthropic');
   return Response.json({error:{type:'overloaded_error'}},{status:529});
  }
  if(host==='api.openai.com'){
   calls.push('openai');
   return Response.json({error:{message:'private fixture detail',code:'insufficient_quota'}},{status:429});
  }
  return realFetch(input,options);
 });
 const {admin}=await import('./admin.js');
 const app=express();
 app.use(express.json(),identity,createAICourseRouter({discover:async()=>({items:[]}),verify:async()=>null}));
 app.use('/admin',admin);
 app.use((error,req,res,next)=>res.status(error.status||500).json({error:error.message}));
 const local=app.listen(0,'127.0.0.1');
 await once(local,'listening');
 t.after(()=>{local.closeAllConnections();return new Promise(resolve=>local.close(resolve));});
 const sharedURL=url;
 url='http://127.0.0.1:'+local.address().port;
 t.after(()=>{url=sharedURL;});
 assert.deepEqual(Object.fromEntries((await request(base+'/providers')).data.map(p=>[p.id,p.status])),{openai:'available',anthropic:'available',groq:'available'});
 const payload={title:'First routed course',courseDetails:'Include hands-on practice with a small budget tracker. '+ 'Describe a real classroom assignment. '.repeat(500)+'Finish with a capstone portfolio.'};
 const submitted=await request(base+'/generate','a','POST',payload);
 assert.equal(submitted.status,202);
 const {jobId,courseId}=submitted.data;
 const result=await done(jobId);
 assert.equal(result.status,'completed',result.error);
 assert.deepEqual(calls,['anthropic','openai','groq','groq']);
 assert.equal((await request(base+'/jobs/'+jobId,'b')).status,404);
 assert.equal((await request(base+'/drafts/'+courseId)).data.fallbackFrom,'anthropic');
 assert.equal((await request(base+'/generate','a','POST',{...payload,retry:true})).data.jobId,jobId);
 assert.equal(await db.collection('courses').countDocuments({_id:courseId,ownerId:'a'}),1);
 const monitoring='/admin/ai-course-monitoring';
 assert.equal((await request(monitoring,'a')).status,403);
 const report=await request(monitoring,'admin');
 assert.equal(report.status,200,JSON.stringify(report.data));
 assert.equal(report.data.totalRequests,4);
 assert.deepEqual(report.data.switches.map(row=>row.to).sort(),['groq','openai']);
 assert.equal(report.data.states.find(row=>row.id==='openai').status,'quota_exhausted');
 assert.equal(report.data.states.find(row=>row.id==='anthropic').status,'unavailable');
 assert.doesNotMatch(JSON.stringify(report.data),/private fixture detail|sk-ant-fixture|First routed course/);
});

test('AI-generated courses use the shared Studio Builder with safe structural editing',async()=>{
 const {courseId,jobId,course}=await create('First AI course builder');
 const studio='/studio/'+courseId;
 assert.equal((await request(studio,'b','PUT',course)).status,404);
 await db.collection('aiCourseJobs').updateOne({_id:jobId},{$set:{status:'running'}});
 assert.equal((await request(studio,'a','PUT',course)).status,409);
 await db.collection('aiCourseJobs').updateOne({_id:jobId},{$set:{status:'completed'}});
 const added={title:'Instructor addition',lessons:[{title:'Additional notes',type:'text',minutes:5,content:'These notes complement the original course.',required:true}]};
 const payload={...course,sections:[...course.sections.slice(1),added]};
 const saved=await request(studio,'a','PUT',payload);
 assert.equal(saved.status,200,JSON.stringify(saved.data));
 assert.equal(saved.data.sections.at(-1).title,added.title);
 assert.equal(saved.data.sections[0]._id,course.sections[1]._id);
 assert.equal(await db.collection('courseVideoAssignments').countDocuments({courseId,lessonId:course.sections[0].lessons[0]._id}),0);
 assert.equal((await request(studio+'/status','a','POST',{status:'published'})).status,200);
 assert.equal((await request(studio,'a','PUT',{...saved.data,editCurriculum:true})).status,409);
 assert.equal((await request(studio+'/status','a','POST',{status:'unpublished'})).status,200);
 assert.equal((await request(studio)).data.canEditCurriculum,true);
 assert.equal((await request(studio,'a','PUT',{...saved.data,editCurriculum:true,sections:payload.sections})).status,200);
 await db.collection('enrollments').insertOne({_id:'builder-history-'+courseId,courseId,userId:'student',status:'active'});
 assert.equal((await request(studio)).data.canEditCurriculum,false);
 assert.equal((await request(studio,'a','PUT',{...saved.data,editCurriculum:true})).status,409);
});

test('automatic curriculum retry considers temporary rate windows and excludes billing blocks',()=>{
 const time=1_000_000;
 const states=[
  {id:'openai',status:'quota_exhausted',retryAt:new Date(time+1000)},
  {id:'anthropic',status:'available'},
  {id:'groq',status:'rate_limited',retryAt:new Date(time+60_000),rateWindow:[
   {remaining:5,resetAt:time+800},{remaining:0,resetAt:time+18_000},
  ]},
 ];
 assert.equal(nextCourseProviderWindow(states,time),time+18_250);
 assert.equal(nextCourseProviderWindow(states.slice(0,2),time),null);
 assert.equal(nextCourseProviderWindow(states,time+60_001),null);
});