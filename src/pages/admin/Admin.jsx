import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api, date, Empty, ErrorLine, Loading, money, PageTitle, useAction, useLoad } from '../../common';
import { Dialog } from '../../components/common/Dialog';

const statusActions = {
  review: ['published', 'rejected'], published: ['unpublished'], unpublished: ['published', 'archived'],
  draft: ['published', 'archived'], rejected: ['archived'], archived: ['unpublished'],
};
const labels = { published: 'Publish', rejected: 'Reject', unpublished: 'Unpublish', archived: 'Archive' };

export function CurriculumDirectory() {
  const [page, setPage] = useState(1);
  const list = useLoad('/studio?page=' + page);
  return <>
    <PageTitle title="Course Curriculum" text="Edit draft curriculum and review the structure of existing courses.">
      <Link className="button primary" to="/studio/new"><Plus size={17}/> New course</Link>
    </PageTitle>
    {!list.data ? <Loading error={list.error}/> : list.data.items.length ? <section className="surface panel">
      {list.data.items.map(course => <div className="data-row" key={course._id}>
        <div><strong>{course.title}</strong><small className="capitalize">{course.status} · {course.lessons} lessons</small></div>
        <Link className="button subtle" to={'/studio/' + course._id}>{['draft', 'rejected'].includes(course.status) ? 'Edit curriculum' : 'View curriculum'}</Link>
      </div>)}
      {list.data.pages > 1 && <div className="pager">
        <button className="button subtle" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {list.data.pages}</span>
        <button className="button subtle" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </section> : <Empty>Create a course to start building curriculum.</Empty>}
  </>;
}

export function Moderation() {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad('/studio?' + new URLSearchParams({ page, status: filter }));
  const [notes, setNotes] = useState({});
  const [message, setMessage] = useState('');
  const [deleting, setDeleting] = useState(null);
  const action = useAction();
  const deletion = useAction();

  const changeStatus = (course, status) => action.run(async () => {
    setMessage('');
    await api('/studio/' + course._id + '/status', 'POST', { status, note: notes[course._id] });
    setMessage(course.title + ' is now ' + status + '.');
    reload();
  });
  const deleteDraft = () => deletion.run(async () => {
    await api('/studio/' + deleting._id, 'DELETE');
    setMessage(deleting.title + ' was deleted.');
    setDeleting(null);
    if (data.items.length === 1 && page > 1) setPage(page - 1);
    else reload();
  });

  return <section className="surface panel">
    <div className="section-heading">
      <h2>My courses</h2>
      <div className="row-actions">
        <Link className="button primary" to="/studio/new"><Plus size={17}/> Add New Course</Link>
        <label className="sort-label">Status<select value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}>
          {['all', 'review', 'published', 'draft', 'rejected', 'unpublished', 'archived'].map(value =>
            <option key={value} value={value}>{value === 'all' ? 'All courses' : value[0].toUpperCase() + value.slice(1)}</option>)}
        </select></label>
      </div>
    </div>
    <ErrorLine>{action.error}</ErrorLine>
    {message && <p className="notice" role="status">{message}</p>}
    {!data ? <Loading error={error}/> : data.items.length ? data.items.map(course => <div className="moderation-row" key={course._id}>
      <div className="data-row">
        <div><strong>{course.title}</strong><small className="capitalize">{course.status} · {course.metrics.enrolled} enrolled</small><small>{course.instructor}</small><small>Price: {money(course.price, course.currency)}</small></div>
        <div className="row-actions">
          <Link className="button subtle" to={'/studio/' + course._id}>{course.status === 'archived' ? 'View course' : 'Edit course'}</Link>
          {['draft', 'rejected'].includes(course.status) && <button className="button danger" onClick={() => setDeleting(course)}>Delete draft</button>}
        </div>
      </div>
      {statusActions[course.status] && <div className="row-actions">
        {course.status === 'review' && <input aria-label={'Review note for ' + course.title} placeholder="Review note (optional)"
          value={notes[course._id] || ''} onChange={e => setNotes({ ...notes, [course._id]: e.target.value })} maxLength={1000}/>}
        {statusActions[course.status].map(status => <button key={status} className="button subtle" disabled={action.pending}
          onClick={() => changeStatus(course, status)}>{course.status === 'archived' ? 'Restore course' : status==='published' && course.demoOnly ? 'Publish to demo catalog' : labels[status]}</button>)}
      </div>}
      {course.status === 'published' && <form className="field-grid catalog-editor" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        action.run(async () => {
          setMessage('');
          await api('/studio/' + course._id + '/catalog', 'PATCH', {
            category: form.get('category'), tags: String(form.get('tags')).split(',').map(tag => tag.trim()).filter(Boolean),
          });
          setMessage('Catalog settings saved.');
          reload();
        });
      }}><label>Category<input name="category" defaultValue={course.category} required maxLength={65}/></label>
        <label>Tags<input name="tags" defaultValue={course.tags.join(', ')}/></label>
        <button className="button subtle" disabled={action.pending}>Save catalog settings</button>
      </form>}
    </div>) : <Empty>{filter === 'all' ? 'Create a course to start your catalog.' : 'No courses match this status.'}</Empty>}
    {data && (page > 1 || data.pages > 1) && <div className="pager">
      <button className="button subtle" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {data.pages}</span>
      <button className="button subtle" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
    {deleting && <Dialog title="Delete course draft?" onClose={() => { if (!deletion.pending) setDeleting(null); }}>
      <p>{deleting.title} and its draft curriculum will be removed.</p>
      <div className="row-actions">
        <button className="button subtle" disabled={deletion.pending} onClick={() => setDeleting(null)}>Cancel</button>
        <button className="button danger" disabled={deletion.pending} onClick={deleteDraft}>Delete course</button>
      </div>
      <ErrorLine>{deletion.error}</ErrorLine>
    </Dialog>}
  </section>;
}
export function Audit() {
  const { data, error } = useLoad('/admin/audit');
  if (!data) return <Loading error={error}/>;
  return data.length ? <section className="surface panel"><h2>Recent audit entries</h2>{data.map(a => <div className="data-row" key={a._id}><div><strong>{a.action}</strong><small className="break-word">{a.userId} · {a.target}</small></div><span>{date(a.createdAt)}</span></div>)}</section> : <Empty>No privileged activity has been recorded.</Empty>;
}
