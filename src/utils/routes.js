export const demoWorkspaceBase = '/demo/workspace';
export const inDemoWorkspace = () => typeof window !== 'undefined' &&
  (window.location.pathname === demoWorkspaceBase || window.location.pathname.startsWith(demoWorkspaceBase + '/'));
export const demoPasswordResetPath = '/demo/reset';
export const demoCheckoutPath = courseId => '/demo/checkout/' + encodeURIComponent(courseId);
export const dashboardFor = role => role === 'admin' ? '/admin' : role === 'instructor' ? '/studio' : '/dashboard';
export const courseLink = course => '/learn/' + course._id + (course.lastLessonId ? '/' + course.lastLessonId : '');
