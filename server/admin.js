import {authorizationFor,requirePermission} from './authorization/authorize.js';
import {DIRECTORY_PROJECTION} from './authorization/projections.js';
import { Router } from 'express';
import { assert, audit, demo, duplicate, id, now, string, notify, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { deliver, emailAddress, passwordHash, role, userView } from './auth.js';
import { enrollment } from './learning.js';
import {studioRecords} from './studio-records.js';
import { stripeCheckoutConfigured } from './payment-config.js';
import { tutorProviders } from './ai-providers.js';
import { courseRoutingReport } from './ai-course-router.js';
import { accountEmailMode, emailTestRecipient, sendAccountEmail, smtpConfigured } from './account-mail.js';
import { linkedDemoFilter, subscriptionDates, subscriptionHistory, subscriptionView } from './demo-subscriptions.js';
export const admin = Router();
admin.use(role('admin'));
admin.get('/demo-subscriptions', async (req, res) => {
  const page = Number(req.query.page ?? 1), size = 25;
  assert(Number.isSafeInteger(page) && page >= 1 && page <= 10000, 400, 'Enter a valid page.');
  const query = { demoSubscription: true, 'simulatedSubscription.createdAt': { $type: 'date' } };
  const [records, count] = await Promise.all([
    db('users').find(query, { projection: { name: 1, status: 1, simulatedSubscription: 1, demoSubscriptionHistory: 1, subscriptionLoginId: 1 } })
      .sort({ 'simulatedSubscription.createdAt': -1, _id: -1 }).skip((page - 1) * size).limit(size).toArray(),
    db('users').countDocuments(query),
  ]);
  const today = now();
  res.json({ items: records.flatMap(account => {
    const current = subscriptionView(account, today);
    if (!current) return [];
    return [{ ...current, history: subscriptionHistory(account, today) }];
  }), pages: Math.max(1, Math.ceil(count / size)) });
});

admin.post('/demo-subscriptions/:subscriptionId/assign', async (req, res) => {
  assert(demo(), 404, 'Demo subscription assignment is unavailable.');
  const email = emailAddress(req.body.email);
  const login = await db('users').findOne({ email, role: 'student', status: 'active', verified: true }, { projection: { _id: 1, name: 1 } });
  assert(login, 404, 'Select an existing verified student login.');
  const target = await db('users').findOne({ _id: string(req.params.subscriptionId, 60), demoSubscription: true, status: 'active',
    subscriptionLoginId: { $exists: false }, 'simulatedSubscription.adminTest': true });
  assert(target && subscriptionDates(target.simulatedSubscription)?.expiresAt > now(), 409, 'Select an active, unassigned admin test payment.');
  assert(!await db('users').findOne(linkedDemoFilter(login._id), { projection: {_id: 1} }), 409, 'This login already has an instructor workspace.');
  let updated;
  try {
    updated = await db('users').findOneAndUpdate({_id: target._id, subscriptionLoginId: { $exists: false }}, {
      $set: { subscriptionLoginId: login._id, name: login.name, 'simulatedSubscription.instructorName': login.name },
    }, {returnDocument: 'after'});
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
  assert(updated, 409, 'The payment or login has already been assigned.');
  await audit(req.user._id,'demo_subscription.assigned',target._id,{loginId:login._id});
  res.json(subscriptionView(updated));
});

admin.get('/subscription-overview', async (req, res) => {
  const accountScope = { role: 'instructor', ...(!demo() && { demoAccount: { $ne: true } }) };
  const [instructors, activeInstructors, subscriptions] = await Promise.all([
    db('users').countDocuments(accountScope),
    db('users').countDocuments({ ...accountScope, status: 'active' }),
    demo() ? db('users').aggregate([
      { $match: { ...accountScope, demoSubscription: true, $or: [{ subscriptionLoginId: { $type: 'string' } }, { 'simulatedSubscription.adminTest': { $ne: true } }],
        'simulatedSubscription.createdAt': { $type: 'date' }, 'simulatedSubscription.months': { $in: [1, 3, 6, 12] } } },
      { $facet: {
        active: [
          { $match: { status: 'active', 'simulatedSubscription.createdAt': { $lte: now() } } },
          { $match: { $expr: { $gt: [{ $dateAdd: { startDate: '$simulatedSubscription.createdAt', unit: 'month', amount: '$simulatedSubscription.months' } }, now()] } } },
          { $count: 'count' },
        ],
        payments: [
          { $project: { payment: { $concatArrays: [['$simulatedSubscription'], { $ifNull: ['$demoSubscriptionHistory', []] }] } } },
          { $unwind: '$payment' },
          { $match: { 'payment.currency': 'usd', 'payment.amountCents': { $type: 'number' }, 'payment.createdAt': { $type: 'date' } } },
          { $group: { _id: { $dateToString: { date: '$payment.createdAt', format: '%Y-%m' } }, amount: { $sum: '$payment.amountCents' }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
      } },
    ]).next() : null,
  ]);
  res.json({ instructors, activeInstructors, subscriptions });
});

admin.get('/overview', async (req, res) => {
  const [students, users, enrollments, completions, courses, activity, revenue, refunds, ai, settings, pendingDemoPayments, demoActivity, totalStudents, demoPaymentSummary, recentDemoPayments] = await Promise.all([
    db('users').countDocuments({ role: 'student', status: 'active', verified: true }),
    db('users').countDocuments(),
    db('enrollments').countDocuments({ status: 'active' }),
    db('enrollments').countDocuments({ status: 'active', finishedAt: { $exists: true } }),
    db('courses').aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).toArray(),
    db('activity').aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } }, { $group: { _id: '$type', count: { $sum: 1 } } }]).toArray(),
    db('orders').aggregate([{ $match: { status: 'paid' } }, { $group: { _id: '$currency', amount: { $sum: '$amount' } } }]).toArray(),
    db('orders').countDocuments({ status: 'paid', refundStatus: { $in: ['requested', 'submitted'] } }),
    db('tutor').aggregate([{ $group: { _id: '$provider', requests: { $sum: 1 }, tokens: { $sum: '$tokens' } } }]).toArray(),
    db('settings').findOne({ _id: 'platform' }),
    db('demoPayments').countDocuments({ status: 'pending' }),
    db('demoPayments').countDocuments({}),
    db('users').countDocuments({ role: 'student' }),
    db('demoPayments').aggregate([{$group:{_id:{status:'$status',currency:'$currency'},count:{$sum:1},amount:{$sum:'$amount'}}}]).toArray(),
    db('demoPayments').find({}, {projection:{studentName:1,studentEmail:1,courseTitle:1,amount:1,currency:1,status:1,completion:1,createdAt:1,completedAt:1}}).sort({createdAt:-1,_id:-1}).limit(5).toArray(),
  ]);
  const trendStart = new Date(Date.now() - 30 * 86400000);
  const trend = await db('enrollments').aggregate([
    { $project: { points: [{ type: 'Enrollment', at: '$createdAt' }, { type: 'Completion', at: '$finishedAt' }] } },
    { $unwind: '$points' }, { $match: { 'points.at': { $gte: trendStart } } },
    { $group: { _id: { date: { $dateToString: { date: '$points.at', format: '%Y-%m-%d' } }, type: '$points.type' }, count: { $sum: 1 } } },
    { $sort: { '_id.date': 1 } },
  ]).toArray();
  const monthStart=new Date(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth()-5,1));
  const [instructors, activeInstructors, revenueTrend, demoRevenueTrend] = await Promise.all([
    db('users').countDocuments({ role: 'instructor' }),
    db('users').countDocuments({ role: 'instructor', status: 'active' }),
    db('orders').aggregate([
      { $match: { status: 'paid', currency: 'usd', paidAt: { $gte: new Date(Date.now() - 185 * 86400000) } } },
      { $group: { _id: { $dateToString: { date: '$paidAt', format: '%Y-%m' } }, amount: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    db('demoPayments').aggregate([
      {$match:{status:'approved',currency:'usd'}},
      {$set:{paymentDate:{$ifNull:['$completedAt',{$ifNull:['$reviewedAt','$createdAt']}]}}},
      {$match:{paymentDate:{$gte:monthStart}}},
      {$group:{_id:{$dateToString:{date:'$paymentDate',format:'%Y-%m',timezone:'UTC'}},amount:{$sum:'$amount'}}},
      {$sort:{_id:1}},
    ]).toArray(),
  ]);
  res.json({ demoMode: demo(), instructors, activeInstructors, revenueTrend, demoRevenueTrend, students, totalStudents, users, enrollments, completions, courses, activity, revenue, refunds, ai, trend, pendingDemoPayments, demoActivity, demoPaymentSummary, recentDemoPayments, aiCostRates: settings?.aiCostRates || {}, aiLimit: settings?.aiLimit ?? (Number(process.env.AI_DAILY_LIMIT) || 20) });
});
admin.get('/learning-progress', studioRecords.learningProgress);
admin.get('/users', async (req, res) => {
  requirePermission(authorizationFor(req),'users.read');
  const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = q ? { $or: [{ name: new RegExp(escaped, 'i') }, { email: new RegExp(escaped, 'i') }] } : {};
  if (['student', 'instructor', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  res.json((await db('users').find(filter,{projection:DIRECTORY_PROJECTION}).sort({ createdAt: -1 }).limit(100).toArray()).map(userView));
});
admin.post('/users', async (req, res) => {
  assert(['student', 'instructor'].includes(req.body.role), 400, 'Choose a student or instructor account.');
  const user = { _id: id(), name: string(req.body.name, 80), email: emailAddress(req.body.email), role: req.body.role, status: 'active', verified: false, createdAt: now(), password: await passwordHash(req.body.password) };
  try { await db('users').insertOne(user); } catch (error) {
    if (!duplicate(error)) throw error;
    assert(false, 409, 'An account already uses this email.');
  }
  await audit(req.user._id, 'user.created', user._id, { role: user.role });
  let link, emailSent = false;
  try { link = await deliver(user, 'verify', req.appOrigin, undefined, undefined, user.role === 'student'); emailSent = accountEmailMode(user.email) === 'smtp'; } catch { /* account is recoverable through resend verification */ }
  res.status(201).json({ user: userView(user), link, emailSent });
});
admin.get('/certificates', studioRecords.certificates);
admin.post('/certificates/:code/revoke', studioRecords.revokeCertificate);
admin.patch('/users/:id', async (req, res) => {
  const { role: nextRole, status } = req.body;
  assert(['student', 'instructor'].includes(nextRole) && ['active', 'disabled'].includes(status), 400, 'Choose a supported role and status.');
  const user = await db('users').findOneAndUpdate({ _id: req.params.id, role: { $ne: 'admin' } }, {
    $set: { role: nextRole, status, ...(req.body.name === undefined ? {} : { name: string(req.body.name, 80) }) },
  }, { returnDocument: 'after',projection:DIRECTORY_PROJECTION });
  assert(user, 404, 'This user cannot be modified.');
  if (status === 'disabled') await db('sessions').deleteMany({ userId: user._id });
  await audit(req.user._id, 'user.updated', user._id, { role: nextRole, status });
  res.json(userView(user));
});
admin.patch('/access', async (req, res) => {
  const userId = string(req.body.userId, 60);
  const courseId = string(req.body.courseId, 60);
  const status = req.body.status;
  assert(['active', 'revoked'].includes(status), 400, 'Select an access decision.');
  const [user, course] = await Promise.all([db('users').findOne({ _id: userId, role: 'student' },{projection:{_id:1}}), db('courses').findOne({ _id: courseId })]);
  assert(user && course, 404, 'Student or course not found.');
  if (status === 'active') {
    assert(['published', 'unpublished', 'archived'].includes(course.status), 409, 'Publish this course before granting student access.');
    await enrollment(userId, courseId, 'admin');
  }
  const result = await db('enrollments').updateOne({ userId, courseId }, { $set: { status, accessUpdatedAt: now() } });
  assert(result.matchedCount, 404, 'Enrollment not found.');
  await audit(req.user._id, 'access.' + status, courseId, { userId });
  res.json({ ok: true });
});
admin.get('/ai-course-monitoring', async (req,res) => {
 res.set('Cache-Control','private, no-store');
 res.json(await courseRoutingReport(tutorProviders()));
});
admin.get('/configuration', async (req, res) => res.json({
  aiProvider: (await db('settings').findOne({ _id: 'platform' }, { projection: { aiProvider: 1 } }))?.aiProvider || '',
  stripe: stripeCheckoutConfigured(),
  mail: smtpConfigured(), mailTest: Boolean(emailTestRecipient()), openAI: Boolean(process.env.OPENAI_API_KEY?.trim()), claude: Boolean(process.env.ANTHROPIC_API_KEY?.trim()), groq: Boolean(process.env.GROQ_API_KEY?.trim()),
  secure: process.env.NODE_ENV === 'production', demo: demo(),
}));
admin.post('/configuration/email-test', async (req, res) => {
  await throttle('smtp-test:' + req.user._id, 3, 3600000);
  const to = emailTestRecipient();
  assert(to, 503, 'Set SMTP_TEST_TO to your test inbox in the server configuration.');
  await sendAccountEmail({ to, subject: 'EduNex SMTP delivery test',
    text: 'Your SMTP server accepted this EduNex test email. Instructor and student verification and password reset use the same transport.' });
  res.json({ message: 'SMTP accepted the test email. Check the test inbox and spam folder.' });
});

admin.patch('/settings', async (req, res) => {
  const { aiLimit, aiProvider, aiCostRates } = req.body;
  assert(aiProvider === undefined || ['', 'openai', 'anthropic', 'groq'].includes(aiProvider), 400, 'Choose a supported default provider.');
  if (aiCostRates !== undefined) {
    assert(aiCostRates && typeof aiCostRates === 'object' && !Array.isArray(aiCostRates) && Object.entries(aiCostRates).every(([provider, rate]) => ['openai','anthropic','groq'].includes(provider) && typeof rate === 'number' && Number.isFinite(rate) && rate >= 0 && rate <= 1000), 400, 'Enter a cost per million tokens from 0 to 1000 USD.');
  }
  const settings = { aiLimit, ...(aiProvider !== undefined && { aiProvider }), ...(aiCostRates !== undefined && { aiCostRates }) };
  assert(Number.isInteger(aiLimit) && aiLimit >= 0 && aiLimit <= 1000, 400, 'Enter a daily limit from 0 to 1000.');
  await db('settings').updateOne({ _id: 'platform' }, { $set: settings }, { upsert: true });
  await audit(req.user._id, 'settings.updated', 'platform', settings);
  res.json({ aiLimit });
});
admin.get('/audit', async (req, res) => res.json(await db('audit').find({}).sort({ createdAt: -1 }).limit(100).toArray()));
admin.post('/announcements', async (req, res) => {
  const text = string(req.body.message, 500);
  const _id = id();
  await db('announcements').insertOne({ _id, text, createdAt: now() });
  await audit(req.user._id, 'announcement.created', _id);
  res.status(201).json({ _id, text });
});
