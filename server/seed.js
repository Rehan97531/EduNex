import mongoose from 'mongoose';
import { connect, db, demo, id, now } from './db.js';
import { deliver, emailAddress, passwordHash } from './auth.js';
import { flagshipCourses } from './flagship-courses.js';
async function account(email, name, role, password, verifyEmail = false) {
  const existing = await db('users').findOne({ email });
  if (existing) {
    if (existing.role !== role) throw new Error('An existing account has a different role for ' + email);
    return existing._id;
  }
  const _id = id();
  const user = { _id, name, email, role, password: await passwordHash(password), verified: !verifyEmail, status: 'active',
    demoAccount: demo() && email.endsWith('@edunex.test'), createdAt: now() };
  await db('users').insertOne(user);
  if (verifyEmail) {
    try {
      await deliver(user, 'verify');
      console.log('Bootstrap administrator verification email submitted.');
    } catch (error) {
      if (error.status !== 503) throw error;
      console.warn('Bootstrap administrator is awaiting verification. Use Resend verification after configuring email.');
    }
  }
  return _id;
}
await connect();
try {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const email = emailAddress(ADMIN_EMAIL);
    await account(email, 'EduNex Administrator', 'admin', ADMIN_PASSWORD, !(demo() && email.endsWith('.test')));
  }
  const faculty = demo()
    ? await account('instructor@edunex.test', 'EduNex Faculty', 'instructor', 'EduNexDemo2026!')
    : await db('users').findOne({ role: 'instructor', status: 'active', verified: true });
  if (demo()) {
    await account('admin@edunex.test', 'EduNex Admin', 'admin', 'EduNexDemo2026!');
    await account('student@edunex.test', 'Alex Morgan', 'student', 'EduNexDemo2026!');
  }
  if (!faculty) {
    console.log('Promote a verified instructor account, then rerun the seed to add the flagship curriculum.');
  } else {
    for (const course of flagshipCourses(typeof faculty === 'string' ? faculty : faculty._id, { includeVideos: demo() })) {
      await db('courses').updateOne({ _id: course._id }, { $setOnInsert: course }, { upsert: true });
    }
    console.log('Flagship curriculum is ready.');
  }
} finally { await mongoose.disconnect(); }
