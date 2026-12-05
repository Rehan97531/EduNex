import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { api, ErrorLine, useAction } from '../../common';
import { dashboardFor } from '../../utils/routes';

const workspaces = [
  ['student', 'Student', 'Student workspace'],
  ['instructor', 'Instructor', 'Instructor Studio'],
  ['admin', 'Administration', 'Administration'],
];

export function Account({ mode, onUser, demo }) {
  const [info, setInfo] = useState(null);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const { state } = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => typeof state?.email === 'string' ? state.email : '');
  const [password, setPassword] = useState('');
  const [params, setParams] = useSearchParams();
  const action = useAction();
  const nextPath = params.get('next') || '';
  const demoAccountPath = '/demo/' + (mode === 'login' ? 'login' : 'register');
  const checkoutCourseId = /^\/checkout\/([^/?#]+)$/.exec(nextPath)?.[1];
  const demoPath = demoAccountPath + (checkoutCourseId ? '/' + checkoutCourseId : '');
  const token = params.get('token');
  const activationToken = mode === 'register' && typeof state?.activationToken === 'string' ? state.activationToken : null;
  const activationRole = state?.activationRole === 'instructor' ? 'instructor' : 'student';
  const activationPassword = Boolean(activationToken && state?.passwordRequired);
  const choosePassword = Boolean(activationToken && state?.choosePassword);
  const [enterCode, setEnterCode] = useState(() => state?.enterCode === true);
  const accountRequest = !token && ['verify', 'reset'].includes(mode);
  const signupCode = mode === 'register' && enterCode;
  const verifyingCode = signupCode || (accountRequest && enterCode);
  const codeInput = useRef(null);
  useEffect(() => { if (verifyingCode) codeInput.current?.focus(); }, [verifyingCode]);
  const verification = mode === 'verify' && Boolean(token);
  const [verificationAccount, setVerificationAccount] = useState(verification ? null : {});
  const instructor = params.get('intent') === 'instructor';
  const choosingAccountType = mode === 'register' && !demo && !activationToken && !signupCode;
  const adminSignup = choosingAccountType && params.get('intent') === 'admin';
  const [workspace, setWorkspace] = useState(() => instructor ? 'student' : params.get('workspace') === 'admin' ? 'admin' : 'auto');
  const changeAccountType = event => {
    const intent = event.target.value;
    const next = new URLSearchParams(params);
    if (intent === 'student') next.delete('intent');
    else next.set('intent', intent);
    setInfo(null);
    action.clearError();
    setParams(next, { replace: true, state });
  };
  const requestedPlan = params.get('next');
  const destination = /^\/pricing(?:\?plan=(?:1|3|6|12))?$/.test(requestedPlan || '') ? requestedPlan : '/pricing';
  const intentQuery = instructor ? '?' + new URLSearchParams({ intent: 'instructor', next: destination }) : '';
  const [verificationError, setVerificationError] = useState('');
  useEffect(() => {
    if (!verification) return;
    const controller = new AbortController();
    async function openVerification() {
      try {
        const account = await api('/auth/verification-account', 'POST', { token }, controller.signal);
        if (controller.signal.aborted) return;
        if (account.activateOnOpen) {
          const result = await api('/auth/verify', 'POST', { token }, controller.signal);
          if (controller.signal.aborted) return;
          onUser(result.user);
          navigate(instructor && result.user.role === 'student' ? destination : dashboardFor(result.user.role), { replace: true });
        } else if (account.activationRole) {
          navigate('/register' + intentQuery, { replace: true, state: {
            email: account.email, activationToken: token, activationRole: account.activationRole,
            passwordRequired: account.passwordRequired, choosePassword: account.choosePassword,
          } });
        } else {
          setVerificationAccount(account);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setVerificationError(error.message);
        setVerificationAccount({});
      }
    }
    openVerification();
    return () => controller.abort();
  }, [verification, token, navigate, onUser, instructor, destination, intentQuery]);
  const accountState = { email: email.trim() };
  const localLink = info?.link && new URL(info.link);
  if (localLink && instructor) {
    localLink.searchParams.set('intent', 'instructor');
    localLink.searchParams.set('next', destination);
  }
  const notice = localLink
    ? mode === 'reset' ? 'Your local password reset link is ready.' : 'Your local verification link is ready.'
    : info?.message || state?.notice;
  const labels = { login: 'Welcome back', register: activationToken ? 'Finish creating your account' : signupCode ? 'Verify your email' : instructor ? 'Create your instructor sign-in' : 'Create your account', verify: token || verifyingCode ? 'Verify your email' : 'Resend verification', reset: token || verifyingCode ? 'Choose a new password' : 'Reset your password' };
  const request = (path, payload) => api('/auth/' + path, 'POST', payload).catch(error => {
    const retryAt = Date.parse(error.retryAt);
    if (error.status === 429 && Number.isFinite(retryAt)) {
      const minutes = Math.max(1, Math.ceil((retryAt - Date.now()) / 60000));
      throw new Error(error.message + ' Try again in about ' + minutes + (minutes === 1 ? ' minute.' : ' minutes.'));
    }
    throw error;
  });
  const verificationPassword = mode === 'verify' && (verifyingCode || verificationAccount?.passwordRequired);
  const instructorContext = instructor ? { intent: 'instructor', next: destination } : {};
  const submit = e => {
    e.preventDefault();
    setInfo(null);
    setNeedsEmailVerification(false);
    const form = new FormData(e.currentTarget);
    const path = signupCode || activationToken ? 'verify' : accountRequest && !enterCode ? 'request-' + mode : mode;
    action.run(async () => {
      const response = await request(path, {
        ...Object.fromEntries(form), token: activationToken || token, ...instructorContext,
        ...(verificationAccount?.email && { confirmEmail: verificationAccount.email }),
      }).catch(error => {
        if (path === 'login' && error.code === 'email_verification_required') setNeedsEmailVerification(true);
        throw error;
      });
      setInfo(response);
      if (response.codeAvailable && (accountRequest || mode === 'register')) {
        if (mode !== 'verify') setEnterCode(true);
      }
      if (mode === 'register' && (response.codeAvailable || response.activationEmailSent)) setPassword('');
      if (response.user) {
        onUser(response.user);
        if (path === 'verify') {
          const next = instructor && response.user.role === 'student' ? destination : dashboardFor(response.user.role);
          navigate(next, { replace: true });
        }
      } else if (path === 'verify' || path === 'reset') {
        if (response.signedOut) onUser(null);
        navigate('/login' + intentQuery, { replace: true, state: { email: verificationAccount?.email || accountState.email, notice: response.message } });
      }
    });
  };
  const resendVerification = () => {
    setInfo(null);
    action.run(async () => {
      const response = await request('request-verify', { email: email.trim(), ...instructorContext });
      setInfo(response);
      codeInput.current?.focus();
    });
  };
  return <div className="auth-layout"><aside className="auth-art"><div className="auth-art-inner"><div className="auth-study-mark"><GraduationCap size={54} strokeWidth={1.4}/></div><h2>Make time for what you want to learn.</h2><p>Practical courses, clear milestones, and help when you need it.</p></div></aside><div className="auth-wrap"><section className="surface auth-card"><div className="mini-icon"><GraduationCap size={24}/></div><h1>{labels[mode]}</h1><p className="auth-lead">{activationToken ? (activationPassword ? (choosePassword ? 'Email verified. Choose a password to finish creating your account.' : 'Email verified. Enter your account password to finish.') : 'Email verified. Select Create ' + activationRole + ' account to finish.') : signupCode ? <>Enter the code sent to <strong style={{ overflowWrap: 'anywhere' }}>{email}</strong>.</> : mode === 'login' ? (instructor ? 'Use the email and password you registered with to continue instructor setup.' : 'Sign in to continue to your workspace.') : mode === 'register' ? instructor ? 'Verify your email to continue to instructor setup.' : adminSignup ? 'Contact your EduNex administrator to request access.' : 'Create your student account and activate it from your email.' : mode === 'reset' ? (verifyingCode ? 'Enter the code from your email and choose a new password.' : 'We’ll email you a password reset code.') : 'Manage access to your EduNex account.'}</p>
    {!activationToken && !signupCode && ['register','login'].includes(mode) && <nav className="auth-links" aria-label="Account type">
      <strong>Live account</strong>
      <Link className="text-link" to={demoPath}>Demo account</Link>
    </nav>}
    {choosingAccountType && <div className="stack">
      <label>Account type<select value={adminSignup ? 'admin' : instructor ? 'instructor' : 'student'} onChange={changeAccountType} disabled={action.pending}>
        <option value="student">Student</option>
        <option value="instructor">Instructor</option>
        <option value="admin">Admin</option>
      </select></label>
    </div>}
    {adminSignup ? <div className="auth-links">
      <Link className="button primary full" to="/login?workspace=admin" state={accountState}>Sign in as admin</Link>
    </div> : <>
    <form className="stack" onSubmit={submit} onChange={() => {
      if (info?.alreadyVerified || info?.recoveryAvailable || needsEmailVerification) setInfo(null);
      if (needsEmailVerification) {
        setNeedsEmailVerification(false);
        action.clearError();
      }
    }}>
      {verificationAccount?.email && <p className="auth-lead">Verify and sign in as <strong style={{overflowWrap:'anywhere'}}>{verificationAccount.email}</strong>.</p>}
      {mode === 'login' && <label>Workspace<select name="workspace" value={workspace} onChange={event => setWorkspace(event.target.value)} required>
        <option value="auto">Use my assigned workspace</option>
        {workspaces.map(([role, , label]) => <option key={role} value={role}>{label}</option>)}
      </select></label>}
      {mode === 'register' && !signupCode && !activationToken && <label>Full name<input name="name" autoComplete="name" required maxLength={80}/></label>}
      {signupCode && <input type="hidden" name="email" value={email.trim()}/>}
      {!token && !signupCode && <label>Email address<input name="email" type="email" autoComplete="email" required value={email} readOnly={Boolean(activationToken)} onChange={e => setEmail(e.target.value)}/></label>}
      {verifyingCode && <label>{mode === 'reset' ? 'Password reset code' : 'Verification code'}<input ref={codeInput} name="code" inputMode="numeric" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} required maxLength={80} aria-describedby={mode === 'reset' ? 'reset-code-help' : undefined}/>
        {mode === 'reset' && <small id="reset-code-help">Paste the code from your latest EduNex password reset email.</small>}
      </label>}
      {verificationPassword && <label>{verificationAccount?.passwordRequired ? 'Account password' : 'Account password (optional, to sign in after verifying)'}<input name="password" type="password" autoComplete="current-password" maxLength={128} required={verificationAccount?.passwordRequired === true}/></label>}
      {(mode === 'login' || activationPassword || (mode === 'register' && !signupCode && !activationToken) || (mode === 'reset' && (token || verifyingCode))) && <label>{mode === 'reset' || choosePassword ? 'New password' : 'Password'}<input name="password" type="password" autoComplete={mode === 'login' || (activationPassword && !choosePassword) ? 'current-password' : 'new-password'} minLength={mode === 'login' || (activationPassword && !choosePassword) ? undefined : 12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)}/></label>}
      {demo && !token && !signupCode && mode !== 'login' && <p className="auth-lead">Use a .test email for a local demo link or your real inbox when SMTP is configured.</p>}
        <button className="button primary full" disabled={action.pending || (verification && !verificationAccount)}>{action.pending ? 'Please wait…' : verification && !verificationAccount ? 'Verifying your email…' : verification ? (verificationAccount?.email ? 'Verify email and sign in' : 'Verify email') : signupCode ? (instructor ? 'Verify email' : 'Verify and open dashboard') : mode === 'login' ? 'Sign in' : mode === 'register' ? (activationToken ? 'Create ' + activationRole + ' account' : instructor ? 'Create instructor sign-in' : 'Create account') : verifyingCode && mode === 'verify' ? 'Verify email' : token || verifyingCode ? 'Update password' : mode === 'reset' ? 'Send reset code' : 'Send verification email'}</button>
    </form>
    <ErrorLine>{action.error || verificationError}</ErrorLine>
    {needsEmailVerification && <div className="auth-links">
      <button type="button" className="button subtle" onClick={resendVerification} disabled={action.pending}>Resend verification email</button>
    </div>}
    {notice && <p className="notice" role="status">{notice}{localLink && <> <Link className="text-link" to={localLink.pathname + localLink.search}
      state={accountState}>{mode === 'reset' ? 'Open password reset link' : 'Open verification link'}</Link></>}</p>}
    {info?.reference && <small>Mail request reference: <code>{info.reference}</code></small>}
    <div className="auth-links">
      {signupCode && <>
        <button type="button" className="button subtle" disabled={action.pending} onClick={resendVerification}>Resend code</button>
        <button type="button" className="button subtle" disabled={action.pending} onClick={() => { setEnterCode(false); setInfo(null); action.clearError(); }}>Change email</button>
      </>}
      {mode === 'reset' && <Link to={"/account/verify" + intentQuery} state={accountState}>Still signing up? Resend verification</Link>}
      {accountRequest && <button type="button" className="button subtle" onClick={() => { setEnterCode(!enterCode); setInfo(null); action.clearError(); }}>{enterCode ? 'Request a new code' : 'I have a code'}</button>}
      {mode === 'login' ? <Link to={"/register" + intentQuery} state={accountState}>{instructor ? "Create instructor sign-in" : "Create an account"}</Link>
        : <Link to={"/login" + intentQuery} state={accountState}>{mode === 'register' ? 'Already have an account? Sign in' : 'Back to sign in'}</Link>}
      {!signupCode && ['login', 'register'].includes(mode) && <>
        <Link to={"/account/reset" + intentQuery} state={accountState}>Forgot password?</Link>
        {!needsEmailVerification && <Link to={"/account/verify" + intentQuery} state={accountState}>Resend verification</Link>}
      </>}
    </div>
    </>}
    {demo && !instructor && mode === 'login' && <div className="demo-options"><strong>Local demo accounts</strong><div>{workspaces.map(([role, label]) => <button key={role} className="button subtle" type="button" onClick={() => { setWorkspace(role); setEmail(role + '@edunex.test'); setPassword('EduNexDemo2026!'); }}>{label}</button>)}</div></div>}
    {!demo && !instructor && mode === 'login' && <nav className="demo-options" aria-label="Demo workspaces">
      <strong>Demo workspaces</strong>
      <div>
        <Link className="button subtle" to={demoPath + '?workspace=student'}>Student</Link>
        <Link className="button subtle" to="/demo/login?workspace=instructor">Instructor</Link>
      </div>
    </nav>}
  </section></div></div>;
}
