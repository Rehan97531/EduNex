import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Empty, Loading } from '../../common';
import { useLoad } from '../../hooks/useRequest';
import { Dialog } from '../common/Dialog';
import { LessonVideoSearch, VideoOptions, VideoWatch } from '../learning/LessonVideoSearch';
import { useApp } from '../../context/AppContext';

const publicLinks = [['Explore courses','/explore'], ['Verify a certificate','/certificates']];
const shortcuts = {
  student: [['My Courses','/learning'],['Skill DNA','/skills'],['AI Tutor','/tutor'],['AI Command Center','/ai-center'],
    ['Learning Path','/roadmap'],['Video Learning','/videos'],['Saved Videos','/videos/saved'],['My Additional Learning','/additional-learning'],['Offline Learning','/offline-learning'],['Challenges','/practice'],['Skill Passport','/student/certificates'],['Settings','/profile']],
  admin: [['Instructors','/admin/instructors'],['Subscriptions','/admin/demo-subscriptions'],['YouTube Discovery','/admin/youtube'],['Settings','/admin/settings']],
  instructor: [['My Courses','/studio/courses'],['Course Curriculum','/studio/curriculum'],['Course Videos','/studio/course-videos'],['Student Payments','/studio/orders'],['Certificates','/studio/certificates'],['Reports','/studio/reports'],['Learning Progress','/studio/learning-progress'],['Settings','/profile']],
};
const kinds = ['All','Courses','Lessons','Videos','Channels','Resources','Challenges'];
const storageKey = 'edunex-discovery-recent';
function loadRecent() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(saved) ? saved.filter(item => typeof item === 'string').slice(0,5) : [];
  } catch { return []; }
}

export function DiscoveryPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function shortcut(event) {
      if (event.defaultPrevented || event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      if (event.target.closest?.('input,textarea,select,[contenteditable="true"]') || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setOpen(true);
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  return <>
    <button className="button subtle ux-search-trigger" type="button" aria-label="Global search" aria-haspopup="dialog" aria-expanded={open}
      title="Global search (Ctrl+K)" onClick={() => setOpen(true)}><Search size={18}/><span>Search</span><kbd aria-hidden="true">Ctrl K</kbd></button>
    {open && <Dialog title="Search EduNex" onClose={() => setOpen(false)}><Palette onClose={() => setOpen(false)}/></Dialog>}
  </>;
}

function Palette({ onClose }) {
  const { user } = useApp();
  const [input,setInput] = useState('');
  const [query,setQuery] = useState('');
  const [kind,setKind] = useState('All');
  const [recent,setRecent] = useState(loadRecent);
  const [external,setExternal] = useState('');
  const [channelQuery,setChannelQuery] = useState('');
  const [video,setVideo] = useState(null);
  const [online,setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(input.trim()), 275);
    return () => clearTimeout(timer);
  },[input]);
  useEffect(()=>{
    const update=()=>setOnline(navigator.onLine);
    window.addEventListener('online',update);
    window.addEventListener('offline',update);
    return ()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};
  },[]);
  const response = useLoad(online ? '/discovery?' + new URLSearchParams({q:query}) : null);
  const channelTab = kind==='Channels' && query.length >= 2;
  const youtube = useLoad(online && user && channelTab ? '/youtube/status' : null);
  const canSearchYouTube = youtube.data?.configured === true;
  const liveChannels = useLoad(online && channelTab && canSearchYouTube && channelQuery === query
    ? '/youtube/channels?' + new URLSearchParams({q:channelQuery}) : null);
  const learning = useLoad(user?.role==='student' ? '/me/learning' : null);
  const course = response.data?.rows.find(row=>row.learnId)?.learnId || learning.data?.items[0]?._id;
  const rows=(response.data?.rows || []).filter(row=>kind==='All' || row.kind===kind);
  const videos=(kind==='All' || kind==='Videos') ? response.data?.videos || [] : [];
  const channels=(kind==='All' || kind==='Channels') ? response.data?.channels || [] : [];
  const links=[...(shortcuts[user?.role] || []),...publicLinks].filter(([label])=>label.toLowerCase().includes(input.trim().toLowerCase()));
  function remember(term=query) {
    if (!term) return;
    const next=[term,...recent.filter(value=>value!==term)].slice(0,5);
    setRecent(next);
    try { localStorage.setItem(storageKey,JSON.stringify(next)); } catch { /* Optional storage. */ }
  }
  function leave(){remember();onClose();}
  function searchChannels(term) {
    setExternal('');
    if (channelQuery === term) liveChannels.reload();
    else setChannelQuery(term);
  }
  if(video) return <VideoWatch video={video} related={videos} onSelect={setVideo} onBack={()=>setVideo(null)}/>;
  return <div className="stack">
    <form className="ux-search-box" role="search" onSubmit={event=>{
      event.preventDefault();
      const term = input.trim();
      setQuery(term);
      remember(term);
      if (kind === 'Channels' && term.length >= 2) searchChannels(term);
    }}>
      <input value={input} aria-label="Search courses, lessons, and videos" placeholder="Search courses, topics, videos…" autoFocus maxLength={100}
        onChange={event=>{setInput(event.target.value);setExternal('');setChannelQuery('');}}/>
      <button className="button primary" type="submit">Search</button>
    </form>
    <div className="pills" aria-label="Search filters">{kinds.map(item=><button type="button" key={item} className={kind===item?'selected':''}
      aria-pressed={kind===item} onClick={()=>{setKind(item);setExternal('');setChannelQuery('');}}>{item}</button>)}</div>
    {!input.trim() && recent.length>0 && <div className="row-actions" aria-label="Recent searches">{recent.map(term=><button type="button" className="button subtle" key={term} onClick={()=>setInput(term)}>{term}</button>)}</div>}
    {links.length>0 && kind==='All' && <div className="ux-command-grid" aria-label="Quick navigation">{links.map(([label,path])=><Link key={path} to={path} onClick={leave}>{label}</Link>)}</div>}
    {!online ? <Empty>You’re offline. Reconnect to search the catalog.</Empty> : input.trim()!==query ? <p role="status">Finding matches…</p> : !response.data ? <Loading error={response.error}/> : <>
      {!query && kind==='All' && response.data.popularTopics?.length>0 && <><h3>Popular topics</h3><div className="ux-command-grid">{response.data.popularTopics.map(topic=><Link key={topic.id} to={topic.path} onClick={leave}><strong>{topic.title}</strong><small>{topic.course}</small></Link>)}</div></>}
      {!query && kind==='All' && rows.length>0 && <h3>Available courses</h3>}
      {rows.length>0 && <div className="ux-command-grid" aria-label="Learning results">{rows.map((row,index)=><Link key={row.kind+':'+row.title+':'+index} to={row.path} onClick={leave}>
        <strong>{row.title}</strong><small>{row.kind} · {row.detail}</small></Link>)}</div>}
      {videos.length>0 && <VideoOptions items={videos} title="Catalog video matches" onSelect={item=>{remember();setVideo(item);}}/>}
      {channels.length>0 && <section className="stack" aria-label="EduNex catalog channels">
        {kind==='Channels' && <h3>Channels in the EduNex catalog</h3>}
        <div className="row-actions">{channels.map(channel=><button className="button subtle" type="button" key={channel}
          onClick={()=>{setKind('Channels');setExternal(channel);}}>{channel}</button>)}</div>
      </section>}
      {query && !rows.length && !videos.length && !channels.length && !external && <Empty>
        {kind==='Channels' ? 'No catalog channels match. Try a topic like Node.js or a channel name like CodeWithHarry.' :
          kind==='Videos' ? 'Search YouTube for more results.' : 'No matches in EduNex. Use Videos or Channels to search YouTube.'}
      </Empty>}
      {channelTab && <>
        <div className="row-actions">
          {canSearchYouTube && <button className="button subtle" type="button" disabled={liveChannels.pending}
            onClick={()=>{remember();searchChannels(query);}}>Search YouTube channels</button>}
          <a className="text-link" href={'https://www.youtube.com/results?' + new URLSearchParams({search_query:query+' channel'})} target="_blank" rel="noopener noreferrer">Search on YouTube ↗</a>
        </div>
        {liveChannels.pending && <p role="status">Searching YouTube channels…</p>}
        {liveChannels.error && <p role="status">{liveChannels.error} You can search on YouTube directly.</p>}
        {liveChannels.data && (liveChannels.data.items.length ? <section className="stack">
          <h3>YouTube channels</h3>
          <div className="ux-command-grid">{liveChannels.data.items.map(channel=><a key={channel.id}
            href={'https://www.youtube.com/channel/' + encodeURIComponent(channel.id)} target="_blank" rel="noopener noreferrer">
            <strong>{channel.title}</strong><small>{channel.handle || 'Open on YouTube'}</small>
          </a>)}</div>
        </section> : <p role="status">No YouTube channels found. Try the full name or @handle.</p>)}
      </>}
      {query && kind==='Videos' && !external && <button className="button subtle fit" type="button" onClick={()=>{remember();setExternal(query);}}>Search YouTube videos</button>}
      {external && <LessonVideoSearch live={Boolean(user) && kind!=='Channels'} catalog={kind==='Channels'} inline key={kind+external} lessonTitle={kind==='Channels'?'':external} initialChannel={kind==='Channels'?external:''}/>}
      {course && query && <Link className="text-link" to={'/tutor/'+course+'?'+new URLSearchParams({ask:'Suggest learning topics related to '+query})} onClick={leave}>Ask AI Tutor for topic suggestions</Link>}
    </>}
  </div>;
}
