import { db as nativeDb, activeEnrollment } from '../db.js';
import { check, identifier, authenticatedUser } from './policy.js';
import { resolveTenantContext, requirePermission, requireAssignedCourse } from './context.js';
import { trustedMongo } from './mongo-adapters.js';
import { boundaryEnabled, hasTenant, legacyDb, enableLegacyBoundary } from './legacy-boundary.js';

const scopes = new WeakMap();
let trustedConnection; // A test-only connection binding, never a user/tenant variable.
export async function installTenantReadIntegration(connection, run) {
  check(process.env.NODE_ENV === 'test' && connection.name === run.name
    && /^edunex_test_[a-f0-9]{32}$/.test(run.name) && connection.host === '127.0.0.1',
  403, 'P1-B is staging/test-only.');
  const marker = await connection.db.collection('p1bRunOwnership').findOne({ _id: run.runId, name: run.name, port: connection.port });
  check(marker && connection.db === nativeDb('courses').db, 403, 'Owned test connection required.');
  trustedConnection = connection;
  enableLegacyBoundary(connection.db);
}
export async function staffContext(req, course) {
  if (!boundaryEnabled()) return null;
  const requested = req.get?.('x-edunex-academy');
  if (!hasTenant(course) && !requested) return null;
  const tenantId = course ? identifier(course.tenantId) : identifier(requested);
  check(!requested || requested === tenantId, 400, 'Conflicting academy selector.');
  check(req.query?.tenantId === undefined && req.body?.tenantId === undefined, 400, 'Do not supply tenant ownership.');
  const ctx = await resolveTenantContext({ user: req.user, tenantId, ...trustedMongo(trustedConnection) });
  requirePermission(ctx, 'courses.read');
  if (course) requireAssignedCourse(ctx, course._id);
  return ctx;
}
export async function learnerAccess(req, allowPreview = false) {
  if (!boundaryEnabled()) return null;
  const course = await nativeDb('courses').findOne({ _id: req.params.courseId });
  if (!hasTenant(course)) {
    check(!req.get?.('x-edunex-academy'), 400, 'Academy selector cannot claim a legacy course.');
    return null;
  }
  const tenantId = identifier(course.tenantId);
  authenticatedUser(req.user);
  check(!req.get?.('x-edunex-academy') || req.get('x-edunex-academy') === tenantId, 400, 'Conflicting academy selector.');
  check(req.query?.tenantId === undefined && req.body?.tenantId === undefined, 400, 'Do not supply tenant ownership.');
  const tenant = await nativeDb('tenants').findOne({ _id: tenantId, status: 'active' });
  const record = tenant && await nativeDb('enrollments').findOne({
    userId: req.user._id, courseId: course._id, tenantId, ...activeEnrollment(),
  });
  check(record && req.user.role === 'student', 403, 'An active enrollment in this academy course is required.');
  const lesson = req.params.lessonId && course.sections.flatMap(s => s.lessons).find(l => l._id === req.params.lessonId);
  if (req.params.lessonId) check(lesson, 404, 'Lesson not found.');
  scopes.set(course, Object.freeze({ tenantId, userId: req.user._id, courseId: course._id }));
  return { course, record, lesson };
}
export function courseReadDb(course, name) {
  if (!hasTenant(course)) return legacyDb(name);
  const ctx = scopes.get(course);
  check(ctx && ['assets', 'tutor', 'tutorConversations', 'courseVideoAssignments', 'lessonVideoRecommendations'].includes(name),
    403, 'Authorized course read context required.');
  const native = nativeDb(name);
  const bound = name === 'assets' ? { tenantId: ctx.tenantId }
    : { tenantId: ctx.tenantId, courseId: ctx.courseId, ...(['tutor', 'tutorConversations'].includes(name) && { userId: ctx.userId }) };
  const filter = input => ({ $and: [input || {}, bound] });
  return Object.freeze({
    find: (input, options) => native.find(filter(input), options),
    findOne: (input, options) => native.findOne(filter(input), options),
    aggregate(pipeline) {
      check(name === 'assets' && pipeline.every(s => Object.keys(s).length === 1
        && (s.$match || s.$project)) && !/\$(?:function|where|lookup|out|merge)/.test(JSON.stringify(pipeline)),
      400, 'Only reviewed asset manifest pipeline is supported.');
      return native.aggregate([{ $match: bound }, ...pipeline]);
    },
  });
}
export async function writeDownloadHistory(course, document) {
  if (!hasTenant(course)) return legacyDb('downloadHistory').insertOne(document);
  const ctx = scopes.get(course);
  check(ctx && document.userId === ctx.userId && document.courseId === ctx.courseId, 403, 'Invalid history scope.');
  return nativeDb('downloadHistory').insertOne({ ...document, tenantId: ctx.tenantId });
}
// Read-only studio helpers get the canonical course; legacy handlers use the explicit legacy facade.
export async function staffCourse(req) {
  if (!boundaryEnabled()) return null;
  const course = await nativeDb('courses').findOne({ _id: req.params.courseId });
  if (!hasTenant(course)) {
    check(!req.get('x-edunex-academy'), 400, 'Academy selector cannot claim a legacy course.');
    return null;
  }
  return { course, context: await staffContext(req, course) };
}
const allowedRead = p => /^\/studio(?:\/[^/]+(?:\/roster)?)?$/.test(p) ||
  /^\/courses\/[^/]+\/(?:player|lessons\/[^/]+(?:\/file)?|downloads(?:\/[^/]+)?|tutor(?:\/conversations)?)$/.test(p);
export async function tenantRouteGuard(req, res, next) {
  if (!boundaryEnabled()) return next();
  const path = req.path;
  let courseId;
  const match = /^\/(courses|studio)\/([^/]+)/.exec(path);
  if (match && !['assets', 'instructors', 'curriculum-template'].includes(match[2])) courseId = match[2];
  courseId ||= req.body?.courseId || req.body?.forCourseId || req.query?.courseId;
  if (!courseId && /^\/me\/practice\//.test(path)) {
    const record = await nativeDb('practiceAttempts').findOne({ _id: path.split('/')[3], userId: req.user?._id });
    courseId = record?.courseId;
  }
  const orderMatch = /^\/(?:me|admin)\/orders\/([^/]+)/.exec(path);
  if (orderMatch) {
    const order = await nativeDb('orders').findOne({ _id: orderMatch[1], ...(path.startsWith('/me/') && { userId: req.user?._id }) });
    check(!hasTenant(order), 403, 'Tenant payment mutation is not enabled.');
    courseId ||= order?.courseId;
  }
  const demoMatch = /^\/admin\/demo-payments\/([^/]+)/.exec(path);
  if (demoMatch) {
    const record = await nativeDb('demoPayments').findOne({ _id: demoMatch[1] });
    check(!hasTenant(record), 403, 'Tenant demo review is not enabled.');
    courseId ||= record?.courseId;
  }
  if (courseId) {
    check(typeof courseId === 'string', 400, 'Invalid course selector.');
    const course = await nativeDb('courses').findOne({ _id: courseId }, { projection: { tenantId: 1 } });
    if (hasTenant(course)) {
      identifier(course.tenantId);
      const allowed = req.method === 'GET' && allowedRead(path)
        || req.method === 'POST' && /^\/courses\/[^/]+\/download-package$/.test(path);
      check(allowed, 403, 'This tenant operation is not enabled in P1-B.');
    } else check(!req.get('x-edunex-academy'), 400, 'Conflicting academy selector.');
  } else if (req.get('x-edunex-academy')) check(req.method === 'GET' && path === '/studio', 400, 'Unsupported academy selector.');
  next();
}
