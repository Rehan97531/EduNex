import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { emailAddress, matches, passwordHash, role } from './auth.js';
import { canonicalId } from './authorization/identifiers.js';
import { assert, db, duplicate, id, now, string, throttle } from './db.js';
import { legacyDb } from './tenancy/legacy-boundary.js';

export const demoStudents = Router();
const sessionAge = 7 * 86400000;
const cookieName = 'edunex_demo_student';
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
  await sessions.insertOne({ _id: digest(token), accountId: account._id, expiresAt: new Date(Date.now() + sessionAge) });
  if (previous) await sessions.deleteOne({ _id: digest(previous) });
  res.cookie(cookieName, token, { ...cookie(), maxAge: sessionAge }).status(status).json({ account: accountView(account) });
}

export async function demoAccount(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const session = await db('demoStudentSessions').findOne({ _id: digest(token), expiresAt: { $gt: now() } });
  if (!session) return null;
  return db('demoStudentAccounts').findOne({ _id: session.accountId }, { projection: { name: 1, email: 1, workspace: 1 } });
}

demoStudents.post('/register', async (req, res) => {
  const email = emailAddress(req.body.email);
  const name = string(req.body.name, 80);
  const workspace = req.body.workspace ?? 'student';
  assert(workspace === 'student' || workspace === 'instructor', 400, 'Choose a student or instructor demo workspace.');
  await throttle('demo-student-register:' + req.ip, 15, 900000);
  const account = { _id: id(), name, email, workspace, password: await passwordHash(req.body.password), createdAt: now() };
  try {
    await db('demoStudentAccounts').insertOne(account);
  } catch (error) {
    if (!duplicate(error)) throw error;
    assert(false, 409, 'This demo email is already registered. Sign in or use another demo email.');
  }
  await startSession(req, res, account, 201);
});

function startWorkspaceSession(req, res, account) {
  const workspace = req.body.workspace ?? 'auto';
  assert(['auto', 'student', 'instructor'].includes(workspace), 400, 'Choose a demo workspace.');
  assert(workspace === 'auto' || workspace === demoAccountRole(account), 403, 'Choose the workspace assigned to your demo account.');
  return startSession(req, res, account, 200);
}

demoStudents.post('/login', async (req, res) => {
  const email = emailAddress(req.body.email);
  const password = req.body.password;
  assert(typeof password === 'string' && password.length <= 128, 400, 'Enter a valid password.');
  await throttle('demo-student-login:' + req.ip, 50, 900000);
  await throttle('demo-student-email:' + email, 12, 900000);
  const account = await db('demoStudentAccounts').findOne({ email });
  const valid = await matches(password, account?.password ?? 'invalid-user:' + '00'.repeat(64));
  assert(account && valid, 401, 'Demo email or password is incorrect.');
  await startWorkspaceSession(req, res, account);
});

demoStudents.post('/login/live', role('student', 'instructor'), async (req, res) => {
  assert(req.user.verified === true, 403, 'Verify your Live account email to continue.');
  await throttle('demo-live-session:' + req.user._id, 15, 900000);
  const account = await db('demoStudentAccounts').findOne({
    email: req.user.email,
    importedLocalAccountId: { $type: 'string' },
  }, { projection: { name: 1, email: 1, workspace: 1 } });
  assert(account, 404, 'There is no imported Demo account linked to this Live email.');
  await startWorkspaceSession(req, res, account);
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
