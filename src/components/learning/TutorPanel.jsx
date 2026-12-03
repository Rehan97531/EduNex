import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Flag, Plus, RotateCcw, Sparkles, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import { ErrorLine, Loading } from '../../common';
import { api } from '../../services/api';
import { useLoad, useAction } from '../../hooks/useRequest';
import { Dialog } from '../common/Dialog';
import { VideoOptions, VideoWatch } from './LessonVideoSearch';
import { CopyButton, TutorMarkdown } from './TutorMarkdown';
import '../../styles/tutor.css';

const feedbackOptions = [
  ['helpful', 'Helpful', ThumbsUp], ['unhelpful', 'Unhelpful', ThumbsDown], ['reported', 'Report answer', Flag],
];

export function TutorPanel({ courseId, lessonId, topic, title, quiz = false, practiceRequested = false, planRequested = false, initialChat = 'default', initialQuestion = '', compact = false }) {
  const path = '/courses/' + courseId + '/tutor';
  const [selected, setSelected] = useState({ courseId, id: initialChat });
  const [newChat, setNewChat] = useState(null);
  const [working, setWorking] = useState(false);
  const [selectedProvider, setProvider] = useState('');
  const chats = useLoad(path + '/conversations');
  const providers = chats.data?.providers || [];
  const available = providers.filter(item => item.configured);
  const provider = selectedProvider === 'reference' || available.some(item => item.id === selectedProvider)
    ? selectedProvider : chats.data?.defaultProvider || available[0]?.id || 'reference';
  const create = useAction();
  const [allowFallback, setAllowFallback] = useState(false);
  const items = chats.data?.conversations || [];
  const visibleChats = newChat?.courseId === courseId && !items.some(chat => chat._id === newChat._id)
    ? [...items, newChat] : items;
  const conversationId = selected.courseId === courseId && (!chats.data || visibleChats.some(chat => chat._id === selected.id)) ? selected.id : 'default';

  function startChat() {
    return create.run(async () => {
      const chat = await api(path + '/conversations', 'POST', {});
      setNewChat({ ...chat, courseId });
      setSelected({ courseId, id: chat._id });
      chats.reload();
    });
  }

  return <section className={'surface panel tutor-panel' + (compact ? ' tutor-docked' : '')}>
    <div className="section-heading"><div><h2>AI Tutor</h2><p>{topic || title}</p></div><span className="mini-icon"><Sparkles size={20}/></span></div>
    <div className="tutor-grid">
      <aside className="tutor-conversations stack" aria-label="Tutor conversations">
        <button type="button" className="button secondary" onClick={startChat} disabled={!chats.data || working || create.pending}>
          <Plus size={16}/> {create.pending ? 'Creating…' : 'New chat'}
        </button>
        {(visibleChats.length ? visibleChats : [{ _id: 'default', title: 'Main chat' }]).map(chat => <button type="button" className="button subtle" key={chat._id}
          aria-pressed={chat._id === conversationId} disabled={!chats.data || working || create.pending}
          onClick={() => setSelected({ courseId, id: chat._id })}>{chat.title}</button>)}
      </aside>
      <div className="tutor-body"><div className="tutor-toolbar">
      <label>AI provider<select value={provider} disabled={!chats.data || working} onChange={event => setProvider(event.target.value)}>
        {providers.map(item => <option key={item.id} value={item.id} disabled={!item.configured}>{item.label}{item.configured ? '' : ' (unavailable)'}</option>)}
        <option value="reference">Course reference</option>
      </select></label>
      {provider !== 'reference' && <label className="choice"><input type="checkbox" checked={allowFallback} disabled={working}
        onChange={event => setAllowFallback(event.target.checked)}/> Allow Groq or course-reference backup</label>}
    </div>
    {chats.data && !available.length && <p className="tutor-reference">Course reference mode is available. An administrator can enable GPT-OSS, GPT, or Claude using a server-side API key.</p>}
    <ErrorLine>{chats.error || create.error}</ErrorLine>
    <TutorChat key={courseId + ':' + conversationId} {...{ courseId, path, conversationId, lessonId, topic, title, provider, quiz, allowFallback, practiceRequested, planRequested, initialQuestion, compact }}
      onWorking={setWorking} refreshChats={chats.reload}/></div>
    </div>
  </section>;
}

function TutorChat({ courseId, path, conversationId, lessonId, topic, title, provider, quiz, allowFallback, practiceRequested, planRequested, initialQuestion, compact, onWorking, refreshChats }) {
  const [question, setQuestion] = useState(initialQuestion);
  useEffect(() => { if (initialQuestion) setQuestion(initialQuestion); }, [initialQuestion]);
  const [updates, setUpdates] = useState({});
  const [older, setOlder] = useState([]);
  const [more, setMore] = useState(true);
  const [pending, setPending] = useState(null);
  const [watching, setWatching] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [hiddenIds, setHiddenIds] = useState([]);
  const action = useAction();
  const page = useAction();
  const inputId = useId();
  const end = useRef(null);
  const query = '?conversationId=' + encodeURIComponent(conversationId);
  const history = useLoad(path + query);
  const saved = [...older, ...(history.data || []).slice().reverse()].filter(item => !hiddenIds.includes(item._id));
  const messages = [...new Map([...saved, ...Object.values(updates)].map(item => [item._id, item])).values()];
  const last = messages.at(-1);

  useEffect(() => {
    if (pending) end.current?.scrollIntoView({ block: 'nearest' });
  }, [pending]);

  function apply(message) {
    setUpdates(old => ({ ...old, [message._id]: message }));
  }

  function perform(callback) {
    return action.run(async () => {
      onWorking(true);
      try { await callback(); }
      finally {
        onWorking(false);
        setPending(null);
      }
    });
  }

  function ask(value, mode = 'ask') {
    return perform(async () => {
      setPending({ question: value });
      const message = await api(path, 'POST', { conversationId, question: value, lessonId, mode, provider, allowFallback, quickAction: mode !== 'ask' });
      apply(message);
      setQuestion(current => current.trim() === value ? '' : current);
      refreshChats();
    });
  }

  function regenerate(message) {
    return perform(async () => {
      setPending({ id: message._id });
      apply(await api(path + '/' + message._id + '/regenerate', 'POST', { conversationId, provider, allowFallback }));
    });
  }

  function review(message, feedback) {
    return perform(async () => {
      await api(path + '/' + message._id, 'PATCH', { conversationId, feedback });
      apply({ ...message, feedback });
    });
  }

  function clear() {
    return perform(async () => {
      await api(path + '/conversations/' + encodeURIComponent(conversationId) + '/messages', 'DELETE', {});
      setHiddenIds(messages.map(message => message._id));
      setUpdates({});
      setOlder([]);
      setMore(true);
      setConfirmClear(false);
      history.reload();
      refreshChats();
    });
  }

  function loadMore() {
    return page.run(async () => {
      const first = messages[0];
      const entries = await api(path + query + '&before=' + encodeURIComponent(first._id));
      setOlder(current => [...entries.slice().reverse(), ...current]);
      setMore(entries.length === 30);
    });
  }

  const context = topic || title;
  const prompts = [
    ['explain', 'Explain this lesson', 'Explain ' + context + ' in simple words'],
    ['summary', 'Summarize this topic', 'Summarize ' + context],
    ['practice', 'Generate practice questions', 'Generate practice questions about ' + context],
    ['practice', 'Generate quiz', 'Generate a short original multiple-choice practice quiz about ' + context + '. Put explanations after the questions.'],
    ['examples', 'Give a practical example', 'Explain ' + context + ' with a practical code example'],
    ['explain', 'Explain in Urdu', 'Explain ' + context + ' in the Urdu script, with a short example.'],
    ['explain', 'Explain in Roman Urdu', 'Explain ' + context + ' in Roman Urdu with a simple practical example.'],
    ...(lessonId && !quiz ? [['videos', 'Recommend videos', 'Recommend videos about ' + context]] : []),
    ...(quiz ? [['quizReview', 'Explain quiz mistakes', 'Help me understand my mistakes in ' + context]] : []),
  ];

  return <>
    {planRequested && <button className="button primary fit" type="button" disabled={action.pending}
      onClick={() => ask('Suggest a short study plan for ' + context + ' based on my recorded progress.', 'studyPlan')}>Generate a study plan</button>}
    {practiceRequested && topic && <button className="button primary fit" type="button" disabled={action.pending}
      onClick={() => ask('Create three practice questions for ' + topic + ', with hints and explanations.', 'practice')}>Practice {topic}</button>}
    <details className="tutor-quick" open={compact ? undefined : true}><summary>Quick Tutor actions</summary><div className="pills tutor-prompts" aria-label="Quick Tutor actions">
      {prompts.map(([mode, label, prompt]) => <button type="button" key={label} disabled={action.pending}
        onClick={() => ask(prompt, mode)}>{label}</button>)}
    </div>
    </details><ErrorLine>{history.error || page.error}</ErrorLine>
    {history.data === null && !history.error && <Loading/>}
    {more && history.data?.length === 30 && messages.length > 0 && <button type="button" className="button secondary" onClick={loadMore}
      disabled={page.pending || action.pending}>{page.pending ? 'Loading…' : 'Load earlier messages'}</button>}
    {history.data && !messages.length && !pending && <p>Ask about your course, paste a code snippet, or explore another study topic.</p>}
    <div className="conversation tutor-log" aria-label="Tutor messages">
      {messages.map(message => <article key={message._id}>
        <p className="bubble question" dir="auto">{message.question}</p>
        <div className="bubble">
          <small>{message.provider === 'openai' ? 'GPT' : message.provider === 'anthropic' ? 'Claude' : message.provider === 'groq' ? 'GPT-OSS (Groq)' : 'Course reference mode'}</small>
          {message.fallbackFrom && <p className="muted">Backup used because the selected provider was unavailable.</p>}
          {pending?.id === message._id
            ? <Typing/>
            : <>
              <TutorMarkdown key={message.regeneratedAt || message._id} value={message.answer}/>
              {message.citations?.length > 0 && <ul className="tutor-sources" aria-label="Course sources">
                {message.citations.map(source => <li key={source.lessonId}><Link to={'/learn/' + courseId + '/' + source.lessonId}>
                  <BookOpen size={14}/> {source.title}
                </Link></li>)}
              </ul>}
              {message.videos?.length > 0 && <VideoOptions items={message.videos} title="Tutor video recommendations"
                onSelect={video => setWatching({ video, items: message.videos })}/>}
              <div className="feedback tutor-feedback">
                <CopyButton key={message.regeneratedAt || message._id} value={message.answer}/>
                <button type="button" className="icon-button" aria-label="Regenerate answer" title="Regenerate answer"
                  disabled={action.pending} onClick={() => regenerate(message)}><RotateCcw size={16}/></button>
                {feedbackOptions.map(([value, label, Icon]) => <button type="button" key={value} aria-label={label}
                  title={label} aria-pressed={message.feedback === value} className="icon-button" disabled={action.pending}
                  onClick={() => review(message, value)}><Icon size={16}/></button>)}
              </div>
            </>}
        </div>
      </article>)}
      {pending?.question && <article><p className="bubble question" dir="auto">{pending.question}</p><div className="bubble"><Typing/></div></article>}
      <div ref={end}/>
    </div>
    {!pending && last?.suggestions?.length > 0 && <div className="pills tutor-prompts" aria-label="Suggested follow-up questions">
      {last.suggestions.map(suggestion => <button key={suggestion} type="button" dir="auto" disabled={action.pending}
        onClick={() => ask(suggestion)}>{suggestion}</button>)}
    </div>}
    <form className="tutor-form" onSubmit={event => {
      event.preventDefault();
      if (!action.pending && question.trim().length >= 3) ask(question.trim());
    }}>
      <label className="sr-only" htmlFor={inputId}>Ask the Tutor</label>
      <textarea id={inputId} dir="auto" rows={2} placeholder="Ask a question or paste your code…" value={question}
        onChange={event => setQuestion(event.target.value)} required maxLength={5000}/>
      <button className="button primary" disabled={action.pending || question.trim().length < 3}>Send</button>
    </form>
    <ErrorLine>{!confirmClear && action.error}</ErrorLine>
    {watching && <Dialog title="Watch Tutor recommendation" onClose={() => setWatching(null)}>
      <VideoWatch video={watching.video} related={watching.items} onSelect={video => setWatching(old => ({ ...old, video }))}
        onBack={() => setWatching(null)} backLabel="Back to Tutor"/>
    </Dialog>}
    {!!messages.length && <button type="button" className="tutor-copy tutor-clear" disabled={action.pending || page.pending}
      onClick={() => setConfirmClear(true)}><Trash2 size={15}/> Clear chat</button>}
    {confirmClear && <Dialog title="Clear this chat?" onClose={() => { if (!action.pending) setConfirmClear(false); }}>
      <p>This permanently deletes the messages in this conversation.</p>
      <ErrorLine>{action.error}</ErrorLine>
      <div className="tutor-dialog-actions">
        <button type="button" className="button secondary" disabled={action.pending} onClick={() => setConfirmClear(false)}>Cancel</button>
        <button type="button" className="button primary" disabled={action.pending} onClick={clear}>{action.pending ? 'Clearing…' : 'Clear messages'}</button>
      </div>
    </Dialog>}
  </>;
}

function Typing() {
  return <p className="tutor-typing" role="status"><span aria-hidden="true">•••</span> Tutor is preparing an answer</p>;
}
