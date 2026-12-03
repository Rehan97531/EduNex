import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {once} from 'node:events';
import {createIsolatedMongo} from './test-support/isolated-mongo.js';
import {installTenantReadIntegration} from './tenancy/route-context.js';
import {trustedMongo} from './tenancy/mongo-adapters.js';
import {passwordHash} from './auth.js';
import {courseReadDb} from './tenancy/route-context.js';

let run,db,server,base;const cookies={};
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const la='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',lb='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const when=new Date();
function course(id,lesson,title,tenantId,ownerId){
 return {_id:id,...(tenantId&&{tenantId}),ownerId,instructorId:ownerId,title,subtitle:title,description:title,
 category:tenantId?'Private category '+tenantId:'Legacy category',language:'English',level:'Beginner',price:0,currency:'usd',
 status:'published',theme:'node',tags:[],outcomes:['Learn'],prerequisites:'',certificate:{enabled:true,requireQuizPass:true},createdAt:when,updatedAt:when,
 sections:[{_id:'section-'+(tenantId||'L'),title:'Study',lessons:[
 {_id:lesson,title:'Notes',type:'text',minutes:5,required:true,preview:true,content:title+' private explanation'},
 {_id:lesson+'v',title:'Video',type:'video',minutes:5,required:false,preview:false,content:'Video note',fileId:'asset-'+(tenantId||'L'),downloadAllowed:true},
 ]}]};
}
const enrollment=(id,userId,courseId,tenantId)=>({_id:id,userId,courseId,...(tenantId&&{tenantId}),status:'active',source:'free',
 completed:[],attempts:[],createdAt:when});
const request=async(path,who,{method='GET',body,headers={}}={})=>{
 const r=await fetch(base+'/api'+path,{method,headers:{...(cookies[who]?{Cookie:cookies[who]}:{}),...(body?{'Content-Type':'application/json'}:{}),...headers},
 ...(body?{body:JSON.stringify(body)}:{})});
 return {status:r.status,json:()=>r.json(),text:()=>r.text(),bytes:async()=>Buffer.from(await r.arrayBuffer()),headers:r.headers};
};
before(async()=>{
 process.env.NODE_ENV='test';process.env.DEMO_MODE='true';process.env.SMTP_URL='';
 for(const key of ['OPENAI_API_KEY','ANTHROPIC_API_KEY','GROQ_API_KEY','YOUTUBE_DATA_API_KEY','YOUTUBE_API_KEY','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET'])process.env[key]='';
 process.env.APP_URL='http://localhost:5173';
 run=await createIsolatedMongo();db=run.connection.db;
 process.env.MONGO_URL=run.uri;await mongoose.connect(run.uri);
 const password=await passwordHash('P1B-isolated-only-2026!');
 const roles={a:'student',b:'instructor',sa:'student',sb:'student',shared:'student',bad:'student',admin:'admin',reader:'instructor'};
 await db.collection('users').insertMany(Object.entries(roles).map(([_id,role])=>({_id,role,name:'Fixture '+_id,email:_id+'@p1b.test',status:'active',verified:true,password,createdAt:when})));
 await db.collection('tenants').insertMany([{_id:'A',ownerUserId:'a',slug:'a',status:'active'},{_id:'B',ownerUserId:'b',slug:'b',status:'active'}]);
 await db.collection('tenantMemberships').insertMany([
 ...['A','B'].map(t=>({_id:'m-'+t,tenantId:t,userId:t.toLowerCase(),role:'owner',status:'active',revision:1,permissions:[],assignedCourseIds:[]})),
 {_id:'m-reader',tenantId:'A',userId:'reader',role:'instructor',status:'active',revision:1,permissions:[],assignedCourseIds:[A]},
 ]);
 await db.collection('courses').insertMany([course(A,la,'Private A','A','a'),course(B,lb,'Private B','B','b'),course('legacy','legacy-lesson','Legacy public',null,'admin')]);
 await db.collection('enrollments').insertMany([enrollment('enr-sa','sa',A,'A'),enrollment('enr-sb','sb',B,'B'),
 enrollment('enr-shared-A','shared',A,'A'),enrollment('enr-shared-B','shared',B,'B'),enrollment('enr-bad','bad',A,'B')]);
 const bytes=Buffer.alloc(64);bytes.write('ftyp',4);
 await db.collection('assets').insertMany([{_id:'asset-A',tenantId:'A',ownerId:'a',type:'video/mp4',name:'a.mp4',bytes},
 {_id:'asset-B',tenantId:'B',ownerId:'b',type:'video/mp4',name:'b.mp4',bytes}]);
 await db.collection('courseVideoAssignments').insertMany([
 {_id:A+':'+la+':abcdefghijk',tenantId:'A',courseId:A,lessonId:la,status:'official',video:{id:'abcdefghijk',title:'Approved A'}},
 {_id:B+':'+lb+':lmnopqrstuv',tenantId:'B',courseId:B,lessonId:lb,status:'official',video:{id:'lmnopqrstuv',title:'Approved B'}},
 {_id:'malformed',tenantId:'B',courseId:A,lessonId:la,status:'official',video:{id:'zzzzzzzzzzz',title:'Foreign B linked wrongly'}},
 ]);
 await db.collection('orders').insertMany([{_id:'order-A',tenantId:'A',userId:'sa',courseId:A,title:'Private A',status:'paid',amount:1000,currency:'usd',createdAt:when},
 {_id:'order-B',tenantId:'B',userId:'sb',courseId:B,title:'Private B',status:'paid',amount:9000,currency:'usd',createdAt:when}]);
 await db.collection('tutorConversations').insertMany([{_id:'chat-A',tenantId:'A',userId:'shared',courseId:A,title:'Chat A',createdAt:when,updatedAt:when},
 {_id:'chat-B',tenantId:'B',userId:'shared',courseId:B,title:'Chat B',createdAt:when,updatedAt:when}]);
 await db.collection('tutor').insertMany([{_id:'message-A',tenantId:'A',userId:'shared',courseId:A,conversationId:'chat-A',question:'Secret A question',answer:'Secret A answer',createdAt:when},
 {_id:'message-B',tenantId:'B',userId:'shared',courseId:B,conversationId:'chat-B',question:'Secret B question',answer:'Secret B answer',createdAt:when}]);
 const {app}=await import('./app.js');await installTenantReadIntegration(mongoose.connection,run);
 server=app.listen(0,'127.0.0.1');await once(server,'listening');base='http://127.0.0.1:'+server.address().port;
 for(const who of Object.keys(roles)){
  const r=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:who+'@p1b.test',password:'P1B-isolated-only-2026!'})});
  assert.equal(r.status,200);cookies[who]=r.headers.get('set-cookie').split(';')[0];
 }
});
after(async()=>{if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}
 await mongoose.connection.close();if(run)console.log('HTTP_CLEANUP '+JSON.stringify(await run.close()));});
test('actual session-authenticated studio routes require membership, not global admin or actor role',async()=>{
 assert.equal((await request('/studio/'+A,'a')).status,200);
 assert.equal((await db.collection('users').findOne({_id:'a'})).role,'student'); // global student, valid academy owner
 assert.equal((await request('/studio/'+B,'b')).status,200);
 for(const [who,id]of [['a',B],['b',A],['sa',A],['admin',A]])assert.equal((await request('/studio/'+id,who)).status,403);
 const own=await request('/studio','a',{headers:{'x-edunex-academy':'A'}});
 assert.equal(own.status,200);const dto=await own.json();assert.equal(dto.items.length,1);assert.equal(dto.items[0]._id,A);assert.equal(dto.items[0].revenue,1000);
 const reader=await request('/studio','reader',{headers:{'x-edunex-academy':'A'}});const read=await reader.json();
 assert.equal(read.items[0].salesAvailable,false);assert.equal(Object.hasOwn(read.items[0],'revenue'),false);
 assert.equal((await request('/studio','reader',{headers:{'x-edunex-academy':'B'}})).status,403);
});
test('actual roster and own learning respect academy/user projections and mismatched enrollment metadata',async()=>{
 const r=await request('/studio/'+A+'/roster','a');assert.equal(r.status,200);const rows=await r.json();
 assert.deepEqual(rows.map(x=>x.name).sort(),['Fixture sa','Fixture shared']);
 assert.equal(JSON.stringify(rows).includes('Fixture sb'),false);assert.equal(JSON.stringify(rows).includes('password'),false);
 const own=await request('/me/learning','shared');assert.equal(own.status,200);const list=await own.json();
 assert.deepEqual(list.items.map(x=>x._id).sort(),[A,B]);
 assert.equal((await request('/courses/'+A+'/player','bad')).status,403);
 assert.equal((await request('/courses/'+B+'/player','sa')).status,403);
 for(const id of [A,B])assert.equal((await request('/courses/'+id+'/player','shared')).status,200);
});
test('real private player/file/download routes retain redaction, BSON bytes, ranges and history binding',async()=>{
 const player=await request('/courses/'+A+'/player','sa');const p=await player.json();
 assert.equal(p.sections[0].lessons[0].videoCount,1); // malformed B child is excluded
 const lesson=await request('/courses/'+A+'/lessons/'+la,'sa');const dto=await lesson.json();
 assert.equal(Object.hasOwn(dto,'fileId'),false);assert.equal(dto.content,'Private A private explanation');
 const path='/courses/'+A+'/lessons/'+la+'v/file';
 const full=await request(path,'sa');assert.equal(full.status,200);assert.equal((await full.bytes()).length,64);
 const part=await request(path,'sa',{headers:{Range:'bytes=0-7'}});assert.equal(part.status,206);assert.equal((await part.bytes()).length,8);
 assert.equal((await request(path,'sb')).status,403);
 const manifest=await request('/courses/'+A+'/downloads','sa');assert.equal(manifest.status,200);const data=await manifest.json();
 assert.ok(data.items.some(x=>x.kind==='videos'));
 const zip=await request('/courses/'+A+'/download-package','sa',{method:'POST',body:{kind:'all'}});
 assert.equal(zip.status,200);assert.equal((await zip.bytes()).subarray(0,2).toString(),'PK');
 const history=await db.collection('downloadHistory').findOne({userId:'sa'});
 assert.equal(history.tenantId,'A');assert.equal(history.courseId,A);
});
test('actual Tutor history routes enforce both course and owner even for a shared global student',async()=>{
 const chats=await request('/courses/'+A+'/tutor/conversations','shared');assert.equal(chats.status,200);
 assert.equal(JSON.stringify(await chats.json()).includes('Chat B'),false);
 const own=await request('/courses/'+A+'/tutor?conversationId=chat-A','shared');assert.equal(own.status,200);
 assert.equal((await own.json())[0].question,'Secret A question');
 assert.equal((await request('/courses/'+A+'/tutor?conversationId=chat-B','shared')).status,404);
 assert.equal((await request('/courses/'+A+'/tutor?conversationId=chat-A&before=message-B','shared')).status,404);
 assert.equal((await request('/courses/'+A+'/tutor?conversationId=chat-A','sa')).status,404);
 assert.equal((await request('/courses/'+B+'/tutor','sa')).status,403);
});
test('public catalog/discovery/options and legacy reports never expose private published courses',async()=>{
 for(const path of ['/catalog','/catalog-stats','/discovery?q=Private','/videos/course-options']){
  const r=await request(path,'sa');assert.equal(r.status,200);
  const text=await r.text();assert.equal(text.includes('Private B'),false);assert.equal(text.includes('Private A'),false);
 }
 for(const id of [A,B])assert.equal((await request('/catalog/'+id,'sa')).status,404);
 const legacy=await request('/studio','admin');assert.equal(legacy.status,200);
 const result=await legacy.json();assert.deepEqual(result.items.map(c=>c._id),['legacy']);
 const overview=await request('/admin/overview','admin');assert.equal(overview.status,200);
 assert.equal(JSON.stringify(await overview.json()).includes('Private B'),false);
});
test('unsupported tenant writes and selector tampering have no business side effects',async()=>{
 const names=['courses','enrollments','orders','assets','tutor','tutorConversations','demoPayments','activity','lessonVideoRecommendations'];
 const snapshot=async()=>Object.fromEntries(await Promise.all(names.map(async n=>[n,JSON.stringify(await db.collection(n).find({}).sort({_id:1}).toArray())])));
 const before=await snapshot();
 const targets=[
 ['/courses/'+A+'/enroll','sa',{}],
 ['/courses/'+A+'/lessons/'+la+'/complete','sa',{}],
 ['/courses/'+A+'/tutor','shared',{question:'Do not send',conversationId:'chat-A'}],
 ['/courses/'+A+'/tutor/message-A/regenerate','shared',{conversationId:'chat-A'}],
 ['/courses/'+A+'/checkout','sa',{}],
 ['/demo-payments','sa',{courseId:A,amount:0,currency:'usd'}],
 ['/studio/'+A+'/status','admin',{status:'unpublished'}],
 ['/studio/assets','admin',{forCourseId:A,type:'video/mp4',data:'AAAA'}],
 ['/admin/orders/order-A/refund','admin',{approve:true}],
 ];
 for(const[path,who,body]of targets)assert.equal((await request(path,who,{method:'POST',body})).status,403,path);
 assert.equal((await request('/studio/'+A,'a',{headers:{'x-edunex-academy':'B'}})).status,400);
 assert.equal((await request('/studio?tenantId=A','a',{headers:{'x-edunex-academy':'A'}})).status,400);
 assert.deepEqual(await snapshot(),before);
});
test('legacy free enrollment, learning and own payment history remain usable',async()=>{
 const enroll=await request('/courses/legacy/enroll','sa',{method:'POST',body:{}});assert.equal(enroll.status,200);
 const lesson=await request('/courses/legacy/lessons/legacy-lesson','sa');assert.equal(lesson.status,200);
 const complete=await request('/courses/legacy/lessons/legacy-lesson/complete','sa',{method:'POST',body:{}});
 assert.equal(complete.status,200);
 const record=await db.collection('enrollments').findOne({userId:'sa',courseId:'legacy'});
 assert.ok(record.completed.includes('legacy-lesson'));assert.ok(record.certificate?.code);assert.equal(Object.hasOwn(record,'tenantId'),false);
 const certificate=await request('/certificates/'+record.certificate.code);assert.equal(certificate.status,200);
 const orders=await request('/me/orders','sa');assert.equal(orders.status,200);
 assert.deepEqual((await orders.json()).map(o=>o._id),['order-A']);
});

test('signed webhook and direct helpers reject tenant records before provider work or mutation',async()=>{
 const {default:Stripe}=await import('stripe');
 const https=await import('node:https');const originalRequest=https.default.request;
 const realFetch=globalThis.fetch;let outbound=0;
 await db.collection('orders').updateOne({_id:'order-A'},{$set:{stripeSessionId:'cs_owned_A',paymentIntent:'pi_owned_A',stripeLivemode:false}});
 const before=await db.collection('orders').findOne({_id:'order-A'});
 process.env.STRIPE_SECRET_KEY='sk_test_p1b_signature_fixture';process.env.STRIPE_WEBHOOK_SECRET='whsec_p1b_signature_fixture';
 https.default.request=()=>{outbound++;throw new Error('External transport blocked in isolated test');};
 globalThis.fetch=(url,options)=>{if(!String(url).startsWith(base)){outbound++;throw new Error('External transport blocked');}return realFetch(url,options);};
 try{
  for(const [type,object]of [
   ['checkout.session.completed',{id:'cs_owned_A',metadata:{orderId:'order-A'}}],
   ['checkout.session.completed',{id:'cs_owned_A',metadata:{}}],
   ['charge.refunded',{id:'ch_owned_A',payment_intent:'pi_owned_A'}],
  ]){
   const payload=JSON.stringify({id:'evt_'+type,livemode:false,type,data:{object}});
   const signature=Stripe.webhooks.generateTestHeaderString({payload,secret:process.env.STRIPE_WEBHOOK_SECRET});
   const response=await fetch(base+'/api/webhooks/stripe',{method:'POST',headers:{'Content-Type':'application/json','stripe-signature':signature},body:payload});
   assert.equal(response.status,403);
  }
  const {enrollment}=await import('./learning.js');const {fulfill}=await import('./billing.js');
  const {setCourseStatus}=await import('./courses.js');const {queueCourseVideos}=await import('./video-recommendations.js');
  for(const action of [
   ()=>enrollment('sa',A,'payment'),()=>fulfill('order-A',{}),
   ()=>setCourseStatus(A,'archived','admin',''),()=>queueCourseVideos(course(A,la,'Private A','A','a')),
  ])await assert.rejects(action(),e=>e.status===403);
  assert.equal(outbound,0);assert.deepEqual(await db.collection('orders').findOne({_id:'order-A'}),before);
 }finally{https.default.request=originalRequest;globalThis.fetch=realFetch;process.env.STRIPE_SECRET_KEY='';process.env.STRIPE_WEBHOOK_SECRET='';}
});
test('background claim filters cannot run a tagged course job or leak it through legacy reads',async()=>{
 await db.collection('lessonVideoRecommendations').insertOne({_id:A+':'+la,tenantId:'A',courseId:A,lessonId:la,version:'fixture',nextAttemptAt:new Date(0)});
 const before=await db.collection('lessonVideoRecommendations').findOne({_id:A+':'+la});
 const realFetch=globalThis.fetch;let outbound=0;
 process.env.YOUTUBE_DATA_API_KEY='p1b_fake_transport_only';
 globalThis.fetch=(...args)=>{outbound++;throw new Error('No external YouTube call allowed');};
 try{
  const {runVideoDiscoveryBatch}=await import('./video-recommendations.js');await runVideoDiscoveryBatch();
  assert.equal(outbound,0);
  assert.deepEqual(await db.collection('lessonVideoRecommendations').findOne({_id:A+':'+la}),before);
 }finally{globalThis.fetch=realFetch;process.env.YOUTUBE_DATA_API_KEY='';}
});
