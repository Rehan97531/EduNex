import {canonicalApiPath,canonicalSelectors,guardRouteIds} from './authorization/identifiers.js';
import {legacyAuthorization} from './authorization/authorize.js';
import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, connect, db, origin } from './db.js';
import { auth, identity, role } from './auth.js';
import { courses } from './courses.js';
import { categoryCards, runCategoryArtBatch } from './category-cards.js';
import { courseEvents } from './course-events.js';
import { liveClassroom, liveKitWebhook, startClassroomWorker } from './live-classroom.js';
import { liveKitConnectSources } from './livekit-service.js';
import { startLocalLiveKit } from './local-livekit.js';
import { classroomProvider } from './classroom-provider.js';
import { courseMessages } from './course-messages.js';
import { instructorDirectory } from './instructor-directory.js';
import { aiCourseCreator } from './ai-course-creator.js';
import { learning } from './learning.js';
import { discovery } from './discovery.js';
import { skillActivity } from './skill-activity.js';
import { insights } from './insights.js';
import { practice } from './practice.js';
import { billing, webhook } from './billing.js';
import { tutor } from './tutor.js';
import {additionalLearning} from './additional-learning.js';
import { videoTutor } from './video-tutor.js';
import {playlistRoutes} from './playlists.js';
import { videoLibrary } from './video-library.js';
import { courseDownloads } from './course-downloads.js';
import { courseVideos } from './course-videos.js';
import { youtube } from './youtube.js';
import { primePublishedVideoDiscovery, runVideoDiscoveryBatch } from './video-recommendations.js';
import { admin } from './admin.js';
import {studioRecordRoutes} from './studio-records.js';
import { demoPayments, syncApprovedDemoPayments } from './demo-payments.js';
import { demoStudents } from './demo-students.js';
import { demoWorkspace } from './demo-workspace.js';

import { tenantRouteGuard } from './tenancy/route-context.js';

for(const router of [auth,admin,studioRecordRoutes,aiCourseCreator,categoryCards,courses,learning,insights,discovery,skillActivity,practice,billing,tutor,demoPayments,youtube,videoTutor,courseVideos,videoLibrary,playlistRoutes,courseDownloads,additionalLearning])guardRouteIds(router);

export const app = express();
app.disable('x-powered-by');
const classroomConnectSources = classroomProvider() === 'livekit' ? liveKitConnectSources() : [];
app.use(helmet({
  strictTransportSecurity: process.env.NODE_ENV === 'production' ? undefined : false,
  contentSecurityPolicy: { directives: { scriptSrc: ["'self'", 'https://www.youtube.com'], imgSrc: ["'self'", 'data:', 'https://i.ytimg.com'], connectSrc: ["'self'", ...classroomConnectSources], frameSrc: ["'self'", 'https://www.youtube-nocookie.com'], mediaSrc: ["'self'", 'blob:'], upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null } },
}));
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
const loopbackPort = url => /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):(\d+)$/.exec(url)?.[1];

function isLocalAppOrigin(req, candidate, configuredOrigin) {
  const appPort = loopbackPort(configuredOrigin);
  const candidatePort = loopbackPort(candidate);
  return process.env.NODE_ENV !== 'production' && appPort && candidatePort
    && candidate === 'http://' + req.get('host')
    && (candidatePort === appPort || candidatePort === String(req.socket.localPort));
}

app.use('/api',canonicalApiPath);
app.post('/api/webhooks/livekit', express.raw({ type: 'application/webhook+json', limit: '128kb' }), liveKitWebhook);
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '128kb' }), webhook);
app.use('/api', (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const candidate = req.get('origin');
    const configuredOrigin = origin();
    assert(!candidate || candidate === configuredOrigin || isLocalAppOrigin(req, candidate, configuredOrigin),
      403, 'This request came from an unexpected origin.');
    req.appOrigin = candidate || configuredOrigin;
    assert(req.get('sec-fetch-site') !== 'cross-site', 403, 'Cross-site requests are blocked.');
    assert(req.is('application/json'), 415, 'Send an application/json request.');
  }
  next();
});
app.use('/api/demo-student/workspace', demoWorkspace);
app.use('/api', identity,legacyAuthorization());
app.post('/api/studio/assets', role('admin','instructor'), express.json({ limit: '11mb' }));
app.use('/api', express.json({ limit: '1mb' }));
app.use('/api', (req, res, next) => { req.body ??= {}; next(); });
app.use('/api',canonicalSelectors);
app.use('/api', tenantRouteGuard);
app.get('/api/health', async (req, res) => {
  await db('users').findOne({}, { projection: { _id: 1 } });
  res.json({ status: 'ok' });
});
app.get('/api/announcements', role(), async (req, res) => res.json(await db('announcements').find({}).sort({ createdAt: -1 }).limit(5).toArray()));
app.use('/api/auth', auth);
app.use('/api/demo-student', demoStudents);
app.use('/api', aiCourseCreator, studioRecordRoutes, categoryCards, billing, demoPayments, instructorDirectory, courseEvents, liveClassroom, courseMessages, courses, learning, insights, discovery, skillActivity, practice, tutor, youtube, videoTutor, courseVideos, videoLibrary, playlistRoutes, courseDownloads, additionalLearning);
app.use('/api/admin', admin);
app.use('/api', (req, res) => res.status(404).json({ error: 'This endpoint does not exist.' }));
const root = resolve('dist');
if (existsSync(resolve(root, 'index.html'))) {
  app.use(express.static(root));
  app.get('/{*path}', (req, res) => res.sendFile(resolve(root, 'index.html')));
}
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
  if (status >= 500) console.error(JSON.stringify({ level: 'error', method: req.method, path: req.path, error: error.name, status }));
  const timedLimit = ['youtube_quota', 'rate_limited'].includes(error.code) && error.retryAt;
  if (timedLimit) res.set('Retry-After', String(Math.max(1, Math.ceil((Date.parse(error.retryAt) - Date.now()) / 1000))));
  res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : error.message,
    ...(timedLimit && { code: error.code, retryAt: error.retryAt }) });
});
export async function start() {
  if (process.env.NODE_ENV === 'production') {
    assert(process.env.APP_URL?.startsWith('https://') && process.env.MONGO_URL, 500, 'Set the HTTPS app URL and MongoDB connection.');
  }
  await connect();
  await syncApprovedDemoPayments();
  const port = Number(process.env.PORT || 5000);
  return new Promise((ready, fail) => {
    const server = app.listen(port, '127.0.0.1', error => {
      if (error) { fail(error); return; }
      console.log('EduNex API listening on http://localhost:' + server.address().port);
      if (classroomProvider() === 'livekit') server.once('close', startLocalLiveKit(server.address().port));
      ready(server);
      server.once('close', aiCourseCreator.startQueue());
      if (process.env.NODE_ENV !== 'test') {
      server.once('close', startClassroomWorker());
      primePublishedVideoDiscovery().catch(error => console.error('Video discovery initialization failed:', error.name));
      let creatingCategoryArt = false;
      const refreshCategoryArt = async () => {
        if (creatingCategoryArt) return;
        creatingCategoryArt = true;
        try { await runCategoryArtBatch(); }
        catch (error) { console.error('Category artwork worker failed:', error.name); }
        finally { creatingCategoryArt = false; }
      };
      void refreshCategoryArt();
      const categoryTimer = setInterval(refreshCategoryArt, 30000);
      categoryTimer.unref();
      server.once('close', () => clearInterval(categoryTimer));
      let working = false;
      const timer = setInterval(async () => {
        if (working) return;
        working = true;
        try { await runVideoDiscoveryBatch(); }
        catch (error) { console.error('Video discovery failed:', error.name); }
        finally { working = false; }
      }, 15000);
      timer.unref();
      server.once('close', () => clearInterval(timer));
      }
    });
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await start();
