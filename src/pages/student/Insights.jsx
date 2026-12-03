import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Flame, Sparkles, Target } from 'lucide-react';
import { date, Empty, Loading, PageTitle, Stat } from '../../common';
import { useLoad } from '../../hooks/useRequest';

export function StudentInsights() {
  const { data, error } = useLoad('/me/insights');
  if (!data) return <><PageTitle title="AI Skill Growth"/><Loading error={error}/></>;
  const topics = data.courses.flatMap(course => course.topics.map(topic => ({ ...topic, course })));
  const revision = topics.filter(topic => topic.questions > topic.correct);
  return <>
    <PageTitle title="AI Skill Growth" text="Track assessed skills and choose what to practice next."><Link className="button subtle" to="/roadmap">Open roadmap</Link></PageTitle>
    <div className="stat-grid">
      <Stat label="Completed study lessons" value={topics.filter(topic => topic.completed).length} icon={CheckCircle2}/>
      <Stat label="Topics to revise" value={revision.length} icon={Target}/>
      <Stat label="Learning streak (UTC)" value={data.streak + ' days'} icon={Flame}/>
    </div>
    {data.practiceScores?.length > 0 && <section className="surface panel stack"><h2>Recent AI practice scores</h2>
      {data.practiceScores.map(item => <div className="data-row" key={item._id}><span>{item.topic}</span><span>{item.result.score}% · {date(item.submittedAt)}</span></div>)}
    </section>}
    {!data.courses.length && <Empty icon={BookOpen}><Link className="text-link" to="/explore">Explore courses</Link> to start tracking your learning.</Empty>}
    {data.courses.map(course => <section className="surface panel stack" key={course.id}>
      <h2>{course.title}</h2>
      {course.quizzes.length ? <ul className="stack">
        {course.quizzes.map(quiz => <li key={quiz.id}>{quiz.title} · {quiz.score}% · {quiz.passed ? 'Passed' : 'Needs review'} · {date(quiz.submittedAt)}{quiz.history?.length > 1 && <small> · {quiz.history.length} attempts · first recorded score {quiz.history.at(-1).score}%</small>}</li>)}
      </ul> : <p className="muted">Submit an assessment to see topic evidence and recommendations.</p>}
      {course.unmappedMisses > 0 && <p className="muted">Some missed questions did not match a single topic. Open the assessment to review them.</p>}
      <div className="stack">
        {course.topics.filter(topic => topic.questions > topic.correct).map(topic => <article className="notice stack" key={topic.id}>
          <div><strong>{topic.title}</strong><p>{topic.correct} of {topic.questions} matched answers correct on your latest quiz results.{topic.historicalMisses > 1 && ' Missed ' + topic.historicalMisses + ' times across recorded quiz attempts.'}</p></div>
          <div className="row-actions">
            <Link className="button subtle" to={'/learn/' + course.id + '/' + topic.id}>Review lesson</Link>
            <Link className="button subtle" to={'/videos?' + new URLSearchParams({ course: course.id, topic: topic.id })}>Find videos</Link>
            <Link className="button subtle" to={'/tutor/' + course.id + '?' + new URLSearchParams({ lesson: topic.id, practice: '1' })}><Sparkles size={16}/> Practice with Tutor</Link>
            <Link className="button subtle" to={'/practice?' + new URLSearchParams({ course: course.id, lesson: topic.id })}>Generate practice</Link>
            {topic.quizId && <Link className="button subtle" to={'/learn/' + course.id + '/' + topic.quizId}>Open assessment</Link>}
          </div>
        </article>)}
      </div>
      <details><summary>Topic mastery evidence</summary><div className="stack">
        {course.topics.map(topic => <div className="data-row" key={topic.id}>
          <span>{topic.title}</span><span className="muted">{topic.completed ? 'Completed' : 'Incomplete'} · {topic.questions ? (topic.correct === topic.questions ? 'Correct on available evidence · ' : 'Needs revision · ') + topic.correct + '/' + topic.questions + ' correct' : 'Unassessed'}</span>
        </div>)}
      </div></details>
    </section>)}
  </>;
}
