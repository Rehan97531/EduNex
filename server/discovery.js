import { Router } from 'express';
import { optional, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { canonicalVideoChannel, searchVideoCatalog } from './youtube-catalog.js';
import { enrolledCourseIds } from './skill-activity.js';

export const discovery = Router();

discovery.get('/discovery', async (req, res) => {
  const query = optional(req.query.q, 100);
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  await throttle('discovery:' + (req.user?._id || req.ip), 45, 60000);
  const courseIds = await enrolledCourseIds(req.user);
  const enrolled = new Set(courseIds);
  const access = { $or: [{ status: 'published' }, { _id: { $in: courseIds } }] };
  const filter = terms.length ? { $and: [access, ...terms.map(term => {
    const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return { $or: [...['title', 'description', 'category', 'tags', 'sections.lessons.title'].map(key => ({ [key]: pattern })),
      { _id: { $in: courseIds }, 'sections.lessons.challenge': pattern }] };
  })] } : access;
  const [courses, attempts] = await Promise.all([
    db('courses').find(filter, { projection: { title: 1, description: 1, category: 1, tags: 1, status: 1, 'sections.lessons._id': 1,
      'sections.lessons.title': 1, 'sections.lessons.preview': 1, 'sections.lessons.fileId': 1, 'sections.lessons.challenge': 1 } })
      .sort({ rank: 1, title: 1, _id: 1 }).limit(24).toArray(),
    req.user?.role === 'student' ? db('practiceAttempts').find({ userId: req.user._id, courseId: { $in: courseIds } },
      { projection: { courseId: 1, lessonId: 1, topic: 1, 'exercise.title': 1 } }).sort({ createdAt: -1 }).limit(40).toArray() : [],
  ]);
  const matches = text => terms.every(term => text.toLowerCase().includes(term));
  const rows = [];
  for (const course of courses) {
    const own = enrolled.has(course._id);
    const coursePath = course.status === 'published' ? '/courses/' + course._id : '/learn/' + course._id;
    const courseText = [course.title, course.category, course.description, ...(course.tags || [])].join(' ');
    if (matches(courseText)) rows.push({ kind: 'Courses', title: course.title, detail: course.category, path: coursePath, learnId: own ? course._id : undefined });
    if (!query) continue;
    for (const topic of course.sections.flatMap(section => section.lessons)) {
      const matchesTopic = matches(course.title + ' ' + topic.title);
      const matchesChallenge = own && topic.challenge && matches(course.title + ' ' + topic.title + ' ' + topic.challenge);
      if (!matchesTopic && !matchesChallenge) continue;
      const path = own ? '/learn/' + course._id + '/' + topic._id : topic.preview ? '/preview/' + course._id + '/' + topic._id : coursePath;
      if (matchesTopic) rows.push({ kind:'Lessons', title: topic.title, detail: course.title, path, learnId: own ? course._id : undefined });
      if (matchesTopic && topic.fileId && (own || topic.preview)) rows.push({ kind:'Resources', title:topic.title, detail:'Lesson resource · ' + course.title, path });
      if (matchesChallenge) rows.push({ kind:'Challenges', title:topic.title, detail:'Course challenge · ' + course.title,
        path:'/practice?' + new URLSearchParams({ course: course._id, lesson: topic._id, kind: 'challenge' }) });
    }
  }
  if (query) for (const attempt of attempts.filter(item => matches(item.exercise.title + ' ' + item.topic))) {
    rows.push({ kind:'Challenges', title:attempt.exercise.title, detail:attempt.topic, path:'/practice?attempt=' + attempt._id });
  }
  const publicCourses = courses.filter(course => course.status === 'published');
  const popular = query || !publicCourses.length ? [] : await db('activity').aggregate([
    { $match: { type: 'lesson.completed', courseId: { $in: publicCourses.map(course => course._id) },
      createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } },
    { $group: { _id: { courseId: '$courseId', lessonId: { $ifNull: ['$lessonId', { $arrayElemAt: [{ $split: ['$_id', ':'] }, -1] }] } }, count: { $sum: 1 } } },
    { $sort: { count: -1, '_id.courseId': 1, '_id.lessonId': 1 } }, { $limit: 8 },
  ]).toArray();
  const popularTopics = popular.flatMap(({ _id }) => {
    const course = publicCourses.find(item => item._id === _id.courseId);
    const topic = course?.sections.flatMap(section => section.lessons).find(item => item._id === _id.lessonId);
    if (!topic) return [];
    const path = enrolled.has(course._id) ? '/learn/' : topic.preview ? '/preview/' : '/courses/';
    return [{ id: course._id + ':' + topic._id, title: topic.title, course: course.title,
      path: path + course._id + (path === '/courses/' ? '' : '/' + topic._id) }];
  });
  const topicVideos = query ? searchVideoCatalog(query, '') : [];
  const videos = topicVideos.slice(0, 8);
  const namedChannelVideos = query ? searchVideoCatalog('', canonicalVideoChannel(query)) : [];
  const channels = [...new Set([...namedChannelVideos, ...topicVideos].map(video => video.channel))].slice(0, 20);
  res.json({ rows: ['Courses','Lessons','Resources','Challenges'].flatMap(kind => rows.filter(row => row.kind === kind).slice(0, 8)), videos, channels, popularTopics });
});
