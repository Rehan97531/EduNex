import { apiUrl } from '../../services/api';
import {useEffect,useState} from 'react';
import {Link,useLocation,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {Bookmark,Film,PlayCircle} from 'lucide-react';
import {date,Empty,ErrorLine,Loading,PageTitle,useAction,useLoad} from '../../common';
import {LessonVideoSearch,LibraryButton,LibraryVideoPlayer,videoDuration,VideoOptions} from '../../components/learning/LessonVideoSearch';
import {TutorMarkdown} from '../../components/learning/TutorMarkdown';
import {api} from '../../services/api';

const watchPath=(id,course,lesson)=>'/videos/watch/'+encodeURIComponent(id)+(course?'?'+new URLSearchParams({course,...(lesson&&{lesson})}):'');
const libraryPath='/videos/library';

export function VideoWatchPage() {
  const {videoId}=useParams();
  return <Watch key={videoId} videoId={videoId}/>;
}
function Watch({videoId}) {
  const [params]=useSearchParams();
  const {state}=useLocation();
  const navigate=useNavigate();
  const metadata=useLoad('/youtube/videos/'+encodeURIComponent(videoId));
  const record=useLoad(libraryPath+'/'+encodeURIComponent(videoId));
  const saved=useVideoLibrary();
  const courseList=useLoad('/videos/course-options');
  const courseId=[params.get('course'),record.data?.item?.courseId].find(id=>courseList.data?.some(course=>course._id===id&&course.enrolled));
  const lessonId=courseId && params.get('course')===courseId ? params.get('lesson') : null;
  const course=useLoad(courseId?'/courses/'+encodeURIComponent(courseId)+'/downloads':null);
  const learningId=params.get('learning')||state?.learningId;
  const learning=useLoad(learningId?'/student/additional-learning/'+encodeURIComponent(learningId):null);
  const topic=state?.topic||learning.data?.topicName||record.data?.item?.topic||'';
  const video=metadata.data?.video || state?.video || record.data?.item?.video;
  const [failed,setFailed]=useState(false);
  const back=typeof state?.back==='string'&&/^\/(videos|learn)(?:[/?]|$)/.test(state.back)?state.back:'/videos';
  const related=(state?.related || []).filter(item=>item.id!==videoId).slice(0,5);
  const recs=useLoad(lessonId?'/courses/'+encodeURIComponent(courseId)+'/lessons/'+encodeURIComponent(lessonId)+'/recommendations':null);
  function select(item) { const path=watchPath(item.id,courseId,lessonId); navigate(path+(learningId?(path.includes('?')?'&':'?')+'learning='+encodeURIComponent(learningId):''),{state:{...state,video:item,topic,learningId,back}}); }
  if (!video && !metadata.data && !metadata.error && !record.error) return <Loading/>;
  if (!video) return <><Link className="text-link" to={back}>Back to Video Learning</Link><Empty>{metadata.error||'Video details are unavailable.'} <YouTubeLink id={videoId}/></Empty></>;
  const unavailable=failed || metadata.data?.available===false;
  const heading=back.startsWith('/learn/')?'Back to lesson':'Back to Video Learning';
  return <>
    <Link className="text-link" to={back}>{heading}</Link>
    <PageTitle title={video.title} text={[video.channel,videoDuration(video.duration),video.publishedAt&&date(video.publishedAt)].filter(Boolean).join(' · ')}/>
    <div className="video-workspace">
      <div className="stack">
        <section className="surface panel stack">
          {unavailable?<Empty icon={Film}>YouTube has restricted playback here. <YouTubeLink id={videoId}/></Empty>:<LibraryVideoPlayer video={video} courseId={courseId} topic={topic} learningId={learningId} onUnavailable={()=>setFailed(true)}/>}
          {video.description&&<details><summary>Video description</summary><p className="preserve">{video.description}</p></details>}
          <div className="row-actions"><LibraryButton video={video} courseId={courseId} topic={topic} learningId={learningId}/>
            <Link className="button subtle" to={'/videos/saved'}><Bookmark size={16}/> Open saved videos</Link>
          </div>


        </section>
        {record.data && <VideoNotes key={record.data.item?.videoId||videoId} record={record.data.item} videoId={videoId} courseId={courseId} topic={topic} learningId={learningId}/>}
        <VideoTutor video={video} courseId={courseId} lessonId={lessonId}/>
      </div>
      <aside className="stack video-related">
        {related.length>0&&<section className="surface panel stack"><h2>Related search results</h2><VideoOptions items={related} onSelect={select}/></section>}
        {recs.data?.items.length>0 && <section className="surface panel stack"><h2>Lesson recommendations</h2><VideoOptions items={recs.data.items.filter(item=>item.id!==videoId).slice(0,5)} onSelect={select}/></section>}
        <section className="surface panel stack"><h2>Saved videos</h2>{saved.data?.saved.filter(item=>item.video.id!==videoId).length>0?<VideoOptions items={saved.data.saved.map(item=>item.video).filter(item=>item.id!==videoId).slice(0,4)} onSelect={select}/>:<p>Bookmark a video to build your library.</p>}</section>
        {courseId&&<section className="surface panel stack"><h2>Course resources</h2>
          {lessonId&&<Link className="text-link" to={'/learn/'+courseId+'/'+lessonId}>Return to the lesson</Link>}
          {(course.data?.items||[]).filter(item=>!lessonId||item.lessonId===lessonId).slice(0,4).map(item=><a className="text-link" key={item.id} href={apiUrl('/courses/'+encodeURIComponent(courseId)+'/downloads/'+encodeURIComponent(item.id))}>{item.name}</a>)}
          <Link className="text-link" to={'/learn/'+courseId}>Open course</Link>
        </section>}
        <section className="surface panel stack"><h2>Related learning topics</h2><Link className="text-link" to={'/explore?'+new URLSearchParams({q:topic||video.title})}>Find related courses</Link><Link className="text-link" to={'/videos?'+new URLSearchParams({q:topic||video.title})}>Search this topic</Link></section>
      </aside>
    </div>
  </>;
}
function YouTubeLink({id}) {
  return /^[A-Za-z0-9_-]{11}$/.test(id) && <a className="text-link" href={'https://www.youtube.com/watch?v='+id} target="_blank" rel="noreferrer">Open on YouTube</a>;
}
export function useVideoLibrary(query='',courseId='') {
  const params=new URLSearchParams({...(query&&{q:query}),...(courseId&&{courseId})});
  const result=useLoad(libraryPath+(params.size?'?'+params:''));
  useEffect(()=>{
    window.addEventListener('edunex:video-library',result.reload);
    return ()=>window.removeEventListener('edunex:video-library',result.reload);
  },[result.reload]);
  return result;
}
function VideoNotes({record,videoId,courseId,topic,learningId}) {
  const action=useAction();
  const [status,setStatus]=useState('');
  return <section className="surface panel stack"><h2>Personal notes</h2>
    <form className="stack" onSubmit={event=>{event.preventDefault();const value=new FormData(event.currentTarget).get('note');action.run(async()=>{
      setStatus('');await api(libraryPath+'/'+videoId,'PUT',{note:value,...(learningId&&{learningId}),...(courseId&&{courseId}),...(topic&&{topic:topic.slice(0,200)})});setStatus('Notes saved.');
    });}}>
      <label>Notes for this video<textarea name="note" rows={4} maxLength={6000} defaultValue={record?.note||''}/></label>
      <button className="button subtle fit" disabled={action.pending}>Save notes</button><ErrorLine>{action.error}</ErrorLine>{status&&<p role="status">{status}</p>}
    </form>
  </section>;
}
function VideoTutor({video,courseId,lessonId}) {
  const [messages,setMessages]=useState([]);
  const [question,setQuestion]=useState('');
  const [context,setContext]=useState('');
  const [includeDocument,setIncludeDocument]=useState(false);
  const [language,setLanguage]=useState('en');
  const action=useAction();
  function ask(text,mode='ask') {
    if (action.pending) return;
    action.run(async()=>{
      const answer=await api('/youtube/videos/'+video.id+'/tutor','POST',{question:text,mode,context,language,includeDocument,
        ...(courseId&&{courseId}),...(lessonId&&{lessonId}),
        history:messages.slice(-4).map(turn=>({question:turn.question.slice(0,600),answer:turn.answer.slice(0,1000)}))});
      setMessages(previous=>[...previous,{question:text,answer:answer.answer,citations:answer.citations,source:answer.source}]);setQuestion('');
    });
  }
  return <section className="surface panel stack" id="video-tutor"><h2>Ask AI about this video</h2>
    <p className="muted">The Tutor uses the title, description, excerpts you provide, and authorized study material. The Tutor has no automatic access to the full video or its captions.</p>
    <label>Answer language<select value={language} onChange={event=>setLanguage(event.target.value)}><option value="en">English</option><option value="ur">Urdu</option><option value="hi">Hindi</option></select></label>
    <details><summary>Add your notes or a short excerpt</summary><label>Context for the Tutor<textarea value={context} maxLength={2400} rows={3} onChange={event=>setContext(event.target.value)}/></label>{lessonId&&<label className="choice"><input type="checkbox" checked={includeDocument} onChange={event=>setIncludeDocument(event.target.checked)}/> Include an authorized lesson PDF when the Tutor provider supports it</label>}</details>
    <div className="pills">{[['explain','Explain simply'],['examples','Give practical examples'],['summary','Write study notes'],['practice','Generate practice questions']].map(([mode,label])=><button type="button" key={mode} disabled={action.pending} onClick={()=>ask(label+' for this video topic.',mode)}>{label}</button>)}</div>
    <div aria-live="polite" className="stack">{messages.map((turn,index)=><article className="notice" key={index}><strong>{turn.question}</strong><TutorMarkdown value={turn.answer}/><small>{turn.source}</small>
      {courseId&&turn.citations?.map(item=><Link className="text-link" key={item.lessonId} to={'/learn/'+courseId+'/'+item.lessonId}>{item.title}</Link>)}</article>)}</div>
    <form className="stack" onSubmit={event=>{event.preventDefault();if(question.trim().length>=3)ask(question.trim());}}>
      <label>Your question<textarea value={question} onChange={event=>setQuestion(event.target.value)} rows={2} maxLength={1800} required/></label>
      <button className="button primary fit" disabled={action.pending||question.trim().length<3}>{action.pending?'Preparing answer…':'Ask Tutor'}</button>
    </form><ErrorLine>{action.error}</ErrorLine>
  </section>;
}

export function SavedVideos({recent=false}) {
  const [search,setSearch]=useState('');
  const [query,setQuery]=useState('');
  const [course,setCourse]=useState('');
  const courses=useLoad(recent?null:'/videos/course-options');
  const library=useVideoLibrary(recent?'':query,recent?'':course);
  const navigate=useNavigate();
  const entries=recent?library.data?.recent:library.data?.saved;
  const open=item=>{
    const entry=entries?.find(row=>row.video.id===item.id);
    navigate(watchPath(item.id,entry?.courseId),{state:{video:item,topic:entry?.topic,back:recent?'/videos/recent':'/videos/saved'}});
  };
  return <>
    <PageTitle title={recent?'Recently Watched':'Saved Videos'} text={recent?'Resume videos from your watch history.':'Find your bookmarked learning videos.'}>
      <Link className="button subtle" to="/videos"><PlayCircle size={16}/> Video Learning</Link>
    </PageTitle>
    {!recent&&<form className="surface panel video-search-line" onSubmit={event=>{event.preventDefault();setQuery(search.trim());}}><label>Search saved videos<input value={search} onChange={event=>{setSearch(event.target.value);if(!event.target.value)setQuery('');}} maxLength={100}/></label><label>Course<select value={course} onChange={event=>setCourse(event.target.value)}><option value="">All courses</option>{courses.data?.filter(item=>item.enrolled).map(item=><option key={item._id} value={item._id}>{item.title}</option>)}</select></label><button className="button primary">Search saved</button></form>}
    {!entries?<Loading error={library.error}/>:entries.length?<VideoOptions items={entries.map(item=>item.video)} onSelect={open} cards/>:<Empty>{query||course?'No saved videos match your filters.':recent?'Videos appear here after you play them.':'Save videos from the search results or watch page.'}</Empty>}
  </>;
}
