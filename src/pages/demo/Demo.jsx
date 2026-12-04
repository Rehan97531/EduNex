import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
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
  const [signup, setSignup] = useState(null);
  const [loginEmail, setLoginEmail] = useState('');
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
    <p className="auth-lead">{login ? (payments ? 'Sign in to view your demo payment history.' : 'Continue to your demo workspace.') : 'Verify your Demo email, then choose a password for your Demo workspace.'}</p>
    <nav className="auth-links" aria-label="Account type">
      <strong>Demo account</strong>
      <Link to={livePath}>Live account</Link>
    </nav>
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      action.run(async () => {
        const result = await api('/demo-student/' + (login ? 'login' : 'register'), 'POST', {
          ...fields, workspace: studentOnly ? 'student' : workspace, ...(!login && { courseId, next: payments ? 'payments' : undefined }),
        });
        if (login) session.reload();
        else setSignup(result);
      });
    }}>
      {!studentOnly && <label>Workspace<select name="workspace" value={workspace} onChange={event => setWorkspace(event.target.value)}>
        {login && <option value="auto">Use my assigned workspace</option>}
        <option value="student">Student workspace</option>
        <option value="instructor">Instructor Studio</option>
      </select></label>}
      {!login && <label>Full name<input name="name" autoComplete="name" required maxLength={80}/></label>}
      <label>Demo email address<input name="email" type="email" autoComplete="username" required maxLength={254}
        onChange={login ? event => setLoginEmail(event.target.value) : undefined}/></label>
      {login && <label>Demo password<input name="password" type="password" autoComplete="current-password" maxLength={128} required/></label>}
      <button className="button primary full" disabled={action.pending || session.pending}>
        {action.pending ? 'Please wait…' : login ? 'Sign in to demo' : signup ? 'Send a new verification link' : 'Send Demo verification link'}
      </button>
    </form>
    <ErrorLine>{action.error || session.error}</ErrorLine>
    {!action.error && signup?.message && <p className="notice" role="status">{signup.message}</p>}
    {!action.error && signup?.previewLink && <a href={signup.previewLink}>Open local Demo verification link</a>}
    <div className="auth-links">
      {login && <Link to={'/demo/reset' + suffix} state={{ email: loginEmail }}>Forgot Demo password?</Link>}
      <Link to={'/demo/' + (login ? 'register' : 'login') + suffix}>{login ? 'Create a demo account' : 'Already have a demo account? Sign in'}</Link>
    </div>
  </section></div></div>;
}

export function DemoPasswordReset({ activate = false }) {
  const { courseId } = useParams();
  const [params] = useSearchParams();
  const { pathname, hash, search, state } = useLocation();
  const action = useAction();
  const [complete, setComplete] = useState(false);
  const [account, setAccount] = useState(null);
  const [notice, setNotice] = useState('');
  const resetLink = new URLSearchParams(hash.slice(1));
  const token = resetLink.get('token');
  const email = resetLink.get('email');
  const openedLink = Boolean(token && email);
  const register = '/demo/register' + (courseId ? '/' + encodeURIComponent(courseId) : '') + search;
  const signIn = '/demo/login' + (courseId ? '/' + encodeURIComponent(courseId) : '') + (params.size ? '?' + params : '');

  const submit = event => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    action.run(async () => {
      if (activate) {
        const response = await api('/demo-student/activate', 'POST', { email, token, password: fields.password });
        setAccount(response.account);
        return;
      }
      const response = openedLink
        ? await api('/demo-student/reset', 'POST', { email, token, password: fields.password })
        : await api('/demo-student/request-reset', 'POST', { email: fields.email, courseId, next: params.get('next') });
      setNotice(response.message);
      if (openedLink) setComplete(true);
    });
  };

  if (account) return <OpenDemoWorkspace courseId={courseId} payments={params.get('next') === 'payments'} role={account.role}/>;
  return <div className="auth-layout">
    <aside className="auth-art"><div className="auth-art-inner">
      <div className="auth-study-mark"><GraduationCap size={54} aria-hidden="true"/></div>
      <h2>Your practice workspace</h2>
    </div></aside>
    <div className="auth-wrap"><section className="surface auth-card">
      <h1>{activate ? 'Set your Demo password' : 'Reset your Demo password'}</h1>
      {activate && !openedLink && <p>Open your Demo verification email or request a new link.</p>}
      {!complete && (!activate || openedLink) && <form className="stack" onSubmit={submit}>
        {openedLink
          ? <label>New Demo password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
          : <label>Demo email address<input name="email" type="email" autoComplete="email" defaultValue={state?.email ?? ''} maxLength={254} required/></label>}
        <button className="button primary full" disabled={action.pending}>
          {action.pending ? 'Please wait…' : activate ? 'Verify and open Demo workspace' : openedLink ? 'Update Demo password' : 'Send reset link'}
        </button>
      </form>}
      <ErrorLine>{action.error}</ErrorLine>
      {notice && !action.error && <p className="notice" role="status">{notice}</p>}
      <div className="auth-links">
        {activate ? <Link to={register}>Request a new Demo verification link</Link>
          : openedLink && !complete && <a href={pathname + search}>Request a new link</a>}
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
