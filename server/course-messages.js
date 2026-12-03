import { Router } from 'express';
import { role } from './auth.js';
import { canonicalId } from './authorization/identifiers.js';
import { activeEnrollment, assert, id, now, string, throttle } from './db.js';
import { instructorCourses } from './instructor-courses.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';

export const courseMessages = Router();
const visibleStates = ['published', 'unpublished'];
const participant = { role: 'student', status: 'active', verified: true };
const membership = () => ({ ...activeEnrollment(), tenantId: { $exists: false } });

courseMessages.get('/course-messages', role('instructor'), async (req, res) => {
  const courseIds = await db('courses').distinct('_id', { ...instructorCourses(req.user._id), status: { $in: visibleStates } });
  const contacts = await db('courseMessages').aggregate([
    { $match: { instructorId: req.user._id, courseId: { $in: courseIds } } },
    { $group: { _id: { courseId: '$courseId', studentId: '$studentId' }, latest: { $max: '$createdAt' } } },
    { $sort: { latest: -1, '_id.courseId': 1, '_id.studentId': 1 } },
    { $lookup: { from: 'users', localField: '_id.studentId', foreignField: '_id', as: 'students',
      pipeline: [{ $match: participant }, { $project: { name: 1 } }] } },
    { $unwind: '$students' },
    { $lookup: { from: 'enrollments', localField: '_id.courseId', foreignField: 'courseId', let: { learner: '$_id.studentId' },
      as: 'enrollment', pipeline: [{ $match: { ...membership(), $expr: { $eq: ['$userId', '$$learner'] } } }, { $limit: 1 }, { $project: { _id: 1 } }] } },
    { $match: { 'enrollment.0': { $exists: true } } },
    { $limit: 100 },
    { $project: { _id: 0, courseId: '$_id.courseId', studentId: '$_id.studentId', studentName: '$students.name' } },
  ]).toArray();
  res.json(contacts);
});

async function thread(req) {
  const courseId = canonicalId(req.params.courseId);
  const instructor = req.user.role === 'instructor';
  if (!instructor) assert(!req.query.studentId || req.query.studentId === req.user._id, 403, 'This conversation belongs to another student.');
  const studentId = instructor ? canonicalId(req.query.studentId) : req.user._id;
  const scope = instructor ? instructorCourses(req.user._id) : { tenantId: { $exists: false } };
  const [course, enrollment, student] = await Promise.all([
    db('courses').findOne({ ...scope, _id: courseId, status: { $in: visibleStates } }, { projection: { instructorId: 1, ownerId: 1 } }),
    db('enrollments').findOne({ ...membership(), courseId, userId: studentId }, { projection: { _id: 1 } }),
    db('users').findOne({ _id: studentId, ...participant }, { projection: { _id: 1 } }),
  ]);
  assert(course && enrollment && student, 404, 'Conversation is unavailable.');
  const instructorId = course.instructorId ?? course.ownerId;
  const owner = await db('users').findOne({ _id: instructorId, role: 'instructor', status: 'active' }, { projection: { _id: 1 } });
  assert(owner, 404, 'This course has no available instructor.');
  return { courseId, instructorId, studentId };
}

courseMessages.get('/course-messages/:courseId', role('instructor', 'student'), async (req, res) => {
  const scope = await thread(req);
  const records = await db('courseMessages').find(scope, { projection: { _id: 1, name: 1, sender: 1, text: 1, createdAt: 1 } })
    .sort({ createdAt: -1, _id: -1 }).limit(100).toArray();
  res.json(records.reverse().map(({ _id, createdAt, ...message }) => ({ id: _id, at: createdAt, ...message })));
});

courseMessages.post('/course-messages/:courseId', role('instructor', 'student'), async (req, res) => {
  await throttle('course-messages:' + req.user._id, 30, 60000);
  const scope = await thread(req);
  const message = { ...scope, _id: id(), name: req.user.name, sender: req.user._id, text: string(req.body.text, 2500), createdAt: now() };
  await db('courseMessages').insertOne(message);
  res.status(201).json({ id: message._id });
});
