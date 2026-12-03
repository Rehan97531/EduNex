import { check, identifier } from './policy.js';
import { requireAssignedCourse, requirePermission, requireTenantContext } from './context.js';

export function assertTenantRecord(context, record) {
  requireTenantContext(context);
  check(record && record.tenantId === context.tenantId, 404, 'Resource not found.');
  return record;
}
export async function requireCourseReference(context, courses, courseId, { lessonId, session } = {}) {
  requirePermission(context, 'courses.read');
  requireAssignedCourse(context, courseId);
  check(courses && typeof courses.findOne === 'function', 500, 'Course repository required.');
  const course = assertTenantRecord(context, await courses.findOne(
    { _id: identifier(courseId), tenantId: context.tenantId }, session ? { session } : {},
  ));
  check(course._id === courseId, 404, 'Course not found.');
  if (lessonId !== undefined) {
    identifier(lessonId);
    check(Array.isArray(course.sections) && course.sections.some(section =>
      Array.isArray(section.lessons) && section.lessons.some(lesson => lesson._id === lessonId)),
    404, 'Lesson not found.');
  }
  return course;
}
