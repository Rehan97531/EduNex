import { Router } from 'express';
import { role } from './auth.js';
import { activeEnrollment, assert, id, now, optional, string, throttle } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { getPublicYouTubeVideo, videoSnapshots } from './youtube.js';
import {catalogVideo} from './youtube-catalog.js';
import { parseYouTubeVideoId } from '../shared/youtube.js';

export const videoLibrary = Router();
const route = '/videos/library';

videoLibrary.get('/videos/course-options', role('student'), async (req, res) => {
  const records = await db('enrollments').find({ userId: req.user._id, ...activeEnrollment() }, { projection: { courseId: 1 } }).toArray();
  const enrolled = new Set(records.map(item => item.courseId));
  const courses = await db('courses').find({ $or: [{ status: 'published' }, { _id: { $in: [...enrolled] } }] },
    { projection: { title: 1 } }).sort({ title: 1, _id: 1 }).toArray();
  res.json(courses.map(course => ({ ...course, enrolled: enrolled.has(course._id) })));
});
const library = () => db('studentVideos');
const recordView=(item,video)=>({...item,video:video||item.video||{id:item.videoId,title:'YouTube video '+item.videoId}});

videoLibrary.get(route, role('student'), async (req, res) => {
  const userId = req.user._id;
  const q = optional(req.query.q,100);
  const pattern = q && new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),'i');
  const courseId=optional(req.query.courseId,60);
  const metadata=pattern ? await db('youtubeVideoMetadata').find({expiresAt:{$gt:now()},$or:[{'video.title':pattern},{'video.channel':pattern}]},{projection:{_id:1}}).limit(300).toArray() : [];
  const filter={...(courseId&&{courseId}),...(pattern&&{$or:[...['video.title','video.channel','topic','videoId'].map(key=>({[key]:pattern})),{videoId:{$in:metadata.map(item=>item._id)}}]})};
  const [saved, recent] = await Promise.all([
    library().find({ userId, ...filter, savedAt: { $exists: true } }, { projection: { userId: 0 } }).sort({ savedAt: -1 }).limit(60).toArray(),
    library().find({ userId, watchedAt: { $exists: true } }, { projection: { userId: 0 } }).sort({ watchedAt: -1 }).limit(60).toArray(),
  ]);
  const snapshots=await videoSnapshots([...saved,...recent].map(item=>item.videoId),userId);
  const hydrate=item=>recordView(item,snapshots.get(item.videoId));
  res.json({ saved:saved.map(hydrate), recent:recent.map(hydrate) });
});

videoLibrary.get(route + '/:videoId', role('student'), async (req, res) => {
  const videoId = req.params.videoId;
  assert(parseYouTubeVideoId(videoId) === videoId, 400, 'Choose a valid YouTube video.');
  const item=await library().findOne({_id:req.user._id+':'+videoId},{projection:{userId:0}});
  const video=item&&(await videoSnapshots([videoId],req.user._id)).get(videoId);
  res.json({item:item?recordView(item,video):null});
});

videoLibrary.put(route + '/:videoId', role('student'), async (req, res) => {
  const videoId = req.params.videoId;
  assert(parseYouTubeVideoId(videoId) === videoId, 400, 'Choose a valid YouTube video.');
  const { saved, position, note, courseId, topic, learningId } = req.body;
  assert(saved === undefined || typeof saved === 'boolean', 400, 'Choose a valid saved status.');
  assert(position === undefined || (Number.isSafeInteger(position) && position >= 0 && position <= 86400), 400, 'Choose a valid playback position.');
  assert(saved !== undefined || position !== undefined || note !== undefined, 400, 'Choose a library update.');
  const text = note === undefined ? undefined : optional(note,6000);
  const context = courseId ? string(courseId,60) : '';
  const topicText = topic === undefined ? undefined : optional(topic,200);
  const userId = req.user._id;
  if(learningId)assert(await db('studentAdditionalLearning').findOne({_id:string(learningId,64),userId},{projection:{_id:1}}),404,'Learning topic not found.');
  await throttle('video-library:' + userId, 90, 60000);
  const _id = userId + ':' + videoId;
  const existing = await library().findOne({ _id });
  if (!existing && saved === false && position === undefined && text === undefined) return res.json({ item: null });
  if (context && context !== existing?.courseId) assert(await db('enrollments').findOne({userId,courseId:context,...activeEnrollment()}),403,'Choose an enrolled course.');
  const video = existing ? (await videoSnapshots([videoId],userId)).get(videoId) : await getPublicYouTubeVideo(videoId,userId);
  assert(existing || video, 404, 'This public video is unavailable.');
  const catalog = catalogVideo(videoId);
  const time = now();
  const patch = { ...(saved === true && { savedAt: time }), ...(position !== undefined && { position, watchedAt: time }),
    ...(text !== undefined && { note:text }), ...(context && { courseId:context }), ...(topicText !== undefined && {topic:topicText}) };
  const item = await library().findOneAndUpdate({ _id }, {
    $setOnInsert: { userId, videoId, ...(catalog&&{video:catalog}), createdAt: time },
    ...(Object.keys(patch).length && { $set: patch }),
    ...(saved === false && { $unset: { savedAt: '' } }),
    ...(learningId&&{$addToSet:{learningIds:learningId}}),
  }, { upsert: true, returnDocument: 'after', projection: { userId: 0 } });
  res.json({item:recordView(item,video)});
});



