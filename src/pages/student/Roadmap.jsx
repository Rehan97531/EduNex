import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Flag, Sparkles } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { api } from '../../services/api';
import { useAction, useLoad } from '../../hooks/useRequest';

export function Roadmap() {
  const roadmap = useLoad('/me/insights');
  if (!roadmap.data) return <><PageTitle title="Personalized Roadmap"/><Loading error={roadmap.error}/></>;
  const { courses, weekly } = roadmap.data;
  return <>
    <PageTitle title="Personalized Roadmap" text="Plan your week and work on skills your recent activity shows you should revisit."/>
    <WeeklyGoals weekly={weekly} onSave={roadmap.reload}/>
    {!courses.length && <Empty icon={BookOpen}>Enroll in a course to start a roadmap. <Link className="text-link" to="/explore">Explore courses</Link></Empty>}
    {courses.map(course => <CourseRoadmap key={course.id} course={course}/>)}
  </>;
}

function WeeklyGoals({ weekly, onSave }) {
  const [saved, setSaved] = useState(false);
  const action = useAction();
  return <section className="surface panel stack">
    <div className="section-heading"><h2>Weekly goals</h2><small>Week starting {weekly.startsOn} (UTC)</small></div>
    <div className="field-grid">
      <div><strong>{weekly.completedLessons} / {weekly.goal.lessons} lessons</strong><progress aria-label="Weekly lesson goal" max={weekly.goal.lessons} value={weekly.completedLessons}/></div>
      <div><strong>{weekly.completedPractice} / {weekly.goal.practice} practice attempts</strong>
        {weekly.goal.practice > 0 && <progress aria-label="Weekly practice goal" max={weekly.goal.practice} value={weekly.completedPractice}/>}</div>
    </div>
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      action.run(async () => {
        await api('/me/learning-goal', 'PATCH', { lessons: Number(form.get('lessons')), practice: Number(form.get('practice')) });
        setSaved(true);
        onSave();
      });
    }}>
      <div className="field-grid">
        <label>Weekly lesson target<input name="lessons" type="number" required min="1" max="35" defaultValue={weekly.goal.lessons}/></label>
        <label>Weekly practice target<input name="practice" type="number" required min="0" max="35" defaultValue={weekly.goal.practice}/></label>
      </div>
      <button className="button subtle fit" disabled={action.pending}>{action.pending ? 'Saving…' : 'Save goals'}</button>
      <ErrorLine>{action.error}</ErrorLine>{saved && <p role="status">Weekly goals saved.</p>}
    </form>
  </section>;
}

function CourseRoadmap({ course }) {
  const remaining = course.topics.filter(topic => !topic.completed);
  const revise = course.topics.filter(topic => topic.questions > topic.correct)
    .sort((a, b) => b.historicalMisses - a.historicalMisses || (b.questions - b.correct) - (a.questions - a.correct));
  const strong = course.topics.filter(topic => topic.questions > 0 && topic.correct === topic.questions);
  const next = revise[0] || remaining[0];
  const completed = course.topics.length - remaining.length;
  return <section className="surface panel stack">
    <div className="section-heading"><h2>{course.title}</h2><span>{completed} completed · {remaining.length} remaining</span></div>
    {course.topics.length > 0 && <progress aria-label={course.title + ' study topics completed'} max={course.topics.length} value={completed}/>}
    <div className="field-grid">
      <div><h3>Correct on assessed topics</h3><p>{strong.length ? strong.map(topic => topic.title).join(', ') : 'Submit a graded quiz to build evidence.'}</p></div>
      <div><h3>Topics to revise</h3><p>{revise.length ? revise.map(topic => topic.title).join(', ') : 'No revision topic identified in your latest graded results.'}</p></div>
    </div>
    <p className="inline-icon"><Flag size={17}/>{course.finishedAt ? 'Course completion recorded ' + date(course.finishedAt) : completed >= Math.ceil(course.topics.length / 2) && course.topics.length ? 'Halfway through the study topics. Finish remaining lessons and assessments.' : 'Milestone: complete half of the study topics.'}</p>
    {next ? <div className="notice stack">
      <strong>{revise.length ? 'Review next' : 'Study next'} · {next.title}</strong>
      <div className="row-actions">
        <Link className="button subtle" to={'/learn/' + course.id + '/' + next.id}>Open lesson</Link>
        <Link className="button subtle" to={'/videos?' + new URLSearchParams({ course: course.id, topic: next.id })}>Find videos</Link>
        <Link className="button subtle" to={'/tutor/' + course.id + '?' + new URLSearchParams({ lesson: next.id, plan: '1' })}>Ask AI for a study plan</Link>
        <Link className="button primary" to={'/practice?' + new URLSearchParams({ course: course.id, lesson: next.id })}><Sparkles size={16}/> Generate practice</Link>
      </div>
    </div> : <Link className="button subtle fit" to="/assessments">Review assessments</Link>}
    <details><summary>Remaining study topics</summary>{remaining.length ? <ol>
      {remaining.map(topic => <li key={topic.id}><Link className="text-link" to={'/learn/' + course.id + '/' + topic.id}>{topic.title}</Link></li>)}
    </ol> : <p>All study topics completed.</p>}</details>
  </section>;
}
