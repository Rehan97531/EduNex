import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, mock, test } from 'node:test';
import mongoose from 'mongoose';
import { AccessToken, EgressClient, EgressStatus, RoomServiceClient, TokenVerifier, TrackSource } from 'livekit-server-sdk';
import { createIsolatedMongo } from './test-support/isolated-mongo.js';

const key = 'edu_test_livekit_key';
const secret = 'edu_test_livekit_secret_for_classroom_only';
const room = { sid: 'RM_classroom', name: '' };
const now = Date.now();
let run, server, db, origin;

async function request(path, { method = 'GET', data, cookie } = {}) {
  const response = await fetch(origin + '/api' + path, {
    method, headers: { ...(method !== 'GET' && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }) },
    ...(method !== 'GET' && { body: JSON.stringify(data ?? {}) }),
  });
  return { status: response.status, body: response.status === 204 ? null : await response.json(),
    cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
async function signIn(name) {
  const response = await request('/auth/login', { method: 'POST', data: { email: name + '@edunex.test', password: 'EduNexDemo2026!' } });
  assert.equal(response.status, 200, JSON.stringify(response.body));
  return response.cookie;
}
async function event(data, signed = true) {
  const raw = JSON.stringify({ createdAt: String(Math.floor(Date.now() / 1000)), ...data });
  const token = new AccessToken(key, secret);
  token.sha256 = createHash('sha256').update(raw).digest('base64');
  return fetch(origin + '/api/webhooks/livekit', {
    method: 'POST', headers: { 'Content-Type': 'application/webhook+json', Authorization: signed ? await token.toJwt() : 'invalid' }, body: raw,
  });
}
const data = { courseId: 'react', title: 'Live React lab', description: 'Practice with an instructor.',
  startsAt: new Date(now + 3600000).toISOString(), durationMinutes: 30, participantLimit: 10 };

before(async () => {
  run = await createIsolatedMongo();
  Object.assign(process.env, { NODE_ENV: 'test', DEMO_MODE: 'true', MONGO_URL: run.uri, PORT: '0',
    LIVE_CLASS_EARLY_START_MINUTES: '120', LIVEKIT_URL: 'ws://127.0.0.1:7880', LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret });
  await import('./seed.js');
  const { start } = await import('./app.js');
  server = await start();
  origin = 'http://127.0.0.1:' + server.address().port;
  process.env.APP_URL = origin;
  db = run.connection.db;
  const host = await db.collection('users').findOne({ email: 'instructor@edunex.test' });
  await db.collection('users').updateOne({ _id: host._id }, { $set: { liveClassroomSubscription: {
    status: 'active', verifiedAt: new Date(now - 10000), startsAt: new Date(now - 10000), expiresAt: new Date(now + 86400000),
  } } });
  const { passwordHash } = await import('./auth.js');
  const password = await passwordHash('EduNexDemo2026!');
  await db.collection('users').insertMany([
    { _id: 'other-instructor', role: 'instructor', status: 'active', verified: true, name: 'Other instructor', email: 'other-instructor@edunex.test', password },
    { _id: 'other-student', role: 'student', status: 'active', verified: true, name: 'Other student', email: 'other-student@edunex.test', password },
    { _id: 'second-student', role: 'student', status: 'active', verified: true, name: 'Second student', email: 'second-student@edunex.test', password },
  ]);
  const user = await db.collection('users').findOne({ email: 'student@edunex.test' });
  await db.collection('enrollments').insertMany([
    { _id: 'classroom-enrollment', userId: user._id, courseId: 'react', status: 'active', source: 'free' },
    { _id: 'classroom-second-enrollment', userId: 'second-student', courseId: 'react', status: 'active', source: 'free' },
    { _id: 'classroom-pending-enrollment', userId: 'other-student', courseId: 'react', status: 'pending', source: 'free' },
  ]);
});
after(async () => {
  mock.restoreAll();
  if (server) await new Promise(resolve => server.close(resolve));
  await run?.close();
  await mongoose.disconnect();
});

test('scope, signed attendance, room grants, moderation and completion', async () => {
  mock.method(RoomServiceClient.prototype, 'createRoom', async ({ name, maxParticipants }) => {
    room.name = name;
    assert.equal(maxParticipants, 10);
    return room;
  });
  const listRooms = mock.method(RoomServiceClient.prototype, 'listRooms', async () => [room]);
  const deleteRoom = mock.method(RoomServiceClient.prototype, 'deleteRoom', async name => assert.equal(name, room.name));
  const muteTrack = mock.method(RoomServiceClient.prototype, 'mutePublishedTrack', async () => {});
  const [host, learner, other, otherStudent, admin, secondStudent] = await Promise.all(
    ['instructor', 'student', 'other-instructor', 'other-student', 'admin', 'second-student'].map(signIn));
  const learnerUser = await db.collection('users').findOne({ email: 'student@edunex.test' });
  mock.method(RoomServiceClient.prototype, 'listParticipants', async () => [{ identity: learnerUser._id, tracks: [
    { sid: 'TR_mic', source: TrackSource.MICROPHONE }, { sid: 'TR_cam', source: TrackSource.CAMERA },
  ] }]);
  assert.equal((await request('/live-classes')).status, 401);
  assert.equal((await request('/live-classes', { cookie: admin })).status, 403);
  assert.equal((await request('/live-classes', { method: 'POST', cookie: learner, data })).status, 403);
  assert.equal((await request('/live-classes', { method: 'POST', cookie: other, data })).status, 404);
  assert.equal((await request('/live-classes', { method: 'POST', cookie: host, data: { ...data, participantLimit: 0 } })).status, 400);
  const create = await request('/live-classes', { method: 'POST', cookie: host, data });
  assert.equal(create.status, 201);
  const path = '/live-classes/' + create.body.id;
  assert.equal(create.body.title, data.title);
  assert.equal((await request(path, { method: 'PATCH', cookie: host, data: { ...data, title: 'Updated lab' } })).body.title, 'Updated lab');
  assert.equal((await request('/live-classes', { cookie: learner })).body.classes[0].id, create.body.id);
  assert.equal((await request('/live-classes', { cookie: otherStudent })).body.classes.length, 0);
  assert.equal((await request(path, { cookie: other })).status, 404);
  assert.equal((await request(path + '/token', { method: 'POST', cookie: otherStudent })).status, 404);
  assert.equal((await request(path + '/token', { method: 'POST', cookie: learner })).status, 409);
  const hostUser = await db.collection('users').findOne({ email: 'instructor@edunex.test' });
  await db.collection('users').updateOne({ _id: hostUser._id }, { $set: { 'liveClassroomSubscription.expiresAt': new Date(now - 1) } });
  assert.equal((await request(path + '/start', { method: 'POST', cookie: host })).status, 403);
  await db.collection('users').updateOne({ _id: hostUser._id }, { $set: { 'liveClassroomSubscription.expiresAt': new Date(now + 86400000) } });
  assert.equal((await request(path + '/start', { method: 'POST', cookie: other })).status, 404);
  const start = await request(path + '/start', { method: 'POST', cookie: host });
  assert.equal(start.status, 200);
  assert.equal(start.body.status, 'live');
  assert.equal(Object.hasOwn(start.body, 'roomName'), false);
  const token = await request(path + '/token', { method: 'POST', cookie: learner });
  assert.equal(token.status, 200);
  const verified = await new TokenVerifier(key, secret).verify(token.body.token);
  assert.equal(verified.sub, learnerUser._id);
  assert.equal(verified.video.room, room.name);
  assert.equal(verified.video.roomJoin, true);
  assert.equal(verified.video.roomAdmin, undefined);
  assert.ok(verified.exp - verified.nbf <= 60);
  assert.equal(listRooms.mock.callCount(), 1);
  const payload = { event: 'participant_joined', room,
    participant: { sid: 'PA_classroom', identity: learnerUser._id, joinedAt: String(Math.floor(Date.now() / 1000)) } };
  assert.equal((await event(payload, false)).status, 401);
  assert.equal((await event(payload)).status, 204);
  assert.equal((await event(payload)).status, 204);
  assert.equal((await request(path, { cookie: host })).body.attendance.length, 1);
  assert.equal((await request(path, { cookie: learner })).body.attendance.length, 1);
  assert.equal((await request(path, { cookie: secondStudent })).body.attendance.length, 0);
  assert.equal((await request(path + '/mute', { method: 'POST', cookie: learner, data: { participantId: learnerUser._id } })).status, 403);
  assert.equal((await request(path + '/mute', { method: 'POST', cookie: host, data: { participantId: learnerUser._id } })).status, 204);
  assert.deepEqual(muteTrack.mock.calls[0].arguments, [room.name, learnerUser._id, 'TR_mic', true]);
  assert.equal((await request(path + '/recording', { method: 'POST', cookie: host })).status, 503);
  assert.equal((await request(path + '/end', { method: 'POST', cookie: learner })).status, 403);
  assert.equal((await request(path + '/end', { method: 'POST', cookie: host })).body.status, 'completed');
  assert.equal(deleteRoom.mock.callCount(), 1);
  assert.equal((await request(path + '/token', { method: 'POST', cookie: learner })).status, 409);
  assert.ok((await request(path, { cookie: learner })).body.attendance[0].leftAt);
  const next = await request('/live-classes', { method: 'POST', cookie: host, data });
  assert.equal((await request('/live-classes/' + next.body.id + '/cancel', { method: 'POST', cookie: host })).body.status, 'cancelled');
});

test('notification worker delivers schedule, changes, reminders and cancellation only to active enrollments', async () => {
  const { processClassroomWork } = await import('./live-classroom.js');
  const host = await signIn('instructor');
  const startsAt = new Date(Date.now() + 10 * 60000).toISOString();
  const title = 'Notification test class';
  const created = await request('/live-classes', { method: 'POST', cookie: host, data: { ...data, title, startsAt } });
  assert.equal(created.status, 201);
  const path = '/live-classes/' + created.body.id;
  await processClassroomWork();
  await processClassroomWork();
  const reason = kind => ({ key: new RegExp('^live:' + created.body.id + ':' + kind + ':'), userId: { $ne: 'other-student' } });
  const notifications = db.collection('notifications');
  assert.equal(await notifications.countDocuments(reason('scheduled')), 2);
  assert.equal(await notifications.countDocuments(reason('reminder')), 2);
  assert.equal(await notifications.countDocuments({ key: new RegExp('^live:' + created.body.id), userId: 'other-student' }), 0);
  assert.equal((await request(path, { method: 'PATCH', cookie: host, data: { ...data, title: 'Updated reminder class' } })).status, 200);
  await processClassroomWork();
  assert.equal(await notifications.countDocuments(reason('changed')), 2);
  assert.equal((await request(path + '/cancel', { method: 'POST', cookie: host })).status, 200);
  await processClassroomWork();
  assert.equal(await notifications.countDocuments(reason('cancelled')), 2);
});

test('optional recording sends data to a private bucket and issues playback only to entitled users', async () => {
  const variables = { LIVEKIT_RECORDING_BUCKET: 'edunex-test-recordings', LIVEKIT_RECORDING_REGION: 'us-east-1',
    LIVEKIT_RECORDING_ACCESS_KEY_ID: 'test-recording-access', LIVEKIT_RECORDING_SECRET_ACCESS_KEY: 'test-recording-secret' };
  const previous = Object.fromEntries(Object.keys(variables).map(key => [key, process.env[key]]));
  Object.assign(process.env, variables);
  const [host, learner, outsider] = await Promise.all(['instructor', 'student', 'other-student'].map(signIn));
  const response = await request('/live-classes', { method: 'POST', cookie: host, data: { ...data, title: 'Recording test class' } });
  const path = '/live-classes/' + response.body.id;
  const started = await request(path + '/start', { method: 'POST', cookie: host });
  assert.equal(started.status, 200);
  let filename;
  const mockEgress = mock.method(EgressClient.prototype, 'startRoomCompositeEgress', async (roomName, output) => {
    assert.equal(roomName, room.name);
    assert.equal(output.output.value.bucket, variables.LIVEKIT_RECORDING_BUCKET);
    filename = output.filepath;
    return { egressId: 'EG_edunex_test', roomName, status: EgressStatus.EGRESS_STARTING };
  });
  try {
    assert.equal((await request(path + '/recording', { method: 'POST', cookie: learner })).status, 403);
    assert.equal((await request(path + '/recording', { method: 'POST', cookie: host })).body.state, 'recording');
    assert.equal(mockEgress.mock.callCount(), 1);
    assert.match(filename, /^edunex-live\/[\w-]+\/[\w-]+\.mp4$/);
    assert.equal((await request(path + '/recording', { cookie: learner })).status, 404);
    assert.equal((await event({ event: 'egress_ended', egressInfo: {
      egressId: 'EG_edunex_test', roomName: room.name, status: 'EGRESS_COMPLETE', fileResults: [{ filename }],
    } })).status, 204);
    assert.equal((await request(path + '/end', { method: 'POST', cookie: host })).body.status, 'completed');
    assert.equal((await request(path + '/recording', { cookie: outsider })).status, 404);
    const playback = await request(path + '/recording', { cookie: learner });
    assert.equal(playback.status, 200);
    const signed = new URL(playback.body.url);
    assert.equal(signed.searchParams.get('X-Amz-Expires'), '60');
    assert.match(signed.pathname, new RegExp(filename));
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('server enforces the early-start and late-start boundaries before provisioning a room', async () => {
  const previous = process.env.LIVE_CLASS_EARLY_START_MINUTES;
  process.env.LIVE_CLASS_EARLY_START_MINUTES = '0';
  const host = await signIn('instructor');
  try {
    const scheduled = await request('/live-classes', { method: 'POST', cookie: host, data });
    const path = '/live-classes/' + scheduled.body.id;
    assert.equal(scheduled.body.earliestStartAt, data.startsAt);
    const early = await request(path + '/start', { method: 'POST', cookie: host });
    assert.equal(early.status, 409);
    assert.match(early.body.error, /early-start/);
    const startsAt = new Date(Date.now() - 31 * 60000);
    await db.collection('liveClasses').updateOne({ _id: scheduled.body.id }, { $set: { startsAt } });
    const late = await request(path + '/start', { method: 'POST', cookie: host });
    assert.equal(late.status, 409);
    assert.match(late.body.error, /window has closed/);
    assert.equal((await request(path, { cookie: host })).body.status, 'expired');
  } finally { process.env.LIVE_CLASS_EARLY_START_MINUTES = previous; }
});

test('status stream sends refreshes to eligible learners without disclosing classroom records', async () => {
  const [host, learner, outsider, admin] = await Promise.all(['instructor', 'student', 'other-student', 'admin'].map(signIn));
  const endpoint = origin + '/api/live-classes/events';
  assert.equal((await fetch(endpoint)).status, 401);
  assert.equal((await fetch(endpoint, { headers: { Cookie: admin } })).status, 403);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const decoder = new TextDecoder();
    const open = async cookie => {
      const response = await fetch(endpoint, { headers: { Cookie: cookie }, signal: controller.signal });
      assert.match(response.headers.get('content-type'), /^text\/event-stream/);
      const reader = response.body.getReader();
      assert.match(decoder.decode((await reader.read()).value), /retry:/);
      return reader;
    };
    const [interested, unentitled] = await Promise.all([open(learner), open(outsider)]);
    const scheduled = await request('/live-classes', { method: 'POST', cookie: host, data });
    assert.equal(scheduled.status, 201);
    const update = decoder.decode((await interested.read()).value);
    assert.match(update, /event: classroom-change\ndata: refresh/);
    assert.ok(!update.includes(scheduled.body.id));
    const outside = await Promise.race([unentitled.read().then(() => 'message'), new Promise(resolve => setTimeout(() => resolve('none'), 250))]);
    assert.equal(outside, 'none');
  } finally { clearTimeout(timeout); controller.abort(); }
});

test('live start emails eligible students once and links to the authenticated mobile classroom', async () => {
  const { default: nodemailer } = await import('nodemailer');
  const { liveClassEmailOrigin, processLiveClassEmails } = await import('./live-class-email.js');
  const keys = ['APP_URL', 'LIVEKIT_URL', 'SMTP_URL', 'MAIL_FROM', 'LIVE_CLASS_EMAIL_NOTIFICATIONS'];
  const initial = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const students = db.collection('users');
  const enrolled = await students.findOne({ email: 'student@edunex.test' }, { projection: { _id: 1 } });
  const deliveries = [];
  let calls = 0;
  const transport = mock.method(nodemailer, 'createTransport', () => ({ sendMail: async message => {
    calls++;
    if (calls === 1) throw new Error('Temporary SMTP failure');
    deliveries.push(message);
    return { accepted: [message.to.address] };
  } }));
  try {
    Object.assign(process.env, { SMTP_URL: 'smtp://127.0.0.1:2525', MAIL_FROM: 'EduNex <sender@example.com>',
      LIVE_CLASS_EMAIL_NOTIFICATIONS: 'true' });
    assert.equal(liveClassEmailOrigin(), null, 'Do not email loopback classroom links');
    Object.assign(process.env, { APP_URL: 'https://edunex.example.com', LIVEKIT_URL: 'wss://video.example.com' });
    await students.updateOne({ _id: enrolled._id }, { $set: { email: 'enrolled@example.com' } });
    await students.updateOne({ _id: 'other-student' }, { $set: { email: 'pending@example.com' } });
    const host = await signIn('instructor');
    const created = await request('/live-classes', { method: 'POST', cookie: host, data: { ...data, title: 'Mobile React classroom' } });
    assert.equal(created.status, 201);
    const path = '/live-classes/' + created.body.id;
    const start = await request(path + '/start', { method: 'POST', cookie: host });
    assert.equal(start.status, 200);
    const jobs = db.collection('liveClassEmailJobs');
    const id = created.body.id + ':' + enrolled._id;
    let job;
    for (let attempt = 0; attempt < 50; attempt++) {
      job = await jobs.findOne({ _id: id });
      if (job?.attempts === 1 && +job.nextAttemptAt - Date.now() <= 60000) break;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.equal(job?.attempts, 1);
    assert.equal(deliveries.length, 0);
    assert.equal(await jobs.countDocuments({ classId: created.body.id, userId: 'other-student' }), 0);
    await jobs.updateOne({ _id: id }, { $set: { nextAttemptAt: new Date(0) } });
    await Promise.all([processLiveClassEmails(), processLiveClassEmails()]);
    assert.equal(deliveries.length, 1);
    assert.equal(deliveries[0].to.address, 'enrolled@example.com');
    assert.match(deliveries[0].text, new RegExp('https://edunex\\.example\\.com/live-classes/' + created.body.id));
    assert.equal((await jobs.findOne({ _id: id })).result, 'accepted');
    assert.equal((await request(path + '/start', { method: 'POST', cookie: host })).status, 200);
    await processLiveClassEmails();
    assert.equal(deliveries.length, 1);
    assert.equal((await request(path + '/end', { method: 'POST', cookie: host })).status, 200);
  } finally {
    transport.mock.restore();
    await students.updateOne({ _id: enrolled._id }, { $set: { email: 'student@edunex.test' } });
    await students.updateOne({ _id: 'other-student' }, { $set: { email: 'other-student@edunex.test' } });
    for (const [key, value] of Object.entries(initial)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('Jitsi schedules private dashboard links and sends a mobile-ready invitation over SMTP', async () => {
  const { createServer } = await import('node:net');
  const { once } = await import('node:events');
  const { processLiveClassEmails } = await import('./live-class-email.js');
  const received = [];
  const smtp = createServer(socket => {
    socket.setEncoding('utf8');
    socket.write('220 local test inbox\r\n');
    let input = '', body = null, recipient;
    socket.on('data', data => {
      input += data;
      let end;
      while ((end = input.indexOf('\r\n')) !== -1) {
        const line = input.slice(0, end);
        input = input.slice(end + 2);
        if (body) {
          if (line !== '.') { body.push(line); continue; }
          received.push({ recipient, text: body.join('\r\n').replace(/=\r\n/g, '').replaceAll('=3D', '=') });
          body = null;
          socket.write('250 accepted\r\n');
        } else if (/^RCPT TO:/i.test(line)) { recipient = line; socket.write('250 accepted\r\n'); }
        else if (line === 'DATA') { body = []; socket.write('354 continue\r\n'); }
        else if (line === 'QUIT') socket.end('221 goodbye\r\n');
        else socket.write('250 localhost\r\n');
      }
    });
  }).listen(0, '127.0.0.1');
  await once(smtp, 'listening');
  const settings = { LIVE_CLASS_PROVIDER: 'jitsi', SMTP_URL: 'smtp://127.0.0.1:' + smtp.address().port,
    MAIL_FROM: 'EduNex <instructor@example.com>', LIVE_CLASS_EMAIL_NOTIFICATIONS: 'true' };
  const previous = Object.fromEntries(Object.keys(settings).map(key => [key, process.env[key]]));
  Object.assign(process.env, settings);
  const [teacher, learner, outsider] = await Promise.all(['instructor', 'student', 'other-student'].map(signIn));
  const user = await db.collection('users').findOne({ email: 'student@edunex.test' });
  await db.collection('users').updateOne({ _id: user._id }, { $set: { email: 'jitsi-inbox@example.com' } });
  try {
    const created = await request('/live-classes', { method: 'POST', cookie: teacher, data: { ...data, title: 'Public Jitsi class' } });
    assert.equal(created.status, 201);
    assert.equal(created.body.status, 'scheduled');
    assert.equal(created.body.provider, 'jitsi');
    assert.match(created.body.meetingUrl, /^https:\/\/meet\.jit\.si\/EduNex-[a-f0-9-]{36}$/);
    const path = '/live-classes/' + created.body.id;
    const saved = await db.collection('liveClasses').findOne({ _id: created.body.id });
    assert.equal(saved.provider, 'jitsi');
    assert.equal(created.body.meetingUrl.endsWith(saved.jitsiRoom), true);
    const second = await request('/live-classes', { method: 'POST', cookie: teacher, data });
    assert.equal(second.status, 201);
    assert.notEqual(second.body.meetingUrl, created.body.meetingUrl);
    assert.equal((await request(path, { cookie: learner })).body.meetingUrl, created.body.meetingUrl);
    assert.equal((await request(path, { cookie: outsider })).status, 404);
    assert.equal((await request('/live-classes', { cookie: outsider })).body.classes.some(c => c.id === created.body.id), false);
    for (let i = 0; i < 70 && !received.some(mail => mail.text.includes(created.body.meetingUrl)); i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    await processLiveClassEmails();
    const emails = received.filter(mail => mail.text.includes(created.body.meetingUrl));
    assert.equal(emails.length, 1);
    assert.match(emails[0].recipient, /<jitsi-inbox@example\.com>/);
    assert.match(emails[0].text, /Live class scheduled: Public Jitsi class/);
    assert.match(emails[0].text, /Course: .+\r?\nInstructor: .+\r?\nDate and time: .+ UTC/);
    assert.doesNotMatch(emails[0].text, /has started|127\.0\.0\.1/);
    assert.equal((await request(path + '/start', { method: 'POST', cookie: teacher })).status, 400);
    assert.equal((await request(path, { cookie: learner })).body.status, 'scheduled');
    const live = await request(path + '/start', { method: 'POST', cookie: teacher, data: { meetingStarted: true } });
    assert.equal(live.body.status, 'live');
    assert.equal(live.body.liveConfirmedByInstructor, true);
    assert.equal((await request(path + '/token', { method: 'POST', cookie: learner })).status, 409);
    assert.equal((await request(path + '/end', { method: 'POST', cookie: teacher })).body.status, 'completed');
    assert.equal((await request(path, { cookie: learner })).body.meetingUrl, null);
    const cancelled = await request('/live-classes/' + second.body.id + '/cancel', { method: 'POST', cookie: teacher });
    assert.equal(cancelled.body.status, 'cancelled');
    assert.equal(cancelled.body.meetingUrl, null);
  } finally {
    await db.collection('users').updateOne({ _id: user._id }, { $set: { email: 'student@edunex.test' } });
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await new Promise(resolve => smtp.close(resolve));
  }
});


test('elapsed Jitsi classes move to history and hide join links for the instructor and enrolled students', async () => {
  const previous = process.env.LIVE_CLASS_PROVIDER;
  process.env.LIVE_CLASS_PROVIDER = 'jitsi';
  const records = db.collection('liveClasses');
  try {
    const [host, learner, outsider] = await Promise.all(['instructor', 'student', 'other-student'].map(signIn));
    const create = title => request('/live-classes', { method: 'POST', cookie: host, data: { ...data, title } });
    const missed = await create('Missed classroom');
    const held = await create('Held classroom');
    const future = await create('Upcoming classroom');
    for (const response of [missed, held, future]) assert.equal(response.status, 201);
    const startsAt = new Date(Date.now() - 31 * 60000);
    const endsAt = new Date(+startsAt + data.durationMinutes * 60000);
    await records.updateOne({ _id: missed.body.id }, { $set: { startsAt } });
    await records.updateOne({ _id: held.body.id }, { $set: {
      status: 'live', startedAt: startsAt, endsBy: endsAt, liveConfirmedByInstructor: true,
    } });

    const missedPath = '/live-classes/' + missed.body.id;
    assert.equal((await request(missedPath, { cookie: outsider })).status, 404);
    const expired = await request(missedPath, { cookie: learner });
    assert.equal(expired.body.status, 'expired');
    assert.equal(expired.body.meetingUrl, null);
    assert.equal(expired.body.endedAt, endsAt.toISOString());
    assert.equal((await request(missedPath + '/start', { method: 'POST', cookie: host, data: { meetingStarted: true } })).status, 409);
    assert.equal((await request(missedPath, { method: 'PATCH', cookie: host, data })).status, 409);

    for (const cookie of [host, learner]) {
      const list = await request('/live-classes', { cookie });
      const found = id => list.body.classes.find(record => record.id === id);
      assert.equal(found(missed.body.id).status, 'expired');
      assert.equal(found(missed.body.id).meetingUrl, null);
      assert.equal(found(held.body.id).status, 'completed');
      assert.equal(found(held.body.id).meetingUrl, null);
      assert.equal(found(held.body.id).endedAt, endsAt.toISOString());
      assert.equal(found(future.body.id).status, 'scheduled');
      assert.ok(found(future.body.id).meetingUrl);
    }
    assert.equal((await records.findOne({ _id: missed.body.id })).status, 'expired');
    assert.equal((await records.findOne({ _id: held.body.id })).status, 'completed');
  } finally {
    if (previous === undefined) delete process.env.LIVE_CLASS_PROVIDER;
    else process.env.LIVE_CLASS_PROVIDER = previous;
  }
});

