import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createIsolatedMongo } from './test-support/isolated-mongo.js';
import { trustedMongo } from './tenancy/mongo-adapters.js';
import { resolveTenantContext } from './tenancy/context.js';
import { resolvePlatformContext, requirePlatformPermission } from './tenancy/platform-policy.js';
import { createTenantRepository } from './tenancy/repository.js';
import { tenantSchema, membershipSchema } from './tenancy/models.js';

let run, db, adapters, a, b;
const reject = status => e => e.status === status;
before(async () => {
  run = await createIsolatedMongo(); db = run.connection.db; adapters = trustedMongo(run.connection);
  await db.collection('tenants').createIndex({slug:1},{unique:true});
  await db.collection('tenantMemberships').createIndex({tenantId:1,userId:1},{unique:true});
  await db.collection('tenants').insertMany([
    {_id:'A',slug:'academy-a',ownerUserId:'a',status:'active'},
    {_id:'B',slug:'academy-b',ownerUserId:'b',status:'active'},
  ]);
  await db.collection('tenantMemberships').insertMany(['A','B'].map(t=>({
    _id:'membership-'+t,tenantId:t,userId:t.toLowerCase(),role:'owner',status:'active',revision:1,permissions:[],assignedCourseIds:[],
  })));
  await db.collection('courses').insertMany([
    {_id:'course-A',tenantId:'A',title:'Private A',status:'draft',createdAt:new Date(),sections:[]},
    {_id:'course-B',tenantId:'B',title:'Private B',status:'draft',createdAt:new Date(),sections:[]},
    {_id:'legacy',title:'Legacy',status:'published',sections:[]},
  ]);
  const ctx = async (tenantId,userId)=>resolveTenantContext({
    user:{_id:userId,status:'active',verified:true,role:'admin'},tenantId,...adapters,
  });
  a=await ctx('A','a');b=await ctx('B','b');
});
after(async()=>{if(run)console.log('NATIVE_CLEANUP '+JSON.stringify(await run.close()));});
test('actual Mongo adapters isolate A/B reads/counts and preserve native BSON dates',async()=>{
  const ra=createTenantRepository({context:a,collections:adapters.collections,resource:'courses'});
  const rb=createTenantRepository({context:b,collections:adapters.collections,resource:'courses'});
  assert.deepEqual((await ra.find()).map(c=>c._id),['course-A']);
  assert.equal(await ra.count(),1);assert.equal(await rb.count(),1);
  assert.equal(await ra.findOne({_id:'course-B'}),null);
  assert.equal(await rb.findOne({_id:'course-A'}),null);
  assert.equal(await ra.findOne({_id:'legacy'}),null);
  assert.ok((await ra.findOne({_id:'course-A'})).createdAt instanceof Date);
});
test('actual Mongo writes are scoped; foreign writes, rebinding and unsafe APIs remain denied',async()=>{
  const r=createTenantRepository({context:a,collections:adapters.collections,resource:'courses'});
  await assert.rejects(r.update({_id:'course-B'},{title:'Hijacked'}),reject(404));
  await assert.rejects(r.remove({_id:'course-B'}),reject(404));
  await assert.rejects(r.update({_id:'course-A'},{tenantId:'B'}),reject(400));
  await assert.rejects(r.update({_id:'course-A'},{title:'x'},{upsert:true}),reject(400));
  assert.throws(()=>r.aggregate([{$lookup:{from:'users'}}]),reject(400));
  await r.insert({_id:'temporary-A',title:'Temporary',status:'draft'});
  assert.equal((await db.collection('courses').findOne({_id:'temporary-A'})).tenantId,'A');
  assert.equal((await r.update({_id:'temporary-A'},{title:'Changed'})).modifiedCount,1);
  assert.equal((await r.remove({_id:'temporary-A'})).deletedCount,1);
  assert.equal((await db.collection('courses').findOne({_id:'course-B'})).title,'Private B');
});
test('real authority queries enforce ownership/revocation and explicit platform grants',async()=>{
  await assert.rejects(resolveTenantContext({user:{_id:'a',status:'active',verified:true},tenantId:'B',...adapters}),reject(403));
  await db.collection('tenantMemberships').updateOne({_id:'membership-A'},{$set:{status:'revoked'}});
  await assert.rejects(resolveTenantContext({user:{_id:'a',status:'active',verified:true},tenantId:'A',...adapters}),reject(403));
  await db.collection('tenantMemberships').updateOne({_id:'membership-A'},{$set:{status:'active'}});
  const now=Date.now();
  await db.collection('platformGrants').insertOne({_id:'grant-a',userId:'a',status:'active',revision:1,
    permissions:['platform.overview.read'],approvalId:'approval-a',approvedBy:'different-approver',
    approvedAt:new Date(now-20000),startsAt:new Date(now-10000),expiresAt:new Date(now+60000)});
  const ctx=await resolvePlatformContext({user:{_id:'a',role:'student',status:'active',verified:true},grantId:'grant-a',...adapters});
  requirePlatformPermission(ctx,'platform.overview.read');
  await assert.rejects(resolvePlatformContext({user:{_id:'b',role:'admin',status:'active',verified:true},grantId:'grant-a',...adapters}),reject(403));
});
test('unique schema indexes are enforced on the disposable database only',async()=>{
  assert.equal(tenantSchema.options.autoIndex,false);assert.equal(membershipSchema.options.autoCreate,false);
  await assert.rejects(db.collection('tenants').insertOne({_id:'collision',slug:'academy-a'}),e=>e.code===11000);
  await assert.rejects(db.collection('tenantMemberships').insertOne({_id:'collision',tenantId:'A',userId:'a'}),e=>e.code===11000);
  assert.equal((await db.collection('tenants').findOne({_id:'A'})).ownerUserId,'a');
});
test('native sessions propagate and a session from another client is rejected before query',async()=>{
  const good=run.connection.getClient().startSession();
  const other=await new mongoose.Mongoose().createConnection(run.uri).asPromise();
  const wrong=other.getClient().startSession();
  try{
    const r=createTenantRepository({context:a,collections:adapters.collections,resource:'courses',session:good});
    assert.equal(await r.count(),1);
    const bad=createTenantRepository({context:a,collections:adapters.collections,resource:'courses',session:wrong});
    await assert.rejects(bad.count(),reject(400));
  }finally{await good.endSession();await wrong.endSession();await other.close();}
});
test('cleanup refuses a missing marker without dropping records',async()=>{
  const marker=await db.collection('p1bRunOwnership').findOne({_id:run.runId});
  await db.collection('p1bRunOwnership').deleteOne({_id:run.runId});
  try{await assert.rejects(run.close(),/marker mismatch/);assert.equal(await db.collection('courses').countDocuments(),3);}
  finally{await db.collection('p1bRunOwnership').insertOne(marker);}
});
test.skip('multi-document transactions require a separately provisioned disposable replica set',()=>{});

test('real Mongo assignment predicates exclude an unassigned course in the same academy',async()=>{
 await db.collection('courses').insertOne({_id:'course-A2',tenantId:'A',title:'Unassigned A',status:'draft',sections:[]});
 await db.collection('tenantMemberships').insertOne({_id:'m-teacher',tenantId:'A',userId:'teacher',role:'instructor',status:'active',revision:1,permissions:['courses.update'],assignedCourseIds:['course-A']});
 try{
  const ctx=await resolveTenantContext({user:{_id:'teacher',status:'active',verified:true},tenantId:'A',...adapters});
  const r=createTenantRepository({context:ctx,collections:adapters.collections,resource:'courses'});
  assert.deepEqual((await r.find()).map(x=>x._id),['course-A']);assert.equal(await r.count(),1);
  assert.equal(await r.findOne({_id:'course-A2'}),null);
  await assert.rejects(r.update({_id:'course-A2'},{title:'Hijacked'}),reject(404));
  assert.equal((await db.collection('courses').findOne({_id:'course-A2'})).title,'Unassigned A');
 }finally{await db.collection('courses').deleteOne({_id:'course-A2'});await db.collection('tenantMemberships').deleteOne({_id:'m-teacher'});}
});
