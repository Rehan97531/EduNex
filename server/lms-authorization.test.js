import test from 'node:test';
import assert from 'node:assert/strict';
import {legacyContext,restrictContext,hasPermission,requirePermission,requireCourseRead,studentView,enrollmentProjection,metricView} from './authorization/authorize.js';
import {legacyRoleAllowed} from './authorization/registry.js';
import {strictUserProjection,projectUser,IDENTITY_PROJECTION} from './authorization/projections.js';
import {canonicalId,canonicalApiPath,canonicalSelectors} from './authorization/identifiers.js';
const user={_id:'instructor-a',role:'instructor'};

test('legacy bundles preserve three roles and deny unknown roles/permissions or fabricated contexts',()=>{
 for(const role of ['admin','instructor','student'])assert.equal(legacyRoleAllowed({role}),true);
 for(const role of ['superadmin','owner','technical-admin','constructor'])assert.equal(legacyRoleAllowed({role}),false);
 assert.throws(()=>legacyContext({role:'superadmin'}),{status:403});assert.throws(()=>legacyContext(null),{status:401});
 const ctx=legacyContext(user);assert.equal(hasPermission(ctx,'students.read'),true);assert.equal(hasPermission(ctx,'legacy.admin'),false);assert.equal(hasPermission(ctx,'unknown'),false);
 assert.equal(hasPermission({...ctx,permissions:['legacy.admin']},'legacy.admin'),false);assert.throws(()=>requirePermission(ctx,'legacy.admin'),{status:403});
});

test('server restrictions only intersect rights and never union admin privileges',()=>{
 const ctx=legacyContext(user),limited=restrictContext(ctx,['students.read','courses.read','legacy.admin']);
 assert.deepEqual(limited.permissions,['courses.read','students.read']);assert.ok(Object.isFrozen(limited.permissions));
 assert.throws(()=>restrictContext(ctx,['made.up']),{status:400});assert.throws(()=>requireCourseRead(limited,{_id:'b',instructorId:'instructor-b',ownerId:'instructor-a'}),{status:404});
 requireCourseRead(limited,{_id:'a',instructorId:'instructor-a'});
});

test('directory, progress and assessment fields and queries are independent',()=>{
 const ctx=legacyContext(user),record={_id:'e',completed:['l'],lastAt:new Date(),attempts:[{lessonId:'q',score:80,passed:true,submittedAt:new Date()}]},lessons=[{_id:'l',required:true},{_id:'q',title:'Quiz'}];
 const directory=restrictContext(ctx,['courses.read','students.read']);assert.deepEqual(studentView(directory,record,'Name',lessons),{_id:'e',name:'Name'});assert.deepEqual(enrollmentProjection(directory),{userId:1});assert.deepEqual(metricView(directory,{enrolled:2,engaged:1,finished:1}),{enrolled:2});
 const progress=restrictContext(ctx,['students.read','progress.read']);const p=studentView(progress,record,'Name',lessons);assert.equal(p.percent,100);assert.equal('quizzes' in p,false);assert.equal('attempts' in enrollmentProjection(progress),false);
 const scores=restrictContext(ctx,['students.read','assessments.read']);const s=studentView(scores,record,'Name',lessons);assert.equal(s.quizzes[0].score,80);assert.equal('percent' in s,false);assert.equal('lastAt' in s,false);assert.equal('completed' in enrollmentProjection(scores),false);
 assert.throws(()=>studentView(restrictContext(ctx,[]),record,'Name',lessons),{status:403});
});

test('user projections are inclusion-only, allowlisted and cannot return secret fields',()=>{
 for(const value of [{},{name:0},{_id:0},{name:1,email:1},{name:1,learningGoal:0},{password:1},{'profile.password':1},Object.create({name:1})])assert.throws(()=>strictUserProjection(value),{status:400});
 assert.deepEqual(strictUserProjection({name:1,_id:0}),{name:1,_id:0});assert.equal('password' in IDENTITY_PROJECTION,false);
 assert.deepEqual(projectUser({_id:'u',name:'Learner',password:'private',internalToken:'private'},{name:1,_id:0}),{name:'Learner'});
});

test('canonical identifiers preserve actual opaque and download IDs but reject malicious forms',()=>{
 for(const id of ['react','8b26d268-648c-4de2-81c6-68e313fbebd6','course_A-2'])assert.equal(canonicalId(id),id);
 for(const id of ['',null,{},['react'],'../react','react/lesson','react%2fadmin','a.b','a:b','a\\b','a\0b','x'.repeat(61)])assert.throws(()=>canonicalId(id),{status:400});
 assert.equal(canonicalId('lesson-a:assignments',{compound:true,max:100}),'lesson-a:assignments');assert.throws(()=>canonicalId('lesson-a:secrets',{compound:true,max:100}),{status:400});
});

test('encoded paths reject encoded IDs/separators/double encoding without touching query text',()=>{
 for(const url of ['/studio/%72eact','/studio/react%2fadmin','/studio/react%252Fadmin','/studio/%5cadmin','/studio/%00','/studio/%ZZ'])assert.throws(()=>canonicalApiPath({url},{},()=>{}),{status:400});
 let count=0;for(const url of ['/courses/react/downloads/lesson-a%3Anotes','/youtube/search?q=Roman%20Urdu','/catalog'])canonicalApiPath({url},{},()=>count++);assert.equal(count,3);
});

test('body/query selectors cannot use NoSQL objects or arrays, while optional empty values survive',()=>{
 for(const body of [{courseId:{$ne:null}},{userId:['student']},{instructorId:'admin/other'}])assert.throws(()=>canonicalSelectors({body,query:{}},{},()=>{}),{status:400});
 let called=false;canonicalSelectors({body:{instructorId:null,courseId:''},query:{}},{},()=>called=true);assert.equal(called,true);
});
