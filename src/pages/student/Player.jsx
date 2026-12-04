import { apiUrl } from '../../services/api';
import { matchesText } from '../../utils/listFilters';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Check, CheckCircle2, ChevronDown, Circle, Download, MessageSquare, Sparkles, StickyNote } from 'lucide-react';
import { Empty, ErrorLine, Loading } from '../../common';
import { useApp } from '../../context/AppContext';
import { useLoad, useAction } from '../../hooks/useRequest';
import { api } from '../../services/api';
import { newKey } from '../../data/workspace';
import { Quiz } from '../../components/learning/Quiz';
import { RecommendedVideos } from '../../components/learning/RecommendedVideos';
import { Dialog } from '../../components/common/Dialog';
import { LessonVideoSearch, LibraryButton, LibraryVideoPlayer, VideoOptions, VideoWatch } from '../../components/learning/LessonVideoSearch';
import {CourseDownloads} from '../../components/courses/CourseDownloads';
import { LessonReading } from '../../components/learning/LessonReading';
import { TutorPanel } from '../../components/learning/TutorPanel';

function LessonTools({ courseId, lessonId, resource }) {
  const { user, workspace, updateWorkspace } = useApp();
  const scope = courseId + ':' + lessonId;
  const noteId = user._id + ':' + scope;
  const [tab, setTab] = useState('notes');
  const [note, setNote] = useState(workspace.notes[noteId] || '');
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  const action = useAction();
  const comments = workspace.discussions[scope] || [];
  return <div className="stack"><div className="pills" aria-label="Lesson tools">{[['notes', 'My notes', StickyNote], ['resources', 'Resources', Download], ['discussion', 'Discussion', MessageSquare]].map(([key, label, Icon]) => <button key={key} className={tab === key ? 'selected' : ''} aria-pressed={tab === key} onClick={() => setTab(key)}><Icon size={16}/> {label}</button>)}</div>
    {tab === 'notes' && <section className="surface panel"><h2>Private notes</h2><p>Saved for this account in this browser.</p><form className="stack" onSubmit={e => { e.preventDefault(); action.run(() => { updateWorkspace(old => ({ ...old, notes: { ...old.notes, [noteId]: note } })); setSaved(true); }); }}><label>Lesson notes<textarea maxLength={10000} value={note} onChange={e => { setNote(e.target.value); setSaved(false); }}/></label><button className="button primary fit">Save notes</button>{saved && <p role="status">Notes saved.</p>}</form><ErrorLine>{action.error}</ErrorLine></section>}
    {tab === 'resources' && <section className="surface panel stack"><h2>Lesson resources</h2>{resource ? <a className="button subtle fit" href={resource}><Download size={17}/> Download lesson resource</a> : <p>No downloadable materials for this lesson.</p>}</section>}
    {tab === 'discussion' && <section className="surface panel"><h2>Lesson discussion</h2><p>Browser preview. Posts are shared with enrolled demo learners on this device.</p>{comments.length ? comments.map(post => <div className="data-row" key={post.id}><div><strong>{post.author}</strong><p className="preserve">{post.text}</p></div></div>) : <p>Start the conversation about this lesson.</p>}
      <form className="stack" onSubmit={e => { e.preventDefault(); action.run(() => {
        if (!message.trim()) return;
        updateWorkspace(old => ({ ...old, discussions: { ...old.discussions, [scope]: [...(old.discussions[scope] || []), { id: newKey(), author: user.name, text: message.trim() }] } }));
        setMessage('');
      }); }}><label>Write a comment<textarea required maxLength={1000} value={message} onChange={e => setMessage(e.target.value)}/></label><button className="button primary fit" disabled={!message.trim()}>Post comment</button></form><ErrorLine>{action.error}</ErrorLine>
    </section>}
  </div>;
}
function OfficialVideos({ base, lesson }) {
  const videos = useLoad(base + '/videos');
  const [selected, select] = useState(null);
  const [failed, setFailed] = useState(false);
  const official = videos.data?.official || [];
  const uploaded = lesson.type === 'video' && lesson.hasFile;
  const original = official.find(item => item.id === lesson.youtubeId)
    || (lesson.youtubeId ? { id: lesson.youtubeId, title: lesson.title } : uploaded ? undefined : official[0]);
  const extra = official.filter(item => item.id !== original?.id);
  if (!original && !uploaded && !extra.length && !videos.error) {
    if (!videos.data || !lesson.studyQuestions?.length) return null;
    return <p className="surface panel">Ask your instructor to attach an official video for this topic.</p>;
  }
  return <section className="surface panel stack lesson-content"><h2>Official Course Videos</h2>
    <ErrorLine>{videos.error}</ErrorLine>
    {original && (failed ? <Empty>The official YouTube video is unavailable. Try the Recommended Videos tab.</Empty>
      : <LibraryVideoPlayer video={original} onUnavailable={() => setFailed(true)}/>)}
    {original && !failed && <LibraryButton video={original}/>}
    {uploaded &&
      <video controls playsInline preload="metadata" src={apiUrl(base + '/file')} aria-label={lesson.title}/>}
    {extra.length > 0 && <VideoOptions items={extra} title="Official course videos" onSelect={select} cards/>}
    {selected && <Dialog title="Official course video" onClose={() => select(null)}>
      <VideoWatch video={selected} related={official} onSelect={select} onBack={() => select(null)} backLabel="Back to lesson"/>
    </Dialog>}
  </section>;
}

function TopicStudyQuestion({question,answer}) {
  const [open,setOpen]=useState(false);
  return <details onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>{question}</summary>
    {open&&<LessonReading lesson={{content:answer,contentFormat:'markdown'}}/>}
  </details>;
}

function LessonContent({ courseId, lessonId, courseTitle, section, preview = false, done, onDone, previous, next, percent }) {
  const base = '/courses/' + courseId + '/lessons/' + lessonId;
  const { data: lesson, error } = useLoad(base);
  const [tab, setTab] = useState('official');
  const [opened, setOpened] = useState(['official']);
  const ids = useId();
  const controls = useRef({});
  const reading = useRef(null);
  const navigate=useNavigate();
  const tutor = useRef(null);
  const [excerpt, setExcerpt] = useState('');
  const [question, setQuestion] = useState('');
  const [tutorOpen, setTutorOpen] = useState(() => matchMedia('(min-width:1360px)').matches);
  const action = useAction();
  useEffect(() => { if (!preview) api(base + '/visit', 'POST').catch(() => {}); }, [base, preview]);
  if (!lesson) return <Loading error={error}/>;
  const tabs = [['official', 'Official Lesson'],
    ...(lesson.type !== 'quiz' ? [['recommended', 'Recommended Videos']] : [])];
  const resource = lesson.hasFile && lesson.type !== 'video' ? apiUrl(base + '/file') : null;
  const practicePath = '/practice?' + new URLSearchParams({course:courseId,lesson:lessonId});
  function watchSearch(video,related,topic) {
    navigate('/videos/watch/'+video.id+'?'+new URLSearchParams({course:courseId,lesson:lessonId}),{
      state:{video,related,topic,back:'/learn/'+courseId+'/'+lessonId},
    });
  }
  function openTutor(prompt) {
    if (prompt) setQuestion(prompt);
    setTutorOpen(true);
    requestAnimationFrame(() => { tutor.current?.focus({ preventScroll:true }); tutor.current?.scrollIntoView({block:'nearest'}); });
  }
  function captureSelection() {
    const selection=window.getSelection();
    if (selection?.anchorNode && selection.focusNode && reading.current?.contains(selection.anchorNode) && reading.current?.contains(selection.focusNode)) {
      setExcerpt(selection.toString().trim().slice(0,700));
    }
  }
  function activate(key) {
    setTab(key);
    setOpened(current => current.includes(key) ? current : [...current, key]);
  }
  function moveFocus(event, index) {
    const targets = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0, End: tabs.length - 1 };
    if (targets[event.key] === undefined) return;
    event.preventDefault();
    const key = tabs[targets[event.key]][0];
    activate(key);
    controls.current[key]?.focus();
  }
  return <div className="stack lesson-workspace">
    <header className="surface panel lesson-content">
      <div className="eyebrow">{preview ? 'COURSE PREVIEW' : section}</div>
      <div className="section-heading">
        <h1>{lesson.title}</h1>
        {lesson.type !== 'quiz' && <LessonVideoSearch live={!preview} onWatch={!preview?watchSearch:undefined} showLabel lessonTitle={lesson.title} courseTitle={lesson.courseTitle || courseTitle}/>}
      </div>
      <p className="muted">{lesson.minutes} min · {lesson.type}{lesson.level && ' · ' + lesson.level}</p>
      {!preview && <div className="progress-line"><progress max="100" value={percent || 0} aria-label="Course progress"/><span>{percent || 0}%</span></div>}
      <div className="lesson-workspace-tabs pills" role="tablist" aria-label="Learning workspace">
        {tabs.map(([key, label], index) => <button key={key} type="button" role="tab" id={ids + '-' + key}
          aria-controls={ids + '-' + key + '-panel'} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1}
          ref={element => { controls.current[key] = element; }} className={tab === key ? 'selected' : ''}
          onClick={() => activate(key)} onKeyDown={event => moveFocus(event, index)}>{label}</button>)}
      </div>
      {!preview && <button className="button subtle fit" type="button" aria-controls={ids+'-tutor'} aria-expanded={tutorOpen} onClick={()=>openTutor()}><Sparkles size={17}/> Ask AI Tutor</button>}
    </header>
    <div className={'lesson-composition' + (!preview && tutorOpen ? ' lesson-composition-open' : '')}>
    <div className="stack">{tabs.map(([key]) => <div key={key} role="tabpanel" id={ids + '-' + key + '-panel'} aria-labelledby={ids + '-' + key} hidden={tab !== key}>
      {opened.includes(key) && (key === 'official' ? <div className="stack">
        {tab === 'official' && <OfficialVideos base={base} lesson={lesson}/>}
        <section className="surface panel stack lesson-content">
          <div ref={reading} onPointerUp={captureSelection} onKeyUp={captureSelection}><LessonReading lesson={lesson}/></div>
          {!preview && lesson.type !== 'quiz' && excerpt && <div className="notice stack excerpt-actions"><strong>Selected lesson text</strong><div className="row-actions">
            {[['Simple English','Explain in simple English'],['Roman Urdu','Explain in Roman Urdu'],['Real-world example','Give a real-world example for']].map(([label,prompt])=><button type="button" className="button subtle" key={label}
              onClick={()=>openTutor(prompt + ' this selected lesson text: ' + excerpt)}>{label}</button>)}
            <Link className="button subtle" to={practicePath+'&kind=quiz'}>Generate a quiz</Link>
            <Link className="button subtle" to={practicePath+'&kind=challenge'}>Create a coding challenge</Link>
            <button type="button" className="button subtle" onClick={()=>{ activate('recommended'); controls.current.recommended?.focus(); }}>Find related videos</button>
            <button type="button" className="text-button" onClick={()=>setExcerpt('')}>Dismiss</button>
          </div></div>}
          {preview && resource && <a className="button subtle" href={resource}><Download size={17}/> Download lesson resource</a>}
          {lesson.quiz && !preview && <Quiz base={base} settings={lesson.quiz} onResult={onDone}/>}
          {preview ? <Link className="button primary fit" to={'/courses/' + courseId}>View full course</Link> : <div className="player-actions">
            {previous && <Link className="button subtle" to={previous}>Previous lesson</Link>}
            {next && <Link className="button subtle" to={next}>Next lesson</Link>}
            {lesson.type !== 'quiz' && <button className="button primary complete-button" disabled={done || action.pending} onClick={() => action.run(async () => {
              const result = await api(base + '/complete', 'POST');
              onDone(result.percent);
            })}><Check size={17}/>{done ? 'Completed' : 'Mark as complete'}</button>}
          </div>}
          <ErrorLine>{action.error}</ErrorLine>
        </section>
        {!preview && lesson.type !== 'quiz' && <section className="surface panel stack lesson-content topic-questions">
          <h2>Topic questions &amp; answers</h2>
          {lesson.studyQuestions?.length ? lesson.studyQuestions.map((item,index)=><TopicStudyQuestion key={index} {...item}/>)
            : <p className="muted">Your instructor has yet to add study questions for this topic.</p>}
        </section>}
        {!preview && lesson.type!=='quiz' && <section className="surface panel stack ux-panel"><h2>Practice this topic</h2><div className="row-actions">
          <Link className="button subtle" to={practicePath+'&kind=quiz'}>Generate a quiz</Link><Link className="button subtle" to={practicePath+'&kind=challenge'}>Create a coding challenge</Link>
        </div></section>}
        {!preview && <LessonTools courseId={courseId} lessonId={lessonId} resource={resource}/>}
        {tab === 'official' && lesson.type !== 'quiz' && <RecommendedVideos path={base + '/recommendations'} onBrowse={() => { activate('recommended'); controls.current.recommended?.focus(); }}/>}
      </div> : key === 'recommended' ? <div className="stack">
        <RecommendedVideos path={base + '/recommendations'}/>
        <section className="surface panel stack"><h2>Search learning videos</h2>
          <LessonVideoSearch live={!preview} onWatch={!preview?watchSearch:undefined} inline lessonTitle={lesson.title} courseTitle={lesson.courseTitle || courseTitle}/>
        </section>
      </div> : null)}
    </div>)}</div>
    {!preview && <aside className="lesson-coach" id={ids+'-tutor'} ref={tutor} tabIndex={-1} aria-label="Lesson AI Tutor">
      <details open={tutorOpen} onToggle={event=>setTutorOpen(event.currentTarget.open)}>
        <summary className="surface panel"><span className="inline-icon"><Sparkles size={17}/> Lesson AI Tutor</span><ChevronDown size={17}/></summary>
        {(tutorOpen || question) && <TutorPanel compact courseId={courseId} lessonId={lessonId} topic={lesson.title} title={courseTitle || lesson.courseTitle} quiz={lesson.type === 'quiz'} initialQuestion={question}/>}
      </details>
    </aside>}
    </div>
  </div>;
}
export function PublicPreview() {
  const { courseId, lessonId } = useParams();
  return <div className="narrow"><LessonContent key={lessonId} courseId={courseId} lessonId={lessonId} preview/></div>;
}
export function LearningPlayer() {
  const { courseId, lessonId } = useParams();
  const result = useLoad('/courses/' + courseId + '/player');
  const [updates, setUpdates] = useState({});
  const [lessonQuery,setLessonQuery]=useState('');
  const curriculumSearch=useRef(null);
  const [expanded, setExpanded] = useState(() => !matchMedia('(max-width:900px)').matches);
  if (!result.data) return <Loading error={result.error}/>;
  const { title, sections, completed, lastLessonId } = result.data;
  const currentSection = sections.find(s => s.lessons.some(l => l._id === lessonId));
  const lessonList = sections.flatMap(s => s.lessons);
  const position = lessonList.findIndex(lesson => lesson._id === lessonId);
  const base = '/learn/' + courseId + '/';
  if (!lessonId && lessonList.length) return <Navigate to={base + (lessonList.some(l => l._id === lastLessonId) ? lastLessonId : lessonList[0]._id)} replace/>;
  if (position < 0) return <Empty>This lesson is unavailable.</Empty>;
  const current = updates[courseId];
  const done = id => completed.includes(id) || current?.lessons.includes(id);
  const percent = current?.percent ?? result.data.percent;
  const onDone = next => setUpdates(old => ({ ...old, [courseId]: { percent: next, lessons: [...(old[courseId]?.lessons || []), lessonId] } }));
  const visibleSections=sections.map(section=>({...section,lessons:section.lessons.filter(lesson=>matchesText(lessonQuery,[lesson.title,section.title]))})).filter(section=>section.lessons.length);
  const matchingLessons=visibleSections.reduce((sum,section)=>sum+section.lessons.length,0);
  return <div className="player-layout new-player"><aside className="surface panel syllabus">
    <button className="syllabus-toggle" aria-expanded={expanded} aria-controls="course-curriculum" onClick={() => setExpanded(!expanded)}><span><BookOpen size={18}/> Curriculum</span><ChevronDown size={18}/></button>
    <h2>{title}</h2><CourseDownloads courseId={courseId}/><div className="progress-line"><progress max="100" value={percent} aria-label="Course completion"/><span>{percent}%</span></div>
    <div id="course-curriculum" hidden={!expanded}><div className="product-curriculum-search"><label>Find a lesson<input type="search" ref={curriculumSearch} value={lessonQuery} maxLength={100} onChange={e=>setLessonQuery(e.target.value)} placeholder="Search lesson or section title"/></label>{lessonQuery && <button type="button" className="text-button" onClick={()=>{setLessonQuery('');curriculumSearch.current?.focus();}}>Clear lesson search</button>}<p role="status">{matchingLessons} of {lessonList.length} lessons shown</p></div>{!matchingLessons && <p>No lessons match. Clear your search to see the full curriculum.</p>}{visibleSections.map(section => <details key={section._id+(lessonQuery?'-search':'')} open={lessonQuery || section._id === currentSection._id ? true : undefined}><summary><span>{section.title}{section.level && <small className="curriculum-level">{section.level}</small>}</span><ChevronDown size={15}/></summary>
      {section.lessons.map(lesson => <Link key={lesson._id} to={base + lesson._id} aria-current={lessonId === lesson._id ? 'page' : undefined} onClick={()=>setLessonQuery('')}>{done(lesson._id) ? <CheckCircle2 size={16}/> : <Circle size={15}/>}<span>{lesson.title}<small>{lesson.minutes} min{lesson.type !== 'quiz' ? ' · ' + (lesson.videoCount ? lesson.videoCount + (lesson.videoCount === 1 ? ' video' : ' videos') : ({searching:'Searching',no_matches:'No matching videos',configuration_required:'API configuration required',search_failed:'Search failed · retry'}[lesson.videoStatus] || 'Search videos')) : ''}</small></span></Link>)}
    </details>)}</div>
  </aside><LessonContent key={courseId + ':' + lessonId} courseId={courseId} courseTitle={title} lessonId={lessonId} section={currentSection.title} percent={percent} done={done(lessonId)} onDone={onDone} previous={lessonList[position - 1] && base + lessonList[position - 1]._id} next={lessonList[position + 1] && base + lessonList[position + 1]._id}/></div>;
}
