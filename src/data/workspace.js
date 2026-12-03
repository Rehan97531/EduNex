export const flagship = [
  { id: 'react', title: 'React.js Complete Course', mentor: 'EduNex Faculty', project: 'Build an accessible task board', instructions: 'Create a task board with reusable React components, controlled forms, and stateful filters. Include a short README describing how to run it.' },
  { id: 'node', title: 'Node.js Complete Course', mentor: 'EduNex Faculty', project: 'Build a notes service', instructions: 'Build a Node.js service that reads and writes notes. Include examples of error handling and at least two automated tests.' },
  { id: 'express', title: 'Express.js Complete Course', mentor: 'EduNex Faculty', project: 'Design a REST API', instructions: 'Create routes and validation for a course notes API. Include examples of successful and failed requests and explain how server-side ownership works.' },
  { id: 'mongo', title: 'MongoDB Complete Course', mentor: 'EduNex Faculty', project: 'Model a course catalog', instructions: 'Model courses and enrollments. Include a unique compound index and show an aggregation that calculates course completion totals.' },
];
export const eventTypes = { live: 'Live class', assignment: 'Assignment', quiz: 'Quiz', course: 'Course event' };
export const newKey = () => globalThis.crypto.randomUUID();

export function localDate(date = new Date()) {
  const two = number => String(number).padStart(2, '0');
  return date.getFullYear() + '-' + two(date.getMonth() + 1) + '-' + two(date.getDate());
}
export const fromLocalDate = key => new Date(key + 'T12:00:00');
export function offsetDate(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
export function initialWorkspace() {
  const today = new Date();
  const assignments = flagship.map((course, index) => ({
    id: 'project-' + course.id, courseId: course.id, title: course.project,
    details: course.instructions, date: localDate(offsetDate(today, 5 + index * 3)),
  }));
  const events = flagship.flatMap((course, index) => [
    { id: 'lab-' + course.id, courseId: course.id, type: 'live', title: 'Project workshop', date: localDate(offsetDate(today, index * 2 + 2)), time: '16:00', details: 'A guided walkthrough of the course project and common questions.' },
    { id: 'quiz-' + course.id, courseId: course.id, type: 'quiz', title: 'Final quiz practice', date: localDate(offsetDate(today, index * 2 + 4)), time: '17:00', details: 'Set aside time to review the curriculum before attempting the knowledge check.' },
  ]);
  return { assignments, events, submissions: {}, notes: {}, discussions: {}, chats: {}, preferences: {}, reminders: {}, settings: { title: 'EduNex', support: 'support@example.com', currency: 'USD', notifications: true, approval: true, retention: '90', tutorWorkflow: '' }, applications: {} };
}
