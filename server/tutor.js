import { Router } from 'express';
import { assert, id, now, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { role } from './auth.js';
import { access } from './learning.js';
import { lessons } from './courses.js';
import { courseMaterials, referenceAnswer, retrieve } from './tutor-context.js';
import { askTutorProvider, consumeLearningAI, selectTutorProvider, tutorProviders } from './ai-providers.js';
import { lessonRecommendations } from './video-recommendations.js';

export const tutor = Router();
import { courseReadDb } from './tenancy/route-context.js';
const route = '/courses/:courseId/tutor';
const modes = ['ask', 'explain', 'summary', 'practice', 'examples', 'quizReview', 'videos', 'studyPlan'];
const order = { createdAt: -1, _id: -1 };

async function resolveConversation(userId, courseId, value, course) {
  const db = name => courseReadDb(course, name);
  const conversationId = string(value ?? 'default', 50);
  const owner = { userId, courseId };
  const defaultChat = conversationId === 'default';
  const storageId = defaultChat ? 'default:' + userId + ':' + courseId : conversationId;
  const chat = await db('tutorConversations').findOne({ _id: storageId, ...owner });
  assert(defaultChat || chat, 404, 'Conversation not found.');
  const scope = { ...owner, conversationId: defaultChat ? { $in: [null, 'default'] } : conversationId };
  const filter = chat?.clearedAt ? { ...scope, createdAt: { $gt: chat.clearedAt } } : scope;
  return { conversationId, storageId, chat, owner, defaultChat, scope, filter };
}
const before = item => ({ $or: [{ createdAt: { $lt: item.createdAt } }, { createdAt: item.createdAt, _id: { $lt: item._id } }] });

async function ensureCurrent(thread, messageId, cleanup = false) {
  const current = await db('tutorConversations').findOne({ _id: thread.storageId, ...thread.owner });
  const same = current?.clearedAt?.getTime() === thread.chat?.clearedAt?.getTime();
  if (!same && cleanup) await db('tutor').deleteOne({ ...thread.scope, _id: messageId });
  assert(same, 409, 'This conversation was cleared. Please send your question again.');
}

async function ask(course, record, req, thread, input, previous) {
  assert(!record.attempts.some(attempt => !attempt.submittedAt && (!attempt.expiresAt || attempt.expiresAt > now())), 409, 'Finish your active quiz before using the Tutor.');
  const question = string(input.question, 5000, 3);
  const mode = input.mode ?? 'ask';
  assert(modes.includes(mode), 400, 'Choose a supported Tutor action.');
  const lessonId = input.lessonId == null ? null : string(input.lessonId, 60);
  const lesson = lessonId && lessons(course).find(item => item._id === lessonId);
  if (lessonId) assert(lesson, 400, 'Choose a lesson from this course.');
  const settings = await db('settings').findOne({ _id: 'platform' });
  const provider = selectTutorProvider(input.provider, settings?.aiProvider);
  await consumeLearningAI(req.user._id, settings);

  const preceding = previous ? { ...thread.filter, ...before(previous) } : thread.filter;
  const history = (await db('tutor').find(preceding).sort(order).limit(6).toArray()).reverse();
  const quickAction = input.quickAction === true;
  const materials = await courseMaterials(course, retrieve(course, question, lessonId, history, quickAction), provider === 'openai' || provider === 'anthropic');
  let support;
  let videos = [];
  if (mode === 'videos') {
    assert(lesson && lesson.type !== 'quiz', 400, 'Choose a study lesson to find videos.');
    videos = (await lessonRecommendations(course, lesson)).items.slice(0, 4);
    support = { videos };
  }
  if (mode === 'studyPlan') {
    const completed = new Set(record.completed);
    const study = lessons(course).filter(item => item.type !== 'quiz');
    support = {
      completedTopics: study.filter(item => completed.has(item._id)).length,
      totalTopics: study.length,
      unfinishedTopics: study.filter(item => !completed.has(item._id)).slice(0, 6).map(item => item.title),
      gradedResults: record.attempts.filter(item => item.submittedAt).slice(-5).map(({ score, passed }) => ({ score, passed })),
    };
  }
  if (mode === 'quizReview') {
    assert(lesson?.quiz, 400, 'Choose a quiz lesson to review mistakes.');
    const attempt = record.attempts.filter(item => item.lessonId === lessonId && item.submittedAt).at(-1);
    assert(attempt, 409, 'Submit the quiz before reviewing mistakes.');
    support = { mistakes: lesson.quiz.questions.flatMap((item, index) => attempt.answers?.[index] === item.correct ? [] : [
      { topic: item.text, chosen: item.choices[attempt.answers?.[index]] },
    ]).slice(0, 8), score: attempt.score };
  }
  const context = {
    question, mode, quickAction, courseTitle: course.title, lessonTitle: lesson?.title, materials, support,
    history: history.map(turn => ({ question: turn.question.slice(0, 700), answer: turn.answer.slice(0, 1100), quickAction: turn.quickAction === true })),
  };
  const reference = () => referenceAnswer(materials.filter(item => item.text), mode);
  let answer;
  let fallbackFrom = null;
  try {
    answer = provider === 'reference' ? reference() : await askTutorProvider(provider, context);
  } catch (error) {
    if (input.allowFallback !== true || ![429, 502, 503].includes(error.status)) throw error;
    fallbackFrom = provider;
    const backup = provider !== 'groq' && tutorProviders().some(item => item.id === 'groq' && item.configured);
    if (backup) {
      try { answer = await askTutorProvider('groq', context); }
      catch (backupError) { if (![429, 502, 503].includes(backupError.status)) throw backupError; }
    }
    answer ??= reference();
  }
  if (answer.provider === 'course-search' && mode === 'studyPlan') {
    const focus = lesson?.title || support.unfinishedTopics[0] || course.title;
    answer.answer = '1. Review ' + focus + ' and explain one example in your own words.\n2. Apply it in a short practice exercise.\n3. Revisit the latest assessment or continue to the next unfinished topic.';
  }
  if (answer.provider === 'course-search' && mode === 'videos') answer.answer = videos.length ? 'Here are the available course video recommendations.' : 'This lesson has no matching videos yet.';
  return { question, mode, lessonId, quickAction, ...answer, fallbackFrom, videos };
}

tutor.get(route + '/conversations', role('student'), async (req, res) => {
  const { course } = await access(req);
  const conversations = courseReadDb(course, 'tutorConversations');
  const items = await conversations.find({ userId: req.user._id, courseId: course._id, defaultChat: { $ne: true } }, { projection: { title: 1 } })
    .sort({ updatedAt: -1, _id: -1 }).limit(50).toArray();
  const settings = await db('settings').findOne({ _id: 'platform' }, { projection: { aiProvider: 1 } });
  const providers = tutorProviders();
  res.json({ conversations: [{ _id: 'default', title: 'Main chat' }, ...items], defaultProvider: selectTutorProvider(undefined, settings?.aiProvider),
    gptConfigured: providers.some(provider => provider.id === 'openai' && provider.configured), providers });
});

tutor.post(route + '/conversations', role('student'), async (req, res) => {
  const { course } = await access(req);
  const owner = { userId: req.user._id, courseId: course._id };
  await throttle('tutor-new-chat:' + req.user._id, 15, 60000);
  assert(await db('tutorConversations').countDocuments({ ...owner, defaultChat: { $ne: true } }) < 50, 409, 'This course has reached its conversation limit.');
  const chat = { _id: id(), ...owner, title: 'New chat', createdAt: now(), updatedAt: now() };
  await db('tutorConversations').insertOne(chat);
  res.status(201).json({ _id: chat._id, title: chat.title });
});

tutor.delete(route + '/conversations/:conversationId/messages', role('student'), async (req, res) => {
  const { course } = await access(req);
  const thread = await resolveConversation(req.user._id, course._id, req.params.conversationId, course);
  const cutoff = now();
  const filter = { _id: thread.storageId, ...thread.owner };
  if (thread.defaultChat) {
    await db('tutorConversations').updateOne(filter, {
      $setOnInsert: { defaultChat: true, title: 'Main chat', createdAt: cutoff }, $max: { clearedAt: cutoff, updatedAt: cutoff },
    }, { upsert: true });
  } else {
    await db('tutorConversations').updateOne(filter, { $max: { clearedAt: cutoff, updatedAt: cutoff }, $set: { title: 'New chat' } });
  }
  // Remove the conversation content while retaining anonymous usage totals.
  await db('tutor').updateMany({ ...thread.scope, createdAt: { $lte: cutoff } }, [{
    $replaceWith: { _id: '$_id', provider: '$provider', tokens: '$tokens' },
  }]);
  res.json({ ok: true });
});

tutor.get(route, role('student'), async (req, res) => {
  const { course } = await access(req);
  const messages = courseReadDb(course, 'tutor');
  const thread = await resolveConversation(req.user._id, course._id, req.query.conversationId, course);
  let filter = thread.filter;
  if (req.query.before !== undefined) {
    const cursor = await messages.findOne({ ...filter, _id: string(req.query.before, 60) }, { projection: { createdAt: 1 } });
    assert(cursor, 404, 'Message not found.');
    filter = { ...filter, ...before(cursor) };
  }
  res.json(await messages.find(filter).sort(order).limit(30).toArray());
});

tutor.post(route, role('student'), async (req, res) => {
  const { course, record } = await access(req);
  const thread = await resolveConversation(req.user._id, course._id, req.body.conversationId, course);
  const createdAt = now();
  const answered = await ask(course, record, req, thread, req.body);
  await ensureCurrent(thread);
  const message = { _id: id(), ...thread.owner, ...answered, conversationId: thread.conversationId, createdAt };
  await db('tutor').insertOne(message);
  await ensureCurrent(thread, message._id, true);
  if (thread.chat && !thread.defaultChat) {
    await db('tutorConversations').updateOne({ _id: thread.storageId, ...thread.owner }, { $set: { updatedAt: now() } });
    const title = message.question.replace(/\s+/g, ' ').slice(0, 60);
    await db('tutorConversations').updateOne({ _id: thread.storageId, ...thread.owner, title: 'New chat', clearedAt: thread.chat.clearedAt ?? null }, { $set: { title } });
  }
  res.status(201).json(message);
});

tutor.post(route + '/:messageId/regenerate', role('student'), async (req, res) => {
  const { course, record } = await access(req);
  const thread = await resolveConversation(req.user._id, course._id, req.body.conversationId, course);
  const filter = { ...thread.filter, _id: string(req.params.messageId, 60) };
  const previous = await db('tutor').findOne(filter);
  assert(previous, 404, 'Tutor response not found.');
  const { tokens, ...answer } = await ask(course, record, req, thread, {
    ...previous, allowFallback: req.body.allowFallback, provider: req.body.provider ?? (tutorProviders().some(item => item.id === previous.provider) ? previous.provider : undefined),
  }, previous);
  await ensureCurrent(thread);
  const message = await db('tutor').findOneAndUpdate(filter, {
    $set: { ...answer, regeneratedAt: now() }, $inc: { tokens }, $unset: { feedback: '' },
  }, { returnDocument: 'after' });
  assert(message, 409, 'The response was cleared. Send your question again.');
  res.json(message);
});

tutor.patch(route + '/:messageId', role('student'), async (req, res) => {
  const { course } = await access(req);
  assert(['helpful', 'unhelpful', 'reported'].includes(req.body.feedback), 400, 'Choose valid feedback.');
  const thread = await resolveConversation(req.user._id, course._id, req.body.conversationId, course);
  const change = await db('tutor').updateOne({ ...thread.filter, _id: string(req.params.messageId, 60) }, { $set: { feedback: req.body.feedback } });
  assert(change.matchedCount, 404, 'Tutor response not found.');
  res.json({ ok: true });
});
