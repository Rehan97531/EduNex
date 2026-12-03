import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, CircleX, Timer } from 'lucide-react';
import { ErrorLine } from '../../common';
import { api } from '../../services/api';
import { useAction } from '../../hooks/useRequest';

export function Quiz({ base, settings, onResult }) {
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [position, setPosition] = useState(0);
  const [result, setResult] = useState(null);
  const [left, setLeft] = useState(null);
  const action = useAction();
  useEffect(() => {
    if (!attempt?.expiresAt || result) return;
    const update = () => setLeft(Math.max(0, Math.ceil((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [attempt, result]);
  const start = () => action.run(async () => { setAttempt(await api(base + '/attempts', 'POST')); setAnswers({}); setPosition(0); setLeft(null); setResult(null); });
  const submit = () => action.run(async () => {
    const graded = await api(base + '/attempts/' + attempt._id, 'POST', { answers: attempt.questions.map(q => answers[q._id]) });
    setResult(graded);
    if (graded.percent !== null) onResult(graded.percent);
  });
  const current = attempt?.questions[position];
  const answered = Object.keys(answers).length;
  return <section className="quiz">
    <p>{settings.questions} questions · {settings.pass}% to pass · {settings.limit} attempts{settings.time ? ' · ' + settings.time + ' minutes' : ''}</p>
    {result ? <div className="stack"><div className={'notice ' + (result.passed ? 'success' : '')}><strong>{result.passed ? 'Quiz passed' : 'Quiz submitted'} · {result.score}%</strong>{!result.passed && <button className="button subtle" onClick={start} disabled={action.pending}>Try again</button>}</div>
      {result.review?.map((item, i) => <div key={i} className="answer-review"><strong>{item.passed ? <CheckCircle2 size={18}/> : <CircleX size={18}/>} {item.question}</strong><p>Your answer · {item.chosen}</p>{!item.passed && <p>Correct answer · {item.correct}</p>}</div>)}
    </div> : !attempt ? <button className="button primary fit" onClick={start} disabled={action.pending}>Start quiz</button> :
      <div className="stack">
        <div className="section-heading"><strong>Question {position + 1} of {attempt.questions.length}</strong>{left !== null && <span className="inline-icon" role="timer"><Timer size={17}/>{left === 0 ? 'Time expired' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')}</span>}</div>
        <div className="pills question-nav" aria-label="Quiz questions">{attempt.questions.map((q, i) => <button key={q._id} type="button" className={i === position ? 'selected' : ''} aria-label={'Question ' + (i + 1) + (answers[q._id] === undefined ? ', unanswered' : ', answered')} aria-current={i === position ? 'step' : undefined} onClick={() => setPosition(i)}>{answers[q._id] === undefined ? <Circle size={13}/> : <CheckCircle2 size={13}/>} {i + 1}</button>)}</div>
        <fieldset className="quiz-answer"><legend>{current.text}</legend>{current.choices.map((choice, index) => <label className="choice" key={choice}><input type="radio" name={current._id} disabled={left === 0 || action.pending} checked={answers[current._id] === index} onChange={() => setAnswers({ ...answers, [current._id]: index })}/>{choice}</label>)}</fieldset>
        <div className="row-actions"><button className="button subtle" type="button" disabled={position === 0} onClick={() => setPosition(position - 1)}>Previous question</button><button className="button subtle" type="button" disabled={position + 1 === attempt.questions.length} onClick={() => setPosition(position + 1)}>Next question</button>
          {left === 0 ? <button className="button primary" onClick={start} disabled={action.pending}>Start a new attempt</button> : <button className="button primary" onClick={submit} disabled={action.pending || answered !== attempt.questions.length}>Submit quiz ({answered}/{attempt.questions.length})</button>}
        </div>
      </div>}
    <ErrorLine>{action.error}</ErrorLine>
  </section>;
}
