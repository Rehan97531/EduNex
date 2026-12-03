import { useState } from 'react';
import { BookOpen, ClipboardCheck, Target } from 'lucide-react';
import { date, Empty, Loading, PageTitle, Stat } from '../../common';
import { useLoad } from '../../hooks/useRequest';

export function AdminLearningProgress() {
  const [selected, select] = useState('');
  const directory = useLoad('/studio');
  const courses = directory.data?.items || [];
  const course = courses.find(item => item._id === selected) || courses[0];
  const scope = course && encodeURIComponent(course._id);
  const roster = useLoad(scope ? '/studio/' + scope + '/roster' : null);
  const practice = useLoad(scope ? '/studio/learning-progress?courseId=' + scope : null);
  return <>
    <PageTitle title="Learning Progress" text="Review course completion, assessment results and reported practice activity."/>
    {!directory.data ? <Loading error={directory.error}/> : !course ? <Empty>No courses yet.</Empty> : <>
      <section className="surface panel">
        <label>Course<select aria-label="Reporting course" value={course._id} onChange={event => select(event.target.value)}>
          {courses.map(item => <option value={item._id} key={item._id}>{item.title}</option>)}
        </select></label>
      </section>
      {!practice.data ? <Loading error={practice.error}/> : <div className="stat-grid">
        <Stat label="Active enrollments" value={course.metrics.enrolled} icon={BookOpen}/>
        <Stat label="Scored practice submissions" value={practice.data.scored} icon={Target}/>
        <Stat label="Advisory practice reviews" value={practice.data.advisory} icon={ClipboardCheck}/>
        <Stat label="Average AI practice score" value={practice.data.average === null ? '—' : practice.data.average + '%'} icon={Target}/>
      </div>}
      <section className="surface panel stack">
        <h2>Student progress and course assessments</h2>
        {!roster.data ? <Loading error={roster.error}/> : !roster.data.length ? <Empty>No active enrollments for this course.</Empty> : <div className="table-wrap">
          <table className="data-table"><thead><tr><th scope="col">Learner</th><th scope="col">Progress</th><th scope="col">Last lesson activity</th><th scope="col">Course quiz results</th></tr></thead>
            <tbody>{roster.data.map(item => <tr key={item._id}>
              <th scope="row">{item.name}</th><td>{item.percent}%</td><td>{item.lastAt ? date(item.lastAt) : '—'}</td>
              <td>{item.quizzes.length ? <details><summary>{item.quizzes.length} graded attempts</summary>
                <ul>{item.quizzes.map((quiz,index) => <li key={index}>{quiz.name} · {quiz.score}%{quiz.passed ? ' · Passed' : ''}</li>)}</ul>
              </details> : '—'}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>
    </>}
  </>;
}
