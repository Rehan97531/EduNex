// Single-platform legacy compatibility bundles. No role/grant database or tenant authority.
export const PERMISSIONS = Object.freeze({
 'courses.read': 'Read an assigned course or legacy institutional course',
 'students.read': 'Minimum course roster/directory',
 'progress.read': 'Completion, engagement and last learning activity',
 'assessments.read': 'Quiz scores, pass/fail and assessment details',
 'sales.read': 'Existing course sales summary',
 'users.read': 'Legacy administrative user directory',
 'learning.self': 'Existing enrolled learner operations',
 'profile.self': 'Existing own profile operations',
 'courses.ai.owned': 'Existing owned AI drafts',
 'legacy.admin': 'Existing LMS administrator operations; never Super Admin',
});
export const LEGACY_BUNDLES = Object.freeze({
 admin: Object.freeze(['courses.read','students.read','progress.read','assessments.read','sales.read','users.read','profile.self','courses.ai.owned','legacy.admin']),
 instructor: Object.freeze(['courses.read','students.read','progress.read','assessments.read','sales.read','profile.self','courses.ai.owned']),
 student: Object.freeze(['learning.self','profile.self']),
});
export function legacyRoleAllowed(user,roles=[]){
 return Boolean(user && Object.hasOwn(LEGACY_BUNDLES,user.role) && (!roles.length || roles.includes(user.role)));
}
