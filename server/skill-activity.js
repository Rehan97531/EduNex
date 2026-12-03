import { Router } from 'express';
import { activeEnrollment, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { role } from './auth.js';

export function enrolledCourseIds(user) {
  return user?.role === 'student' ? db('enrollments').distinct('courseId', { userId: user._id, ...activeEnrollment() }) : [];
}

import { ownLearningDb } from './tenancy/own-reads.js';
import { legacyDb } from './tenancy/legacy-boundary.js';
export const skillActivity = Router();
skillActivity.get('/me/ai-activity', role('student'), async (req, res) => {
  const db = await ownLearningDb(req) || legacyDb;
  const ownIds = await db('enrollments').distinct('courseId', { userId: req.user._id, ...activeEnrollment() });
  const userId = req.user._id;
  await throttle('ai-activity:' + userId, 30, 60000);
  const courseIds = ownIds;
  const rows = await db('tutor').aggregate([
    { $match: { userId, courseId: { $in: courseIds }, question: { $type: 'string' } } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: { courseId: '$courseId', chat: { $ifNull: ['$conversationId','default'] } },
      latest: { $first: '$question' }, at: { $first: '$createdAt' }, provider: { $first: '$provider' } } },
    { $sort: { at: -1 } }, { $limit: 40 },
  ]).toArray();
  const courses = await db('courses').find({ _id: { $in: courseIds } }, { projection:{ title:1 } }).toArray();
  const chats = await db('tutorConversations').find({ userId, _id: { $in: rows.map(row => row._id.chat) } }, { projection:{ title:1 } }).toArray();
  const titles = new Map(chats.map(chat => [chat._id, chat.title]));
  const courseTitles = new Map(courses.map(course => [course._id, course.title]));
  res.json(rows.filter(row => courseTitles.has(row._id.courseId)).map(row => ({
    courseId: row._id.courseId, course:courseTitles.get(row._id.courseId), chat:row._id.chat,
    title: titles.get(row._id.chat) || row.latest.slice(0, 100), at:row.at, provider:row.provider,
  })));
});
