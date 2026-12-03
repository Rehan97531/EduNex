export const demoCheckoutPath = courseId => '/demo/checkout/' + encodeURIComponent(courseId);
export const dashboardFor = role => role === 'admin' ? '/admin' : role === 'instructor' ? '/studio' : '/dashboard';
export const courseLink = course => '/learn/' + course._id + (course.lastLessonId ? '/' + course.lastLessonId : '');
