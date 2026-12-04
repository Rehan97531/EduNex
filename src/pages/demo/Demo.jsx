import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { ErrorLine, Loading } from '../../common';
import { useAction, useLoad } from '../../hooks/useRequest';
import { dashboardFor, demoCheckoutPath, demoWorkspaceBase } from '../../utils/routes';
import { api } from '../../services/api';

function OpenDemoWorkspace({ courseId, payments = false, role }) {
  const path = role === 'instructor' ? dashboardFor(role) : courseId ? '/checkout/' + encodeURIComponent(courseId)
    : payments ? '/demo-payments' : dashboardFor(role);
  const destination = demoWorkspaceBase + path;
  useEffect(() => { window.location.replace(destination); }, [destination]);
  return <Loading/>;
}

export function DemoAccount({ login = false }) {
  const { courseId } = useParams();
  const [params] = useSearchParams();
  const payments = params.get('next') === 'payments';
  const studentOnly = Boolean(courseId || payments);
  const requestedWorkspace = params.get('workspace');
  const [workspace, setWorkspace] = useState(() => {
    if (studentOnly) return 'student';
    if (requestedWorkspace === 'student' || requestedWorkspace === 'instructor') return requestedWorkspace;
    return login ? 'auto' : 'student';
  });
  const action = useAction();
  const session = useLoad('/demo-student/me');
  const demoQuery = new URLSearchParams();
  if (payments && !courseId) demoQuery.set('next', 'payments');
  if (!studentOnly && workspace !== 'auto') demoQuery.set('workspace', workspace);
  const suffix = (courseId ? '/' + encodeURIComponent(courseId) : '') + (demoQuery.size ? '?' + demoQuery : '');
  const liveQuery = new URLSearchParams();
  if (courseId) liveQuery.set('next', '/checkout/' + encodeURIComponent(courseId));
  if (!login && workspace === 'instructor') liveQuery.set('intent', 'instructor');
  const livePath = (login ? '/login' : '/register') + (liveQuery.size ? '?' + liveQuery : '');
  if (session.data?.account) return <OpenDemoWorkspace courseId={courseId} payments={payments} role={session.data.account.role}/>;
  return <div className="auth-layout"><aside className="auth-art"><div className="auth-art-inner">
    <div className="auth-study-mark"><GraduationCap size={54} strokeWidth={1.4}/></div>
    <h2>Your practice workspace</h2><p>Explore courses and try a simulated checkout.</p>
  </div></aside><div className="auth-wrap"><section className="surface auth-card">
    <div className="mini-icon"><GraduationCap size={24} aria-hidden="true"/></div>
    <h1>{login ? 'Sign in to your demo account' : 'Create a demo account'}</h1>
    <p className="auth-lead">{login ? (payments ? 'Sign in to view your demo payment history.' : 'Continue to your demo workspace.') : 'Use a demo email and a password you only use for this demo. Email verification is skipped.'}</p>
    <nav className="auth-links" aria-label="Account type">
      <strong>Demo account</strong>
      <Link to={livePath}>Live account</Link>
    </nav>
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      action.run(async () => {
        await api('/demo-student/' + (login ? 'login' : 'register'), 'POST', { ...fields, workspace: studentOnly ? 'student' : workspace });
        session.reload();
      });
    }}>
      {!studentOnly && <label>Workspace<select name="workspace" value={workspace} onChange={event => setWorkspace(event.target.value)}>
        {login && <option value="auto">Use my assigned workspace</option>}
        <option value="student">Student workspace</option>
        <option value="instructor">Instructor Studio</option>
      </select></label>}
      {!login && <label>Full name<input name="name" autoComplete="name" required maxLength={80}/></label>}
      <label>Demo email address<input name="email" type="email" autoComplete="username" required maxLength={254}/></label>
      <label>Password<input name="password" type="password" autoComplete={login ? 'current-password' : 'new-password'}
        minLength={login ? undefined : 12} maxLength={128} required/></label>
      <button className="button primary full" disabled={action.pending || session.pending}>
        {action.pending ? 'Please wait…' : login ? 'Sign in to demo' : workspace === 'instructor' ? 'Create demo instructor account' : 'Create demo student account'}
      </button>
    </form>
    <ErrorLine>{action.error || session.error}</ErrorLine>
    <div className="auth-links">
      {login && <Link to={'/demo/reset' + suffix}>Forgot Demo password?</Link>}
      <Link to={'/demo/' + (login ? 'register' : 'login') + suffix}>{login ? 'Create a demo account' : 'Already have a demo account? Sign in'}</Link>
    </div>
  </section></div></div>;
}

export function DemoPasswordReset() {
  const { courseId } = useParams();
  const [params] = useSearchParams();
  const action = useAction();
  const [email, setEmail] = useState('');
  const [codeRequested, setCodeRequested] = useState(false);
  const [complete, setComplete] = useState(false);
  const [notice, setNotice] = useState('');
  const signIn = '/demo/login' + (courseId ? '/' + encodeURIComponent(courseId) : '') + (params.size ? '?' + params : '');
  const requestCode = () => action.run(async () => {
    const response = await api('/demo-student/request-reset', 'POST', { email });
    setNotice(response.message);
    setCodeRequested(true);
  });
  const submit = event => {
    event.preventDefault();
    if (!codeRequested) { requestCode(); return; }
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    action.run(async () => {
      const response = await api('/demo-student/reset', 'POST', { ...fields, email });
      setNotice(response.message);
      setComplete(true);
    });
  };

  return <div className="auth-layout">
    <aside className="auth-art"><div className="auth-art-inner">
      <div className="auth-study-mark"><GraduationCap size={54} aria-hidden="true"/></div>
      <h2>Your practice workspace</h2>
    </div></aside>
    <div className="auth-wrap"><section className="surface auth-card">
      <h1>Reset your Demo password</h1>
      {!complete && <form className="stack" onSubmit={submit}>
        <label>Demo email address<input name="email" type="email" value={email} onChange={event => setEmail(event.target.value)}
          autoComplete="email" maxLength={254} readOnly={codeRequested} required/></label>
        {codeRequested && <>
          <label>Verification code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label>
          <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
        </>}
        <button className="button primary full" disabled={action.pending}>
          {action.pending ? 'Please wait…' : codeRequested ? 'Update Demo password' : 'Send verification code'}
        </button>
      </form>}
      <ErrorLine>{action.error}</ErrorLine>
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="auth-links">
        {codeRequested && !complete && <button className="text-button" type="button" onClick={requestCode} disabled={action.pending}>Send a new code</button>}
        <Link to={signIn}>Back to Demo sign in</Link>
      </div>
    </section></div>
  </div>;
}

function DemoEntry({ courseId, payments = false }) {
  const session = useLoad('/demo-student/me');
  if (!session.data) return <Loading error={session.error}/>;
  if (session.data.account) return <OpenDemoWorkspace courseId={courseId} payments={payments} role={session.data.account.role}/>;
  const entry = payments ? '/demo/login?next=payments' : '/demo/register' + (courseId ? '/' + encodeURIComponent(courseId) : '');
  return <Navigate to={entry} replace/>;
}

export function DemoWorkspace({ payments = false }) {
  return <DemoEntry payments={payments}/>;
}

export function DemoLearning({ compact = false }) {
  const [page, setPage] = useState(1);
  const history = useLoad('/demo-payments?practice=1&page=' + page);
  const receipts = history.data?.items || [];

  if (compact && !receipts.length) return null;
  return <section className="surface panel stack">
    <h2>Demo courses</h2>
    <p>Practice payments appear here. Use the public lesson preview to explore a demo course.</p>
    {!history.data ? <Loading error={history.error}/> : receipts.length ? <>
      {receipts.map(receipt => <div className="data-row" key={receipt._id}>
        <strong>{receipt.courseTitle}</strong>
        <Link className="button subtle" to={receipt.previewLessonId
          ? '/preview/' + encodeURIComponent(receipt.courseId) + '/' + encodeURIComponent(receipt.previewLessonId)
          : demoCheckoutPath(receipt.courseId)}>Open demo course</Link>
      </div>)}
      {!compact && history.data.pages > 1 && <nav className="pager" aria-label="Demo courses pages">
        <button type="button" className="button subtle" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {history.data.pages}</span>
        <button type="button" className="button subtle" disabled={page >= history.data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </nav>}
    </> : <p>No saved demo courses yet.</p>}
    <div className="row-actions">
      <Link className="button subtle" to="/demo">Open Demo Workspace</Link>
      <Link className="button subtle" to="/demo-payments/history">Previous practice payments</Link>
    </div>
  </section>;
}

export function DemoCheckout() {
  const { courseId } = useParams();
  return <DemoEntry courseId={courseId}/>;
}
