import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { emailAddress, matches, passwordHash } from './auth.js';
import { accountEmailMode, sendAccountEmail } from './account-mail.js';
import { canonicalId } from './authorization/identifiers.js';
import { assert, db, duplicate, id, now, origin, string, throttle } from './db.js';
import { legacyDb } from './tenancy/legacy-boundary.js';

export const demoStudents = Router();
const sessionAge = 7 * 86400000;
const cookieName = 'edunex_demo_student';
const resetLinkAge = 15 * 60 * 1000;
const resetLinkError = 'This Demo reset link is invalid, expired, or already used. Request a new link.';
const cookie = () => ({
  httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/api/demo-student',
});
const digest = token => createHash('sha256').update(token).digest('hex');
const tokenFrom = req => /(?:^|;\s*)edunex_demo_student=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
export const demoAccountRole = account => account?.workspace === 'instructor' ? 'instructor' : 'student';
const accountView = account => ({ name: account.name, email: account.email, ...(demoAccountRole(account) === 'instructor' && { role: 'instructor' }) });

async function startSession(req, res, account, status) {
  const sessions = db('demoStudentSessions');
  const previous = tokenFrom(req);
  const token = randomBytes(32).toString('base64url');
  await sessions.insertOne({
    _id: digest(token), accountId: account._id, expiresAt: new Date(Date.now() + sessionAge),
    ...(account.passwordVersion && { passwordVersion: account.passwordVersion }),
  });
  if (previous) await sessions.deleteOne({ _id: digest(previous) });
  res.cookie(cookieName, token, { ...cookie(), maxAge: sessionAge }).status(status).json({ account: accountView(account) });
}

export async function demoAccount(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const session = await db('demoStudentSessions').findOne({ _id: digest(token), expiresAt: { $gt: now() } });
  if (!session) return null;
  const account = await db('demoStudentAccounts').findOne({ _id: session.accountId }, {
    projection: { name: 1, email: 1, workspace: 1, passwordVersion: 1 },
  });
  return account?.passwordVersion === session.passwordVersion ? account : null;
}

function demoEmailLink(req, page, { email, workspace, token }) {
  const courseId = typeof req.body.courseId === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(req.body.courseId)
    ? req.body.courseId : null;
  const path = '/demo/' + page + (workspace === 'student' && courseId ? '/' + courseId : '');
  const link = new URL(path, req.appOrigin || origin());
  link.searchParams.set('workspace', workspace);
  if (workspace === 'student' && req.body.next === 'payments') link.searchParams.set('next', 'payments');
  link.hash = new URLSearchParams({ email, token }).toString();
  return link.href;
}

async function sendDemoLink({ email, action, subject, link }) {
  const href = link.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const expiry = 'This link expires in 15 minutes and can be used once. If you did not request it, ignore this email.';
  await sendAccountEmail({
    to: email, subject,
    text: action + ':\n' + link + '\n\n' + expiry,
    html: '<p><a href="' + href + '" style="display:inline-block;padding:12px 24px;background:#194397;color:#fff;border-radius:8px;text-decoration:none">' + action + '</a></p><p>' + expiry + '</p>',
  });
}

demoStudents.post('/register', async (req, res) => {
  const email = emailAddress(req.body.email);
  const name = string(req.body.name, 80);
  const workspace = req.body.workspace ?? 'student';
  assert(workspace === 'student' || workspace === 'instructor', 400, 'Choose a student or instructor demo workspace.');
  await throttle('demo-student-register:' + req.ip, 15, resetLinkAge);
  await throttle('demo-signup-email:' + email, 3, resetLinkAge);
  const mode = accountEmailMode(email);
  assert(mode, 503, 'Demo verification email is unavailable for this address.');
  const token = randomBytes(32).toString('base64url');
  const pending = { linkHash: digest(token), expiresAt: new Date(Date.now() + resetLinkAge) };
  const accounts = db('demoStudentAccounts');
  try {
    await accounts.updateOne(
      { email, password: { $exists: false } },
      { $setOnInsert: { _id: id() }, $set: { name, workspace, pendingDemoSignup: pending } },
      { upsert: true },
    );
  } catch (error) {
    if (!duplicate(error)) throw error;
    assert(false, 409, 'This Demo email is already in use. Sign in or reset your Demo password.');
  }
  const link = demoEmailLink(req, 'activate', { email, workspace, token });
  if (mode === 'demo') return res.status(202).json({ previewLink: link });
  try {
    await sendDemoLink({ email, action: 'Verify Demo account', subject: 'Verify your EduNex Demo account', link });
  } catch (error) {
    await accounts.deleteOne({ email, password: { $exists: false }, 'pendingDemoSignup.linkHash': pending.linkHash });
    throw error;
  }
  res.status(202).json({ message: 'Check your email for the Demo verification link. Open it to set your Demo password.' });
});

demoStudents.post('/activate', async (req, res) => {
  const email = emailAddress(req.body.email);
  const token = req.body.token;
  const error = 'This Demo verification link is invalid, expired, or already used. Request a new link.';
  assert(typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token), 400, error);
  await throttle('demo-activation-ip:' + req.ip, 30, resetLinkAge);
  const accounts = db('demoStudentAccounts');
  const eligible = { email, password: { $exists: false }, 'pendingDemoSignup.linkHash': digest(token) };
  const valid = () => ({ ...eligible, 'pendingDemoSignup.expiresAt': { $gt: now() } });
  assert(await accounts.findOne(valid(), { projection: { _id: 1 } }), 401, error);
  const password = await passwordHash(req.body.password);
  const account = await accounts.findOneAndUpdate(valid(),
    { $set: { password, createdAt: now() }, $unset: { pendingDemoSignup: '' } },
    { returnDocument: 'after', projection: { name: 1, email: 1, workspace: 1 } },
  );
  assert(account, 401, error);
  await startSession(req, res, account, 201);
});

demoStudents.post('/login', async (req, res) => {
  const email = emailAddress(req.body.email);
  const password = req.body.password;
  assert(typeof password === 'string' && password.length <= 128, 400, 'Enter a valid password.');
  await throttle('demo-student-login:' + req.ip, 50, 900000);
  await throttle('demo-student-email:' + email, 12, 900000);
  const account = await db('demoStudentAccounts').findOne({ email });
  const valid = await matches(password, account?.password ?? 'invalid-user:' + '00'.repeat(64));
  assert(account && valid, 401, 'Demo email or password is incorrect.');
  const workspace = req.body.workspace ?? 'auto';
  assert(['auto', 'student', 'instructor'].includes(workspace), 400, 'Choose a demo workspace.');
  assert(workspace === 'auto' || workspace === demoAccountRole(account), 403, 'Choose the workspace assigned to your demo account.');
  await startSession(req, res, account, 200);
});

demoStudents.post('/request-reset', async (req, res) => {
  const email = emailAddress(req.body.email);
  await throttle('demo-reset-request-ip:' + req.ip, 20, resetLinkAge);
  await throttle('demo-reset-request-email:' + email, 3, resetLinkAge);
  assert(accountEmailMode(email) === 'smtp', 503, 'Demo reset email is unavailable for this address.');
  const accounts = db('demoStudentAccounts');
  const token = randomBytes(32).toString('base64url');
  const pending = { linkHash: digest(token), expiresAt: new Date(Date.now() + resetLinkAge) };
  const account = await accounts.findOneAndUpdate({ email, password: { $type: 'string' } }, { $set: { pendingDemoReset: pending } }, { projection: { workspace: 1 } });
  if (account) {
    const link = demoEmailLink(req, 'reset', { email, workspace: demoAccountRole(account), token });
    try {
      await sendDemoLink({ email, action: 'Reset Demo password', subject: 'Reset your EduNex Demo password', link });
    } catch (error) {
      await accounts.updateOne({ email, 'pendingDemoReset.linkHash': pending.linkHash }, { $unset: { pendingDemoReset: '' } });
      if (error.status !== 503) throw error;
    }
  }
  res.json({ message: 'If a Demo account uses this email, a reset link will arrive in your inbox.' });
});

demoStudents.post('/reset', async (req, res) => {
  const email = emailAddress(req.body.email);
  const token = req.body.token;
  assert(typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token), 400, resetLinkError);
  await throttle('demo-reset-verify-ip:' + req.ip, 30, resetLinkAge);
  await throttle('demo-reset-verify-email:' + email, 6, resetLinkAge);
  const accounts = db('demoStudentAccounts');
  const eligible = { email, 'pendingDemoReset.linkHash': digest(token), 'pendingDemoReset.expiresAt': { $gt: now() } };
  const account = await accounts.findOne(eligible, { projection: { _id: 1 } });
  assert(account, 401, resetLinkError);
  const password = await passwordHash(req.body.password);
  const result = await accounts.updateOne(
    { ...eligible, _id: account._id, 'pendingDemoReset.expiresAt': { $gt: now() } },
    { $set: { password, passwordVersion: id() }, $unset: { pendingDemoReset: '' } },
  );
  assert(result.matchedCount === 1, 401, resetLinkError);
  res.clearCookie(cookieName, cookie()).json({ message: 'Demo password updated. Sign in with your new password.' });
});

demoStudents.get('/me', async (req, res) => {
  const account = await demoAccount(req);
  res.json({ account: account ? accountView(account) : null });
});

export async function endDemoSession(req, res) {
  const token = tokenFrom(req);
  if (token) await db('demoStudentSessions').deleteOne({ _id: digest(token) });
  res.clearCookie(cookieName, cookie()).json({ ok: true });
}
demoStudents.post('/logout', endDemoSession);

demoStudents.use('/receipts', async (req, res, next) => {
  req.demoStudent = await demoAccount(req);
  assert(req.demoStudent, 401, 'Sign in to your demo account.');
  assert(demoAccountRole(req.demoStudent) === 'student', 403, 'Use a student demo account for checkout.');
  next();
});

const receiptFields = { accountId: 0 };
demoStudents.get('/receipts', async (req, res) => {
  const page = Number(req.query.page ?? 1);
  assert(Number.isSafeInteger(page) && page >= 1 && page <= 10000, 400, 'Choose a valid page.');
  const collection = db('demoStudentReceipts');
  const filter = { accountId: req.demoStudent._id };
  const [items, total] = await Promise.all([
    collection.find(filter, { projection: receiptFields }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20).toArray(),
    collection.countDocuments(filter),
  ]);
  res.json({ items, pages: Math.max(1, Math.ceil(total / 20)) });
});

demoStudents.get('/receipts/:courseId', async (req, res) => {
  const courseId = canonicalId(req.params.courseId);
  const payment = await db('demoStudentReceipts').findOne({ accountId: req.demoStudent._id, courseId }, { projection: receiptFields });
  res.json({ payment });
});

demoStudents.post('/receipts', async (req, res) => {
  const courseId = canonicalId(req.body.courseId);
  await throttle('demo-student-payment:' + req.demoStudent._id, 25, 60000);
  const course = await legacyDb('courses').findOne({ _id: courseId, status: 'published', tenantId: { $exists: false } }, {
    projection: { title: 1, price: 1, currency: 1, 'sections.lessons._id': 1, 'sections.lessons.preview': 1 },
  });
  assert(course, 404, 'Course not found.');
  assert(Number.isSafeInteger(course.price) && course.price > 0, 400, 'Choose a paid course for demo checkout.');
  assert(req.body.amount === course.price && req.body.currency === course.currency, 409, 'The price changed. Reload checkout before confirming.');
  const filter = { accountId: req.demoStudent._id, courseId };
  const collection = db('demoStudentReceipts');
  const previewLessonId = course.sections.flatMap(section => section.lessons).find(lesson => lesson.preview)?._id;
  try {
    await collection.updateOne(filter, { $setOnInsert: {
      _id: id(), ...filter, courseTitle: course.title, amount: course.price, currency: course.currency,
      ...(previewLessonId && { previewLessonId }), createdAt: now(),
    } }, { upsert: true });
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
  const payment = await collection.findOne(filter, { projection: receiptFields });
  res.json({ payment });
});
