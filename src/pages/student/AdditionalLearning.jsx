import {useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {Sparkles} from 'lucide-react';
import {date,Empty,ErrorLine,Loading,PageTitle,useAction,useLoad} from '../../common';
import {TutorMarkdown} from '../../components/learning/TutorMarkdown';
import {VideoOptions} from '../../components/learning/LessonVideoSearch';
import {api} from '../../services/api';

const base='/student/additional-learning';
const revisit=item=>'/videos?'+new URLSearchParams({q:item.topicName,channel:item.channel||'',...(item.courseId&&{course:item.courseId}),topic:item.lessonId||'custom'});

export function AdditionalLearning() {
  const [params,setParams]=useSearchParams();
  const list=useLoad(base+'?'+new URLSearchParams({page:params.get('page')||'1',q:params.get('q')||''}));
  const [query,setQuery]=useState(params.get('q')||'');
  const id=params.get('id');
  return <>
    <PageTitle title="My Additional Learning" text="Revisit your searches, personal study notes, and bookmarked videos."><Link className="button primary" to="/videos">Search a topic</Link><Link className="button subtle" to="/videos/saved">Saved Videos</Link></PageTitle>
    <form className="surface panel video-search-line" onSubmit={event=>{event.preventDefault();setParams(query.trim()?{q:query.trim()}:{});}}>
      <label>Search learning topics<input maxLength={100} value={query} onChange={event=>setQuery(event.target.value)}/></label><button className="button subtle">Search topics</button>
    </form>
    {!list.data?<Loading error={list.error}/>:list.data.items.length?<section className="surface panel stack"><h2>Recent topics</h2>{list.data.items.map(item=><article className="data-row" key={item._id}><div><strong>{item.topicName}</strong><small>{item.searchType==='custom_topic'?'Custom topic':'Course topic'}{item.courseTitle?' · '+item.courseTitle:''} · {date(item.updatedAt)}</small></div><div className="row-actions">
      <button type="button" className="button subtle" onClick={()=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('id',item._id);return next;})}>Open learning record</button>
      <Link className="button subtle" to={revisit(item)}>Search again</Link></div></article>)}</section>:<Empty>Your topic searches will appear here.</Empty>}
    {list.data?.pages>1&&<div className="pager"><button className="button subtle" disabled={list.data.page===1} onClick={()=>setParams({page:list.data.page-1,q:params.get('q')||''})}>Previous</button><span>Page {list.data.page} of {list.data.pages}</span><button className="button subtle" disabled={list.data.page===list.data.pages} onClick={()=>setParams({page:list.data.page+1,q:params.get('q')||''})}>Next</button></div>}
    {id&&<LearningRecord key={id} id={id}/>}
  </>;
}
function LearningRecord({id}) {
  const navigate=useNavigate();
  const result=useLoad(base+'/'+encodeURIComponent(id));
  const action=useAction();
  const [saved,setSaved]=useState(false);
  if(!result.data)return <Loading error={result.error}/>;
  const item=result.data;
  return <section className="surface panel stack"><h2>{item.topicName}</h2>
<Link className="text-link" to={revisit(item)}>Search videos for this topic</Link>
    <form className="stack" onSubmit={event=>{event.preventDefault();const note=new FormData(event.currentTarget).get('note');action.run(async()=>{setSaved(false);await api(base+'/'+id,'PATCH',{note});setSaved(true);});}}>
      <label>Personal topic notes<textarea name="note" defaultValue={item.note} maxLength={6000} rows={4}/></label><button className="button subtle fit" disabled={action.pending}>Save topic notes</button>
      {saved&&<p role="status">Topic notes saved.</p>}<ErrorLine>{action.error}</ErrorLine>
    </form>
    <h3>Saved videos and watch history</h3>
    {item.videos.length?<VideoOptions items={item.videos.map(row=>row.video)} cards onSelect={video=>{navigate('/videos/watch/'+video.id+'?'+new URLSearchParams({learning:id}),{state:{video,topic:item.topicName,learningId:id,back:'/additional-learning?id='+id}});}}/>:<p>Videos saved or watched from this search will appear here.</p>}
    {item.videos.some(row=>row.note)&&<details><summary>Video notes</summary>{item.videos.filter(row=>row.note).map(row=><article key={row._id}><strong>{row.video.title}</strong><p className="preserve">{row.note}</p></article>)}</details>}
    <AdditionalTopicSuggestions record={item}/>
  </section>;
}
export function AdditionalTopicSuggestions({record}) {
  const action=useAction();
  const [suggestions,setSuggestions]=useState(record.suggestions);
  const [courses,setCourses]=useState(null);
  function generate() {
    action.run(async()=>{const result=await api(base+'/'+record._id+'/recommendations','POST');setSuggestions(result);
      const found=await api('/discovery?'+new URLSearchParams({q:record.topicName}));setCourses(found.rows.filter(row=>row.kind==='Courses'));});
  }
  return <section className="surface panel stack"><div className="section-heading"><h2>Explore {record.topicName}</h2>
    <button type="button" className="button subtle" disabled={action.pending} onClick={generate}><Sparkles size={16}/>{action.pending?'Preparing study suggestions…':'Suggest related topics'}</button></div>
    {suggestions&&<><p className="muted">AI study suggestions</p><TutorMarkdown value={suggestions.answer}/></>}
    {courses?.length>0&&<div className="row-actions">{courses.map(course=><Link className="button subtle" to={course.path} key={course.path}>{course.title}</Link>)}</div>}
    <Link className="text-link" to={'/explore?'+new URLSearchParams({q:record.topicName})}>Find related EduNex courses</Link>
    <ErrorLine>{action.error}</ErrorLine>
  </section>;
}
