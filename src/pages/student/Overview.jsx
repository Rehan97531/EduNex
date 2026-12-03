import { StaggerContainer } from '../../components/motion/Motion';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, BookOpen, CalendarDays, ClipboardCheck, CheckCircle2, Clock3, Compass, Flame, Play, Sparkles } from 'lucide-react';
import { date, Empty, Loading, PageTitle, Stat, ListControls } from '../../common';
import { useApp } from '../../context/AppContext';
import { useLoad } from '../../hooks/useRequest';
import { RecommendedVideos } from '../../components/learning/RecommendedVideos';
import { weakTopics } from '../../data/skillEvidence';
import { LessonVideoSearch } from '../../components/learning/LessonVideoSearch';
import { CourseArt, CourseCard } from '../../components/courses/CourseCard';
import { ProgressChart, SeriesChart } from '../../components/charts/Charts';
import { courseLink } from '../../utils/routes';
import { DemoLearning } from '../demo/Demo';
import { fromLocalDate, localDate, offsetDate } from '../../data/workspace';

import { matchesText } from '../../utils/listFilters';
import { dateTime, JitsiJoin, livePath, LiveStatus, useLiveStatus } from '../classroom/LiveClasses';

function StudentLiveClasses() {
  const { data } = useLiveStatus(livePath);
  const records = (data?.classes || []).filter(record => record.meetingUrl).slice(0, 2);
  if (!records.length) return null;
  return <section className="surface panel stack">
    <div className="section-heading"><h2>Live classes</h2><Link className="text-link" to={livePath}>View schedule</Link></div>
    {records.map(record => <article className="live-actions" key={record.id}>
      <div><strong>{record.title}</strong><p className="live-meta">{record.courseTitle} · {record.instructorName} · {dateTime(record.startsAt)}</p></div>
      <LiveStatus value={record.status}/><JitsiJoin url={record.meetingUrl}/>
    </article>)}
  </section>;
}

const states = [['all', 'All courses'], ['progress', 'In progress'], ['done', 'Completed'], ['new', 'Not started']];
const status = course => course.percent === 100 ? 'done' : course.completedCount || course.lastAt ? 'progress' : 'new';
function ActivityChart({ events }) {
  const [period, setPeriod] = useState(7);
  const today = new Date();
  const counts = new Map();
  events.filter(event => event.type === 'lesson.completed').forEach(event => {
    const key = localDate(new Date(event.createdAt));
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const data = Array.from({ length: period }, (_, i) => {
    const day = offsetDate(today, i - period + 1);
    return { label: day.toLocaleDateString(undefined, period === 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' }), lessons: counts.get(localDate(day)) || 0 };
  });
  return <section className="surface panel"><div className="section-heading"><div><h2>Learning activity</h2><p>Lessons completed by day</p></div><label className="sort-label"><span className="sr-only">Activity period</span><select value={period} onChange={e => setPeriod(Number(e.target.value))}><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label></div><SeriesChart data={data} series={[{ key: 'lessons', name: 'Lessons', color: 'var(--chart-purple)' }]}/></section>;
}
export function StudentOverview() {
  const { user, workspace } = useApp();
  const { data, error } = useLoad('/me/learning');
  const catalog = useLoad('/catalog?sort=popular');
  const announcements = useLoad('/announcements');
  const insights = useLoad('/me/insights');
  const practice = useLoad('/me/practice');
  const tutor = useLoad('/me/ai-activity');
  if (!data) return <Loading error={error}/>;
  const { items, events } = data;
  const current = items.find(c => status(c) === 'progress') || items.find(c => status(c) === 'new');
  const weak = weakTopics(insights.data?.courses);
  const next = weak[0] || insights.data?.courses.find(entry=>entry.id===current?._id)?.topics.find(topic=>!topic.completed);
  const nextCourseId=weak[0]?.courseId || current?._id;
  const todaysLessons=events.filter(event=>event.type==='lesson.completed' && localDate(new Date(event.createdAt))===localDate()).length;
  const attempts=practice.data?.items || [];
  const active=attempts.filter(item=>!item.result && item.kind !== 'quiz').slice(0,3);
  const recentPerfect=attempts.find(item=>item.result?.type==='scored' && item.result.score===100);
  const certificates = items.filter(c => c.certificate);
  const completed = items.filter(c => status(c) === 'done').length;
  const underway = items.filter(c => status(c) === 'progress').length;
  const hours = items.reduce((sum, course) => sum + (course.completedMinutes || 0), 0) / 60;
  const upcoming = workspace.assignments.filter(a => a.date >= localDate() && items.some(course => course._id === a.courseId) && !workspace.submissions[a.id + ':' + user._id]).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const recommended = (catalog.data?.items || []).filter(c => !items.some(owned => owned._id === c._id)).slice(0, 3);
  return <div className="vd-dashboard student-dashboard">
    <header className="en-dashboard-welcome vd-welcome vd-student-welcome">
      <div><span className="vd-eyebrow">YOUR LEARNING SPACE</span><h1>Welcome back, {user.name.split(' ')[0]}<span className="vd-title-dot">.</span></h1>
        <p>{items.length ? 'Pick up your next lesson, or practice a skill you want to improve.' : 'Start with a course that matches the skills you want to build.'}</p></div>
      <Link className="button subtle" to="/learning">My Learning <BookOpen size={17} aria-hidden="true"/></Link>
    </header>
    <StudentLiveClasses/>
    {items.length>0 && <StaggerContainer className="stat-grid vd-metrics"><Stat animated to="/learning" label="Enrolled courses" value={items.length} icon={BookOpen}/><Stat animated to="/learning?status=progress" label="In progress" value={underway} icon={Play} tone="blue"/><Stat animated to="/learning?status=done" label="Completed courses" value={completed} icon={CheckCircle2} tone="emerald"/><Stat animated to="/insights" label="Estimated learning hours" value={hours.toFixed(1) + 'h'} icon={Clock3} tone="orange"/><Stat animated to="/student/certificates" label="Certificates earned" value={certificates.length} icon={Award} tone="emerald"/></StaggerContainer>}
    <section className="surface product-focus" aria-labelledby="student-focus-heading"><div><span className="vd-eyebrow">YOUR NEXT ACTIONS</span><h2 id="student-focus-heading">Make the next step clear.</h2><p>Learning records come from your account. Assignment reminders below remain browser-local previews.</p></div><div className="product-focus-actions"><Link to={current?courseLink(current):'/explore'}><Play size={20} aria-hidden="true"/><span><strong>{current?'Continue your course':'Find a course'}</strong><small>{current?current.title:'Explore the existing catalog'}</small></span></Link><Link to="/assessments?view=assignments"><ClipboardCheck size={20} aria-hidden="true"/><span><strong>Review assignments</strong><small>{upcoming.length} upcoming in the browser preview</small></span></Link><Link to="/student/certificates"><Award size={20} aria-hidden="true"/><span><strong>See achievements</strong><small>{certificates.length} course certificates recorded</small></span></Link></div></section>
    <div className="vd-student-board"><div className="vd-board-main">{current ? <section className="workspace-feature vd-continue"><div><div className="eyebrow">CONTINUE LEARNING</div><h2>{current.title}</h2><p>{current.lastLesson || 'Start your first lesson in this course.'}</p><div className="progress-line"><progress max="100" value={current.percent} aria-label="Course progress"/><span>{current.percent}%</span></div><Link className="button light fit" to={courseLink(current)}>{current.lastAt ? 'Resume course' : 'Start course'}</Link></div><div className="vd-continue-cover" aria-hidden="true"><CourseArt course={current}/></div></section> : <section className="workspace-feature vd-continue"><div><h2>Choose your next course</h2><p>Start a new course or revisit one you’ve already completed.</p><Link className="button light fit" to="/explore"><Compass size={17}/> Explore courses</Link></div><span className="feature-art" aria-hidden="true"><BookOpen size={78}/></span></section>}</div><aside className="vd-board-side"><section className="vd-daily-card"><span className="vd-eyebrow">LEARNING RHYTHM</span><h2>Your next small win.</h2>
      {items.length>0 ? <><div className="vd-daily-number"><strong>{todaysLessons}</strong><span>{todaysLessons===1?'lesson':'lessons'} completed today</span></div>
        {insights.data ? <><div className="vd-streak-line"><Flame size={22} aria-hidden="true"/><span><strong>{insights.data.streak} consecutive learning days</strong><small>Build on your learning activity</small></span></div><Link className="button light" to="/roadmap">Weekly goal · {insights.data.weekly.completedLessons}/{insights.data.weekly.goal.lessons} lessons</Link></> : <Loading error={insights.error}/>}</>
      : <><p>Find a course and take your first learning step.</p><Link className="button light" to="/explore">Explore courses</Link></>}
    </section>{items.length>0 && <section className="surface panel vd-upcoming"><div className="section-heading"><h2>Upcoming deadlines</h2><Link className="text-link" to="/schedule"><CalendarDays size={17}/> Schedule</Link></div>{upcoming.length ? upcoming.map(item => <div className="data-row" key={item.id}><div><strong>{item.title}</strong><small>{date(fromLocalDate(item.date))} · Browser preview</small></div></div>) : <p>No upcoming assignment deadlines.</p>}</section>}</aside></div>


    {announcements.data?.length > 0 && <section className="surface panel"><h2>Announcements</h2>{announcements.data.map(a => <p key={a._id}>{a.text}</p>)}</section>}
    {next && nextCourseId && <section className="surface panel stack ux-panel ux-focus skill-growth-panel">
      <div className="section-heading"><h2 className="inline-icon"><Sparkles size={19}/> Recommended next step</h2><Link className="text-link" to="/ai-center">AI Command Center</Link></div>
      <strong>{next.title}</strong><p>{weak.length ? (next.historicalMisses>1?'This topic has been missed across multiple assessments.':'Your latest assessment identified this topic for revision.') : 'This is the next unfinished topic in your current course.'}</p>
      <div className="row-actions"><Link className="button primary" to={'/learn/'+nextCourseId+'/'+next.id}>{weak.length?'Review lesson':'Open next lesson'}</Link>
        <Link className="button subtle" to={'/practice?'+new URLSearchParams({course:nextCourseId,lesson:next.id,kind:'challenge'})}>Practice this topic</Link></div>
    </section>}

    {active.length>0 && <section className="surface panel stack ux-panel"><h2>Active challenges</h2>{active.map(item=><Link className="data-row" key={item._id} to={'/practice?attempt='+item._id}><span><strong>{item.title}</strong><small>{item.topic}</small></span><span>Resume</span></Link>)}</section>}
    {items.length>0 && <section className="surface panel stack skill-growth-panel"><div className="section-heading"><h2 className="inline-icon"><Sparkles size={19}/> AI Skill Growth</h2><Link className="text-link" to="/skills">Explore Skill Universe</Link></div>
      {insights.data ? <p>{insights.data.courses.reduce((sum, course) => sum + course.topics.filter(topic => topic.questions > topic.correct).length, 0)} topics to revise · {insights.data.streak} consecutive learning days</p> : <Loading error={insights.error}/>}
      <div className="row-actions"><Link className="button primary" to="/roadmap">Open roadmap</Link><Link className="button subtle" to="/practice">Practice Center</Link></div>
    </section>}
    {next && nextCourseId && <RecommendedVideos key={next.id} path={'/courses/'+nextCourseId+'/lessons/'+next.id+'/recommendations'}/>}
    <details className="surface panel"><summary>Search learning videos</summary><LessonVideoSearch inline key={current?._id || 'general'} courseTitle={current?.title} lessonTitle={current?.lastLesson || ''}/></details>
    {tutor.data?.length>0 && <section className="surface panel stack ux-panel"><div className="section-heading"><h2>Recent Tutor conversations</h2><Link className="text-link" to="/ai-center">All conversations</Link></div>
      {tutor.data.slice(0,3).map(chat=><Link className="data-row" key={chat.courseId+chat.chat} to={'/tutor/'+chat.courseId+'?'+new URLSearchParams({chat:chat.chat})}><strong>{chat.title}</strong><small>{chat.course}</small></Link>)}</section>}
    {items.length>0 && <div className="chart-grid"><ActivityChart events={events}/><section className="surface panel"><h2>Learning progress</h2><p>Where you are in your courses</p><ProgressChart items={items}/></section></div>}
    {items.length>0 && <div className="split"><section className="surface panel"><div className="section-heading"><h2>Recent activity</h2><Link className="text-link" to="/assessments?view=history">Results</Link></div>{events.length ? events.slice(0, 5).map(event => <div className="data-row" key={event._id}><div><strong>{event.type === 'quiz.submitted' ? 'Quiz submitted · ' + event.score + '%' : 'Lesson completed'}</strong><small>{items.find(c => c._id === event.courseId)?.title || 'Course'} · {date(event.createdAt)}</small></div></div>) : <p>Finish a lesson or submit a quiz to see activity here.</p>}</section>
    </div>}
    {recentPerfect && <section className="surface panel stack ux-panel"><h2>Challenge milestone</h2><p>{recentPerfect.title} · 100% on scored practice.</p><Link className="button subtle fit" to={'/practice?'+new URLSearchParams({course:recentPerfect.courseId,lesson:recentPerfect.lessonId,kind:'challenge'})}>Try a coding challenge</Link></section>}
    {certificates.length>0 && <section className="surface panel"><div className="section-heading"><h2>Recent achievements</h2><Link className="text-link" to="/student/certificates">Certificates</Link></div>{certificates.length ? certificates.slice(0, 3).map(course => <div className="data-row" key={course._id}><span className="inline-icon"><Award size={19}/>{course.title}</span><span>{date(course.certificate.issuedAt)}</span></div>) : null}</section>}
    {recommended.length > 0 && <section className="stack"><div className="section-heading"><h2>Recommended courses</h2><Link className="text-link" to="/explore">Full catalog</Link></div><div className="course-grid related-grid">{recommended.map(c => <CourseCard key={c._id} course={c}/>)}</div></section>}

  </div>;
}

export function MyLearning() {
  const [params, setParams] = useSearchParams();
  const { demo } = useApp();
  const demoView = !demo && params.get('view') === 'demo';
  const result = useLoad(demoView ? null : '/me/learning');
  const current = states.some(([id]) => id === params.get('status')) ? params.get('status') : 'all';
  const data = result.data;
  const items = data?.items || [];
  const query = params.get('q') || '';
  const category = params.get('category') || '';
  const instructor = params.get('instructor') || '';
  const sort = params.get('sort') || 'recent';
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value); else next.delete(key);
    setParams(next, { replace: key === 'q' });
  };
  const categories = [...new Set(items.map(course => course.category).filter(Boolean))].sort();
  const instructors = [...new Set(items.map(course => course.instructor).filter(Boolean))].sort();
  const list = items.filter(course => (current === 'all' || status(course) === current)
    && (!category || course.category === category) && (!instructor || course.instructor === instructor)
    && matchesText(query, [course.title, course.category, course.instructor]));
  list.sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title)
    : sort === 'progress' ? b.percent - a.percent
    : (Date.parse(b.lastAt || b.createdAt) || 0) - (Date.parse(a.lastAt || a.createdAt) || 0));
  return <><PageTitle title="My Learning" text="Continue a course, revisit a lesson, or review your progress."><Link className="button subtle" to="/explore"><Compass size={17}/> Explore courses</Link></PageTitle>
    {!demo && <nav className="row-actions" aria-label="Learning mode">
      <Link className={'button ' + (demoView ? 'subtle' : 'primary')} to="/learning" aria-current={!demoView ? 'page' : undefined}>Live courses</Link>
      <Link className={'button ' + (demoView ? 'primary' : 'subtle')} to="/learning?view=demo" aria-current={demoView ? 'page' : undefined}>Demo courses</Link>
    </nav>}
    {demoView ? <DemoLearning/> : <>
    <ListControls label="Search your courses" query={query} onQuery={value => update('q', value)} placeholder="Title, category or instructor"
      onReset={() => setParams({})} summary={data ? list.length + ' of ' + items.length + ' enrolled courses shown' : 'Loading your courses…'}>
      <label>Category<select value={category} onChange={event => update('category', event.target.value)}><option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Instructor<select value={instructor} onChange={event => update('instructor', event.target.value)}><option value="">All instructors</option>{instructors.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Sort by<select value={sort} onChange={event => update('sort', event.target.value)}><option value="recent">Recently active</option><option value="title">Course title</option><option value="progress">Progress: high to low</option></select></label>
    </ListControls>
    <div className="pills" aria-label="Learning status">{states.map(([key, name]) => <button type="button" key={key} className={key === current ? 'selected' : ''} aria-pressed={key === current} onClick={() => update('status', key)}>{name}{data ? ' · ' + items.filter(course => key === 'all' || status(course) === key).length : ''}</button>)}</div>
    {!data ? <Loading error={result.error}/> : list.length ? <div className="course-grid dashboard-course-grid">{list.map(course => <CourseCard key={course._id} course={course} learning onReviewSaved={result.reload}/>)}</div> : <Empty>{items.length ? 'No enrolled courses match these filters.' : 'Enroll in a course to get started.'} <Link className="text-link" to="/explore">Explore courses</Link></Empty>}
    {!demo && <DemoLearning compact/>}
    </>}
  </>;
}
