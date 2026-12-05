import {legacyRoleAllowed} from './authorization/registry.js';
import {IDENTITY_PROJECTION,CREDENTIAL_PROJECTION,DELIVERY_PROJECTION,DIRECTORY_PROJECTION} from './authorization/projections.js';
import { Router } from 'express';
import { instructorPlans } from '../shared/subscription-plans.js';
import { subscriptionDates, subscriptionView, linkedDemoFilter, subscriptionHistory } from './demo-subscriptions.js';
import { randomBytes, randomInt, scrypt, timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { accountEmailMode, sendAccountEmail, smtpReady } from './account-mail.js';
import { assert, audit, db, demo, duplicate, id, notify, now, origin, string, throttle } from './db.js';
const derive = promisify(scrypt);
const hash = value => createHash('sha256').update(value).digest('hex');
const random = () => randomBytes(32).toString('base64url');
const codeDigest = (email, code) => hash('account-code:' + email + ':' + code);
export function accountCodeSecret() {
  if (process.env.ACCOUNT_CODE_SECRET) return process.env.ACCOUNT_CODE_SECRET;
  try { return decodeURIComponent(new URL(process.env.SMTP_URL).password); }
  catch { return ''; }
}
export const shortCodeDigest = (secret, purpose, email, code) => createHmac('sha256', secret)
  .update(JSON.stringify(['edunex-account-code-v2', purpose, email, code])).digest('hex');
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
export async function matches(value, stored) {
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

export async function deliver(user, purpose, appOrigin = origin(), onboardingHash, instructorPlan, studentSignIn = false, choosePassword = false) {
  const mode = accountEmailMode(user.email);
  assert(mode, 503, 'Real email is unavailable. In local demo mode, use an address ending in .test.');
  const token = random();
  const tokenId = hash(token);
  const activationLink = mode === 'smtp' && purpose === 'verify' && (studentSignIn || user.role === 'instructor');
  const activationRole = user.role === 'instructor' ? 'instructor' : 'student';
  const secret = mode === 'smtp' ? accountCodeSecret() : '';
  const code = mode !== 'smtp' || activationLink ? null : secret ? String(randomInt(1000000)).padStart(6, '0') : randomBytes(10).toString('hex').toUpperCase();
  const codeHash = code && (secret ? shortCodeDigest(secret, purpose, user.email, code) : codeDigest(user.email, code));
  await db('tokens').insertOne({ _id: tokenId, userId: user._id, purpose, expiresAt: new Date(Date.now() + 1800000),
    ...(codeHash && { codeHash }),
    ...(onboardingHash && { onboardingHash }), ...(studentSignIn && { studentSignIn: true }), ...(activationLink && { activationLink: true, activationRole, ...(choosePassword && { choosePassword: true }) }) });
  const params = new URLSearchParams({ token });
  if (purpose === 'verify' && instructorPlan) {
    params.set('intent', 'instructor');
    params.set('next', instructorPlan);
  }
  const link = appOrigin + '/account/' + purpose + '?' + params;
  if (mode === 'demo') return link;
  const subject = activationLink ? 'Verify your EduNex ' + activationRole + ' account' : purpose === 'verify' ? 'Verify your EduNex account' : 'Reset your EduNex password';
  const label = activationLink ? 'Verify email' : purpose === 'verify' ? 'Verify email' : 'Reset password';
  const codeLabel = purpose === 'verify' ? 'Verification code' : 'Password reset code';
  const displayCode = code ? (secret ? code : code.match(/.{4}/g).join(' ')) : '';
  const expiry = (activationLink ? 'This link expires in 30 minutes and can be used once.' :
    'Your code and link expire in 30 minutes and can be used once.') + ' If you did not request this, ignore this email.';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(appOrigin).hostname);
  const instructions = choosePassword ? 'Select Verify email, then choose a password to finish setting up your student account.' :
    activationLink && !demo() && onboardingHash ? 'Select Verify email in the browser you used to sign up. On another device, enter your EduNex password to finish.' :
    activationLink ? 'Select Verify email to return to EduNex, then select Create ' + activationRole + ' account to finish.' :
    purpose === 'verify' ? 'Enter this code on the EduNex verification screen.' :
    'Paste this code into the Password reset code field in EduNex, then choose a new password.';
  const href = link.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const button = local && !activationLink ? '' : '<p><a href="' + href + '" style="display:inline-block;padding:12px 24px;background-color:#194397;border-radius:8px;color:#ffffff;text-decoration:none;font-weight:bold">' + label + '</a></p>';
  const codeBlock = displayCode ? '<p>' + codeLabel + '<br><strong style="font:700 20px monospace">' + displayCode + '</strong></p>' : '';
  const html = '<div style="font:16px Arial,sans-serif;line-height:1.5;color:#182542"><p>' + subject + '</p>' +
    '<p>' + instructions + '</p>' + (activationLink ? button + codeBlock : codeBlock + button) + '<p>' + expiry + '</p></div>';
  const text = [subject, ...(displayCode ? [codeLabel + ': ' + displayCode] : []), instructions,
    (local && !activationLink ? 'On the computer running EduNex, you can also open this link:\n' : label + ':\n') + link, expiry].join('\n\n');
  try {
    await sendAccountEmail({ to: user.email, subject, text, html });
  } catch (error) {
    await db('tokens').deleteOne({ _id: tokenId });
    throw error;
  }
}
export const auth = Router();
auth.get('/email-status', async (req, res) => {
  await throttle('account-mail-status:' + req.ip, 3, 60000);
  const ready = await smtpReady();
  res.status(ready ? 200 : 503).json({ ready });
});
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
  await throttle('register:' + req.ip, 12, 3600000, 'Too many signup attempts. If you already registered, use Resend verification or sign in.');
  const email = emailAddress(req.body.email);
  assert(accountEmailMode(email), 503, demo() ? 'Real email is unavailable. Use a .test address for local demo, or ask an administrator to configure SMTP.' : 'Account email is temporarily unavailable.');
  const studentSignIn = req.body.intent !== 'instructor';
  const user = { _id: id(), name: string(req.body.name, 80), email, role: 'student', verified: false, status: 'active',
    ...(studentSignIn && { selfRegisteredStudent: true }), password: await passwordHash(req.body.password), createdAt: now() };
  let pending = user;
  let status = 201;
  let resumeSignup = false;
  try { await db('users').insertOne(user); } catch (error) {
    if (!duplicate(error)) throw error;
    pending = await db('users').findOne({ email, status: 'active', demoSubscription: { $ne: true } }, { projection: CREDENTIAL_PROJECTION });
    const valid = await matches(req.body.password, pending?.password ?? 'invalid-user:' + '00'.repeat(64));
    resumeSignup = !valid && studentSignIn && pending?.role === 'student' && pending.verified === false &&
      (demo() || !pending.demoAccount) && accountEmailMode(email) === 'smtp';
    if (!pending || (!valid && !resumeSignup) || (!demo() && pending.demoAccount)) {
      return res.json({ recoveryAvailable: true, message: 'Signup could not continue with these details. If you already registered, sign in, use Forgot password, or resend verification for a pending signup.' });
    }
    if (pending.verified) return res.json({ alreadyVerified: true, message: 'Your email is already verified. Sign in to continue.' });
    await throttle('email-address:verify:' + email, 4, 3600000, 'Too many email requests. If you received a verification link, use the latest one.');
    status = 200;
  }
  const plan = req.body.intent === 'instructor' ? nextInstructorPlan(req.body.next) : undefined;
  const activateStudent = pending.role === 'student' && (studentSignIn || !demo());
  const activationEmail = accountEmailMode(email) === 'smtp' && (activateStudent || pending.role === 'instructor');
  const onboarding = !resumeSignup && (activationEmail || (demo() && plan)) ? random() : null;
  const link = await deliver(pending, 'verify', req.appOrigin, onboarding && hash(onboarding), plan, activateStudent, resumeSignup);
  if (onboarding) res.cookie(onboardingCookie, onboarding, { ...cookie(), maxAge: 1800000 });
  res.status(status).json({ message: link ? 'Open the local verification link below.' : activationEmail
    ? !demo() ? 'Check your inbox for the EduNex verification email. Open it to finish creating your account.'
      : 'Check your email and select Verify email. Then select Create ' + pending.role + ' account again to finish.' : 'Check your inbox for your EduNex verification code.', link,
    ...(!link && !activationEmail && { codeAvailable: true }), ...(activationEmail && { activationEmailSent: true }) });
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
  if (!user.verified) return res.status(403).json({ code: 'email_verification_required', error: 'Verify your email before signing in.' });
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
auth.post('/verification-account', async (req, res) => {
  await throttle('verification-account:' + req.ip, 40, 900000);
  if (req.user) return res.json({});
  const key = hash(string(req.body.token, 100));
  const record = await db('tokens').findOne({ _id: key, purpose: 'verify', expiresAt: { $gt: now() } });
  if (!record) return res.json({});
  const activationRole = record.activationLink ? record.activationRole ?? 'student' : null;
  const roles = record.studentSignIn ? ['student', 'instructor', 'admin'] : ['instructor', 'admin'];
  const account = await db('users').findOne({ _id: record.userId, role: activationRole ?? { $in: roles }, status: 'active', verified: false },
    { projection: { _id: 0, email: 1, role: 1 } });
  if (!account) return res.json({});
  const proof = onboardingToken(req);
  const sameBrowser = proof && record.onboardingHash === hash(proof);
  res.json({ email: account.email, ...(activationRole && { activationRole }),
    ...(record.choosePassword && { choosePassword: true }),
    ...(!demo() && activationRole && sameBrowser && !record.choosePassword && { activateOnOpen: true }),
    passwordRequired: activationRole ? !sameBrowser : account.role !== 'student' });
});

for (const purpose of ['verify', 'reset']) {
  auth.post('/request-' + purpose, async (req, res) => {
    const address = emailAddress(req.body.email);
    await throttle('email-ip:' + req.ip, 20, 3600000, 'Too many email requests.');
    const message = purpose === 'reset'
      ? 'Too many password reset requests. Use your latest code if it is still valid.'
      : 'Too many verification requests. Use your latest link if it is still valid.';
    await throttle('email-address:' + purpose + ':' + address, 4, 3600000, message);
    const user = await db('users').findOne({ email: address, status: 'active', demoSubscription: { $ne: true }, ...(!demo() && { demoAccount: { $ne: true } }) },{projection:DELIVERY_PROJECTION});
    const mode = accountEmailMode(address);
    assert(mode, 503, demo() ? 'Real email is unavailable. Use a .test address for local demo, or ask an administrator to configure SMTP.' : 'Account email is temporarily unavailable.');
    let link;
    const reference = randomBytes(12).toString('hex');
    let outcome = 'no_eligible_account';
    if (user && (purpose === 'reset' ? user.verified : !user.verified)) {
      const plan = purpose === 'verify' && req.body.intent === 'instructor' ? nextInstructorPlan(req.body.next) : undefined;
      try {
        const studentLink = purpose === 'verify' && !plan && user.role === 'student' &&
          (!demo() || user.selfRegisteredStudent === true);
        link = await deliver(user, purpose, req.appOrigin, undefined, plan, studentLink, studentLink && mode === 'smtp');
        outcome = mode === 'smtp' ? 'accepted_by_smtp' : 'local_link';
      } catch (error) {
        if (error.status !== 503) throw error;
        outcome = error.mailFailure || 'delivery_failed';
      }
    }
    if (mode === 'smtp') console.info(JSON.stringify({ event: 'account_mail_request', reference, purpose, outcome }));
    res.json({ message: mode === 'smtp' ? purpose === 'verify' ? 'If this account needs verification, you will receive an email with the next step. Check Inbox and Spam.' : 'If the account is active, a reset code will arrive by email. If you are still signing up, resend verification instead.' : 'If the address is eligible, a link will be sent.',
      link, ...(mode === 'smtp' && { codeAvailable: true, reference }) });
  });
  auth.post('/' + purpose, async (req, res) => {
    await throttle('token:' + req.ip, 30, 900000);
    const usingCode = req.body.code !== undefined;
    const codeEmail = usingCode ? emailAddress(req.body.email) : '';
    let credential;
    if (usingCode) {
      const code = string(req.body.code, 80).replace(/[\s-]/g, '').toUpperCase();
      const short = /^\d{6}$/.test(code);
      assert(short || /^[A-F0-9]{20}$/.test(code), 400, 'Enter the code from your latest EduNex email.');
      await throttle('account-code:' + purpose + ':' + codeEmail, 5, 900000, 'Too many code attempts. Wait before trying again.');
      const secret = short ? accountCodeSecret() : '';
      assert(!short || secret, 400, 'Request a new code and use the latest EduNex email.');
      credential = { codeHash: short ? shortCodeDigest(secret, purpose, codeEmail, code) : codeDigest(codeEmail, code) };
    } else {
      credential = { _id: hash(string(req.body.token, 100)) };
    }
    const password = purpose === 'reset' ? await passwordHash(req.body.password) : undefined;
    const tokenFilter = { ...credential, purpose, expiresAt: { $gt: now() } };
    const invalidToken = usingCode ? 'This code is incorrect, expired, or already used. Check the latest email or request a new code.' : 'This link has expired or has already been used.';
    const proof = onboardingToken(req);
    const pendingLink = purpose === 'verify' && !usingCode ? await db('tokens').findOne(tokenFilter) : null;
    if (pendingLink?.activationLink) assert(!req.user, 409, 'Sign out before activating another EduNex account.');
    const newStudentPassword = pendingLink?.choosePassword ? await passwordHash(req.body.password) : undefined;
    const activationEmail = newStudentPassword ? emailAddress(req.body.email || req.body.confirmEmail) : undefined;
    if (pendingLink?.activationLink && !newStudentPassword) {
      const matchesBrowser = proof && pendingLink.onboardingHash === hash(proof);
      assert(matchesBrowser || (typeof req.body.password === 'string' && req.body.password), 400,
        'Enter your EduNex password to finish creating this account.');
      if (!req.body.password) tokenFilter.onboardingHash = pendingLink.onboardingHash;
    }
    let signInAccount;
    if (purpose === 'verify' && !req.user && req.body.password && !newStudentPassword) {
      assert(typeof req.body.password === 'string' && req.body.password.length <= 128, 400, 'Enter a valid password.');
      const pending = pendingLink || await db('tokens').findOne(tokenFilter, { projection: { userId: 1 } });
      assert(pending, 400, invalidToken);
      await throttle('verify-password:' + pending.userId, 8, 900000, 'Too many attempts. Wait before trying again.');
      signInAccount = await db('users').findOne(
        { _id: pending.userId, status: 'active', verified: false,
          role: pendingLink?.activationLink ? pendingLink.activationRole ?? 'student' : { $in: ['student', 'instructor', 'admin'] },
          ...(!demo() && { demoAccount: { $ne: true } }),
          ...(pendingLink?.activationLink ? { email: emailAddress(req.body.email || req.body.confirmEmail) } : codeEmail && { email: codeEmail }) },
        { projection: CREDENTIAL_PROJECTION });
      assert(signInAccount && await matches(req.body.password, signInAccount.password), 401, 'The account password is incorrect.');
      tokenFilter._id = pending._id;
    }
    const record = await db('tokens').findOneAndDelete({ ...tokenFilter, expiresAt: { $gt: now() } });
    assert(record, 400, invalidToken);
    const sameBrowser = purpose === 'verify' && (record.activationLink || demo()) && !req.user && proof && record.onboardingHash === hash(proof);
    const confirmedEmail = codeEmail || (typeof req.body.confirmEmail === 'string' ? req.body.confirmEmail : '');
    const confirmedStudent = purpose === 'verify' && !req.user && record.studentSignIn === true && confirmedEmail;
    let verifiedSessionUser;
    if (newStudentPassword) {
      verifiedSessionUser = await db('users').findOneAndUpdate(
        { _id: record.userId, email: activationEmail, role: 'student', status: 'active', verified: false,
          ...(!demo() && { demoAccount: { $ne: true } }) },
        { $set: { password: newStudentPassword, verified: true } }, { returnDocument: 'after', projection: DIRECTORY_PROJECTION });
      assert(verifiedSessionUser, 409, 'This signup is unavailable. If your account is active, sign in or reset your password.');
    } else if (signInAccount || sameBrowser || confirmedStudent) {
      verifiedSessionUser = await db('users').findOneAndUpdate(
        { _id: record.userId, status: 'active', role: signInAccount?.role ?? record.activationRole ?? 'student', verified: false,
          ...(signInAccount ? { password: signInAccount.password, email: signInAccount.email } : !sameBrowser && { email: confirmedEmail }) },
        { $set: { verified: true } }, { returnDocument: 'after', projection: DIRECTORY_PROJECTION });
      if (signInAccount) assert(verifiedSessionUser, 409, 'The account changed. Request a new verification code.');
    }
    let verifiedUser = verifiedSessionUser;
    let resetUser;
    if (purpose === 'verify' && !verifiedUser) {
      verifiedUser = await db('users').findOneAndUpdate(
        { _id: record.userId, status: 'active', verified: { $ne: true } },
        { $set: { verified: true } }, { returnDocument: 'after', projection: DIRECTORY_PROJECTION });
    }
    if (purpose === 'reset') {
      resetUser = await db('users').findOneAndUpdate(
        { _id: record.userId, status: 'active', verified: true, ...(!demo() && { demoAccount: { $ne: true } }) }, { $set: { password } },
        { returnDocument: 'after', projection: { _id: 1 } });
      assert(resetUser, 400, 'This account is unavailable.');
      const workspaces = await db('users').find(linkedDemoFilter(record.userId), { projection: { _id: 1 } }).toArray();
      await db('sessions').deleteMany({ userId: { $in: [record.userId, ...workspaces.map(workspace => workspace._id)] } });
      await db('tokens').deleteMany({ userId: record.userId, purpose: 'reset' });
      await db('tokens').updateMany({ userId: record.userId, purpose: 'verify', activationLink: true }, { $unset: { onboardingHash: '' } });
    }
    await audit(record.userId, 'account.' + purpose, record.userId);
    await notify(record.userId, purpose + ':' + record._id, purpose === 'verify' ? 'Your email address is verified.' : 'Your password was updated.');
    if ((verifiedUser?.role === 'student' || verifiedUser?.role === 'instructor') && accountEmailMode(verifiedUser.email) === 'smtp') {
      try {
        await sendAccountEmail({
          to: verifiedUser.email,
          subject: 'Your EduNex account is ready',
          text: 'Your EduNex account was created successfully. Your email is verified.\n\nOpen EduNex: ' + origin(),
        });
      } catch (error) {
        if (error.status !== 503) throw error;
      }
    }
    if (verifiedSessionUser) {
      const session = random();
      await db('sessions').insertOne({ _id: hash(session), userId: verifiedSessionUser._id, expiresAt: new Date(Date.now() + sessionAge) });
      return res.cookie('edunex', session, { ...cookie(), maxAge: sessionAge }).clearCookie(onboardingCookie, cookie())
        .json({ message: sameBrowser && !record.activationLink && verifiedSessionUser.role === 'student' ? 'Email verified. Continue to your instructor plan.' : 'Email verified. You are signed in.', user: userView(verifiedSessionUser) });
    }
    if (resetUser) {
      const signedOut = req.user?._id === resetUser._id;
      if (signedOut) res.clearCookie('edunex', cookie());
      return res.json({ signedOut, message: 'Password updated. Sign in with your new password.' });
    }
    res.json({ message: 'Email verified. You can now sign in.' });
  });
}
auth.patch('/profile', role(), async (req, res) => {
  const user = await db('users').findOneAndUpdate({ _id: req.user._id }, { $set: { name: string(req.body.name, 80) } }, { returnDocument: 'after',projection:DIRECTORY_PROJECTION });
  res.json({ user: userView(user) });
});
