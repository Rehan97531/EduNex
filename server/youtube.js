import { Router } from 'express';
import {createHash} from 'node:crypto';
import {channelNameKey,videoSearchQueries,hasSearchRelevance} from '../shared/video-search.js';
import { role } from './auth.js';
import { inDemoWorkspace, assert, audit, day, db, http, now, optional, string, throttle } from './db.js';
import { canonicalVideoChannel, catalogVideo, searchVideoCatalog } from './youtube-catalog.js';

const apiKey = () => inDemoWorkspace() ? undefined : process.env.YOUTUBE_DATA_API_KEY?.trim() || process.env.YOUTUBE_API_KEY?.trim();
const channelIdPattern = /^UC[A-Za-z0-9_-]{22}$/;
const pageTokenPattern = /^[A-Za-z0-9_=-]{1,160}$/;
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const cache = new Map();
const inFlight = new Map();
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', '#39': "'" };
const display = (value, limit) => typeof value === 'string'
  ? value.replace(/&(amp|quot|apos|lt|gt|#39);/g, (_, entity) => entities[entity]).slice(0, limit) : '';
export const youtube = Router();
const supportedLanguages = ['en','hi','ur'];
const durationOptions = ['short','medium','long'];
const orderOptions = ['relevance','date','viewCount'];
const languages = options => options?.languages || supportedLanguages;
const settings = () => db('settings').findOne({ _id:'youtube' });
const usageLimit = () => {
  const limit = Number(process.env.YOUTUBE_DAILY_SEARCH_LIMIT);
  return Number.isSafeInteger(limit) && limit > 0 ? limit : 100;
};

export function nextYouTubeQuotaReset(at=new Date()) {
  const format=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',dateStyle:'short'});
  const today=format.format(at);
  let reset=new Date(Math.floor(at.getTime()/3600000)*3600000+3600000);
  while(format.format(reset)===today)reset=new Date(reset.getTime()+3600000);
  return reset;
}
const quotaCacheId=()=> 'quota:'+createHash('sha256').update(apiKey()||'').digest('hex');
function quotaError(retryAt,local=false) {
  const error=http(429,local?'The LMS daily YouTube search allowance has been reached. Cached matching videos can still be watched.':'Google YouTube search quota is exhausted. Cached matching videos can still be watched; live search resumes after the displayed reset time.');
  error.code='youtube_quota';error.retryAt=retryAt.toISOString();return error;
}
async function cachedMatchingVideos({q,channelId,channel,language,duration,order}) {
  const rows=await db('youtubeVideoMetadata').find({expiresAt:{$gt:now()},...(channelId&&{'video.channelId':channelId})}).limit(1000).toArray();
  const result=rows.map(row=>row.video).filter(video=>
    (!channelId&&channel?channelNameKey(video.channel)===channelNameKey(canonicalVideoChannel(channel)):true)
    &&(!q||hasSearchRelevance(video,q))
    &&(!language||video.language===language)
    &&(!duration||(Number.isFinite(video.duration)&&(video.duration<240?'short':video.duration<=1200?'medium':'long')===duration)));
  if(order==='date')result.sort((a,b)=>(Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0));
  return [...new Map(result.map(video=>[video.id,video])).values()].slice(0,30);
}

async function recordUsage(counter) {
  const today = day();
  await db('youtubeUsage').updateOne({ _id: today }, { $inc: { [counter]: 1 },
    $setOnInsert: { expiresAt: new Date(Date.now()+30*86400000) } }, { upsert: true });
}
export const youtubeConfigured = () => Boolean(apiKey());

async function youtubeData(resource, params, userId, fresh = false) {
  const requestKey=JSON.stringify([resource,params,fresh]);
  if(inFlight.has(requestKey))return inFlight.get(requestKey);
  const request=loadYouTubeData(resource,params,userId,fresh);
  inFlight.set(requestKey,request);
  try{return await request;}finally{inFlight.delete(requestKey);}
}
async function loadYouTubeData(resource, params, userId, fresh = false) {
  const key = apiKey();
  assert(key, 503, 'YouTube search is not configured.');
  const requestType = resource === 'search' ? 'search' : 'metadata';
  const url = new URL('https://www.googleapis.com/youtube/v3/' + resource);
  url.search = new URLSearchParams(params);
  const cacheKey = createHash('sha256').update(key+'|'+url.href).digest('hex');
  const saved = cache.get(cacheKey);
  if (!fresh && saved && saved.expiresAt > Date.now()) { await recordUsage('cacheHits'); return saved.data; }

  if(!fresh){
    const persisted=await db('youtubeSearchCache').findOne({_id:cacheKey,expiresAt:{$gt:now()}});
    if(persisted){cache.set(cacheKey,{data:persisted.data,expiresAt:persisted.expiresAt.getTime()});await recordUsage('cacheHits');return persisted.data;}
  }
  if(resource==='search'){
    const blocked=await db('youtubeSearchCache').findOne({_id:quotaCacheId(),expiresAt:{$gt:now()}});
    if(blocked)throw quotaError(blocked.expiresAt);
  }
  await throttle('youtube:user:' + requestType + ':' + userId, resource === 'search' ? 30 : 60, 60000);
  const dailyLimit = usageLimit();
  if (resource === 'search') {
    if (userId === 'lesson-discovery') {
      const used=await db('limits').findOne({_id:'youtube:provider:'+Math.floor(Date.now()/86400000)});
      assert((used?.count||0)<Math.floor(dailyLimit*0.75),429,'Background discovery is paused to reserve YouTube searches for students.');
      await throttle('youtube:background:v2', Math.max(1, Math.floor(dailyLimit * 0.75)), 86400000);
    }
    try{await throttle('youtube:provider', dailyLimit, 86400000);}catch(error){if(error.status===429)throw quotaError(new Date((Math.floor(Date.now()/86400000)+1)*86400000),true);throw error;}
  } else await throttle('youtube:metadata', dailyLimit * 5, 86400000);
  url.searchParams.set('key', key);
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: 'error' }).catch(() => null);
  await recordUsage(resource === 'search' ? 'searchRequests' : 'metadataRequests');
  if (!response?.ok) {
    const reason = await response?.json().then(body => body?.error?.errors?.[0]?.reason).catch(() => '');
    const exhausted = response?.status === 429 || ['quotaExceeded','dailyLimitExceeded','rateLimitExceeded','userRateLimitExceeded'].includes(reason);
    await recordUsage(exhausted ? 'quotaErrors' : 'providerErrors');
    if (exhausted) {
      const daily=['quotaExceeded','dailyLimitExceeded'].includes(reason);
      const retryAt=daily?nextYouTubeQuotaReset():new Date(Date.now()+60000);
      if(resource==='search')await db('youtubeSearchCache').updateOne({_id:quotaCacheId()},{$set:{kind:'quota',expiresAt:retryAt}},{upsert:true});
      throw quotaError(retryAt);
    }
    if (['channelIdInvalid','channelNotFound','invalidChannelId'].includes(reason)) throw http(400, 'This YouTube channel is unavailable. Choose another channel or search without a channel filter.');
    if (['keyInvalid','accessNotConfigured','ipRefererBlocked','forbidden'].includes(reason)) throw http(503, 'YouTube API configuration needs an administrator to check the key, API enablement and restrictions.');
    throw http(502, 'YouTube search is temporarily unavailable. Ask an administrator to check the connection if this continues.');
  }
  const result = await response.json().catch(() => null);
  assert(Array.isArray(result?.items), 502, 'YouTube returned an unreadable search result.');
  if (cache.size >= 128) cache.delete(cache.keys().next().value);
  const data = { items: result.items, nextPageToken: pageTokenPattern.test(result.nextPageToken || '') ? result.nextPageToken : undefined };
  const expiresAt=new Date(Date.now()+(data.items.length?6*3600000:300000));
  cache.set(cacheKey, { data, expiresAt:expiresAt.getTime() });
  await db('youtubeSearchCache').updateOne({_id:cacheKey},{$set:{data,expiresAt}},{upsert:true});
  return data;
}

youtube.get('/youtube/status', async (req, res) => {
  const options = await settings();
  res.json({ configured: youtubeConfigured(), languages: languages(options), defaults: options?.defaults || {} });
});
youtube.get('/admin/youtube-api', role('admin'), async (req,res) => {
  const [options, usage] = await Promise.all([settings(),db('youtubeUsage').find().sort({_id:-1}).limit(7).toArray()]);
  res.json({ configured: youtubeConfigured(), languages: languages(options), defaults: options?.defaults || {}, usage, dailySearchLimit: usageLimit() });
});
youtube.post('/admin/youtube-api/test', role('admin'), async (req,res) => {
  await throttle('youtube-connection-test:'+req.user._id,3,60000);
  const {items} = await youtubeData('channels', {part:'id',id:'UCBR8-60-B28hp2BmDPdntcQ'}, req.user._id, true);
  assert(items.some(item=>item.id==='UCBR8-60-B28hp2BmDPdntcQ'),502,'YouTube returned an unexpected connection response.');
  res.json({ connected:true, checkedAt:now() });
});
youtube.put('/admin/youtube-api', role('admin'), async (req,res) => {
  const {allowedLanguages, language, duration, order} = req.body;
  assert(Array.isArray(allowedLanguages) && allowedLanguages.length && allowedLanguages.length<=3 &&
    allowedLanguages.every(item=>supportedLanguages.includes(item)),400,'Choose at least one supported language.');
  assert(language==='' || allowedLanguages.includes(language),400,'Choose an allowed default language.');
  assert(duration==='' || durationOptions.includes(duration),400,'Choose a supported duration.');
  assert(orderOptions.includes(order),400,'Choose a supported order.');
  const update = { languages:[...new Set(allowedLanguages)], defaults:{language,duration,order}, updatedAt:now() };
  await db('settings').updateOne({_id:'youtube'},{$set:update},{upsert:true});
  await audit(req.user._id,'youtube.settings_updated','youtube',update);
  res.json({ok:true});
});

export async function findChannels(query, userId) {
  query=canonicalVideoChannel(query);
  if (URL.canParse(query)) {
    const url = new URL(query);
    const channel = /^\/(?:channel\/)?(@[^/]+|UC[A-Za-z0-9_-]{22})\/?$/.exec(url.pathname);
    assert(url.protocol === 'https:' && ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)
      && !url.username && !url.password && !url.port && channel, 400, 'Enter a YouTube channel name, @handle, or channel link.');
    try { query = decodeURIComponent(channel[1]); }
    catch { throw http(400, 'Enter a valid YouTube channel link.'); }
  }
  const byId = channelIdPattern.test(query);
  const byHandle = /^@[\p{L}\p{M}\p{N}_.·-]{1,30}$/u.test(query);
  const params = byId || byHandle
    ? { part: 'snippet', ...(byId ? { id: query } : { forHandle: query }) }
    : { part: 'snippet', type: 'channel', q: query, maxResults: 5 };
  let response;
  try{response=await youtubeData(byId || byHandle ? 'channels' : 'search', params, userId);}
  catch(error){
    if(error.code!=='youtube_quota'||byHandle)throw error;
    const name=channelNameKey(query);
    const cached=await db('youtubeVideoMetadata').find({expiresAt:{$gt:now()},'video.channelId':{$exists:true}}).limit(1000).toArray();
    const matches=[...new Map(cached.map(({video})=>[video.channelId,{id:video.channelId,title:video.channel,handle:'',cached:true}])).values()]
      .filter(item=>byId?item.id===query:channelNameKey(item.title).includes(name))
      .sort((a,b)=>Number(channelNameKey(b.title)===name)-Number(channelNameKey(a.title)===name));
    if(matches.length)return matches.slice(0,5);
    throw error;
  }
  const {items}=response;
  const seenIds=new Set(), seenNames=new Set();
  return items.flatMap(item => {
    const id = typeof item.id === 'string' ? item.id : item.id?.channelId;
    const title = display(item.snippet?.title, 200);
    const nameKey=channelNameKey(title);
    if(!channelIdPattern.test(id)||!title||seenIds.has(id)||seenNames.has(nameKey))return [];
    seenIds.add(id);seenNames.add(nameKey);
    return [{id,title,handle:display(item.snippet?.customUrl,100)}];
  });
}

youtube.get('/youtube/channels', role(), async (req, res) => {
  const query = string(req.query.q, 200, 2);
  await throttle('youtube:channels:' + req.user._id, 10, 60000);
  res.json({ items: await findChannels(query, req.user._id) });
});

function videoMetadata(id, snippet, contentDetails, statistics) {
  const title = display(snippet?.title, 200);
  if (!videoIdPattern.test(id) || !title) return null;
  const iso = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(contentDetails?.duration || '');
  const duration = iso ? Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0) : undefined;
  const thumbnail = [snippet?.thumbnails?.high?.url,snippet?.thumbnails?.medium?.url,snippet?.thumbnails?.default?.url].find(url=>typeof url==='string' && /^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/[A-Za-z0-9_/-]+\.(?:jpg|webp)$/.test(url));
  return {
    id, title, channel: display(snippet?.channelTitle, 160),
    ...((snippet?.defaultAudioLanguage || snippet?.defaultLanguage) && {language: display(snippet.defaultAudioLanguage || snippet.defaultLanguage, 40)}),
    ...(thumbnail && {thumbnail}),
    description: display(snippet?.description, 600),
    ...(typeof snippet?.channelId === 'string' && channelIdPattern.test(snippet.channelId) && { channelId: snippet.channelId }),
    ...(typeof snippet?.publishedAt === 'string' && !Number.isNaN(Date.parse(snippet.publishedAt)) && { publishedAt: snippet.publishedAt }),
    ...(duration !== undefined && { duration }),
    ...(typeof statistics?.viewCount === 'string' && /^\d{1,20}$/.test(statistics.viewCount) && { views: statistics.viewCount }),
  };
}

async function cacheVideoMetadata(videos) {
  if (!videos.length) return;
  const expiresAt=new Date(Date.now()+86400000);
  await db('youtubeVideoMetadata').bulkWrite(videos.map(({views,...video})=>({updateOne:{
    filter:{_id:video.id},update:{$set:{video,expiresAt}},upsert:true,
  }})));
}
export async function videoSnapshots(ids,userId) {
  const unique=[...new Set(ids)];
  const cache=await db('youtubeVideoMetadata').find({_id:{$in:unique},expiresAt:{$gt:now()}}).toArray();
  const byId=new Map(cache.map(item=>[item._id,item.video]));
  const missing=unique.filter(id=>!byId.has(id)&&!catalogVideo(id)).slice(0,50);
  if(youtubeConfigured()&&missing.length) {
    try {
      const {items}=await youtubeData('videos',{part:'snippet,contentDetails,status',id:missing.join(',')},userId);
      const details=items.filter(item=>item.status?.privacyStatus==='public'&&item.status.embeddable===true).map(item=>videoMetadata(item.id,item.snippet,item.contentDetails)).filter(Boolean);
      await cacheVideoMetadata(details);
      for(const detail of details)byId.set(detail.id,detail);
    }catch(error){if(![429,502,503].includes(error.status))throw error;}
  }
  return new Map(unique.map(id=>[id,byId.get(id)||catalogVideo(id)]));
}
export async function getPublicYouTubeVideo(id, userId, fallback = true) {
  assert(videoIdPattern.test(id), 400, 'Choose a valid YouTube video.');
  if (!youtubeConfigured()) return fallback ? catalogVideo(id) : null;
  const result = await youtubeData('videos', { part: 'snippet,contentDetails,status,statistics', id }, userId).catch(error => {
    if (!fallback || ![429, 502, 503].includes(error.status)) throw error;
    return null;
  });
  if (!result) return catalogVideo(id);
  const { items } = result;
  const item = items.find(video => video.id === id);
  const video=item?.status?.privacyStatus === 'public' && item.status.embeddable === true
    ? videoMetadata(id, item.snippet, item.contentDetails, item.statistics) : null;
  if(video)await cacheVideoMetadata([video]);
  else await db('youtubeVideoMetadata').deleteOne({_id:id});
  return video;
}

export async function searchYouTubeVideos({ q, channelId, pageToken, userId, language, duration, order, limit = 10, strict = false }) {
  const { items, nextPageToken } = await youtubeData('search', {
    part: 'snippet', type: 'video', videoEmbeddable: 'true', videoSyndicated: 'true', safeSearch: 'strict',
    ...(q && { q }), maxResults: limit, ...(language && { relevanceLanguage: language }),
    ...(order && { order }), ...(duration && { videoDuration: duration }), ...(channelId && { channelId }), ...(pageToken && { pageToken }),
  }, userId);
  const valid = items.filter(item => videoIdPattern.test(item.id?.videoId || ''));
  const ids = [...new Set(valid.map(item => item.id.videoId))];
  let details = [];
  if (ids.length) {
    try {
      ({ items: details } = await youtubeData('videos', { part: strict ? 'contentDetails,status,statistics' : 'contentDetails', id: ids.join(',') }, userId));
    } catch (error) {
      if (strict || ![429, 502, 503].includes(error.status)) throw error;
    }
  }
  const detailById = new Map(details.map(item => [item.id, item]));
  const snippets = new Map(valid.map(item => [item.id.videoId, item.snippet]));
  const videos=ids.flatMap(id => {
    const detail = detailById.get(id);
    if (strict && !(detail?.status?.privacyStatus === 'public' && detail.status.embeddable === true)) return [];
    return videoMetadata(id, snippets.get(id), detail?.contentDetails, detail?.statistics) || [];
  });
  if(strict)await cacheVideoMetadata(videos);
  return {nextPageToken,items:videos};
}


export async function discoverYouTubeVideos({q='',context='',channelId,pageToken,userId,language,duration,order,limit=10,strict=true,queryUsed,maxAttempts=4,channelOnly=false}) {
  const queries=videoSearchQueries({topic:q,courseTitle:context});
  const first=queryUsed || queries[0] || q;
  const options={userId,language,duration,order,limit,strict};
  if(pageToken) {
    const result=await searchYouTubeVideos({...options,q:first,channelId,pageToken});
    return {...result,items:strict?result.items.filter(video=>hasSearchRelevance(video,first)):result.items,channelId,queryUsed:first};
  }
  let attempts=0;
  let last;
  const run=async(query,channel)=>{
    attempts++;
    const result=await searchYouTubeVideos({...options,q:query,channelId:channel});
    return {...result,items:strict?result.items.filter(video=>hasSearchRelevance(video,query)):result.items,channelId:channel,queryUsed:query,requestedChannelId:channelId};
  };
  // At most two channel-specific searches before explicitly offering alternatives.
  for(const query of queries.slice(0,channelId&&!channelOnly?2:maxAttempts)) {
    if(attempts>=maxAttempts)break;
    last=await run(query,channelId);
    if(last.items.length)return last;
  }
  if(channelId && q && !channelOnly) {
    for(const query of queries.slice(0,Math.max(1,maxAttempts-attempts))) {
      if(attempts>=maxAttempts)break;
      last=await run(query,undefined);
      if(last.items.length)return {...last,channelFallback:true,message:'No videos found on this channel. Here are other relevant videos for this topic.'};
    }
  }
  // Channel-only searches intentionally keep the chosen channel.
  if(!queries.length)last=await run('',channelId);
  return last || {items:[],channelId,queryUsed:first};
}

youtube.get('/youtube/videos/:id', async (req, res) => {
  const id = req.params.id;
  assert(videoIdPattern.test(id), 400, 'Choose a valid YouTube video.');
  if (!req.user) return res.json({ available: null });
  if (!apiKey()) return res.json({ available: null, video: catalogVideo(id) || null });
  try {
    const video = await getPublicYouTubeVideo(id, req.user._id, false);
    res.json({ available: Boolean(video), video });
  } catch (error) {
    if ([429, 502, 503].includes(error.status)) return res.json({ available: null });
    throw error;
  }
});

youtube.get('/youtube/search', async (req, res) => {
  const live = req.query.live === '1';
  const catalogOnly = req.query.catalog === '1';
  assert(!(live && catalogOnly),400,'Choose one video search mode.');
  const q = optional(req.query.q, 200);
  const rawChannel = optional(req.query.channel, 200);
  const channel = live ? rawChannel : canonicalVideoChannel(rawChannel);
  if (live) {
    assert(req.user,401,'Sign in to search YouTube.');
    assert(youtubeConfigured(),503,'Live YouTube search needs an administrator to configure the server API key.');
  }
  assert(q || channel || req.query.channelId, 400, 'Enter a topic or channel.');
  const language = optional(req.query.language, 10);
  assert(!language || (live ? languages(await settings()) : supportedLanguages).includes(language), 400, 'Choose a supported language.');
  const duration = optional(req.query.duration, 10);
  assert(!duration || durationOptions.includes(duration), 400, 'Choose a supported video duration.');
  const order = optional(req.query.order, 12);
  assert(!order || orderOptions.includes(order),400,'Choose a supported search order.');
  const filters = { language, duration };
  const context = optional(req.query.context, 100);
  const pageToken = optional(req.query.pageToken, 160);
  const queryUsed = optional(req.query.queryUsed,200);
  assert(!pageToken || pageTokenPattern.test(pageToken), 400, 'Choose a valid search page.');
  let channelId = req.query.channelId;
  assert(channelId === undefined || (typeof channelId === 'string' && channelIdPattern.test(channelId)), 400, 'Select a valid YouTube channel.');
  const catalog = () => {
    if (pageToken) return res.json({ items: [], source: 'catalog' });
    const items = channelId && !channel ? [] : searchVideoCatalog(q, channel, q ? context : '', filters);
    const alternatives = !items.length && (channel || channelId) ? searchVideoCatalog(q, '', q ? context : '', filters) : [];
    return res.json({ items, alternatives, source: 'catalog', ...(channel && { channel }) });
  };
  if (catalogOnly) {
    assert(req.user,401,'Sign in to search course videos.');
    await throttle('youtube:catalog:'+req.user._id,30,60000);
    const courseContext=q?context:'';
    const items=searchVideoCatalog(q,channel,courseContext,filters);
    const sameChannel=items.length===0&&q&&channel&&duration ? searchVideoCatalog(q,channel,courseContext,{language}) : [];
    return res.json({source:'catalog',items,channel,alternatives:sameChannel.length?sameChannel:
      (!items.length&&q&&channel?searchVideoCatalog(q,'',courseContext,filters):[]),
      ...(sameChannel.length&&{relaxedDuration:true})});
  }
  if (!apiKey() || !req.user) return catalog();
  if (live) {
    await throttle('youtube:live:'+req.user._id,15,60000);
    await recordUsage('liveSearches');
  }

  try {
    if (channel && !channelId) {
      const channels = await findChannels(channel, req.user._id);
      // Similar display names can belong to different creators. Let the student choose by actual channel ID.
      channelId = channels.length === 1 ? channels[0].id : undefined;
      if (!channelId) return channels.length || live ? res.json({ items: [], channels, source: 'youtube', channelMissing: !channels.length }) : catalog();
    }
    const matches = await discoverYouTubeVideos({q,context:q?context:'',channelId,pageToken,queryUsed,language,duration,order,channelOnly:req.query.channelOnly==='1',strict:live,userId:req.user._id});
    return live || matches.items.length || pageToken ? res.json({ source: 'youtube', ...matches }) : catalog();
  } catch (error) {
    if(live&&error.code==='youtube_quota'&&!pageToken){
      const items=await cachedMatchingVideos({q,channelId,channel,language,duration,order});
      if(items.length)return res.json({source:'youtube-cache',items,channelId,cached:true,retryAt:error.retryAt,
        message:'Live YouTube search is temporarily quota-limited. Showing previously fetched matching videos'+(channelId?' from your selected channel.':'.')});
    }
    if (!live && [429, 502, 503].includes(error.status)) return catalog();
    throw error;
  }
});
