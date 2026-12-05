import express, { Router } from 'express';
import { auth, role, userView } from './auth.js';
import { canonicalSelectors } from './authorization/identifiers.js';
import { legacyAuthorization } from './authorization/authorize.js';
import { db, now, runDemoWorkspace } from './db.js';
import { demoAccount, demoAccountRole, endDemoSession, requestDemoPasswordReset } from './demo-students.js';
import { flagshipCourses } from './flagship-courses.js';
import { foundationCourses } from './foundation-courses.js';
import { courses } from './courses.js';
import { categoryCards } from './category-cards.js';
import { discovery } from './discovery.js';
import { instructorDirectory } from './instructor-directory.js';
import { enrollment, learning } from './learning.js';
import { demoPayments } from './demo-payments.js';
import { insights } from './insights.js';
import { practice } from './practice.js';
import { skillActivity } from './skill-activity.js';
import { tutor } from './tutor.js';
import { createAICourseRouter } from './ai-course-creator.js';
import { youtube } from './youtube.js';
import { videoLibrary } from './video-library.js';
import { playlistRoutes } from './playlists.js';
import { additionalLearning } from './additional-learning.js';
import { courseDownloads } from './course-downloads.js';
import { courseVideos } from './course-videos.js';
import { courseMessages } from './course-messages.js';
import { courseEvents } from './course-events.js';

export const demoWorkspace = Router();
const demoCourseCreator = createAICourseRouter();
const facultyId = 'catalog-edunex-faculty';
let ready;

function prepareWorkspace() {
  if (!ready) ready = (async () => {
    await Promise.all([
      db('enrollments').createIndex({ userId: 1, courseId: 1 }, { unique: true }),
      db('enrollments').createIndex({ 'certificate.code': 1 }, { unique: true, sparse: true }),
      db('demoPayments').createIndex({ userId: 1, courseId: 1 }, { unique: true }),
      db('reviews').createIndex({ courseId: 1, userId: 1 }, { unique: true }),
      db('limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db('demoRosterHistory').createIndex({ courseId: 1, instructorId: 1, createdAt: -1, _id: 1 }),
      db('downloadHistory').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    await db('users').updateOne({ _id: facultyId }, { $setOnInsert: {
      name: 'EduNex Faculty', role: 'instructor', status: 'active', verified: true,
      publicTeachingProfile: {
        displayName: 'EduNex Faculty', headline: 'Programming Instructor', visible: true, status: 'published',
        bio: 'Practical courses in web development and programming.', experience: 'Project-based instruction',
        expertise: ['Web development'], subjects: ['Programming'],
      },
    } }, { upsert: true });
    const samples = [
      ...flagshipCourses(facultyId, { includeVideos: true }),
      ...foundationCourses(facultyId).map(course => ({
        ...course, status: 'published', price: course._id === 'javascript' ? 6000 : course.price,
      })),
    ];
    await db('courses').bulkWrite(samples.map(course => ({
      updateOne: { filter: { _id: course._id }, update: { $setOnInsert: course }, upsert: true },
    })));
  })().catch(error => { ready = undefined; throw error; });
  return ready;
}

async function restorePracticeReceipts(userId, receipts) {
  if (!receipts.length) return;
  const courses = await db('courses').find({
    _id: { $in: receipts.map(payment => payment.courseId) }, status: 'published', price: { $gt: 0 },
  }, { projection: { _id: 1, ownerId: 1 } }).toArray();
  const owners = new Map(courses.map(course => [course._id, course.ownerId]));
  for (const { _id, courseId, courseTitle, amount, currency, createdAt } of receipts) {
    const instructorId = owners.get(courseId);
    if (!instructorId) continue;
    await db('demoPayments').updateOne({ userId, courseId }, { $setOnInsert: {
      _id, userId, courseId, courseTitle, amount, currency, createdAt, instructorId,
      status: 'approved', mode: 'demo', method: 'demo', completion: 'automatic', completedAt: createdAt,
    } }, { upsert: true });
    await enrollment(userId, courseId, 'demo');
  }
}

demoWorkspace.use(express.json({ limit: '128kb' }));
demoWorkspace.use((req, res, next) => { req.body ??= {}; next(); });
demoWorkspace.use(canonicalSelectors);
demoWorkspace.post('/auth/logout', endDemoSession);
demoWorkspace.post('/auth/request-reset', requestDemoPasswordReset);
demoWorkspace.use(async (req, res, next) => {
  const account = await demoAccount(req);
  if (!account && req.path === '/auth/me' && req.method === 'GET') return res.json({ user: null, demo: true });
  const publicCatalog = req.method === 'GET' && /^\/catalog(?:\/[A-Za-z0-9_-]{1,60})?$/.test(req.path);
  if (!account && !publicCatalog) return res.status(401).json({ error: 'Sign in to your demo account.' });
  const receipts = account && demoAccountRole(account) === 'student' && req.path === '/auth/me'
    ? await db('demoStudentReceipts').find({ accountId: account._id }).limit(1000).toArray() : [];
  await runDemoWorkspace(async () => {
    await prepareWorkspace();
    if (!account) return next();
    const courseCreatorEnabled = demoAccountRole(account) === 'instructor' && Boolean(account.importedLocalAccountId);
    req.user = await db('users').findOneAndUpdate({ _id: account._id }, { $set: { demoCourseCreator: courseCreatorEnabled }, $setOnInsert: {
      name: account.name, email: account.email, role: demoAccountRole(account), status: 'active', verified: true, demoAccount: true,
    } }, { upsert: true, returnDocument: 'after' });
    await restorePracticeReceipts(account._id, receipts);
    next();
  });
});

demoWorkspace.use(legacyAuthorization());
demoWorkspace.get('/auth/me', (req, res) => res.json({ user: { ...userView(req.user), demoCourseCreator: req.user.demoCourseCreator === true }, demo: true }));
demoWorkspace.get('/announcements', role('student', 'instructor'), (req, res) => res.json([]));
demoWorkspace.get('/live-classes', role('student', 'instructor'), (req, res) => res.json({ classes: [], serverTime: Date.now() }));
demoWorkspace.get('/me/orders', role('student'), (req, res) => res.json([]));
demoWorkspace.use((req, res, next) => {
  const path = req.path.toLowerCase();
  if (/^\/(?:admin|webhooks)(?:\/|$)/.test(path) ||
      (/^\/studio(?:\/|$)/.test(path) && req.user?.role !== 'instructor') ||
      (path.startsWith('/auth/') && !(req.method === 'PATCH' && path === '/auth/profile'))) {
    return res.status(404).json({ error: 'This feature is available in the live workspace.' });
  }
  next();
});
demoWorkspace.use('/auth', auth);
demoWorkspace.use(demoCourseCreator);
demoWorkspace.use(categoryCards, courses, discovery, instructorDirectory, learning, demoPayments, insights, practice,
  skillActivity, tutor, youtube, videoLibrary, playlistRoutes, additionalLearning, courseDownloads, courseVideos, courseMessages, courseEvents);
demoWorkspace.use((req, res) => res.status(404).json({ error: 'This feature is available in the live workspace.' }));
