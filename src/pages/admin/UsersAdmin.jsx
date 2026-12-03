import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { api } from '../../services/api';
import { useLoad, useAction } from '../../hooks/useRequest';
import { Dialog } from '../../components/common/Dialog';
import { Avatar } from '../../components/common/Avatar';

export function UsersAdmin({ initialRole = '' }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState(initialRole);
  const [filters, setFilters] = useSearchParams();
  const status = filters.get('status') || 'all';
  const { data, error, reload } = useLoad('/admin/users?' + new URLSearchParams({ q: query, role }));
  const courses = useLoad('/studio');
  const [editor, edit] = useState(null);
  const [saved, setSaved] = useState(null);
  const [access, setAccess] = useState('');
  const action = useAction();
  const accessAction = useAction();
  const visible = (data || []).filter(user => status === 'all' || (status === 'active' ? user.status === 'active' && user.verified : status === 'pending' ? user.status === 'active' && !user.verified : user.status !== 'active'));
  const clearFilters = () => { setSearch(''); setQuery(''); setRole(initialRole); setFilters({}); };
  return <><PageTitle title={initialRole === 'student' ? 'Students' : initialRole === 'instructor' ? 'Instructors' : 'Users'} text="Manage accounts and course access by role."><button className="button primary" onClick={() => { edit({}); setSaved(null); }}><Plus size={17}/> {initialRole === "instructor" ? "Add instructor" : "Add user"}</button></PageTitle>
    <section className="surface panel"><div className="section-heading"><h2>Account directory</h2><form className="row-actions" onSubmit={e => { e.preventDefault(); setQuery(search); }}><input aria-label="Find users" placeholder="Name or email" value={search} onChange={e => { setSearch(e.target.value); if (!e.target.value) setQuery(''); }}/><button className="button subtle">Search</button><select aria-label="Filter users by role" value={role} onChange={e => setRole(e.target.value)}><option value="">All roles</option><option value="student">Student</option><option value="instructor">Instructor</option><option value="admin">Administrator</option></select>
      <select aria-label="Filter returned users by status" value={status} onChange={event => { const next = new URLSearchParams(filters); if (event.target.value === 'all') next.delete('status'); else next.set('status',event.target.value); setFilters(next); }}><option value="all">All statuses</option><option value="active">Active and verified</option><option value="pending">Awaiting verification</option><option value="suspended">Suspended</option></select>
      <button className="button subtle" type="button" onClick={clearFilters}>Clear filters</button></form></div>
      {data && <p className="list-result-count" role="status">{visible.length} of {data.length} returned accounts shown. Status filtering applies to this returned list.</p>}
      {!data ? <Loading error={error}/> : visible.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>{visible.map(user => <tr key={user._id}><th scope="row"><span className="inline-icon"><Avatar name={user.name}/><span>{user.name}<small>{user.email}</small></span></span></th><td className="capitalize">{user.role}</td><td><span className={'tag ' + (user.status !== 'active' ? 'status-danger' : user.verified ? 'status-ok' : 'status-warning')}>{user.status !== 'active' ? 'Suspended' : user.verified ? 'Active' : 'Awaiting verification'}</span></td><td>{user.role !== 'admin' && <button className="button subtle" onClick={() => { edit(user); setSaved(null); }}>Edit user</button>}</td></tr>)}</tbody></table></div> : <Empty>No matching users.</Empty>}
    </section>
    <section className="surface panel"><h2>Course access</h2><form className="field-grid" onSubmit={e => { e.preventDefault(); const fields = Object.fromEntries(new FormData(e.currentTarget)); setAccess(''); accessAction.run(async () => { await api('/admin/access', 'PATCH', fields); setAccess('Course access updated.'); }); }}>
      <label>Student<select required name="userId" defaultValue=""><option value="">Select a student</option>{data?.filter(u => u.role === 'student').map(u => <option key={u._id} value={u._id}>{u.email}</option>)}</select></label>
      <label>Course<select required name="courseId" defaultValue=""><option value="">Select a course</option>{courses.data?.items.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}</select></label>
      <label>Decision<select name="status"><option value="active">Grant access</option><option value="revoked">Revoke access</option></select></label><button className="button primary" disabled={accessAction.pending}>Update access</button>
    </form><ErrorLine>{accessAction.error}</ErrorLine>{access && <p role="status">{access}</p>}</section>
    {editor && <Dialog title={editor._id ? 'Edit user' : initialRole === 'instructor' ? 'Add instructor' : 'Add user'} onClose={() => edit(null)}>{saved ? <><p>Account saved. The user will need to verify their email before signing in.</p>{saved.link ? <a className="text-link" href={new URL(saved.link).pathname + new URL(saved.link).search}>Open local verification link</a> : !saved.emailSent && <p>The user can request a verification email from the sign-in screen when email is configured.</p>}</> :
      <form className="stack" onSubmit={e => { e.preventDefault(); const fields = Object.fromEntries(new FormData(e.currentTarget)); action.run(async () => {
        const response = await api('/admin/users' + (editor._id ? '/' + editor._id : ''), editor._id ? 'PATCH' : 'POST', fields);
        reload();
        if (editor._id) edit(null); else setSaved(response);
      }); }}><label>Full name<input name="name" required maxLength={80} defaultValue={editor.name}/></label><label>Email<input name="email" type="email" required defaultValue={editor.email} readOnly={Boolean(editor._id)}/></label>
        {!editor._id && <label>Temporary password<input name="password" type="password" minLength={12} maxLength={128} required autoComplete="new-password"/></label>}
        <label>Role<select name="role" defaultValue={editor.role || initialRole || 'student'}><option value="student">Student</option><option value="instructor">Instructor</option></select></label>
        {editor._id && <label>Account status<select name="status" defaultValue={editor.status}><option value="active">Active</option><option value="disabled">Suspended</option></select></label>}
        <button className="button primary fit" disabled={action.pending}>Save user</button><ErrorLine>{action.error}</ErrorLine>
      </form>}
    </Dialog>}
  </>;
}
