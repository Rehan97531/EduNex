import { useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { useApp } from '../../context/AppContext';
import { useLoad, useAction } from '../../hooks/useRequest';
import { Dialog } from '../../components/common/Dialog';
import { fromLocalDate, localDate, newKey, offsetDate } from '../../data/workspace';
import { downloadFile } from '../../services/demoFiles';

export function InstructorAssignments() {
  const { workspace, updateWorkspace } = useApp();
  const courses = useLoad('/studio');
  const action = useAction();
  const [editor, edit] = useState(null);
  const [selected, select] = useState(null);
  if (!courses.data) return <Loading error={courses.error}/>;
  const map = new Map(courses.data.items.map(course => [course._id, course]));
  const assignments = workspace.assignments.filter(a => map.has(a.courseId));
  const submissions = Object.entries(workspace.submissions).filter(([, submission]) => assignments.some(a => a.id === submission.assignmentId)).sort(([, a], [, b]) => b.date.localeCompare(a.date));
  const record = selected && workspace.submissions[selected];
  return <><PageTitle title="Assignments" text="Create project work, review submissions, and give students feedback."><button className="button primary" onClick={() => edit({})} disabled={!map.size}><Plus size={17}/> New assignment</button></PageTitle>
    <p className="preview-note">Browser preview · Assignments, submissions, and grading are shared between demo roles on this device.</p>
    <div className="split"><section className="surface panel"><h2>Course assignments</h2>{assignments.length ? assignments.map(item => <div className="data-row" key={item.id}><div><strong>{item.title}</strong><small>{map.get(item.courseId).title} · Due {date(fromLocalDate(item.date))}</small></div><button className="button subtle" onClick={() => edit(item)}>Edit</button></div>) : <Empty icon={ClipboardList}>No assignments for your courses.</Empty>}</section>
    <section className="surface panel"><h2>Student submissions</h2>{submissions.length ? submissions.map(([key, item]) => <div className="data-row" key={key}><div><strong>{item.studentName}</strong><small>{assignments.find(a => a.id === item.assignmentId)?.title} · {date(item.date)}</small></div><button className="button subtle" onClick={() => select(key)}>{item.grade === undefined ? 'Grade submission' : 'View grade · ' + item.grade + '%'}</button></div>) : <p>Submitted projects will appear here.</p>}</section></div>
    {editor && <Dialog title={editor.id ? 'Edit assignment' : 'Create assignment'} onClose={() => edit(null)}><form className="stack" onSubmit={e => {
      e.preventDefault();
      const values = Object.fromEntries(new FormData(e.currentTarget));
      action.run(() => {
        const updated = { ...values, id: editor.id || newKey(), courseId: editor.courseId || values.courseId };
        updateWorkspace(old => ({ ...old, assignments: editor.id ? old.assignments.map(a => a.id === editor.id ? updated : a) : [...old.assignments, updated] }));
        edit(null);
      });
    }}>
      <label>Course<select name="courseId" required disabled={!!editor.id} defaultValue={editor.courseId || ''}><option value="">Select a course</option>{[...map.values()].map(course => <option key={course._id} value={course._id}>{course.title}</option>)}</select></label>
      <label>Title<input name="title" required maxLength={120} defaultValue={editor.title}/></label><label>Due date<input required type="date" name="date" defaultValue={editor.date || localDate(offsetDate(new Date(), 7))}/></label><label>Assignment instructions<textarea required name="details" maxLength={3000} defaultValue={editor.details}/></label>
      <button className="button primary fit" disabled={action.pending}>Save assignment</button><ErrorLine>{action.error}</ErrorLine>
    </form></Dialog>}
    {record && <Dialog title={'Review ' + record.studentName + '’s submission'} onClose={() => select(null)}>
      <p className="preserve">{record.note}</p><button className="button subtle fit" onClick={() => action.run(() => downloadFile(record.file))}>Download {record.file.name}</button>
      <form className="stack" onSubmit={e => {
        e.preventDefault();
        const values = new FormData(e.currentTarget);
        action.run(() => { updateWorkspace(old => ({ ...old, submissions: { ...old.submissions, [selected]: { ...old.submissions[selected], grade: Number(values.get('grade')), feedback: values.get('feedback') } } })); select(null); });
      }}><label>Grade (%)<input name="grade" type="number" min="0" max="100" defaultValue={record.grade} required/></label><label>Feedback<textarea name="feedback" maxLength={2000} defaultValue={record.feedback} required/></label><button className="button primary fit" disabled={action.pending}>Save grade</button></form><ErrorLine>{action.error}</ErrorLine>
    </Dialog>}
  </>;
}
