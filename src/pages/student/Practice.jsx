import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { TutorMarkdown } from '../../components/learning/TutorMarkdown';
import { api } from '../../services/api';
import { useAction, useLoad } from '../../hooks/useRequest';
import '../../styles/tutor.css';

const format = { quiz: 'Multiple-choice quiz', challenge: 'Coding challenge', assignment: 'Practical assignment' };

export function PracticeCenter() {
  const [params, setParams] = useSearchParams();
  const enrollments = useLoad('/me/learning');
  const history = useLoad('/me/practice');
  const course = enrollments.data?.items.find(item => item._id === params.get('course')) || enrollments.data?.items[0];
  const curriculum = useLoad(course && '/courses/' + course._id + '/player');
  const topics = curriculum.data?.sections.flatMap(section => section.lessons.filter(item => item.type !== 'quiz')) || [];
  const topic = topics.find(item => item._id === params.get('lesson')) || topics[0];
  const [level, setLevel] = useState('Beginner');
  const [kind, setKind] = useState(() => Object.hasOwn(format, params.get('kind')) ? params.get('kind') : 'quiz');
  const [selected, select] = useState(null);
  const attempt = params.get('attempt');
  const deepLink = useLoad(attempt ? '/me/practice/' + encodeURIComponent(attempt) : null);
  const active = selected || deepLink.data;
  const [provider, setProvider] = useState('');
  const action = useAction();
  const providers = history.data?.providers.filter(item => item.configured) || [];
  const effectiveProvider=provider||history.data?.defaultProvider;
  const providerLabel=history.data?.providers.find(item=>item.id===effectiveProvider)?.label||'Unavailable';
  useEffect(()=>{action.clearError();},[course?._id,topic?._id,level,kind,provider]);
  const choose = path => action.run(async () => {
    const next = await api(path, 'POST', path === '/me/practice' ? { courseId: course._id, lessonId: topic._id, level, kind, provider: effectiveProvider } : {});
    select(next);
    history.reload();
  });
  const disabled = action.pending || !topic || !providers.length || !effectiveProvider || effectiveProvider==='reference';
  return <>
    <PageTitle title="Practice Center" text="Build a quiz, coding challenge or assignment from an enrolled lesson."/>
    {!enrollments.data ? <Loading error={enrollments.error}/> : !course ? <Empty icon={BookOpen}>Enroll in a course to start practicing. <Link to="/explore">Explore courses</Link></Empty> :
      <form className="surface panel stack" onSubmit={event => { event.preventDefault(); if (!disabled) choose('/me/practice'); }}>
        <div className="field-grid">
          <label>Course<select value={course._id} disabled={action.pending} onChange={event => setParams({ course: event.target.value })}>
            {enrollments.data.items.map(item => <option value={item._id} key={item._id}>{item.title}</option>)}
          </select></label>
          <label>Study topic<select value={topic?._id || ''} disabled={action.pending||!topic} onChange={event => setParams({ course: course._id, lesson: event.target.value })}>
            {!topic && <option value="">No study topics</option>}
            {topics.map(item => <option value={item._id} key={item._id}>{item.title}</option>)}
          </select></label>
          <label>Practice format<select value={kind} disabled={action.pending} onChange={event => setKind(event.target.value)}>
            {Object.entries(format).map(([value, title]) => <option value={value} key={value}>{title}</option>)}
          </select></label>
          <label>Difficulty<select value={level} disabled={action.pending} onChange={event => setLevel(event.target.value)}>
            {['Beginner', 'Intermediate', 'Advanced'].map(item => <option key={item}>{item}</option>)}
          </select></label>
          <label>AI provider<select aria-label="AI provider" value={provider} disabled={action.pending} onChange={event => setProvider(event.target.value)}>
            <option value="">Use workspace default ({history.data?.providers.find(item=>item.id===history.data.defaultProvider)?.label||'Unavailable'})</option>{providers.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
          </select></label>
        </div>
        <ErrorLine>{curriculum.error || action.error}</ErrorLine>
        {action.pending&&<p role="status">Generating practice with {providerLabel}…</p>}
        {history.data && !providers.length && <p role="status">An administrator must configure an AI provider to generate practice.</p>}
        <button className="button primary fit" disabled={disabled}><Sparkles size={17}/>{action.pending ? 'Preparing practice…' : 'Generate practice'}</button>
      </form>}
    {attempt && !active && <Loading error={deepLink.error}/>}
    {active && <PracticeAttempt key={active._id} item={active} provider={provider||active.provider||effectiveProvider} onResult={result => { select(result); history.reload(); }}
      retrying={action.pending} onRetry={() => choose('/me/practice/' + active._id + '/retry')}/>}
    <section className="surface panel stack"><h2>Practice history</h2>
      {!history.data ? <Loading error={history.error}/> : history.data.items.length ? history.data.items.map(item => <div className="data-row" key={item._id}>
        <div><strong>{item.title}</strong><small>{item.topic} · {date(item.createdAt)} · {({groq:'GPT-OSS (Groq)',openai:'GPT',anthropic:'Claude'})[item.provider]||item.provider} · {item.result?.type === 'scored' ? item.result.score + '%' : item.result ? 'AI feedback ready' : 'In progress'}</small></div>
        <button type="button" className="button subtle" onClick={() => select(item)}>Open attempt</button>
      </div>) : <p>Your generated exercises and results will appear here.</p>}
    </section>
  </>;
}

function PracticeAttempt({ item, provider, onResult, onRetry, retrying }) {
  const action = useAction();
  const result = item.result;
  useEffect(()=>{action.clearError();},[provider]);
  return <section className="surface panel stack" aria-label="Current practice">
    <div><h2>{item.title}</h2><p className="muted">{item.topic} · {item.level} · {format[item.kind]} · {({groq:'GPT-OSS (Groq)',openai:'GPT',anthropic:'Claude'})[item.provider]||item.provider}</p></div>
    <TutorMarkdown value={item.prompt}/>
    {item.rubric && <ul>{item.rubric.map((criterion,index) => <li key={index}>{criterion}</li>)}</ul>}
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      action.run(async () => {
        const body = item.questions ? { answers: item.questions.map((_, index) => Number(form.get('q' + index))) } : { submission: form.get('submission'), provider: provider || undefined };
        onResult(await api('/me/practice/' + item._id + '/submit', 'POST', body));
      });
    }}>
      {item.questions?.map(({ question, choices }, index) => <fieldset className="stack" key={index} disabled={Boolean(result) || action.pending}>
        <legend>{index + 1}. {question}</legend>{choices.map((choice, position) => <label className="choice" key={position}>
          <input name={'q' + index} type="radio" value={position} required defaultChecked={result?.review?.[index]?.selectedChoice === position}/>{choice}
        </label>)}
        {result?.review?.[index] && <p>{result.review[index].correct ? 'Correct' : 'Correct answer: ' + choices[result.review[index].correctChoice]} · {result.review[index].explanation}</p>}
      </fieldset>)}
      {!item.questions && !result && <label>Your submission<textarea name="submission" required minLength={10} maxLength={6500} rows={10} placeholder="Paste your answer or code for written feedback"/></label>}
      {!result && <button className="button primary fit" disabled={action.pending}>{action.pending ? 'Submitting…' : 'Submit practice'}</button>}
      <ErrorLine>{action.error}</ErrorLine>
    </form>
    {result && <div className={'notice stack'+(result.type==='scored' && result.score===100?' practice-achievement':'')} role="status">
      {result.type === 'scored' ? <strong>Score {result.score}% · {result.correct}/{result.total} correct</strong> :
        <><strong>Advisory AI feedback · Your code was reviewed as text</strong><TutorMarkdown value={result.feedback}/></>}
      <button type="button" className="button subtle fit" onClick={onRetry} disabled={retrying}><RotateCcw size={16}/> Retry exercise</button>
    </div>}
  </section>;
}
