import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { api, ErrorLine, useAction } from '../../common';

const workspaces = [
  ['student', 'Student', 'Student workspace'],
  ['instructor', 'Instructor', 'Instructor Studio'],
  ['admin', 'Administration', 'Administration'],
];

export function Account({ mode, onUser, demo }) {
  const [info, setInfo] = useState(null);
  const { state } = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => typeof state?.email === 'string' ? state.email : '');
  const [password, setPassword] = useState('');
  const [params] = useSearchParams();
  const action = useAction();
  const token = params.get('token');
  const instructor = params.get('intent') === 'instructor';
  const [workspace, setWorkspace] = useState(() => instructor ? 'student' : '');
  const requestedPlan = params.get('next');
  const destination = /^\/pricing(?:\?plan=(?:1|3|6|12))?$/.test(requestedPlan || '') ? requestedPlan : '/pricing';
  const intentQuery = instructor ? '?' + new URLSearchParams({ intent: 'instructor', next: destination }) : '';
  const accountState = { email: email.trim() };
  const localLink = info?.link && new URL(info.link);
  if (localLink && instructor) {
    localLink.searchParams.set('intent', 'instructor');
    localLink.searchParams.set('next', destination);
  }
  const notice = localLink
    ? mode === 'reset' ? 'Your local password reset link is ready.' : 'Your local verification link is ready.'
    : info?.message;
  const labels = { login: 'Welcome back', register: instructor ? 'Create your instructor sign-in' : 'Create your account', verify: token ? 'Verify your email' : 'Resend verification', reset: token ? 'Choose a new password' : 'Reset your password' };
  const submit = e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const path = ['verify', 'reset'].includes(mode) && !token ? 'request-' + mode : mode;
    action.run(async () => {
      const response = await api('/auth/' + path, 'POST', { ...Object.fromEntries(form), token, ...(instructor && { intent: 'instructor', next: destination }) });
      setInfo(response);
      if (response.user) {
        onUser(response.user);
        if (mode === 'verify' && instructor) navigate(destination, { replace: true });
      }
    });
  };
  return <div className="auth-layout"><aside className="auth-art"><div className="auth-art-inner"><div className="auth-study-mark"><GraduationCap size={54} strokeWidth={1.4}/></div><h2>Make time for what you want to learn.</h2><p>Practical courses, clear milestones, and help when you need it.</p></div></aside><div className="auth-wrap"><section className="surface auth-card"><div className="mini-icon"><GraduationCap size={24}/></div><h1>{labels[mode]}</h1><p className="auth-lead">{mode === 'login' ? (instructor ? 'Use the email and password you registered with to continue instructor setup.' : 'Sign in to continue to your workspace.') : mode === 'register' ? instructor ? 'Verify your email, then confirm your demo plan to activate Instructor Studio.' : 'Start with a student account and explore the catalog.' : 'Manage access to your EduNex account.'}</p>
    <form className="stack" onSubmit={submit}>
      {mode === 'login' && <label>Workspace<select name="workspace" value={workspace} onChange={event => setWorkspace(event.target.value)} required>
        <option value="" disabled>Select your workspace</option>
        {workspaces.map(([role, , label]) => <option key={role} value={role}>{label}</option>)}
      </select></label>}
      {mode === 'register' && <label>Full name<input name="name" autoComplete="name" required maxLength={80}/></label>}
      {!token && <label>Email address<input name="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}/></label>}
      {(mode === 'login' || mode === 'register' || (mode === 'reset' && token)) && <label>Password<input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? undefined : 12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)}/></label>}
      {demo && !token && mode !== 'login' && <p className="auth-lead">Use a .test email for a local demo link or your real inbox when SMTP is configured.</p>}
      <button className="button primary full" disabled={action.pending}>{mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : token ? 'Confirm' : 'Send email'}</button>
    </form>
    <ErrorLine>{action.error}</ErrorLine>
    {notice && <p className="notice" role="status">{notice}{localLink && <> <Link className="text-link" to={localLink.pathname + localLink.search}
      state={accountState}>{mode === 'reset' ? 'Open password reset link' : 'Open verification link'}</Link></>}</p>}
    <div className="auth-links">
      {mode === 'login' ? <Link to={"/register" + intentQuery} state={accountState}>{instructor ? "Create instructor sign-in" : "Create an account"}</Link>
        : <Link to={"/login" + intentQuery} state={accountState}>{mode === 'register' ? 'Already have an account? Sign in' : 'Back to sign in'}</Link>}
      {['login', 'register'].includes(mode) && <>
        <Link to={"/account/reset" + intentQuery} state={accountState}>Forgot password?</Link>
        <Link to={"/account/verify" + intentQuery} state={accountState}>Resend verification</Link>
      </>}
    </div>
    {demo && !instructor && mode === 'login' && <div className="demo-options"><strong>Local demo accounts</strong><div>{workspaces.map(([role, label]) => <button key={role} className="button subtle" type="button" onClick={() => { setWorkspace(role); setEmail(role + '@edunex.test'); setPassword('EduNexDemo2026!'); }}>{label}</button>)}</div></div>}
  </section></div></div>;
}
