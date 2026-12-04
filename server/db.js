import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';

const workspaceScope = new AsyncLocalStorage();
export const inDemoWorkspace = () => Boolean(workspaceScope.getStore());
export function runDemoWorkspace(callback) {
  const { db, name, getClient } = mongoose.connection;
  if (workspaceScope.getStore()) throw new Error('Demo workspace scope is already active.');
  const workspaceDb = getClient.call(mongoose.connection).db(db.databaseName + '_demo');
  if (workspaceDb.databaseName === name) throw new Error('Demo and Live databases must differ.');
  return workspaceScope.run(workspaceDb, callback);
}
export const id = () => randomUUID();
export const now = () => new Date();
export const day = () => new Date().toISOString().slice(0, 10);
export const demo = () => inDemoWorkspace() || (process.env.NODE_ENV !== 'production' && process.env.DEMO_MODE === 'true');
export const activeEnrollment = () => ({ status: 'active', ...(!demo() && { source: { $ne: 'demo' } }) });
export const origin = () => (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
export const db = name => (workspaceScope.getStore() || mongoose.connection.db).collection(name);
export async function connect() {
  await mongoose.connect(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/edunex', { serverSelectionTimeoutMS: 5000 });
  await Promise.all([
    db('users').createIndex({ email: 1 }, { unique: true }),
    db('users').createIndex({ subscriptionLoginId: 1 }, { unique: true, partialFilterExpression: { subscriptionLoginId: { $type: 'string' } } }),
    db('users').createIndex({ 'simulatedSubscription.createdAt': -1, _id: -1 }, { partialFilterExpression: { demoSubscription: true } }),
    db('courses').createIndex({ status: 1, category: 1, createdAt: -1 }),
    db('courses').createIndex({ ownerId: 1 }),
    db('catalogCategoryOverrides').createIndex({ category: 1, createdAt: 1 }),
    db('courses').createIndex({ instructorId: 1 }),
    db('courses').createIndex({ status: 1, rank: 1, title: 1, _id: 1 }),
    db('courses').createIndex({ instructorId: 1, status: 1 }),
    db('courses').createIndex({ ownerId: 1, status: 1 }),
    db('liveClasses').createIndex({ instructorId: 1, status: 1, startsAt: 1 }),
    db('liveClasses').createIndex({ courseId: 1, instructorId: 1, status: 1, startsAt: 1 }),
    db('liveClasses').createIndex({ status: 1, startsAt: 1 }),
    db('liveClasses').createIndex({ roomName: 1 }, { unique: true, sparse: true }),
    db('liveClassEmailJobs').createIndex({ nextAttemptAt: 1, deliverBefore: 1 }),
    db('liveClassEmailJobs').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('liveAttendance').createIndex({ classId: 1, userId: 1, joinedAt: 1 }),
    db('courseEvents').createIndex({ courseId: 1, instructorId: 1, date: 1, time: 1 }),
    db('courseMessages').createIndex({ instructorId: 1, courseId: 1, studentId: 1, createdAt: -1, _id: -1 }),
    db('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('sessions').createIndex({ userId: 1 }),
    db('demoStudentAccounts').createIndex({ email: 1 }, { unique: true }),
    db('demoStudentAccounts').createIndex({ 'pendingDemoSignup.expiresAt': 1 }, { expireAfterSeconds: 0 }),
    db('demoStudentAccounts').createIndex({ 'pendingDemoSignup.linkHash': 1 }, { unique: true, sparse: true }),
    db('demoStudentSessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('demoStudentReceipts').createIndex({ accountId: 1, courseId: 1 }, { unique: true }),
    db('demoStudentReceipts').createIndex({ accountId: 1, createdAt: -1 }),
    db('tokens').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('tokens').createIndex({ userId: 1, purpose: 1 }),
    db('tokens').createIndex({ codeHash: 1 }, { sparse: true }),
    db('enrollments').createIndex({ userId: 1, courseId: 1 }, { unique: true }),
    db('enrollments').createIndex({ courseId: 1, status: 1 }),
    db('enrollments').createIndex({ userId: 1, status: 1, lastAt: -1, createdAt: -1 }),
    db('enrollments').createIndex({ 'certificate.code': 1 }, { unique: true, sparse: true }),
    db('orders').createIndex({ userId: 1, courseId: 1, status: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } }),
    db('orders').createIndex({ stripeSessionId: 1 }, { unique: true, sparse: true }),
    db('demoPayments').createIndex({ userId: 1, courseId: 1 }, { unique: true }),
    db('demoPayments').createIndex({ userId: 1, createdAt: -1, _id: -1 }),
    db('demoPayments').createIndex({ status: 1, createdAt: -1, _id: -1 }),
    db('demoPayments').createIndex({ createdAt: -1, _id: -1 }),
    db('reviews').createIndex({ courseId: 1, createdAt: -1 }),
    db('reviews').createIndex({ courseId: 1, userId: 1 }, { unique: true }),
    db('notifications').createIndex({ userId: 1, createdAt: -1 }),
    db('activity').createIndex({ userId: 1, createdAt: -1 }),
    db('activity').createIndex({ type: 1, courseId: 1, createdAt: -1 }),
    db('limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('practiceAttempts').createIndex({ userId: 1, createdAt: -1, _id: -1 }),
    db('practiceAttempts').createIndex({ userId: 1, courseId: 1, submittedAt: -1 }),
    db('practiceAttempts').createIndex({ courseId: 1, submittedAt: -1 }),
    db('tutor').createIndex({ userId: 1, courseId: 1, createdAt: -1 }),
    db('tutor').createIndex({ userId: 1, courseId: 1, conversationId: 1, createdAt: -1, _id: -1 }),
    db('tutorConversations').createIndex({ userId: 1, courseId: 1, updatedAt: -1, _id: -1 }),
    db('youtubeUsage').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('youtubeSearchCache').createIndex({expiresAt:1},{expireAfterSeconds:0}),
    db('youtubeVideoMetadata').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('studentVideos').createIndex({ userId: 1, savedAt: -1 }),
    db('studentVideos').createIndex({ userId: 1, watchedAt: -1 }),
    db('studentAdditionalLearning').createIndex({userId:1,updatedAt:-1,_id:-1}),
    db('studentAdditionalLearning').createIndex({userId:1,courseId:1}),
    db('videoPlaylists').createIndex({ userId:1, updatedAt:-1 }),
    db('videoPlaylists').createIndex({userId:1,lastPlayedAt:-1}),
    db('videoPlaylists').createIndex({userId:1,learningIds:1}),
    db('downloadHistory').createIndex({ userId:1, courseId:1, downloadedAt:-1 }),
    db('downloadHistory').createIndex({ expiresAt:1 }, {expireAfterSeconds:0}),
    db('courseVideoAssignments').createIndex({ courseId: 1, lessonId: 1 }),
    db('lessonVideoRecommendations').createIndex({ courseId: 1 }),
    db('lessonVideoRecommendations').createIndex({ nextAttemptAt: 1 }),
    db('lessonVideoRecommendations').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('audit').createIndex({ createdAt: -1 }),
    db('aiCourseProviderEvents').createIndex({ kind: 1, createdAt: -1 }),
    db('aiCourseProviderEvents').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db('aiCourseProviderHealth').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}
export const http = (status, message) => Object.assign(new Error(message), { status });
export function assert(condition, status, message) {
  if (!condition) throw http(status, message);
}
export function string(value, max = 255, min = 1) {
  assert(typeof value === 'string' && value.trim().length >= min && value.length <= max, 400, 'Check the required fields and length limits.');
  return value.trim();
}
export const optional = (value, max) => string(value ?? '', max, 0);
export const duplicate = error => error.code === 11000;
export async function throttle(key, limit, period, message = 'Usage limit reached. Please try again later.') {
  const bucket = Math.floor(Date.now() / period);
  const record = await db('limits').findOneAndUpdate(
    { _id: key + ':' + bucket },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 2) * period) } },
    { upsert: true, returnDocument: 'after' },
  );
  if (record.count > limit) {
    const retryAt = new Date((bucket + 1) * period).toISOString();
    throw Object.assign(http(429, message), { code: 'rate_limited', retryAt });
  }
}
export const audit = (userId, action, target, detail = {}) => db('audit').insertOne({ userId, action, target, detail, createdAt: now() });
export const notify = (userId, key, message) => db('notifications').updateOne(
  { _id: userId + ':' + key }, { $setOnInsert: { userId, message, read: false, createdAt: now() } }, { upsert: true },
);
export const activity = (userId, courseId, type, detail = {}) => db('activity').insertOne({ userId, courseId, type, ...detail, createdAt: now() });
