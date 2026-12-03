import {Router} from 'express';
import {authorizationFor,requirePermission} from './authorization/authorize.js';
import {role} from './auth.js';
import {assert,audit,demo,notify,now,string,throttle} from './db.js';
import {findInstructorCourse,instructorCourseIds,instructorCourses,instructorPayments} from './instructor-courses.js';
import {legacyDb as db} from './tenancy/legacy-boundary.js';

async function learningProgress(req,res){
  requirePermission(authorizationFor(req),'assessments.read');
  const courseId=string(req.query.courseId,60);
  await throttle('learning-progress:'+req.user._id,30,60000);
  const instructor=req.user.role==='instructor';
  if(instructor)await findInstructorCourse(req.user._id,courseId);
  else assert(await db('courses').findOne({_id:courseId},{projection:{_id:1}}),404,'Course not found.');
  const results=await db('practiceAttempts').aggregate([
    {$match:{courseId,submittedAt:{$exists:true},...(instructor&&{tenantId:{$exists:false}})}},
    {$group:{_id:'$result.type',count:{$sum:1},average:{$avg:'$result.score'}}},
  ]).toArray();
  const scored=results.find(item=>item._id==='scored');
  res.json({scored:scored?.count||0,advisory:results.find(item=>item._id==='advisory')?.count||0,
    average:scored?Math.round(scored.average):null});
}

async function certificateScope(req){
  if(req.user.role!=='instructor')return {};
  return {courseId:{$in:await instructorCourseIds(req.user._id)},tenantId:{$exists:false}};
}

async function certificates(req,res){
  const rows=await db('enrollments').find({...await certificateScope(req),'certificate.code':{$exists:true}},
    {projection:{certificate:1,status:1}}).sort({'certificate.issuedAt':-1}).limit(100).toArray();
  res.json(rows.map(row=>({...row.certificate,status:row.certificate.revokedAt||row.status!=='active'?'revoked':'valid'})));
}

async function revokeCertificate(req,res){
  const record=await db('enrollments').findOneAndUpdate({...await certificateScope(req),'certificate.code':req.params.code,
    'certificate.revokedAt':{$exists:false}},{$set:{'certificate.revokedAt':now()}});
  assert(record,404,'No active certificate uses that code.');
  await audit(req.user._id,'certificate.revoked',req.params.code);
  const actor=req.user.role==='instructor'?'your instructor':'an administrator';
  await notify(record.userId,'certificate-revoked:'+req.params.code,'A certificate has been revoked by '+actor+'.');
  res.json({ok:true});
}
export const studioRecords={learningProgress,certificates,revokeCertificate};
export const studioRecordRoutes=Router();
studioRecordRoutes.get('/studio/learning-progress',role('instructor'),learningProgress);
studioRecordRoutes.get('/studio/certificates',role('instructor'),certificates);
studioRecordRoutes.post('/studio/certificates/:code/revoke',role('instructor'),revokeCertificate);

studioRecordRoutes.get('/studio/reports',role('instructor'),async(req,res)=>{
  const filter=instructorCourses(req.user._id);
  const courses=await db('courses').find(filter,{projection:{title:1}}).sort({title:1}).toArray();
  const courseId={$in:courses.map(course=>course._id)}, owned={courseId,tenantId:{$exists:false}};
  const payments={...owned,...instructorPayments(req.user._id)};
  const at=now(), since=new Date(+at-30*86400000), firstMonth=new Date(Date.UTC(at.getUTCFullYear(),at.getUTCMonth()-5,1));
  const [metrics,sales,revenueTrend,demoRevenueTrend,trend,ai]=await Promise.all([
    db('enrollments').aggregate([
      {$match:{...owned,status:'active'}},
      {$group:{_id:'$courseId',enrolled:{$sum:1},
        engaged:{$sum:{$cond:[{$gt:[{$size:{$ifNull:['$completed',[]]}},0]},1,0]}},
        finished:{$sum:{$cond:['$finishedAt',1,0]}}}},
    ]).toArray(),
    db('orders').aggregate([{$match:{...payments,status:'paid',currency:'usd'}},{$group:{_id:'$courseId',amount:{$sum:'$amount'}}}]).toArray(),
    db('orders').aggregate([{$match:{...payments,status:'paid',currency:'usd',paidAt:{$gte:firstMonth}}},
      {$group:{_id:{$dateToString:{date:'$paidAt',format:'%Y-%m'}},amount:{$sum:'$amount'}}}]).toArray(),
    demo()?db('demoPayments').aggregate([
      {$match:{...payments,status:'approved',currency:'usd'}},
      {$set:{paymentDate:{$ifNull:['$completedAt',{$ifNull:['$reviewedAt','$createdAt']}]}}},
      {$match:{paymentDate:{$gte:firstMonth}}},
      {$group:{_id:{$dateToString:{date:'$paymentDate',format:'%Y-%m'}},amount:{$sum:'$amount'}}},
    ]).toArray():[],
    db('enrollments').aggregate([
      {$match:{...owned,status:'active'}},
      {$project:{points:[{type:'Enrollment',at:'$createdAt'},{type:'Completion',at:'$finishedAt'}]}},
      {$unwind:'$points'},{$match:{'points.at':{$gte:since}}},
      {$group:{_id:{date:{$dateToString:{date:'$points.at',format:'%Y-%m-%d'}},type:'$points.type'},count:{$sum:1}}},
      {$sort:{'_id.date':1}},
    ]).toArray(),
    db('tutor').aggregate([{$match:owned},{$group:{_id:'$provider',requests:{$sum:1},tokens:{$sum:'$tokens'}}}]).toArray(),
  ]);
  const counts=new Map(metrics.map(m=>[m._id,m])),amounts=new Map(sales.map(s=>[s._id,s.amount]));
  const items=courses.map(course=>({...course,metrics:counts.get(course._id)||{enrolled:0,engaged:0,finished:0},
    revenue:amounts.get(course._id)||0}));
  res.json({items,demoMode:demo(),trend,ai,revenueTrend,demoRevenueTrend,
    completions:metrics.reduce((total,row)=>total+row.finished,0),enrollments:metrics.reduce((total,row)=>total+row.enrolled,0)});
});
