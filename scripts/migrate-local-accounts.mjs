import mongoose from 'mongoose';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { subscriptionDates } from '../server/demo-subscriptions.js';

const testAddress = /(?:\.(?:test|invalid|example|localhost)|@example\.(?:com|org|net))$/i;
const authHash = /^[A-Za-z0-9_-]{43}:[a-f0-9]{128}$/;
const migration = 'localhost-account-migration';
const eligibleIdentity = { role: { $in: ['student', 'instructor'] }, status: 'active', verified: true, demoAccount: { $ne: true } };
const normalize = value => String(value ?? '').trim().toLowerCase();

export async function migrateLocalAccounts(source, target, { apply = false } = {}) {
  if (source === target || (source.client === target.client && source.databaseName === target.databaseName)) {
    throw new Error('Source and destination must be different databases.');
  }
  const users = target.collection('users');
  const enrollments = target.collection('enrollments');
  const courses = target.collection('courses');
  const summary = {
    mode: apply ? 'apply' : 'dry run', newStudents: 0, newInstructors: 0, matchedAccounts: 0,
    existingAccountConflicts: 0, skippedTestOrInvalidAccounts: 0, simulatedInstructors: 0,
    eligibleEnrollments: 0, existingEnrollments: 0, skippedSimulationOrPayment: 0,
    missingOrChangedCourse: 0, instructorAssignmentsForReview: 0, pendingVerification: 0,
  };
  const joins = new Map();
  const sourceUsers = source.collection('users');
  const [simulatedInstructors, pendingVerification] = await Promise.all([
    sourceUsers.countDocuments({ role: 'instructor', demoSubscription: true }),
    sourceUsers.countDocuments({ role: 'student', status: 'active', verified: { $ne: true }, demoAccount: { $ne: true } }),
  ]);
  Object.assign(summary, { simulatedInstructors, pendingVerification });
  for await (const local of sourceUsers.find(eligibleIdentity, {
    projection: { email: 1, role: 1, name: 1, password: 1, createdAt: 1 },
  })) {
    const email = normalize(local.email);
    if (!email || testAddress.test(email) || !authHash.test(local.password ?? '')) {
      summary.skippedTestOrInvalidAccounts++;
      continue;
    }
    const existing = await users.findOne({ email }, { projection: { role: 1, status: 1, verified: 1, demoAccount: 1 } });
    if (existing && !(existing.role === local.role && existing.status === 'active' && existing.verified && !existing.demoAccount)) {
      summary.existingAccountConflicts++;
      continue;
    }
    const userId = existing?._id ?? randomUUID();
    if (existing) summary.matchedAccounts++;
    else {
      summary[local.role === 'student' ? 'newStudents' : 'newInstructors']++;
      if (apply) await users.insertOne({
        _id: userId, email, role: local.role, name: local.name, password: local.password,
        verified: true, status: 'active', createdAt: local.createdAt ?? new Date(),
      });
    }
    joins.set(local._id, { userId, role: local.role });
  }

  for await (const course of source.collection('courses').find({ status: 'published', tenantId: { $exists: false } },
    { projection: { ownerId: 1, instructorId: 1 } })) {
    const owner = joins.get(course.instructorId ?? course.ownerId);
    if (owner?.role === 'instructor' && !await courses.findOne({
      _id: course._id, status: 'published', demoOnly: { $ne: true }, tenantId: { $exists: false },
      $or: [{ instructorId: owner.userId }, { ownerId: owner.userId, instructorId: { $exists: false } }],
    }, { projection: { _id: 1 } })) summary.instructorAssignmentsForReview++;
  }

  for await (const record of source.collection('enrollments').find({ status: 'active', tenantId: { $exists: false } })) {
    const learner = joins.get(record.userId);
    if (learner?.role !== 'student') continue;
    if (!['free', 'admin'].includes(record.source)) {
      summary.skippedSimulationOrPayment++;
      continue;
    }
    const [local, live] = await Promise.all([
      source.collection('courses').findOne({ _id: record.courseId, status: 'published', tenantId: { $exists: false }, demoOnly: { $ne: true } }, { projection: { title: 1 } }),
      courses.findOne({ _id: record.courseId, status: 'published', tenantId: { $exists: false }, demoOnly: { $ne: true } },
        { projection: { title: 1, price: 1, 'sections.lessons._id': 1 } }),
    ]);
    if (!local || !live || normalize(live.title) !== normalize(local.title) || (record.source === 'free' && live.price !== 0)) {
      summary.missingOrChangedCourse++;
      continue;
    }
    const key = { userId: learner.userId, courseId: live._id };
    if (await enrollments.findOne(key, { projection: { _id: 1 } })) {
      summary.existingEnrollments++;
      continue;
    }
    summary.eligibleEnrollments++;
    if (!apply) continue;
    const validLessons = new Set(live.sections.flatMap(section => section.lessons.map(lesson => lesson._id)));
    const completed = (record.completed || []).filter(lesson => validLessons.has(lesson));
    const transferId = createHash('sha256').update(JSON.stringify([migration, learner.userId, live._id])).digest('hex');
    const details = {
      _id: transferId, status: 'active', source: record.source, completed: [...new Set(completed)], attempts: [],
      createdAt: record.createdAt ?? new Date(), ...(validLessons.has(record.lastLessonId) && { lastLessonId: record.lastLessonId }),
      ...(record.lastAt && { lastAt: record.lastAt }),
    };
    const auditId = migration + ':' + transferId;
    await target.collection('audit').updateOne({ _id: auditId }, { $setOnInsert: {
      action: 'enrollment.imported', target: transferId, detail: { ...key, source: record.source }, createdAt: new Date(),
    } }, { upsert: true });
    await enrollments.updateOne(key, { $setOnInsert: details }, { upsert: true });
  }
  return summary;
}

export async function migrateDemoAccount(source, target, { email, workspace, apply = false, at = new Date() }) {
  if (source === target || (source.client === target.client && source.databaseName === target.databaseName)) {
    throw new Error('Source and destination must be different databases.');
  }
  const address = normalize(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || testAddress.test(address)) {
    throw new Error('Choose a non-seeded localhost account with a real email address.');
  }
  if (!['student', 'instructor'].includes(workspace)) {
    throw new Error('Choose student or instructor as the Demo workspace.');
  }
  const localUsers = source.collection('users');
  const localDemo = await source.collection('demoStudentAccounts').findOne(
    { email: address, password: { $type: 'string' } },
    { projection: { workspace: 1, name: 1, password: 1, createdAt: 1 } },
  );
  const local = localDemo || await localUsers.findOne({ ...eligibleIdentity, email: address }, {
    projection: { role: 1, name: 1, password: 1, createdAt: 1 },
  });
  if (!local || !authHash.test(local.password ?? '')) {
    return { mode: apply ? 'apply' : 'dry run', workspace, status: 'No verified localhost credentials found' };
  }
  let name = local.name;
  if (localDemo && (localDemo.workspace ?? 'student') !== workspace) {
    return { mode: apply ? 'apply' : 'dry run', workspace, status: 'Choose the workspace assigned to this localhost Demo account' };
  }
  if (!localDemo && workspace === 'student' && local.role !== 'student') {
    return { mode: apply ? 'apply' : 'dry run', workspace, status: 'This localhost login has no student workspace' };
  }
  if (!localDemo && workspace === 'instructor' && local.role !== 'instructor') {
    const linked = await localUsers.find({
      role: 'instructor', status: 'active', demoSubscription: true, 'simulatedSubscription.adminTest': { $ne: true },
      $or: [{ subscriptionLoginId: local._id }, { 'simulatedSubscription.sourceAccountId': local._id }],
    }, { projection: { name: 1, simulatedSubscription: 1 } }).sort({ 'simulatedSubscription.createdAt': -1, _id: 1 }).toArray();
    const instructor = linked.find(({ simulatedSubscription }) => {
      const dates = subscriptionDates(simulatedSubscription);
      return dates && dates.startsAt <= at && dates.expiresAt > at;
    });
    if (!instructor) {
      return { mode: apply ? 'apply' : 'dry run', workspace, status: 'No active linked Demo Instructor profile' };
    }
    name = instructor.name;
  }
  const accounts = target.collection('demoStudentAccounts');
  const summary = { mode: apply ? 'apply' : 'dry run', workspace };
  const existing = await accounts.findOne({ email: address }, { projection: { workspace: 1, importedLocalAccountId: 1, password: 1 } });
  if (existing) {
    const alreadyImported = existing.importedLocalAccountId === local._id && existing.workspace === workspace;
    return { ...summary, status: alreadyImported ? 'Already imported' : 'Hosted Demo email already registered; review existing account',
      localPasswordMatchesHosted: existing.password === local.password };
  }
  if (!apply) return { ...summary, status: 'Ready to import' };

  const account = {
    _id: randomUUID(), email: address, name, workspace, password: local.password,
    createdAt: local.createdAt ?? new Date(), importedLocalAccountId: local._id,
  };
  const result = await accounts.updateOne({ email: address }, { $setOnInsert: account }, { upsert: true });
  return { ...summary, status: result.upsertedCount === 1 ? 'Imported' : 'Hosted Demo email already registered; review existing account' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const local = mongoose.createConnection();
  const live = mongoose.createConnection();
  try {
    const localUrl = process.env.EDUNEX_LOCAL_MONGO_URL || 'mongodb://127.0.0.1:27017/edunex';
    const liveUrl = process.env.EDUNEX_LIVE_MONGO_URL;
    if (!/^mongodb:\/\/(?:localhost|127\.0\.0\.1):\d+\/[\w-]+$/.test(localUrl)) {
      throw new Error('Set a localhost MongoDB source with an explicit database name.');
    }
    if (!liveUrl?.startsWith('mongodb+srv://') || !new URL(liveUrl).pathname.slice(1) || /(?:tls|ssl)=false/i.test(liveUrl)) {
      throw new Error('Set EDUNEX_LIVE_MONGO_URL to the verified Vercel Atlas destination with an explicit database name and TLS.');
    }
    await Promise.all([local.openUri(localUrl, { serverSelectionTimeoutMS: 5000 }),
      live.openUri(liveUrl, { serverSelectionTimeoutMS: 5000, tls: true })]);
    const apply = process.argv.includes('--apply');
    const demoEmail = process.argv.find(arg => arg.startsWith('--demo-email='))?.slice('--demo-email='.length);
    const workspace = process.argv.find(arg => arg.startsWith('--demo-workspace='))?.slice('--demo-workspace='.length);
    if ((demoEmail === undefined) !== (workspace === undefined)) {
      throw new Error('Provide both --demo-email and --demo-workspace for a hosted Demo import.');
    }
    const result = demoEmail === undefined
      ? await migrateLocalAccounts(local.db, live.db, { apply })
      : await migrateDemoAccount(local.db, live.db, { email: demoEmail, workspace, apply });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    const safe = error.constructor === Error ? error.message : error.name;
    console.error('Migration stopped:', safe);
    process.exitCode = 1;
  } finally {
    await Promise.allSettled([local.close(), live.close()]);
  }
}
