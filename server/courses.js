import {authorizationFor,requirePermission,hasPermission,requireCourseRead,studentView,enrollmentProjection,metricView} from './authorization/authorize.js';
import {NAME_PROJECTION} from './authorization/projections.js';
import { Router } from 'express';
import {curriculumTemplate} from './curriculum-templates.js';
import { activeEnrollment, assert, audit, demo, id, inDemoWorkspace, now, optional, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { role } from './auth.js';
import { instructorCourses, staffCourses } from './instructor-courses.js';
import { stripeCheckoutConfigured } from './payment-config.js';
import { Buffer } from 'node:buffer';
import { skillIds } from '../shared/skills.js';
import { parseYouTubeVideoId } from '../shared/youtube.js';
import { lessonRecommendations, queueCourseVideos } from './video-recommendations.js';
import { Course, Review, courseLevels, courseStatuses, lessonTypes, validateRecord } from './course-models.js';

const list = (value, max) => {
  assert(Array.isArray(value) && value.length <= max, 400, 'This list exceeds the allowed size.');
  return value;
};
function integer(value, min, max) {
  assert(Number.isInteger(value) && value >= min && value <= max, 400, 'Check the numeric fields.');
  return value;
}
function youtubeVideoId(value) {
  const input = optional(value, 400);
  if (!input) return '';
  const id = parseYouTubeVideoId(input);
  assert(id, 400, 'Enter a valid HTTPS YouTube video link.');
  return id;
}

import { readStaff } from './tenancy/read-services.js';
import { guardLegacyCourse } from './tenancy/legacy-boundary.js';
export const instructorFor = course => course.instructorId ?? course.ownerId;
export const lessons = course => course.sections.flatMap(section => section.lessons);
export const offer = course => course.sections.flatMap(section => section.lessons.map(({ _id, title, type, minutes, preview, required, youtubeId, fileId }) => ({
  sectionId: section._id, _id, title, type, minutes, preview, required, hasVideo: Boolean(youtubeId || (type === 'video' && fileId)),
})));
export function summary(course, instructor) {
  const items = offer(course);
  const { _id, title, subtitle, category, level, language, price, currency, theme, tags, thumbnailId, enrolledCount = 0, rating = 0, reviewCount = 0 } = course;
  const levels = courseLevels.filter(item => item === level || course.sections.some(section => section.level === item));
  return { _id, title, subtitle, category, level, levels, language, price, currency, theme, tags, featured: course.featured === true, thumbnail: Boolean(thumbnailId), enrolledCount, rating, reviewCount, instructor: instructor?.name || 'EduNex Faculty', lessons: items.length, previewLessonId: items.find(item => item.preview)?._id, minutes: items.reduce((sum, item) => sum + item.minutes, 0) };
}
async function instructors(courses) {
  const users = await db('users').find({ _id: { $in: [...new Set(courses.map(instructorFor))] } }, { projection: NAME_PROJECTION }).toArray();
  return new Map(users.map(user => [user._id, user]));
}
function quiz(input) {
  const questions = list(input?.questions, 30).map(question => {
    assert(question && typeof question === 'object', 400, 'Check the quiz questions.');
    const choices = list(question.choices, 6).map(choice => string(choice, 240));
    assert(choices.length >= 2 && new Set(choices).size === choices.length, 400, 'Use at least two distinct choices per question.');
    return { _id: id(), text: string(question.text, 400), choices, correct: integer(question.correct, 0, choices.length - 1) };
  });
  assert(questions.length, 400, 'Add at least one quiz question.');
  return { questions, pass: integer(input.pass ?? 70, 1, 100), limit: integer(input.limit ?? 3, 1, 20), time: integer(input.time ?? 0, 0, 180) };
}
function studyQuestions(value) {
  assert(Array.isArray(value), 400, 'Add a list of questions and answers for this topic.');
  return value.map(entry => {
    assert(entry && typeof entry === 'object', 400, 'Check the topic questions and answers.');
    return { question: string(entry.question, 300), answer: string(entry.answer, 8000) };
  });
}

function practiceMetadata(item) {
  return {
    ...(item.skillIds !== undefined && { skillIds: [...new Set(list(item.skillIds, 8).map(value => {
      assert(skillIds.has(value), 400, 'Select a supported skill.');
      return value;
    }))] }),
    ...(item.challenge !== undefined && { challenge: optional(item.challenge, 1200) }),
    ...(item.studyQuestions !== undefined && { studyQuestions: studyQuestions(item.studyQuestions) }),
  };
}
export async function courseData(input, ownerId, existing, assetScope = {}) {
  const knownSections = new Set(existing?.sections.map(section => section._id));
  const knownLessons = new Map(existing && lessons(existing).map(lesson => [lesson._id, lesson]));
  const used = new Set();
  function draftId(candidate, known) {
    if (!known.has(candidate)) return id();
    assert(!used.has(candidate), 400, 'Use each section or lesson only once.');
    used.add(candidate);
    return candidate;
  }
  const authored = existing ? (input.sections ?? existing.sections) : input.sections?.length ? input.sections : (await curriculumTemplate(input.title || '',input.description || '')).sections;
  const sections = list(authored, 40).map(section => {
    assert(section && typeof section === 'object', 400, 'Check the curriculum sections.');
    assert(section.level == null || section.level === '' || courseLevels.includes(section.level), 400, 'Select a valid section level.');
    return {
    _id: draftId(section._id, knownSections),
    title: string(section.title, 100),
    ...(courseLevels.includes(section.level) && { level: section.level }),
    lessons: list(section.lessons, 50).map(item => {
      assert(item && typeof item === 'object', 400, 'Check the curriculum lessons.');
      assert(lessonTypes.includes(item.type), 400, 'Select a supported lesson type.');
      const fileId = optional(item.fileId, 40);
      const youtubeId = youtubeVideoId(item.youtubeId);
      assert(!youtubeId || (item.preview === true && ['text', 'video'].includes(item.type) && !fileId), 400, 'YouTube is available for public preview videos.');
      return {
        _id: draftId(item._id, knownLessons), title: string(item.title, 120), type: item.type,
        minutes: integer(item.minutes, 1, 480), preview: item.type !== 'quiz' && item.preview === true,
        required: item.required !== false, content: optional(item.content, 16000), fileId,
        ...practiceMetadata({ ...item, studyQuestions: item.studyQuestions === undefined ? knownLessons.get(item._id)?.studyQuestions : item.studyQuestions }),
        ...(item.contentFormat === 'markdown' && { contentFormat: 'markdown' }),
        ...(youtubeId && { youtubeId }),
        ...(item.type === 'quiz' ? { quiz: quiz(item.quiz) } : {}),
        ...(item.type === 'video' && fileId && item.downloadAllowed === true && {downloadAllowed:true}),
      };
    }),
    };
  });
  assert(lessons({ sections }).length <= 120, 400, 'Use at most 120 lessons per course.');
  const assetIds = [...new Set(sections.flatMap(section => section.lessons).map(lesson => lesson.fileId).filter(Boolean))];
  const assets = await db('assets').find({ _id: { $in: assetIds }, ownerId, ...assetScope }, { projection: { type: 1 } }).toArray();
  const assetTypes = new Map(assets.map(asset => [asset._id, asset.type]));
  for (const lesson of sections.flatMap(section => section.lessons)) {
    assert(!lesson.fileId || assetTypes.has(lesson.fileId), 400, 'Some lesson attachments no longer belong to this instructor.');
    assert(lesson.type !== 'video' || lesson.youtubeId || assetTypes.get(lesson.fileId)?.startsWith('video/'), 400, 'Attach an MP4 or WebM file to video lessons.');
    assert(lesson.type !== 'resource' || lesson.fileId, 400, 'Attach a file to resource lessons.');
  }
  return { ...await courseDetails(input, ownerId, assetScope), sections };
}
async function courseDetails(input, ownerId, assetScope = {}) {
  assert(courseLevels.includes(input.level), 400, 'Select a skill level.');
  const instructorId = optional(input.instructorId, 60);
  if (instructorId) {
    const instructor = await db('users').findOne({ _id: instructorId, role: 'instructor', status: 'active' }, { projection: { _id: 1 } });
    assert(instructor, 400, 'Select an active instructor.');
  }
  const thumbnailId = optional(input.thumbnailId, 40);
  if (thumbnailId) {
    const thumbnail = await db('assets').findOne({ _id: thumbnailId, ownerId, ...assetScope, type: { $in: ['image/jpeg', 'image/png'] } }, { projection: { _id: 1 } });
    assert(thumbnail, 400, 'Choose a JPG or PNG thumbnail you own.');
  }
  return {
    thumbnailId,
    ...(instructorId && { instructorId }),
    title: string(input.title, 100), subtitle: string(input.subtitle, 240), description: optional(input.description, 6000),
    category: string(input.category, 65), level: input.level, language: string(input.language, 40),
    currency: 'usd', price: integer(input.price ?? 0, 0, 999999),
    theme: ['course', 'react', 'node', 'express', 'mongo', 'html', 'css', 'javascript'].includes(input.theme) ? input.theme : 'react',
    tags: list(input.tags ?? [], 15).map(tag => string(tag, 30)),
    outcomes: list(input.outcomes ?? [], 20).map(x => string(x, 200)), prerequisites: optional(input.prerequisites, 1000),
    certificate: { enabled: input.certificate?.enabled !== false, requireQuizPass: input.certificate?.requireQuizPass !== false },
    updatedAt: now(),
  };
}
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const publicMetrics = [
  { $lookup: { from: 'enrollments', localField: '_id', foreignField: 'courseId', pipeline: [{ $match: { status: 'active' } }, { $count: 'total' }], as: 'enrollmentStats' } },
  { $lookup: { from: 'reviews', localField: '_id', foreignField: 'courseId', pipeline: [{ $group: { _id: null, average: { $avg: '$rating' }, total: { $sum: 1 } } }], as: 'reviewStats' } },
  { $set: { enrolledCount: { $ifNull: [{ $first: '$enrollmentStats.total' }, 0] }, rating: { $ifNull: [{ $first: '$reviewStats.average' }, 0] }, reviewCount: { $ifNull: [{ $first: '$reviewStats.total' }, 0] } } },
];
export const courses = Router();
courses.post('/studio/curriculum-template', role('admin','instructor'), async(req,res)=>{
  await throttle('curriculum-template:'+req.user._id,3,60000);
  res.json(await curriculumTemplate(string(req.body.title,100),optional(req.body.description,6000)));
});
courses.get('/catalog-stats', async (req, res) => {
  const ids = (await db('courses').find({ status: 'published' }, { projection: { _id: 1 } }).toArray()).map(c => c._id);
  const [learners, certificates] = await Promise.all([
    db('enrollments').aggregate([{ $match: { status: 'active', courseId: { $in: ids } } }, { $group: { _id: '$userId' } }, { $count: 'total' }]).next(),
    db('enrollments').countDocuments({ status: 'active', courseId: { $in: ids }, 'certificate.code': { $exists: true }, 'certificate.revokedAt': { $exists: false } }),
  ]);
  const quotes = await db('reviews').find({ courseId: { $in: ids }, rating: { $gte: 4 }, showcase: true }, { projection: { name: 1, comment: 1, courseId: 1 } }).sort({ updatedAt: -1 }).limit(3).toArray();
  res.json({ courses: ids.length, learners: learners?.total ?? 0, certificates, quotes });
});
courses.get('/catalog', async (req, res) => {
  const filter = { status: 'published' };
  const instructorId = req.query.instructorId;
  if (instructorId) filter.$and = [instructorCourses(instructorId)];
  const search = optional(req.query.q, 100);
  if (search) {
    const terms = search.split(/\s+/).slice(0, 10).map(term => {
      const regex = /^(full|complete)$/i.test(term) ? /(?:full|complete)/i : new RegExp(escape(term), 'i');
      return { $or: ['title', 'subtitle', 'description', 'category', 'tags'].map(key => ({ [key]: regex })) };
    });
    filter.$and = [...(filter.$and || []), ...terms];
  }
  for (const key of ['category', 'language']) if (req.query[key]) filter[key] = string(req.query[key], 80);
  if (req.query.level) {
    const level = string(req.query.level, 80);
    filter.$or = [{ level }, { 'sections.level': level }];
  }
  if (req.query.price === 'free') filter.price = 0;
  if (req.query.price === 'paid') filter.price = { $gt: 0 };
  const maximum = Number(req.query.duration);
  const pipeline = [{ $match: filter }];
  if (Number.isInteger(maximum) && maximum > 0) {
    pipeline.push({ $addFields: { duration: { $sum: { $map: { input: '$sections', in: { $sum: '$$this.lessons.minutes' } } } } } }, { $match: { duration: { $lte: maximum } } });
  }
  pipeline.push(...publicMetrics);
  const minimumRating = Number(req.query.rating);
  if (Number.isFinite(minimumRating) && minimumRating > 0 && minimumRating <= 5) pipeline.push({ $match: { rating: { $gte: minimumRating } } });
  const sorting = Object.freeze({ newest: { createdAt: -1 }, popular: { enrolledCount: -1 }, rating: { rating: -1, reviewCount: -1 }, price: { price: 1 }, 'price-desc': { price: -1 } });
  const selection = typeof req.query.sort === 'string' && Object.hasOwn(sorting, req.query.sort) ? sorting[req.query.sort] : { featured: -1, rank: 1 };
  const page = Math.max(1, Math.min(Number.parseInt(req.query.page, 10) || 1, 1000));
  const [result, categories, languages] = await Promise.all([
    db('courses').aggregate([...pipeline, { $sort: { ...selection, title: 1, _id: 1 } }, { $facet: { items: [{ $skip: (page - 1) * 12 }, { $limit: 12 }], total: [{ $count: 'count' }] } }]).next(),
    db('courses').distinct('category', { status: 'published' }),
    db('courses').distinct('language', { status: 'published' }),
  ]);
  const users = await instructors(result.items);
  res.json({ items: result.items.map(course => summary(course, users.get(instructorFor(course)))), total: result.total[0]?.count ?? 0, categories, languages, page });
});
export async function courseDetail(req,res,scope={}) {
  const course = await db('courses').aggregate([{ $match: { _id: req.params.courseId, status: 'published', ...scope } }, ...publicMetrics]).next();
  assert(course, 404, 'Course not found.');
  const owner = await db('users').findOne({ _id: instructorFor(course) }, { projection: NAME_PROJECTION });
  const enrolled = req.user?.role === 'student' && !!await db('enrollments').findOne({ userId: req.user._id, courseId: course._id, ...activeEnrollment() });
  const reviews = await db('reviews').find({ courseId: course._id }, { projection: { rating: 1, comment: 1, name: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(20).toArray();
  const ownReview = enrolled ? await db('reviews').findOne({ courseId: course._id, userId: req.user._id }, { projection: { rating: 1, comment: 1, showcase: 1 } }) : null;
  const checkout = {
    available: course.demoOnly !== true && course.price > 0 && stripeCheckoutConfigured(),
    demoAvailable: course.price > 0 && demo(),
  };
  res.json({ ...summary(course, owner), reviews, ownReview, checkout, description: course.description, outcomes: course.outcomes, prerequisites: course.prerequisites, sections: course.sections.map(section => ({ _id: section._id, title: section.title, level: section.level, lessons: offer({ sections: [section] }) })), enrolled });
}
courses.get('/catalog/:courseId', (req,res)=>courseDetail(req,res));
courses.get('/catalog/:courseId/thumbnail', async (req, res) => {
  const course = await db('courses').findOne({ _id: req.params.courseId, status: 'published' }, { projection: { thumbnailId: 1 } });
  const asset = course?.thumbnailId && await db('assets').findOne({ _id: course.thumbnailId, type: { $in: ['image/jpeg', 'image/png'] } });
  assert(asset, 404, 'Thumbnail not found.');
  res.type(asset.type).send(Buffer.from(asset.bytes.value()));
});
courses.put('/catalog/:courseId/reviews', role('student'), async (req, res) => {
  const courseId = req.params.courseId;
  const userId = req.user._id;
  const [course, record] = await Promise.all([
    db('courses').findOne({ _id: courseId, status: 'published' }),
    db('enrollments').findOne({ courseId, userId, ...activeEnrollment() }),
  ]);
  assert(course && record, 403, 'Enroll before reviewing this course.');
  const comment = req.body.comment === undefined ? undefined : string(req.body.comment, 1000, 10);
  const rating = integer(req.body.rating, 1, 5);
  const key = { courseId, userId };
  const updatedAt = now();
  const review = { rating, ...(comment !== undefined && {comment}), name: req.user.name,
    ...(req.body.showcase !== undefined && {showcase:req.body.showcase===true}), updatedAt };
  await validateRecord(Review, { ...key, showcase:false, ...review, createdAt: updatedAt });
  await db('reviews').updateOne(key, { $set: review, $setOnInsert: { createdAt: updatedAt, ...(req.body.showcase===undefined && {showcase:false}) } }, { upsert: true });
  res.json({ ok: true });
});
courses.get('/studio', role(), async (req, res) => {
  const scoped = await readStaff(req, 'list'); if (scoped) return res.json(scoped.value);
  const context=authorizationFor(req);requirePermission(context,'courses.read');
  const filter = staffCourses(req.user);
  const paginated = req.query.page !== undefined;
  const page = paginated ? integer(Number(req.query.page), 1, 10000) : 1;
  if (paginated && req.query.status !== 'all' && req.query.status !== undefined) {
    assert(courseStatuses.includes(req.query.status), 400, 'Select a valid course status.');
    filter.status = req.query.status;
  }
  const limit = paginated ? 25 : 100;
  const [items, total] = await Promise.all([
    db('courses').find(filter).sort({ updatedAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).toArray(),
    paginated ? db('courses').countDocuments(filter) : null,
  ]);
  const directory=hasPermission(context,'students.read'),progressAccess=hasPermission(context,'progress.read'),sales=hasPermission(context,'sales.read');
  const counts = directory||progressAccess ? await db('enrollments').aggregate([
    { $match: { courseId: { $in: items.map(c => c._id) }, status: 'active', ...(req.user.role==='instructor'&&{tenantId:{$exists:false}}) } },
    { $group: { _id: '$courseId', ...(directory&&{enrolled:{$sum:1}}), ...(progressAccess&&{engaged:{$sum:{$cond:[{$gt:[{$size:'$completed'},0]},1,0]}},finished:{$sum:{$cond:['$finishedAt',1,0]}}}) } },
  ]).toArray() : [];
  const ids = items.map(course => course._id);
  const [revenue, recent] = await Promise.all([
    sales ? db('orders').aggregate([{ $match: { courseId: { $in: ids }, status: 'paid' } }, { $group: { _id: '$courseId', amount: { $sum: '$amount' } } }]).toArray() : [],
    directory ? db('enrollments').find({ courseId: { $in: ids }, status: 'active' }, { projection: { courseId: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(8).toArray() : undefined,
  ]);
  const staff = await instructors(items);
  res.json({ ...(directory&&{recent}), ...(paginated && { page, pages: Math.max(1, Math.ceil(total / limit)) }), items: items.map(c => {const metrics=metricView(context,counts.find(x=>x._id===c._id));return {...summary(c,staff.get(instructorFor(c))),...(sales&&{revenue:revenue.find(r=>r._id===c._id)?.amount??0}),status:c.status,demoOnly:c.demoOnly===true,reviewNote:c.reviewNote,featured:c.featured===true,...(Object.keys(metrics).length&&{metrics})};}) });
});
courses.get('/studio/:courseId/roster', role(), async (req, res) => {
  const scoped = await readStaff(req, 'roster'); if (scoped) return res.json(scoped.value);
  const context=authorizationFor(req);requirePermission(context,'courses.read');
  const course = await db('courses').findOne({ _id: req.params.courseId, ...staffCourses(req.user) });
  requireCourseRead(context,course);
  requirePermission(context,'students.read');
  const records=await db('enrollments').find({courseId:course._id,status:'active',...(req.user.role==='instructor'&&{tenantId:{$exists:false}})},{projection:enrollmentProjection(context)}).sort({createdAt:-1}).limit(100).toArray();
  const roster=await db('users').find({_id:{$in:records.map(r=>r.userId)}},{projection:NAME_PROJECTION}).toArray();
  const names=new Map(roster.map(u=>[u._id,u.name]));
  const curriculum = lessons(course);
  const rows = records.filter(record => names.has(record.userId)).map(record => studentView(context, record, names.get(record.userId), curriculum));
  if (inDemoWorkspace() && req.user.demoCourseCreator === true && rows.length < 100) {
    const history = await db('demoRosterHistory').find({ courseId: course._id, instructorId: req.user._id },
      { projection: { ...enrollmentProjection(context), name: 1 } }).sort({ createdAt: -1, _id: 1 }).limit(100 - rows.length).toArray();
    rows.push(...history.map(record => ({ ...studentView(context, record, record.name, curriculum), historical: true })));
  }
  res.json(rows);
});
courses.patch('/studio/:courseId/catalog', role('admin','instructor'), async (req, res) => {
  const category = string(req.body.category, 65);
  const tags = list(req.body.tags, 15).map(tag => string(tag, 30));
  const featured = req.body.featured === true;
  const result = await db('courses').updateOne({ _id: req.params.courseId, status: 'published', ...staffCourses(req.user) }, { $set: { category, tags, ...(req.user.role==='admin'&&{featured,rank:featured?-1:100}), updatedAt: now() } });
  assert(result.matchedCount, 404, 'Published course not found.');
  await audit(req.user._id, 'course.catalog_updated', req.params.courseId, { category, tags, featured });
  res.json({ ok: true });
});
courses.get('/studio/instructors', role('admin'), async (req, res) => {
  const items = await db('users').find({ role: 'instructor', status: 'active' }, { projection: NAME_PROJECTION })
    .sort({ name: 1, _id: 1 }).toArray();
  res.json(items);
});
async function hasLearnerHistory(courseId) {
  const matches=await Promise.all(['enrollments','orders','demoPayments'].map(name=>
    db(name).findOne({courseId},{projection:{_id:1}})));
  return matches.some(Boolean);
}
const draftStatuses=['draft','rejected'];
async function canEditCurriculum(course) {
  return draftStatuses.includes(course.status) ||
    (course.status==='unpublished' && !await hasLearnerHistory(course._id));
}
courses.get('/studio/:courseId', role(), async (req, res) => {
  const scoped = await readStaff(req, 'detail'); if (scoped) return res.json(scoped.value);
  const context=authorizationFor(req);requirePermission(context,'courses.read');
  const course = await db('courses').findOne({ _id: req.params.courseId, ...staffCourses(req.user) });
  requireCourseRead(context,course);
  res.json({...course,canEditCurriculum:await canEditCurriculum(course)});
});
function studioAssets(user, course) {
  if (user.role !== 'instructor' || user._id === course.ownerId) return {};
  return {$or:[
    {_id:{$in:[course.thumbnailId,...lessons(course).map(lesson=>lesson.fileId)].filter(Boolean)}},
    {studioUploaderId:user._id,studioCourseId:course._id},
  ]};
}
courses.post('/studio/assets', role('admin','instructor'), async (req, res) => {
  const extensions = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'application/pdf': '.pdf', 'text/plain': '.txt', 'application/zip': '.zip', 'image/png': '.png', 'image/jpeg': '.jpg' };
  const { type, data, forCourseId } = req.body;
  let ownerId = req.user._id;
  if (forCourseId) {
    const course = await db('courses').findOne({ _id: string(forCourseId, 60), status: { $ne: 'archived' }, ...staffCourses(req.user) }, { projection: { ownerId: 1 } });
    assert(course, 404, 'Editable course not found.');
    ownerId = course.ownerId;
  }
  assert(typeof type === 'string' && Object.hasOwn(extensions, type) && typeof data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(data), 400, 'Choose a supported file.');
  const bytes = Buffer.from(data, 'base64');
  assert(bytes.length && bytes.length <= 8 * 1024 * 1024, 413, 'Choose a file under 8 MB.');
  if (type === 'video/mp4') assert(bytes.length >= 12 && bytes.toString('ascii', 4, 8) === 'ftyp', 400, 'This file is not a supported MP4.');
  if (type === 'video/webm') assert(bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])), 400, 'This file is not a supported WebM.');
  const name = string(req.body.name, 120).replace(/[^A-Za-z0-9_ .-]/g, '_');
  const _id = id();
  await db('assets').insertOne({ _id, ownerId, ...(req.user.role==='instructor'&&forCourseId&&{studioUploaderId:req.user._id,studioCourseId:forCourseId}), type, name: name.toLowerCase().endsWith(extensions[type]) ? name : name + extensions[type], bytes, createdAt: now() });
  res.status(201).json({ _id });
});
async function adminLessonRecommendations(req, res) {
  if (req.method === 'POST') await throttle('recommendation-refresh:' + req.user._id, 15, 60000);
  const course = await db('courses').findOne({ _id: req.params.courseId, status: { $ne: 'archived' }, ...staffCourses(req.user) });
  const lesson = course && lessons(course).find(item => item._id === req.params.lessonId);
  assert(lesson, 404, 'Lesson not found.');
  res.json(await lessonRecommendations(course, lesson, req.method === 'POST', req.user._id));
}
courses.get('/studio/:courseId/lessons/:lessonId/recommendations', role('admin','instructor'), adminLessonRecommendations);
courses.post('/studio/:courseId/lessons/:lessonId/recommendations', role('admin','instructor'), adminLessonRecommendations);

function scheduleVideoDiscovery(course) {
  return queueCourseVideos(course).catch(error => console.error('Could not queue course video discovery:', error.name));
}

courses.put('/studio/:courseId/lessons/:lessonId/video', role('admin','instructor'), async (req, res) => {
  const course = await db('courses').findOne({ _id: req.params.courseId, status: { $ne: 'archived' }, ...staffCourses(req.user) });
  assert(course, 404, 'Editable course not found.');
  const lesson = lessons(course).find(item => item._id === req.params.lessonId);
  assert(lesson && ['text', 'video'].includes(lesson.type), 404, 'Editable lesson not found.');
  const youtubeId = youtubeVideoId(req.body.youtubeUrl);
  const fileId = optional(req.body.fileId, 40);
  const preview = req.body.preview;
  assert(typeof preview === 'boolean' && (!youtubeId || (preview && !fileId)), 400, 'YouTube is available for public preview videos.');
  assert(youtubeId || fileId || lesson.content?.trim(), 400, 'Attach a video or add lesson notes before removing its video.');
  if (fileId) {
    const file = await db('assets').findOne({ _id: fileId, ownerId: course.ownerId, ...studioAssets(req.user,course), type: { $in: ['video/mp4', 'video/webm'] } }, { projection: { _id: 1 } });
    assert(file, 400, 'Choose a video uploaded to this course.');
  }
  const updated = { ...lesson, type: fileId ? 'video' : youtubeId ? lesson.type : 'text', preview, fileId };
  if (fileId && (req.body.downloadAllowed === true || (req.body.downloadAllowed === undefined && fileId === lesson.fileId && lesson.downloadAllowed))) updated.downloadAllowed = true;
  else delete updated.downloadAllowed;
  delete updated.youtubeId;
  if (youtubeId) updated.youtubeId = youtubeId;
  const sections = course.sections.map(section => ({ ...section, lessons: section.lessons.map(item => item._id === lesson._id ? updated : item) }));
  await validateRecord(Course, { ...course, sections });
  const updatedAt = now();
  const change = await db('courses').updateOne({ _id: course._id, updatedAt: course.updatedAt, status: course.status, ...staffCourses(req.user) },
    { $set: { sections, updatedAt } });
  assert(change.matchedCount, 409, 'The course changed. Reload and try again.');
  await audit(req.user._id, 'course.lesson_video_updated', course._id, { lessonId: lesson._id, preview });
  await scheduleVideoDiscovery({ ...course, sections, updatedAt });
  res.json(updated);
});
courses.post('/studio/demo-courses', role('instructor'), async (req, res) => {
  assert(demo() && req.user.demoSubscription === true, 403, 'Activate a demo instructor subscription first.');
  const title = string(req.body.title, 100), subtitle = string(req.body.subtitle, 240);
  const content = string(req.body.content, 6000);
  await throttle('demo-course:' + req.user._id, 12, 86400000);
  const ownerId = req.user._id;
  const course = {
    ...await courseData({
      title, subtitle, description: subtitle, category: 'General', language: 'English', level: 'Beginner',
      sections: [{ title: 'Getting started', lessons: [{ title: 'First lesson', type: 'text', minutes: 8, content }] }],
    }, ownerId),
    _id: id(), ownerId, instructorId: ownerId, status: 'draft', rank: 100, createdAt: now(), demoOnly: true,
  };
  await validateRecord(Course, course);
  await db('courses').insertOne(course);
  res.status(201).json({ _id: course._id });
});

courses.post('/studio', role('admin','instructor'), async (req, res) => {
  const instructor=req.user.role==='instructor';
  const input=instructor?{...req.body,instructorId:req.user._id}:req.body;
  const course = { ...await courseData(input, req.user._id), _id: id(), ownerId: req.user._id, ...(instructor&&req.user.demoSubscription&&{demoOnly:true}), status: 'draft', rank: 100, createdAt: now() };
  await validateRecord(Course, course);
  await db('courses').insertOne(course);
  await audit(req.user._id, 'course.created', course._id);
  await scheduleVideoDiscovery(course);
  res.status(201).json(course);
});
courses.put('/studio/:courseId', role('admin','instructor'), async (req, res) => {
  const existing = await db('courses').findOne({ _id: req.params.courseId, status: { $ne: 'archived' }, ...staffCourses(req.user) });
  assert(existing, 404, 'Editable course not found.');
  const aiJobs=db('aiCourseJobs');
  const aiJob=existing._id.startsWith('ai-') && await aiJobs.findOne({courseId:existing._id,tenantId:{$exists:false}},{projection:{_id:1}});
  const editLeaseToken=aiJob ? id() : null;
  const aiLease=aiJob && await aiJobs.findOneAndUpdate({_id:aiJob._id,status:{$nin:['queued','running','persisting']},
    $or:[{editLeaseUntil:{$exists:false}},{editLeaseUntil:{$lte:now()}}]},
    {$set:{editLeaseToken,editLeaseUntil:new Date(Date.now()+120000)}},{returnDocument:'after'});
  assert(!aiJob || aiLease,409,'Wait for AI generation or the other edit to finish before saving.');
  try {
    const draft = draftStatuses.includes(existing.status);
    const editSections=draft || (req.body.editCurriculum===true && await canEditCurriculum(existing));
    assert(!req.body.editCurriculum || editSections,409,'Only drafts and unpublished courses without learner or payment history can change curriculum structure.');
    const instructor=req.user.role==='instructor';
    const input = { ...req.body, instructorId: instructor ? existing.instructorId : req.body.instructorId ?? existing.instructorId };
    const assetScope=studioAssets(req.user,existing);
    const update = editSections ? await courseData(input, existing.ownerId, existing, assetScope) : await courseDetails(input, existing.ownerId, assetScope);
    delete update.currency;
    // Published and unpublished courses retain the curriculum IDs used by enrollments.
    if (!editSections) {
      delete update.certificate;
      if (Array.isArray(input.sections)) {
        const authored = new Map(list(input.sections, 40).flatMap(section => list(section?.lessons, 50))
          .filter(lesson => lesson?._id && (lesson.skillIds !== undefined || lesson.challenge !== undefined || lesson.studyQuestions !== undefined))
          .map(lesson => [lesson._id, practiceMetadata(lesson)]));
        if (authored.size) update.sections = existing.sections.map(section => ({
          ...section,
          lessons: section.lessons.map(lesson => authored.has(lesson._id) ? { ...lesson, ...authored.get(lesson._id) } : lesson),
        }));
      }
    }
    const status = draft ? 'draft' : existing.status;
    const omittedInstructor = input.instructorId === '';
    const merged = { ...existing, ...update, status };
    if (omittedInstructor) delete merged.instructorId;
    await validateRecord(Course, merged);
    const course = await db('courses').findOneAndUpdate({ _id: existing._id, status: existing.status, updatedAt: existing.updatedAt, ...staffCourses(req.user) },
      { $set: { ...update, status }, ...(omittedInstructor && { $unset: { instructorId: '' } }) }, { returnDocument: 'after' });
    assert(course, 409, 'The course changed. Reload and try again.');
    if(editSections){
      const lessonIds=lessons(course).filter(lesson=>lesson.type!=='quiz').map(lesson=>lesson._id);
      await db('courseVideoAssignments').deleteMany({courseId:course._id,tenantId:{$exists:false},lessonId:{$nin:lessonIds}});
      if(aiLease){
        const titles=new Map(lessons(course).map(lesson=>[lesson._id,lesson.title]));
        await aiJobs.updateOne({_id:aiLease._id,editLeaseToken},{
          $set:{title:course.title,media:(aiLease.media||[]).filter(entry=>lessonIds.includes(entry.lessonId))
            .map(entry=>({...entry,lessonTitle:titles.get(entry.lessonId)})),updatedAt:now()},
        });
      }
    }
    await audit(req.user._id, 'course.updated', course._id);
    await scheduleVideoDiscovery(course);
    res.json({...course,canEditCurriculum:await canEditCurriculum(course)});
  } finally {
    if(aiLease)await aiJobs.updateOne({_id:aiLease._id,editLeaseToken},{$unset:{editLeaseToken:'',editLeaseUntil:''}})
      .catch(error=>console.error('Could not release the course edit lease:',error.name));
  }
});
courses.delete('/studio/:courseId', role('admin','instructor'), async (req, res) => {
  const filter = { _id: req.params.courseId, status: { $in: ['draft', 'rejected'] }, ...staffCourses(req.user) };
  if(req.user.role==='instructor')assert(await db('courses').findOne(filter,{projection:{_id:1}}),404,'Draft not found.');
  const linked = await Promise.all(['enrollments', 'orders', 'reviews', 'demoPayments'].map(collection =>
    db(collection).findOne({ courseId: req.params.courseId }, { projection: { _id: 1 } })));
  assert(linked.every(record => !record), 409, 'Archive this course to preserve linked learner and payment records.');
  const removed = await db('courses').deleteOne(filter);
  assert(removed.deletedCount, 409, 'Only unused drafts or rejected courses can be deleted.');
  await audit(req.user._id, 'course.deleted', req.params.courseId);
  res.json({ ok: true });
});
export async function setCourseStatus(courseId, to, actorId, note, options = {}) {
  await guardLegacyCourse(courseId);
  assert(courseStatuses.includes(to), 400, 'Invalid course status.');
  const transitions = { review: ['draft'], published: ['draft', 'review', 'unpublished'], rejected: ['review'], unpublished: ['published', 'archived'], archived: ['unpublished', 'rejected', 'draft'] };
  assert(transitions[to], 400, 'Unsupported status change.');
  const filter = { _id: courseId, status: { $in: transitions[to] }, ...(options.instructor&&staffCourses({role:'instructor',_id:actorId})) };
  const existing = await db('courses').findOne(filter);
  assert(existing, 409, 'This course cannot move to that status.');
  if (to === 'review' || to === 'published') {
    if (existing.demoOnly === true) {
      assert(demo() && (courseId.startsWith('ai-') || options.instructor), 403, 'This demo course stays private.');
      if (to === 'published') assert(options.instructor || ['review','unpublished'].includes(existing.status) ||
        (options.demoSelfPublish === true && existing.ownerId === actorId && existing.status === 'draft'), 409, 'Submit this demo course for admin review first.');
    }
    if(courseId.startsWith('ai-'))assert(!await db('aiCourseJobs').findOne({courseId,$or:[{status:{$in:['queued','running','persisting']}},{editLeaseUntil:{$gt:now()},...(options.aiLeaseToken&&{editLeaseToken:{$ne:options.aiLeaseToken}})}]}),409,'Wait for AI draft generation to finish.');
    const items = lessons(existing);
    assert(existing.description && existing.outcomes.length && items.some(lesson => lesson.required) && items.every(lesson => lesson.type !== 'text' || lesson.content), 400, 'Add a description, learning outcomes, and content for every text lesson. Mark at least one lesson required.');
  }
  const course = await db('courses').findOneAndUpdate({ ...filter, updatedAt: existing.updatedAt }, {
    $set: { status: to, reviewNote: optional(note, 1000), updatedAt: now() },
  }, { returnDocument: 'after' });
  assert(course, 409, 'The course changed. Reload and try again.');
  await audit(actorId, 'course.' + to, course._id);
  if (to === 'published') await scheduleVideoDiscovery(course);
  return course;
}
courses.post('/studio/:courseId/status', role('admin','instructor'), async (req, res) => {
  const instructor=req.user.role==='instructor';
  res.json(await setCourseStatus(req.params.courseId, req.body.status, req.user._id, req.body.note, {instructor}));
});
