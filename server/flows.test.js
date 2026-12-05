import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import Stripe from 'stripe';
import { tracks } from './curriculum.js';
import { createIsolatedMongo } from './test-support/isolated-mongo.js';
import { installTenantReadIntegration } from './tenancy/route-context.js';

const isolatedMongo = await createIsolatedMongo();
const database = isolatedMongo.name;
process.env.NODE_ENV = 'test';
process.env.DEMO_MODE = 'true';
process.env.MONGO_URL = isolatedMongo.uri;
process.env.PORT = '0';
process.env.APP_URL = 'http://localhost:5173';
process.env.SMTP_URL = '';
process.env.OPENAI_API_KEY = '';
process.env.ANTHROPIC_API_KEY = '';
process.env.GROQ_API_KEY = '';
process.env.YOUTUBE_DATA_API_KEY = '';
process.env.YOUTUBE_API_KEY = '';
process.env.STRIPE_SECRET_KEY = 'sk_test_local_signature_only';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_edunex_test_only';
process.env.ADMIN_EMAIL = '';
process.env.ADMIN_PASSWORD = '';

let server, base, db, fulfill;
async function client(path, { method = 'GET', body, cookie, origin } = {}) {
  const response = await fetch(base + '/api' + path, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}), ...(origin ? { Origin: origin } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
async function login(role) {
  const response = await client('/auth/login', { method: 'POST', body: { email: role + '@edunex.test', password: 'EduNexDemo2026!' } });
  assert.equal(response.status, 200, JSON.stringify(response.data));
  return response.cookie;
}
before(async () => {
  await import('./seed.js');
  ({ db } = await import('./db.js'));
  ({ fulfill } = await import('./billing.js'));
  const { start } = await import('./app.js');
  await mongoose.connect(isolatedMongo.uri);
  await installTenantReadIntegration(mongoose.connection, isolatedMongo);
  server = await start();
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  // Cleanup is owned by the exact-target/run-marker guard, not a name-prefix check.
  await isolatedMongo.close();
  await mongoose.disconnect();
});

test('a second API startup reports a port conflict without reading an unbound address', async () => {
  const previous = process.env.PORT;
  process.env.PORT = String(server.address().port);
  try {
    const { start } = await import('./app.js');
    await assert.rejects(start(), { code: 'EADDRINUSE' });
  } finally { process.env.PORT = previous; }
});

test('course schemas validate persisted shapes and retain uniqueness indexes', async () => {
  const { Course, Enrollment, Review, validateRecord } = await import('./course-models.js');
  const course = await db('courses').findOne({ _id: 'react' });
  await validateRecord(Course, course);
  const quiz = course.sections.at(-1).lessons[0];
  quiz.preview = true;
  await assert.rejects(validateRecord(Course, course), { name: 'ValidationError' });
  quiz.preview = false;
  course.sections[0].lessons[0]._id = quiz._id;
  await assert.rejects(validateRecord(Course, course), { name: 'ValidationError' });

  const key = { courseId: 'react', userId: 'schema-test-student' };
  const date = new Date();
  const enrollment = {
    ...key, _id: 'schema-test-enrollment', status: 'active', source: 'free', completed: [], attempts: [], createdAt: date,
  };
  const review = { ...key, rating: 5, comment: 'A helpful course.', name: 'Student', showcase: false, createdAt: date, updatedAt: date };
  await validateRecord(Enrollment, enrollment);
  await validateRecord(Review, review);
  const {comment,...starsOnly}=review;
  await validateRecord(Review,starsOnly);
  await assert.rejects(validateRecord(Enrollment, { ...enrollment, source: 'unknown' }), { name: 'ValidationError' });
  await assert.rejects(validateRecord(Review, { ...review, rating: 4.5 }), { name: 'ValidationError' });

  const [enrollments, reviews, courses] = await Promise.all(['enrollments', 'reviews', 'courses'].map(name => db(name).indexes()));
  assert.ok(enrollments.some(index => index.unique && index.key.userId === 1 && index.key.courseId === 1));
  assert.ok(reviews.some(index => index.unique && index.key.userId === 1 && index.key.courseId === 1));
  assert.ok(enrollments.some(index => index.key.userId === 1 && index.key.status === 1 && index.key.lastAt === -1));
  assert.ok(courses.some(index => index.key.status === 1 && index.key.rank === 1 && index.key._id === 1));
});

test('catalog filters and public previews expose only allowed fields', async () => {
  assert.equal((await client('/catalog')).data.total, 4);
  assert.equal((await client('/catalog?q=%5B')).data.total, 0);
  const hooks = await client('/youtube/search?' + new URLSearchParams({ q: 'React Hooks', channel: 'Code With Harry' }));
  assert.deepEqual(hooks.data.items.map(item => item.channel), ['CodeWithHarry', 'CodeWithHarry']);
  assert.ok((await client('/catalog?q=React%20full%20course')).data.items.some(course => course._id === 'react'));
  assert.equal((await client('/catalog?price=free')).data.total, 2);
  for (const level of ['Beginner', 'Intermediate', 'Advanced']) {
    const filtered = await client('/catalog?' + new URLSearchParams({ category: 'Database', level, q: 'MongoDB' }));
    assert.deepEqual(filtered.data.items.map(course => course._id), ['mongo']);
    assert.deepEqual(filtered.data.items[0].levels, ['Beginner', 'Intermediate', 'Advanced']);
  }
  const detail = await client('/catalog/mongo');
  assert.ok(detail.data.sections.some(section => section.level === 'Advanced'));
  assert.ok(detail.data.sections.every(section => section.lessons.every(lesson => !Object.hasOwn(lesson, 'content'))));
  const preview = await client('/courses/mongo/lessons/mongo-lesson-0');
  assert.equal(preview.data.contentFormat, 'markdown');
  assert.match(preview.data.content, /## Step by step[\s\S]+## Worked example[\s\S]+## Try it/);
  assert.equal((await client('/courses/mongo/lessons/mongo-lesson-8')).status, 403);
  assert.equal((await client('/catalog?duration=100')).data.total, 2);
  assert.equal((await client('/courses/react/lessons/react-lesson-0')).status, 200);
  assert.equal((await client('/courses/react/lessons/react-lesson-1')).status, 403);
  assert.equal((await client('/courses/react/lessons/react-quiz')).status, 403);
});
test('each flagship study topic has at least two video options with YouTube discovery disabled', async () => {
  const { lessonRecommendations, lessonVideoCounts } = await import('./video-recommendations.js');
  for (const [courseId] of tracks) {
    const course = await db('courses').findOne({ _id: courseId });
    const counts = await lessonVideoCounts(course);
    for (const lesson of course.sections.flatMap(section => section.lessons)) {
      if (lesson.type === 'quiz') {
        assert.equal(counts.get(lesson._id), 0);
        continue;
      }
      assert.equal(lesson.contentFormat, 'markdown');
      assert.match(lesson.content, /## Step by step[\s\S]+## Worked example[\s\S]+## Try it/);
      assert.ok(counts.get(lesson._id) >= 2, course.title + ' / ' + lesson.title);
      const { items } = await lessonRecommendations(course, lesson);
      assert.ok(items.length >= 1, 'No recommendation for ' + lesson.title);
      assert.ok(items.every(item => item.id !== lesson.youtubeId));
      assert.equal(new Set(items.map(item => item.id)).size, items.length);
    }
  }
});

test('registration, verification, password reset and permission enforcement', async () => {
  const email = 'qa@edunex.test';
  const password = 'An-original-test-password-1';
  const reg = await client('/auth/register', { method: 'POST', body: { email, password, name: 'QA Student', role: 'admin' } });
  assert.equal(reg.status, 201);
  assert.equal((await client('/auth/login', { method: 'POST', body: { email, password } })).status, 403);
  const token = new URL(reg.data.link).searchParams.get('token');
  assert.equal((await client('/auth/verify', { method: 'POST', body: { token } })).status, 200);
  assert.equal((await client('/auth/verify', { method: 'POST', body: { token } })).status, 400);
  const account = await client('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(account.data.user.role, 'student');
  assert.equal((await client('/admin/users', { cookie: account.cookie })).status, 403);
  assert.equal((await client('/auth/logout', { method: 'POST', body: {}, origin: 'https://example.invalid', cookie: account.cookie })).status, 403);
  const reset = await client('/auth/request-reset', { method: 'POST', body: { email } });
  const resetToken = new URL(reset.data.link).searchParams.get('token');
  const newPassword = 'A-different-test-password-2';
  assert.equal((await client('/auth/reset', { method: 'POST', body: { token: resetToken, password: newPassword } })).status, 200);
  assert.equal((await client('/auth/me', { cookie: account.cookie })).data.user, null);
  assert.equal((await client('/auth/login', { method: 'POST', body: { email, password: newPassword } })).status, 200);
});
test('signup works on the local Express origin and verification stays on that address', async () => {
  const registration = {
    name: 'Local Signup', email: 'local-signup@edunex.test', password: 'Local-signup-test-password',
  };
  const post = (endpoint, body, origin = base) => client('/auth/' + endpoint, { method: 'POST', body, origin });
  assert.equal((await post('register', registration, 'http://localhost:4001')).status, 403);
  assert.equal((await post('register', registration, 'https://untrusted.example')).status, 403);
  const matchingPortDifferentHost = base.replace('127.0.0.1', 'localhost');
  assert.equal((await post('register', registration, matchingPortDifferentHost)).status, 403);
  process.env.NODE_ENV = 'production';
  try {
    assert.equal((await post('register', registration)).status, 403);
  } finally {
    process.env.NODE_ENV = 'test';
  }
  const created = await post('register', registration);
  assert.equal(created.status, 201);
  const verification = new URL(created.data.link);
  assert.equal(verification.origin, base);
  const resend = await post('request-verify', { email: registration.email });
  assert.equal(new URL(resend.data.link).origin, base);
  assert.equal((await post('verify', { token: verification.searchParams.get('token') })).status, 200);
  assert.equal((await post('login', { email: registration.email, password: registration.password })).status, 200);
});

test('student enrollment, course-grounded tutor, quiz grading, progress and certificate', async () => {
  const cookie = await login('student');
  const post = (path, body = {}) => client(path, { method: 'POST', body, cookie });
  const lookup = '/discovery?' + new URLSearchParams({ q: 'Controlled forms' });
  const guest = await client(lookup);
  assert.equal(guest.status, 200);
  assert.ok(guest.data.rows.some(row => row.kind === 'Lessons' && row.path === '/courses/react'));
  assert.ok(!guest.data.rows.some(row => row.path.startsWith('/learn/')));
  assert.equal((await client('/me/ai-activity')).status, 401);
  assert.equal((await post('/courses/react/tutor', { question: 'How does useState work?' })).status, 403);
  assert.equal((await post('/courses/node/enroll')).status, 403);
  const enroll = await Promise.all([post('/courses/react/enroll'), post('/courses/react/enroll')]);
  assert.deepEqual(enroll.map(r => r.status), [200, 200]);
  assert.ok((await client(lookup, { cookie })).data.rows.some(row => row.path === '/learn/react/react-lesson-4'));
  const tutor = await post('/courses/react/tutor', { question: 'How does useState work?' });
  assert.equal(tutor.status, 201);
  assert.ok(tutor.data.citations.length);
  assert.ok(tutor.data.citations.every(c => c.lessonId.startsWith('react-')));
  assert.ok((await client('/me/ai-activity', { cookie })).data.some(row => row.courseId === 'react' && row.chat === 'default'));
  const practice = await post('/courses/react/tutor', { question: 'Practice useState', mode: 'practice' });
  assert.match(practice.data.answer, /^Practice/);
  assert.equal((await post('/courses/node/tutor', { question: 'What does npm do?' })).status, 403);
  for (let i = 0; i < 13; i++) assert.equal((await post('/courses/react/lessons/react-lesson-' + i + '/complete')).status, 200);
  const trending = (await client('/discovery')).data.popularTopics;
  assert.ok(trending.some(topic => topic.course === 'React.js Complete Course'));
  assert.ok(trending.every(topic => !topic.path.startsWith('/learn/')));
  const quiz = '/courses/react/lessons/react-quiz';
  assert.equal((await post(quiz + '/complete')).status, 409);
  const attempt = await post(quiz + '/attempts');
  assert.equal(attempt.status, 201);
  assert.ok(attempt.data.questions.every(q => !Object.hasOwn(q, 'correct')));
  assert.equal((await post('/courses/react/tutor', { question: 'What is useState?' })).status, 409);
  const missed = await post(quiz + '/attempts/' + attempt.data._id, { answers: [1, 1] });
  assert.equal(missed.data.score, 50);
  assert.equal((await client('/me/insights')).status, 401);
  const insights = await client('/me/insights', { cookie });
  assert.equal(insights.status, 200);
  assert.equal(insights.data.streak, 1);
  const react = insights.data.courses.find(course => course.id === 'react');
  const weak = react.topics.find(topic => topic.id === 'react-lesson-4');
  assert.deepEqual([weak.questions, weak.correct, weak.quizId], [1, 0, 'react-quiz']);
  assert.ok(weak.skills.includes('react'));
  assert.ok(!insights.data.courses.some(course => course.id === 'node'));
  assert.ok(!Object.hasOwn(react.quizzes[0], 'answers'));
  const retake = await post(quiz + '/attempts');
  const results = await post(quiz + '/attempts/' + retake.data._id, { answers: [0, 1] });
  const revised = await client('/me/insights', { cookie });
  assert.deepEqual(revised.data.courses.find(course => course.id === 'react').topics.find(topic => topic.id === weak.id).correct, 1);
  assert.deepEqual({ score: results.data.score, passed: results.data.passed, percent: results.data.percent }, { score: 100, passed: true, percent: 100 });
  assert.equal(results.data.review.length, 2);
  const nextCookie = await login('student');
  const learning = (await client('/me/learning', { cookie: nextCookie })).data;
  assert.equal(learning.items.find(c => c._id === 'react').percent, 100);
  const certificate = learning.items.find(c => c._id === 'react').certificate;
  assert.equal((await client('/certificates/' + certificate.code)).data.holder, 'Alex Morgan');
  assert.equal(await db('enrollments').countDocuments({ courseId: 'react' }), 1);
});
test('admin controls courses and instructor assignment without losing enrolled access', async () => {
  const instructor = await login('instructor');
  const student = await login('student');
  const admin = await login('admin');
  const write = (path, cookie, body, method = 'POST') => client(path, { method, cookie, body });
  const resource = { type: 'text/plain', name: 'notes.txt', data: Buffer.from('Course notes').toString('base64') };
  assert.equal((await write('/studio/assets', student, resource)).status, 403);
  const asset = await write('/studio/assets', admin, resource);
  assert.equal(asset.status, 201);
  const instructorId = (await client('/studio/instructors', { cookie: admin })).data[0]._id;
  const details = {
    title: 'QA course', subtitle: 'QA course', description: 'QA course', category: 'Backend', level: 'Beginner', language: 'English',
    instructorId, outcomes: ['Verify course publishing'], sections: [
      { title: 'Foundation', lessons: [{ type: 'resource', title: 'Notes', fileId: asset.data._id, minutes: 5 }] },
    ],
  };
  assert.equal((await write('/studio', student, details)).status, 403);
  assert.equal((await write('/studio', admin, { ...details, instructorId: 'unknown-instructor' })).status, 400);
  const draft = await write('/studio', admin, details);
  assert.equal(draft.status, 201, JSON.stringify(draft.data));
  const courseId = draft.data._id;
  const management = '/studio/' + courseId;
  assert.equal((await client('/catalog/' + courseId)).status, 404);
  assert.equal((await client(management, { cookie: instructor })).status, 200);
  assert.equal((await client(management, { cookie: student })).status, 403);
  const drafts = await client('/studio?page=1&status=draft', { cookie: admin });
  assert.ok(drafts.data.items.some(course => course._id === courseId && course.instructor === 'EduNex Faculty'));
  const change = (status, cookie = admin) => write(management + '/status', cookie, { status });
  assert.equal((await change('published', student)).status, 403);
  assert.equal((await change('published')).status, 200);
  assert.equal((await client('/catalog/' + courseId)).status, 200);
  const lessonId = draft.data.sections[0].lessons[0]._id;
  const filePath = '/api/courses/' + courseId + '/lessons/' + lessonId + '/file';
  assert.equal((await fetch(base + filePath)).status, 403);
  assert.equal((await write('/courses/' + courseId + '/enroll', student, {})).status, 200);
  const updated = await write(management, admin, { ...details, title: 'QA course updated', sections: [] }, 'PUT');
  assert.equal(updated.status, 200);
  assert.equal(updated.data.sections[0].lessons[0]._id, lessonId);
  assert.equal((await change('unpublished')).status, 200);
  assert.equal((await client('/catalog/' + courseId)).status, 404);
  assert.equal((await write(management, admin, {}, 'DELETE')).status, 409);
  const directory = await client('/videos/course-options', { cookie: student });
  assert.ok(directory.data.some(item => item._id === courseId && item.enrolled));
  assert.ok(directory.data.some(item => item._id === 'node' && !item.enrolled));
  assert.equal((await client('/videos/course-options')).status, 401);
  assert.equal((await client('/videos/course-options', { cookie: instructor })).status, 403);
  assert.equal((await change('archived')).status, 200);
  assert.equal((await change('published')).status, 409);
  assert.equal((await change('unpublished', student)).status, 403);
  const restored = await change('unpublished');
  assert.equal(restored.status, 200);
  assert.equal(restored.data.sections[0].lessons[0]._id, lessonId);
  assert.equal((await client('/catalog/' + courseId)).status, 404);
  assert.equal((await change('published')).status, 200);
  const file = await fetch(base + filePath, { headers: { Cookie: student } });
  assert.equal(file.status, 200);
  assert.equal(await file.text(), 'Course notes');
  assert.ok((await client('/admin/audit', { cookie: admin })).data.some(event => event.action === 'course.published'));
  assert.equal((await client('/admin/overview', { cookie: admin })).status, 200);
  const disposable = await write('/studio', admin, { ...details, title: 'Draft to delete' });
  assert.equal(disposable.status, 201);
  assert.equal((await write('/studio/' + disposable.data._id, admin, {}, 'DELETE')).status, 200);
});
test('lesson videos use course-specific previews and protected uploads', async () => {
  const nodePreview = await client('/courses/node/lessons/node-lesson-0');
  const expressPreview = await client('/courses/express/lessons/express-lesson-0');
  assert.equal(nodePreview.data.youtubeId, 'TlB_eWDSMt4');
  assert.equal(expressPreview.data.youtubeId, '-MTSQjw5DrM');
  assert.ok(!(await client('/catalog/node')).data.sections[0].lessons[0].youtubeId);

  const admin = await login('admin');
  const student = await login('student');
  const edit = (body, cookie = admin) => client('/studio/express/lessons/express-lesson-1/video', { method: 'PUT', body, cookie });
  const link = 'https://youtu.be/-MTSQjw5DrM';
  assert.equal((await edit({ youtubeUrl: link, preview: true }, student)).status, 403);
  assert.equal((await edit({ youtubeUrl: link, preview: false })).status, 400);
  assert.equal((await edit({ youtubeUrl: 'https://youtube.example/watch?v=-MTSQjw5DrM', preview: true })).status, 400);
  const attached = await edit({ youtubeUrl: link, preview: true });
  assert.equal(attached.status, 200);
  assert.equal(attached.data._id, 'express-lesson-1');
  assert.equal((await client('/courses/express/lessons/express-lesson-1')).data.youtubeId, '-MTSQjw5DrM');

  const upload = data => client('/studio/assets', { method: 'POST', cookie: admin, body: { name: 'lesson.mp4', type: 'video/mp4', forCourseId: 'express', data } });
  assert.equal((await upload(Buffer.from('text instead of MP4').toString('base64'))).status, 400);
  const sample = Buffer.from('000000186674797069736F6D0000020069736F6D', 'hex');
  const file = await upload(sample.toString('base64'));
  assert.equal(file.status, 201);
  assert.equal((await edit({ fileId: file.data._id, preview: false })).status, 200);
  const path = '/courses/express/lessons/express-lesson-1';
  assert.equal((await client(path)).status, 403);
  assert.equal((await fetch(base + '/api' + path + '/file')).status, 403);
  assert.equal((await client('/courses/express/enroll', { method: 'POST', cookie: student, body: {} })).status, 200);
  const lesson = await client(path, { cookie: student });
  assert.equal(lesson.data.hasFile, true);
  assert.ok(!Object.hasOwn(lesson.data, 'youtubeId') && !Object.hasOwn(lesson.data, 'fileId'));
  const part = await fetch(base + '/api' + path + '/file', { headers: { Cookie: student, Range: 'bytes=0-7' } });
  assert.equal(part.status, 206);
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), sample.subarray(0, 8));
  const downloads='/courses/express/downloads';
  assert.equal((await client(downloads)).status,401);
  assert.ok(!(await client(downloads,{cookie:student})).data.items.some(item=>item.kind==='videos'));
  assert.equal((await edit({ fileId:file.data._id,preview:false,downloadAllowed:true })).status,200);
  const manifest=(await client(downloads,{cookie:student})).data;
  const video=manifest.items.find(item=>item.kind==='videos');
  assert.equal(video.size,sample.length);
  assert.ok(!manifest.items.some(item=>item.id.startsWith('express-lesson-0:')&&item.kind==='videos'));
  const download=await fetch(base+'/api'+downloads+'/'+encodeURIComponent(video.id),{headers:{Cookie:student}});
  assert.match(download.headers.get('content-disposition'),/attachment/);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()),sample);
  const archive=await fetch(base+'/api/courses/express/download-package',{method:'POST',headers:{Cookie:student,'Content-Type':'application/json'},body:JSON.stringify({kind:'videos'})});
  const zip=Buffer.from(await archive.arrayBuffer());
  assert.equal(archive.status,200);
  assert.equal(zip.readUInt32LE(),0x04034b50);
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
  assert.ok(zip.includes(sample));
  assert.ok((await client('/student/offline-materials',{cookie:student})).data.some(row=>row.resourceIds.includes(video.id)));
});

test('signed webhook checks and verified payment fulfillment are idempotent', async () => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const payload = JSON.stringify({ id: 'evt_ignored', livemode: false, type: 'other', data: { object: {} } });
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
  for (const [signature, status] of [['bad', 400], [header, 200]]) {
    const event = await fetch(base + '/api/webhooks/stripe', { method: 'POST', body: payload, headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signature } });
    assert.equal(event.status, status);
  }
  const user = await db('users').findOne({ role: 'student', email: 'student@edunex.test' });
  const [_theme, _tech, title, _category, amount] = tracks[1];
  const order = { _id: 'order-test', userId: user._id, courseId: 'node', amount, currency: 'usd', title, status: 'pending', stripeSessionId: 'cs_verified' };
  await db('orders').insertOne(order);
  const session = { id: 'cs_verified', amount_total: amount, currency: 'usd', client_reference_id: order._id, mode: 'payment', status: 'complete', livemode: false, payment_intent: 'pi_test' };
  await fulfill(order._id, { ...session, payment_status: 'unpaid' });
  assert.equal(await db('enrollments').countDocuments({ courseId: 'node' }), 0);
  await assert.rejects(() => fulfill(order._id, { ...session, amount_total: amount + 1, payment_status: 'paid' }));
  await assert.rejects(() => fulfill(order._id, { ...session, livemode: true, payment_status: 'paid' }), /environment/);
  await fulfill(order._id, { ...session, status: 'open', payment_status: 'paid' });
  assert.equal(await db('enrollments').countDocuments({ courseId: 'node' }), 0);
  await Promise.all([fulfill(order._id, { ...session, payment_status: 'paid' }), fulfill(order._id, { ...session, payment_status: 'paid' })]);
  assert.equal(await db('enrollments').countDocuments({ courseId: 'node' }), 1);
  assert.equal(await db('orders').countDocuments({ _id: order._id, status: 'paid' }), 1);
  const ownerCookie = await login('student');
  const confirmed = await client('/me/orders/' + order._id + '/confirm', { method: 'POST', body: {}, cookie: ownerCookie });
  assert.deepEqual(confirmed.data, { status: 'paid', courseId: 'node', enrollmentActive: true });
  const other = await client('/auth/login', { method: 'POST', body: { email: 'qa@edunex.test', password: 'A-different-test-password-2' } });
  assert.equal(other.status, 200);
  assert.equal((await client('/me/orders/' + order._id + '/confirm', { method: 'POST', body: {}, cookie: other.cookie })).status, 404);
});

test('catalog metrics, reviews, demo payment isolation, and administrative certificate revocation', async () => {
  const student = await login('student');
  const instructor = await login('instructor');
  const admin = await login('admin');
  const catalog = await client('/catalog?sort=price-desc');
  assert.equal(catalog.data.items[0]._id, 'mongo');
  const before = await client('/catalog-stats');
  assert.equal(before.data.learners, 1);
  assert.equal(before.data.certificates, 1);
  const opinion = { rating: 5, comment: 'Useful examples and a well-organized curriculum.', showcase: true };
  assert.equal((await client('/catalog/mongo/reviews', { method: 'PUT', body: opinion, cookie: student })).status, 403);
  assert.equal((await client('/catalog/react/reviews', { method: 'PUT', body: opinion, cookie: student })).status, 200);
  assert.equal((await client('/catalog?rating=4.5')).data.total, 1);
  const course = (await client('/catalog/react', { cookie: student })).data;
  assert.equal(course.rating, 5);
  assert.equal(course.enrolledCount, 1);
  assert.equal(course.ownReview.rating, 5);
  assert.equal((await client('/catalog/react/reviews',{method:'PUT',body:{rating:4},cookie:student})).status,200);
  const rated=(await client('/catalog/react',{cookie:student})).data;
  assert.deepEqual([rated.rating,rated.reviewCount,rated.ownReview.comment],[4,1,opinion.comment]);
  assert.equal((await client('/catalog/react/reviews',{method:'PUT',body:{rating:5},cookie:student})).status,200);
  assert.equal((await client('/catalog-stats')).data.quotes.length, 1);
  assert.equal((await client('/demo/courses/mongo/enroll', { method: 'POST', body: {}, cookie: instructor })).status, 403);
  assert.equal((await client('/demo/courses/mongo/enroll', { method: 'POST', body: {}, cookie: student })).status, 200);
  assert.equal(await db('orders').countDocuments({ courseId: 'mongo' }), 0);
  const enrolled = (await client('/me/learning', { cookie: student })).data.items;
  assert.equal(enrolled.find(item => item._id === 'mongo').source, 'demo');
  assert.equal(enrolled.find(item => item._id === 'react').completedCount, 14);
  const reviewed=enrolled.find(item=>item._id==='react');
  assert.deepEqual([reviewed.rating,reviewed.reviewCount,reviewed.ownRating,reviewed.canReview],[5,1,5,true]);
  assert.equal((await client('/admin/certificates', { cookie: student })).status, 403);
  const listing = await client('/admin/certificates', { cookie: admin });
  assert.equal(listing.data[0].status, 'valid');
  const code = listing.data[0].code;
  assert.equal((await client('/admin/certificates/' + code + '/revoke', { method: 'POST', body: {}, cookie: admin })).status, 200);
  assert.equal((await client('/certificates/' + code)).status, 404);
  assert.equal((await client('/admin/certificates', { cookie: admin })).data[0].status, 'revoked');
});

test('course details report unavailable checkout without opening paid access', async () => {
  const student = await login('student');
  const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } = process.env;
  try {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const guest = await client('/catalog/node');
    assert.deepEqual(guest.data.checkout, { available: false, demoAvailable: true });
    const demo = await client('/catalog/node', { cookie: student });
    assert.deepEqual(demo.data.checkout, { available: false, demoAvailable: true });
    const free = await client('/catalog/react', { cookie: student });
    assert.deepEqual(free.data.checkout, { available: false, demoAvailable: false });
    const orderCount = await db('orders').countDocuments();
    const blocked = await client('/courses/node/checkout', { method: 'POST', body: {}, cookie: student });
    assert.equal(blocked.status, 503);
    assert.equal(await db('orders').countDocuments(), orderCount);
    process.env.STRIPE_SECRET_KEY = 'sk_test_YOUR_SANDBOX_KEY';
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_FROM_THE_STRIPE_LISTENER';
    assert.equal((await client('/catalog/node')).data.checkout.available, false);
    assert.equal((await client('/courses/node/checkout', { method: 'POST', body: {}, cookie: student })).status, 503);
  } finally {
    process.env.STRIPE_SECRET_KEY = STRIPE_SECRET_KEY;
    process.env.STRIPE_WEBHOOK_SECRET = STRIPE_WEBHOOK_SECRET;
  }
});

test('demo payments unlock immediately, reuse pending requests, and stay out of production', async () => {
  const { cookie: student } = await client('/auth/login', { method: 'POST', body: { email: 'qa@edunex.test', password: 'A-different-test-password-2' } });
  assert.ok(student);
  const anotherStudent = await login('student');
  const admin = await login('admin');
  const courseId = 'mongo';
  const price = (await client('/catalog/' + courseId)).data;
  const details = { courseId, amount: price.price, currency: price.currency };
  const orderCount = await db('orders').countDocuments();
  const enrollmentCount = await db('enrollments').countDocuments();
  const submit = body => client('/demo-payments', { method: 'POST', body, cookie: student });
  assert.equal((await client('/demo-payments', { method: 'POST', body: details })).status, 401);
  assert.equal((await submit({ ...details, amount: details.amount - 1 })).status, 409);
  assert.equal((await submit({ ...details, currency: 'PKR' })).status, 409);
  assert.equal((await submit({ ...details, courseId: 'react', amount: 0 })).status, 400);
  assert.equal((await submit({ ...details, courseId: 'not-a-course' })).status, 404);
  assert.equal((await client('/demo-payments', { method: 'POST', body: details, cookie: admin })).status, 403);
  assert.equal((await client('/courses/mongo/lessons/mongo-lesson-1', { cookie: student })).status, 403);

  const qaStudent = await db('users').findOne({ email: 'qa@edunex.test' });
  const prior = {
    _id: 'earlier-demo-payment', courseId, userId: qaStudent._id, studentName: qaStudent.name,
    studentEmail: qaStudent.email, courseTitle: price.title, amount: price.price, currency: price.currency,
    status: 'pending', createdAt: new Date(),
  };
  await db('demoPayments').insertOne(prior);
  const attempts = await Promise.all([submit(details), submit(details)]);
  assert.deepEqual(attempts.map(a => a.status), [200, 200]);
  assert.ok(attempts.every(a => a.data.enrolled === true));
  assert.equal(await db('demoPayments').countDocuments({ courseId, userId: qaStudent._id }), 1);
  const record = (await client('/demo-payments/course/' + courseId, { cookie: student })).data.payment;
  assert.equal(record._id, prior._id);
  assert.equal(record.status, 'approved');
  assert.equal(record.mode, 'demo');
  assert.equal(record.method, 'demo');
  assert.ok(record.completedAt);
  assert.equal((await client('/demo-payments/course/' + courseId, { cookie: anotherStudent })).data.payment, null);
  assert.equal((await client('/admin/demo-payments', { cookie: student })).status, 403);
  assert.equal((await client('/admin/demo-payments?status=approved', { cookie: admin })).data.items[0].amount, price.price);
  const adminOverview=(await client('/admin/overview',{cookie:admin})).data;
  assert.equal(adminOverview.demoMode,true);
  assert.ok(adminOverview.demoRevenueTrend.some(item=>item._id===record.completedAt.slice(0,7)&&item.amount>=price.price));
  assert.ok(adminOverview.recentDemoPayments.some(item=>item._id===record._id&&item.status==='approved'&&item.amount===price.price));
  assert.ok(adminOverview.demoPaymentSummary.some(item=>item._id.status==='approved'&&item._id.currency===price.currency&&item.count>0&&item.amount>=price.price));
  const adminNotices = (await client('/me/notifications', { cookie: admin })).data;
  assert.equal(adminNotices.filter(n => n.message.startsWith('Demo payment completed for')).length, 1);

  const node = (await client('/catalog/node')).data;
  const rejected = { ...prior, _id: 'earlier-rejected-demo', courseId: 'node', amount: node.price, currency: node.currency, status: 'rejected' };
  await db('demoPayments').insertOne(rejected);
  assert.equal((await submit({ courseId: 'node', amount: node.price, currency: node.currency })).status, 409);
  assert.equal((await client('/admin/demo-payments?status=rejected', { cookie: admin })).data.items[0]._id, rejected._id);
  await db('demoPayments').deleteOne({ _id: rejected._id });

  const studio = await db('courses').findOne({ _id: 'node' });
  await db('courses').insertOne({ ...studio, _id: 'new-demo-payment-course' });
  const newDetails = { courseId: 'new-demo-payment-course', amount: studio.price, currency: studio.currency };
  const fresh = await Promise.all([submit(newDetails), submit(newDetails)]);
  assert.deepEqual(fresh.map(response => response.status).sort(), [200, 201]);
  assert.ok(fresh.every(response => response.data.enrolled === true));
  assert.equal(await db('demoPayments').countDocuments({ courseId: newDetails.courseId, userId: qaStudent._id }), 1);
  assert.equal(await db('orders').countDocuments(), orderCount);
  assert.equal(await db('enrollments').countDocuments(), enrollmentCount + 2);
  const learning = (await client('/me/learning', { cookie: student })).data.items;
  assert.equal(learning.find(course => course._id === courseId).source, 'demo');
  assert.equal((await client('/catalog/mongo', { cookie: student })).data.enrolled, true);
  assert.equal((await client('/courses/mongo/lessons/mongo-lesson-1', { cookie: student })).status, 200);
  process.env.DEMO_MODE = 'false';
  try {
    assert.equal((await submit(details)).status, 403);
    assert.equal((await client('/catalog/mongo', { cookie: student })).data.checkout.demoAvailable, false);
    assert.equal((await client('/catalog/mongo', { cookie: student })).data.enrolled, false);
    assert.equal((await client('/courses/mongo/lessons/mongo-lesson-1', { cookie: student })).status, 403);
    assert.ok(!(await client('/me/learning', { cookie: student })).data.items.some(course => course._id === 'mongo'));
  } finally {
    process.env.DEMO_MODE = 'true';
  }
});


test('live practice payments appear in student and assigned instructor history without granting access', async () => {
  const previousDemo = process.env.DEMO_MODE;
  const { passwordHash } = await import('./auth.js');
  const password = 'PracticeFlowTest2026!';
  const hashed = await passwordHash(password);
  const userIds = ['practice-student-live', 'practice-instructor-live', 'practice-outsider-live'];
  const courseId = 'practice-payment-live-course';
  const course = await db('courses').findOne({ _id: 'node' });
  const privateLesson = course.sections.flatMap(section => section.lessons).find(lesson => !lesson.preview && lesson.type === 'text');
  const account = async id => {
    const result = await client('/auth/login', { method: 'POST', body: { email: id + '@example.com', password } });
    assert.equal(result.status, 200);
    return result.cookie;
  };
  try {
    process.env.DEMO_MODE = 'false';
    await db('users').insertMany(userIds.map((id, i) => ({
      _id: id, email: id + '@example.com', name: id, password: hashed, role: i === 0 ? 'student' : 'instructor',
      verified: true, status: 'active',
    })));
    await db('courses').insertOne({ ...course, _id: courseId, ownerId: userIds[1], instructorId: userIds[1] });
    const [student, teacher, outsider] = await Promise.all(userIds.map(account));
    const path = '/demo-payments/practice';
    const body = { courseId, amount: course.price, currency: course.currency };
    const submit = (cookie, details = body) => client(path, { method: 'POST', body: details, cookie });
    assert.equal((await submit(undefined)).status, 401);
    assert.equal((await submit(teacher)).status, 403);
    assert.equal((await submit(student, { ...body, amount: 0 })).status, 409);
    const [first, again] = await Promise.all([submit(student), submit(student)]);
    assert.deepEqual([first.status, again.status].sort(), [200, 201]);
    assert.equal(first.data.payment._id, again.data.payment._id);
    assert.equal(first.data.payment.practiceOnly, true);
    assert.equal(first.data.payment.status, 'approved');
    assert.ok(first.data.payment.previewLessonId);
    assert.equal((await client('/demo-payments?practice=1', { cookie: student })).data.items.length, 1);
    assert.equal((await client('/studio/demo-payments', { cookie: teacher })).data.items[0].courseId, courseId);
    assert.equal((await client('/studio/demo-payments', { cookie: outsider })).data.items.length, 0);
    assert.equal(await db('enrollments').countDocuments({ courseId }), 0);
    assert.equal(await db('orders').countDocuments({ courseId }), 0);
    assert.equal((await client('/courses/' + courseId + '/lessons/' + privateLesson._id, { cookie: student })).status, 403);
    assert.equal((await client('/catalog/' + courseId, { cookie: student })).data.enrolled, false);
  } finally {
    process.env.DEMO_MODE = previousDemo;
    await db('sessions').deleteMany({ userId: { $in: userIds } });
    await db('demoPayments').deleteMany({ courseId });
    await db('courses').deleteOne({ _id: courseId });
    await db('users').deleteMany({ _id: { $in: userIds } });
  }
});

test('previously approved demo payments are backfilled once without changing rejected payments', async () => {
  const { syncApprovedDemoPayments } = await import('./demo-payments.js');
  const { enrollment } = await import('./learning.js');
  const student = await db('users').findOne({ email: 'qa@edunex.test' });
  const key = { userId: student._id, courseId: 'approved-before-upgrade' };
  const course = await db('courses').findOne({ _id: 'node' });
  await db('courses').insertOne({ ...course, _id: key.courseId });
  await db('demoPayments').insertOne({ ...key, _id: 'previous-approval', status: 'approved', createdAt: new Date() });
  process.env.DEMO_MODE = 'false';
  try {
    await syncApprovedDemoPayments();
    assert.equal(await db('enrollments').countDocuments(key), 0);
  } finally {
    process.env.DEMO_MODE = 'true';
  }
  await syncApprovedDemoPayments();
  await syncApprovedDemoPayments();
  assert.equal(await db('enrollments').countDocuments({ ...key, source: 'demo', status: 'active' }), 1);
  assert.ok((await db('demoPayments').findOne(key)).demoAccessProcessedAt);
  assert.equal(await db('enrollments').countDocuments({ userId: student._id, courseId: 'node' }), 0);
  await db('enrollments').updateOne(key, { $set: { completed: ['sample-demo-lesson'] } });
  const purchased = await enrollment(key.userId, key.courseId, 'payment');
  assert.equal(purchased.source, 'payment');
  assert.deepEqual(purchased.completed, []);
  assert.equal(await db('enrollments').countDocuments(key), 1);
});

test('GPT Tutor chats isolate owners and courses, preserve earlier turns, and support retry and clear', async () => {
  const openAI = (await import('./openai-tutor.cjs')).default;
  const original = { ...openAI };
  const calls = [];
  openAI.isOpenAIConfigured = () => true;
  openAI.generateTutorAnswer = async input => {
    calls.push(input);
    return { answer: '**Answer** ' + calls.length, citations: [], suggestions: ['Can you give me an example?'], provider: 'openai', tokens: 21 };
  };
  try {
    const cookie = await login('student');
    const outsider = (await client('/auth/login', { method: 'POST', body: { email: 'qa@edunex.test', password: 'A-different-test-password-2' } })).cookie;
    assert.ok(outsider);
    await client('/courses/react/enroll', { method: 'POST', body: {}, cookie: outsider });
    const path = '/courses/react/tutor';
    const send = (route, body = {}) => client(route, { method: 'POST', body, cookie });
    const student = await db('users').findOne({ email: 'student@edunex.test' });
    await db('tutor').insertOne({ _id: 'legacy-chat-message', userId: student._id, courseId: 'react', question: 'Legacy question', answer: 'Legacy answer', citations: [], provider: 'course-search', createdAt: new Date() });
    assert.equal((await client(path + '/conversations', { cookie })).data.gptConfigured, true);
    assert.ok((await client(path, { cookie })).data.some(message => message._id === 'legacy-chat-message'));
    const chat = await send(path + '/conversations');
    assert.equal(chat.status, 201);
    const conversationId = chat.data._id;
    const query = '?conversationId=' + conversationId;
    assert.equal((await client(path + query, { cookie: outsider })).status, 404);
    assert.equal((await send('/courses/node/tutor', { conversationId, question: 'Explain npm' })).status, 404);
    assert.equal((await send(path, { conversationId, question: 'Explain npm', lessonId: 'node-lesson-0' })).status, 400);
    assert.equal(calls.length, 0);
    const first = await send(path, { conversationId, question: 'Explain photosynthesis in Urdu' });
    assert.equal(first.status, 201);
    assert.equal(first.data.provider, 'openai');
    assert.deepEqual(calls[0].materials, []);
    assert.deepEqual(calls[0].history, []);
    const next = await send(path, { conversationId, question: 'React hooks ki example dein', mode: 'examples', lessonId: 'react-lesson-5', quickAction: true });
    assert.equal(next.status, 201);
    assert.ok(calls[1].materials.some(item => item.lessonId === 'react-lesson-5'));
    assert.ok(calls[1].materials.every(item => item.lessonId.startsWith('react-')));
    assert.equal(calls[1].history[0].question, first.data.question);
    assert.equal(calls[1].mode, 'examples');
    const refreshed = await login('student');
    const list = await client(path + '/conversations', { cookie: refreshed });
    assert.ok(list.data.conversations.some(item => item._id === conversationId && item.title === first.data.question));
    assert.deepEqual((await client(path + query + '&before=' + next.data._id, { cookie: refreshed })).data.map(item => item._id), [first.data._id]);
    const regenerated = await send(path + '/' + next.data._id + '/regenerate', { conversationId });
    assert.equal(regenerated.status, 200);
    assert.equal(regenerated.data._id, next.data._id);
    assert.equal(regenerated.data.tokens, 42);
    assert.equal(calls[2].history.length, 1);
    const feedback = await client(path + '/' + next.data._id, { method: 'PATCH', body: { conversationId, feedback: 'helpful' }, cookie });
    assert.equal(feedback.status, 200);
    assert.equal((await client(path + query, { cookie: refreshed })).data[0].feedback, 'helpful');
    const clear = path + '/conversations/' + conversationId + '/messages';
    assert.equal((await client(clear, { method: 'DELETE', body: {}, cookie: outsider })).status, 404);
    assert.equal((await client(clear, { method: 'DELETE', body: {}, cookie })).status, 200);
    assert.deepEqual((await client(path + query, { cookie: refreshed })).data, []);
    assert.equal((await client(path + '/conversations', { cookie: refreshed })).data.conversations.find(item => item._id === conversationId).title, 'New chat');
    assert.deepEqual(await db('tutor').findOne({ _id: next.data._id }), { _id: next.data._id, provider: 'openai', tokens: 42 });
    assert.ok((await client(path, { cookie: refreshed })).data.some(message => message._id === 'legacy-chat-message'));
  } finally {
    Object.assign(openAI, original);
  }
});

test('YouTube finder searches public embeddable videos by topic and exact channel', async () => {
  const cookie = await login('student');
  assert.equal((await client('/youtube/status')).data.configured, false);
  const topicChannels = await client('/discovery?q=Node.ja');
  assert.ok(topicChannels.data.channels.includes('Programming with Mosh'));
  assert.ok(topicChannels.data.channels.includes('CodeWithHarry'));
  assert.deepEqual((await client('/discovery?q=apna%20collage')).data.channels, ['Apna College']);
  const localPath = '/youtube/search?' + new URLSearchParams({ q: 'The Node.js runtime', channel: 'Programming with Mosh' });
  for (const session of [undefined, cookie]) {
    const local = await client(localPath, { cookie: session });
    assert.equal(local.data.source, 'catalog');
    assert.equal(local.data.items[0].id, 'TlB_eWDSMt4');
    assert.ok(local.data.items.every(video => video.channel === 'Programming with Mosh'));
  }
  assert.deepEqual((await client('/youtube/search?q=chemistry')).data.items, []);
  const apna = await client('/youtube/search?' + new URLSearchParams({ q: 'The Node.js runtime', channel: 'apna collage' }));
  assert.equal(apna.data.channel, 'Apna College');
  assert.deepEqual(apna.data.items, []);
  assert.ok(apna.data.alternatives.some(video => video.id === 'BLl32FvcdVM' && video.channel === 'CodeWithHarry'));
  assert.ok(apna.data.alternatives.every(video => video.channel !== 'Apna College'));
  const javascript = await client('/youtube/search?' + new URLSearchParams({ q: 'JavaScript', channel: 'apna collage' }));
  assert.equal(javascript.data.items[0].id, 'VlPiVmYuoqw');
  assert.deepEqual(javascript.data.alternatives, []);
  const actualFetch = globalThis.fetch;
  const calls = [];
  const channelId = 'UC' + 'A'.repeat(22);
  process.env.YOUTUBE_DATA_API_KEY = 'test-key-not-for-external-use';
  globalThis.fetch = async (input, options) => {
    const url = new URL(input);
    if (url.hostname !== 'www.googleapis.com') return actualFetch(input, options);
    if (url.searchParams.get('q') === 'How NodeJS Works') return Response.json({ error: { message: 'Quota exhausted' } }, { status: 429 });
    if (url.searchParams.get('part') === 'contentDetails') return Response.json({ items: [] });
    calls.push(url);
    if (url.pathname.endsWith('/channels')) return Response.json({ items: [
      { id: channelId, snippet: { title: 'Course Creator', customUrl: '@course' } },
    ] });
    return Response.json({ items: [
      { id: { videoId: 'TlB_eWDSMt4' }, snippet: { title: 'Node.js &amp; tools', channelTitle: 'Course Creator', description: 'Public lesson notes' } },
      { id: { videoId: 'invalid/path' }, snippet: { title: 'Skip this' } },
    ] });
  };
  try {
    assert.equal((await client('/youtube/status')).data.configured, true);
    const exact = await client('/youtube/channels?q=' + encodeURIComponent('https://www.youtube.com/@course'), { cookie });
    assert.deepEqual(exact.data.items, [{ id: channelId, title: 'Course Creator', handle: '@course' }]);
    assert.equal(calls[0].searchParams.get('forHandle'), '@course');
    assert.equal((await client('/youtube/channels?q=' + encodeURIComponent('https://youtube.com/@bad%zz'), { cookie })).status, 400);
    assert.equal((await client('/youtube/search?q=react&channelId=fake', { cookie })).status, 400);
    const path = '/youtube/search?' + new URLSearchParams({ q: 'Node.js tools', channelId });
    const result = await client(path, { cookie });
    assert.deepEqual(result.data.items, [{ id: 'TlB_eWDSMt4', title: 'Node.js & tools', channel: 'Course Creator', description: 'Public lesson notes' }]);
    assert.equal(calls[1].searchParams.get('q'), 'Node.js tools');
    assert.equal(calls[1].searchParams.get('channelId'), channelId);
    assert.equal(calls[1].searchParams.get('videoEmbeddable'), 'true');
    assert.equal(calls[1].searchParams.get('videoSyndicated'), 'true');
    assert.equal(calls[1].searchParams.get('key'), process.env.YOUTUBE_DATA_API_KEY);
    assert.ok(!JSON.stringify(result.data).includes(process.env.YOUTUBE_DATA_API_KEY));
    assert.equal((await client(path, { cookie })).status, 200);
    assert.equal(calls.length, 2);
    const byName = await client('/youtube/search?' + new URLSearchParams({ q: 'Node.js tools', channel: '@course' }), { cookie });
    assert.deepEqual(byName.data.items, result.data.items);
    assert.equal(calls.length, 2);
    const fallback = await client('/youtube/search?q=How%20NodeJS%20Works', { cookie });
    assert.equal(fallback.data.source, 'catalog');
    assert.equal(fallback.data.items[0].id, 'y0aTs56DJWk');
  } finally {
    globalThis.fetch = actualFetch;
    delete process.env.YOUTUBE_DATA_API_KEY;
  }
});

let workspaceStudent, workspaceAdmin;
test('course publication queues per-lesson discoveries, refreshes edited content, and keeps paid lessons protected', async () => {
  const admin = workspaceAdmin = await login('admin');
  const student = workspaceStudent = await login('student');
  const post = (path, body, cookie = admin) => client(path, { method: 'POST', cookie, body });
  const { runVideoDiscoveryBatch } = await import('./video-recommendations.js');
  const originalFetch = globalThis.fetch;
  const queries = [];
  const seed = {
    title: 'Node.js QA Discovery', subtitle: 'Node.js videos by lesson', description: 'Learn the runtime and streams.',
    category: 'Backend', level: 'Beginner', language: 'English', price: 1500, tags: ['streams'], outcomes: ['Explain Node.js concepts'],
    sections: [{ title: 'Backend basics', lessons: [
      { title: 'The runtime', type: 'text', content: 'Learn event loops and runtime boundaries.', minutes: 6, preview: true },
      { title: 'Working with streams', type: 'text', content: 'Study stream backpressure and backpressure handling.', minutes: 7 },
    ] }],
  };
  const created = await post('/studio', seed);
  assert.equal(created.status, 201);
  const courseId = created.data._id;
  const [intro, streams] = created.data.sections[0].lessons;
  const draftChange = await client('/studio/' + courseId, {
    method: 'PUT', cookie: admin, body: { ...created.data, description: 'Learn streams and asynchronous Node.js.' },
  });
  assert.equal(draftChange.status, 200);
  assert.deepEqual(draftChange.data.sections[0].lessons.map(lesson => lesson._id), [intro._id, streams._id]);
  const recommendation = lesson => '/courses/' + courseId + '/lessons/' + lesson._id + '/recommendations';
  const adminRecommendation = lesson => recommendation(lesson).replace('/courses/', '/studio/');
  const jobs = db('lessonVideoRecommendations');
  assert.equal(await jobs.countDocuments({ courseId }), 2);
  assert.equal((await post('/studio/' + courseId + '/status', { status: 'published' })).status, 200);
  assert.equal((await client(recommendation(streams), { cookie: student })).status, 403);
  assert.equal((await post(adminRecommendation(streams), {}, student)).status, 403);
  await jobs.updateMany({ courseId }, { $set: { nextAttemptAt: new Date(0) } });
  process.env.YOUTUBE_DATA_API_KEY = 'test-discovery-key';
  globalThis.fetch = async (input, options) => {
    const url = new URL(input);
    if (url.hostname !== 'www.googleapis.com') return originalFetch(input, options);
    if (url.pathname.endsWith('/videos')) return Response.json({ items: [
      { id: 'TlB_eWDSMt4', status: { embeddable: true, privacyStatus: 'public' }, snippet: { title: 'Node runtime basics' } },
      { id: 'BLl32FvcdVM', status: { embeddable: true, privacyStatus: 'public' }, snippet: {title:'Working with streams'} },
    ] });
    const topic = url.searchParams.get('q');
    queries.push(topic);
    const stream = topic.includes('Working with streams');
    return Response.json({ nextPageToken: 'PAGE-2', items: [{ id: { videoId: stream ? 'BLl32FvcdVM' : 'TlB_eWDSMt4' },
      snippet: { title: stream ? 'Working with streams' : 'Node runtime basics', channelTitle: 'Test creator', description: 'Video description' } }] });
  };
  try {
    await runVideoDiscoveryBatch(2);
    assert.equal(queries.length, 2);
    assert.ok(queries.every(query => query.includes('Node.js QA Discovery')));
    assert.ok(queries.some(query => query.includes('Working with streams') && query.includes('backpressure')));
    const preview = await client(recommendation(intro));
    assert.equal(preview.data.items[0].id, 'TlB_eWDSMt4');
    assert.equal(preview.data.items[0].description, 'Video description');
    assert.equal((await client(adminRecommendation(streams), { cookie: admin })).data.items[0].id, 'BLl32FvcdVM');
    assert.equal((await client(recommendation(streams), { cookie: student })).status, 403);
    assert.equal((await client('/courses/' + courseId + '/lessons/' + intro._id)).data.youtubeId, undefined);
    const selected = await client('/studio/' + courseId + '/lessons/' + intro._id + '/video', {
      method: 'PUT', cookie: admin, body: { youtubeUrl: 'https://youtu.be/TlB_eWDSMt4', preview: true },
    });
    assert.equal(selected.status, 200);
    assert.equal((await client('/courses/' + courseId + '/lessons/' + intro._id)).data.youtubeId, 'TlB_eWDSMt4');
    assert.ok(!(await client(recommendation(intro))).data.items.some(item => item.id === 'TlB_eWDSMt4'));
    assert.equal((await post(adminRecommendation(intro), {})).status, 200);
    assert.equal((await client('/admin/access', {
      method: 'PATCH', cookie: admin, body: { userId: (await db('users').findOne({ email: 'student@edunex.test' }))._id, courseId, status: 'active' },
    })).status, 200);
    assert.equal((await client(recommendation(streams), { cookie: student })).data.items[0].id, 'BLl32FvcdVM');
    const search = await client('/youtube/search?' + new URLSearchParams({ q: 'asynchronous JavaScript', context: 'Node.js' }), { cookie: student });
    assert.equal(search.data.nextPageToken, 'PAGE-2');
    assert.ok(queries.includes('Node.js asynchronous JavaScript'));
    assert.equal((await client('/youtube/videos/TlB_eWDSMt4', { cookie: student })).data.available, true);
    assert.equal((await client('/youtube/videos/BLl32FvcdVM', { cookie: student })).data.available, true);
    assert.equal((await client('/youtube/videos/abcdefghijk', { cookie: student })).data.available, false);
    const page = await client('/youtube/search?q=asynchronous%20JavaScript&pageToken=PAGE-2', { cookie: student });
    assert.equal(page.status, 200);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.YOUTUBE_DATA_API_KEY;
  }
});

test('channel-only discovery and student video library enforce ownership and preserve resume position', async () => {
  const student = workspaceStudent;
  const admin = workspaceAdmin;
  const { cookie: other } = await client('/auth/login', { method: 'POST', body: { email: 'qa@edunex.test', password: 'A-different-test-password-2' } });
  const channel = await client('/youtube/search?' + new URLSearchParams({ channel: 'Apna College', language: 'hi' }), { cookie: student });
  assert.equal(channel.status, 200);
  assert.equal(channel.data.items.length, 2);
  assert.ok(channel.data.items.every(item => item.channel === 'Apna College'));
  const filtered = await client('/youtube/search?q=Node.js&duration=long', { cookie: student });
  assert.equal(filtered.data.items[0].duration, 4695);
  const path = '/videos/library/TlB_eWDSMt4';
  const patch = (body, cookie = student) => client(path, { method: 'PUT', body, cookie });
  assert.equal((await patch({ saved: true }, admin)).status, 403);
  assert.equal((await patch({ position: -1 })).status, 400);
  assert.equal((await patch({ saved: true })).status, 200);
  assert.equal((await patch({ position: 94 })).data.item.position, 94);
  assert.equal((await client(path, { cookie: other })).data.item, null);
  const library = (await client('/videos/library', { cookie: student })).data;
  assert.equal(library.saved[0].video.id, 'TlB_eWDSMt4');
  assert.equal(library.recent[0].position, 94);
  assert.equal((await patch({ saved: false })).data.item.position, 94);
  assert.deepEqual((await client('/videos/library', { cookie: student })).data.saved, []);
});

test('admin video assignment supports bulk approval, rejection, and replacement without unlocking paid lessons', async () => {
  const admin = workspaceAdmin;
  const student = workspaceStudent;
  const path = '/studio/node/lessons/node-lesson-1/videos';
  const update = (body, cookie = admin) => client(path, { method: 'PUT', body, cookie });
  assert.equal((await update({ videos: ['BLl32FvcdVM'], status: 'official' }, student)).status, 403);
  const assigned = await update({ videos: ['BLl32FvcdVM', 'TlB_eWDSMt4'], status: 'official' });
  assert.equal(assigned.status, 200);
  assert.equal(assigned.data.official.length, 2);
  assert.equal((await client('/courses/node/lessons/node-lesson-1/videos')).status, 403);
  assert.equal((await client('/courses/node/lessons/node-lesson-1/videos', { cookie: student })).data.official.length, 2);
  assert.equal((await update({ videos: ['pKd0Rpw7O48'], status: 'official', replaceId: 'BLl32FvcdVM' })).status, 200);
  assert.equal((await update({ videos: ['pKd0Rpw7O48'], status: 'rejected' })).status, 200);
  const review = await client('/studio/node/video-overview', { cookie: admin });
  const row = review.data.sections.flatMap(item => item.lessons).find(item => item._id === 'node-lesson-1');
  assert.equal(row.rejected, 1);
  assert.equal(row.official, 1);
  assert.equal((await client(path + '/TlB_eWDSMt4', { method: 'DELETE', body: {}, cookie: admin })).data.official.length, 0);
});

test('Tutor can switch between GPT, Claude and GPT-OSS inside the same authorized conversation', async () => {
  const { cookie } = await client('/auth/login', { method: 'POST', body: { email: 'qa@edunex.test', password: 'A-different-test-password-2' } });
  const openAI = (await import('./openai-tutor.cjs')).default;
  const saved = { ...openAI };
  const actualFetch = globalThis.fetch;
  const path = '/courses/mongo/tutor';
  const send = (url, body) => client(url, { method: 'POST', body, cookie });
  openAI.isOpenAIConfigured = () => true;
  openAI.generateTutorAnswer = async () => ({ provider: 'openai', model: 'test-gpt', answer: 'A document holds fields.', suggestions: [], citations: [], tokens: 5 });
  process.env.ANTHROPIC_API_KEY = 'test-claude';
  let captured;
  let groqContext;
  globalThis.fetch = async (input, options) => {
    if (new URL(input).hostname === 'api.groq.com') {
      assert.equal(new Headers(options.headers).get('authorization'), 'Bearer test-groq');
      const body = JSON.parse(options.body);
      assert.equal(body.model, 'openai/gpt-oss-20b');
      assert.equal(body.response_format.json_schema.strict, true);
      groqContext = JSON.parse(body.messages[1].content);
      const content = JSON.stringify({ answer: 'A document can contain a nested object.', sourceLessonIds: ['forbidden'], suggestions: [] });
      return Response.json({ choices: [{ message: { content } }], usage: { total_tokens: 17 } });
    }
    if (new URL(input).hostname !== 'api.anthropic.com') return actualFetch(input, options);
    captured = JSON.parse(options.body);
    if (captured.messages[0].content[0].text.includes('Test backup unavailable')) return Response.json({}, { status: 503 });
    return Response.json({ usage: { input_tokens: 3, output_tokens: 5 }, content: [
      { type: 'tool_use', name: 'tutor_answer', input: { answer: 'Document mein fields hoti hain.', sourceLessonIds: ['forbidden'], suggestions: [] } },
    ] });
  };
  try {
    const providers = (await client(path + '/conversations', { cookie })).data.providers;
    assert.deepEqual(providers.filter(item => item.configured).map(item => item.id), ['openai', 'anthropic']);
    const conversationId = (await send(path + '/conversations', {})).data._id;
    const first = await send(path, { conversationId, question: 'Explain document databases', lessonId: 'mongo-lesson-0', provider: 'openai' });
    assert.equal(first.data.provider, 'openai');
    const followUp = await send(path, { conversationId, question: 'Give another example in Roman Urdu', lessonId: 'mongo-lesson-0', provider: 'anthropic' });
    assert.equal(followUp.data.provider, 'anthropic');
    assert.deepEqual(followUp.data.citations, []);
    assert.match(captured.messages[0].content[0].text, /A document holds fields/);
    const groqRequest = { conversationId, question: 'Give a nested object example', lessonId: 'mongo-lesson-0', provider: 'groq' };
    assert.equal((await send(path, groqRequest)).status, 503);
    process.env.GROQ_API_KEY = 'test-groq';
    const groq = await send(path, groqRequest);
    assert.equal(groq.status, 201);
    assert.equal(groq.data.provider, 'groq');
    assert.equal(groq.data.tokens, 17);
    assert.deepEqual(groq.data.citations, []);
    assert.equal(groqContext.history.at(-1).answer, followUp.data.answer);
    const regenerated = await send(path + '/' + groq.data._id + '/regenerate', { conversationId });
    assert.equal(regenerated.status, 200);
    assert.equal(regenerated.data.provider, 'groq');
    const retry = { ...groqRequest, question: 'Test backup unavailable', provider: 'anthropic' };
    assert.equal((await send(path, retry)).status, 503);
    const backup = await send(path, { ...retry, allowFallback: true });
    assert.equal(backup.status, 201);
    assert.equal(backup.data.provider, 'groq');
    assert.equal(backup.data.fallbackFrom, 'anthropic');
    assert.equal((await client(path + '?conversationId=' + conversationId, { cookie })).data.length, 4);
  } finally {
    Object.assign(openAI, saved);
    globalThis.fetch = actualFetch;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.GROQ_API_KEY;
  }
});

test('AI practice protects answer keys, persists scoring and keeps written feedback advisory', async () => {
  const email = 'practice@edunex.test';
  const password = 'Practice-isolated-password-27';
  const register = await client('/auth/register', { method: 'POST', body: { email, password, name: 'Practice Learner' } });
  assert.equal(register.status, 201);
  const token = new URL(register.data.link).searchParams.get('token');
  assert.equal((await client('/auth/verify', { method: 'POST', body: { token } })).status, 200);
  const { cookie } = await client('/auth/login', { method: 'POST', body: { email, password } });
  const send = (path, body = {}) => client(path, { method: 'POST', body, cookie });
  const otherStudent = workspaceStudent || await login('student');
  const admin = workspaceAdmin || await login('admin');
  const openAI = (await import('./openai-tutor.cjs')).default;
  const original = { ...openAI };
  openAI.isOpenAIConfigured = () => true;
  openAI.generateTutorAnswer = async input => ({
    provider: 'openai', ...(input.mode === 'practiceFeedback'
      ? { answer: 'Check the updater and explain why state persists.' }
      : { data: input.question.includes(' quiz ') ? { title: 'State quiz', prompt: 'Choose the best answers.', questions: Object.fromEntries(['first', 'second', 'third'].map(key => [key, {
        question: 'State question ' + key, choices: { A: 'First', B: 'Second', C: 'Third', D: 'Fourth' }, correct: 'A', explanation: 'Use the updater.',
      }])) } : { title: 'Counter challenge', prompt: 'Build a counter.', rubric: { correctness: 'State updates', reasoning: 'Explains the updater', clarity: 'Clear output' } } }),
  });
  try {
    assert.equal((await client('/me/practice')).status, 401);
    const input = { courseId: 'react', lessonId: 'react-lesson-2', kind: 'quiz', level: 'Intermediate', provider: 'openai' };
    assert.equal((await send('/me/practice', input)).status, 403);
    assert.equal((await send('/courses/react/enroll')).status, 200);
    const created = await send('/me/practice', input);
    assert.equal(created.status, 201);
    assert.ok(created.data.questions.every(question => !Object.hasOwn(question, 'correct') && !Object.hasOwn(question, 'explanation')));
    const attemptPath = '/me/practice/' + created.data._id;
    assert.equal((await client(attemptPath, { cookie })).data._id, created.data._id);
    assert.equal((await client(attemptPath, { cookie: otherStudent })).status, 404);
    const submit = attemptPath + '/submit';
    assert.equal((await client(submit, { method: 'POST', body: { answers: [0, 0, 0] }, cookie: otherStudent })).status, 404);
    assert.equal((await send(submit, { answers: [0] })).status, 400);
    const scored = await send(submit, { answers: [0, 1, 0] });
    assert.equal(scored.data.result.score, 67);
    assert.equal(scored.data.result.review[1].correct, false);
    assert.equal((await send(submit, { answers: [0, 0, 0] })).data.result.score, 67);
    const retry = await send('/me/practice/' + created.data._id + '/retry', {});
    assert.equal(retry.status, 201);
    assert.equal(retry.data.result, undefined);
    const written = await send('/me/practice', { ...input, kind: 'challenge' });
    assert.equal(written.status, 201);
    const result = await send('/me/practice/' + written.data._id + '/submit', { submission: 'const update = value => value + 1;', provider: 'openai' });
    assert.equal(result.data.result.type, 'advisory');
    assert.equal(result.data.result.score, undefined);
    const history = await client('/me/practice', { cookie });
    assert.equal(history.data.items.length, 3);
    const goal = (body, who = cookie) => client('/me/learning-goal', { method: 'PATCH', body, cookie: who });
    assert.equal((await goal({ lessons: 0, practice: 2 })).status, 400);
    assert.equal((await goal({ lessons: 5, practice: 3 })).status, 200);
    const roadmap = await client('/me/insights', { cookie });
    assert.deepEqual(roadmap.data.weekly.goal, { lessons: 5, practice: 3 });
    assert.equal(roadmap.data.weekly.completedPractice, 2);
    assert.deepEqual(roadmap.data.practiceScores.map(row => row.result.score), [67]);
    assert.notDeepEqual((await client('/me/insights', { cookie: otherStudent })).data.weekly.goal, roadmap.data.weekly.goal);
    const reportPath = '/admin/learning-progress?courseId=react';
    assert.equal((await client(reportPath, { cookie })).status, 403);
    assert.deepEqual((await client(reportPath, { cookie: admin })).data, { scored: 1, advisory: 1, average: 67 });
    assert.equal((await client('/admin/settings', { method: 'PATCH', body: { aiLimit: 18, aiProvider: 'openai', aiCostRates: { openai: 1.25 } }, cookie: admin })).status, 200);
    const configuration = await client('/admin/configuration', { cookie: admin });
    assert.equal(configuration.data.aiProvider, 'openai');
    assert.equal((await client('/admin/overview', { cookie: admin })).data.aiCostRates.openai, 1.25);
    assert.equal((await client('/courses/react/tutor/conversations', { cookie })).data.defaultProvider, 'openai');
    const student = await db('users').findOne({ email });
    assert.equal((await client('/admin/access', { method: 'PATCH', body: { userId: student._id, courseId: 'react', status: 'revoked' }, cookie: admin })).status, 200);
    assert.equal((await client('/me/practice', { cookie })).data.items.length, 0);
    assert.equal((await send(submit, { answers: [0, 0, 0] })).status, 403);
  } finally { Object.assign(openAI, original); }
});

test('live video discovery preserves real empty results, uses metadata, and protects admin settings', async () => {
  const student=workspaceStudent || await login('student'), admin=workspaceAdmin || await login('admin');
  const request=(path,cookie=student)=>client(path,{cookie});
  assert.equal((await client('/youtube/search?live=1&q=custom')).status,401);
  assert.equal((await request('/youtube/search?live=1&q=custom')).status,503);
  const catalog=await request('/youtube/search?'+new URLSearchParams({catalog:'1',q:'CRUD operations',channel:'code with harry',context:'MongoDB',duration:'medium'}));
  assert.equal(catalog.data.source,'catalog');
  assert.deepEqual(catalog.data.items,[]);
  assert.equal(catalog.data.relaxedDuration,true);
  assert.ok(catalog.data.alternatives.some(item=>item.id==='M1dKYQ7GsTg'));
  assert.equal((await request('/admin/youtube-api')).status,403);
  const channel='UCABCDEFGHIJKLMNOPQRSTUV', videoId='abcdefghijk';
  const remote=globalThis.fetch, originalKey=process.env.YOUTUBE_DATA_API_KEY;
  const calls=[];
  process.env.YOUTUBE_DATA_API_KEY='isolated-youtube-test-key';
  globalThis.fetch=async(input,opts)=>{
    const url=new URL(input);
    if(url.hostname!=='www.googleapis.com')return remote(input,opts);
    calls.push(url);
    const part=url.searchParams.get('part');
    const kind=url.pathname.split('/').at(-1);
    if(kind==='channels'&&part==='id')return Response.json({items:[{id:'UCBR8-60-B28hp2BmDPdntcQ'}]});
    if(url.searchParams.get('type')==='channel')return Response.json({items:[{id:{channelId:channel},snippet:{title:'QA Curiosity Lab'}}]});
    if(kind==='videos')return Response.json({items:[
      {id:videoId,snippet:{title:'Physics learning'},status:{embeddable:true,privacyStatus:'public'},contentDetails:{duration:'PT7M12S'},statistics:{viewCount:'2051'}},
      {id:'12345678901',status:{embeddable:false,privacyStatus:'public'}},
    ]});
    const q=url.searchParams.get('q');
    if(q==='React qa quota')return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});
    if(q==='React qa no hits')return Response.json({items:[]});
    return Response.json({nextPageToken:'TEST_PAGE',items:[{id:{videoId},snippet:{title:'Magnetic fields physics learning',channelTitle:'QA Curiosity Lab'}},{id:{videoId:'12345678901'},snippet:{title:'Restricted'}}]});
  };
  try {
    const settings=await client('/admin/youtube-api',{method:'PUT',cookie:admin,body:{allowedLanguages:['en','hi'],language:'hi',duration:'medium',order:'date'}});
    assert.equal(settings.status,200);
    assert.equal((await request('/youtube/search?live=1&q=physics&language=ur')).status,400);
    const path='/youtube/search?'+new URLSearchParams({live:'1',q:'Magnetic fields QA',channel:'QA Curiosity Lab',language:'hi',duration:'medium',order:'date'});
    const found=await request(path);
    assert.equal(found.status,200);
    assert.equal(found.data.source,'youtube');
    assert.equal(found.data.nextPageToken,'TEST_PAGE');
    assert.deepEqual(found.data.items.map(item=>[item.id,item.duration,item.views]),[[videoId,432,'2051']]);
    const videoSearch=calls.find(url=>url.searchParams.get('q')==='Magnetic fields QA');
    assert.deepEqual(['channelId','relevanceLanguage','videoDuration','order'].map(key=>videoSearch.searchParams.get(key)),[channel,'hi','medium','date']);
    await request(path);
    assert.equal(calls.filter(url=>url.searchParams.get('q')==='Magnetic fields QA').length,1);
    assert.deepEqual((await request('/youtube/search?live=1&q=React%20qa%20no%20hits')).data.items,[]);
    assert.equal((await request('/youtube/search?live=1&q=React%20qa%20quota')).status,429);
    assert.equal((await client('/admin/youtube-api/test',{method:'POST',body:{},cookie:admin})).data.connected,true);
    const adminStatus=(await request('/admin/youtube-api',admin)).data;
    assert.ok(adminStatus.usage[0].cacheHits>0 && adminStatus.usage[0].quotaErrors>0);
    assert.ok(!JSON.stringify(adminStatus).includes(process.env.YOUTUBE_DATA_API_KEY));
  } finally {
    globalThis.fetch=remote;
    if(originalKey===undefined)delete process.env.YOUTUBE_DATA_API_KEY;
    else process.env.YOUTUBE_DATA_API_KEY=originalKey;
    await db('settings').deleteOne({_id:'youtube'});
  }
});

test('video notes and playlists remain private and support an authorized video Tutor', async () => {
  const owner=workspaceStudent || await login('student'), admin=workspaceAdmin || await login('admin');
  const endpoint='/student/playlists';
  const item='/videos/library/TlB_eWDSMt4';
  const write=(path,body,method='POST',cookie=owner)=>client(path,{method,body,cookie});
  const playlist=await write(endpoint,{name:'Node notes',description:'Backend practice'});
  assert.equal(playlist.status,201);
  const path=endpoint+'/'+playlist.data._id;
  assert.equal((await write(path,{name:'Renamed'},'PUT',admin)).status,403);
  assert.equal((await write(item,{saved:true,note:'My study notes',topic:'Runtime'},'PUT')).status,200);
  assert.equal((await write(path,{operation:'add',videoId:'TlB_eWDSMt4'},'PUT')).status,200);
  assert.equal((await write(path,{name:'Runtime lessons'},'PUT')).status,200);
  const list=await client(endpoint,{cookie:owner});
  const current=list.data.find(row=>row._id===playlist.data._id);
  assert.deepEqual([current.name,current.videos[0].id],['Runtime lessons','TlB_eWDSMt4']);
  assert.equal((await client(item,{cookie:owner})).data.item.note,'My study notes');
  assert.ok((await client('/videos/library?q=Runtime',{cookie:owner})).data.saved.some(row=>row.video.id==='TlB_eWDSMt4'));
  assert.equal((await write(path,{operation:'remove',videoId:'TlB_eWDSMt4'},'PUT')).status,200);
  assert.equal((await write(path,{},'DELETE')).status,200);
  const openAI=(await import('./openai-tutor.cjs')).default;
  const original={...openAI};
  openAI.isOpenAIConfigured=()=>true;
  openAI.generateTutorAnswer=async input=>{
    assert.equal(input.support.requestedLanguage,'ur');
    assert.match(input.support.sourceLimit,/metadata only/);
    assert.equal(input.materials.length,0);
    return {answer:'A study explanation',citations:[],provider:'openai'};
  };
  try {
    const videoTutor='/youtube/videos/TlB_eWDSMt4/tutor';
    const answer=await write(videoTutor,{question:'Explain Node runtime',language:'ur',provider:'openai'});
    assert.equal(answer.status,200,JSON.stringify(answer.data));
    assert.equal(answer.data.source,'Video metadata');
    assert.equal((await write(videoTutor,{question:'Explain the content',provider:'openai',courseId:'course-not-enrolled'})).status,404);
  } finally {Object.assign(openAI,original);}
});


test('independent learning topics are owned, persist custom queries, and leave official progress unchanged',async()=>{
  const admin=workspaceAdmin;
  const template=await db('users').findOne({email:'student@edunex.test'});
  const user={...template,_id:'additional-learner',email:'additional-learner@edunex.test'};
  await db('users').insertOne(user);
  const ownToken=randomBytes(32).toString('base64url');
  const ownHash=(await import('node:crypto')).createHash('sha256').update(ownToken).digest('hex');
  await db('sessions').insertOne({_id:ownHash,userId:user._id,expiresAt:new Date(Date.now()+60000)});
  const student='edunex='+ownToken;
  await (await import('./learning.js')).enrollment(user._id,'react','free');
  const before=await db('courses').findOne({_id:'react'});
  const progress=await db('enrollments').findOne({userId:user._id,courseId:'react'});
  const post=(path,body,cookie=student)=>client(path,{method:'POST',body,cookie});
  const root='/student/additional-learning';
  assert.equal((await client(root,{method:'POST',body:{topicName:'JWT'}})).status,401);
  assert.equal((await post(root,{topicName:'JWT'},admin)).status,403);
  assert.equal((await post(root,{topicName:' '})).status,400);
  const courseTopic=await post(root,{topicName:'Controlled forms',courseId:'react',lessonId:'react-lesson-4'});
  assert.equal(courseTopic.data.searchType,'course_topic');
  const created=await post(root,{topicName:'Redis Caching',courseId:'react',lessonId:'react-lesson-4',channel:'CodeWithHarry',language:'hi',duration:'medium'});
  assert.equal(created.status,201,JSON.stringify(created.data));
  assert.equal(created.data.searchType,'custom_topic');
  assert.equal(created.data.lessonId,'');
  const repeated=await post(root,{topicName:'redis caching',courseId:'react'});
  assert.equal(repeated.data._id,created.data._id);
  assert.equal(repeated.data.searches,2);
  assert.equal((await post(root,{topicName:'Microservices Architecture'})).status,201);
  const detail=root+'/'+created.data._id;
  assert.equal((await client(detail,{cookie:admin})).status,403);
  const other=await db('users').findOne({role:'student',_id:{$ne:user._id},status:'active'});
  const token=randomBytes(32).toString('base64url');
  const hash=(await import('node:crypto')).createHash('sha256').update(token).digest('hex');
  await db('sessions').insertOne({_id:hash,userId:other._id,expiresAt:new Date(Date.now()+60000)});
  const otherCookie='edunex='+token;
  assert.equal((await client(detail,{cookie:otherCookie})).status,404);
  assert.equal((await client(detail,{method:'PATCH',body:{note:'Access denied'},cookie:otherCookie})).status,404);
  assert.equal((await client('/videos/library/TlB_eWDSMt4',{method:'PUT',body:{saved:true,learningId:created.data._id},cookie:otherCookie})).status,404);
  assert.equal((await client(root+'?q=Redis',{cookie:student})).data.total,1);
  assert.equal((await client(detail,{method:'PATCH',body:{note:'Personal cache revision'},cookie:student})).status,200);
  assert.equal((await client(detail,{cookie:student})).data.note,'Personal cache revision');
  assert.equal((await client('/videos/library/TlB_eWDSMt4',{method:'PUT',cookie:student,body:{saved:true,learningId:created.data._id,topic:'redis caching'}})).status,200);
  assert.equal((await client(detail,{cookie:student})).data.videos[0].video.id,'TlB_eWDSMt4');
  const original=(await import('./openai-tutor.cjs')).default;
  const saved={...original};
  original.isOpenAIConfigured=()=>true;
  original.generateTutorAnswer=async input=>{
    assert.match(input.question,/redis caching/);
    assert.match(input.question,/no video/i);
    assert.deepEqual(input.materials,[]);
    return {answer:'Related topics include expiration, cache invalidation and Redis TTL.',provider:'openai'};
  };
  try {
    const suggestions=await post(detail+'/recommendations',{provider:'openai'});
    assert.equal(suggestions.status,200,JSON.stringify(suggestions.data));
    assert.match(suggestions.data.answer,/expiration/);
    assert.equal((await client(detail,{cookie:student})).data.suggestions.provider,'openai');
  }finally{Object.assign(original,saved);}
  assert.deepEqual((await db('courses').findOne({_id:'react'})).sections,before.sections);
  assert.deepEqual(await db('enrollments').findOne({userId:user._id,courseId:'react'}),progress);
});


test('smart playlists enforce privacy, persist order, and retain saved videos during management',async()=>{
  const template=await db('users').findOne({email:'student@edunex.test'});
  async function student(id) {
    await db('users').insertOne({...template,_id:id,email:id+'@edunex.test'});
    const token=randomBytes(32).toString('base64url');
    await db('sessions').insertOne({_id:(await import('node:crypto')).createHash('sha256').update(token).digest('hex'),userId:id,expiresAt:new Date(Date.now()+60000)});
    return 'edunex='+token;
  }
  const owner=await student('playlist-owner'),viewer=await student('playlist-viewer');
  const root='/student/playlists';
  const send=(path,body={},method='POST',cookie=owner)=>client(path,{method,body,cookie});
  const get=(path,cookie=owner)=>client(path,{cookie});
  const coverData='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/S1sAAAAASUVORK5CYII=';
  const created=await send(root,{name:'Backend journey',description:'Personal study',privacy:'private',category:'Custom backend',coverData,coverType:'image/png'});
  assert.equal(created.status,201,JSON.stringify(created.data));
  const path=root+'/'+created.data._id;
  assert.equal((await client(path)).status,401);
  assert.equal((await get(path,viewer)).status,404);
  assert.equal((await get(path+'/share')).status,403);
  assert.equal((await send(path,{name:'Attack'},'PUT',viewer)).status,404);
  assert.equal((await send(path+'/videos',{videoId:'TlB_eWDSMt4'},'POST',viewer)).status,404);
  assert.equal((await send(path+'/reorder',{videoIds:[],revision:0},'PUT',viewer)).status,404);
  assert.equal((await send(path+'/duplicate',{},'POST',viewer)).status,404);
  assert.equal((await send(path,{},'DELETE',viewer)).status,404);
  assert.equal((await fetch(base+'/api'+path+'/cover',{headers:{Cookie:viewer}})).status,404);
  assert.equal((await send('/videos/library/TlB_eWDSMt4',{saved:true},'PUT')).status,200);
  const learning=await send('/student/additional-learning',{topicName:'Backend practice'});
  const added=await Promise.all([send(path+'/videos',{videoId:'TlB_eWDSMt4',learningId:learning.data._id}),send(path+'/videos',{videoId:'TlB_eWDSMt4',learningId:learning.data._id})]);
  assert.ok(added.every(item=>item.status===200));
  const activity=(await get('/student/additional-learning/'+learning.data._id)).data;
  assert.ok(activity.playlists.some(item=>item._id===created.data._id));
  assert.ok(activity.videos.some(item=>item.video.id==='TlB_eWDSMt4'));
  assert.equal((await send(path+'/videos',{videoId:'BLl32FvcdVM'})).status,200);
  let playlist=(await get(path)).data;
  assert.equal(playlist.totalVideos,2);
  assert.ok(!Object.hasOwn(playlist,'coverBytes')&&!Object.hasOwn(playlist,'userId'));
  const reversed=[...playlist.videoIds].reverse();
  assert.equal((await send(path+'/reorder',{videoIds:reversed,revision:playlist.revision},'PUT')).status,200);
  assert.deepEqual((await get(path)).data.videoIds,reversed);
  assert.equal((await send(path+'/reorder',{videoIds:playlist.videoIds,revision:playlist.revision},'PUT')).status,409);
  playlist=(await get(path)).data;
  assert.equal((await send(path+'/reorder',{videoIds:[reversed[0],reversed[0]],revision:playlist.revision},'PUT')).status,400);
  assert.equal((await send(path,{name:'Public backend',privacy:'public'},'PUT')).status,200);
  assert.equal((await get(path,viewer)).status,200);
  assert.equal((await client(path)).status,401);
  assert.equal((await get(path+'/share')).data.path,'/playlists/'+created.data._id);
  const cover=await fetch(base+'/api'+path+'/cover',{headers:{Cookie:viewer}});
  assert.equal(cover.status,200);
  assert.equal(cover.headers.get('content-type'),'image/png');
  assert.deepEqual(Buffer.from(await cover.arrayBuffer()),Buffer.from(coverData,'base64'));
  const copy=await send(path+'/duplicate',{name:'My copy'});
  assert.equal(copy.status,201);
  const copied=(await get(root+'/'+copy.data._id)).data;
  assert.deepEqual(copied.videoIds,reversed);
  assert.equal(copied.privacy,'private');
  assert.equal((await send(path+'/play',{videoId:reversed[0]})).status,200);
  assert.ok((await get(root+'?dashboard=1&sort=played')).data.items.some(item=>item._id===created.data._id));
  assert.equal((await get(root+'?dashboard=1&category=Custom%20backend&q=Public')).data.total,1);
  assert.equal((await send(path+'/videos/'+reversed[0],{},'DELETE')).status,200);
  assert.equal((await get(path)).data.totalVideos,1);
  assert.equal((await get('/videos/library/TlB_eWDSMt4')).data.item.savedAt!==undefined,true);
  assert.equal((await send(path,{},'DELETE')).status,200);
  assert.equal((await get(path,viewer)).status,404);
  assert.ok((await get('/videos/library/TlB_eWDSMt4')).data.item.savedAt);
  assert.deepEqual((await get(root+'/'+copy.data._id)).data.videoIds,reversed);
});

test('foundation courses publish additively, enroll for free and protect non-preview lessons', async () => {
  const {addFoundationCourses}=await import('./add-foundation-courses.js');
  const original=await db('courses').find({_id:{$in:['react','node','express','mongo']}}).sort({_id:1}).toArray();
  try {
    assert.equal((await addFoundationCourses()).filter(row=>row.status==='ready to add').length,3);
    assert.equal(await db('courses').countDocuments({_id:'html'}),0);
    assert.equal((await addFoundationCourses({apply:true})).filter(row=>row.status==='published').length,3);
    assert.equal((await addFoundationCourses({apply:true})).filter(row=>row.status==='already exists').length,3);
    await db('limits').deleteMany({}); // Reset shared test-client quotas after the preceding login scenarios.
    const cookie=await login('student');
    for(const courseId of ['html','css','javascript']) {
      const detail=await client('/catalog/'+courseId);
      assert.equal(detail.status,200);
      assert.equal(detail.data.price,0);
      assert.deepEqual(detail.data.levels,['Beginner','Intermediate','Advanced']);
      assert.equal((await client('/courses/'+courseId+'/lessons/'+courseId+'-lesson-0')).status,200);
      assert.equal((await client('/courses/'+courseId+'/lessons/'+courseId+'-lesson-1')).status,403);
      assert.equal((await client('/courses/'+courseId+'/enroll',{method:'POST',body:{},cookie})).status,200);
      const lesson=await client('/courses/'+courseId+'/lessons/'+courseId+'-lesson-1',{cookie});
      assert.equal(lesson.status,200);
      assert.ok(JSON.stringify(lesson.data).includes('### Practice task'));
      const enrollment=await db('enrollments').findOne({courseId,userId:(await db('users').findOne({email:'student@edunex.test'}))._id});
      assert.equal(enrollment.source,'free');
      assert.deepEqual(enrollment.completed,[]);
      const quiz=await client('/courses/'+courseId+'/lessons/'+courseId+'-quiz',{cookie});
      assert.equal(quiz.status,200);
      assert.ok(!JSON.stringify(quiz.data).includes('"correct"'));
    }
    assert.deepEqual(await db('courses').find({_id:{$in:['react','node','express','mongo']}}).sort({_id:1}).toArray(),original);
  } finally {
    await db('courses').deleteMany({_id:{$in:['html','css','javascript']}});
  }
});

test('universal discovery retains channel IDs, falls back transparently, paginates and handles provider failures',async()=>{
  await db('limits').deleteMany({});
  const cookie=workspaceStudent||await login('student'),admin=workspaceAdmin||await login('admin');
  const remote=globalThis.fetch;
  const oldKey=process.env.YOUTUBE_DATA_API_KEY;
  process.env.YOUTUBE_DATA_API_KEY='isolated-universal-test-key';
  const calls=[];
  const channelA='UC'+'X'.repeat(22),channelB='UC'+'Y'.repeat(22);
  const first='a1b2c3d4e5f',second='b1b2c3d4e5f';
  globalThis.fetch=async(input,opts)=>{
    const url=new URL(input);
    if(url.hostname!=='www.googleapis.com')return remote(input,opts);
    calls.push(url);
    if(url.searchParams.get('type')==='channel')return Response.json({items:[
      {id:{channelId:channelA},snippet:{title:'Learning School'}},
      {id:{channelId:channelA},snippet:{title:'LEARNING SCHOOL'}},
      {id:{channelId:channelB},snippet:{title:'Another Learning School'}}
    ]});
    const q=url.searchParams.get('q')||'';
    if(q.includes('quota reliability'))return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});
    if(q.includes('configuration reliability'))return Response.json({error:{errors:[{reason:'accessNotConfigured'}]}},{status:403});
    if(q.includes('network reliability'))throw new Error('simulated network failure');
    if(url.pathname.endsWith('/videos'))return Response.json({items:url.searchParams.get('id').split(',').map(id=>({
      id,status:{privacyStatus:'public',embeddable:id!=='restricted1'},contentDetails:{duration:'PT9M12S'},statistics:{viewCount:'1234'}
    }))});
    if(url.searchParams.get('channelId')&&q)return Response.json({items:[]});
    if(q.includes('empty exact topic'))return Response.json({items:[]});
    if(q.includes('restricted embedding'))return Response.json({items:[{id:{videoId:'restricted1'},snippet:{title:q,channelTitle:'Public channel',channelId:channelA}}]});
    if(q.includes('concurrency'))await new Promise(resolve=>setTimeout(resolve,25));
    const videoId=url.searchParams.get('pageToken')?second:first;
    return Response.json({nextPageToken:url.searchParams.get('pageToken')?undefined:'UNIVERSAL_PAGE',items:[
      {id:{videoId},snippet:{title:q||'HTML channel lesson',channelTitle:'Public channel',channelId:channelA,description:q,publishedAt:'2026-01-01T00:00:00Z',thumbnails:{medium:{url:'https://i.ytimg.com/vi/'+videoId+'/mqdefault.jpg'}}}}
    ]});
  };
  const search=params=>client('/youtube/search?'+new URLSearchParams({live:'1',...params}),{cookie});
  try{
    const channels=await client('/youtube/channels?q=learning%20school',{cookie});
    assert.equal(channels.data.items.length,2);
    assert.equal(channels.data.items[0].id,channelA);
    const ambiguous=await search({q:'CSS Grid',channel:'Learning School'});
    assert.equal(ambiguous.data.channels.length,2);
    assert.deepEqual(ambiguous.data.items,[]);
    const chosen=await search({q:'Typography, color and focus states',context:'CSS Complete Course',channel:'Learning School',channelId:channelA});
    assert.equal(chosen.status,200,JSON.stringify(chosen.data));
    assert.equal(chosen.data.channelFallback,true);
    assert.ok(chosen.data.message.includes('other relevant videos'));
    assert.equal(chosen.data.channelId,undefined);
    assert.equal(chosen.data.requestedChannelId,channelA);
    const strictBefore=calls.length;
    const restricted=await search({q:'CSS chosen channel only',channelId:channelA,channelOnly:'1'});
    assert.equal(restricted.status,200);
    assert.deepEqual(restricted.data.items,[]);
    assert.equal(restricted.data.channelId,channelA);
    assert.ok(calls.slice(strictBefore).filter(url=>url.searchParams.get('type')==='video').every(url=>url.searchParams.get('channelId')===channelA));
    assert.ok(chosen.data.items[0].title.includes('CSS'));
    assert.equal(chosen.data.items[0].duration,552);
    assert.equal(chosen.data.items[0].views,'1234');
    assert.ok(calls.filter(url=>url.searchParams.get('type')==='video').slice(0,2).every(url=>url.searchParams.get('channelId')===channelA));
    const next=await search({q:'Typography, color and focus states',pageToken:chosen.data.nextPageToken,queryUsed:chosen.data.queryUsed});
    assert.equal(next.data.items[0].id,second);
    const lastSearch=calls.filter(url=>url.searchParams.get('type')==='video').at(-1);
    assert.equal(lastSearch.searchParams.get('channelId'),null);
    assert.equal(lastSearch.searchParams.get('q'),chosen.data.queryUsed);
    assert.equal((await search({channelId:channelA})).data.items.length,1);
    assert.equal((await search({channelId:channelA,context:'CSS Complete Course'})).data.items.length,1);
    for(const [language,duration,order]of[['en','short','relevance'],['hi','medium','date'],['ur','long','viewCount']]){
      const result=await search({q:'JavaScript Functions '+language,language,duration,order});
      assert.equal(result.status,200);
      const request=calls.filter(url=>url.searchParams.get('type')==='video').at(-1);
      assert.equal(request.searchParams.get('relevanceLanguage'),language);
      assert.equal(request.searchParams.get('videoDuration'),duration);
      assert.equal(request.searchParams.get('order'),order);
    }
    const query={q:'HTML semantic elements concurrency'};
    const before=calls.length;
    await Promise.all([search(query),search(query)]);
    assert.equal(calls.slice(before).filter(url=>url.searchParams.get('type')==='video').length,1);
    assert.equal((await search({q:'empty exact topic'})).data.items.length,0);
    assert.equal((await search({q:'restricted embedding'})).data.items.length,0);
    await db('limits').deleteMany({}); // Provider-error cases use a fresh test-client budget.
    assert.equal((await search({q:'Python quota reliability'})).status,429);
    await db('youtubeSearchCache').deleteMany({kind:'quota'}); // Isolate the next simulated provider failure.
    assert.equal((await search({q:'Python configuration reliability'})).status,503);
    assert.equal((await search({q:'Python network reliability'})).status,502);
    assert.equal((await search({q:'HTML',channelId:'Learning School'})).status,400);
    assert.equal((await client('/courses/node/lessons/node-lesson-1')).status,403);
    assert.ok(!JSON.stringify(chosen.data).includes(process.env.YOUTUBE_DATA_API_KEY));
  }finally{globalThis.fetch=remote;process.env.YOUTUBE_DATA_API_KEY=oldKey||'';}
});

test('new course templates are editable drafts and every course supports retryable on-demand discovery',async()=>{
  await db('limits').deleteMany({});
  const admin=workspaceAdmin||await login('admin'),student=workspaceStudent||await login('student');
  const post=(path,body,cookie=admin)=>client(path,{method:'POST',body,cookie});
  const original=await db('courses').findOne({_id:'react'});
  for(const [title,count]of[['HTML Complete Course',24],['CSS Complete Course',28],['JavaScript Complete Course',31]]){
    const response=await post('/studio/curriculum-template',{title});
    assert.equal(response.status,200);
    assert.equal(response.data.sections.flatMap(section=>section.lessons).length,count);
    assert.deepEqual(response.data.sections.map(section=>section.level),['Beginner','Intermediate','Advanced']);
    assert.ok(response.data.sections.flatMap(section=>section.lessons).every(lesson=>lesson.content===''));
  }
  assert.equal((await post('/studio/curriculum-template',{title:'HTML'},student)).status,403);
  assert.deepEqual(await db('courses').findOne({_id:'react'}),original);
  const created=await post('/studio',{title:'Rust Future Course',subtitle:'A future course',description:'Rust dictionaries and data.',category:'Programming',language:'English',level:'Beginner',price:0,tags:['Rust'],outcomes:['Use Rust dictionaries'],sections:[{title:'Data structures',lessons:[{title:'Rust dictionaries',content:'Create and query a Rust dictionary.',type:'text',minutes:10,preview:true}]}]});
  assert.equal(created.status,201);
  const course=created.data,lesson=course.sections[0].lessons[0];
  assert.equal((await post('/studio/'+course._id+'/status',{status:'published'})).status,200);
  const path='/courses/'+course._id+'/lessons/'+lesson._id+'/recommendations';
  const before=await client(path,{cookie:student});
  assert.equal(before.data.status,'configuration_required',JSON.stringify(before.data));
  const remote=globalThis.fetch,oldKey=process.env.YOUTUBE_DATA_API_KEY;
  process.env.YOUTUBE_DATA_API_KEY='isolated-demand-test-key';
  let failed=true,searches=0;
  globalThis.fetch=async(input,opts)=>{
    const url=new URL(input);
    if(url.hostname!=='www.googleapis.com')return remote(input,opts);
    if(failed)return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});
    if(url.pathname.endsWith('/channels'))return Response.json({items:[{id:'UC'+'P'.repeat(22),snippet:{title:'Preferred Classroom'}}]});
    if(url.pathname.endsWith('/videos'))return Response.json({items:[{id:'c1b2c3d4e5f',status:{embeddable:true,privacyStatus:'public'},contentDetails:{duration:'PT5M'}}]});
    searches++;
    return Response.json({items:[{id:{videoId:'c1b2c3d4e5f'},snippet:{title:'Rust dictionaries tutorial',channelTitle:'Future Course Channel',description:'Rust dictionaries and data'}}]});
  };
  try{
    const response=await client(path,{cookie:student});
    assert.equal(response.status,200);
    assert.equal(response.data.status,'search_failed');
    assert.equal(response.data.errorCode,'quota_limited');
    assert.equal(response.data.refreshing,false);
    failed=false;
    await db('youtubeSearchCache').deleteMany({kind:'quota'}); // Simulate the provider reset.
    await db('lessonVideoRecommendations').updateOne({courseId:course._id},{$unset:{lastUserAttemptAt:''}});
    const result=await client(path,{cookie:student});
    assert.equal(result.data.items[0].id,'c1b2c3d4e5f');
    assert.equal(result.data.status,'available');
    assert.equal(result.data.count,1);
    assert.equal(searches,1);
    await client(path,{cookie:student});
    assert.equal(searches,1);
    assert.equal((await db('courses').findOne({_id:course._id})).sections[0].lessons[0].youtubeId,undefined);
    assert.equal(await db('courseVideoAssignments').countDocuments({courseId:course._id}),0);
    const ids=['c1b2c3d4e5f','d1b2c3d4e5f'];
    await db('courseVideoAssignments').insertMany(ids.map((id,position)=>({_id:course._id+':'+lesson._id+':'+id,courseId:course._id,lessonId:lesson._id,video:{id,title:'Rust dictionary lesson '+position,channel:'Test channel'},status:'official',position,createdAt:new Date(),updatedAt:new Date()})));
    const orderPath='/studio/'+course._id+'/lessons/'+lesson._id+'/videos/order';
    assert.equal((await client(orderPath,{method:'PUT',body:{videoIds:[...ids].reverse()},cookie:student})).status,403);
    assert.equal((await client(orderPath,{method:'PUT',body:{videoIds:[ids[0],ids[0]]},cookie:admin})).status,400);
    assert.equal((await client(orderPath,{method:'PUT',body:{videoIds:[...ids].reverse()},cookie:admin})).status,200);
    const ordered=await client('/courses/'+course._id+'/lessons/'+lesson._id+'/videos');
    assert.deepEqual(ordered.data.official.map(video=>video.id),[...ids].reverse());
    const settingsPath='/studio/'+course._id+'/discovery-settings';
    const preference={channelId:'UC'+'P'.repeat(22)};
    assert.equal((await client(settingsPath,{method:'PUT',body:preference,cookie:student})).status,403);
    const preferenceSaved=await client(settingsPath,{method:'PUT',body:preference,cookie:admin});
    assert.equal(preferenceSaved.status,200);
    assert.equal(preferenceSaved.data.preferredChannel.id,preference.channelId);
    assert.deepEqual((await db('courses').findOne({_id:course._id})).sections,course.sections);
    assert.equal((await client(settingsPath,{method:'PUT',body:{channelId:'not-a-channel'},cookie:admin})).status,400);
    assert.equal((await client(settingsPath,{method:'PUT',body:{channelId:''},cookie:admin})).data.preferredChannel,null);
    await db('lessonVideoRecommendations').updateOne({courseId:course._id},{$set:{items:[],fetchedAt:new Date(),nextAttemptAt:new Date(Date.now()+3600000)},$unset:{errorCode:'',refreshRequested:''}});
    const countBefore=searches;
    assert.equal((await client(path,{cookie:student})).data.status,'no_matches');
    assert.equal(searches,countBefore);
  }finally{globalThis.fetch=remote;process.env.YOUTUBE_DATA_API_KEY=oldKey||'';}
});
test('YouTube quota recovery uses only matching cached channel videos and stops provider retries',async()=>{
 await db('limits').deleteMany({});
 const cookie=workspaceStudent||await login('student');
 const remote=globalThis.fetch,oldKey=process.env.YOUTUBE_DATA_API_KEY;
 process.env.YOUTUBE_DATA_API_KEY='quota-recovery-fixture';
 const channelId='UC'+'Q'.repeat(22),other='UC'+'R'.repeat(22);
 let calls=0;
 globalThis.fetch=async(input,opts)=>{
   if(new URL(input).hostname!=='www.googleapis.com')return remote(input,opts);
   calls++;return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});
 };
 try{
   const ids=['QuotaRec001','QuotaRec002'];
   await db('youtubeVideoMetadata').insertMany(ids.map((id,index)=>({_id:id,expiresAt:new Date(Date.now()+3600000),video:{id,title:'Express routing parameters',description:'Routes and request parameters',channel:index?'Other Classroom':'Cached Classroom',channelId:index?other:channelId,duration:480}})));
   const search=params=>client('/youtube/search?'+new URLSearchParams({live:'1',channelId,channelOnly:'1',...params}),{cookie});
   const recovered=await search({q:'Express routing parameters'});
   assert.equal(recovered.status,200);
   assert.equal(recovered.data.source,'youtube-cache');
   assert.deepEqual(recovered.data.items.map(video=>video.id),['QuotaRec001']);
   assert.equal(recovered.data.channelId,channelId);
   assert.ok(Date.parse(recovered.data.retryAt)>Date.now());
   assert.equal(calls,1);
   const cachedChannels=await client('/youtube/channels?q=Cached%20Classroom',{cookie});
   assert.equal(cachedChannels.status,200);
   assert.equal(cachedChannels.data.items[0].id,channelId);
   assert.equal(calls,1);
   const blocked=await search({q:'No matching astronomy'});
   assert.equal(blocked.status,429);
   assert.equal(blocked.data.code,'youtube_quota');
   assert.ok(blocked.data.retryAt);
   assert.equal(calls,1);
   assert.equal((await search({q:'Express routing parameters'})).status,200);
   assert.equal(calls,1);
   const {nextYouTubeQuotaReset}=await import('./youtube.js');
   assert.equal(nextYouTubeQuotaReset(new Date('2026-07-01T12:00:00Z')).toISOString(),'2026-07-02T07:00:00.000Z');
   assert.equal(nextYouTubeQuotaReset(new Date('2026-11-21T12:00:00Z')).toISOString(),'2026-11-22T08:00:00.000Z');
   assert.ok(!JSON.stringify(recovered.data).includes(process.env.YOUTUBE_DATA_API_KEY));
 }finally{globalThis.fetch=remote;process.env.YOUTUBE_DATA_API_KEY=oldKey||'';await db('youtubeSearchCache').deleteMany({kind:'quota'});}
});

test('Groq practice honors explicit selection and keeps its provider for later feedback',async()=>{
 await db('limits').deleteMany({});
 const cookie=workspaceStudent||await login('student');
 const user=await db('users').findOne({email:'student@edunex.test'});
 const {enrollment}=await import('./learning.js');
 await enrollment(user._id,'express','free');
 const openAI=(await import('./openai-tutor.cjs')).default;
 const saved={...openAI},oldKey=process.env.GROQ_API_KEY,remote=globalThis.fetch;
 const settings=await db('settings').findOne({_id:'platform'});
 let gptCalls=0,groqCalls=0;
 openAI.isOpenAIConfigured=()=>true;
 openAI.generateTutorAnswer=async()=>{gptCalls++;throw Object.assign(new Error('GPT is temporarily unavailable.'),{status:503});};
 process.env.GROQ_API_KEY='practice-provider-fixture';
 globalThis.fetch=async(input,options)=>{
  if(new URL(input).hostname!=='api.groq.com')return remote(input,options);
  groqCalls++;
  const body=JSON.parse(options.body);
  const isExercise=body.response_format.json_schema.name==='edunex_practice';
  const content=isExercise?{title:'Groq Express challenge',prompt:'Build a basic Express route.',rubric:{correctness:'Correct route',reasoning:'Explain request and response',clarity:'Readable code'}}:{answer:'Your route returns a response. Add error handling.',sourceLessonIds:[],suggestions:[]};
  return Response.json({choices:[{message:{content:JSON.stringify(content)}}]});
 };
 try{
  await db('settings').updateOne({_id:'platform'},{$set:{aiProvider:'openai',aiLimit:20}},{upsert:true});
  const send=(path,body)=>client(path,{method:'POST',body,cookie});
  const created=await send('/me/practice',{courseId:'express',lessonId:'express-lesson-0',kind:'challenge',level:'Beginner',provider:'groq'});
  assert.equal(created.status,201,JSON.stringify(created.data));
  assert.equal(created.data.provider,'groq');
  assert.equal(gptCalls,0);
  const result=await send('/me/practice/'+created.data._id+'/submit',{submission:'app.get("/", (req,res)=>res.send("Hello"));'});
  assert.equal(result.status,200,JSON.stringify(result.data));
  assert.equal(result.data.result.provider,'groq');
  assert.equal(groqCalls,2);
  assert.equal(gptCalls,0);
  const explicitGPT=await send('/me/practice',{courseId:'express',lessonId:'express-lesson-0',kind:'challenge',level:'Beginner',provider:'openai'});
  assert.equal(explicitGPT.status,503);
  assert.equal(gptCalls,1);
  assert.equal(groqCalls,2);
 }finally{
  Object.assign(openAI,saved);globalThis.fetch=remote;process.env.GROQ_API_KEY=oldKey||'';
  if(settings)await db('settings').replaceOne({_id:'platform'},settings);else await db('settings').deleteOne({_id:'platform'});
 }
});








test('admin dollar-price save reaches catalog immediately and preserves existing learning and orders',async()=>{
 const {usdToCents}=await import('../src/utils/coursePrice.js');
 const admin=await login('admin');
 const template=await client('/studio/react',{cookie:admin});assert.equal(template.status,200);
 const draft=await client('/studio',{cookie:admin,method:'POST',body:{...template.data,title:'Price update verification',price:60}});assert.equal(draft.status,201);
 const courseId=draft.data._id;
 assert.equal((await client('/studio/'+courseId+'/status',{cookie:admin,method:'POST',body:{status:'published'}})).status,200);
 const learner=await login('student');const before=await client('/catalog/'+courseId);assert.equal(before.data.price,60);
 const orders=await db('orders').find({}).sort({_id:1}).toArray();const enrollments=await db('enrollments').find({}).sort({_id:1}).toArray();
 const saved=await client('/studio/'+courseId,{cookie:admin,method:'PUT',body:{...draft.data,price:usdToCents('60')}});assert.equal(saved.status,200);
 const publicCourse=await client('/catalog/'+courseId);assert.equal(publicCourse.data.price,6000);
 const catalog=await client('/catalog?q='+encodeURIComponent('Price update verification'));assert.equal(catalog.data.items.find(c=>c._id===courseId).price,6000);
 assert.deepEqual(await db('orders').find({}).sort({_id:1}).toArray(),orders);assert.deepEqual(await db('enrollments').find({}).sort({_id:1}).toArray(),enrollments);
 assert.deepEqual(saved.data.sections.map(s=>s._id),draft.data.sections.map(s=>s._id));
 assert.equal((await client('/studio/'+courseId,{cookie:learner,method:'PUT',body:{...draft.data,price:1}})).status,403);
});

test('transferred Studio modules reuse courses and expose only the assigned instructor’s records', async()=>{
 const owner=await db('users').findOne({email:'instructor@edunex.test'});
 const student=await db('users').findOne({email:'student@edunex.test'});
 const foreignId='independent-instructor';
 await db('users').insertOne({_id:foreignId,email:'independent@edunex.test',name:'Independent Instructor',role:'instructor',status:'active',verified:true,password:owner.password});
 const teacher=await login('instructor'), foreign=await login('independent'), learner=await login('student');
 const request=(path,cookie=teacher,method='GET',body)=>client(path,{cookie,method,body});
 const input={title:'Independent curriculum',subtitle:'Studio regression',description:'An original curriculum.',category:'Backend',level:'Beginner',language:'English',
  instructorId:foreignId,price:1200,outcomes:['Understand ownership'],sections:[{title:'Foundation',lessons:[{title:'Draft lesson',type:'text',content:'Study independently.',minutes:5,preview:true}]}]};
 const created=await request('/studio',teacher,'POST',input);
 assert.equal(created.status,201,JSON.stringify(created.data));
 assert.equal(created.data.instructorId,owner._id);
 const course=created.data, path='/studio/'+course._id;
 assert.equal((await request(path,foreign,'PUT',course)).status,404);
 assert.equal((await request(path+'/video-overview',foreign)).status,404);
 assert.equal((await request(path+'/video-overview')).status,200);
 assert.equal((await request(path+'/status',teacher,'POST',{status:'published'})).status,200);
 assert.equal((await request('/studio?page=1&status=published')).data.items.some(c=>c._id===course._id),true);
 assert.equal((await request('/studio?page=1&status=published',foreign)).data.items.some(c=>c._id===course._id),false);
 assert.equal((await request('/studio/learning-progress?courseId='+course._id,foreign)).status,404);
 assert.equal((await request('/studio/learning-progress?courseId='+course._id)).status,200);
 await db('orders').insertMany([
  {_id:'scoped-student-order',userId:student._id,courseId:course._id,instructorId:owner._id,title:course.title,amount:1200,currency:'usd',status:'paid',refundStatus:'requested',createdAt:new Date()},
  {_id:'different-instructor-attribution',userId:student._id,courseId:course._id,instructorId:foreignId,title:course.title,amount:1500,currency:'usd',status:'paid',createdAt:new Date()},
 ]);
 const ledger=await request('/studio/orders');
 assert.equal(ledger.status,200);
 assert.equal(ledger.data.items.find(o=>o._id==='scoped-student-order').studentEmail,student.email);
 assert.equal(ledger.data.items.some(o=>o._id==='different-instructor-attribution'),false);
 assert.equal((await request('/studio/orders',learner)).status,403);
 assert.equal((await request('/studio/orders',foreign)).data.items.length,0);
 assert.equal((await request('/studio/orders/scoped-student-order/refund',foreign,'POST',{approve:false})).status,404);
 assert.equal((await request('/studio/orders/scoped-student-order/refund',teacher,'POST',{approve:false})).status,200);
 const purchased=await request('/demo-payments',learner,'POST',{courseId:course._id,amount:1200,currency:'usd'});
 assert.equal(purchased.status,201,JSON.stringify(purchased.data));
 assert.equal((await request('/studio/demo-payments')).data.items.some(row=>row.courseId===course._id),true);
 assert.equal((await request('/studio/demo-payments',foreign)).data.items.length,0);
 assert.equal((await request('/studio/reports')).data.items.find(row=>row._id===course._id).revenue,1200);
 assert.equal((await request('/studio/reports',foreign)).data.items.length,0);
 const certificate={code:'scoped-instructor-cert',holder:student.name,course:course.title,issuedAt:new Date()};
 await db('enrollments').updateOne({courseId:course._id,userId:student._id},{$set:{certificate}});
 assert.equal((await request('/studio/certificates')).data.some(record=>record.code===certificate.code),true);
 assert.equal((await request('/studio/certificates',foreign)).data.length,0);
 const revoke='/studio/certificates/'+certificate.code+'/revoke';
 assert.equal((await request(revoke,foreign,'POST',{})).status,404);
 assert.equal((await request(revoke,teacher,'POST',{})).status,200);
});

test('marketplace lets instructors publish their own profiles and binds courses to their instructor', async () => {
  const owner = await db('users').findOne({ email: 'instructor@edunex.test' });
  const other = await db('users').findOne({ email: 'independent@edunex.test' });
  const teacher = await login('instructor'), independent = await login('independent');
  const admin = await login('admin'), student = await login('student');
  const body = { headline: 'Web development instructor', bio: 'I teach practical software engineering.',
    expertise: 'JavaScript', subjects: 'Web APIs', experience: 'Hands-on teaching', services: [], visible: true,
    photo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aBtwAAAAASUVORK5CYII=' };
  const teacherPath = '/instructors/' + owner._id;
  const independentPath = '/instructors/' + other._id;
  const reviewPath = '/admin/instructor-profiles';
  const save = (cookie, fields) => client('/me/teaching-profile', { method: 'PUT', cookie, body: fields });
  const cardForOwner = async () => (await client('/catalog/instructors?view=cards&name=' + encodeURIComponent(owner.name))).data.items.find(row => row.id === owner._id);

  await db('users').updateOne({ _id: owner._id }, {
    $set: { demoSubscription: true, simulatedSubscription: { months: 1, createdAt: new Date() } },
  });
  assert.equal((await save(student, { ...body, confirmPublish: true })).status, 403);
  assert.equal((await save(admin, { ...body, confirmPublish: true })).status, 403);
  assert.equal((await save(teacher, { ...body, status: 'published' })).status, 400);
  assert.equal((await save(teacher, { ...body, bio: '', confirmPublish: true })).status, 400);
  assert.deepEqual((await save(teacher, { ...body, visible: false, confirmPublish: true })).data, { status: 'draft' });
  assert.equal((await client(teacherPath)).status, 404);
  assert.equal((await fetch(base + '/api' + teacherPath + '/photo')).status, 404);
  assert.equal(Object.hasOwn(await cardForOwner(), 'bio'), false);

  const live = { ...body, confirmPublish: true };
  assert.deepEqual((await save(teacher, live)).data, { status: 'published' });
  assert.equal((await cardForOwner()).bio, live.bio);
  assert.equal((await cardForOwner()).experience, live.experience);
  assert.equal((await cardForOwner()).publicProfile, true);
  assert.equal((await fetch(base + '/api' + teacherPath + '/photo')).status, 200);
  assert.equal((await client(reviewPath, { cookie: admin })).status, 404);
  assert.equal((await client(reviewPath + '/' + owner._id, { cookie: admin, method: 'PATCH', body: { status: 'rejected' } })).status, 404);

  assert.deepEqual((await save(independent, { ...live, instructorId: owner._id, displayName: 'Public Mentor', photo: '' })).data, { status: 'published' });
  assert.equal((await client('/me/teaching-profile', { cookie: independent })).data.displayName, 'Public Mentor');
  assert.equal((await client(independentPath)).data.instructor.name, 'Public Mentor');
  assert.equal((await client(independentPath)).data.courses.length, 0);
  assert.deepEqual((await save(independent, { ...live, displayName: 'Public Mentor', photo: '', services: ['One-to-one mentoring'] })).data, { status: 'published' });
  const serviceCards = await client('/catalog/instructors?view=cards&name=' + encodeURIComponent(other.name));
  assert.deepEqual(serviceCards.data.items.map(card => [card.name, card.courseCount, card.publicProfile]), [['Public Mentor', 0, true]]);
  assert.notEqual((await client(teacherPath)).data.instructor.name, 'Public Mentor');

  assert.deepEqual((await save(teacher, { ...live, bio: 'Updated biography.' })).data, { status: 'published' });
  assert.equal((await cardForOwner()).bio, 'Updated biography.');
  assert.deepEqual((await save(teacher, { ...live, visible: false })).data, { status: 'draft' });
  assert.equal((await client(teacherPath)).status, 404);
  assert.equal(Object.hasOwn(await cardForOwner(), 'bio'), false);
  assert.equal((await save(teacher, live)).status, 200);

  const directory = await client('/instructors?name=' + encodeURIComponent(owner.name) + '&expertise=javascript&subject=web');
  assert.equal(directory.status, 200, JSON.stringify(directory.data));
  assert.deepEqual(directory.data.items.map(row => row.id), [owner._id]);
  assert.equal(Object.hasOwn(directory.data.items[0], 'email'), false);
  assert.equal(Object.hasOwn(directory.data.items[0], 'simulatedSubscription'), false);
  assert.deepEqual((await client('/instructors?name=%2E%2A')).data.items, []);

  const ownerPage = await client(teacherPath);
  assert.equal(ownerPage.status, 200, JSON.stringify(ownerPage.data));
  const published = await db('courses').findOne({ title: 'Independent curriculum', instructorId: owner._id, status: 'published' });
  assert.ok(published);
  assert.ok(ownerPage.data.courses.some(course => course._id === published._id));
  const directorySearch = '/catalog/instructors?name=' + encodeURIComponent(owner.name) + '&subject=independent%20curriculum%20course';
  const catalogAuthors = await client(directorySearch);
  assert.equal(catalogAuthors.status, 200);
  assert.deepEqual(catalogAuthors.data.items, [{ id: owner._id, name: owner.name, courseCount: 1 }]);
  assert.deepEqual((await client(directorySearch.replace(encodeURIComponent(owner.name), encodeURIComponent(other.name)))).data.items, []);
  const scopedSearch = await client('/catalog?instructorId=' + encodeURIComponent(owner._id) + '&q=curriculum');
  assert.ok(scopedSearch.data.items.some(course => course._id === published._id));
  assert.equal(Object.hasOwn(ownerPage.data.courses[0], 'sections'), false);
  assert.equal((await client(teacherPath + '/courses/' + published._id)).status, 200);
  assert.equal((await client(independentPath + '/courses/' + published._id)).status, 404);
  assert.deepEqual((await client(independentPath)).data.instructor.services, ['One-to-one mentoring']);

  const eventPath = '/course-events';
  const month = eventPath + '?from=2028-10-01&to=2028-10-31';
  const event = { courseId: published._id, type: 'live', date: '2028-10-12', time: '11:30', title: 'Course workshop',
    details: 'Bring your course project.', instructorId: other._id };
  const createEvent = cookie => client(eventPath, { method: 'POST', cookie, body: event });
  assert.equal((await createEvent(independent)).status, 404);
  assert.equal((await createEvent(student)).status, 403);
  assert.equal((await createEvent(admin)).status, 403);
  assert.equal((await createEvent(teacher)).status, 201);
  assert.equal((await client(month, { cookie: teacher })).data[0].title, event.title);
  assert.deepEqual((await client(month, { cookie: independent })).data, []);
  assert.equal((await client(month, { cookie: student })).data[0].title, event.title);
  assert.equal((await client(month, { cookie: admin })).status, 403);
  const threadPath = '/course-messages/' + published._id;
  const instructorThread = threadPath + '?studentId=' + (await db('users').findOne({ email: 'student@edunex.test' }))._id;
  const send = (path, cookie, text) => client(path, { method: 'POST', cookie, body: { text, sender: 'ignored' } });
  assert.equal((await send(threadPath, student, 'My course question')).status, 201);
  assert.equal((await client(instructorThread, { cookie: independent })).status, 404);
  assert.equal((await send(instructorThread, independent, 'Foreign reply')).status, 404);
  assert.equal((await client(instructorThread, { cookie: admin })).status, 403);
  assert.equal((await client(threadPath + '?studentId=another-learner', { cookie: student })).status, 403);
  assert.equal((await client('/course-messages', { cookie: teacher })).data[0].courseId, published._id);
  assert.deepEqual((await client('/course-messages', { cookie: independent })).data, []);
  assert.equal((await send(instructorThread, teacher, 'My instructor reply')).status, 201);
  assert.deepEqual((await client(threadPath, { cookie: student })).data.map(item => item.text), ['My course question', 'My instructor reply']);

  const enrollment = await db('enrollments').findOne({ courseId: published._id });
  await db('enrollments').updateOne({ _id: enrollment._id }, { $set: { status: 'revoked' } });
  assert.deepEqual((await client(month, { cookie: student })).data, []);
  assert.equal((await client(threadPath, { cookie: student })).status, 404);
  assert.deepEqual((await client('/course-messages', { cookie: teacher })).data, []);
  await db('enrollments').updateOne({ _id: enrollment._id }, { $set: { status: enrollment.status } });

  const ledger = '/admin/subscription-overview';
  await db('users').updateOne({ _id: owner._id }, { $set: {
    'simulatedSubscription.currency': 'usd', 'simulatedSubscription.amountCents': 1000,
    demoSubscriptionHistory: [{ months: 3, amountCents: 3000, currency: 'usd', createdAt: new Date('2020-02-01') }],
  } });
  assert.equal((await client(ledger, { cookie: teacher })).status, 403);
  const overview = await client(ledger, { cookie: admin });
  assert.equal(overview.status, 200, JSON.stringify(overview.data));
  assert.ok(overview.data.subscriptions.active[0].count >= 1);
  assert.ok(overview.data.subscriptions.payments.some(row => row._id === '2020-02' && row.amount === 3000));
  assert.equal(Object.hasOwn(overview.data, 'recentDemoPayments'), false);

  await db('users').updateOne({ _id: owner._id }, { $set: { 'simulatedSubscription.createdAt': new Date('2020-01-01') } });
  assert.equal((await client(teacherPath)).status, 404);
  assert.equal((await fetch(base + '/api' + teacherPath + '/photo')).status, 404);
  assert.equal((await client('/studio', { cookie: teacher })).status, 401);
  assert.equal((await client('/catalog/' + published._id)).status, 200);
});


test('two new instructors activate independently and checkout retries reuse the existing workspace', async () => {
  const register = async (name, email) => {
    const password = 'DedicatedInstructorTest2026!';
    const created = await client('/auth/register', { method: 'POST', body: { name, email, password } });
    assert.equal(created.status, 201);
    const token = new URL(created.data.link).searchParams.get('token');
    assert.equal((await client('/auth/verify', { method: 'POST', body: { token } })).status, 200);
    const signIn = workspace => client('/auth/login', { method: 'POST', body: { email, password, workspace } });
    const user = await signIn('auto');
    assert.equal(user.data.user.role, 'student');
    return { user, signIn };
  };
  const first = await register('First New Instructor', 'onboarding-a@edunex.test');
  const second = await register('Second New Instructor', 'onboarding-b@edunex.test');
  const parentA = first.user.data.user._id, parentB = second.user.data.user._id;
  const checkout = (user, months, attemptId) => client('/auth/demo-instructor-subscription', {
    method: 'POST', cookie: user.cookie, body: { confirm: true, months, attemptId },
  });
  const attempt = '76035790-c6b2-4070-aefb-daff6c955a60';
  const [a, retryA, b] = await Promise.all([
    checkout(first.user, 3, attempt),
    checkout(first.user, 3, attempt),
    checkout(second.user, 6, 'b40c4fb8-33c7-4918-871b-7734680481a0'),
  ]);
  assert.ok([200, 201].includes(a.status), JSON.stringify(a.data));
  assert.ok([200, 201].includes(retryA.status), JSON.stringify(retryA.data));
  assert.equal(b.status, 201, JSON.stringify(b.data));
  assert.equal(a.data.user.role, 'instructor');
  assert.equal(b.data.user.role, 'instructor');
  assert.equal(a.data.user._id, retryA.data.user._id);
  assert.notEqual(a.data.user._id, b.data.user._id);
  assert.equal(a.data.subscription.months, 3);
  assert.equal(b.data.subscription.months, 6);
  const ids = await db('users').find({ subscriptionLoginId: { $in: [parentA, parentB] } }).toArray();
  assert.equal(ids.length, 2);
  assert.ok(ids.every(user => !user.demoSubscriptionHistory?.length));
  assert.equal((await first.signIn('instructor')).data.user._id, a.data.user._id);
  assert.equal((await second.signIn('instructor')).data.user._id, b.data.user._id);
  assert.equal((await first.signIn('student')).data.user._id, parentA);
  assert.equal((await client('/studio', { cookie: a.cookie })).status, 200);
  assert.equal((await client('/studio', { cookie: b.cookie })).status, 200);
  await db('users').updateOne({ _id: a.data.user._id }, { $set: { status: 'disabled' } });
  const blocked = await checkout(first.user, 3, 'ca042d46-a2a2-4003-8795-35d4422da046');
  assert.equal(blocked.status, 403);
  assert.match(blocked.data.error, /suspended/);
  assert.equal(await db('users').countDocuments({ subscriptionLoginId: parentA }), 1);
});

test('instructor onboarding continues after verification only in the original signup browser', async () => {
  const registerInstructor = async suffix => {
    const created = await client('/auth/register', { method: 'POST',
      body: { name: 'Instructor ' + suffix, email: suffix + '@edunex.test', password: 'InstructorVerification2026!', intent: 'instructor' } });
    assert.equal(created.status, 201);
    assert.match(created.cookie, /^edunex_onboarding=/);
    return { proof: created.cookie, token: new URL(created.data.link).searchParams.get('token') };
  };
  const first = await registerInstructor('verification-browser-a');
  const second = await registerInstructor('verification-browser-b');
  const verify = (token, cookie) => client('/auth/verify', { method: 'POST', body: { token }, cookie });
  const otherBrowser = await verify(second.token, first.proof);
  assert.equal(otherBrowser.status, 200);
  assert.equal(otherBrowser.data.user, undefined);
  assert.equal(otherBrowser.cookie, undefined);
  const verified = await verify(first.token, first.proof);
  assert.equal(verified.status, 200);
  assert.equal(verified.data.user.name, 'Instructor verification-browser-a');
  assert.equal(verified.data.user.role, 'student');
  assert.equal(verified.data.user.verified, true);
  assert.match(verified.cookie, /^edunex=/);
  assert.equal((await client('/auth/me', { cookie: verified.cookie })).data.user._id, verified.data.user._id);
  assert.equal((await verify(first.token, first.proof)).status, 400);
  const activation = await client('/auth/demo-instructor-subscription', { method: 'POST', cookie: verified.cookie,
    body: { months: 3, confirm: true, attemptId: '85746bc4-1b26-49d8-aaa5-30c42b3dcfb0' } });
  assert.equal(activation.status, 201);
  assert.equal(activation.data.user.role, 'instructor');
  assert.equal(activation.data.subscription.months, 3);
});


test('demo students can sign up, sign back in and save practice payments without live access', async () => {
  const previousDemo = process.env.DEMO_MODE;
  const email = 'practice-modes@example.test';
  const liveUserId = 'practice-modes-live-student';
  const password = 'SeparateDemoPassword2026!';
  const demoRequest = (path, options) => client('/demo-student' + path, options);
  process.env.DEMO_MODE = 'false';
  try {
    const { passwordHash } = await import('./auth.js');
    const livePassword = 'SeparateLivePassword2026!';
    await db('users').insertOne({
      _id: liveUserId, email, name: 'Live Student', password: await passwordHash(livePassword),
      role: 'student', verified: true, status: 'active',
    });
    const live = await client('/auth/login', { method: 'POST', body: { email, password: livePassword } });
    assert.equal(live.status, 200);
    const liveCookie = live.cookie;
    const registerDemoStudent = async (details) => {
      const signup = await demoRequest('/register', { method: 'POST', body: details });
      assert.equal(signup.status, 202, JSON.stringify(signup.data));
      return demoRequest('/activate', { method: 'POST', cookie: signup.cookie, body: { password } });
    };
    const registration = await registerDemoStudent({ email, name: 'Practice Student', role: 'admin' });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    assert.deepEqual(registration.data.account, { email, name: 'Practice Student' });
    const cookie = registration.cookie;
    assert.match(cookie, /^edunex_demo_student=/);
    assert.deepEqual((await client('/auth/me', { cookie })).data, { user: null, demo: false });
    assert.equal((await client('/auth/me', { cookie: liveCookie + '; ' + cookie })).data.user.role, 'student');
    assert.equal((await client('/me/learning', { cookie })).status, 401);
    assert.equal((await demoRequest('/receipts', { cookie: liveCookie })).status, 401);
    assert.equal((await demoRequest('/login', { method: 'POST', body: { email, password: 'Incorrect demo password' } })).status, 401);
    assert.equal((await demoRequest('/register', { method: 'POST', body: { email, password, name: 'Duplicate' } })).status, 409);

    const course = await db('courses').findOne({ _id: 'node', status: 'published', price: { $gt: 0 } });
    const body = { courseId: course._id, amount: course.price, currency: course.currency };
    assert.equal((await demoRequest('/receipts', { method: 'POST', cookie, body: { ...body, amount: 1 } })).status, 409);
    const confirm = () => demoRequest('/receipts', { method: 'POST', cookie, body });
    const [first, second] = await Promise.all([confirm(), confirm()]);
    assert.equal(first.status, 200, JSON.stringify(first.data));
    assert.equal(second.status, 200, JSON.stringify(second.data));
    assert.equal(first.data.payment._id, second.data.payment._id);
    assert.equal(first.data.payment.accountId, undefined);
    const demoStudent = await db('demoStudentAccounts').findOne({ email });
    assert.equal(await db('enrollments').countDocuments({ userId: demoStudent._id }), 0);
    assert.equal(await db('orders').countDocuments({ userId: demoStudent._id }), 0);
    assert.equal((await client('/auth/login', { method: 'POST', body: { email, password } })).status, 401);

    const other = await registerDemoStudent({ email: 'other-practice@example.test', name: 'Another student' });
    assert.equal(other.status, 201);
    assert.deepEqual((await demoRequest('/receipts', { cookie: other.cookie })).data.items, []);
    assert.equal((await demoRequest('/receipts/' + course._id, { cookie: other.cookie })).data.payment, null);
    await demoRequest('/logout', { method: 'POST', cookie, body: {} });
    assert.equal((await demoRequest('/receipts', { cookie })).status, 401);
    const signedIn = await demoRequest('/login', { method: 'POST', body: { email, password } });
    assert.equal(signedIn.status, 200);
    assert.deepEqual((await demoRequest('/receipts', { cookie: signedIn.cookie })).data.items.map(item => item._id), [first.data.payment._id]);
    const workspace = (path, options = {}) => demoRequest('/workspace' + path, { cookie: signedIn.cookie, ...options });
    assert.equal((await workspace('/auth/me', { cookie: liveCookie })).data.user, null);
    const identity = await workspace('/auth/me', { cookie: signedIn.cookie + '; ' + liveCookie });
    assert.equal(identity.status, 200, JSON.stringify(identity.data));
    assert.equal(identity.data.demo, true);
    assert.equal(identity.data.user._id, demoStudent._id);
    const catalog = await workspace('/catalog');
    assert.equal(catalog.status, 200, JSON.stringify(catalog.data));
    const sample = catalog.data.items.find(item => item._id === 'javascript');
    assert.equal(sample.price, 6000);
    assert.ok((await workspace('/me/learning')).data.items.some(item => item._id === course._id));
    assert.equal((await workspace('/courses/javascript/player')).status, 403);
    const confirmSample = () => workspace('/demo-payments', {
      method: 'POST', body: { courseId: sample._id, amount: sample.price, currency: sample.currency },
    });
    const payment = await confirmSample();
    assert.equal(payment.status, 201, JSON.stringify(payment.data));
    assert.equal((await confirmSample()).status, 200);
    const player = await workspace('/courses/javascript/player');
    assert.equal(player.status, 200, JSON.stringify(player.data));
    const nonPreview = player.data.sections.flatMap(section => section.lessons).find(item => !item.preview && item.type === 'text');
    assert.ok(nonPreview);
    const tutor = '/courses/javascript/tutor';
    const chats = await workspace(tutor + '/conversations');
    assert.equal(chats.status, 200, JSON.stringify(chats.data));
    assert.deepEqual(chats.data.providers, []);
    assert.equal(chats.data.defaultProvider, 'reference');
    assert.equal(chats.data.gptConfigured, false);
    const answer = await workspace(tutor, { method: 'POST', body: {
      lessonId: nonPreview._id, question: 'Summarize this lesson', mode: 'summary', provider: 'reference', quickAction: true,
    } });
    assert.equal(answer.status, 201, JSON.stringify(answer.data));
    assert.equal(answer.data.provider, 'course-search');
    assert.ok(answer.data.citations.some(citation => citation.lessonId === nonPreview._id));
    const lesson = '/courses/javascript/lessons/' + nonPreview._id;
    assert.equal((await workspace(lesson)).data.enrolled, true);
    assert.equal((await workspace(lesson + '/complete', { method: 'POST', body: {} })).status, 200);
    const saved = (await workspace('/me/learning')).data.items.find(item => item._id === sample._id);
    assert.ok(saved.percent > 0);
    assert.equal(saved.lastLessonId, nonPreview._id);
    assert.equal((await workspace('/demo-payments')).data.items.filter(item => item.courseId === sample._id).length, 1);
    assert.equal((await workspace('/courses/javascript/player', { cookie: other.cookie })).status, 403);
    assert.equal(await db('enrollments').countDocuments({ userId: demoStudent._id }), 0);
    assert.equal(await db('demoPayments').countDocuments({ userId: demoStudent._id }), 0);
    assert.equal((await workspace('/courses/javascript/checkout', { method: 'POST', body: {} })).status, 404);
    assert.equal((await workspace('/auth/register', { method: 'POST', body: { email, password } })).status, 404);
    assert.equal((await workspace('/admin/demo-payments')).status, 404);
  } finally {
    process.env.DEMO_MODE = previousDemo;
    await db('sessions').deleteMany({ userId: liveUserId });
    await db('users').deleteOne({ _id: liveUserId });
  }
});

test('demo instructor signup uses Instructor Studio without granting Live or admin permissions', async () => {
  const email = 'instructor-workspace@example.test';
  const password = 'DemoInstructorFixture2026!';
  const register = (workspace) => client('/demo-student/register', {
    method: 'POST', body: { name: 'Practice Instructor', email, workspace },
  });
  assert.equal((await register('admin')).status, 400);
  const pending = await register('instructor');
  assert.equal(pending.status, 202);
  assert.equal(pending.data.nextPath, '/demo/activate?workspace=instructor');
  const created = await client('/demo-student/activate', { method: 'POST', body: { password }, cookie: pending.cookie });
  const studentPending = await client('/demo-student/register', {
    method: 'POST', body: { email: 'student-workspace@example.test', name: 'Practice Student', workspace: 'student', courseId: 'javascript' },
  });
  assert.equal(studentPending.status, 202);
  assert.equal(studentPending.data.nextPath, '/demo/activate/javascript?workspace=student');
  const student = await client('/demo-student/activate', { method: 'POST', body: { password }, cookie: studentPending.cookie });
  assert.equal(student.status, 201);
  assert.equal((await client('/demo-student/workspace/auth/me', { cookie: student.cookie })).data.user.role, 'student');
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.account.role, 'instructor');
  const cookie = created.cookie;
  const request = (path) => client('/demo-student/workspace' + path, { cookie });
  assert.equal((await request('/auth/me')).data.user.role, 'instructor');
  const studio = await request('/studio');
  assert.equal(studio.status, 200, JSON.stringify(studio.data));
  assert.deepEqual(studio.data.items, []);
  assert.equal((await request('/admin/users')).status, 404);
  assert.equal((await request('/me/learning')).status, 403);
  assert.equal((await client('/studio', { cookie })).status, 401);
  assert.equal((await request('/instructor/ai-course/providers')).status, 403);
  assert.equal((await client('/demo-student/login', {
    method: 'POST', body: { email, password, workspace: 'student' },
  })).status, 403);
  assert.equal((await client('/demo-student/login', {
    method: 'POST', body: { email, password, workspace: 'auto' },
  })).data.account.role, 'instructor');
});

test('imports a verified localhost login into hosted Demo Instructor Studio without changing existing credentials', async () => {
  const { migrateDemoAccount } = await import('../scripts/migrate-local-accounts.mjs');
  const { passwordHash } = await import('./auth.js');
  const source = mongoose.connection.getClient().db(isolatedMongo.name + '_local_demo_import');
  const target = mongoose.connection.db;
  const email = 'migration-instructor@edunex.dev';
  const password = 'LocalDemoMigrationFixture2026!';
  const hash = await passwordHash(password);
  const at = new Date();
  await source.collection('users').insertMany([
    { _id: 'local-login', email, name: 'Local Student', password: hash, role: 'student', status: 'active', verified: true },
    { _id: 'linked-local-instructor', name: 'Local Instructor', role: 'instructor', status: 'active', demoSubscription: true,
      subscriptionLoginId: 'local-login', simulatedSubscription: { months: 1, createdAt: at } },
  ]);
  const studentEmail = 'migration-demo-student@edunex.dev';
  await source.collection('demoStudentAccounts').insertOne({ _id: 'local-demo-student', email: studentEmail, name: 'Local Demo Student', password: hash });
  const studentImport = { email: studentEmail, workspace: 'student', at, apply: true };
  assert.equal((await migrateDemoAccount(source, target, studentImport)).status, 'Imported');
  assert.equal((await migrateDemoAccount(source, target, studentImport)).localPasswordMatchesHosted, true);
  assert.equal((await client('/demo-student/login', { method: 'POST', body: { email: studentEmail, password, workspace: 'student' } })).status, 200);
  const options = { email, workspace: 'instructor', at };
  const dryRun = await migrateDemoAccount(source, target, options);
  assert.equal(dryRun.status, 'Ready to import');
  assert.equal(await target.collection('demoStudentAccounts').countDocuments({ email }), 0);
  assert.equal((await migrateDemoAccount(source, target, { ...options, apply: true })).status, 'Imported');
  await source.collection('users').updateOne({ _id: 'local-login' }, { $set: { password: await passwordHash('DifferentSourcePassword2026!') } });
  assert.equal((await migrateDemoAccount(source, target, { ...options, apply: true })).status, 'Already imported');
  assert.equal((await migrateDemoAccount(source, target, { ...options, workspace: 'student', apply: true })).status,
    'Hosted Demo email already registered; review existing account');
  const loggedIn = await client('/demo-student/login', { method: 'POST', body: { email, password, workspace: 'instructor' } });
  assert.equal(loggedIn.status, 200, JSON.stringify(loggedIn.data));
  assert.equal(loggedIn.data.account.role, 'instructor');
  const workspace = path => client('/demo-student/workspace' + path, { cookie: loggedIn.cookie });
  assert.equal((await workspace('/studio')).status, 200);
  const identity = await workspace('/auth/me');
  assert.equal(identity.data.user.demoCourseCreator, true);
  const providers = await workspace('/instructor/ai-course/providers');
  assert.equal(providers.status, 200);
  assert.ok(providers.data.some(provider => provider.id === 'openai'));
  const isolatedDemo = mongoose.connection.getClient().db(target.databaseName + '_demo');
  const seed = await isolatedDemo.collection('courses').findOne({ _id: 'javascript' });
  const course = { ...seed, _id: 'migrated-roster-check', ownerId: identity.data.user._id, instructorId: identity.data.user._id, demoOnly: true };
  await isolatedDemo.collection('courses').insertOne(course);
  await isolatedDemo.collection('demoRosterHistory').insertMany([
    { _id: 'historical-student', courseId: course._id, instructorId: course.instructorId, name: 'Recorded Student', completed: [], attempts: [] },
    { _id: 'other-student', courseId: course._id, instructorId: 'other-instructor', name: 'Restricted Student', completed: [], attempts: [] },
  ]);
  const roster = await workspace('/studio/' + course._id + '/roster');
  assert.equal(roster.status, 200, JSON.stringify(roster.data));
  assert.deepEqual(roster.data.map(row => [row.name, row.historical]), [['Recorded Student', true]]);
  assert.equal(await isolatedDemo.collection('enrollments').countDocuments({ courseId: course._id }), 0);
  assert.equal((await client('/auth/login', { method: 'POST', body: { email, password } })).status, 401);
});
