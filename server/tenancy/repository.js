import { check, identifier } from './policy.js';
import { requireAssignedCourse, requirePermission, requireTenantContext } from './context.js';
import { assertTenantRecord, requireCourseReference } from './references.js';

// Deliberately narrow allowlist. Personal/global collections and generic financial writes
// require separately reviewed services, never a fallback to an unscoped repository.
const resources = Object.freeze({
  courses: { read: 'courses.read', write: 'courses.update', create: 'courses.create',
    remove: 'courses.delete', fields: ['title', 'description', 'status', 'createdAt', 'updatedAt'] },
  assets: { read: 'assets.read', write: 'assets.manage', create: 'assets.manage', remove: 'assets.manage',
    fields: ['title', 'fileType', 'fileSize', 'createdAt', 'updatedAt'] },
  courseVideoAssignments: { read: 'videos.read', write: 'videos.manage', create: 'videos.manage',
    remove: 'videos.manage', fields: ['videoId', 'status', 'position', 'createdAt', 'updatedAt'] },
  enrollments: { read: 'students.read' },
  orders: { read: 'sales.read' },
  practiceAttempts: { read: 'assessments.read' },
});
const isPlain = v => v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
function scalarTree(value, depth = 0) {
  check(depth <= 8, 400, 'Document is too deeply nested.');
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return;
  if (typeof value === 'number') { check(Number.isFinite(value), 400, 'Invalid number.'); return; }
  if (value instanceof Date) { check(Number.isFinite(value.getTime()), 400, 'Invalid date.'); return; }
  if (Array.isArray(value)) {
    check(value.length <= 1000, 400, 'Array is too large.');
    value.forEach(v => scalarTree(v, depth + 1)); return;
  }
  check(isPlain(value), 400, 'Plain document required.');
  for (const [key, child] of Object.entries(value)) {
    check(!key.startsWith('$') && !key.includes('.') &&
      !['__proto__', 'prototype', 'constructor', 'tenantId', 'ownerId', 'userId', 'instructorId'].includes(key),
    400, 'Unsafe document field.');
    scalarTree(child, depth + 1);
  }
}
function filterFor(filter) {
  check(isPlain(filter), 400, 'Plain filter required.');
  for (const [key, value] of Object.entries(filter)) {
    check(['_id', 'courseId', 'status'].includes(key), 400, 'Unsupported filter field.');
    if (key === 'status') check(typeof value === 'string' && /^[A-Za-z_-]{1,40}$/.test(value), 400, 'Invalid status.');
    else identifier(value);
  }
  return { ...filter };
}
export function createTenantRepository({ context, resource, collections, session }) {
  requireTenantContext(context);
  check(typeof resource === 'string' && Object.hasOwn(resources, resource), 400, 'Unsupported tenant collection.');
  const policy = resources[resource];
  const collection = collections?.[resource];
  check(collection && typeof collection.findOne === 'function', 500, 'Collection adapter required.');
  const options = () => session ? { session } : {};
  const scope = input => {
    const filter = filterFor(input);
    const parts = [{ tenantId: context.tenantId }];
    const courseField = resource === 'courses' ? '_id' : 'courseId';
    if (context.assignmentRestricted) parts.push({ [courseField]: { $in: [...context.assignedCourseIds] } });
    parts.push(filter);
    return { $and: parts };
  };
  const validate = async record => {
    if (record === null) return null;
    assertTenantRecord(context, record);
    identifier(record._id);
    requireAssignedCourse(context, resource === 'courses' ? record._id : record.courseId);
    if (resource !== 'courses') await requireCourseReference(context, collections.courses,
      record.courseId, { lessonId: record.lessonId, session });
    return record;
  };
  const readFilter = async filter => {
    const safe = filterFor(filter);
    if (resource !== 'courses') await requireCourseReference(context, collections.courses,
      identifier(safe.courseId), { session });
    return safe;
  };
  const target = async filter => {
    const safe = await readFilter(filter);
    identifier(safe._id); // Bulk mutations are intentionally not exposed.
    return validate(await collection.findOne(scope(safe), options()));
  };
  const reference = async document => {
    if (resource !== 'courses') await requireCourseReference(context, collections.courses,
      document.courseId, { lessonId: document.lessonId, session });
  };
  const patchFields = patch => {
    check(isPlain(patch) && Object.keys(patch).length > 0, 400, 'Nonempty plain patch required.');
    check(Object.keys(patch).every(k => policy.fields?.includes(k)), 400, 'Immutable or unsupported field.');
    scalarTree(patch);
    // Snapshot before the first await: caller mutation cannot change an authorized operation.
    return structuredClone(patch);
  };
  return Object.freeze({
    async find({ filter = {}, page = 1, pageSize = 20 } = {}) {
      requirePermission(context, policy.read);
      check(Number.isSafeInteger(page) && page >= 1 && page <= 1000
        && Number.isSafeInteger(pageSize) && pageSize >= 1 && pageSize <= 100,
      400, 'Invalid pagination.');
      const safe = await readFilter(filter);
      const records = await collection.find(scope(safe), options()).sort({ _id: 1 })
        .skip((page - 1) * pageSize).limit(pageSize).toArray();
      return Promise.all(records.map(validate));
    },
    async findOne(filter) {
      requirePermission(context, policy.read);
      const safe = await readFilter(filter);
      return validate(await collection.findOne(scope(safe), options()));
    },
    async count(filter = {}) {
      requirePermission(context, policy.read);
      const safe = await readFilter(filter);
      return collection.countDocuments(scope(safe), options());
    },
    async insert(document) {
      requirePermission(context, policy.create);
      check(isPlain(document), 400, 'Plain document required.');
      const { _id, courseId, lessonId, ...data } = document;
      identifier(_id);
      const saved = { ...patchFields(data), _id, tenantId: context.tenantId };
      if (resource === 'courses') {
        check(courseId === undefined && lessonId === undefined, 400, 'Unexpected course reference.');
        requireAssignedCourse(context, _id);
        check(saved.status === 'draft', 400, 'New courses must start as drafts.');
      } else {
        saved.courseId = identifier(courseId);
        if (lessonId !== undefined) saved.lessonId = identifier(lessonId);
        await reference(saved);
      }
      await collection.insertOne(saved, options());
      return structuredClone(saved);
    },
    async update(filter, patch, settings = {}) {
      requirePermission(context, policy.write);
      check(isPlain(settings) && Object.keys(settings).length === 0, 400, 'Upsert/options are not supported.');
      const data = patchFields(patch);
      if (resource === 'courses' && data.status !== undefined) requirePermission(context, 'courses.publish');
      const record = await target(filter);
      check(record, 404, 'Resource not found.');
      await reference(record);
      return collection.updateOne(scope({ _id: record._id,
        ...(resource !== 'courses' ? { courseId: record.courseId } : {}) }), { $set: data }, options());
    },
    async remove(filter) {
      requirePermission(context, policy.remove);
      const record = await target(filter);
      check(record, 404, 'Resource not found.');
      await reference(record);
      return collection.deleteOne(scope({ _id: record._id,
        ...(resource !== 'courses' ? { courseId: record.courseId } : {}) }), options());
    },
    aggregate() { check(false, 400, 'Aggregation requires a reviewed scoped pipeline.'); },
    bulkWrite() { check(false, 400, 'Bulk operations are not supported.'); },
  });
}
