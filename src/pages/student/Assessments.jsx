import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardList, FileUp } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { useApp } from '../../context/AppContext';
import { useLoad, useAction } from '../../hooks/useRequest';
import { Dialog } from '../../components/common/Dialog';
import { fromLocalDate } from '../../data/workspace';
import { downloadFile, storeFile } from '../../services/demoFiles';

const sections = [['quizzes', 'Available quizzes'], ['assignments', 'Assignments'], ['history', 'Results']];
export function Assessments() {
  const { user, workspace } = useApp();
  const enrolled = useLoad('/me/learning');
  const [params, setParams] = useSearchParams();
  const [selected, select] = useState(null);
  const view = sections.some(([id]) => id === params.get('view')) ? params.get('view') : 'quizzes';
  if (!enrolled.data) return <Loading error={enrolled.error}/>;
  const items = enrolled.data.items;
  const map = new Map(items.map(course => [course._id, course]));
  const quizzes = items.flatMap(course => (course.availableQuizzes || []).map(quiz => ({ ...quiz, course })));
  const assignments = workspace.assignments.filter(assignment => map.has(assignment.courseId)).sort((a, b) => a.date.localeCompare(b.date));
  const history = items.flatMap(course => course.quizzes.map(quiz => ({ ...quiz, course }))).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const submissions = assignments.map(assignment => ({ assignment, submission: workspace.submissions[assignment.id + ':' + user._id] })).filter(item => item.submission);
  return <><PageTitle title="Assessments" text="Take a quiz, submit project work, or review your results."/><div className="pills" aria-label="Assessment sections">{sections.map(([id, label]) => <button key={id} className={id === view ? 'selected' : ''} aria-pressed={id === view} onClick={() => setParams({ view: id })}>{label}</button>)}</div>
    {view === 'quizzes' && (quizzes.length ? <section className="surface panel"><h2>Course quizzes</h2>{quizzes.map(quiz => <div className="data-row" key={quiz._id}><div><strong>{quiz.title}</strong><small>{quiz.course.title} · {quiz.questions} questions · {quiz.pass}% to pass</small></div><Link className="button primary" to={'/learn/' + quiz.course._id + '/' + quiz._id}>Open quiz</Link></div>)}</section> : <Empty icon={ClipboardList}>Enroll in a course to access its quizzes.</Empty>)}
    {view === 'assignments' && <section className="surface panel"><h2>Course assignments</h2><p>Browser preview. File submissions and grades are stored on this device.</p>{assignments.length ? assignments.map(assignment => { const record = workspace.submissions[assignment.id + ':' + user._id]; return <div className="data-row" key={assignment.id}><div><strong>{assignment.title}</strong><small>{map.get(assignment.courseId).title} · due {date(fromLocalDate(assignment.date))}</small></div><div className="row-actions"><span className="tag">{record?.grade !== undefined ? record.grade + '%' : record ? 'Submitted' : 'To do'}</span><button className="button subtle" onClick={() => select(assignment)}>{record ? 'View submission' : 'Submit work'}</button></div></div>; }) : <p>No assignments for your enrolled courses.</p>}</section>}
    {view === 'history' && <div className="split"><section className="surface panel"><h2>Quiz results</h2>{history.length ? history.map(quiz => <div className="data-row" key={quiz._id}><div><strong>{quiz.title}</strong><small>{quiz.course.title} · {date(quiz.submittedAt)}</small></div><span className={'tag ' + (quiz.passed ? 'status-ok' : '')}>{quiz.score}% · {quiz.passed ? 'Passed' : 'Submitted'}</span></div>) : <p>Results appear after you submit a quiz.</p>}</section>
      <section className="surface panel"><h2>Assignment feedback</h2>{submissions.length ? submissions.map(({ assignment, submission }) => <div className="data-row" key={assignment.id}><div><strong>{assignment.title}</strong><small>{submission.grade === undefined ? 'Awaiting grading' : submission.grade + '% · ' + (submission.feedback || 'Graded')}</small></div><button className="button subtle" onClick={() => select(assignment)}>Details</button></div>) : <p>No submitted assignments yet.</p>}</section></div>}
    {selected && <Submission key={selected.id} assignment={selected} onClose={() => select(null)}/>}
  </>;
}
function Submission({ assignment, onClose }) {
  const { user, workspace, updateWorkspace } = useApp();
  const id = assignment.id + ':' + user._id;
  const current = workspace.submissions[id];
  const [file, setFile] = useState(null);
  const [note, setNote] = useState('');
  const action = useAction();
  return <Dialog title={assignment.title} onClose={onClose}><p>{assignment.details}</p><p>Due {date(fromLocalDate(assignment.date))}</p>
    {current ? <div className="stack"><p className="preserve">{current.note}</p><button className="button subtle fit" onClick={() => action.run(() => downloadFile(current.file))}>Download {current.file.name}</button><div className="notice">{current.grade === undefined ? 'Awaiting instructor feedback.' : 'Grade · ' + current.grade + '%'}</div>{current.feedback && <p className="preserve">{current.feedback}</p>}</div> :
      <form className="stack" onSubmit={e => { e.preventDefault(); action.run(async () => {
        const attachment = await storeFile(file, id);
        if (!attachment) throw new Error('Choose a file to submit.');
        updateWorkspace(old => ({ ...old, submissions: { ...old.submissions, [id]: { assignmentId: assignment.id, userId: user._id, studentName: user.name, date: new Date().toISOString(), file: attachment, note: note.trim() } } }));
      }); }}><label>Attachment<input type="file" required onChange={e => setFile(e.target.files[0])}/></label><label>Notes for the instructor<textarea value={note} maxLength={1200} onChange={e => setNote(e.target.value)}/></label><button className="button primary fit" disabled={action.pending}><FileUp size={17}/> Submit assignment</button></form>}
    <ErrorLine>{action.error}</ErrorLine>
  </Dialog>;
}
