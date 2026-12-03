import { authenticatedUser, capabilitiesFor, check, identifier, instant, validRevision } from './policy.js';

const issued = new WeakSet();
// Loaders are trusted server dependencies, never populated from request body.
// Resolve afresh per request; do not persist/cache contexts across requests/jobs.
export async function resolveTenantContext({ user, tenantId, loadTenant, loadMembership, clock = () => new Date() }) {
  const userId = authenticatedUser(user);
  identifier(tenantId);
  check(typeof loadTenant === 'function' && typeof loadMembership === 'function', 500, 'Authority loaders required.');
  const time = instant(clock());
  const tenant = await loadTenant(tenantId);
  check(tenant && tenant._id === tenantId && tenant.status === 'active', 403, 'Academy is not available.');
  const member = await loadMembership({ tenantId, userId });
  check(member && member.tenantId === tenantId && member.userId === userId
    && member.status === 'active' && !member.revokedAt && validRevision(member.revision),
  403, 'Active academy membership required.');
  identifier(member._id);
  if (member.role === 'owner') check(tenant.ownerUserId === userId, 403, 'Academy owner association does not match.');
  if (member.expiresAt !== undefined) check(instant(member.expiresAt) > time, 403, 'Membership has expired.');
  check(Array.isArray(member.assignedCourseIds) && member.assignedCourseIds.length <= 1000,
    403, 'Invalid course assignments.');
  const assignedCourseIds = Object.freeze([...new Set(member.assignedCourseIds.map(identifier))]);
  const context = Object.freeze({
    kind: 'tenant', tenantId, userId, membershipId: member._id, membershipRevision: member.revision,
    role: member.role, permissions: capabilitiesFor(member.role, member.permissions ?? []),
    assignedCourseIds, assignmentRestricted: ['instructor', 'assistant'].includes(member.role),
  });
  issued.add(context);
  return context;
}
export function requireTenantContext(context) {
  check(context && issued.has(context), 403, 'Verified academy context required.');
  return context;
}
export function requirePermission(context, permission) {
  requireTenantContext(context);
  check(context.permissions.includes(permission), 403, 'Academy permission denied.');
}
export function requireAssignedCourse(context, courseId) {
  requireTenantContext(context);
  identifier(courseId);
  check(!context.assignmentRestricted || context.assignedCourseIds.includes(courseId),
    404, 'Course not found.');
}
