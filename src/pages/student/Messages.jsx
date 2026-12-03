import { useEffect, useState } from 'react';
import { MessageSquare, Paperclip, Search, Send } from 'lucide-react';
import { Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { useApp } from '../../context/AppContext';
import { useLoad, useAction } from '../../hooks/useRequest';
import { newKey } from '../../data/workspace';
import { Avatar } from '../../components/common/Avatar';
import { downloadFile, storeFile } from '../../services/demoFiles';

export function LocalMessages() {
  const { user, workspace, updateWorkspace } = useApp();
  const instructor = user.role === 'instructor';
  const courses = useLoad(instructor ? '/studio' : '/me/learning');
  const [target, setTarget] = useState('');
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const action = useAction();
  const all = courses.data?.items || [];
  const mine = new Map(all.map(course => [course._id, course]));
  const contacts = instructor
    ? Object.values(workspace.chats).filter(thread => mine.has(thread.courseId))
    : all.map(course => workspace.chats[course._id + ':' + user._id] || { id: course._id + ':' + user._id, courseId: course._id, studentId: user._id, studentName: user.name, instructor: course.instructor, messages: [] });
  const selected = contacts.find(c => c.id === target);
  const display = thread => instructor ? thread.studentName : thread.instructor;
  const unread = thread => thread.messages.filter(message => message.sender !== user._id && message.at > (thread.read?.[user._id] || '')).length;
  const unreadCount = selected ? unread(selected) : 0;
  useEffect(() => {
    if (!selected || !unreadCount) return;
    try {
      updateWorkspace(old => {
        const current = old.chats[target];
        if (!current) return old;
        return { ...old, chats: { ...old.chats, [target]: { ...current, read: { ...current.read, [user._id]: new Date().toISOString() } } } };
      });
    } catch { /* storage error is shown by the application */ }
  }, [target, unreadCount, user._id]);
  if (!courses.data) return <Loading error={courses.error}/>;
  const term = query.trim().toLowerCase();
  const filtered = contacts.filter(thread => [display(thread), mine.get(thread.courseId)?.title, ...thread.messages.map(message => message.text)].some(value => value?.toLowerCase().includes(term)));
  const send = e => {
    e.preventDefault();
    if (!selected || (!text.trim() && !file)) return;
    const form = e.currentTarget;
    action.run(async () => {
      const attachment = file ? await storeFile(file, selected.id) : null;
      const message = { id: newKey(), name: user.name, sender: user._id, text: text.trim(), attachment, at: new Date().toISOString() };
      updateWorkspace(old => {
        const thread = old.chats[selected.id] || selected;
        return { ...old, chats: { ...old.chats, [selected.id]: { ...thread, messages: [...thread.messages, message], read: { ...thread.read, [user._id]: message.at } } } };
      });
      setText('');
      setFile(null);
      form.reset();
    });
  };
  return <><PageTitle title="Messages" text="Keep course questions and instructor replies in one place."/><p className="preview-note">Browser preview · Threads sync between tabs on this device. Messages aren’t sent to external recipients.</p>
    <section className="surface message-layout"><aside className="message-contacts"><h2>Conversations</h2><label className="contact-search"><Search size={17}/><span className="sr-only">Search contacts or messages</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search messages"/></label>
      {filtered.length ? filtered.map(thread => <button key={thread.id} className={'contact' + (target === thread.id ? ' active' : '')} aria-pressed={target === thread.id} onClick={() => { setTarget(thread.id); setText(''); setFile(null); }}><Avatar name={display(thread)}/><span><strong>{display(thread)}</strong><small>{mine.get(thread.courseId)?.title}</small></span>{unread(thread) > 0 && <span className="tag">{unread(thread)}</span>}</button>) : <p>{term ? 'No matching conversations.' : instructor ? 'Student messages from your courses will appear here.' : 'Enroll in a course to message its instructor.'}</p>}
    </aside>{selected ? <div className="message-chat">
      <header><Avatar name={display(selected)}/><div><h2>{display(selected)}</h2><p>{mine.get(selected.courseId)?.title}</p></div></header>
      <div className="message-stream" aria-live="polite">{selected.messages.length ? selected.messages.map(message => <article className={'message-item' + (message.sender === user._id ? ' own' : '')} key={message.id}><small>{message.name} · {new Date(message.at).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}</small>{message.text && <p className="preserve">{message.text}</p>}{message.attachment && <button className="text-button" onClick={() => action.run(() => downloadFile(message.attachment))}><Paperclip size={16}/> {message.attachment.name}</button>}</article>) : <p>Write a message to start the conversation.</p>}</div>
      <form key={selected.id} className="message-compose" onSubmit={send}><label className="sr-only" htmlFor="message-composer">Message</label><textarea id="message-composer" placeholder="Write a message…" maxLength={2500} value={text} onChange={e => setText(e.target.value)}/><div className="row-actions"><label className="button subtle message-file"><Paperclip size={17}/> {file ? file.name : 'Add attachment'}<input type="file" onChange={e => setFile(e.target.files[0])}/></label><button className="button primary" disabled={action.pending || (!text.trim() && !file)}><Send size={16}/> Send</button></div></form><ErrorLine>{action.error}</ErrorLine>
    </div> : <div className="message-placeholder"><Empty icon={MessageSquare}>Select a conversation to read or send a message.</Empty></div>}</section>
  </>;
}
