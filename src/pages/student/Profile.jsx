import { useState } from 'react';
import { matchesText } from '../../utils/listFilters';
import { Link } from 'react-router-dom';
import { BookOpen, Camera, LockKeyhole, LogOut, Moon, Sun } from 'lucide-react';
import { ErrorLine, PageTitle, ListControls } from '../../common';
import { useApp } from '../../context/AppContext';
import { useLoad, useAction } from '../../hooks/useRequest';
import { api } from '../../services/api';
import { Avatar } from '../../components/common/Avatar';
import { TeachingProfileEditor } from '../instructor/TeachingProfileEditor';
import { imageData } from '../../services/demoFiles';
import { inDemoWorkspace } from '../../utils/routes';

export function Profile() {
  const { user, setUser, preferences, updateWorkspace, theme, setTheme, signOut } = useApp();
  const learning = useLoad(user.role === 'student' ? '/me/learning' : null);
  const action = useAction();
  const demoWorkspace = inDemoWorkspace();
  const resetAction = useAction();
  const [resetLink, setResetLink] = useState('');
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(preferences.avatar || '');
  const [saved, setSaved] = useState(false);
  return <><PageTitle title="Profile & settings" text="Manage your account and personalize your workspace."/>
    <div className="profile-layout"><section className="surface panel"><h2>Profile</h2><div className="profile-photo"><Avatar name={name} src={avatar} size="large"/><label className="button subtle message-file"><Camera size={17}/> Change photo<input aria-label="Choose profile photo" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const file = e.target.files[0]; if (file) action.run(async () => { setAvatar(await imageData(file)); setSaved(false); }); }}/></label>{avatar && <button className="text-button" onClick={() => { setAvatar(''); setSaved(false); }}>Remove</button>}</div>
      <form className="stack" onSubmit={e => {
        e.preventDefault();
        const values = new FormData(e.currentTarget);
        action.run(async () => {
          if (name.trim() !== user.name) {
            const result = await api('/auth/profile', 'PATCH', { name });
            setUser(result.user);
          }
          const next = { avatar, bio: values.get('bio'), interests: values.get('interests'), locale: values.get('locale'), reminders: values.has('reminders'), showAvatar: values.has('showAvatar') };
          updateWorkspace(old => ({ ...old, preferences: { ...old.preferences, [user._id]: next } }));
          setSaved(true);
        });
      }}><label>Display name<input required maxLength={80} value={name} onChange={e => { setName(e.target.value); setSaved(false); }}/></label><label>Email address<input type="email" value={user.email} readOnly/></label><label>Bio<textarea aria-label="Bio" name="bio" maxLength={500} defaultValue={preferences.bio}/></label><label>Learning interests<input name="interests" maxLength={300} defaultValue={preferences.interests} placeholder="Frontend, APIs, databases"/></label>
        <label>Preferred language<select name="locale" defaultValue={preferences.locale || 'en'}><option value="en">English</option><option value="ur">Urdu</option><option value="es">Spanish</option><option value="fr">French</option></select></label>
        <label className="choice"><input type="checkbox" name="reminders" defaultChecked={preferences.reminders !== false}/> Show schedule reminders in notifications</label>
        <label className="choice"><input type="checkbox" name="showAvatar" defaultChecked={preferences.showAvatar !== false}/> Show my profile picture in the workspace header</label>
        <p className="muted">Photo, bio, interests, language preference, and display settings are saved in this browser. The interface is available in English.</p>
        <button className="button primary fit" disabled={action.pending}>Save profile</button>{saved && <p role="status">Profile saved.</p>}
      </form><ErrorLine>{action.error}</ErrorLine>
    </section><div className="stack">
      {user.role === 'instructor' && <TeachingProfileEditor key={user._id} user={user}/>}
      <section className="surface panel"><h2>Appearance</h2><p>Choose a theme for this device.</p><div className="pills"><button className={theme === 'light' ? 'selected' : ''} aria-pressed={theme === 'light'} onClick={() => setTheme('light')}><Sun size={17}/> Light</button><button className={theme === 'dark' ? 'selected' : ''} aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}><Moon size={17}/> Dark</button></div></section>
      <section className="surface panel"><h2>Account security</h2><p>{user.role === 'admin' ? 'Administrator' : user.role === 'instructor' ? 'Instructor' : 'Student'} · {demoWorkspace ? 'Demo account' : user.verified ? 'Verified email' : 'Email verification pending'}</p><div className="row-actions">{demoWorkspace
        ? <button className="button subtle" type="button" disabled={resetAction.pending} onClick={() => resetAction.run(async () => {
          const result = await api('/auth/request-reset', 'POST');
          setResetLink(result.link);
        })}><LockKeyhole size={16}/>{resetAction.pending ? 'Creating link…' : 'Create Demo reset link'}</button>
        : <Link className="button subtle" to="/account/reset"><LockKeyhole size={16}/> Change password</Link>}<button className="button subtle" onClick={() => action.run(signOut)}><LogOut size={16}/> Sign out</button></div>
        <ErrorLine>{resetAction.error}</ErrorLine>
        {resetLink && !resetAction.error && <p role="status"><a className="text-link" href={resetLink}>Set a new Demo password</a> · Available for 15 minutes in this browser.</p>}
      </section>
      {user.role === 'student' && <section className="surface panel"><h2>Enrolled courses</h2>{learning.data?.items.length ? learning.data.items.map(course => <Link className="data-row text-link" key={course._id} to={'/learn/' + course._id}><span className="inline-icon"><BookOpen size={17}/> {course.title}</span><strong>{course.percent}%</strong></Link>) : <p>{learning.error || (learning.data ? 'Your learning list is empty.' : 'Loading your courses…')}</p>}</section>}
    </div></div>
  </>;
}

export function Notifications() {
  const { user, workspace, preferences } = useApp();
  const { data, error, reload } = useLoad('/me/notifications');
  const action = useAction();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('');
  const visible = (data || []).filter(item => (filter === 'all' || (filter === 'unread' ? !item.read : item.read)) && matchesText(query,[item.message]));
  const reminders = preferences.reminders === false ? [] : Object.entries(workspace.reminders[user._id] || {}).filter(([, reminder]) => reminder).sort(([, a], [, b]) => a.date.localeCompare(b.date));
  return <><PageTitle title="Notifications" text="Review updates about your account, courses, and reminders.">{data?.some(n => !n.read) && <button className="button subtle" disabled={action.pending} onClick={() => { setMessage(''); action.run(async () => { await api('/me/notifications/read', 'POST'); setMessage('Notifications marked as read.'); reload(); }); }}>{action.pending ? 'Updating…' : 'Mark all as read'}</button>}</PageTitle><ErrorLine>{action.error}</ErrorLine>
    {message && <p className="notice" role="status">{message}</p>}
    <ListControls label="Search notifications" query={query} onQuery={setQuery} placeholder="Search your account and course updates" onReset={() => { setQuery(''); setFilter('all'); }}
      summary={data ? visible.length + ' of ' + data.length + ' loaded updates shown · ' + data.filter(item => !item.read).length + ' unread' : 'Loading updates…'}>
      <label>Read status<select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All updates</option><option value="unread">Unread</option><option value="read">Read</option></select></label>
    </ListControls>
    {!data ? <p role={error ? 'alert' : 'status'}>{error || 'Loading notifications…'}</p> : <section className="surface panel"><h2>Account and course updates</h2>{visible.length ? visible.map(n => <div key={n._id} className="data-row"><div><strong>{n.message}</strong><small>{new Date(n.createdAt).toLocaleString()}</small></div>{!n.read && <span className="tag">New</span>}</div>) : <p>{data.length ? 'No updates match these filters.' : 'You’re all caught up.'}</p>}</section>}
    {user.role !== 'admin' && <section className="surface panel"><div className="section-heading"><h2>Schedule reminders</h2><Link className="text-link" to="/schedule">Open schedule</Link></div>{reminders.length ? reminders.map(([id, item]) => <div className="data-row" key={id}><strong>{item.title}</strong><span>{item.date} {item.time}</span></div>) : <p>No visible reminders.</p>}</section>}
  </>;
}
