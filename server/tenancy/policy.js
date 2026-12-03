// Foundation primitives only: this module has no database or application-startup imports.
export function deny(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
export function check(value, status = 403, message = 'Access is not authorized.') {
  if (!value) deny(status, message);
}
export function identifier(value) {
  check(typeof value === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(value), 400, 'Invalid identifier.');
  return value;
}
export const roles = Object.freeze(['owner', 'manager', 'instructor', 'assistant', 'student']);
const owner = ['academy.read', 'academy.settings.manage', 'academy.members.manage',
  'academy.billing.read', 'academy.analytics.read', 'courses.read', 'courses.create',
  'courses.update', 'courses.publish', 'courses.delete', 'assets.read', 'assets.manage',
  'videos.read', 'videos.manage', 'students.read', 'enrollments.manage',
  'progress.read', 'assessments.read', 'assessments.manage', 'certificates.manage',
  'sales.read', 'course-demo.review'];
export const tenantPermissions = Object.freeze([...owner]);
const readTeaching = ['academy.read', 'courses.read', 'assets.read', 'videos.read',
  'students.read', 'progress.read', 'assessments.read'];
const defaults = Object.freeze({
  owner: Object.freeze([...owner]),
  manager: Object.freeze(['academy.read']),
  instructor: Object.freeze([...readTeaching]),
  assistant: Object.freeze(['academy.read', 'courses.read', 'assets.read', 'videos.read']),
  student: Object.freeze(['academy.read']),
});
const ceilings = Object.freeze({
  owner: Object.freeze([...owner]),
  manager: Object.freeze(owner.filter(p => !['academy.members.manage', 'academy.billing.read'].includes(p))),
  instructor: Object.freeze([...readTeaching, 'courses.update', 'courses.publish', 'assets.manage',
    'videos.manage', 'assessments.manage', 'certificates.manage', 'sales.read', 'course-demo.review']),
  assistant: Object.freeze([...readTeaching, 'assessments.manage']),
  student: Object.freeze(['academy.read']),
});
export function capabilitiesFor(role, delegated = []) {
  check(roles.includes(role), 403, 'Unknown academy role.');
  check(Array.isArray(delegated) && delegated.length <= tenantPermissions.length
    && delegated.every(p => typeof p === 'string' && ceilings[role].includes(p)),
  403, 'Invalid delegated academy permission.');
  return Object.freeze([...new Set([...defaults[role], ...delegated])]);
}
export function authenticatedUser(user) {
  check(user && user.status === 'active' && user.verified === true, 401, 'Verified sign-in required.');
  return identifier(user._id);
}
export function validRevision(value) {
  return Number.isSafeInteger(value) && value >= 0;
}
export function instant(value) {
  const time = value instanceof Date ? value.getTime()
    : typeof value === 'string' ? Date.parse(value) : NaN;
  check(Number.isFinite(time), 403, 'Invalid authority timestamp.');
  return time;
}
