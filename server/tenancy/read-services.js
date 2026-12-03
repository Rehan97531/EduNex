import { db as nativeDb } from '../db.js';
import { check } from './policy.js';
import { requirePermission } from './context.js';
import { staffContext, staffCourse } from './route-context.js';
import { boundaryEnabled } from './legacy-boundary.js';
import { summary, lessons, instructorFor } from '../courses.js';

async function roster(course, context) {
  requirePermission(context, 'students.read');
  const records = await nativeDb('enrollments').find({ tenantId: context.tenantId, courseId: course._id, status: 'active' })
    .sort({ createdAt: -1, _id: 1 }).limit(100).toArray();
  const names = new Map((await nativeDb('users').find({ _id: { $in: records.map(r => r.userId) } },
    { projection: { name: 1 } }).toArray()).map(u => [u._id, u.name]));
  const required = lessons(course).filter(l => l.required);
  return records.filter(r => names.has(r.userId)).map(r => ({
    _id: r._id, name: names.get(r.userId), lastAt: r.lastAt,
    percent: required.length ? Math.floor(100 * required.filter(l => r.completed.includes(l._id)).length / required.length) : 0,
    quizzes: (r.attempts || []).filter(a => a.submittedAt).map(a => ({
      score: a.score, passed: a.passed, name: lessons(course).find(l => l._id === a.lessonId)?.title || 'Quiz',
    })),
  }));
}
export async function readStaff(req, kind) {
  if (!boundaryEnabled()) return null;
  if (kind !== 'list') {
    const value = await staffCourse(req);
    if (!value) return null;
    return { value: kind === 'roster' ? await roster(value.course, value.context) : value.course };
  }
  if (!req.get('x-edunex-academy')) return null;
  const context = await staffContext(req);
  const filter = { tenantId: context.tenantId, ...(context.assignmentRestricted && { _id: { $in: [...context.assignedCourseIds] } }) };
  const page = Number(req.query.page || 1);
  check(Number.isSafeInteger(page) && page >= 1 && page <= 1000, 400, 'Choose a valid page.');
  const courses = await nativeDb('courses').find(filter).sort({ updatedAt: -1, _id: 1 }).skip((page - 1) * 25).limit(25).toArray();
  const courseIds = courses.map(c => c._id);
  const students = context.permissions.includes('students.read');
  const sales = context.permissions.includes('sales.read');
  const counts = students ? await nativeDb('enrollments').aggregate([
    { $match: { tenantId: context.tenantId, courseId: { $in: courseIds }, status: 'active' } },
    { $group: { _id: '$courseId', enrolled: { $sum: 1 },
      engaged: { $sum: { $cond: [{ $gt: [{ $size: '$completed' }, 0] }, 1, 0] } },
      finished: { $sum: { $cond: ['$finishedAt', 1, 0] } } } },
  ]).toArray() : [];
  const items = [];
  for (const course of courses) {
    const staff = await nativeDb('users').findOne({ _id: instructorFor(course) }, { projection: { name: 1 } });
    let revenue;
    if (sales) {
      const row = await nativeDb('orders').aggregate([
        { $match: { tenantId: context.tenantId, courseId: course._id, status: 'paid', currency: course.currency, mode: { $ne: 'demo' } } },
        { $group: { _id: null, amount: { $sum: '$amount' } } },
      ]).next(); revenue = row?.amount ?? 0;
    }
    items.push({ ...summary(course, staff), status: course.status, reviewNote: course.reviewNote,
      metricsAvailable: students, salesAvailable: sales, ...(sales && { revenue }),
      ...(students && { metrics: counts.find(c => c._id === course._id) || { enrolled: 0, engaged: 0, finished: 0 } }) });
  }
  const recent = students ? await nativeDb('enrollments').find({ tenantId: context.tenantId, courseId: { $in: courseIds }, status: 'active' },
    { projection: { courseId: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(8).toArray() : [];
  const total = await nativeDb('courses').countDocuments(filter);
  return { value: { items, recent, page, pages: Math.max(1, Math.ceil(total / 25)) } };
}
