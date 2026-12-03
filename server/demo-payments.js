import { Router } from 'express';
import { role } from './auth.js';
import {findInstructorCourse, instructorCourseIds, instructorPayments} from './instructor-courses.js';
import { assert, demo, duplicate, id, notify, now, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { enrollment } from './learning.js';

export const demoPayments = Router();
const pageSize = 20;
import { ownHistoryDb } from './tenancy/own-reads.js';
const states = ['pending', 'approved', 'rejected'];
const studentFields = { studentEmail: 0, studentName: 0, userId: 0, reviewedBy: 0, demoAccessProcessedAt: 0 };

async function grantDemoAccess(payment) {
  if (payment.practiceOnly) return false;
  const course = await db('courses').findOne({ _id: payment.courseId }, { projection: { _id: 1 } });
  const record = course && await enrollment(payment.userId, payment.courseId, 'demo');
  await db('demoPayments').updateOne({ _id: payment._id, demoAccessProcessedAt: { $exists: false } }, { $set: { demoAccessProcessedAt: now() } });
  return record?.status === 'active';
}

export async function syncApprovedDemoPayments() {
  if (!demo()) return;
  const approved = db('demoPayments').find({ status: 'approved', practiceOnly: { $ne: true }, demoAccessProcessedAt: { $exists: false } });
  for await (const payment of approved) await grantDemoAccess(payment);
}

async function list(req, res, filter, projection) {
  const page = Number(req.query.page ?? 1);
  assert(Number.isSafeInteger(page) && page > 0 && page <= 100000, 400, 'Choose a valid page.');
  const collection = req.user.role === 'student' ? ownHistoryDb(req,'demoPayments') : db('demoPayments');
  const [items, total] = await Promise.all([
    collection.find(filter, { projection }).sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize).limit(pageSize).toArray(),
    collection.countDocuments(filter),
  ]);
  res.json({ items, page, pages: Math.max(1, Math.ceil(total / pageSize)) });
}

demoPayments.get('/demo-payments', role('student'), (req, res) => list(req, res, {
  userId: req.user._id, ...(req.query.practice === '1' && { practiceOnly: true, status: 'approved' }),
}, studentFields));

demoPayments.get('/demo-payments/course/:courseId', role('student'), async (req, res) => {
  const courseId = string(req.params.courseId, 60);
  const payment = await ownHistoryDb(req,'demoPayments').findOne({ userId: req.user._id, courseId }, { projection: studentFields });
  res.json({ payment });
});

demoPayments.post('/demo-payments/practice', role('student'), async (req, res) => {
  assert(!demo(), 403, 'Use local demo checkout in this environment.');
  await throttle('demo-practice:' + req.user._id, 20, 60000);
  const courseId = string(req.body.courseId, 60);
  const course = await db('courses').findOne({ _id: courseId, status: 'published' }, {
    projection: { title: 1, price: 1, currency: 1, instructorId: 1, ownerId: 1, 'sections.lessons.preview': 1, 'sections.lessons._id': 1 },
  });
  assert(course, 404, 'Course not found.');
  assert(Number.isSafeInteger(course.price) && course.price > 0, 400, 'Practice payments are available for paid courses.');
  assert(req.body.amount === course.price && req.body.currency === course.currency, 409, 'The price has changed. Reload checkout before confirming again.');

  const key = { userId: req.user._id, courseId };
  const completedAt = now();
  const receipt = {
    _id: id(), ...key, instructorId: course.instructorId ?? course.ownerId, studentName: req.user.name,
    courseTitle: course.title, amount: course.price, currency: course.currency,
    previewLessonId: course.sections.flatMap(section => section.lessons).find(lesson => lesson.preview)?._id,
    status: 'approved', completion: 'automatic', mode: 'demo', method: 'demo', practiceOnly: true,
    createdAt: completedAt, completedAt,
  };
  const collection = db('demoPayments');
  let inserted = false;
  try {
    const result = await collection.updateOne(key, { $setOnInsert: receipt }, { upsert: true });
    inserted = result.upsertedCount === 1;
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
  const payment = await collection.findOne(key, { projection: studentFields });
  assert(payment?.practiceOnly === true && payment.status === 'approved', 409, 'An earlier demo record already exists. Open Demo Payments to review it.');
  res.status(inserted ? 201 : 200).json({ payment });
});

demoPayments.post('/demo-payments', role('student'), async (req, res) => {
  assert(demo(), 403, 'Demo checkout is available in local demo mode.');
  await throttle('demo-payment:' + req.user._id, 30, 60000);
  const courseId = string(req.body.courseId, 60);
  const key = { userId: req.user._id, courseId };
  const course = await db('courses').findOne({ _id: courseId, status: 'published' }, { projection: { title: 1, price: 1, currency: 1, instructorId:1, ownerId:1 } });
  assert(course, 404, 'Course not found.');
  assert(Number.isSafeInteger(course.price) && course.price > 0, 400, 'Demo payments are available for paid courses.');
  assert(req.body.amount === course.price && req.body.currency === course.currency, 409, 'The price has changed. Reload checkout before confirming again.');
  assert(!await db('enrollments').findOne({ ...key, status: 'revoked' }), 403, 'Contact support about your course access.');
  const completedAt = now();
  const completion = { status: 'approved', completion: 'automatic', mode: 'demo', method: 'demo', completedAt };
  const payment = {
    _id: id(), ...key, instructorId:course.instructorId??course.ownerId, studentName: req.user.name, studentEmail: req.user.email,
    courseTitle: course.title, amount: course.price, currency: course.currency, createdAt: completedAt,
    ...completion,
  };
  let inserted = false;
  try {
    const result = await db('demoPayments').updateOne(key, { $setOnInsert: payment }, { upsert: true });
    inserted = result.upsertedCount === 1;
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
  // Older pending transactions can complete when the student confirms again.
  const saved = await db('demoPayments').findOneAndUpdate({
    ...key, status: 'pending', amount: course.price, currency: course.currency,
  }, { $set: completion }, { returnDocument: 'after' }) || await db('demoPayments').findOne(key);
  assert(saved?.status === 'approved', 409, 'This earlier demo payment could not be completed. Contact support if you need access.');
  assert(await grantDemoAccess(saved), 403, 'Contact support about your course access.');
  if (saved.completion === 'automatic') {
    const instructorId=course.instructorId??course.ownerId;
    if(instructorId) await notify(instructorId,'demo-payment-completed:'+saved._id,'Demo payment completed for '+saved.courseTitle+' by '+saved.studentName+'.');
    const admins = await db('users').find({ role: 'admin', status: 'active' }, { projection: { _id: 1 } }).toArray();
    await Promise.all(admins.map(admin => notify(admin._id, 'demo-payment-completed:' + saved._id, 'Demo payment completed for ' + saved.courseTitle + ' by ' + saved.studentName + '.')));
  }
  res.status(inserted ? 201 : 200).json({ message: 'Demo payment successful. Your course is ready.', status: saved.status, enrolled: true });
});

demoPayments.get('/admin/demo-payments', role('admin'), (req, res) => {
  const { status } = req.query;
  assert(status === undefined || states.includes(status), 400, 'Choose a valid payment status.');
  return list(req, res, status ? { status } : {}, { userId: 0, reviewedBy: 0 });
});

demoPayments.get('/studio/demo-payments', role('instructor'), async (req,res)=>{
  const {status}=req.query;
  assert(status===undefined||states.includes(status),400,'Choose a valid payment status.');
  const ids=await instructorCourseIds(req.user._id);
  return list(req,res,{courseId:{$in:ids},tenantId:{$exists:false},...instructorPayments(req.user._id),...(status&&{status})},{userId:0,reviewedBy:0});
});
async function reviewPayment(req,res){
  const { status } = req.body;
  assert(status === 'approved' || status === 'rejected', 400, 'Choose Approve or Reject.');
  const _id = string(req.params.id, 60);
  let scope={_id};
  if(req.user.role==='instructor'){
    const record=await db('demoPayments').findOne({_id,tenantId:{$exists:false},...instructorPayments(req.user._id)},{projection:{courseId:1}});
    assert(record,404,'Demo payment not found.');
    await findInstructorCourse(req.user._id,record.courseId);
    scope={_id,courseId:record.courseId,tenantId:{$exists:false},...instructorPayments(req.user._id)};
  }
  const review = { status, reviewedBy: req.user._id, reviewedAt: now() };
  const record = await db('demoPayments').findOneAndUpdate({ ...scope, status: 'pending' }, { $set: review }, { returnDocument: 'after' })
    || await db('demoPayments').findOne(scope);
  assert(record, 404, 'Demo payment not found.');
  assert(record.status === status, 409, 'This payment has already been reviewed.');
  const accessGranted = status === 'approved' && demo() && await grantDemoAccess(record);
  const key = 'demo-payment-reviewed:' + _id;
  await db('audit').updateOne({ _id: key }, { $setOnInsert: {
    userId: record.reviewedBy, action: 'demo_payment.' + status, target: _id, createdAt: record.reviewedAt,
  } }, { upsert: true });
  await notify(record.userId, key, 'Your demo payment for ' + record.courseTitle + ' was ' + status + '.' + (accessGranted ? ' The course is available in My Learning.' : ''));
  res.json({ status });
}
demoPayments.patch('/admin/demo-payments/:id',role('admin'),reviewPayment);
demoPayments.patch('/studio/demo-payments/:id',role('instructor'),reviewPayment);
