import { Router } from 'express';
import { TrackSource } from 'livekit-server-sdk';
import { activeEnrollment, assert, db, demo, id, now, optional, string, throttle } from './db.js';
import { role } from './auth.js';
import { canonicalId } from './authorization/identifiers.js';

import { subscriptionDates } from './demo-subscriptions.js';
import { instructorCourses } from './instructor-courses.js';
import { liveKit, roomToken } from './livekit-service.js';
import { classroomProvider, classroomProviderReady, createMeeting, jitsiMeetingUrl, providerFor } from './classroom-provider.js';
import { jitsiEmailsEnabled, liveClassEmailOrigin, processLiveClassEmails, queueLiveClassEmail } from './live-class-email.js';
import { recordingPolicy, registerRecordingRoutes, recordEgressResult, reconcileRecordings } from './live-recordings.js';

import { classroomEvents, classroomHasListeners, sendClassroomChange } from './live-classroom-events.js';

export const liveClassroom = Router();
const classes = () => db('liveClasses');
const attendance = () => db('liveAttendance');
const minute = 60000;
const legacy = { tenantId: { $exists: false } };
const courseFields = { projection: { _id: 1, title: 1, instructorId: 1, ownerId: 1 } };
const classUser = role('instructor', 'student');
const host = role('instructor');

export function activeClassroomSubscription(user, time = now()) {
  if (user?.role !== 'instructor' || user.status !== 'active') return false;
  if (demo() && user.demoSubscription === true) {
    const dates = subscriptionDates(user.simulatedSubscription);
    return Boolean(dates && dates.startsAt <= time && dates.expiresAt > time);
  }
  const verified = user.liveClassroomSubscription;
  return Boolean(verified?.status === 'active' && verified.verifiedAt instanceof Date && verified.verifiedAt <= time
    && verified.startsAt instanceof Date && verified.startsAt <= time && verified.expiresAt instanceof Date && verified.expiresAt > time);
}

async function instructorCanHost(userId) {
  const user = await db('users').findOne({ _id: userId }, { projection: {
    role: 1, status: 1, demoSubscription: 1, subscriptionLoginId: 1, simulatedSubscription: 1, liveClassroomSubscription: 1,
  } });
  if (!activeClassroomSubscription(user)) return false;
  const linkedLogin = demo() && user.demoSubscription && (user.subscriptionLoginId ||
    (!user.simulatedSubscription?.adminTest && user.simulatedSubscription?.sourceAccountId));
  return !linkedLogin || Boolean(await db('users').findOne({ _id: linkedLogin, status: 'active', verified: true }, { projection: { _id: 1 } }));
}

function ownedCourses(userId) {
  return { ...instructorCourses(userId), ...legacy, status: 'published' };
}

async function courseFor(record) {
  return db('courses').findOne({ ...ownedCourses(record.instructorId), _id: record.courseId }, courseFields);
}

async function enrolled(userId, courseId) {
  return db('enrollments').findOne({ ...legacy, userId, courseId, ...activeEnrollment() }, { projection: { _id: 1 } });
}

async function access(req) {
  const roomId = canonicalId(req.params.classId);
  const record = await classes().findOne({ _id: roomId, ...(req.user.role === 'instructor' && { instructorId: req.user._id }) });
  assert(record, 404, 'Live class not found.');
  if (req.user.role === 'student') {
    const [course, enrollment] = await Promise.all([courseFor(record), enrolled(req.user._id, record.courseId)]);
    assert(course && enrollment, 404, 'Live class not found.');
  }
  return settleEnd(record);
}

function startWindow(record) {
  const requested = process.env.LIVE_CLASS_EARLY_START_MINUTES;
  const earlyMinutes = /^\d{1,3}$/.test(requested || '') && Number(requested) <= 120 ? Number(requested) : 0;
  return {
    earliestStartAt: new Date(+record.startsAt - earlyMinutes * minute),
    latestStartAt: new Date(+record.startsAt + record.durationMinutes * minute),
  };
}

function closesAt(record) {
  if (record.status === 'live') return record.endsBy;
  if (['scheduled', 'starting'].includes(record.status)) return startWindow(record).latestStartAt;
  return null;
}

async function settleEnd(record, time = now()) {
  const deadline = closesAt(record);
  if (!deadline || !(deadline <= time)) return record;
  let changed;
  if (record.status === 'live') {
    changed = await complete(record, deadline, providerFor(record) === 'jitsi');
  } else {
    changed = await classes().findOneAndUpdate({
      _id: record._id, status: record.status, startsAt: record.startsAt, durationMinutes: record.durationMinutes,
    }, { $set: { status: 'expired', endedAt: deadline } }, { returnDocument: 'after' });
    if (changed) signalChange(changed);
  }
  return changed || await classes().findOne({ _id: record._id });
}

async function settleDueClasses(filter = {}) {
  const time = now();
  const due = classes().find({ $and: [filter, { $or: [
    { status: 'live', endsBy: { $lte: time } },
    { status: { $in: ['scheduled', 'starting'] }, startsAt: { $lte: time },
      $expr: { $lte: [{ $add: ['$startsAt', { $multiply: ['$durationMinutes', minute] }] }, time] } },
  ] }] });
  for await (const record of due) await settleEnd(record, time);
}

function view(record) {
  const { _id, title, description, startsAt, startedAt, endedAt, durationMinutes, participantLimit,
    instructorId, instructorName, courseId, courseTitle, status, recording } = record;
  return { id: _id, title, description, startsAt, startedAt, endedAt, durationMinutes, participantLimit, instructorId,
    instructorName, courseId, courseTitle, status: status === 'starting' ? 'scheduled' : status,
    provider: providerFor(record), meetingUrl: ['scheduled', 'live'].includes(status) && classroomProviderReady(providerFor(record)) ? jitsiMeetingUrl(record) : null,
    closesAt: closesAt(record), liveConfirmedByInstructor: record.liveConfirmedByInstructor === true,
    recording: recording?.state || null, ...(status === 'scheduled' && startWindow(record)) };
}

function schedule(body) {
  const { durationMinutes, participantLimit } = body;
  assert(typeof body.startsAt === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(body.startsAt), 400, 'Choose a valid start date and time.');
  const startsAt = new Date(body.startsAt);
  assert(+startsAt > Date.now() && startsAt < new Date(Date.now() + 366 * 1440 * minute), 400, 'Choose a future start within the next year.');
  assert(Number.isInteger(durationMinutes) && durationMinutes >= 15 && durationMinutes <= 240, 400, 'Choose a duration from 15 to 240 minutes.');
  assert(Number.isInteger(participantLimit) && participantLimit >= 2 && participantLimit <= 100, 400, 'Choose a participant limit from 2 to 100, including the instructor.');
  return { title: string(body.title, 160), description: optional(body.description, 2000), startsAt, durationMinutes, participantLimit };
}

function notification(kind, record) {
  const text = {
    scheduled: 'New live class scheduled',
    reminder: 'Live class starts soon',
    live: 'Live class has started',
    cancelled: 'Live class cancelled',
    changed: 'Live class schedule updated',
  }[kind];
  return { kind, text: text + ': ' + record.title, createdAt: now() };
}

function recipients(record) {
  return db('enrollments').find({ ...legacy, courseId: record.courseId, ...activeEnrollment() }, { projection: { userId: 1 } });
}

async function publishChange(record) {
  sendClassroomChange(record.instructorId);
  if (!classroomHasListeners()) return;
  for await (const { userId } of recipients(record)) sendClassroomChange(userId);
}

function signalChange(record) {
  publishChange(record).catch(error => console.error('Live classroom status update failed:', error.name));
}

async function deliver(record, update) {
  const cursor = recipients(record);
  const emailLiveNow = providerFor(record) === 'livekit' && update.kind === 'live' && record.endsBy > now() && liveClassEmailOrigin();
  const emailJitsiSchedule = Boolean(jitsiMeetingUrl(record) && jitsiEmailsEnabled() &&
    record.status === 'scheduled' && ['scheduled', 'changed'].includes(update.kind));
  const tasks = [];
  for await (const { userId } of cursor) {
    const key = 'live:' + record._id + ':' + update.kind + ':' + update.createdAt.toISOString();
    tasks.push(db('notifications').updateOne({ _id: userId + ':' + key }, { $setOnInsert: {
      userId, key, message: update.text, createdAt: update.createdAt, read: false,
    } }, { upsert: true }));
    if (emailLiveNow || emailJitsiSchedule) tasks.push(queueLiveClassEmail(record, userId, update));
    if (tasks.length >= 50) await Promise.all(tasks.splice(0));
  }
  await Promise.all(tasks);
  signalChange(record);
  await classes().updateOne({ _id: record._id }, { $pull: { updates: update } });
}

liveClassroom.get('/live-classes/events', classUser, classroomEvents);

liveClassroom.get('/live-classes', classUser, async (req, res) => {
  const user = req.user;
  const isHost = user.role === 'instructor';
  const ids = isHost ? null : await db('enrollments').distinct('courseId', { ...legacy, userId: user._id, ...activeEnrollment() });
  const courses = await db('courses').find(isHost ? ownedCourses(user._id) : {
    ...legacy, status: 'published', _id: { $in: ids },
  }, courseFields).toArray();
  const filter = isHost ? { instructorId: user._id } : { $or: courses.length ?
    courses.map(c => ({ courseId: c._id, instructorId: c.instructorId ?? c.ownerId })) : [{ _id: { $exists: false } }] };
  await settleDueClasses(filter);
  const [upcoming, history] = await Promise.all([
    classes().find({ ...filter, status: { $in: ['scheduled', 'starting', 'live'] } }).sort({ startsAt: 1 }).limit(150).toArray(),
    classes().find({ ...filter, status: { $in: ['completed', 'cancelled', 'expired'] } }).sort({ startsAt: -1 }).limit(100).toArray(),
  ]);
  res.json({ classes: [...upcoming, ...history].map(view), courses: isHost ? courses.map(c => ({ id: c._id, title: c.title })) : [],
    canStart: isHost && await instructorCanHost(user._id), roomServiceReady: classroomProviderReady('livekit'), provider: classroomProvider(),
    recordingEnabled: Boolean(recordingPolicy()), liveEmailEnabled: isHost && Boolean(classroomProvider() === 'jitsi' ? jitsiEmailsEnabled() : liveClassEmailOrigin()), serverTime: Date.now() });
});

liveClassroom.post('/live-classes', host, async (req, res) => {
  await throttle('class-schedule:' + req.user._id, 20, minute);
  const courseId = canonicalId(req.body.courseId);
  const course = await db('courses').findOne({ ...ownedCourses(req.user._id), _id: courseId }, courseFields);
  assert(course, 404, 'Select a published course you own.');
  const meeting = createMeeting();
  assert(meeting.provider !== 'jitsi' || classroomProviderReady('jitsi'), 409, 'Public Jitsi is available only in development.');
  const record = { _id: id(), ...meeting, ...schedule(req.body), courseId, courseTitle: course.title,
    instructorId: req.user._id, instructorName: req.user.name, status: 'scheduled', createdAt: now() };
  record.updates = [notification('scheduled', record)];
  await classes().insertOne(record);
  signalChange(record);
  if (jitsiMeetingUrl(record)) deliver(record, record.updates[0]).then(processLiveClassEmails).catch(error => console.error('Class notification retry pending:', error.name));
  res.status(201).json(view(record));
});

liveClassroom.get('/live-classes/:classId', classUser, async (req, res) => {
  const record = await access(req);
  const isHost = req.user.role === 'instructor';
  const limit = record.endedAt || now();
  const rows = await attendance().aggregate([
    { $match: { classId: record._id, ...(isHost ? {} : { userId: req.user._id }) } },
    { $sort: { joinedAt: 1 } },
    { $group: { _id: '$userId', name: { $first: '$name' }, joinedAt: { $min: '$joinedAt' }, leftAt: { $max: '$leftAt' },
      connected: { $max: { $cond: [{ $eq: [{ $ifNull: ['$leftAt', null] }, null] }, 1, 0] } },
      durationSeconds: { $sum: { $max: [0, { $divide: [{ $subtract: [{ $min: [{ $ifNull: ['$leftAt', limit] }, limit] }, '$joinedAt'] }, 1000] }] } },
    } },
  ]).toArray();
  res.json({ ...view(record), attendance: rows, recordingEnabled: Boolean(recordingPolicy()),
    canStart: isHost && record.status === 'scheduled' && await instructorCanHost(req.user._id),
    durationSeconds: record.startedAt && record.endedAt ? Math.max(0, Math.floor((record.endedAt - record.startedAt) / 1000)) : null,
    roomServiceReady: classroomProviderReady(providerFor(record)), serverTime: Date.now() });
});

liveClassroom.patch('/live-classes/:classId', host, async (req, res) => {
  const record = await access(req);
  const fields = schedule(req.body);
  if (classroomProvider() === 'jitsi' && providerFor(record) === 'livekit' && classroomProviderReady('jitsi')) Object.assign(fields, createMeeting());
  const update = notification('changed', { ...record, ...fields });
  const changed = await classes().findOneAndUpdate({ _id: record._id, status: 'scheduled', startsAt: record.startsAt },
    { $set: { ...fields, scheduleUpdatedAt: update.createdAt }, $unset: { remindedAt: '' }, $push: { updates: update } }, { returnDocument: 'after' });
  assert(changed, 409, 'Only a scheduled class can be updated.');
  signalChange(changed);
  if (jitsiMeetingUrl(changed)) deliver(changed, update).then(processLiveClassEmails).catch(error => console.error('Class notification retry pending:', error.name));
  res.json(view(changed));
});

liveClassroom.post('/live-classes/:classId/cancel', host, async (req, res) => {
  const record = await access(req);
  const changed = await classes().findOneAndUpdate({ _id: record._id, status: 'scheduled' },
    { $set: { status: 'cancelled', endedAt: now() }, $push: { updates: notification('cancelled', record) } }, { returnDocument: 'after' });
  assert(changed, 409, 'Only a scheduled class can be cancelled.');
  signalChange(changed);
  res.json(view(changed));
});

liveClassroom.post('/live-classes/:classId/start', host, async (req, res) => {
  await throttle('class-start:' + req.user._id, 20, minute);
  const record = await access(req);
  assert(await instructorCanHost(req.user._id), 403, 'An active, verified instructor subscription is required to start a class.');
  assert(await courseFor(record), 409, 'Publish this course before starting its class.');
  if (record.status === 'live' && record.endsBy > now()) return res.json(view(record));
  assert(record.status !== 'expired', 409, 'The start window has closed. Schedule a new class.');
  assert(['scheduled', 'starting'].includes(record.status), 409, 'Only a scheduled class can be started.');
  const { earliestStartAt, latestStartAt } = startWindow(record);
  const time = now();
  assert(time >= earliestStartAt, 409, 'This class is outside its early-start window.');
  assert(time < latestStartAt, 409, 'The start window has closed. Reschedule the class to start it.');
  const provider = providerFor(record);
  assert(classroomProviderReady(provider), 503, 'This meeting provider is unavailable.');
  if (provider === 'jitsi') {
    assert(req.body.meetingStarted === true && jitsiMeetingUrl(record), 400, 'Join the Jitsi meeting first and confirm it has started.');
    const update = notification('live', record);
    const started = await classes().findOneAndUpdate({ _id: record._id, provider, status: 'scheduled', startsAt: record.startsAt,
      durationMinutes: record.durationMinutes }, {
      $set: { status: 'live', liveConfirmedByInstructor: true, startedAt: time,
        endsBy: new Date(+time + record.durationMinutes * minute) }, $push: { updates: update },
    }, { returnDocument: 'after' });
    assert(started, 409, 'Class changed. Refresh and try again.');
    signalChange(started);
    deliver(started, update).catch(error => console.error('Live notification retry pending:', error.name));
    return res.json(view(started));
  }
  const service = liveKit();
  const startKey = id();
  const roomName = 'edunex-' + startKey;
  const claimed = await classes().findOneAndUpdate({ _id: record._id, startsAt: record.startsAt, durationMinutes: record.durationMinutes, $or: [
    { status: 'scheduled' }, { status: 'starting', startingAt: { $lte: new Date(Date.now() - minute) } },
  ] }, { $set: { status: 'starting', startingAt: now(), startKey, roomName } }, { returnDocument: 'after' });
  assert(claimed, 409, 'This class is already starting or has ended.');
  let room;
  try {
    room = await service.rooms.createRoom({ name: roomName, maxParticipants: claimed.participantLimit, emptyTimeout: 300, departureTimeout: 120 });
    const startedAt = now();
    const update = notification('live', claimed);
    const updated = await classes().findOneAndUpdate({ _id: record._id, status: 'starting', startKey },
      { $set: { status: 'live', roomSid: room.sid, startedAt,
        endsBy: new Date(+startedAt + claimed.durationMinutes * minute) }, $push: { updates: update } }, { returnDocument: 'after' });
    assert(updated, 409, 'This class is no longer starting.');
    signalChange(updated);
    deliver(updated, update).then(() => processLiveClassEmails()).catch(error => console.error('Live notification retry pending:', error.name));
    res.json(view(updated));
  } catch (error) {
    await classes().updateOne({ _id: record._id, status: 'starting', startKey },
      { $set: { status: 'scheduled' }, $unset: { startKey: '', startingAt: '', roomName: '' } });
    if (room) await service.rooms.deleteRoom(roomName).catch(() => {});
    console.error('Live classroom start failed:', error.name);
    assert(false, 502, 'LiveKit could not start this class. Try again.');
  }
});

async function currentRoom(req) {
  const record = await access(req);
  assert(providerFor(record) === 'livekit' && classroomProviderReady('livekit'), 409, 'This classroom uses a different meeting provider.');
  assert(record.status === 'live' && record.endsBy > now(), 409, 'This class is no longer live.');
  assert(await instructorCanHost(record.instructorId) && await courseFor(record), 409, 'This classroom is unavailable.');
  return record;
}

liveClassroom.post('/live-classes/:classId/token', classUser, async (req, res) => {
  await throttle('class-token:' + req.user._id, 30, minute);
  const record = await currentRoom(req);
  const service = liveKit();
  let rooms;
  try { rooms = await service.rooms.listRooms([record.roomName]); }
  catch { assert(false, 502, 'LiveKit is not responding. Please try joining again.'); }
  assert(rooms.some(room => room.sid === record.roomSid), 409, 'This classroom has closed.');
  const grant = await roomToken(service, record.roomName, req.user);
  assert(await classes().findOne({ _id: record._id, status: 'live', roomSid: record.roomSid, endsBy: { $gt: now() } }), 409, 'This classroom has closed.');
  res.json(grant);
});

async function complete(record, endedAt, roomClosed = false) {
  const changed = await classes().findOneAndUpdate({ _id: record._id, status: 'live', ...(providerFor(record) === 'livekit' && { roomSid: record.roomSid }) },
    { $set: { status: 'completed', endedAt, ...(roomClosed && { roomClosedAt: now() }) } }, { returnDocument: 'after' });
  if (changed) {
    await attendance().updateMany({ classId: record._id, leftAt: { $exists: false } }, { $set: { leftAt: endedAt } });
    signalChange(changed);
  }
  return changed;
}

async function closeRoom(record) {
  const { rooms } = liveKit();
  if ((await rooms.listRooms([record.roomName])).length) await rooms.deleteRoom(record.roomName);
  await classes().updateOne({ _id: record._id, status: 'completed' }, { $set: { roomClosedAt: now() } });
}

liveClassroom.post('/live-classes/:classId/end', host, async (req, res) => {
  const record = await access(req);
  assert(['live', 'completed'].includes(record.status), 409, 'This class has not started.');
  const completed = record.status === 'completed' ? record : await complete(record, now(), providerFor(record) === 'jitsi');
  assert(completed, 409, 'This classroom has closed.');
  let closing = false;
  if (!completed.roomClosedAt) {
    try { await closeRoom(completed); }
    catch (error) { closing = true; console.error('Live classroom close pending:', error.name); }
  }
  res.json({ ...view(completed), closing });
});

liveClassroom.post('/live-classes/:classId/mute', host, async (req, res) => {
  await throttle('class-mute:' + req.user._id, 60, minute);
  const record = await currentRoom(req);
  const target = canonicalId(req.body.participantId);
  assert(target !== record.instructorId, 400, 'Use your microphone control to mute yourself.');
  const { rooms } = liveKit();
  const people = await rooms.listParticipants(record.roomName);
  const microphones = people.find(person => person.identity === target)?.tracks.filter(track => track.source === TrackSource.MICROPHONE) || [];
  assert(microphones.length, 409, 'This participant does not have an active microphone.');
  for (const track of microphones) await rooms.mutePublishedTrack(record.roomName, target, track.sid, true);
  res.status(204).end();
});

registerRecordingRoutes(liveClassroom, { access, currentRoom, host, classUser });

export async function liveKitWebhook(req, res) {
  assert(Buffer.isBuffer(req.body), 415, 'Send a LiveKit webhook body.');
  const service = liveKit();
  let event;
  try { event = await service.receiver.receive(req.body.toString('utf8'), req.get('Authorization')); }
  catch { assert(false, 401, 'Invalid LiveKit webhook signature.'); }
  if (event.event === 'egress_ended') {
    await recordEgressResult(event.egressInfo);
    return res.status(204).end();
  }
  const record = event.room?.name && await classes().findOne({ roomName: event.room.name });
  if (!record || record.roomSid !== event.room.sid) {
    if (event.event === 'participant_joined' && event.room?.name?.startsWith('edunex-') && event.participant?.identity) {
      await service.rooms.removeParticipant(event.room.name, event.participant.identity).catch(error => {
        if (error.status !== 404) throw error;
      });
    }
    return res.status(204).end();
  }
  const timestamp = Number(event.createdAt) * 1000;
  const eventTime = new Date(Math.max(+record.startedAt, Math.min(timestamp || Date.now(), +(record.endedAt || now()))));
  if (event.event === 'room_finished') {
    await complete(record, eventTime, true);
    await classes().updateOne({ _id: record._id, status: 'completed' }, { $set: { roomClosedAt: now() } });
  }
  const person = event.participant;
  if (person?.sid && ['participant_joined', 'participant_left', 'participant_connection_aborted'].includes(event.event)) {
    const user = await db('users').findOne({ _id: person.identity, status: 'active' }, { projection: { name: 1, role: 1 } });
    const enrollment = user?.role === 'student' && await enrolled(user._id, record.courseId);
    if (event.event === 'participant_joined' && (record.status !== 'live' || record.endsBy <= now() ||
      !(user && (user._id === record.instructorId || enrollment)) || !await instructorCanHost(record.instructorId) || !await courseFor(record))) {
      await service.rooms.removeParticipant(event.room.name, person.identity).catch(error => { if (error.status !== 404) throw error; });
    } else if (user && (user._id === record.instructorId || enrollment || await attendance().findOne({ _id: person.sid, classId: record._id }))) {
      const joinedAt = new Date(Math.min(+eventTime, Math.max(+record.startedAt, Number(person.joinedAt) * 1000 || +eventTime)));
      await attendance().updateOne({ _id: person.sid, classId: record._id }, {
        $setOnInsert: { userId: user._id, name: user.name },
        $min: { joinedAt },
        ...(event.event !== 'participant_joined' && { $max: { leftAt: eventTime } }),
      }, { upsert: true });
      const latest = await classes().findOne({ _id: record._id }, { projection: { endedAt: 1 } });
      if (latest?.endedAt) await attendance().updateOne({ _id: person.sid, leftAt: { $exists: false } }, { $set: { leftAt: latest.endedAt } });
      sendClassroomChange(user._id);
      if (user._id !== record.instructorId) sendClassroomChange(record.instructorId);
    }
  }
  res.status(204).end();
}

export async function processClassroomWork() {
  await settleDueClasses();
  const upcoming = await classes().find({ status: 'scheduled', startsAt: { $gt: now(), $lte: new Date(Date.now() + 15 * minute) },
    remindedAt: { $exists: false } }).limit(100).toArray();
  for (const record of upcoming) await classes().updateOne({ _id: record._id, status: 'scheduled', startsAt: record.startsAt,
    remindedAt: { $exists: false } }, { $set: { remindedAt: now() }, $push: { updates: notification('reminder', record) } });
  const pending = await classes().find({ 'updates.0': { $exists: true } }).limit(50).toArray();
  for (const record of pending) {
    // Skip obsolete updates for classes that have ended.
    for (const update of record.updates) {
      try {
        if (['cancelled', 'completed', 'expired'].includes(record.status) && update.kind !== 'cancelled') {
          await classes().updateOne({ _id: record._id }, { $pull: { updates: update } });
        } else await deliver(record, update);
      } catch (error) { console.error('Live notification retry pending:', error.name); }
    }
  }
  const live = await classes().find({ status: 'live' }).toArray();
  for (const record of live) {
    if (!await instructorCanHost(record.instructorId) || !await courseFor(record)) {
      await complete(record, now(), providerFor(record) === 'jitsi');
    }
  }
  if (classroomProvider() === 'livekit') {
    const open = await classes().find({ status: 'completed', provider: { $ne: 'jitsi' }, roomClosedAt: { $exists: false } }).limit(50).toArray();
    for (const record of open) {
      try { await closeRoom(record); }
      catch (error) { console.error('Live room cleanup retry pending:', error.name); }
    }
    await reconcileRecordings();
  }
  await processLiveClassEmails();
}

export function startClassroomWorker() {
  let working = false;
  const timer = setInterval(async () => {
    if (working) return;
    working = true;
    try { await processClassroomWork();
    } catch (error) { console.error('Live classroom worker failed:', error.name); }
    finally { working = false; }
  }, 15000);
  timer.unref();
  return () => clearInterval(timer);
}
