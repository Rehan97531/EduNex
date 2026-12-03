import { db as nativeDb, activeEnrollment } from '../db.js';
import { check, authenticatedUser } from './policy.js';
import { boundaryEnabled, legacyDb, hasTenant } from './legacy-boundary.js';

export async function ownLearningDb(req) {
  if (!boundaryEnabled()) return null;
  const userId = authenticatedUser(req.user);
  const records = await nativeDb('enrollments').find({ userId, ...activeEnrollment() }).limit(1001).toArray();
  check(records.length <= 1000, 503, 'Own learning requires a reviewed larger dataset adapter.');
  const courses = await nativeDb('courses').find({ _id: { $in: records.map(r => r.courseId) } }).toArray();
  const tenants = await nativeDb('tenants').find({ _id: { $in: courses.filter(hasTenant).map(c => c.tenantId) }, status: 'active' }).toArray();
  const active = new Set(tenants.map(t => t._id)), valid = [];
  for (const record of records) {
    const course = courses.find(c => c._id === record.courseId);
    if (!course) continue;
    if (hasTenant(course)) {
      if (typeof course.tenantId !== 'string' || !active.has(course.tenantId) || record.tenantId !== course.tenantId) continue;
    } else if (hasTenant(record)) continue;
    valid.push({ record, course });
  }
  const ids = valid.map(v => v.course._id);
  const relations = valid.map(({ course }) => ({ courseId: course._id,
    tenantId: hasTenant(course) ? course.tenantId : { $exists: false } }));
  const safeUsers = [userId, ...valid.map(v => v.course.instructorId || v.course.ownerId)];
  return name => {
    check(['courses', 'enrollments', 'activity', 'practiceAttempts', 'tutor', 'tutorConversations', 'reviews', 'users'].includes(name),
      400, 'Unsupported own-read collection.');
    const native = nativeDb(name);
    const bound = name === 'courses' ? { _id: { $in: ids } }
      : name === 'users' ? { _id: { $in: safeUsers } }
      : { ...(name !== 'reviews' && { userId }), $or: relations.length ? relations : [{ _id: { $in: [] } }] };
    const scoped = q => ({ $and: [q || {}, bound] });
    const opts = options => {
      if (name === 'users') check(options?.projection && Object.entries(options.projection)
        .every(([k, v]) => ['name', 'learningGoal', '_id'].includes(k) && [0, 1].includes(v)),
      400, 'Minimum user-name/profile projection required.');
      return options;
    };
    return {
      find: (q, options) => native.find(scoped(q), opts(options)),
      findOne: (q, options) => native.findOne(scoped(q), opts(options)),
      countDocuments: q => native.countDocuments(scoped(q)),
      distinct: (field, q) => native.distinct(field, scoped(q)),
      aggregate(stages) {
        check(stages.every(stage => Object.keys(stage).length === 1 &&
          ['$match','$sort','$group','$project','$unwind','$limit','$count','$set'].includes(Object.keys(stage)[0]))
          && !/\$(?:function|accumulator|where|lookup|unionWith|out|merge)/.test(JSON.stringify(stages)),
        400, 'Unreviewed own-learning pipeline.');
        return native.aggregate([{ $match: bound }, ...stages]);
      },
    };
  };
}
export function ownHistoryDb(req, name) {
  if (!boundaryEnabled()) return legacyDb(name);
  check(['orders','demoPayments','downloadHistory'].includes(name), 400, 'Unsupported personal history.');
  const userId = authenticatedUser(req.user), native = nativeDb(name);
  const scope = q => ({ $and: [q || {}, { userId }] });
  return Object.freeze({
    find: (q, options) => native.find(scope(q), options),
    findOne: (q, options) => native.findOne(scope(q), options),
    countDocuments: q => native.countDocuments(scope(q)),
  });
}
