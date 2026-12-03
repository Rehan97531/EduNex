import { accountEmailMode, sendAccountEmail, smtpConfigured } from './account-mail.js';
import { activeEnrollment, db, demo, duplicate, now, origin } from './db.js';
import { liveKitAddress, liveKitConfigured } from './livekit-service.js';
import { classroomProvider, classroomProviderReady, jitsiMeetingUrl } from './classroom-provider.js';

const minute = 60000;
const queue = () => db('liveClassEmailJobs');

function publicUrl(value, protocol) {
  try {
    const url = new URL(value);
    return url.protocol === protocol && url.hostname.includes('.') &&
      !['localhost', '127.0.0.1', '0.0.0.0'].includes(url.hostname) &&
      !/^127\./.test(url.hostname) && !url.hostname.endsWith('.localhost') &&
      url.pathname === '/' && !url.username && !url.password && !url.search && !url.hash ? url.origin : null;
  } catch { return null; }
}

export function liveClassEmailOrigin() {
  if (classroomProvider() !== 'livekit' || process.env.LIVE_CLASS_EMAIL_NOTIFICATIONS === 'false' || !smtpConfigured() || !liveKitConfigured() ||
      !publicUrl(liveKitAddress()?.serverUrl, 'wss:')) return null;
  return publicUrl(origin(), 'https:');
}

export const jitsiEmailsEnabled = () => process.env.LIVE_CLASS_EMAIL_NOTIFICATIONS !== 'false' && classroomProviderReady('jitsi') && smtpConfigured();

export async function queueLiveClassEmail(record, userId, update) {
  const jitsi = Boolean(jitsiMeetingUrl(record));
  const _id = record._id + ':' + userId + (jitsi ? ':' + update.createdAt.toISOString() : '');
  const deadline = jitsi ? new Date(+record.startsAt + record.durationMinutes * minute) : record.endsBy;
  try {
    await queue().updateOne({ _id }, { $setOnInsert: {
      classId: record._id, userId, attempts: 0, nextAttemptAt: now(),
      ...(jitsi && { kind: 'jitsi-schedule', scheduledAt: record.startsAt, updateAt: update.createdAt, changed: update.kind === 'changed' }),
      deliverBefore: deadline, expiresAt: new Date(+deadline + 7 * 1440 * minute),
    } }, { upsert: true });
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
}

async function deliverOne(job, appOrigin) {
  const jitsi = job.kind === 'jitsi-schedule';
  const record = await db('liveClasses').findOne(jitsi ? { _id: job.classId, provider: 'jitsi', status: 'scheduled', startsAt: job.scheduledAt,
    $or: [{ scheduleUpdatedAt: { $exists: false } }, { scheduleUpdatedAt: { $lte: job.updateAt } }] } :
    { _id: job.classId, status: 'live', provider: { $ne: 'jitsi' }, endsBy: { $gt: now() } });
  const student = record && await db('users').findOne({ _id: job.userId, role: 'student', status: 'active', verified: true,
    ...(!demo() && { demoAccount: { $ne: true } }) },
  { projection: { email: 1 } });
  const enrollment = student && await db('enrollments').findOne({
    userId: job.userId, courseId: record.courseId, tenantId: { $exists: false }, ...activeEnrollment(),
  }, { projection: { _id: 1 } });
  if (!enrollment || !student.email || accountEmailMode(student.email) !== 'smtp') return 'skipped';

  if (jitsi) {
    const meeting = jitsiMeetingUrl(record);
    if (!meeting) return 'skipped';
    const date = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }).format(record.startsAt);
    await sendAccountEmail({ to: student.email, subject: (job.changed ? 'Updated live class: ' : 'Live class scheduled: ') + record.title.replace(/[\r\n]+/g, ' '),
      text: record.title + '\n\nCourse: ' + record.courseTitle + '\nInstructor: ' + record.instructorName +
        '\nDate and time: ' + date + ' UTC\n\nJoin live class: ' + meeting +
        '\n\nJoin at the scheduled time. On your phone, choose Continue on the web if offered. Keep the meeting link private.',
    });
    return 'accepted';
  }

  await sendAccountEmail({
    to: student.email,
    subject: 'Live now: ' + record.title.replace(/[\r\n]+/g, ' '),
    text: record.title + ' has started.\n\nCourse: ' + record.courseTitle + '\nInstructor: ' + record.instructorName +
      '\n\nJoin live class: ' + appOrigin + '/live-classes/' + encodeURIComponent(record._id) +
      '\n\nSign in to EduNex with your enrolled student account, then tap Join live class.',
  });
  return 'accepted';
}

export async function processLiveClassEmails() {
  const appOrigin = liveClassEmailOrigin();
  const jitsi = jitsiEmailsEnabled();
  if (!appOrigin && !jitsi) return;
  const kind = appOrigin && jitsi ? {} : { kind: jitsi ? 'jitsi-schedule' : { $ne: 'jitsi-schedule' } };
  const candidate = { ...kind, nextAttemptAt: { $lte: now() }, deliverBefore: { $gt: now() }, attempts: { $lt: 3 } };
  // Claim before calling SMTP so concurrent workers normally send each alert once.
  for (let batch = 0; batch < 5; batch++) {
    const jobs = await Promise.all(Array.from({ length: 4 }, () => queue().findOneAndUpdate(candidate, {
      $set: { nextAttemptAt: new Date(Date.now() + 2 * minute) }, $inc: { attempts: 1 },
    }, { sort: { nextAttemptAt: 1 }, returnDocument: 'after' })));
    const claimed = jobs.filter(Boolean);
    if (!claimed.length) return;
    await Promise.all(claimed.map(async job => {
      const filter = { _id: job._id, attempts: job.attempts };
      try {
        const result = await deliverOne(job, appOrigin);
        await queue().updateOne(filter, { $set: { result }, $unset: { nextAttemptAt: '' } });
      } catch {
        const update = job.attempts >= 3
          ? { $set: { result: 'failed' }, $unset: { nextAttemptAt: '' } }
          : { $set: { nextAttemptAt: new Date(Date.now() + job.attempts * minute) } };
        await queue().updateOne(filter, update);
      }
    }));
  }
}
