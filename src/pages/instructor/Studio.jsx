import {usdToCents,centsToUsd} from '../../utils/coursePrice';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { api, date, Empty, ErrorLine, Loading, PageTitle, ListControls, useAction, useLoad } from '../../common';
import { useApp } from '../../context/AppContext';
import { Dialog } from '../../components/common/Dialog';
import { LessonVideoSearch } from '../../components/learning/LessonVideoSearch';
import { RecommendedVideos } from '../../components/learning/RecommendedVideos';
import { LessonReading } from '../../components/learning/LessonReading';
import { YouTubeLesson } from '../../components/learning/YouTubeLesson';
import { skills, topicSkills } from '../../../shared/skills';

import { matchesText } from '../../utils/listFilters';

const blankQuiz = () => ({ pass: 70, limit: 3, time: 0, questions: [{ text: '', choices: ['', ''], correct: 0 }] });
const sectionLevels = ['Beginner', 'Intermediate', 'Advanced'];
const blankLesson = () => ({ title: '', minutes: 8, type: 'text', required: true, preview: false, content: '', fileId: '' });
import { CategoryCardEditor } from './CategoryCardEditor';

const blankCourse = () => ({ title: '', subtitle: '', description: '', category: 'Frontend', level: 'Beginner', language: 'English', price: 0, theme: 'react', tags: [], outcomes: [], prerequisites: '', certificate: { enabled: true, requireQuizPass: true }, sections: [{ title: '', lessons: [blankLesson()] }] });
const caps = value => value ? value[0].toUpperCase() + value.slice(1) : '';

export function Studio() {
  const { user } = useApp();
  const { data, error } = useLoad('/studio');
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '', filter = params.get('status') || 'all', sort = params.get('sort') || 'title';
  const update = (key, value) => { const next = new URLSearchParams(params); if (value && value !== 'all') next.set(key, value); else next.delete(key); setParams(next, { replace: key === 'q' }); };
  const items = data?.items || [];
  const shown = items.filter(course => (filter === 'all' || (filter === 'drafts' ? ['draft','rejected'].includes(course.status) : course.status === filter))
    && matchesText(query, [course.title, course.category, course.instructor]));
  shown.sort((a,b) => sort === 'status' ? a.status.localeCompare(b.status) || a.title.localeCompare(b.title) : a.title.localeCompare(b.title));
  return <><PageTitle title="My courses" text="Review your assigned courses and learner activity."/>
    {user?.demoSubscription && <Link className="button primary fit" to="/studio/demo-course/new"><Plus size={17} aria-hidden="true"/> Add demo course</Link>}
    <ListControls label="Search assigned courses" query={query} onQuery={value => update('q', value)} placeholder="Title, category or instructor" onReset={() => setParams({})}
      summary={data ? shown.length + ' of ' + items.length + ' returned courses shown' : 'Loading assigned courses…'}>
      <label>Status<select value={filter} onChange={event => update('status',event.target.value)}>{[['all','All statuses'],['published','Published'],['drafts','Drafts and rejected'],['review','Pending review'],['unpublished','Unpublished'],['archived','Archived']].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Sort by<select value={sort} onChange={event => update('sort',event.target.value)}><option value="title">Course title</option><option value="status">Course status</option></select></label>
    </ListControls>
    {!data ? <Loading error={error}/> : shown.length ? <section className="surface panel"><h2>Assigned courses</h2>
      {shown.map(course => <div key={course._id} className="data-row">
        <div><strong>{course.title}</strong>{course.metrics && <small>{course.metrics.enrolled} enrolled · {course.metrics.finished} completed</small>}</div>
        <div className="row-actions"><span className="tag">{caps(course.status)}</span><Link className="button subtle" to={'/studio/' + course._id}>View course</Link></div>
      </div>)}
    </section> : <Empty>{items.length ? 'No assigned courses match these filters.' : 'Courses will appear here when an administrator assigns them to you.'}</Empty>}
  </>;
}
function QuestionEditor({ quiz, save }) {
  const patch = (index, next) => save({ ...quiz, questions: quiz.questions.map((q, i) => index === i ? { ...q, ...next } : q) });
  return <div className="quiz-form stack"><div className="field-grid">
    {[['pass', 'Pass mark (%)', 1, 100], ['limit', 'Attempt limit', 1, 20], ['time', 'Minutes (0 for untimed)', 0, 180]].map(([key, label, min, max]) => <label key={key}>{label}<input type="number" min={min} max={max} value={quiz[key]} onChange={e => save({ ...quiz, [key]: Number(e.target.value) })} required/></label>)}
  </div>{quiz.questions.map((q, index) => <fieldset key={index} className="stack"><legend>Question {index + 1}</legend>
    <label>Prompt<input value={q.text} onChange={e => patch(index, { text: e.target.value })} required maxLength={400}/></label>
    {q.choices.map((choice, n) => <div className="choice-editor" key={n}><label className="choice"><input type="radio" name={'correct-' + index + '-' + quiz.formId} checked={q.correct === n} onChange={() => patch(index, { correct: n })}/>Correct</label><input aria-label={'Choice ' + (n + 1)} value={choice} onChange={e => patch(index, { choices: q.choices.map((x, i) => i === n ? e.target.value : x) })} required maxLength={240}/>{q.choices.length > 2 && <button className="icon-button" type="button" aria-label="Remove choice" onClick={() => patch(index, { choices: q.choices.filter((_, i) => n !== i), correct: q.correct === n ? 0 : q.correct - Number(n < q.correct) })}><Trash2 size={16}/></button>}</div>)}
    <div className="row-actions">{q.choices.length < 6 && <button type="button" className="button subtle" onClick={() => patch(index, { choices: [...q.choices, ''] })}>Add choice</button>}{quiz.questions.length > 1 && <button type="button" className="button subtle" onClick={() => save({ ...quiz, questions: quiz.questions.filter((_, i) => i !== index) })}>Remove question</button>}</div>
  </fieldset>)}{quiz.questions.length < 30 && <button type="button" className="button subtle" onClick={() => save({ ...quiz, questions: [...quiz.questions, { text: '', choices: ['', ''], correct: 0 }] })}>Add question</button>}</div>;
}
function Roster({ courseId }) {
  const { data, error } = useLoad('/studio/' + courseId + '/roster');
  return <section className="surface panel"><h2>Enrolled students</h2>{!data ? <Loading error={error}/> : data.length ? data.map(student => <div className="data-row" key={student._id}><div><strong>{student.name}</strong><small>{student.lastAt ? 'Last visited ' + date(student.lastAt) : 'No lesson visits yet'}</small></div><span className="tag">{student.percent}% complete</span></div>) : <p>No active enrollments.</p>}</section>;
}
function PreviewCourse({ course }) {
  return <><PageTitle label={caps(course.status)} title={course.title} text={course.subtitle}/><section className="surface panel"><h2>Course preview</h2><p>{course.description}</p>{course.sections.map(s => <details key={s._id}><summary>{s.title}{s.level && <small className="curriculum-level">{s.level}</small>}</summary>{s.lessons.map(l => <article className="preview-text" key={l._id}><h3>{l.title}</h3><p>{l.type} · {l.minutes} min</p><LessonReading lesson={l}/>{l.youtubeId && <YouTubeLesson id={l.youtubeId} title={l.title}/>}{l.quiz && <p>{l.quiz.questions.length} quiz questions</p>}</article>)}</details>)}</section></>;
}
export function Editor() {
  const { courseId } = useParams();
  const existing = useLoad(courseId ? '/studio/' + courseId : null);
  if (courseId && !existing.data) return <Loading error={existing.error}/>;
  return <CourseEditor key={courseId || 'new'} existing={existing.data}/>;
}
function SkillMapping({ courseId, lesson, onChange }) {
  const selected = topicSkills(courseId, lesson);
  return <details><summary>Skill mapping</summary><div className="builder-skills">{skills.map(skill =>
    <label className="choice" key={skill.id}><input type="checkbox" checked={selected.includes(skill.id)}
      onChange={event => onChange({ skillIds: event.target.checked ? [...selected, skill.id] : selected.filter(id => id !== skill.id) })}/>{skill.title}</label>
  )}</div></details>;
}
function ChallengePrompt({ value, onChange }) {
  return <label>Practice challenge prompt<textarea value={value || ''} onChange={event => onChange({ challenge: event.target.value })} maxLength={1200}/></label>;
}
function LessonStudyQuestions({ questions = [], onChange }) {
  const edit = (index, field, value) => onChange(questions.map((entry, current) =>
    current === index ? { ...entry, [field]: value } : entry));
  return <details className="topic-questions">
    <summary>Topic questions &amp; answers ({questions.length})</summary>
    <div className="stack">
      <p className="muted">Write the key questions and explanations students should review. Attach the topic video in Lesson videos or Course Videos.</p>
      {questions.map((entry, index) => <fieldset key={index} className="stack">
        <legend>Study question {index + 1}</legend>
        <label>Question<input value={entry.question} required maxLength={300} onChange={event=>edit(index,'question',event.target.value)}/></label>
        <label>Detailed answer<textarea value={entry.answer} required maxLength={8000} rows={5} onChange={event=>edit(index,'answer',event.target.value)}/></label>
        <button className="button subtle fit" type="button" onClick={()=>onChange(questions.filter((_, current)=>current!==index))}>Remove question</button>
      </fieldset>)}
      <button type="button" className="button subtle fit" onClick={()=>onChange([...questions,{question:'',answer:''}])}><Plus size={16}/> Add study question</button>
    </div>
  </details>;
}

function OutlineAnswers({ courseId, applySavedCourse }) {
  const base='/instructor/ai-course';
  const draft=useLoad(base+'/drafts/'+courseId);
  const [jobId,setJobId]=useState('');
  const [details,setDetails]=useState(null);
  const job=useLoad(jobId?base+'/jobs/'+jobId:null);
  const status=job.data?.status;
  const busy=Boolean(jobId)&&!['completed','failed','cancelled'].includes(status);
  const action=useAction();
  const reload=job.reload;
  const savedJobId=draft.data?.outlineJobId;
  useEffect(()=>{
    if(savedJobId&&!jobId)setJobId(savedJobId);
  },[savedJobId,jobId]);
  useEffect(()=>{
    if(!busy)return;
    const timer=setInterval(reload,2000);
    return ()=>clearInterval(timer);
  },[busy,reload]);
  if(!draft.data)return null;
  return <details className="surface panel stack">
    <summary>Complete all outline answers with AI</summary>
    <p>Save other edits first. EduNex answers each numbered or bulleted item and adds it to the matching lesson in My Learning.</p>
    <label>Original course outline<textarea rows={8} value={details??draft.data.courseDetails} disabled={busy} onChange={event=>setDetails(event.target.value)}/></label>
    <div className="row-actions">
      <button className="button primary" disabled={busy||action.pending||!(details??draft.data.courseDetails).trim()} type="button" onClick={()=>action.run(async()=>{
        setJobId('');
        const result=await api(base+'/drafts/'+courseId+'/outline-answers','POST',{courseDetails:details??draft.data.courseDetails});
        setJobId(result.jobId);
        reload();
      })}>Generate all outline answers</button>
      {status==='completed'&&<button type="button" className="button subtle" onClick={()=>action.run(applySavedCourse)}>Load saved answers</button>}
    </div>
    {job.data&&<p role="status">{job.data.stage}</p>}
    <ErrorLine>{action.error||job.data?.error||job.error}</ErrorLine>
  </details>;
}

export function CourseEditor({ existing, aiDraft=false, onSaved, onDirty, publicationAction }) {
  const { user } = useApp();
  const administrator = user.role === 'admin';
  const instructors = useLoad(administrator ? '/studio/instructors' : null);

  const back = aiDraft ? '/studio/ai-course' : administrator ? '/admin/courses' : '/studio/courses';
  const backText = administrator ? 'Course management' : 'My courses';
  const [course, setCourse] = useState(existing || blankCourse);
  const draft = !course.status || ['draft','rejected'].includes(course.status);
  const editableDraft = draft || course.canEditCurriculum === true;
  const [priceInput,setPriceInput] = useState(()=>centsToUsd(existing?.price ?? 0));
  const [preview, setPreview] = useState(false);
  const [success, setSuccess] = useState('');
  const [confirmUnpublish,setConfirmUnpublish] = useState(false);
  const navigate = useNavigate();
  const action = useAction();
  const patch = values => { setCourse(old => ({ ...old, ...values })); setSuccess(false); };
  const section = (index, update) => {
    setCourse(old => ({ ...old, sections: old.sections.map((s, i) => i === index ? { ...s, ...update(s) } : s) }));
    setSuccess(false);
  };
  const lesson = (index, item, values) => section(index, s => ({ lessons: s.lessons.map((l, i) => i === item ? { ...l, ...values } : l) }));
  const move = (items, index, offset) => {
    const list = [...items];
    [list[index], list[index + offset]] = [list[index + offset], list[index]];
    return list;
  };
  const upload = (file, i, n, thumbnail = false) => action.run(async () => {
    if (!file) return;
    if (thumbnail && (file.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(file.type))) throw new Error('Choose a JPG or PNG thumbnail under 2 MB.');
    if (file.size > 8 * 1024 * 1024) throw new Error('Choose a file under 8 MB.');
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(new Error('The file could not be read.'));
      reader.readAsDataURL(file);
    });
    const asset = await api('/studio/assets', 'POST', { name: file.name, type: file.type, data, ...(existing && { forCourseId: existing._id }) });
    if (thumbnail) patch({ thumbnailId: asset._id, thumbnailName: file.name, thumbnailPreview: 'data:' + file.type + ';base64,' + data });
    else lesson(i, n, { fileId: asset._id, fileName: file.name, youtubeId: '', downloadAllowed:false });
  });
  if (preview || existing?.status === 'archived') {
    const display = { ...course, sections: course.sections.map((s, index) => ({ ...s, _id: index, lessons: s.lessons.map((l, n) => ({ ...l, _id: n })) })) };
    return <>{preview ? <button className="button subtle" onClick={() => setPreview(false)}>Back to editor</button> : <Link className="text-link" to={back}>{backText}</Link>}<PreviewCourse course={display}/>{!preview && ['published', 'unpublished'].includes(course.status) && <Roster courseId={existing._id}/>}</>;
  }
  const hasCurriculum=course.sections.some(s=>s.title.trim()||s.lessons.some(l=>l.title.trim()||l.content.trim()));
  const generateCurriculum=()=>{if(action.pending||hasCurriculum||course.title.trim().length<3)return;return action.run(async()=>{
    const template=await api('/studio/curriculum-template','POST',{title:course.title,description:course.description});
    setCourse(current=>current.title===course.title&&!current.sections.some(s=>s.title.trim()||s.lessons.some(l=>l.title.trim()||l.content.trim()))?{...current,sections:template.sections}:current);
    setSuccess(template.source==='starter'?'Editable starter outline added. Add lesson content before publishing.':'Curriculum outline generated. Review and add lesson content before publishing.');
  });};
  const field = (key, label, maxLength, required = true) => <label>{label}<input value={course[key]} onBlur={key==='title'&&!existing?generateCurriculum:undefined} onChange={e => patch({ [key]: e.target.value })} required={required} maxLength={maxLength}/></label>;
  const canPublish = !aiDraft && (!course.status || ['draft', 'rejected', 'review', 'unpublished'].includes(course.status));
  const steps = aiDraft ? [['builder-info','Course information'],['builder-curriculum','Sections and quizzes'],['builder-outcomes','Outcomes and skills'],['ai-draft-videos','Video review']] : [['builder-info','Course information'], ['builder-cover','Thumbnail and description'], ...(editableDraft ? [['builder-curriculum','Sections and topics'], ['builder-media','Lesson media']] : []), ['builder-outcomes','Outcomes and skills'], ...(editableDraft ? [['builder-practice','Quizzes and challenges']] : [])];
  return <><Link className="text-link" to={back}>{backText}</Link><PageTitle label="CURRICULUM BUILDER" title={existing ? 'Edit course' : 'Create a course'} text={aiDraft ? 'Review the generated content, save your changes, and submit for administrator approval.' : editableDraft ? 'Build the curriculum, preview the course, and publish when it’s ready.' : 'Edit course information while students keep their curriculum and progress.'}/>
  {!aiDraft && existing?._id.startsWith('ai-') && <Link className="text-link" to={'/studio/ai-course/'+existing._id}>Open AI generation tools</Link>}
  {!aiDraft && course.status==='published' && <div className="surface panel stack"><p>Unpublish the course to add or remove sections and lessons. Courses with learner or payment history keep their curriculum structure.</p><button type="button" className="button subtle fit" disabled={action.pending} onClick={()=>setConfirmUnpublish(true)}>Unpublish course</button></div>}
  {!aiDraft && course.status==='unpublished' && !editableDraft && <p>This course has learner or payment history. You can still edit its details, skills, challenges and videos.</p>}
  <nav aria-label="Course builder steps" className="surface panel builder-steps">{steps.map(([id,label], index) => <a className="button subtle" key={id} href={'#'+id}>{index + 1}. {label}</a>)}<button type="button" className="button subtle" onClick={() => setPreview(true)}>{steps.length + 1}. Preview</button><a className="button subtle" href="#builder-publish">{steps.length + 2}. {canPublish ? 'Publish' : 'Save changes'}</a></nav>
  {!aiDraft && course._id?.startsWith('ai-') && course.ownerId===user._id && <OutlineAnswers key={course._id} courseId={course._id} applySavedCourse={async()=>{const saved=await api('/studio/'+course._id);setCourse(saved);setPriceInput(centsToUsd(saved.price));setSuccess('Outline answers loaded.');}}/>}
  <CategoryCardEditor key={course._id || 'new'} courseId={course._id} category={course.category}/>
  <form className="stack" onChangeCapture={()=>onDirty?.(true)} onSubmit={e => { e.preventDefault(); const publishing = e.nativeEvent.submitter?.value === 'publish'; action.run(async () => {
    const record = await api(aiDraft ? '/instructor/ai-course/drafts/'+course._id : course._id ? '/studio/' + course._id : '/studio', course._id ? 'PUT' : 'POST', { ...course, ...(!aiDraft && !draft && editableDraft && {editCurriculum:true}), price: usdToCents(priceInput), thumbnailPreview: undefined, tags: course.tags.map(tag => tag.trim()).filter(Boolean), outcomes: course.outcomes.map(item => item.trim()).filter(Boolean) });
    setCourse(record);
    onSaved?.(record);
    setPriceInput(centsToUsd(record.price));
    setSuccess('Course saved. Price: $' + centsToUsd(record.price) + '.');
    if (publishing) {
      const published = await api('/studio/' + record._id + '/status', 'POST', { status: 'published' });
      setCourse({...published,canEditCurriculum:false});
      setSuccess('Course published.');
    }
    if (!existing) navigate('/studio/' + record._id, { replace: true });
  }); }}>
    <section id="builder-info" className="surface panel stack"><h2>Course details</h2><div className="field-grid">{field('title', 'Title', 100)}{field('category', 'Category', 65)}{field('language', 'Language', 40)}
      {administrator && !aiDraft && <label>Instructor<select value={course.instructorId || ''} disabled={!instructors.data} onChange={e => patch({ instructorId: e.target.value })}>
        <option value="">Keep course owner</option>
        {course.instructorId && !instructors.data?.some(person => person._id === course.instructorId) && <option value={course.instructorId}>Current assignment</option>}
        {instructors.data?.map(person => <option value={person._id} key={person._id}>{person.name}</option>)}
      </select></label>}
      <label>Skill level<select value={course.level} onChange={e => patch({ level: e.target.value })}>{['Beginner', 'Intermediate', 'Advanced'].map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Course cover<select value={course.theme} onChange={e => patch({ theme: e.target.value })}>{[['course', 'General course'], ['react', 'React'], ['node', 'Node'], ['express', 'Express'], ['mongo', 'MongoDB'], ['html', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript']].map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
      <label>Course price (USD)<input required type="number" inputMode="decimal" min="0" max="9999.99" step="0.01" value={priceInput} onChange={e => {setPriceInput(e.target.value);setSuccess('');}} aria-describedby="course-price-help"/><small id="course-price-help">Enter dollars: 60 means $60.00. Use 0 for a free course.</small></label></div>
      {!aiDraft && <div id="builder-cover" className="editor-thumbnail"><label>Course thumbnail<input type="file" accept="image/jpeg,image/png" onChange={e => upload(e.target.files[0], null, null, true)}/></label>{course.thumbnailId && <><small>{course.thumbnailName || 'Thumbnail attached'}</small><button type="button" className="text-button" onClick={() => patch({ thumbnailId: '', thumbnailPreview: '' })}>Remove thumbnail</button></>}{course.thumbnailPreview && <img src={course.thumbnailPreview} alt="Course thumbnail preview"/>}</div>}
      {field('subtitle', 'Short description', 240)}<label>Full description<textarea value={course.description} onChange={e => patch({ description: e.target.value })} maxLength={6000}/></label>
      <label id="builder-outcomes">Outcomes (one per line)<textarea value={course.outcomes.join('\n')} onChange={e => patch({ outcomes: e.target.value.split('\n') })}/></label>
      {field('prerequisites', 'Prerequisites', 1000, false)}<label>Tags (comma separated)<input value={course.tags.join(',')} onChange={e => patch({ tags: e.target.value.split(',') })}/></label>
      <ErrorLine>{instructors.error}</ErrorLine>
      {editableDraft && [['enabled', 'Issue a certificate on completion'], ['requireQuizPass', 'Require a passing grade on required quizzes']].map(([key, label]) => <label className="choice" key={key}><input type="checkbox" checked={course.certificate[key]} onChange={e => patch({ certificate: { ...course.certificate, [key]: e.target.checked } })}/>{label}</label>)}
    </section>
    {editableDraft && <section id="builder-curriculum" className="surface panel stack"><div className="section-heading"><h2>Curriculum</h2><button type="button" className="button subtle" disabled={aiDraft||action.pending||hasCurriculum||course.title.trim().length<3} onClick={generateCurriculum}>Generate curriculum</button><button type="button" className="button subtle" disabled={course.sections.length >= 40} onClick={() => patch({ sections: [...course.sections, { title: '', lessons: [blankLesson()] }] })}><Plus size={17}/> Add section</button></div>
      {course.sections.map((s, i) => <fieldset className="stack section-editor" key={s._id || i}><legend>Section {i + 1}</legend>
        <label>Section title<input value={s.title} onChange={e => section(i, () => ({ title: e.target.value }))} required maxLength={100}/></label>
        <label>Section skill level<select value={s.level || ''} onChange={e => section(i, () => ({ level: e.target.value }))}><option value="">Use course skill level</option>{sectionLevels.map(level => <option key={level}>{level}</option>)}</select></label>
        <div className="row-actions">{[-1, 1].map(offset => <button key={offset} type="button" className="button subtle" disabled={i + offset < 0 || i + offset >= course.sections.length} onClick={() => patch({ sections: move(course.sections, i, offset) })}>Move section {offset < 0 ? 'up' : 'down'}</button>)}<button type="button" className="button subtle" onClick={() => patch({ sections: course.sections.filter((_, index) => index !== i) })}>Remove section</button></div>
        {s.lessons.map((l, n) => <fieldset className="stack" key={l._id || n}><legend>Lesson {n + 1}</legend><div className="field-grid">
          <label>Lesson title<input value={l.title} onChange={e => lesson(i, n, { title: e.target.value })} required maxLength={120}/></label>
          <label>Lesson type<select value={l.type} onChange={e => lesson(i, n, { type: e.target.value, fileId: '', youtubeId: '', downloadAllowed:false, quiz: l.quiz || blankQuiz() })}>{(aiDraft?['text','quiz']:['text', 'video', 'resource', 'quiz']).map(type => <option key={type} value={type}>{caps(type)}</option>)}</select></label>
          <label>Estimated minutes<input value={l.minutes} type="number" min="1" max="480" onChange={e => lesson(i, n, { minutes: Number(e.target.value) })} required/></label>
        </div><div id={i === 0 && n === 0 ? 'builder-media' : undefined} className="stack"><label>Content format<select value={l.contentFormat || ''} onChange={e => lesson(i, n, { contentFormat: e.target.value })}><option value="">Plain text</option><option value="markdown">Markdown</option></select></label><label>Lesson content or notes<textarea value={l.content} onChange={e => lesson(i, n, { content: e.target.value })} maxLength={16000}/></label>
        {!aiDraft && ['video', 'resource'].includes(l.type) && <label>Attachment (up to 8 MB)<input type="file" accept={l.type === 'video' ? 'video/mp4,video/webm' : '.pdf,.txt,.zip,.png,.jpg,.jpeg'} onChange={e => upload(e.target.files[0], i, n)}/>{l.fileId && <small>{l.fileName || 'Attachment saved'}</small>}</label>}
        {l.type==='video'&&l.fileId&&<label className="choice"><input type="checkbox" checked={l.downloadAllowed===true} onChange={event=>lesson(i,n,{downloadAllowed:event.target.checked})}/> I have download rights for this file and allow enrolled students to save it offline</label>}
        {!aiDraft && ['text', 'video'].includes(l.type) && l.preview && <label>YouTube preview link<input value={l.youtubeId || ''}
          onChange={e => lesson(i, n, { youtubeId: e.target.value, fileId: '' })} placeholder="https://www.youtube.com/watch?v=…" maxLength={400}/></label>}</div>
        {l.type !== 'quiz' && <LessonStudyQuestions questions={l.studyQuestions} onChange={studyQuestions=>lesson(i,n,{studyQuestions})}/>}
        <SkillMapping courseId={course._id} lesson={l} onChange={values => lesson(i,n,values)}/>
        <div id={i === 0 && n === 0 ? 'builder-practice' : undefined}>{l.type !== 'quiz' && <ChallengePrompt value={l.challenge} onChange={values => lesson(i,n,values)}/>}</div>
        {l.type === 'quiz' && <QuestionEditor quiz={{ ...(l.quiz || blankQuiz()), formId: i + '-' + n }} save={quiz => lesson(i, n, { quiz })}/>}
        <div className="row-actions">{l.type !== 'quiz' && <label className="choice"><input type="checkbox" checked={l.preview} onChange={e => lesson(i, n, { preview: e.target.checked, ...(!e.target.checked && { youtubeId: '' }) })}/>Public preview</label>}<label className="choice"><input type="checkbox" checked={l.required} onChange={e => lesson(i, n, { required: e.target.checked })}/>Required</label></div>
        <div className="row-actions">{[-1, 1].map(offset => <button key={offset} type="button" className="button subtle" disabled={n + offset < 0 || n + offset >= s.lessons.length} onClick={() => section(i, old => ({ lessons: move(old.lessons, n, offset) }))}>Move lesson {offset < 0 ? 'up' : 'down'}</button>)}<button type="button" className="button subtle" onClick={() => section(i, old => ({ lessons: old.lessons.filter((_, index) => index !== n) }))}>Remove lesson</button></div>
        </fieldset>)}
        <button type="button" className="button subtle" disabled={s.lessons.length >= 50} onClick={() => section(i, old => ({ lessons: [...old.lessons, blankLesson()] }))}><Plus size={16}/> Add lesson</button>
      </fieldset>)}
    </section>}
    {!editableDraft && <section className="surface panel stack"><h2>Curriculum questions, skills and challenges</h2>
      {course.sections.map((section,i) => <details key={section._id}><summary>{section.title}</summary><div className="stack">
        {section.lessons.map((item,n) => <fieldset key={item._id}><legend>{item.title}</legend>
          {item.type !== 'quiz' && <LessonStudyQuestions questions={item.studyQuestions} onChange={studyQuestions=>lesson(i,n,{studyQuestions})}/>}
          <SkillMapping courseId={course._id} lesson={item} onChange={values => lesson(i,n,values)}/>
          {item.type !== 'quiz' && <ChallengePrompt value={item.challenge} onChange={values => lesson(i,n,values)}/>}
        </fieldset>)}
      </div></details>)}
    </section>}
    <div id="builder-publish" className="row-actions"><button type="submit" value="save" className="button subtle" disabled={action.pending}>{draft ? 'Save draft' : 'Save changes'}</button><button type="button" className="button subtle" onClick={() => setPreview(true)}>Preview course</button>{publicationAction}{canPublish && <button type="submit" value="publish" className="button primary" disabled={action.pending}>Publish course</button>}{success && <span role="status">{success}</span>}</div><ErrorLine>{action.error}</ErrorLine>
  </form>
    {confirmUnpublish && <Dialog title="Unpublish course?" onClose={()=>setConfirmUnpublish(false)}>
      <p>The course will leave the catalog. Enrolled learners keep access. Any unsaved changes will be discarded.</p>
      <div className="row-actions"><button type="button" className="button subtle" onClick={()=>setConfirmUnpublish(false)}>Cancel</button>
        <button type="button" className="button primary" disabled={action.pending} onClick={()=>action.run(async()=>{
          await api('/studio/'+course._id+'/status','POST',{status:'unpublished'});
          const fresh=await api('/studio/'+course._id);
          setCourse(fresh);setPriceInput(centsToUsd(fresh.price));
          setConfirmUnpublish(false);setSuccess('Course unpublished.');
        })}>Unpublish</button></div><ErrorLine>{action.error}</ErrorLine>
    </Dialog>}
    {existing && !aiDraft && <CourseVideos course={course} onSave={(updated) => setCourse(current => ({
      ...current, sections: current.sections.map(s => ({ ...s, lessons: s.lessons.map(l => l._id === updated._id ? { ...l, type: updated.type, preview: updated.preview, fileId: updated.fileId, youtubeId: updated.youtubeId, downloadAllowed: updated.downloadAllowed } : l) })),
    }))}/>}
  </>;
}

function CourseVideos({ course, onSave }) {
  const items = course.sections.flatMap(section => section.lessons).filter(lesson => ['text', 'video'].includes(lesson.type));
  const [selected, select] = useState(items[0]?._id);
  const lesson = items.find(item => item._id === selected) || items[0];
  if (!lesson) return null;
  return <section className="surface panel stack">
    <h2>Lesson videos</h2>
    <label>Lesson<select value={lesson._id} onChange={event => select(event.target.value)}>
      {items.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}
    </select></label>
    <ManageLessonVideo key={lesson._id} {...{ course, lesson, onSave }}/>
  </section>;
}

function ManageLessonVideo({ course, lesson, onSave }) {
  const [preview, setPreview] = useState(lesson.preview);
  const [youtubeUrl, setYouTube] = useState(lesson.youtubeId ? 'https://www.youtube.com/watch?v=' + lesson.youtubeId : '');
  const [fileId, setFileId] = useState(lesson.fileId || '');
  const [file, setFile] = useState(null);
  const [downloadAllowed,setDownloadAllowed]=useState(lesson.downloadAllowed===true);
  const [localURL, setLocalURL] = useState('');
  const [saved, setSaved] = useState(false);
  const action = useAction();
  useEffect(() => {
    if (!file) { setLocalURL(''); return; }
    const url = URL.createObjectURL(file);
    setLocalURL(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function save(event) {
    event.preventDefault();
    action.run(async () => {
      setSaved(false);
      let attachment = fileId;
      if (file) {
        if (file.size > 8 * 1024 * 1024 || !['video/mp4', 'video/webm'].includes(file.type)) throw new Error('Choose an MP4 or WebM video under 8 MB.');
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.onerror = () => reject(new Error('The video could not be read.'));
          reader.readAsDataURL(file);
        });
        const asset = await api('/studio/assets', 'POST', { name: file.name, type: file.type, data, forCourseId: course._id });
        attachment = asset._id;
        setFileId(attachment);
        setFile(null);
      }
      const updated = await api('/studio/' + course._id + '/lessons/' + lesson._id + '/video', 'PUT', { youtubeUrl, preview, fileId: attachment, downloadAllowed });
      onSave(updated);
      setSaved(true);
    });
  }

  function chooseVideo(video) {
    setYouTube('https://www.youtube.com/watch?v=' + video.id);
    setPreview(true);
    setFile(null);
    setFileId('');
    setSaved(false);
  }

  const recommendations = '/studio/' + course._id + '/lessons/' + lesson._id + '/recommendations';
  return <>
    <div className="row-actions"><h3>Official lesson video</h3>
      <LessonVideoSearch lessonTitle={lesson.title} courseTitle={course.title} live onSelectOfficial={chooseVideo}/>
    </div>
    <form className="stack" onSubmit={save}>
    <label className="choice"><input type="checkbox" checked={preview} onChange={event => {
      setPreview(event.target.checked); if (!event.target.checked) setYouTube(''); setSaved(false);
    }}/> Public preview</label>
    {preview && <label>YouTube preview link<input value={youtubeUrl} maxLength={400} onChange={event => {
      setYouTube(event.target.value); if (event.target.value) { setFile(null); setFileId(''); } setSaved(false);
    }}/></label>}
    <label>Upload MP4 or WebM (up to 8 MB)<input type="file" accept="video/mp4,video/webm"
      onChange={event => { const selected = event.target.files[0]; if (selected) { setFile(selected); setYouTube(''); setDownloadAllowed(false); setSaved(false); } }}/></label>
    {(fileId||file)&&!youtubeUrl&&<label className="choice"><input type="checkbox" checked={downloadAllowed} onChange={event=>{setDownloadAllowed(event.target.checked);setSaved(false);}}/> I have download rights for this file and allow enrolled students to save it offline</label>}
    {localURL && <video className="lesson-video-frame" src={localURL} controls playsInline preload="metadata"/>}
    {youtubeUrl && <button type="button" className="text-button fit" onClick={() => { setYouTube(''); setSaved(false); }}>Remove YouTube video</button>}
    {lesson.youtubeId && youtubeUrl.endsWith(lesson.youtubeId) && <YouTubeLesson id={lesson.youtubeId} title={lesson.title}/>}
    {(fileId || file) && <button type="button" className="text-button fit" onClick={() => { setFile(null); setFileId(''); setSaved(false); }}>Remove uploaded video</button>}
    <button className="button primary fit" disabled={action.pending}>{action.pending ? 'Saving video…' : 'Save lesson video'}</button>
    {saved && <p role="status">Lesson video saved.</p>}
    <ErrorLine>{action.error}</ErrorLine>
    </form>
    <RecommendedVideos path={recommendations} admin onSelectOfficial={chooseVideo} fallbackTopic={course.title+' '+lesson.title}/>
  </>;
}
