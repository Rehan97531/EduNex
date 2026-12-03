import { Router } from 'express';
import { role } from './auth.js';
import { activeEnrollment, assert, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { topicSkills } from '../shared/skills.js';
import { lessons } from './courses.js';

import { ownLearningDb } from './tenancy/own-reads.js';
import { legacyDb } from './tenancy/legacy-boundary.js';
export const insights = Router();
const ignored = new Set(['about', 'build', 'course', 'does', 'how', 'node', 'react', 'express', 'mongodb', 'should', 'typically', 'used', 'using', 'what', 'when', 'which', 'with', 'your']);
const terms = text => new Set((text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])
  .map(word => word.length > 4 ? word.replace(/s$/u, '') : word).filter(word => !ignored.has(word)));

function summarizeCourse(course, enrollment) {
  const curriculum = lessons(course);
  const topics = curriculum.filter(lesson => lesson.type !== 'quiz').map(lesson => ({
    id: lesson._id, title: lesson.title, skills: topicSkills(course._id, lesson), completed: enrollment.completed.includes(lesson._id),
    questions: 0, correct: 0, historicalMisses: 0, assessments: [], visited: enrollment.lastLessonId === lesson._id,
  }));
  const indexed = topics.map(topic => ({ topic, keywords: terms(topic.title) }));
  const attempts = Map.groupBy(enrollment.attempts.filter(item => item.submittedAt), item => item.lessonId);
  const quizzes = [];
  let unmappedMisses = 0;
  for (const { _id, title, quiz } of curriculum.filter(lesson => lesson.quiz)) {
    const history = (attempts.get(_id) || []).sort((a, b) => b.submittedAt - a.submittedAt);
    const attempt = history[0];
    if (!attempt) continue;
    quizzes.push({ id: _id, title, score: attempt.score, passed: attempt.passed, submittedAt: attempt.submittedAt,
      history: history.map(({ score, submittedAt }) => ({ score, submittedAt })) });
    if (attempt.answers?.length !== quiz.questions.length) continue;
    quiz.questions.forEach((question, index) => {
      const words = terms(question.text);
      const scored = indexed.map(({ topic, keywords }) => ({
        topic, score: [...keywords].filter(word => words.has(word)).length,
      })).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
      const correct = attempt.answers[index] === question.correct;
      const [best, runnerUp] = scored;
      if (!best || best.score === runnerUp?.score) {
        if (!correct) unmappedMisses += 1;
        return;
      }
      best.topic.historicalMisses += history.filter(item => item.answers?.length === quiz.questions.length && item.answers[index] !== question.correct).length;
      if (!best.topic.assessments.includes(_id)) best.topic.assessments.push(_id);
      best.topic.questions += 1;
      if (correct) best.topic.correct += 1;
      else best.topic.quizId = _id;
    });
  }
  return { id: course._id, title: course.title, topics, quizzes, unmappedMisses, finishedAt: enrollment.finishedAt, certificateCode: enrollment.certificate?.revokedAt ? undefined : enrollment.certificate?.code };
}

function currentStreak(days) {
  const calendar = new Set(days.map(entry => entry._id));
  const date = new Date();
  const previousDay = () => date.setUTCDate(date.getUTCDate() - 1);
  const key = () => date.toISOString().slice(0, 10);
  if (!calendar.has(key())) previousDay();
  let streak = 0;
  while (calendar.has(key())) {
    streak += 1;
    previousDay();
  }
  return streak;
}

insights.get('/me/insights', role('student'), async (req, res) => {
  const db = await ownLearningDb(req) || legacyDb;
  const userId = req.user._id;
  await throttle('learning-insights:' + userId, 30, 60000);
  const enrollments = await db('enrollments').find({ userId, ...activeEnrollment() },
    { projection: { courseId: 1, completed: 1, attempts: 1, finishedAt: 1, certificate: 1, lastLessonId: 1 } }).toArray();
  const courseIds = enrollments.map(item => item.courseId);
  const records = new Map(enrollments.map(item => [item.courseId, item]));
  const week = new Date();
  week.setUTCHours(0, 0, 0, 0);
  week.setUTCDate(week.getUTCDate() - (week.getUTCDay() + 6) % 7);
  const startsOn = week.toISOString().slice(0, 10);
  const scope = { userId, courseId: { $in: courseIds } };
  const [courses, days, profile, completedPractice, practiceScores] = await Promise.all([
    db('courses').find({ _id: { $in: courseIds } }, { projection: { title: 1, sections: 1 } }).sort({ title: 1 }).toArray(),
    db('activity').aggregate([
      { $match: { userId, courseId: { $in: courseIds }, type: { $in: ['lesson.completed', 'quiz.submitted'] } } },
      { $group: { _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: 'UTC' } }, lessons: { $sum: { $cond: [{ $eq: ['$type', 'lesson.completed'] }, 1, 0] } } } },
    ]).toArray(),
    db('users').findOne({ _id: userId }, { projection: { learningGoal: 1 } }),
    db('practiceAttempts').countDocuments({ ...scope, submittedAt: { $gte: week } }),
    db('practiceAttempts').find({ ...scope, 'result.type': 'scored' }, { projection: { topic: 1, submittedAt: 1, 'result.score': 1 } })
      .sort({ submittedAt: -1 }).limit(12).toArray(),
  ]);
  const completedLessons = days.filter(day => day._id >= startsOn).reduce((total, day) => total + day.lessons, 0);
  res.json({ streak: currentStreak(days), courses: courses.map(course => summarizeCourse(course, records.get(course._id))), practiceScores,
    weekly: { startsOn, completedLessons, completedPractice, goal: profile?.learningGoal || { lessons: 3, practice: 2 } } });
});

insights.patch('/me/learning-goal', role('student'), async (req, res) => {
  const { lessons, practice } = req.body;
  assert(Number.isInteger(lessons) && lessons >= 1 && lessons <= 35 && Number.isInteger(practice) && practice >= 0 && practice <= 35,
    400, 'Choose 1 to 35 lessons and 0 to 35 practice attempts.');
  await throttle('learning-goal:' + req.user._id, 15, 60000);
  const learningGoal = { lessons, practice };
  await db('users').updateOne({ _id: req.user._id }, { $set: { learningGoal } });
  res.json(learningGoal);
});
