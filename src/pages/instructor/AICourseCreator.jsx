import {LessonReading} from '../../components/learning/LessonReading';
import {useEffect,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {Sparkles,Play,RefreshCw} from 'lucide-react';
import {api,ErrorLine,Loading,PageTitle,Empty} from '../../common';
import {useLoad,useAction} from '../../hooks/useRequest';
import {useApp} from '../../context/AppContext';
import {inDemoWorkspace} from '../../utils/routes';
import {CourseEditor} from './Studio';
import {Dialog} from '../../components/common/Dialog';
import {YouTubeLesson} from '../../components/learning/YouTubeLesson';
const base='/instructor/ai-course';
const statusName = status => ({available:'Available',not_configured:'Not configured',disabled:'Disabled by administrator',rate_limited:'Rate limited',quota_exhausted:'Quota exhausted',unavailable:'Temporarily unavailable',misconfigured:'Configuration required',model_unavailable:'Model unavailable'})[status] || 'Checking';
const providerName = id => ({groq:'Groq',openai:'GPT (OpenAI)',anthropic:'Claude'})[id] || id;
export function AICourseCreator(){
 const {user,demo}=useApp();
 const hostedDemo=inDemoWorkspace();
 if(hostedDemo&&!user?.demoCourseCreator)return <>
  <PageTitle title="AI Course Creator"/>
  <p className="notice">AI drafting is available for migrated Demo instructors. You can build a practice course in Course Builder.</p>
  <Link className="text-link" to="/studio/new">Open Course Builder</Link>
 </>;
 if(!user?.verified && !(demo && user?.demoSubscription)) return <>
  <PageTitle title="AI Course Creator"/>
  <p className="notice">Verify your email to unlock course generation. If you’re using the demo, activate an instructor plan first.</p>
  <Link className="text-link" to="/pricing">View instructor plans</Link>
 </>;
 return <CourseCreatorWorkspace demoDraft={hostedDemo || user.demoSubscription === true} administrator={user.role==='admin'}/>;
}

function CourseCreatorWorkspace({demoDraft,administrator}){
 const {courseId}=useParams(),navigate=useNavigate(),action=useAction();
 const [title,setTitle]=useState(''),[jobId,setJobId]=useState(''),[job,setJob]=useState(null),[dirty,setDirty]=useState(false),[confirm,setConfirm]=useState(null),[preview,setPreview]=useState(null),[notice,setNotice]=useState('');
 const [courseDetails,setCourseDetails]=useState('');
 const providers=useLoad(base+'/providers'),credits=useLoad(base+'/credits');
 const ready=Boolean(providers.data?.some(p=>p.status==='available'));
 const reloadProviders=providers.reload;
 const creditsLeft=credits.data?.remaining;
 const reloadCredits=credits.reload;
 useEffect(()=>{
  const refresh=()=>{reloadCredits();reloadProviders();};
  window.addEventListener('focus',refresh);
  const timer=setInterval(refresh,60000);
  return ()=>{window.removeEventListener('focus',refresh);clearInterval(timer);};
 },[reloadCredits,reloadProviders]);
 const list=useLoad(base+'/drafts'),draft=useLoad(courseId?base+'/drafts/'+courseId:null);
 useEffect(()=>{setDirty(false);},[courseId]);
 useEffect(()=>{
  if(!jobId)return;let stopped=false,controller=new AbortController();
  const poll=async()=>{try{const value=await api(base+'/jobs/'+jobId,'GET',null,controller.signal);if(stopped)return;setJob(value);
   if(value.status==='completed'){setJobId('');list.reload();reloadCredits();reloadProviders();if(courseId===value.courseId)draft.reload();else navigate('/studio/'+value.courseId);}
   else if(['failed','cancelled'].includes(value.status)){setJobId('');list.reload();reloadCredits();reloadProviders();}
  }catch(error){if(!stopped)setJob({status:'connection-error',error:error.message,stage:'Connection interrupted; checking again shortly.'});}};
  poll();const timer=setInterval(poll,1500);return()=>{stopped=true;controller.abort();clearInterval(timer);};
 },[jobId,courseId,navigate,reloadCredits,reloadProviders]);
 const busy=Boolean(jobId),data=draft.data,course=data?.course,editable=course&&['draft','rejected'].includes(course.status);
 const start=(courseTitle=title,details=courseDetails)=>action.run(async()=>{
  try{
   const result=await api(base+'/generate','POST',{title:courseTitle.trim(),courseDetails:details.trim(),retry:true});
   setCourseDetails(result.courseDetails);
   setJob({status:'queued',title:courseTitle,courseDetails:result.courseDetails,stage:'Queued'});setJobId(result.jobId);
  }finally{reloadCredits();}
 });
 const publish=()=>action.run(async()=>{
  if(data?.canPublishDemo) await api(base+'/drafts/'+courseId+'/publish-demo','POST');
  else await api('/studio/'+courseId+'/status','POST',{status:'published'});
  setConfirm(null);setNotice(course.demoOnly?'Published to the demo catalog.':'Published to the course catalog.');
  draft.reload();list.reload();
 });
 const canPublish=Boolean(data?.canPublishDemo) || (administrator && ['review','unpublished'].includes(course?.status));
 const canSubmit=!administrator && editable && !data?.canPublishDemo;
 const regenerate=lessonId=>action.run(async()=>{const result=await api(base+'/drafts/'+courseId+'/regenerate','POST',lessonId?{lessonId}:{});setJobId(result.jobId);setJob({status:'queued',stage:'Queued'});setConfirm(null);});
 return <><PageTitle title="AI Course Creator" text={demoDraft ? "Generate, review and publish a course to the demo catalog." : "Describe the course you want to teach. Review and edit the AI draft before submitting it for publication."}/>
  <section className="surface panel stack">
   <h2>Automatic AI routing</h2>
   <p>EduNex picks the best available provider for your course. If a provider is unavailable or runs out of quota, generation switches automatically.</p>
   {providers.data?.length>0 && <ul className="stack" aria-label="Provider status">{providers.data.map(p=><li key={p.id}>
    <strong>{providerName(p.id)}</strong> · {busy&&job?.activeProvider===p.id?'Active':statusName(p.status)}
    {p.retryAt && <small> · Retry after {new Date(p.retryAt).toLocaleTimeString()}</small>}
   </li>)}</ul>}
   <ErrorLine>{providers.error}</ErrorLine>
   {providers.data&&!ready&&<p role="status">AI generation is temporarily unavailable. Try again later or <Link className="text-link" to="/studio/new">open Course Builder</Link>.</p>}
  </section>
  {!courseId&&<section className="surface panel stack"><form className="stack" onSubmit={e=>{e.preventDefault();start();}}><label>Course name<input required minLength={3} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Python Programming Basics" disabled={busy}/></label>
    <label>Course details (optional)<textarea rows={6} value={courseDetails} onChange={event=>setCourseDetails(event.target.value)} disabled={busy}
      aria-describedby="ai-course-details-help" placeholder="e.g. Python functions, parameters and return values, reading files, and error handling."/></label>
    <small id="ai-course-details-help">Put each question or topic on its own bulleted or numbered line. EduNex writes an answer for every listed item, groups the answers into lessons and searches for relevant videos.</small>
    <button className="button primary fit" disabled={busy||action.pending||!ready||creditsLeft===0||title.trim().length<3}><Sparkles size={18}/>{busy?'Generating…':'Generate complete course with AI'}</button></form><p role="status">{credits.data?.limit === null ? 'No daily course cap. AI provider capacity may affect availability.' : credits.data ? `${creditsLeft} of ${credits.data.limit} course credits remaining today` : credits.error ? 'Course allowance is unavailable.' : 'Checking your course allowance…'}</p>
  <ErrorLine>{credits.error}</ErrorLine>
  {credits.data?.limit > 0 && <small>Credits reset at 00:00 UTC. A saved new course uses one credit. Pending generations reserve a credit. An unsaved attempt releases the credit.</small>}</section>}
  <ErrorLine>{action.error}</ErrorLine>{notice&&<p className="notice success" role="status">{notice}</p>}
  {job&&<section className="surface panel stack" aria-live="polite"><strong>{job.stage}</strong>{busy && job.activeProvider && <p>Active provider · {providerName(job.activeProvider)}</p>}{job.error&&<ErrorLine>{job.error}</ErrorLine>}{!courseId&&['AI_ALL_UNAVAILABLE','AI_COURSE_OUTPUT_UNUSABLE'].includes(job.errorCode)&&<Link className="text-link fit" to="/studio/new">Open Course Builder</Link>}{busy&&<button className="button subtle fit" onClick={()=>action.run(async()=>{await api(base+'/jobs/'+jobId+'/cancel','POST');setJobId('');reloadCredits();setJob({status:'cancelled',stage:'Cancelled; in-flight provider work may finish but will not be saved.'});})}>Cancel generation</button>}{!busy&&job.status==='failed'&&!courseId&&<button className="button subtle fit" disabled={action.pending} onClick={()=>start(job.title || title, job.title === title.trim() ? courseDetails : job.courseDetails || '')}>Retry generation</button>}</section>}
  {!courseId&&<section className="surface panel stack"><h2>Your AI drafts and generations</h2>{!list.data?<Loading error={list.error}/>:list.data.length?list.data.map(item=><div className="data-row" key={item._id}><div><strong>{item.title}</strong><small>{item.stage} · {item.status}</small></div>{item.status==='completed'?<Link className="button subtle" to={'/studio/'+item.courseId}>Open Course Builder</Link>:<button className="button subtle" disabled={busy} onClick={()=>{setTitle(item.title);setCourseDetails(item.courseDetails || '');if(['queued','running','persisting'].includes(item.status)){setJobId(item._id);}else start(item.title,item.courseDetails || '');}}>Resume / retry</button>}</div>):<Empty>Enter a course name to create your first AI draft.</Empty>}</section>}
  {courseId&&!course&&<Loading error={draft.error}/>}
  {course&&<><section className="surface panel stack"><div className="section-heading"><h2>{course.title}</h2><span className="tag">{course.status}</span></div><p>{data.referenceSummary}</p><small>Provider: {providerName(data.provider)||'Not recorded'}.{data.fallbackFrom && ' Switched from '+providerName(data.fallbackFrom)+'.'} References are educational context, not copied lessons. Video language may require manual review.</small><details><summary>References and content gaps</summary><ul>{data.references.map(r=><li key={r.courseId}>{r.title}</li>)}</ul><h3>Topics identified for new content</h3><ul>{data.missingTopics.map(t=><li key={t}>{t}</li>)}</ul></details>
    {editable&&<div className="row-actions"><button className="button subtle" disabled={busy||dirty} onClick={()=>setConfirm({kind:'regenerate'})}><RefreshCw size={16}/> Regenerate curriculum</button>{canSubmit && <button className="button primary" disabled={busy||dirty||action.pending} onClick={()=>setConfirm({kind:'submit'})}>Submit for admin approval</button>}</div>}{canPublish && <button type="button" className="button primary" disabled={busy||dirty||action.pending} onClick={()=>setConfirm({kind:'publish'})}>{course.demoOnly?'Publish to demo catalog':'Publish course'}</button>}{course.demoOnly&&<p>{course.status==='published'?'Published in the demo catalog.':data.canPublishDemo?'Review your draft, then publish it to the demo catalog.':'This course is eligible for the demo catalog only.'}</p>}{dirty&&<p role="status">Save your changes before publishing, submitting or regenerating.</p>}{course.status==='review'&&<p role="status">Submitted. An administrator must review and publish this course.</p>}{course.reviewNote&&<p>Admin review: {course.reviewNote}</p>}</section>
   {editable&&!busy?<CourseEditor key={course.updatedAt} existing={course} aiDraft publicationAction={(canSubmit || data.canPublishDemo) &&
     <button type="button" className="button primary" disabled={busy||dirty||action.pending} onClick={()=>setConfirm({kind:data.canPublishDemo?'publish':'submit'})}>{data.canPublishDemo?'Publish to demo catalog':'Submit for admin approval'}</button>} onDirty={setDirty} onSaved={()=>{setNotice('Draft saved.');setDirty(false);draft.reload();list.reload();}}/>:<section className="surface panel"><h2>Curriculum preview</h2>{course.sections.map(s=><details key={s._id}><summary>{s.title}</summary>{s.lessons.map(l=><div key={l._id}><h3>{l.title}</h3><LessonReading lesson={l}/>{l.quiz&&<details><summary>Assessment questions and answers (staff review)</summary>{l.quiz.questions.map(q=><div key={q._id}><strong>{q.text}</strong><ol>{q.choices.map(c=><li key={c}>{c}</li>)}</ol><p>Correct answer: {q.choices[q.correct]}</p></div>)}</details>}</div>)}</details>)}</section>}
   <section id="ai-draft-videos" className="surface panel stack"><h2>Lesson videos and regeneration</h2><p>Verified public/embeddable videos are suggestions. Check teaching quality and language. A missing video never removes lesson content.</p>{course.sections.flatMap(s=>s.lessons).filter(l=>l.type!=='quiz').map(lesson=><LessonMedia key={lesson._id} {...{lesson,courseId,editable:editable&&!busy&&!dirty,onUpdated:draft.reload,onPreview:setPreview,entry:data.media.find(m=>m.lessonId===lesson._id)}} onRegenerate={()=>setConfirm({kind:'lesson',lessonId:lesson._id})}/>)}</section>
  </>}
  {confirm&&<Dialog title={confirm.kind==='publish'?'Publish this course?':confirm.kind==='submit'?'Submit for admin review?':'Replace generated content?'} onClose={()=>setConfirm(null)}><p>{confirm.kind==='publish'?(course.demoOnly?'The course will appear in the demo catalog.':'The course will appear in the course catalog.'):confirm.kind==='submit'?'Your saved draft will enter the existing admin review queue. It will not be published automatically.':'This regenerates the saved curriculum or selected lesson. Save a copy of any wording you want to keep before continuing.'}</p><div className="row-actions"><button className="button subtle" onClick={()=>setConfirm(null)}>Cancel</button><button className="button primary" disabled={action.pending} onClick={()=>confirm.kind==='publish'?publish():confirm.kind==='submit'?action.run(async()=>{await api(base+'/drafts/'+courseId+'/submit','POST');setConfirm(null);draft.reload();list.reload();}):regenerate(confirm.lessonId)}>Continue</button></div></Dialog>}
  {preview&&<Dialog title={preview.title} onClose={()=>setPreview(null)}><YouTubeLesson id={preview.id} title={preview.title}/><a className="text-link" href={'https://www.youtube.com/watch?v='+preview.id} target="_blank" rel="noreferrer">Open on YouTube</a></Dialog>}
 </>;
}
function LessonMedia({lesson,courseId,entry,editable,onUpdated,onPreview,onRegenerate}){
 const action=useAction(),[results,setResults]=useState(null);
 const candidates=results||entry?.candidates||[];
 const choose=id=>action.run(async()=>{await api(base+'/drafts/'+courseId+'/videos','PUT',{lessonId:lesson._id,videoId:id});onUpdated();setResults(null);});
 return <article className="stack" style={{borderTop:'1px solid var(--line)',paddingTop:16}}><div className="section-heading"><h3>{lesson.title}</h3><span className="tag">{entry?.status||'needs-video'}</span></div><small>{entry?.message||'No verified video is selected.'}</small>
  {candidates.map(c=><div className="data-row" key={c.video.id}><div><strong>{c.video.title}</strong><small>{c.video.channel} · {c.source} · {c.availability} {entry?.selected===c.video.id?'· Selected':''}</small></div><div className="row-actions"><button className="button subtle" onClick={()=>onPreview(c.video)}><Play size={15}/> Preview</button>{editable&&<button className="button subtle" disabled={action.pending} onClick={()=>choose(c.video.id)}>Select video</button>}</div></div>)}
  {editable&&<div className="row-actions"><button className="button subtle" disabled={action.pending} onClick={()=>action.run(async()=>setResults(await api(base+'/drafts/'+courseId+'/videos/existing?lessonId='+encodeURIComponent(lesson._id))))}>Browse existing videos</button><button className="button subtle" disabled={action.pending} onClick={()=>action.run(async()=>setResults(await api(base+'/drafts/'+courseId+'/videos/search','POST',{lessonId:lesson._id})))}>Search YouTube</button>{entry?.selected&&<button className="button subtle" disabled={action.pending} onClick={()=>choose(null)}>Remove video</button>}<button className="button subtle" disabled={action.pending} onClick={onRegenerate}>Regenerate lesson</button></div>}{results?.length===0&&<p>No verified topic-matching videos found. Keep the lesson without a video or retry later.</p>}<ErrorLine>{action.error}</ErrorLine></article>;
}
