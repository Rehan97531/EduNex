import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { createIsolatedMongo } from './test-support/isolated-mongo.js';

const messages = [];
let smtp, server, run, base, rejectDelivery = false;

function receive(socket) {
  socket.setEncoding('utf8');
  socket.write('220 localhost test receiver\r\n');
  let buffer = '', lines = null, recipient;
  socket.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\r\n')) !== -1) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (lines) {
        if (line !== '.') { lines.push(line); continue; }
        if (rejectDelivery) socket.write('550 test delivery rejected\r\n');
        else {
          messages.push({ recipient, text: lines.join('\r\n').replace(/=\r\n/g, '').replaceAll('=3D', '=') });
          socket.write('250 queued by test receiver\r\n');
        }
        lines = null;
      } else if (/^(EHLO|HELO|MAIL FROM)/i.test(line)) socket.write('250 localhost\r\n');
      else if (/^RCPT TO:/i.test(line)) { recipient = line; socket.write('250 recipient accepted\r\n'); }
      else if (line === 'DATA') { lines = []; socket.write('354 send message\r\n'); }
      else if (line === 'QUIT') { socket.end('221 goodbye\r\n'); }
    }
  });
}

before(async () => {
  run = await createIsolatedMongo();
  smtp = createServer(receive).listen(0, '127.0.0.1');
  await once(smtp, 'listening');
  Object.assign(process.env, { NODE_ENV: 'test', DEMO_MODE: 'true', MONGO_URL: run.uri, PORT: '0', ADMIN_EMAIL: '', ADMIN_PASSWORD: '',
    ACCOUNT_CODE_SECRET: 'isolated-test-account-code-key', SMTP_URL: 'smtp://127.0.0.1:' + smtp.address().port, MAIL_FROM: 'EduNex <sender@example.com>', SMTP_TEST_TO: 'test-inbox@example.com' });
  await import('./seed.js');
  const { start } = await import('./app.js');
  server = await start();
  base = 'http://127.0.0.1:' + server.address().port;
  process.env.APP_URL = base;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (smtp) await new Promise(resolve => smtp.close(resolve));
  await run?.close();
  await mongoose.disconnect();
});

async function post(path, body = {}, cookie) {
  const response = await fetch(base + '/api' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
function inbox(email, purpose) {
  const message = messages.findLast(item => item.recipient.includes('<' + email + '>') && item.text.includes('/account/' + purpose + '?'));
  assert.ok(message, 'The SMTP receiver captured the account email');
  const url = new URL(message.text.match(/http:\/\/[^\s]+/)[0]);
  assert.equal(url.origin, base);
  return url;
}

test('students and instructor applicants receive real SMTP links while .test accounts keep local demo links', async () => {
  const beforeHealth = messages.length;
  const health = await fetch(base + '/api/auth/email-status');
  assert.deepEqual(await health.json(), { ready: true });
  assert.equal(messages.length, beforeHealth);
  const password = 'TestEmailLogin2026!';
  const student = 'student-inbox@example.com';
  const instructor = 'teacher-inbox@example.com';
  const signup = (email, intent) => post('/auth/register', { name: 'Email Flow Test', email, password, intent, next: '/pricing?plan=6' });
  const registration = await signup(student);
  assert.equal(registration.status, 201);
  assert.equal(registration.body.codeAvailable, undefined);
  assert.equal(registration.body.activationEmailSent, true);
  assert.match(registration.cookie, /^edunex_onboarding=/);
  const unverified = await post('/auth/login', { email: student, password });
  assert.equal(unverified.status, 403);
  assert.equal(unverified.body.code, 'email_verification_required');
  assert.equal(unverified.cookie, undefined);
  const invalidLogin = await post('/auth/login', { email: student, password: 'IncorrectEmailLogin2026!' });
  assert.equal(invalidLogin.status, 401);
  assert.equal(invalidLogin.body.code, undefined);
  const verification = inbox(student, 'verify');
  assert.match(messages.at(-1).text, /text\/html/i);
  assert.match(messages.at(-1).text, />Verify email<\/a>/);
  assert.doesNotMatch(messages.at(-1).text, /Verification code:/);
  const token = verification.searchParams.get('token');
  const details = await post('/auth/verification-account', { token });
  assert.deepEqual(details.body, { email: student, activationRole: 'student', passwordRequired: true });
  const originalBrowser = await post('/auth/verification-account', { token }, registration.cookie);
  assert.deepEqual(originalBrowser.body, { email: student, activationRole: 'student', passwordRequired: false });
  assert.equal(originalBrowser.cookie, undefined);
  assert.equal(details.cookie, undefined);
  assert.equal((await post('/auth/login', { email: student, password })).status, 403);
  assert.equal((await post('/auth/verify', { token, confirmEmail: student })).status, 400);
  assert.equal((await post('/auth/verify', { token, email: 'not-the-student@example.com', password })).status, 401);
  assert.equal((await post('/auth/verify', { token, email: student, password: 'IncorrectEmailLogin2026!' })).status, 401);
  const verified = await post('/auth/verify', { token, email: student }, registration.cookie);
  assert.equal(verified.status, 200);
  assert.equal(verified.body.user.email, student);
  assert.match(verified.cookie, /^edunex=/);
  const welcome = messages.at(-1);
  assert.ok(welcome.recipient.includes('<' + student + '>'));
  assert.match(welcome.text, /Subject: Your EduNex account is ready/);
  assert.match(welcome.text, /Your EduNex account was created successfully/);
  const session = await fetch(base + '/api/auth/me', { headers: { Cookie: verified.cookie } });
  const profile = await session.json();
  assert.equal(profile.user.role, 'student');
  assert.equal(profile.user.verified, true);
  assert.equal((await post('/auth/verify', { token, confirmEmail: student })).status, 400);
  assert.equal((await post('/auth/login', { email: student, password })).body.user.role, 'student');
  const sentBeforeRetry = messages.length;
  const repeated = await signup(student);
  assert.equal(repeated.body.alreadyVerified, true);
  assert.equal(repeated.cookie, undefined);
  const wrong = await post('/auth/register', { name: 'Email Flow Test', email: student, password: 'IncorrectEmailLogin2026!' });
  assert.equal(wrong.body.alreadyVerified, undefined);
  assert.equal(wrong.body.recoveryAvailable, true);
  assert.equal(messages.length, sentBeforeRetry);

  const teacher = await signup(instructor, 'instructor');
  assert.equal(teacher.status, 201);
  assert.equal(teacher.body.link, undefined);
  const instruction = inbox(instructor, 'verify');
  assert.equal(instruction.searchParams.get('intent'), 'instructor');
  assert.equal(instruction.searchParams.get('next'), '/pricing?plan=6');
  assert.deepEqual((await post('/auth/verification-account', { token: instruction.searchParams.get('token') })).body, {});
  const next = await post('/auth/verify', { token: instruction.searchParams.get('token') }, teacher.cookie);
  assert.equal(next.status, 200);
  const checkout = await post('/auth/demo-instructor-subscription', { months: 6, confirm: true }, next.cookie);
  assert.equal(checkout.body.user.role, 'instructor');

  for (const email of [instructor, student]) {
    const reset = await post('/auth/request-reset', { email });
    assert.equal(reset.status, 200);
    assert.equal(reset.body.link, undefined);
    const token = inbox(email, 'reset').searchParams.get('token');
    const code = messages.at(-1).text.match(/Password reset code: (\d{6})\b/)[1];
    assert.equal((await post('/auth/reset', { email: 'wrong-email@example.com', code, password: 'UpdatedEmailLogin2026!' })).status, 400);
    const updated = await post('/auth/reset', { email, code, password: 'UpdatedEmailLogin2026!' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.message, 'Password updated. Sign in with your new password.');
    assert.equal((await post('/auth/login', { email, password })).status, 401);
    assert.equal((await post('/auth/login', { email, password: 'UpdatedEmailLogin2026!' })).status, 200);
    assert.equal((await post('/auth/reset', { token, password: 'AnotherPassword2026!' })).status, 400);
  }
  const inboxCount = messages.length;
  const demoSignup = await signup('mail-demo@edunex.test');
  assert.equal(demoSignup.status, 201);
  assert.match(demoSignup.body.link, /\/account\/verify/);
  assert.equal(messages.length, inboxCount);
});

test('SMTP failure cannot publish a real link and admin SMTP test sends only to the configured inbox', async () => {
  const email = 'retry-email@example.com';
  const password = 'RetryEmailLogin2026!';
  const registration = { email, password, name: 'Retry Email Test' };
  rejectDelivery = true;
  try {
    const failed = await post('/auth/register', registration);
    assert.equal(failed.status, 503);
    assert.equal(failed.body.link, undefined);
    const again = await post('/auth/request-verify', { email });
    assert.equal(again.status, 200);
    assert.equal(again.body.link, undefined);
    const missing = await post('/auth/request-verify', { email: 'no-eligible-inbox@example.com' });
    assert.equal(missing.status, again.status);
    assert.equal(missing.body.message, again.body.message);
    assert.equal(missing.body.codeAvailable, again.body.codeAvailable);
    assert.match(again.body.reference, /^[a-f0-9]{24}$/);
    assert.match(missing.body.reference, /^[a-f0-9]{24}$/);
    assert.equal(again.body.outcome, undefined);
  } finally { rejectDelivery = false; }
  const beforeRetry = messages.length;
  const retry = await post('/auth/register', { ...registration, password: 'IncorrectEmailLogin2026!' });
  assert.equal(retry.status, 200);
  assert.equal(retry.body.activationEmailSent, true);
  assert.equal(retry.body.link, undefined);
  assert.equal(retry.cookie, undefined);
  assert.equal(messages.length, beforeRetry + 1);
  const firstLink = inbox(email, 'verify').searchParams.get('token');
  const resend = await post('/auth/request-verify', { email });
  assert.equal(resend.status, 200);
  assert.equal(resend.body.link, undefined);
  const token = inbox(email, 'verify').searchParams.get('token');
  const lookup = await post('/auth/verification-account', { token });
  assert.deepEqual(lookup.body, { email, activationRole: 'student', choosePassword: true, passwordRequired: true });
  const beforeReset = messages.length;
  assert.equal((await post('/auth/request-reset', { email })).status, 200);
  assert.equal(messages.length, beforeReset, 'Unfinished accounts should not receive password-reset emails');
  assert.equal((await post('/auth/login', { email, password })).status, 403);
  assert.equal((await post('/auth/login', { email, password: 'IncorrectEmailLogin2026!' })).status, 401);
  assert.equal((await post('/auth/verify', { token, email })).status, 400);
  const newPassword = 'RecoveredPendingAccount2026!';
  rejectDelivery = true;
  try {
    const activated = await post('/auth/verify', { token, email, password: newPassword });
    assert.equal(activated.status, 200);
    assert.equal(activated.body.user.role, 'student');
  } finally { rejectDelivery = false; }
  assert.equal((await post('/auth/verify', { token: firstLink, email, password: 'AnotherPassword2026!' })).status, 409);
  const administrator = await post('/auth/login', { email: 'admin@edunex.test', password: 'EduNexDemo2026!' });
  const student = await post('/auth/login', { email, password: newPassword });
  assert.equal(student.status, 200);
  assert.equal((await post('/admin/configuration/email-test', {}, student.cookie)).status, 403);
  assert.equal((await post('/admin/configuration/email-test', { to: 'wrong@example.com' }, administrator.cookie)).status, 200);
  assert.match(messages.at(-1).recipient, /<test-inbox@example\.com>/);
  assert.match(messages.at(-1).text, /EduNex SMTP delivery test/);
});


test('Vercel API routing delegates health and signup to Express with the production origin', async () => {
  const { default: handler } = await import('../api/index.js');
  const { createServer: createHttpServer } = await import('node:http');
  const previous = process.env.APP_URL;
  const productionOrigin = 'https://my-lms-alpha.vercel.app';
  const gateway = createHttpServer(handler).listen(0, '127.0.0.1');
  await once(gateway, 'listening');
  const functionUrl = 'http://127.0.0.1:' + gateway.address().port;
  const rewrite = path => functionUrl + '/api/index?__edunex_path=' + encodeURIComponent(path);
  try {
    delete process.env.APP_URL;
    const unconfigured = await fetch(rewrite('health'));
    assert.equal(unconfigured.status, 503);
    assert.match((await unconfigured.json()).error, /not configured/);

    process.env.APP_URL = productionOrigin;
    const [original, rewritten] = await Promise.all([fetch(functionUrl + '/api/health'), fetch(rewrite('health'))]);
    for (const response of [original, rewritten]) {
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: 'ok' });
    }

    const email = 'vercel-student@example.com';
    const signup = await fetch(rewrite('auth/register'), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: productionOrigin },
      body: JSON.stringify({ name: 'Vercel Signup Test', email, password: 'TestEmailLogin2026!' }),
    });
    assert.equal(signup.status, 201);
    const mail = messages.findLast(item => item.recipient.includes('<' + email + '>'));
    assert.ok(mail?.text.includes(productionOrigin + '/account/verify?'));
    assert.match(mail.text, />Verify email<\/a>/);
    assert.doesNotMatch(mail.text, /Verification code:/);
    const token = new URL(mail.text.match(/https:\/\/[^\s]+/)[0]).searchParams.get('token');
    const verified = await post('/auth/verify', { token, email, password: 'TestEmailLogin2026!' });
    assert.equal(verified.body.user.email, email);
    assert.match(verified.cookie, /^edunex=/);
    const invalid = await fetch(rewrite('nonexistent'));
    assert.equal(invalid.status, 404);
    assert.match((await invalid.json()).error, /endpoint does not exist/);
  } finally {
    process.env.APP_URL = previous;
    await new Promise(resolve => gateway.close(resolve));
  }
});

test('a provisioned administrator verifies by email and public signup stays in the student role', async () => {
  const { passwordHash } = await import('./auth.js');
  const email = 'pending-admin@example.com';
  const password = 'ProvisionedAdmin2026!';
  await mongoose.connection.db.collection('users').insertOne({
    _id: 'pending-admin-email-fixture', name: 'Pending Admin', email, password: await passwordHash(password),
    role: 'admin', status: 'active', verified: false, createdAt: new Date(),
  });
  assert.equal((await post('/auth/login', { email, password })).status, 403);
  assert.equal((await post('/auth/request-verify', { email })).status, 200);
  const token = inbox(email, 'verify').searchParams.get('token');
  assert.deepEqual((await post('/auth/verification-account', { token })).body, { email, passwordRequired: true });
  const code = messages.at(-1).text.match(/Verification code: (\d{6})\b/)[1];
  assert.equal((await post('/auth/verify', { email, code, password: 'WrongAccountPassword!' })).status, 401);
  const verified = await post('/auth/verify', { email, code, password });
  assert.equal(verified.status, 200);
  assert.equal(verified.body.user.role, 'admin');
  assert.match(verified.cookie, /^edunex=/);

  const publicEmail = 'public-registration@example.com';
  const signup = await post('/auth/register', { name: 'Public User', email: publicEmail, password, role: 'admin' });
  assert.equal(signup.status, 201);
  const studentToken = inbox(publicEmail, 'verify').searchParams.get('token');
  const student = await post('/auth/verify', { token: studentToken, email: publicEmail, password });
  assert.equal(student.status, 200);
  assert.equal(student.body.user.role, 'student');
  assert.match(student.cookie, /^edunex=/);
  assert.equal((await post('/auth/verify', { token: studentToken }, signup.cookie)).status, 400);
});

test('signup throttling shows when to retry and leaves verification resend available', async () => {
  const limits = run.connection.db.collection('limits');
  const now = Date.now();
  const bucket = Math.floor(now / 3600000);
  await limits.updateOne({ _id: 'register:127.0.0.1:' + bucket }, { $set: { count: 12, expiresAt: new Date((bucket + 2) * 3600000) } }, { upsert: true });
  const response = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(response.status, 429);
  const result = await response.json();
  assert.equal(result.code, 'rate_limited');
  assert.match(result.error, /Resend verification/);
  assert.ok(Date.parse(result.retryAt) > now);
  assert.ok(Number(response.headers.get('retry-after')) > 0);
  const resend = await post('/auth/request-verify', { email: 'signup-limit-test@example.com' });
  assert.equal(resend.status, 200);
  await limits.deleteOne({ _id: 'register:127.0.0.1:' + bucket });
});

test('verification resends and password resets have separate per-address limits', async () => {
  const email = 'separate-mail-limits@example.com';
  for (let attempt = 0; attempt < 4; attempt++) {
    assert.equal((await post('/auth/request-verify', { email })).status, 200);
  }
  const blocked = await post('/auth/request-verify', { email });
  assert.equal(blocked.status, 429);
  assert.match(blocked.body.error, /Too many verification requests/);
  assert.equal((await post('/auth/request-reset', { email })).status, 200);
});

test('Gmail switches to the alternate TLS port only before submitting a message', async t => {
  const { default: nodemailer } = await import('nodemailer');
  const { sendAccountEmail } = await import('./account-mail.js');
  const { SMTP_URL, MAIL_FROM } = process.env;
  process.env.SMTP_URL = 'smtp://sender%40gmail.com:abc%20def@smtp.gmail.com:587';
  process.env.MAIL_FROM = 'smtps <sender@gmail.com>';
  t.after(() => Object.assign(process.env, { SMTP_URL, MAIL_FROM }));
  const configs = [];
  const submitted = [];
  let stage = 'CONN';
  t.mock.method(nodemailer, 'createTransport', config => {
    configs.push(config);
    return { close(){}, sendMail(mail) {
      if (config.port === 587) throw Object.assign(new Error('Fixture socket failure'), { code: 'ETIMEDOUT', command: stage });
      submitted.push(mail);
      return { accepted: ['fixture@example.test'] };
    } };
  });
  const message = { to: 'fixture@example.test', subject: 'Fixture', text: 'Fixture' };
  await sendAccountEmail(message);
  assert.deepEqual(configs.map(config => config.port), [587, 465]);
  assert.equal(configs[1].secure, true);
  assert.equal(configs[0].auth.pass, 'abcdef');
  assert.deepEqual(submitted[0].from, { name: 'EduNex', address: 'sender@gmail.com' });
  process.env.MAIL_FROM = 'EduNex Support <authorized-alias@example.com>';
  await sendAccountEmail(message);
  assert.equal(submitted[1].from, process.env.MAIL_FROM);
  configs.length = 0;
  stage = 'DATA';
  await assert.rejects(sendAccountEmail(message), { status: 503 });
  assert.deepEqual(configs.map(config => config.port), [587]);
});


test('an approved instructor verifies with the emailed link and account password to open Instructor Studio', async () => {
  const admin = await post('/auth/login', { email: 'admin@edunex.test', password: 'EduNexDemo2026!' });
  const email = 'approved-instructor@example.com';
  const password = 'InstructorAccount2026!';
  const created = await post('/admin/users', { name: 'Approved Instructor', email, password, role: 'instructor' }, admin.cookie);
  assert.equal(created.status, 201);
  assert.equal(created.body.emailSent, true);
  const token = inbox(email, 'verify').searchParams.get('token');
  const details = await post('/auth/verification-account', { token });
  assert.deepEqual(details.body, { email, activationRole: 'instructor', passwordRequired: true });
  assert.match(messages.at(-1).text, /Subject: Verify your EduNex instructor account/);
  assert.doesNotMatch(messages.at(-1).text, /Verification code:/);
  const rejected = await post('/auth/verify', { email, token, password: 'WrongAccountPassword!' });
  assert.equal(rejected.status, 401);
  assert.equal(rejected.cookie, undefined);
  const verified = await post('/auth/verify', { email, token, password });
  assert.equal(verified.status, 200);
  assert.equal(verified.body.user.role, 'instructor');
  assert.match(verified.cookie, /^edunex=/);
  assert.equal((await post('/auth/verify', { token, password })).status, 400);
});

test('a Demo dashboard link changes only the Demo password in the requesting session', async () => {
  const { passwordHash } = await import('./auth.js');
  const email = 'demo-reset@example.com';
  const oldPassword = 'OriginalDemoPassword2026!';
  const newPassword = 'UpdatedDemoPassword2026!';
  const liveHash = await passwordHash('DifferentLivePassword2026!');
  const database = mongoose.connection.db;
  await database.collection('users').insertOne({
    _id: 'demo-reset-live-fixture', name: 'Live Student', email,
    role: 'student', status: 'active', verified: true, password: liveHash,
  });
  const beforeSignup = messages.length;
  const requestedSignup = await post('/demo-student/register', {
    email, name: 'Demo Instructor', workspace: 'instructor',
  });
  assert.equal(requestedSignup.status, 202);
  assert.match(requestedSignup.cookie, /^edunex_demo_setup=/);
  assert.deepEqual(requestedSignup.body, { nextPath: '/demo/activate?workspace=instructor' });
  assert.equal(messages.length, beforeSignup);
  assert.equal((await post('/demo-student/login', { email, password: oldPassword })).status, 401);
  const activation = { password: oldPassword, workspace: 'admin', email: 'other@example.com' };
  assert.equal((await post('/demo-student/activate', activation)).status, 401);
  const registered = await post('/demo-student/activate', activation, requestedSignup.cookie);
  assert.equal(registered.status, 201);
  assert.equal(registered.body.account.role, 'instructor');
  assert.equal(registered.body.account.email, email);
  assert.equal((await post('/demo-student/activate', activation, requestedSignup.cookie)).status, 401);
  assert.equal((await post('/demo-student/register', { email, name: 'Other', workspace: 'student' })).status, 409);
  assert.match(registered.cookie, /^edunex_demo_student=/);
  const messageCount = messages.length;
  assert.equal((await post('/demo-student/request-reset', { email })).status, 401);
  const request = await post('/demo-student/workspace/auth/request-reset', {}, registered.cookie);
  assert.equal(request.status, 200);
  assert.equal(messages.length, messageCount);

  const link = new URL(request.body.link, base);
  assert.equal(link.origin, base);
  assert.equal(link.pathname, '/demo/reset');
  assert.equal(link.searchParams.get('workspace'), 'instructor');
  const fragment = new URLSearchParams(link.hash.slice(1));
  assert.equal(fragment.has('email'), false);
  const token = fragment.get('token');
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal((await post('/demo-student/reset', { token, password: newPassword })).status, 401);
  const otherSession = await post('/demo-student/login', { email, password: oldPassword, workspace: 'instructor' });
  assert.equal(otherSession.status, 200);
  assert.equal((await post('/demo-student/reset', { token, password: newPassword }, otherSession.cookie)).status, 401);
  assert.equal((await post('/demo-student/reset', { code: '123456', password: newPassword }, registered.cookie)).status, 400);
  const reset = value => post('/demo-student/reset', { token: value, password: newPassword }, registered.cookie);
  assert.equal((await reset('A'.repeat(43))).status, 401);
  const attempts = await Promise.all([reset(token), reset(token)]);
  assert.deepEqual(attempts.map(response => response.status).sort(), [200, 401]);
  const previousSession = await fetch(base + '/api/demo-student/me', { headers: { Cookie: registered.cookie } });
  assert.deepEqual(await previousSession.json(), { account: null });
  assert.equal((await post('/demo-student/login', { email, password: oldPassword })).status, 401);
  const signedIn = await post('/demo-student/login', { email, password: newPassword, workspace: 'instructor' });
  assert.equal(signedIn.status, 200);
  assert.equal(signedIn.body.account.role, 'instructor');
  assert.equal((await database.collection('users').findOne({ email })).password, liveHash);
});

test('Live verification finishes in the signup browser and email reset returns each role to sign-in', async () => {
  const previous = process.env.DEMO_MODE;
  process.env.DEMO_MODE = 'false';
  try {
    const { passwordHash } = await import('./auth.js');
    const password = 'OriginalLivePassword2026!';
    const updated = 'UpdatedLivePassword2026!';
    const limits = mongoose.connection.db.collection('limits');
    await limits.deleteOne({ _id: 'token:127.0.0.1:' + Math.floor(Date.now() / 900000) });
    const student = 'one-click-live-student@example.com';
    const signup = await post('/auth/register', { name: 'Live Student', email: student, password });
    assert.equal(signup.status, 201);
    assert.equal(signup.body.activationEmailSent, true);
    assert.match(signup.cookie, /^edunex_onboarding=/);
    assert.equal((await post('/auth/login', { email: student, password })).status, 403);

    const token = inbox(student, 'verify').searchParams.get('token');
    assert.match(messages.at(-1).text, />Verify email<\/a>/);
    const otherBrowser = await post('/auth/verification-account', { token });
    assert.equal(otherBrowser.body.activateOnOpen, undefined);
    assert.equal(otherBrowser.body.passwordRequired, true);
    assert.equal((await post('/auth/verify', { token })).status, 400);
    const sameBrowser = await post('/auth/verification-account', { token }, signup.cookie);
    assert.equal(sameBrowser.body.activateOnOpen, true);
    const activated = await post('/auth/verify', { token }, signup.cookie);
    assert.equal(activated.status, 200);
    assert.equal(activated.body.user.role, 'student');
    assert.equal(activated.body.user.verified, true);
    assert.match(activated.cookie, /^edunex=/);
    assert.equal((await post('/auth/verify', { token }, signup.cookie)).status, 400);
    const count = messages.length;
    const duplicate = await post('/auth/register', { name: 'Live Student', email: student, password: updated });
    assert.equal(duplicate.body.recoveryAvailable, true);
    assert.equal(messages.length, count);

    const hash = await passwordHash(password);
    const roles = { student, instructor: 'one-click-live-teacher@example.com', admin: 'one-click-live-admin@example.com' };
    await mongoose.connection.db.collection('users').insertMany(['instructor', 'admin'].map(role => ({
      _id: 'live-reset-' + role, name: 'Live ' + role, email: roles[role], role,
      password: hash, status: 'active', verified: true, createdAt: new Date(),
    })));
    for (const [role, email] of Object.entries(roles)) {
      const requested = await post('/auth/request-reset', { email });
      assert.equal(requested.status, 200);
      assert.equal(requested.body.codeAvailable, true);
      const mail = messages.at(-1);
      assert.ok(mail.recipient.includes('<' + email + '>'));
      const code = /Password reset code:\s*(\d{6})/.exec(mail.text)?.[1];
      assert.ok(code);
      assert.equal((await post('/auth/reset', { email, code, password: updated })).status, 200);
      assert.equal((await post('/auth/reset', { email, code, password: updated })).status, 400);
      assert.equal((await post('/auth/login', { email, password })).status, 401);
      const login = await post('/auth/login', { email, password: updated });
      assert.equal(login.status, 200);
      assert.equal(login.body.user.role, role);
    }
  } finally {
    process.env.DEMO_MODE = previous;
  }
});
