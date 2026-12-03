import { Router } from 'express';
import { role } from './auth.js';
import { canonicalId } from './authorization/identifiers.js';
import { activeEnrollment, assert, id, now, optional, string, throttle } from './db.js';
import { instructorCourses } from './instructor-courses.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';

export const courseEvents = Router();
const learnerCourseStates = ['published', 'unpublished'];
const eventFields = { _id: 1, courseId: 1, title: 1, type: 1, date: 1, time: 1, details: 1 };
const permittedTypes = new Set(['live', 'quiz', 'course']);

function localDay(value) {
  assert(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value), 400, 'Choose a valid calendar date.');
  const timestamp = Date.parse(value + 'T00:00:00Z');
  assert(Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value, 400, 'Choose a valid calendar date.');
  return timestamp;
}

courseEvents.get('/course-events', role('instructor', 'student'), async (req, res) => {
  const { from, to } = req.query;
  const days = localDay(to) - localDay(from);
  assert(days >= 0 && days <= 42 * 86400000, 400, 'Choose a range of up to six weeks.');
  const isInstructor = req.user.role === 'instructor';
  const courseFilter = isInstructor ?
    { ...instructorCourses(req.user._id), status: { $ne: 'archived' } } :
    { _id: { $in: await db('enrollments').distinct('courseId', { userId: req.user._id, ...activeEnrollment() }) }, status: { $in: learnerCourseStates }, tenantId: { $exists: false } };
  const courses = await db('courses').find(courseFilter, { projection: { _id: 1, instructorId: 1, ownerId: 1 } }).toArray();
  if (!courses.length) return res.json([]);
  const records = await db('courseEvents').find({
    date: { $gte: from, $lte: to },
    $or: courses.map(course => ({ courseId: course._id, instructorId: course.instructorId ?? course.ownerId })),
  }, { projection: eventFields }).sort({ date: 1, time: 1, _id: 1 }).limit(300).toArray();
  res.json(records.map(({ _id, ...event }) => ({ id: _id, ...event })));
});

courseEvents.post('/course-events', role('instructor'), async (req, res) => {
  await throttle('course-events:' + req.user._id, 30, 60000);
  const courseId = canonicalId(req.body.courseId);
  const course = await db('courses').findOne({ ...instructorCourses(req.user._id), _id: courseId, status: { $ne: 'archived' } }, { projection: { _id: 1 } });
  assert(course, 404, 'Course not found in your workspace.');
  const { type, date } = req.body;
  const time = optional(req.body.time, 5);
  assert(permittedTypes.has(type), 400, 'Choose a valid event type.');
  localDay(date);
  assert(!time || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time), 400, 'Choose a valid event time.');
  const event = {
    _id: id(), courseId, instructorId: req.user._id, title: string(req.body.title, 120),
    details: string(req.body.details, 1000), type, date, time, createdAt: now(),
  };
  await db('courseEvents').insertOne(event);
  res.status(201).json({ id: event._id });
});
