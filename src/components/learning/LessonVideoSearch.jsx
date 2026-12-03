import { useEffect, useState } from 'react';
import { PlayCircle, Search } from 'lucide-react';
import { date, Empty, ErrorLine, Loading } from '../../common';
import { useApp } from '../../context/AppContext';
import { useAction, useLoad } from '../../hooks/useRequest';
import { api } from '../../services/api';
import { Dialog } from '../common/Dialog';
import { YouTubeLesson } from './YouTubeLesson';

function courseContext(title) {
  return title?.replace(/\s+(complete course|course|tutorial)$/i, '').slice(0, 100) || '';
}

export function LessonVideoSearch({ lessonTitle = '', initialChannel = '', courseTitle, inline = false, showLabel = false, onSelectOfficial, live = false, catalog = false, onWatch, independent = false, courseId, selectedLessonId, initialTopic, onSearch }) {
  const [open, setOpen] = useState(false);
  if (inline) return <VideoFinder {...{ lessonTitle, initialChannel, courseTitle, inline, onSelectOfficial, live, catalog, onWatch, independent, courseId, selectedLessonId, initialTopic, onSearch }}/>;

  return <>
    <div className={showLabel ? undefined : 'lesson-video-tools'}>
      <button className={showLabel ? 'button subtle' : 'icon-button lesson-video-search'} type="button" title="Search lesson videos"
        aria-label="Search lesson videos" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <Search size={18} aria-hidden="true"/>{showLabel && ' Search videos'}
      </button>
    </div>
    {open && <Dialog title="Search lesson videos" onClose={() => setOpen(false)}>
      <VideoFinder lessonTitle={lessonTitle} initialChannel={initialChannel} courseTitle={courseTitle} live={live} catalog={catalog} onWatch={onWatch}
        onSelectOfficial={onSelectOfficial && (video => { onSelectOfficial(video); setOpen(false); })}/>
    </Dialog>}
  </>;
}

export function videoDuration(seconds) {
  if (!Number.isFinite(seconds)) return '';
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function LibraryButton({ video, knownSaved, courseId, topic, learningId }) {
  const { user } = useApp();
  const data = useLoad(user?.role === 'student' && knownSaved === undefined ? '/videos/library/' + video.id : null);
  const action = useAction();
  const [override, setOverride] = useState(null);
  const saved = override ?? knownSaved ?? Boolean(data.data?.item?.savedAt);
  if (user?.role !== 'student') return null;
  return <div className="stack">
    <button className="button subtle fit" type="button" disabled={action.pending || knownSaved === null || (knownSaved === undefined && !data.data && !data.error)} aria-pressed={saved}
      onClick={() => action.run(async () => {
        await api('/videos/library/' + video.id, 'PUT', { saved: !saved, ...(learningId&&{learningId}), ...(courseId && {courseId}), ...(topic && {topic:topic.slice(0,200)}) });
        setOverride(!saved);
        window.dispatchEvent(new Event('edunex:video-library'));
      })}>{saved ? 'Remove from saved' : 'Save video'}</button>
    <ErrorLine>{action.error || data.error}</ErrorLine>
  </div>;
}

export function VideoOptions({ items, onSelect, title = 'Video results', cards = false, rows = false, selectedId, learningId, topic, onAdd }) {
  const { user } = useApp();
  const library = useLoad(cards && user?.role === 'student' ? '/videos/library' : null);
  const saved = new Set(library.data?.saved.map(item => item.video.id));
  return <section aria-label={title} className={cards ? 'lesson-video-card-grid' + (rows ? ' video-rows' : '') : 'stack'}>
    {items.map(item => cards ? <article key={item.id} className="surface lesson-video-card stack">
      <img src={item.thumbnail || 'https://i.ytimg.com/vi/' + item.id + '/mqdefault.jpg'} alt="" width="320" height="180" loading="lazy"/>
      <div className="lesson-video-card-body stack">
        <h3>{item.title}</h3><p className="muted">{[item.channel, videoDuration(item.duration), item.publishedAt && date(item.publishedAt), item.views && new Intl.NumberFormat().format(BigInt(item.views))+' views'].filter(Boolean).join(' · ')}</p>
        {item.description && <p>{item.description}</p>}
        <div className="row-actions">
          <button className="button primary fit" type="button" onClick={() => onSelect(item)}><PlayCircle size={17}/> Watch in EduNex</button>
          <a className="text-link" href={'https://www.youtube.com/watch?v=' + item.id} target="_blank" rel="noreferrer">Open on YouTube</a>
          
          {onAdd && <button className="button subtle fit" type="button" onClick={()=>onAdd(item)}>Add to course</button>}
          <LibraryButton key={item.id} video={item} learningId={learningId} topic={topic} knownSaved={library.data ? saved.has(item.id) : library.error ? undefined : null}/>
        </div>
      </div>
    </article> : <div className="playlist-compact-result" key={item.id}><button className="button subtle lesson-video-result" type="button" key={item.id} aria-pressed={selectedId ? selectedId === item.id : undefined} onClick={() => onSelect(item)}>
      <PlayCircle size={19}/><span><strong>{item.title}</strong><small>{item.channel}</small></span>
    </button></div>)}
  </section>;
}

export function LibraryVideoPlayer({ video, onUnavailable, courseId, topic, learningId, onEnded, onPlay, autoplay }) {
  const { user } = useApp();
  const track = user?.role === 'student';
  const path = '/videos/library/' + video.id;
  const history = useLoad(track ? path : null);
  if (track && !history.data && !history.error) return <p role="status">Loading video…</p>;
  return <><YouTubeLesson id={video.id} title={video.title} onEnded={onEnded} onPlay={onPlay} autoplay={autoplay} onUnavailable={onUnavailable} start={history.data?.item?.position || 0}
    onProgress={track ? position => { api(path, 'PUT', { position, ...(learningId&&{learningId}), ...(courseId && {courseId}), ...(topic && {topic:topic.slice(0,200)}) }).catch(() => {}); } : undefined}/></>;
}

export function VideoWatch({ video, related, onSelect, onBack, onSelectOfficial, backLabel = 'Back to search' }) {
  const availability = useLoad('/youtube/videos/' + video.id);
  const [failed, setFailed] = useState('');
  const unavailable = availability.data?.available === false || failed === video.id;
  const others = related.filter(item => item.id !== video.id).slice(0, 4);
  return <div className="stack lesson-video-finder">
    <div className="row-actions">
      <button type="button" className="button subtle fit" onClick={onBack}>{backLabel}</button>
      {onSelectOfficial && !unavailable && <button type="button" className="button primary fit" onClick={() => onSelectOfficial(video)}>Use this video</button>}
      <LibraryButton key={video.id} video={video}/>
    </div>
    <h3>{video.title}</h3>
    <p className="muted">{[video.channel, videoDuration(video.duration), video.publishedAt && date(video.publishedAt)].filter(Boolean).join(' · ')}</p>
    {unavailable ? <Empty>This video is unavailable to embed. <a className="text-link" href={'https://www.youtube.com/watch?v='+video.id} target="_blank" rel="noreferrer">Open on YouTube</a></Empty>
      : <LibraryVideoPlayer key={video.id} video={video} onUnavailable={() => setFailed(video.id)}/>}
    {video.description && video.description !== video.title && <p className="preserve">{video.description}</p>}
    <p className="muted">If YouTube reports this video is unavailable, choose another video below or go back.</p>
    {others.length > 0 && <><h3>Related videos</h3><VideoOptions items={others} onSelect={onSelect} title="Related videos"/></>}
  </div>;
}

function VideoFinder({ lessonTitle, initialChannel = '', courseTitle, inline, onSelectOfficial, live, catalog, onWatch, independent, courseId, selectedLessonId, initialTopic, onSearch }) {
  const [topic, setTopic] = useState(initialTopic ?? lessonTitle);
  const [validation,setValidation]=useState('');
  const [recordError,setRecordError]=useState('');
  const [quotaRetryAt,setQuotaRetryAt]=useState('');
  const [clock,setClock]=useState(Date.now());
  useEffect(()=>{if(!quotaRetryAt)return;const timer=setInterval(()=>setClock(Date.now()),30000);return()=>clearInterval(timer);},[quotaRetryAt]);
  const quotaWaiting=Date.parse(quotaRetryAt)>clock;
  const [learningId,setLearningId]=useState('');
  const normalize=value=>value.trim().replace(/\s+/g,' ').toLowerCase();
  const custom=Boolean(topic.trim()&&(!selectedLessonId||normalize(topic)!==normalize(lessonTitle)));
  const [channel, setChannel] = useState(initialChannel);
  const [selectedChannel,setSelectedChannel]=useState(null);
  const [courseOnly, setCourseOnly] = useState(Boolean(courseTitle));
  const [response, setResponse] = useState(null);
  const [video, setVideo] = useState(null);
  const [language, setLanguage] = useState('');
  const [duration, setDuration] = useState('');
  const { user } = useApp();
  const discovery = useLoad('/youtube/status');
  const [order,setOrder]=useState('relevance');
  const [touched,setTouched]=useState(false);
  const filters=discovery.data;
  const catalogOnly=Boolean(user) && (catalog || (live && !independent && filters?.configured===false));
  useEffect(()=>{
    if (!live || touched || !filters?.defaults) return;
    setLanguage(filters.defaults.language || '');
    setDuration(filters.defaults.duration || '');
    setOrder(filters.defaults.order || 'relevance');
  },[filters,live,touched]);
  const recentKey = 'edunex-video-search:' + (user?._id || 'visitor');
  const [recent, setRecent] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(recentKey)) || []; } catch { return []; }
  });
  const action = useAction();
  const canSearch = Boolean(topic.trim() || channel.trim());
  const valid=independent?Boolean(topic.trim()):canSearch;

  function search({ channelId = selectedChannel?.id, pageToken, queryUsed, topic:requestedTopic=topic, channel:requestedChannel=channel } = {}) {
    return action.run(async () => {
      if (!pageToken) setResponse(null);
      const requestedCustom=Boolean(requestedTopic.trim()&&(!selectedLessonId||normalize(requestedTopic)!==normalize(lessonTitle)));
      const params = new URLSearchParams({ q: requestedTopic.trim() });
      setValidation('');
      if (requestedChannel.trim() && (!pageToken || channelId)) params.set('channel', requestedChannel.trim());
      if (catalogOnly) params.set('catalog','1');
      else if (live) { params.set('live','1'); params.set('order',order); }
      if (language) params.set('language', language);
      if (duration) params.set('duration', duration);
      if ((!independent || !requestedCustom) && courseOnly && courseTitle) params.set('context', courseContext(courseTitle));
      if (channelId) params.set('channelId', channelId);
      if(user?.role==='student'&&(requestedChannel.trim()||channelId))params.set('channelOnly','1');
      if (pageToken) params.set('pageToken', pageToken);
      if (pageToken && queryUsed) params.set('queryUsed',queryUsed);
      let currentId=learningId;
      if(independent&&!pageToken&&!channelId){
        setRecordError('');
        try {
          const record=await api('/student/additional-learning','POST',{topicName:requestedTopic.trim(),courseId:courseId||'',lessonId:selectedLessonId||'',language,duration,channel:requestedChannel.trim()});
          currentId=record._id;setLearningId(currentId);onSearch?.(record);
        }catch(error){currentId='';setRecordError('History could not be saved. '+error.message);}
      }
      let result;
      try{result=await api('/youtube/search?' + params);setQuotaRetryAt(result.retryAt||'');}
      catch(error){setQuotaRetryAt(error.retryAt||'');setClock(Date.now());throw error;}
      Object.assign(result,{learningId:currentId,topicName:requestedTopic.trim(),custom:requestedCustom});
      if (!pageToken && !channelId) {
        const entry = { topic: requestedTopic.trim(), channel: requestedChannel.trim() };
        const next = [entry, ...recent.filter(item => item.topic !== entry.topic || item.channel !== entry.channel)].slice(0, 5);
        setRecent(next);
        try { sessionStorage.setItem(recentKey, JSON.stringify(next)); } catch { /* Browser storage can be unavailable. */ }
      }
      setResponse(previous => pageToken && previous ? {
        ...previous, ...result, items: [...new Map([...previous.items, ...result.items].map(item => [item.id, item])).values()],
      } : result);
    });
  }

  const results = response?.items.length ? response.items : response?.alternatives || [];
  const showAlternatives = !response?.items.length && results.length > 0;
  const watch = video && <VideoWatch video={video} related={results} onSelect={setVideo}
    onBack={() => setVideo(null)} onSelectOfficial={onSelectOfficial}/>;
  if (watch && !inline) return watch;

  return <div className="stack lesson-video-finder">
    {discovery.data?.configured === false && <p className="notice" role="status">{independent?'Live video discovery needs the YouTube server connection. Ask an administrator to check YouTube API Management.':'Search the EduNex video catalog and watch matching videos here. Live YouTube search needs a server API key.'}</p>}
    <form className="stack" onChange={()=>setTouched(true)} onSubmit={event => { event.preventDefault(); if(!valid){setValidation('Please select a course topic or enter a custom topic to search.');return;}setValidation('');if(!action.pending) search(); }}>
      <div className={inline ? 'field-grid' : 'stack'}>
        <label>Topic name{independent&&custom&&<small className="tag">Custom Topic Search</small>}<input aria-label="Topic name" aria-describedby={independent?'custom-topic-help':undefined} value={topic} onChange={event => { setTopic(event.target.value); setResponse(null); }}
          placeholder="Search an educational topic" maxLength={200} disabled={action.pending}/>{independent&&<small id="custom-topic-help">Search any topic, even if it is not included in your course curriculum.</small>}</label>
        <label>Channel name (optional)<input value={channel} onChange={event => { setChannel(event.target.value); setSelectedChannel(null); setResponse(null); }}
          placeholder="For example, Programming with Mosh" maxLength={200} disabled={action.pending}/></label>
      </div>
      <div className="field-grid">
        <label>Language<select aria-label="Language" value={language} disabled={action.pending} onChange={event => { setLanguage(event.target.value); setResponse(null); }}>
          <option value="">Any language</option>{[['en','English'],['hi','Hindi'],['ur','Urdu']].filter(([code])=>!live||!filters?.languages||filters.languages.includes(code)).map(([code,label])=><option key={code} value={code}>{label}</option>)}
        </select></label>
        <label>Video duration<select aria-label="Video duration" value={duration} disabled={action.pending} onChange={event => { setDuration(event.target.value); setResponse(null); }}>
          <option value="">Any duration</option><option value="short">Short · under 4 minutes</option><option value="medium">Medium · 4–20 minutes</option><option value="long">Long · over 20 minutes</option>
        </select></label>
        {live && !catalogOnly && <label>Sort videos<select value={order} disabled={action.pending} onChange={event=>{setOrder(event.target.value);setResponse(null);}}><option value="relevance">Most relevant</option><option value="date">Recently published</option><option value="viewCount">Most viewed</option></select></label>}
      </div>
      {selectedChannel && <p className="notice" role="status">Selected channel: <strong>{selectedChannel.title}</strong> <button className="text-button" type="button" disabled={action.pending} onClick={()=>{setSelectedChannel(null);setChannel('');setResponse(null);}}>Clear channel</button></p>}
      {courseTitle && !independent && <label className="choice"><input type="checkbox" checked={courseOnly} disabled={action.pending}
        onChange={event => { setCourseOnly(event.target.checked); setResponse(null); }}/> Search in {courseTitle}</label>}
      <button className="button primary fit" type="submit" disabled={action.pending || (!independent&&!canSearch) || (live && !filters && !discovery.error)}>
        <Search size={16}/> {action.pending ? 'Searching…' : catalogOnly ? 'Search course videos' : 'Search videos'}
      </button>
      {independent&&<button className="text-button fit" type="button" disabled={action.pending} onClick={()=>{setTopic('');setChannel('');setSelectedChannel(null);setResponse(null);setLearningId('');setValidation('');}}>Clear search</button>}
      <ErrorLine>{validation}</ErrorLine>
    </form>

    {!response && !action.pending && !recent.length && <div className="row-actions" aria-label="Suggested video topics">
      {[...new Set([lessonTitle, 'JavaScript', 'Node.js', 'React Hooks'].filter(Boolean))].slice(0, 4).map(item =>
        <button key={item} className="button subtle" type="button" onClick={() => setTopic(item)}>{item}</button>)}
    </div>}
    {action.pending && <><p className="notice" role="status">{catalogOnly ? 'Searching the course video catalog…' : 'Searching YouTube for videos…'}</p><Loading/></>}
    <ErrorLine>{action.error || recordError}</ErrorLine>
    {quotaRetryAt && <p className="notice" role="status">Live search retry: {new Date(quotaRetryAt).toLocaleString()}. Previously cached matching videos remain available.</p>}
    {action.error && valid && <button className="button subtle fit" disabled={action.pending||quotaWaiting} type="button" onClick={()=>search()}>{quotaWaiting?'Waiting for YouTube quota reset':'Retry search'}</button>}
    {response?.channels?.length > 0 ? <section aria-label="Matching channels" className="stack">
      <p>Choose the exact channel you want to search. Similarly named channels may belong to different creators.</p>
      {response.channels.map(item => <button className="button subtle fit" type="button" key={item.id} disabled={action.pending} onClick={() => {setSelectedChannel(item);search({ channelId: item.id });}}>
        {item.title}{item.handle ? ' · ' + item.handle : ''}
      </button>)}
    </section> : response && (results.length || response.nextPageToken ? <div className="stack">
      <h3>{response.source==='catalog' ? 'EduNex video catalog' : response.channelId ? 'Videos from your selected channel' : 'Your YouTube search results'}</h3>
      {response.message && <p className="notice" role="status">{response.message}</p>}
      {showAlternatives && !response.message && <p role="status">{response.relaxedDuration ? 'No catalog videos from this channel match the selected duration. Here are related videos from the same channel with the duration filter removed.' : 'No matches from '+(response.channel || 'the selected channel')+'. Try these videos on the same topic from other channels.'}</p>}
      <VideoOptions items={results} learningId={response.learningId} topic={response.topicName} onSelect={onWatch ? item=>onWatch(item,results,response.topicName,response) : setVideo} cards rows onAdd={onSelectOfficial}/>
      {response.nextPageToken && <button type="button" className="button subtle fit" disabled={action.pending}
        onClick={() => search({ channelId: response.channelId || '', pageToken: response.nextPageToken, queryUsed:response.queryUsed })}>Load more videos</button>}
    </div> : <Empty>{response.channelId ? 'No matching videos from your selected channel for this topic and filters. Try a shorter topic or change the filters.' : response.channelMissing ? 'YouTube found no channel by that name. Try its @handle or search across all channels.' : response.source === 'catalog' ? 'No matches in the EduNex video catalog. Try a shorter topic or a different channel.' : 'No matching videos. Try a shorter topic or a different channel name.'}</Empty>)}
    {recent.length > 0 && <div className="row-actions" aria-label="Recent video searches">
      {recent.map(item => <button className="button subtle" type="button" key={item.topic + ':' + item.channel} disabled={action.pending}
        onClick={() => { setTopic(item.topic); setChannel(item.channel); setSelectedChannel(null); search({topic:item.topic,channel:item.channel,channelId:''}); }}>{[item.topic, item.channel].filter(Boolean).join(' · ')}</button>)}
    </div>}
    {watch && <Dialog title="Watch search result" onClose={() => setVideo(null)}>{watch}</Dialog>}
  </div>;
}
