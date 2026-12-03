import { authenticatedUser, check, identifier, instant, validRevision } from './policy.js';

export const platformPermissions = Object.freeze([
  'platform.overview.read', 'platform.instructors.read', 'platform.instructors.manage',
  'platform.academies.read', 'platform.academies.manage', 'platform.plans.manage',
  'platform.subscriptions.read', 'platform.subscriptions.manage',
  'platform.demo-payments.read', 'platform.demo-payments.review',
  'platform.finance.read', 'platform.finance.analytics', 'platform.invoices.read',
  'platform.analytics.read', 'platform.notifications.self', 'platform.support.read',
  'platform.support.reply', 'platform.announcements.manage', 'platform.reports.export',
  'platform.audit.read', 'platform.grants.manage', 'platform.settings.manage', 'platform.security.manage',
]);
const issued = new WeakSet();
// A trusted, separately governed grant registry must supply records.
// This code verifies an existing named grant; it cannot issue or change grants.
export async function resolvePlatformContext({ user, grantId, loadGrant, clock = () => new Date() }) {
  const userId = authenticatedUser(user);
  identifier(grantId);
  check(typeof loadGrant === 'function', 500, 'Grant loader required.');
  const grant = await loadGrant({ _id: grantId, userId });
  const time = instant(clock());
  check(grant && grant._id === grantId && grant.userId === userId && grant.status === 'active'
    && !grant.revokedAt && validRevision(grant.revision), 403, 'Named platform grant required.');
  identifier(grant.approvalId);
  identifier(grant.approvedBy);
  check(grant.approvedBy !== userId, 403, 'Self-approved platform authority is not accepted.');
  check(instant(grant.approvedAt) <= instant(grant.startsAt) && instant(grant.startsAt) <= time
    && instant(grant.expiresAt) > time, 403, 'Platform grant is outside its approved window.');
  check(Array.isArray(grant.permissions) && grant.permissions.length > 0
    && grant.permissions.length <= platformPermissions.length
    && grant.permissions.every(p => platformPermissions.includes(p)),
  403, 'Invalid platform permissions.');
  const context = Object.freeze({
    kind: 'platform', userId, grantId, revision: grant.revision,
    approvalId: grant.approvalId, approvedBy: grant.approvedBy,
    permissions: Object.freeze([...new Set(grant.permissions)]),
  });
  issued.add(context);
  return context;
}
export function requirePlatformPermission(context, permission) {
  check(context && issued.has(context) && context.permissions.includes(permission),
    403, 'Explicit platform permission required.');
}
