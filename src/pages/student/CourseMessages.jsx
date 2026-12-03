import { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { useApp } from '../../context/AppContext';
import { useAction, useLoad } from '../../hooks/useRequest';
import { api } from '../../services/api';
import { Avatar } from '../../components/common/Avatar';
import { LocalMessages } from './Messages';

export function CourseMessages() {
  const { user } = useApp();
  const [deviceOnly, setDeviceOnly] = useState(false);
  return <>
    <div className="row-actions">
      <button className={'button ' + (!deviceOnly ? 'primary' : 'subtle')} aria-pressed={!deviceOnly} onClick={() => setDeviceOnly(false)}>Course messages</button>
      <button className={'button ' + (deviceOnly ? 'primary' : 'subtle')} aria-pressed={deviceOnly} onClick={() => setDeviceOnly(true)}>On this device</button>
    </div>
    {deviceOnly ? <LocalMessages/> : <SharedMessages user={user}/>}
  </>;
}

function SharedMessages({ user }) {
  const instructor = user.role === 'instructor';
  const courses = useLoad(instructor ? '/studio' : '/me/learning');
  const directory = useLoad(instructor ? '/course-messages' : null);
  const [selection, select] = useState('');
  const [search, setSearch] = useState('');
  const byId = new Map((courses.data?.items || []).map(course => [course._id, course]));
  const contacts = instructor ? (directory.data || []).map(contact => ({
    ...contact, key: contact.courseId + ':' + contact.studentId, name: contact.studentName,
  })).filter(contact => byId.has(contact.courseId)) : [...byId.values()].map(course => ({
    key: course._id, courseId: course._id, name: course.instructor,
  }));

  const reloadDirectory = directory.reload;
  useEffect(() => {
    if (!instructor) return;
    const refresh = () => { if (!document.hidden) reloadDirectory(); };
    const interval = setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); };
  }, [instructor, reloadDirectory]);

  if (!courses.data || (instructor && !directory.data)) return <Loading error={courses.error || directory.error}/>;
  const term = search.trim().toLowerCase();
  const filtered = contacts.filter(contact => [contact.name, byId.get(contact.courseId)?.title]
    .some(value => value?.toLowerCase().includes(term)));
  const selected = contacts.find(contact => contact.key === selection);
  return <>
    <PageTitle title="Messages" text="Send a message to the instructor or enrolled student for a course."/>
    <section className="surface message-layout">
      <aside className="message-contacts">
        <h2>Conversations</h2>
        <label className="contact-search"><span className="sr-only">Search conversations</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name or course"/></label>
        {filtered.map(contact => <button key={contact.key} className={'contact' + (contact.key === selection ? ' active' : '')} aria-pressed={contact.key === selection} onClick={() => select(contact.key)}>
          <Avatar name={contact.name}/><span><strong>{contact.name}</strong><small>{byId.get(contact.courseId)?.title}</small></span>
        </button>)}
        {!filtered.length && <p>{term ? 'No matching conversations.' : instructor ? 'Messages from enrolled students will appear here.' : 'Enroll in a course to contact its instructor.'}</p>}
      </aside>
      {selected ? <Thread key={selected.key} contact={selected} course={byId.get(selected.courseId)} user={user}/> :
        <div className="message-placeholder"><Empty icon={MessageSquare}>Select a conversation.</Empty></div>}
    </section>
  </>;
}

function Thread({ contact, course, user }) {
  const path = '/course-messages/' + encodeURIComponent(contact.courseId) + (contact.studentId ? '?studentId=' + encodeURIComponent(contact.studentId) : '');
  const { data, error, reload } = useLoad(path);
  const action = useAction();
  const [text, setText] = useState('');
  useEffect(() => {
    const refresh = () => { if (!document.hidden) reload(); };
    const interval = setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); };
  }, [reload]);
  return <div className="message-chat">
    <header><Avatar name={contact.name}/><div><h2>{contact.name}</h2><p>{course.title}</p></div></header>
    <div className="message-stream" aria-live="polite">
      {!data ? <Loading error={error}/> : data.length ? data.map(message =>
        <article className={'message-item' + (message.sender === user._id ? ' own' : '')} key={message.id}><small>{message.name} · {new Date(message.at).toLocaleString()}</small><p className="preserve">{message.text}</p></article>
      ) : <p>Write a message to start the conversation.</p>}
    </div>
    <form className="message-compose" onSubmit={event => {
      event.preventDefault();
      action.run(async () => { await api(path, 'POST', { text }); setText(''); reload(); });
    }}>
      <label className="sr-only" htmlFor="shared-message">Message</label>
      <textarea id="shared-message" value={text} onChange={event => setText(event.target.value)} maxLength={2500} placeholder="Write a message…"/>
      <button className="button primary fit" disabled={!data || !text.trim() || action.pending}><Send size={16}/> Send</button>
    </form>
    <ErrorLine>{action.error}</ErrorLine>
  </div>;
}
