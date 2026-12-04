import { StaggerContainer } from '../../components/motion/Motion';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, ClipboardCheck, FileText, Users } from 'lucide-react';
import { date, Empty, Loading, money, PageTitle, Stat, ListControls } from '../../common';
import { useLoad } from '../../hooks/useRequest';
import { SeriesChart } from '../../components/charts/Charts';
import { useApp } from '../../context/AppContext';
import { CourseArt } from '../../components/courses/CourseCard';
import { inDemoWorkspace } from '../../utils/routes';
import { matchesText } from '../../utils/listFilters';

const format = amount => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount / 100);
export function InstructorOverview() {
  const { data, error } = useLoad('/studio');
  const { user, workspace } = useApp();
  if (!data) return <Loading error={error}/>;
  const { items, recent } = data;
  const courseIds = new Set(items.map(c => c._id));
  const pending = Object.values(workspace.submissions).filter(submission => submission.grade === undefined && workspace.assignments.some(a => a.id === submission.assignmentId && courseIds.has(a.courseId)));
  const chart = items.slice(0, 8).map(course => ({
    label: course.title.replace(/ Complete Course$/, ''), enrolled: course.metrics.enrolled, engaged: course.metrics.engaged, finished: course.metrics.finished,
  }));
  return <div className="vd-dashboard instructor-dashboard"><div className="en-dashboard-welcome vd-welcome vd-instructor-welcome"><span className="vd-eyebrow">THE TEACHING WORKSPACE</span><PageTitle title="Instructor overview" text={'Welcome, ' + user.name.split(' ')[0] + '. Track how your courses and learners are doing.'}><Link className="button subtle" to="/studio/courses"><BookOpen size={17} aria-hidden="true"/>My courses</Link>{user.demoSubscription && <Link className="button subtle" to="/studio/demo-course/new">Add demo course</Link>}<Link className="button subtle" to="/studio/demo-payments">Demo payments</Link>{!inDemoWorkspace() && <Link className="button primary" to="/studio/ai-course">AI Course Creator</Link>}</PageTitle>{user.demoSubscription && <p role="status">Demo subscription active. You can publish AI courses to the demo catalog. No real payment was collected.</p>}</div>
    <StaggerContainer className="stat-grid vd-metrics"><Stat animated to="/studio/courses" label="Total courses" value={items.length} icon={BookOpen}/><Stat animated to="/studio/courses?status=published" label="Published" value={items.filter(c => c.status === 'published').length} icon={BookOpen} tone="emerald"/><Stat animated to="/studio/courses?status=drafts" label="Drafts" value={items.filter(c => ['draft', 'rejected'].includes(c.status)).length} icon={FileText} tone="blue"/><Stat animated to="/studio/courses?status=review" label="Pending review" value={items.filter(c => c.status === 'review').length} icon={ClipboardCheck} tone="orange"/><Stat animated to="/studio/students" label="Active enrollments" value={items.reduce((sum, c) => sum + c.metrics.enrolled, 0)} icon={Users}/></StaggerContainer>
    <section className="surface product-focus" aria-labelledby="instructor-focus-heading"><div><span className="vd-eyebrow">YOUR TEACHING PRIORITIES</span><h2 id="instructor-focus-heading">Move the right work forward.</h2><p>Course counts reflect assigned courses returned by the existing service. Grading is a browser preview.</p></div><div className="product-focus-actions"><Link to="/studio/courses?status=drafts"><FileText size={20} aria-hidden="true"/><span><strong>Shape your drafts</strong><small>{items.filter(c=>['draft','rejected'].includes(c.status)).length} drafts or revisions</small></span></Link><Link to="/studio/courses?status=review"><ClipboardCheck size={20} aria-hidden="true"/><span><strong>Follow course review</strong><small>{items.filter(c=>c.status==='review').length} awaiting review</small></span></Link><Link to="/studio/assignments"><Users size={20} aria-hidden="true"/><span><strong>Review submissions</strong><small>{pending.length} awaiting grades · browser preview</small></span></Link></div></section>
    <section className="vd-course-gallery"><div className="vd-section-title"><div><span className="vd-eyebrow">YOUR COURSE PORTFOLIO</span><h2>Built to teach. Ready to shape.</h2></div><Link className="text-link" to="/studio/courses">View all courses</Link></div>
      {items.length ? <div className="vd-gallery-grid">{items.slice(0,3).map(course => <article className="vd-gallery-card surface" key={course._id}>
        <Link to={'/studio/'+course._id} className="course-art-link" aria-label={'Open assigned course: '+course.title}><CourseArt course={course}/></Link>
        <div className="vd-gallery-copy"><span className={'tag capitalize' + ({published:' status-ok',review:' status-warning',rejected:' status-danger'}[course.status] || '')}>{course.status}</span><h3><Link to={'/studio/'+course._id}>{course.title}</Link></h3><p>{course.category}</p><p><strong>Price: {money(course.price, course.currency)}</strong></p><Link className="text-link" to={'/studio/'+course._id}>Open course workspace <span aria-hidden="true">↗</span></Link></div>
      </article>)}</div> : <Empty>Your assigned courses will appear here.</Empty>}
    </section>
    <div className="chart-grid vd-teaching-analytics"><section className="surface panel"><div className="section-heading"><div><h2>Course performance</h2><p>Activity across your latest courses</p></div><Link className="text-link" to="/studio/courses">View courses</Link></div>{chart.length ? <SeriesChart data={chart} labels series={[{ key: 'enrolled', name: 'Enrolled', color: 'var(--chart-purple)' }, { key: 'engaged', name: 'Started', color: 'var(--chart-blue)' }, { key: 'finished', name: 'Completed', color: 'var(--emerald)' }]}/> : <Empty>Course performance appears when an administrator assigns a course.</Empty>}</section>
      <section className="surface panel"><h2>Course revenue</h2><div className="big-number">{format(items.reduce((sum, c) => sum + c.revenue, 0))}</div><p>Recorded paid-order totals for your courses. Refunded orders are excluded. Provider environment and currency classification require review; this is not a certified live collection total.</p><div className="section-heading"><h3>Assignments awaiting grades</h3><Link className="text-link" to="/studio/assignments">{pending.length}</Link></div><small>Browser preview</small></section></div>
    <section className="surface panel vd-timeline"><div className="section-heading"><h2>Recent enrollments</h2><Link className="text-link" to="/studio/students">View students</Link></div>{recent.length ? recent.map(e => <div className="data-row" key={e._id}><strong>{items.find(c => c._id === e.courseId)?.title}</strong><span>{date(e.createdAt)}</span></div>) : <p>No recent enrollments.</p>}</section>
  </div>;
}
export function InstructorStudents() {
  const courses = useLoad('/studio');
  const [selection, select] = useSearchParams();
  const selected = courses.data?.items.find(c => c._id === selection.get('course')) || courses.data?.items.find(c => c.status === 'published') || courses.data?.items[0];
  const roster = useLoad(selected ? '/studio/' + selected._id + '/roster' : null);
  const query = selection.get('q') || '', progress = selection.get('progress') || 'all';
  const update = (key, value) => { const next = new URLSearchParams(selection); if (value && value !== 'all') next.set(key,value); else next.delete(key); select(next, { replace: key === 'q' }); };
  const visible = (roster.data || []).filter(student => matchesText(query,[student.name])
    && (progress === 'all' || (typeof student.percent === 'number' && (progress === 'completed' ? student.percent === 100 : progress === 'started' ? student.percent < 100 && (student.percent > 0 || Boolean(student.lastAt)) : student.percent === 0 && !student.lastAt))));
  return <><PageTitle title="Students" text="Review progress and quiz results for students enrolled in your courses."/>
    <ListControls label="Search enrolled students" query={query} onQuery={value => update('q',value)} placeholder="Student name"
      onReset={() => { const next = new URLSearchParams(); if (selected) next.set('course',selected._id); select(next); }}
      summary={roster.data ? visible.length + ' of ' + roster.data.length + ' returned students shown' : 'Choose a course to review its roster.'}>
      <label>Completion<select value={progress} onChange={event => update('progress',event.target.value)}><option value="all">All progress</option><option value="new">Not started</option><option value="started">In progress</option><option value="completed">Completed</option></select></label>
    </ListControls>
    {!courses.data ? <Loading error={courses.error}/> : !selected ? <Empty>Student records appear when an administrator assigns a course.</Empty> :
      <section className="surface panel"><div className="section-heading"><h2>Course roster</h2><label className="sort-label">Course<select value={selected._id} onChange={e => update('course', e.target.value)}>{courses.data.items.map(c => <option value={c._id} key={c._id}>{c.title}</option>)}</select></label></div>
      {!roster.data ? <Loading error={roster.error}/> : visible.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Student</th><th scope="col">Progress</th><th scope="col">Quiz results</th><th scope="col">Last active</th></tr></thead><tbody>
        {visible.map(student => <tr key={student._id}><th scope="row">{student.name}</th><td>{typeof student.percent === 'number' ? <div className="progress-line"><progress max="100" value={student.percent} aria-label={student.name + ' progress'}/><span>{student.percent}%</span></div> : 'Not available'}</td><td>{student.quizzes?.length ? student.quizzes.map((q, i) => <div key={i}>{q.name} · {q.score}%</div>) : Object.hasOwn(student,'quizzes') ? 'No attempts' : 'Not available'}</td><td>{student.lastAt ? date(student.lastAt) : 'Not yet active'}</td></tr>)}
      </tbody></table></div> : <p>{roster.data.length ? 'No students match these filters.' : 'No active students in this course.'}</p>}</section>}
  </>;
}
