import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { emailAddress, matches, passwordHash } from './auth.js';
import { canonicalId } from './authorization/identifiers.js';
import { assert, db, duplicate, id, now, string, throttle } from './db.js';
import { legacyDb } from './tenancy/legacy-boundary.js';

export const demoStudents = Router();
const sessionAge = 7 * 86400000;
const cookieName = 'edunex_demo_student';
const setupCookieName = 'edunex_demo_setup';
const resetLinkAge = 15 * 60 * 1000;
const resetLinkError = 'This Demo reset link is invalid, expired, or already used. Request a new link.';
const cookie = () => ({
  httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/api/demo-student',
});
const digest = token => createHash('sha256').update(token).digest('hex');
const tokenFrom = req => /(?:^|;\s*)edunex_demo_student=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
const setupTokenFrom = req => /(?:^|;\s*)edunex_demo_setup=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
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
  res.cookie(cookieName, token, { ...cookie(), maxAge: sessionAge });
  res.clearCookie(setupCookieName, cookie()).status(status).json({ account: accountView(account) });
}

export async function demoAccount(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const session = await db('demoStudentSessions').findOne({ _id: digest(token), expiresAt: { $gt: now() } });
  if (!session) return null;
  const account = await db('demoStudentAccounts').findOne({ _id: session.accountId }, {
    projection: { name: 1, email: 1, workspace: 1, passwordVersion: 1, importedLocalAccountId: 1 },
  });
  return account?.passwordVersion === session.passwordVersion ? account : null;
}

function demoSetupPath(body, workspace) {
  const student = workspace === 'student';
  const course = student && typeof body.courseId === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(body.courseId)
    ? '/' + body.courseId : '';
  const params = new URLSearchParams({ workspace });
  if (student && body.next === 'payments') params.set('next', 'payments');
  return '/demo/activate' + course + '?' + params;
}

demoStudents.post('/register', async (req, res) => {
  const email = emailAddress(req.body.email);
  const name = string(req.body.name, 80);
  const workspace = req.body.workspace ?? 'student';
  assert(workspace === 'student' || workspace === 'instructor', 400, 'Choose a student or instructor demo workspace.');
  await throttle('demo-student-register:' + req.ip, 15, resetLinkAge);
  await throttle('demo-signup-email:' + email, 3, resetLinkAge);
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
  res.cookie(setupCookieName, token, { ...cookie(), maxAge: resetLinkAge });
  res.status(202).json({ nextPath: demoSetupPath(req.body, workspace) });
});

demoStudents.post('/activate', async (req, res) => {
  const token = setupTokenFrom(req);
  const error = 'This Demo setup has expired or already finished. Start Demo signup again.';
  assert(token, 401, error);
  await throttle('demo-activation-ip:' + req.ip, 30, resetLinkAge);
  const accounts = db('demoStudentAccounts');
  const eligible = { password: { $exists: false }, 'pendingDemoSignup.linkHash': digest(token) };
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

export async function requestDemoPasswordReset(req, res) {
  const account = await demoAccount(req);
  assert(account, 401, 'Open Profile & settings in a signed-in Demo workspace to create a reset link.');
  await throttle('demo-reset-request-account:' + account._id, 5, resetLinkAge);
  const token = randomBytes(32).toString('base64url');
  const pending = {
    linkHash: digest(token), sessionHash: digest(tokenFrom(req)),
    expiresAt: new Date(Date.now() + resetLinkAge),
  };
  const result = await db('demoStudentAccounts').updateOne(
    { _id: account._id, passwordVersion: account.passwordVersion ?? { $exists: false } },
    { $set: { pendingDemoReset: pending } },
  );
  assert(result.matchedCount === 1, 401, 'Sign in to your Demo workspace again.');
  const query = new URLSearchParams({ workspace: demoAccountRole(account) });
  const fragment = new URLSearchParams({ token });
  res.json({ link: '/demo/reset?' + query + '#' + fragment });
}
demoStudents.post('/request-reset', requestDemoPasswordReset);

demoStudents.post('/reset', async (req, res) => {
  const account = await demoAccount(req);
  assert(account, 401, 'Open the reset link in the browser where you created it.');
  const token = req.body.token;
  assert(typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token), 400, resetLinkError);
  await throttle('demo-reset-verify-account:' + account._id, 8, resetLinkAge);
  const accounts = db('demoStudentAccounts');
  const eligible = {
    _id: account._id, passwordVersion: account.passwordVersion ?? { $exists: false },
    'pendingDemoReset.linkHash': digest(token), 'pendingDemoReset.sessionHash': digest(tokenFrom(req)),
  };
  const valid = () => ({ ...eligible, 'pendingDemoReset.expiresAt': { $gt: now() } });
  assert(await accounts.findOne(valid(), { projection: { _id: 1 } }), 401, resetLinkError);
  const password = await passwordHash(req.body.password);
  const result = await accounts.updateOne(valid(),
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
