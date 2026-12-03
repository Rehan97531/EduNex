import {NAME_PROJECTION} from './authorization/projections.js';
import { Router } from 'express';
import { assert, activeEnrollment, activity, duplicate, id, now, notify, string } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { role } from './auth.js';
import { canSimulateCheckout } from './payment-config.js';
import { instructorFor, lessons, offer, summary } from './courses.js';
import { Enrollment, validateRecord } from './course-models.js';
import { lessonRecommendations, lessonVideoCounts, lessonVideoStates } from './video-recommendations.js';

import { learnerAccess, courseReadDb } from './tenancy/route-context.js';
import { guardLegacyCourse } from './tenancy/legacy-boundary.js';
import { legacyDb } from './tenancy/legacy-boundary.js';
import { ownLearningDb } from './tenancy/own-reads.js';
export const learning = Router();
export async function enrollment(userId, courseId, source) {
  await guardLegacyCourse(courseId);
  const key = { userId, courseId };
  const initial = { _id: id(), status: 'active', source, completed: [], attempts: [], createdAt: now() };
  await validateRecord(Enrollment, { ...key, ...initial });
  try {
    await db('enrollments').updateOne(key, {
      $setOnInsert: initial,
    }, { upsert: true });
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
  if (source !== 'demo') {
    await db('enrollments').updateOne({ ...key, source: 'demo' }, {
      $set: { status: 'active', source, completed: [], attempts: [], createdAt: now() },
      $unset: { certificate: '', finishedAt: '', lastLessonId: '', lastAt: '' },
    });
  }
  const record = await db('enrollments').findOne(key);
  if (record?.status === 'active') await notify(userId, 'enroll:' + courseId, 'A course has been added to My Learning.');
  return record;
}
export async function access(req, allowPreview = false) {
  const scoped = await learnerAccess(req, allowPreview); if (scoped) return scoped;
  const course = await db('courses').findOne({ _id: req.params.courseId });
  assert(course, 404, 'Course not found.');
  const record = req.user?.role === 'student' && await db('enrollments').findOne({ userId: req.user._id, courseId: course._id, ...activeEnrollment() });
  const lesson = req.params.lessonId && lessons(course).find(item => item._id === req.params.lessonId);
  assert(record || (allowPreview && course.status === 'published' && lesson?.preview), 403, 'Enroll to access this course.');
  if (req.params.lessonId) assert(lesson, 404, 'Lesson not found.');
  return { course, record, lesson };
}
function progress(course, record) {
  const required = lessons(course).filter(lesson => lesson.required);
  const done = required.filter(lesson => record.completed.includes(lesson._id)).length;
  return required.length ? Math.floor(100 * done / required.length) : 0;
}
function safeLesson(lesson, enrolled) {
  const { fileId, quiz, youtubeId, studyQuestions, ...rest } = lesson;
  return { ...rest, ...(enrolled && studyQuestions && { studyQuestions }), hasFile: !!fileId, ...(lesson.preview && youtubeId && { youtubeId }), quiz: quiz ? { questions: quiz.questions.length, pass: quiz.pass, limit: quiz.limit, time: quiz.time } : undefined };
}
async function complete(req, course, record, lesson) {
  const updated = await db('enrollments').findOneAndUpdate({ _id: record._id, status: 'active' }, {
    $addToSet: { completed: lesson._id }, $set: { lastLessonId: lesson._id, lastAt: now() },
  }, { returnDocument: 'after' });
  assert(updated, 403, 'Your enrollment is inactive.');
  if (!record.completed.includes(lesson._id)) {
    await db('activity').updateOne({ _id: record._id + ':' + lesson._id }, { $setOnInsert: { userId: record.userId, courseId: course._id, lessonId: lesson._id, type: 'lesson.completed', createdAt: now() } }, { upsert: true });
  }
  const percent = progress(course, updated);
  if (percent === 100) {
    const quizRule = !course.certificate.requireQuizPass || lessons(course).filter(item => item.required && item.type === 'quiz').every(item => updated.attempts.some(attempt => attempt.lessonId === item._id && attempt.passed));
    const certificate = course.certificate.enabled && quizRule ? { code: id(), holder: req.user.name, course: course.title, instructor: (await db('users').findOne({ _id: instructorFor(course) }, { projection: NAME_PROJECTION }))?.name, issuedAt: now() } : undefined;
    if (certificate) {
      const issue = await db('enrollments').updateOne({ _id: record._id, status: 'active', certificate: { $exists: false } }, { $set: { certificate } });
      if (issue.modifiedCount) await notify(record.userId, 'certificate:' + course._id, 'Your ' + course.title + ' certificate is available.');
    }
    await db('enrollments').updateOne({ _id: record._id, status: 'active', finishedAt: { $exists: false } }, { $set: { finishedAt: now() } });
  }
  return percent;
}
learning.post('/courses/:courseId/enroll', role('student'), async (req, res) => {
  const course = await db('courses').findOne({ _id: req.params.courseId, status: 'published' });
  assert(course, 404, 'Course not found.');
  assert(course.price === 0, 403, 'Purchase this course through verified checkout.');
  const record = await enrollment(req.user._id, course._id, 'free');
  assert(record?.status === 'active', 403, 'This enrollment requires administrator review.');
  res.json({ enrolled: true });
});
learning.post('/demo/courses/:courseId/enroll', role('student'), async (req, res) => {
  assert(canSimulateCheckout(req.user), 403, 'Checkout simulation is available only to the seeded demo student.');
  const course = await db('courses').findOne({ _id: req.params.courseId, status: 'published' });
  assert(course?.price > 0, 404, 'Paid course not found.');
  const record = await enrollment(req.user._id, course._id, 'demo');
  assert(record.status === 'active', 403, 'This enrollment requires administrator review.');
  res.json({ enrolled: true });
});
learning.get('/courses/:courseId/player', role('student'), async (req, res) => {
  const { course, record } = await access(req);
  const counts = await lessonVideoCounts(course);
  const videoStates=await lessonVideoStates(course);
  res.json({ title: course.title, lastLessonId: record.lastLessonId, completed: record.completed, percent: progress(course, record),
    sections: course.sections.map(section => ({ _id: section._id, title: section.title, level: section.level, lessons: offer({ sections: [section] })
      .map(item => ({ ...item, videoCount: counts.get(item._id) || 0, videoStatus: counts.get(item._id)>0?'available':videoStates.get(item._id) })) })) });
});
learning.get('/courses/:courseId/lessons/:lessonId', async (req, res) => {
  const { course, lesson, record } = await access(req, true);
  const section = course.sections.find(item => item.lessons.some(entry => entry._id === lesson._id));
  res.json({ ...safeLesson(lesson, Boolean(record)), level: section?.level, courseTitle: course.title, enrolled: !!record });
});
learning.get('/courses/:courseId/lessons/:lessonId/recommendations', async (req, res) => {
  const { course, lesson } = await access(req, true);
  res.json(await lessonRecommendations(course, lesson, false, req.user?._id));
});
learning.post('/courses/:courseId/lessons/:lessonId/visit', role('student'), async (req, res) => {
  const { lesson, record } = await access(req);
  await db('enrollments').updateOne({ _id: record._id, status: 'active' }, { $set: { lastLessonId: lesson._id, lastAt: now() } });
  res.json({ ok: true });
});
learning.get('/courses/:courseId/lessons/:lessonId/file', async (req, res) => {
  const { course, lesson } = await access(req, true);
  const asset = lesson.fileId && await courseReadDb(course, 'assets').findOne({ _id: lesson.fileId, ownerId: course.ownerId });
  assert(asset, 404, 'File not found.');
  const bytes = Buffer.from(asset.bytes.value());
  res.set('Cache-Control', 'private, no-store').type(asset.type);
  if (lesson.type !== 'video') return res.attachment(asset.name).send(bytes);
  res.set('Accept-Ranges', 'bytes');
  if (!req.headers.range) return res.send(bytes);
  const ranges = req.range(bytes.length);
  if (!Array.isArray(ranges) || ranges.type !== 'bytes' || ranges.length !== 1) {
    return res.status(416).set('Content-Range', 'bytes */' + bytes.length).end();
  }
  const { start, end } = ranges[0];
  return res.status(206).set('Content-Range', 'bytes ' + start + '-' + end + '/' + bytes.length).send(bytes.subarray(start, end + 1));
});
learning.post('/courses/:courseId/lessons/:lessonId/complete', role('student'), async (req, res) => {
  const { course, lesson, record } = await access(req);
  assert(lesson.type !== 'quiz' || record.attempts.some(a => a.lessonId === lesson._id && (a.passed || !course.certificate.requireQuizPass) && a.submittedAt), 409, 'Complete the quiz first.');
  res.json({ percent: await complete(req, course, record, lesson) });
});
function gradedAnswers(quiz, answers) {
  return answers?.map((answer, index) => ({ question: quiz.questions[index].text, chosen: quiz.questions[index].choices[answer], correct: quiz.questions[index].choices[quiz.questions[index].correct], passed: quiz.questions[index].correct === answer }));
}
function attemptView(attempt, quiz) {
  return { _id: attempt._id, expiresAt: attempt.expiresAt, questions: quiz.questions.map(({ _id, text, choices }) => ({ _id, text, choices })) };
}
learning.post('/courses/:courseId/lessons/:lessonId/attempts', role('student'), async (req, res) => {
  const { lesson, record } = await access(req);
  const quiz = lesson.quiz;
  assert(quiz, 404, 'Quiz not found.');
  const previous = record.attempts.filter(a => a.lessonId === lesson._id);
  const active = previous.find(a => !a.submittedAt && (!a.expiresAt || a.expiresAt > now()));
  if (active) return res.json(attemptView(active, quiz));
  assert(previous.length < quiz.limit, 409, 'You have used all attempts.');
  const attempt = { _id: id(), lessonId: lesson._id, startedAt: now(), expiresAt: quiz.time ? new Date(Date.now() + quiz.time * 60000) : null };
  const result = await db('enrollments').updateOne({ _id: record._id, status: 'active', attempts: { $size: record.attempts.length } }, { $push: { attempts: attempt } });
  assert(result.modifiedCount, 409, 'An attempt changed. Try again.');
  res.status(201).json(attemptView(attempt, quiz));
});
learning.post('/courses/:courseId/lessons/:lessonId/attempts/:attemptId', role('student'), async (req, res) => {
  const { course, lesson, record } = await access(req);
  const attempt = record.attempts.find(a => a._id === req.params.attemptId && a.lessonId === lesson._id);
  assert(attempt && lesson.quiz, 404, 'Quiz attempt not found.');
  if (attempt.submittedAt) {
    const percent = attempt.passed || !course.certificate.requireQuizPass ? await complete(req, course, record, lesson) : null;
    return res.json({ score: attempt.score, passed: attempt.passed, percent, ...(attempt.answers ? { review: gradedAnswers(lesson.quiz, attempt.answers) } : {}) });
  }
  assert(!attempt.expiresAt || attempt.expiresAt > now(), 409, 'This quiz attempt has expired.');
  const { answers } = req.body;
  const { questions, pass } = lesson.quiz;
  assert(Array.isArray(answers) && answers.length === questions.length && answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < questions[i].choices.length), 400, 'Answer each question.');
  const score = Math.round(questions.filter((question, index) => question.correct === answers[index]).length * 100 / questions.length);
  const passed = score >= pass;
  const updated = await db('enrollments').findOneAndUpdate({
    _id: record._id, status: 'active',
    attempts: { $elemMatch: { _id: attempt._id, submittedAt: { $exists: false }, $or: [{ expiresAt: null }, { expiresAt: { $gt: now() } }] } },
  }, { $set: { 'attempts.$.submittedAt': now(), 'attempts.$.score': score, 'attempts.$.passed': passed, 'attempts.$.answers': answers } }, { returnDocument: 'after' });
  assert(updated, 409, 'This attempt is no longer active.');
  const percent = passed || !course.certificate.requireQuizPass ? await complete(req, course, updated, lesson) : null;
  await activity(record.userId, course._id, 'quiz.submitted', { score });
  res.json({ score, passed, percent, review: gradedAnswers(lesson.quiz, answers) });
});
learning.get('/me/learning', role('student'), async (req, res) => {
  const db = await ownLearningDb(req) || legacyDb;

  const userId = req.user._id;
  const since = new Date(Date.now() - 30 * 86400000);
  const [records, events] = await Promise.all([
    db('enrollments').find({ userId, ...activeEnrollment() }).sort({ lastAt: -1, createdAt: -1 }).toArray(),
    db('activity').find({ userId, createdAt: { $gte: since } }).sort({ createdAt: -1 }).toArray(),
  ]);
  const courses = await db('courses').find({ _id: { $in: records.map(r => r.courseId) } }).toArray();
  const unique = new Map(courses.map(c => [c._id, c]));
  const staff = await db('users').find({ _id: { $in: courses.map(instructorFor) } }, { projection: NAME_PROJECTION }).toArray();
  const staffById = new Map(staff.map(u => [u._id, u]));
  const courseIds=courses.map(course=>course._id);
  const [reviewStats,ownReviews]=await Promise.all([
    db('reviews').aggregate([{$match:{courseId:{$in:courseIds}}},{$group:{_id:'$courseId',rating:{$avg:'$rating'},reviewCount:{$sum:1}}}]).toArray(),
    db('reviews').find({userId,courseId:{$in:courseIds}},{projection:{courseId:1,rating:1}}).toArray(),
  ]);
  const ratings=new Map(reviewStats.map(item=>[item._id,item]));
  const ownRatings=new Map(ownReviews.map(item=>[item.courseId,item.rating]));
  const items = records.filter(r => unique.has(r.courseId)).map(r => {
    const c = unique.get(r.courseId);
    const courseLessons = lessons(c);
    const completed = courseLessons.filter(l => r.completed.includes(l._id));
    return { ...summary(c, staffById.get(instructorFor(c))), rating:ratings.get(c._id)?.rating||0,reviewCount:ratings.get(c._id)?.reviewCount||0,ownRating:ownRatings.get(c._id),canReview:c.status==='published', source: r.source, percent: progress(c, r), lastLessonId: r.lastLessonId, lastLesson: courseLessons.find(l => l._id === r.lastLessonId)?.title, lastAt: r.lastAt, certificate: r.certificate?.revokedAt ? undefined : r.certificate,
      completedCount: completed.length, completedMinutes: completed.reduce((total, l) => total + l.minutes, 0),
      availableQuizzes: courseLessons.filter(l => l.type === 'quiz').map(l => ({ _id: l._id, title: l.title, minutes: l.minutes, pass: l.quiz.pass, limit: l.quiz.limit, questions: l.quiz.questions.length })),
      quizzes: r.attempts.filter(a => a.submittedAt).map(({ _id, lessonId, submittedAt, score, passed }) => ({ _id, lessonId, submittedAt, score, passed, title: courseLessons.find(l => l._id === lessonId)?.title || 'Quiz' })) };
  });
  res.json({ items, events });
});
learning.get('/certificates/:code', async (req, res) => {
  const record = await db('enrollments').findOne({ 'certificate.code': string(req.params.code, 40), 'certificate.revokedAt': { $exists: false }, ...activeEnrollment() }, { projection: { certificate: 1 } });
  assert(record, 404, 'Certificate could not be verified.');
  res.json(record.certificate);
});
learning.get('/me/notifications', role(), async (req, res) => res.json(await db('notifications').find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30).toArray()));
learning.post('/me/notifications/read', role(), async (req, res) => {
  await db('notifications').updateMany({ userId: req.user._id, read: false }, { $set: { read: true } });
  res.json({ ok: true });
});
