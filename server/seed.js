import mongoose from 'mongoose';
import { connect, db, demo, id, now } from './db.js';
import { deliver, emailAddress, passwordHash } from './auth.js';
import { tracks } from './curriculum.js';
import { flagshipReading } from './curriculum-readings.js';
const introVideos = { react: 'Tn6-PIqc4UM', node: 'TlB_eWDSMt4', express: '-MTSQjw5DrM', mongo: '-bt_y4Loofg' };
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
    for (const [rank, [theme, tech, title, category, price, subtitle, content, questions]] of tracks.entries()) {
      const sections = content.map(([heading, body], index) => {
        const { level, ...reading } = flagshipReading(theme, index, body);
        return { _id: theme + '-section-' + index, title: heading, level, lessons: [
          { _id: theme + '-lesson-' + index, title: heading, type: 'text', minutes: 8, preview: index === 0, required: true, ...reading },
        ] };
      });
      sections.push({ _id: theme + '-assessment', title: 'Course assessment', lessons: [{
        _id: theme + '-quiz', title: 'Final knowledge check', type: 'quiz', minutes: 8, preview: false, required: true, content: 'Complete this assessment to demonstrate your understanding.',
        quiz: { pass: 75, limit: 3, time: 10, questions: questions.map(([text, choices, correct], i) => ({ _id: theme + '-question-' + i, text, choices, correct })) },
      }] });
      if (demo()) sections[0].lessons[0].youtubeId = introVideos[theme];
      await db('courses').updateOne({ _id: theme }, { $setOnInsert: {
        title, subtitle, category, price, theme, rank, description: subtitle + ' Work through focused readings, complete a practical project, and check your understanding with a final assessment.',
        level: 'Beginner', language: 'English', currency: 'usd', status: 'published', ownerId: typeof faculty === 'string' ? faculty : faculty._id,
        tags: [tech, 'MERN', category], outcomes: ['Explain core ' + tech + ' concepts', 'Apply the course topics in a practical project', 'Demonstrate your understanding in a final knowledge check'],
        prerequisites: theme === 'mongo' ? 'Comfort using a computer and reading basic JSON.' : 'Basic JavaScript and familiarity with using a terminal.',
        certificate: { enabled: true, requireQuizPass: true }, sections, createdAt: now(), updatedAt: now(),
      } }, { upsert: true });
    }
    console.log('Flagship curriculum is ready.');
  }
} finally { await mongoose.disconnect(); }
