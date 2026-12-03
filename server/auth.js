import {legacyRoleAllowed} from './authorization/registry.js';
import {IDENTITY_PROJECTION,CREDENTIAL_PROJECTION,DELIVERY_PROJECTION,DIRECTORY_PROJECTION} from './authorization/projections.js';
import { Router } from 'express';
import { instructorPlans } from '../shared/subscription-plans.js';
import { subscriptionDates, subscriptionView, linkedDemoFilter, subscriptionHistory } from './demo-subscriptions.js';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { accountEmailMode, sendAccountEmail } from './account-mail.js';
import { assert, audit, db, demo, duplicate, id, notify, now, origin, string, throttle } from './db.js';
const derive = promisify(scrypt);
const hash = value => createHash('sha256').update(value).digest('hex');
const random = () => randomBytes(32).toString('base64url');
const sessionAge = 7 * 86400000;
const cookie = () => ({ httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
export const emailAddress = value => {
  const normalized = string(value, 254).toLowerCase();
  assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized), 400, 'Enter a valid email address.');
  return normalized;
};
export async function passwordHash(value) {
  assert(typeof value === 'string' && value.length >= 12 && value.length <= 128, 400, 'Use a password with 12 to 128 characters.');
  const salt = random();
  const key = await derive(value, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  return salt + ':' + key.toString('hex');
}
async function matches(value, stored) {
  const [salt, expected] = stored.split(':');
  const key = await derive(value, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(key, Buffer.from(expected, 'hex'));
}
const onboardingCookie = 'edunex_onboarding';
const onboardingToken = req => /(?:^|;\s*)edunex_onboarding=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
const tokenFrom = req => /(?:^|;\s*)edunex=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
export const userView = ({ _id, name, email, role, verified, status, demoSubscription }) => ({ _id, name, email, role, verified, status, ...(demoSubscription === true && { demoSubscription }) });
async function linkedInstructor(loginId, includeSuspended = false) {
  return db('users').findOne({ ...linkedDemoFilter(loginId), ...(!includeSuspended && { status: 'active' }) },
    { sort: { 'simulatedSubscription.createdAt': -1 }, projection: IDENTITY_PROJECTION });
}
export async function identity(req, res, next) {
  const token = tokenFrom(req);
  if (token) {
    const session = await db('sessions').findOne({ _id: hash(token), expiresAt: { $gt: now() } });
    if (session) req.user = await db('users').findOne({ _id: session.userId, status: 'active', ...(demo() ? {} : { demoAccount: { $ne: true } }) },{projection:IDENTITY_PROJECTION});
    if (req.user?.demoSubscription) {
      const record = req.user.simulatedSubscription;
      const loginId = req.user.subscriptionLoginId || (!record?.adminTest && record?.sourceAccountId);
      if (!(subscriptionDates(record)?.expiresAt > now()) || (loginId &&
        !await db('users').findOne({ _id: loginId, status: 'active', verified: true }, { projection: { _id: 1 } }))) req.user = null;
    }
  }
  next();
}
export function role(...roles) {
  return (req, res, next) => {
    assert(req.user, 401, 'Sign in to continue.');
    assert(legacyRoleAllowed(req.user,roles), 403, 'You do not have permission for this action.');
    next();
  };
}
function nextInstructorPlan(value) {
  return /^\/pricing(?:\?plan=(?:1|3|6|12))?$/.test(value || '') ? value : '/pricing';
}

export async function deliver(user, purpose, appOrigin = origin(), onboardingHash, instructorPlan) {
  const mode = accountEmailMode(user.email);
  assert(mode, 503, 'Real email is unavailable. In local demo mode, use an address ending in .test.');
  const token = random();
  const tokenId = hash(token);
  await db('tokens').insertOne({ _id: tokenId, userId: user._id, purpose, expiresAt: new Date(Date.now() + 1800000),
    ...(onboardingHash && { onboardingHash }) });
  const params = new URLSearchParams({ token });
  if (purpose === 'verify' && instructorPlan) {
    params.set('intent', 'instructor');
    params.set('next', instructorPlan);
  }
  const link = appOrigin + '/account/' + purpose + '?' + params;
  if (mode === 'demo') return link;
  const subject = purpose === 'verify' ? 'Verify your EduNex account' : 'Reset your EduNex password';
  try {
    await sendAccountEmail({ to: user.email, subject, text: subject + '\n\n' + link +
      '\n\nThis link expires in 30 minutes and can be used once. If you did not request it, you can ignore this email.' });
  } catch (error) {
    await db('tokens').deleteOne({ _id: tokenId });
    throw error;
  }
}
export const auth = Router();
auth.get('/me', (req, res) => res.json({ user: req.user ? userView(req.user) : null, demo: demo() }));
auth.post('/demo-instructor-subscription', async (req, res) => {
  assert(demo(), 404, 'Demo instructor checkout is unavailable.');
  assert(req.user, 401, 'Sign in with a verified account before starting instructor checkout.');
  const adminTest = req.user.role === 'admin';
  assert(adminTest || req.user.verified || req.user.demoSubscription, 403, 'Verify your email before starting instructor checkout.');
  const plan = instructorPlans.find(item => item.months === req.body.months);
  assert(plan && req.body.confirm === true, 400, 'Choose and confirm an instructor plan.');
  const attemptId = req.body.attemptId;
  assert(attemptId === undefined || (typeof attemptId === 'string' &&
    /^[0-9a-f-]{36}$/i.test(attemptId)), 400, 'Restart the demo checkout and try again.');
  const currentDemo = req.user.demoSubscription ? req.user : !adminTest ? await linkedInstructor(req.user._id, true) : null;
  if (currentDemo) {
    assert(currentDemo.status === 'active', 403, 'This instructor workspace is suspended. Contact EduNex support for access.');
    const userId = currentDemo._id;
    const prior = currentDemo.simulatedSubscription;
    if (!attemptId && req.user.demoSubscription) return res.json({ user: userView(currentDemo), subscription: subscriptionView(currentDemo) });
    assert(attemptId, 400, 'Reopen demo checkout and confirm the selected plan.');
    const record = {
      ...prior, months: plan.months, amountCents: plan.total * 100, createdAt: now(), attemptId,
      ...(currentDemo.subscriptionLoginId && { adminTest: false, sourceAccountId: currentDemo.subscriptionLoginId }),
    };
    const filter = {
      _id: userId, status: 'active', demoSubscription: true,
      'simulatedSubscription.createdAt': prior.createdAt,
      'simulatedSubscription.attemptId': { $ne: attemptId },
      'demoSubscriptionHistory.attemptId': { $ne: attemptId },
    };
    let account = await db('users').findOne({ _id: userId, status: 'active', demoSubscription: true });
    assert(account, 403, 'Demo instructor access is no longer active.');
    const alreadyRecorded = account.simulatedSubscription.attemptId === attemptId ||
      account.demoSubscriptionHistory?.some(payment => payment.attemptId === attemptId);
    if (!alreadyRecorded) {
      await throttle('demo-plan-change:' + userId, 8, 3600000);
      account = await db('users').findOneAndUpdate(filter, {
        $set: { simulatedSubscription: record },
        $push: { demoSubscriptionHistory: prior },
      }, { returnDocument: 'after' });
      assert(account, 409, 'Your demo plan changed. Reopen checkout and try again.');
    }
    const { expiresAt } = subscriptionDates(account.simulatedSubscription);
    const token = req.user.demoSubscription ? tokenFrom(req) : random();
    if (req.user.demoSubscription) await db('sessions').updateOne({ _id: hash(token), userId }, { $set: { expiresAt } });
    else await db('sessions').insertOne({ _id: hash(token), userId, expiresAt });
    return res.cookie('edunex', token, { ...cookie(), maxAge: Math.max(0, expiresAt - now()) })
      .json({ user: userView(account), subscription: subscriptionView(account) });
  }

  await throttle('demo-instructor:' + req.user._id, 8, 3600000);
  const _id = adminTest && attemptId ? 'demo-' + hash(req.user._id + ':' + attemptId).slice(0,32) : id();
  const token = random(), createdAt = now();
  const instructorName = adminTest ? string(req.body.instructorName, 80) : req.user?.name || (req.body.instructorName === undefined ? 'Guest instructor' : string(req.body.instructorName, 80));
  const user = {
    _id, name: instructorName, email: _id + '@instructor-demo.invalid',
    role: 'instructor', verified: false, status: 'active', demoAccount: true, demoSubscription: true,
    ...(!adminTest && { subscriptionLoginId: req.user._id }),
    simulatedSubscription: { months: plan.months, amountCents: plan.total * 100, currency: 'usd', createdAt, instructorName, sourceAccountId: req.user?._id, ...(adminTest && { adminTest: true }), ...(attemptId && { attemptId }) },
    createdAt,
  };
  if (adminTest) {
    try {
      await db('users').insertOne(user);
      return res.status(201).json({ subscription: subscriptionView(user) });
    } catch (error) {
      if (!duplicate(error) || !attemptId) throw error;
      const recorded = await db('users').findOne({ _id, 'simulatedSubscription.sourceAccountId': req.user._id, 'simulatedSubscription.adminTest': true });
      if (!recorded) throw error;
      return res.json({ subscription: subscriptionView(recorded) });
    }
  }

  let account = user, responseStatus = 201;
  try { await db('users').insertOne(user); }
  catch (error) {
    if (!duplicate(error)) throw error;
    account = await linkedInstructor(req.user._id, true);
    assert(account?.status === 'active' && attemptId && account.simulatedSubscription?.attemptId === attemptId,
      409, 'A workspace is already linked to this email. Sign in again to open Instructor Studio.');
    responseStatus = 200;
  }
  const { expiresAt } = subscriptionDates(account.simulatedSubscription);
  // Keep the recorded workspace if issuing the session fails. A retry can resume it using the same checkout.
  await db('sessions').insertOne({ _id: hash(token), userId: account._id, expiresAt });
  res.cookie('edunex', token, { ...cookie(), maxAge: expiresAt - now() }).status(responseStatus)
    .json({ user: userView(account), subscription: subscriptionView(account) });
});

auth.get('/instructor-subscription', role('instructor'), async (req, res) => {
  if (!demo() || !req.user.demoSubscription) return res.json({ current: null, history: [] });
  const account = await db('users').findOne({ _id: req.user._id, demoSubscription: true }, {
    projection: { name: 1, status: 1, simulatedSubscription: 1, demoSubscriptionHistory: 1 },
  });
  res.json({ current: subscriptionView(account), history: subscriptionHistory(account) });
});

auth.post('/register', async (req, res) => {
  await throttle('register:' + req.ip, 12, 3600000);
  const email = emailAddress(req.body.email);
  assert(accountEmailMode(email), 503, demo() ? 'Real email is unavailable. Use a .test address for local demo, or ask an administrator to configure SMTP.' : 'Account email is temporarily unavailable.');
  const user = { _id: id(), name: string(req.body.name, 80), email, role: 'student', verified: false, status: 'active', password: await passwordHash(req.body.password), createdAt: now() };
  try { await db('users').insertOne(user); } catch (error) {
    if (!duplicate(error)) throw error;
    res.json({ message: 'Check your email or request a new verification link.' });
    return;
  }
  const onboarding = demo() && req.body.intent === 'instructor' ? random() : null;
  const plan = req.body.intent === 'instructor' ? nextInstructorPlan(req.body.next) : undefined;
  if (onboarding) res.cookie(onboardingCookie, onboarding, { ...cookie(), maxAge: 1800000 });
  const link = await deliver(user, 'verify', req.appOrigin, onboarding && hash(onboarding), plan);
  res.status(201).json({ message: 'Check your inbox for your EduNex verification email.', link });
});
auth.post('/login', async (req, res) => {
  const address = emailAddress(req.body.email);
  await throttle('login-ip:' + req.ip, 50, 900000);
  await throttle('login-email:' + address, 12, 900000);
  const password = req.body.password;
  assert(typeof password === 'string' && password.length <= 128, 400, 'Enter a valid password.');
  const user = await db('users').findOne({ email: address },{projection:CREDENTIAL_PROJECTION});
  const valid = await matches(password, user?.password ?? 'invalid-user:' + '00'.repeat(64));
  assert(user && valid && user.status === 'active' && (demo() || !user.demoAccount), 401, 'Email or password is incorrect.');
  assert(user.verified, 403, 'Verify your email before signing in.');
  const preference = req.body.workspace === undefined ? 'auto' : req.body.workspace;
  assert(['auto', 'student', 'instructor', 'admin'].includes(preference), 400, 'Choose a valid workspace.');
  const mayUseLinkedInstructor = demo() && ['student', 'instructor'].includes(user.role) && ['auto', 'instructor'].includes(preference);
  const instructor = mayUseLinkedInstructor ? await linkedInstructor(user._id) : null;
  const enabled = instructor && subscriptionDates(instructor.simulatedSubscription)?.expiresAt > now();
  const workspaceUser = enabled ? instructor : user;
  if (preference === 'instructor' && user.role === 'student') {
    assert(enabled, 403, 'No active instructor subscription is linked. Sign in as a student to open pricing or contact your admin.');
  }
  assert(preference === 'auto' || workspaceUser.role === preference, 403, 'Choose the workspace assigned to this account.');
  const oldToken = tokenFrom(req);
  if (oldToken) await db('sessions').deleteOne({ _id: hash(oldToken) });
  const token = random();
  await db('sessions').insertOne({ _id: hash(token), userId: workspaceUser._id, expiresAt: new Date(Date.now() + sessionAge) });
  res.cookie('edunex', token, { ...cookie(), maxAge: sessionAge }).json({ user: userView(workspaceUser) });
});
auth.post('/logout', async (req, res) => {
  const token = tokenFrom(req);
  if (token) await db('sessions').deleteOne({ _id: hash(token) });
  res.clearCookie('edunex', cookie()).json({ ok: true });
});
for (const purpose of ['verify', 'reset']) {
  auth.post('/request-' + purpose, async (req, res) => {
    const address = emailAddress(req.body.email);
    await throttle('email-ip:' + req.ip, 20, 3600000);
    await throttle('email-address:' + address, 4, 3600000);
    const user = await db('users').findOne({ email: address, status: 'active', demoSubscription: { $ne: true } },{projection:DELIVERY_PROJECTION});
    const mode = accountEmailMode(address);
    assert(mode, 503, demo() ? 'Real email is unavailable. Use a .test address for local demo, or ask an administrator to configure SMTP.' : 'Account email is temporarily unavailable.');
    let link;
    if (user && (purpose === 'reset' || !user.verified)) {
      const plan = purpose === 'verify' && req.body.intent === 'instructor' ? nextInstructorPlan(req.body.next) : undefined;
      try { link = await deliver(user, purpose, req.appOrigin, undefined, plan); }
      catch (error) { if (error.status !== 503) throw error; }
    }
    res.json({ message: 'If the address is eligible, a link will be sent.', link });
  });
  auth.post('/' + purpose, async (req, res) => {
    await throttle('token:' + req.ip, 30, 900000);
    const token = hash(string(req.body.token, 100));
    const password = purpose === 'reset' ? await passwordHash(req.body.password) : undefined;
    const record = await db('tokens').findOneAndDelete({ _id: token, purpose, expiresAt: { $gt: now() } });
    assert(record, 400, 'This link has expired or has already been used.');
    const proof = onboardingToken(req);
    const sameBrowser = purpose === 'verify' && demo() && !req.user && proof && record.onboardingHash === hash(proof);
    let verifiedOnboarding;
    if (sameBrowser) {
      verifiedOnboarding = await db('users').findOneAndUpdate(
        { _id: record.userId, status: 'active', role: 'student', verified: false },
        { $set: { verified: true } }, { returnDocument: 'after', projection: DIRECTORY_PROJECTION });
    }
    if (!verifiedOnboarding) await db('users').updateOne(
      { _id: record.userId, status: 'active' }, { $set: purpose === 'verify' ? { verified: true } : { password } });
    if (purpose === 'reset') {
      const workspaces = await db('users').find(linkedDemoFilter(record.userId), { projection: { _id: 1 } }).toArray();
      await db('sessions').deleteMany({ userId: { $in: [record.userId, ...workspaces.map(workspace => workspace._id)] } });
      await db('tokens').deleteMany({ userId: record.userId, purpose: 'reset' });
    }
    await audit(record.userId, 'account.' + purpose, record.userId);
    await notify(record.userId, purpose + ':' + token, purpose === 'verify' ? 'Your email address is verified.' : 'Your password was updated.');
    if (verifiedOnboarding) {
      const session = random();
      await db('sessions').insertOne({ _id: hash(session), userId: verifiedOnboarding._id, expiresAt: new Date(Date.now() + sessionAge) });
      return res.cookie('edunex', session, { ...cookie(), maxAge: sessionAge }).clearCookie(onboardingCookie, cookie())
        .json({ message: 'Email verified. Continue to your instructor plan.', user: userView(verifiedOnboarding) });
    }
    res.json({ message: purpose === 'verify' ? 'Email verified. You can now sign in.' : 'Password updated. You can now sign in.' });
  });
}
auth.patch('/profile', role(), async (req, res) => {
  const user = await db('users').findOneAndUpdate({ _id: req.user._id }, { $set: { name: string(req.body.name, 80) } }, { returnDocument: 'after',projection:DIRECTORY_PROJECTION });
  res.json({ user: userView(user) });
});
