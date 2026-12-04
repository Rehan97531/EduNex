import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { CourseArt } from '../../components/courses/CourseCard';
import { Empty, ErrorLine, Loading, money, PageTitle } from '../../common';
import { useAction, useLoad } from '../../hooks/useRequest';
import { demoCheckoutPath } from '../../utils/routes';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

const storageKey = 'edunex.demo-account.v1';

function readDemoAccount() {
  try {
    const account = JSON.parse(window.sessionStorage.getItem(storageKey));
    return typeof account?.name === 'string' && Array.isArray(account.payments) ? account : null;
  } catch {
    return null;
  }
}

export function DemoAccount({ login = false }) {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const action = useAction();
  const session = useLoad('/demo-student/me');
  const next = courseId ? demoCheckoutPath(courseId) : '/demo';
  const suffix = courseId ? '/' + encodeURIComponent(courseId) : '';
  const livePath = (login ? '/login' : '/register') +
    (courseId ? '?' + new URLSearchParams({ next: '/checkout/' + encodeURIComponent(courseId) }) : '');
  if (session.data?.account) return <Navigate to={next} replace/>;
  return <div className="auth-layout"><aside className="auth-art"><div className="auth-art-inner">
    <div className="auth-study-mark"><GraduationCap size={54} strokeWidth={1.4}/></div>
    <h2>Your practice workspace</h2><p>Explore courses and try a simulated checkout.</p>
  </div></aside><div className="auth-wrap"><section className="surface auth-card">
    <div className="mini-icon"><GraduationCap size={24} aria-hidden="true"/></div>
    <h1>{login ? 'Sign in to your demo account' : 'Create a demo student account'}</h1>
    <p className="auth-lead">{login ? 'Continue in your demo student dashboard.' : 'Use a demo email and a password you only use for this demo. Email verification is skipped.'}</p>
    <nav className="auth-links" aria-label="Account type">
      <strong>Demo account</strong>
      <Link to={livePath}>Live account</Link>
    </nav>
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      action.run(async () => {
        await api('/demo-student/' + (login ? 'login' : 'register'), 'POST', fields);
        navigate(next, { replace: true });
      });
    }}>
      {!login && <label>Full name<input name="name" autoComplete="name" required maxLength={80}/></label>}
      <label>Demo email address<input name="email" type="email" autoComplete="username" required maxLength={254}/></label>
      <label>Password<input name="password" type="password" autoComplete={login ? 'current-password' : 'new-password'}
        minLength={login ? undefined : 12} maxLength={128} required/></label>
      <button className="button primary full" disabled={action.pending || session.pending}>
        {action.pending ? 'Please wait…' : login ? 'Sign in to demo' : 'Create demo student account'}
      </button>
    </form>
    <ErrorLine>{action.error || session.error}</ErrorLine>
    <div className="auth-links">
      <Link to={'/demo/' + (login ? 'register' : 'login') + suffix}>{login ? 'Create a demo account' : 'Already have a demo account? Sign in'}</Link>
    </div>
  </section></div></div>;
}

function DemoRecords({ history }) {
  const [page, setPage] = useState(1);
  const receipts = useLoad('/demo-student/receipts?page=' + page);
  return <section className="surface panel stack">
    <h2>{history ? 'Demo Payments' : 'My Learning'}</h2>
    {!receipts.data ? <Loading error={receipts.error}/> : receipts.data.items.length ? <>
      {receipts.data.items.map(payment => <div className="data-row" key={payment._id}>
        <div><strong>{payment.courseTitle}</strong>{history && <small>{money(payment.amount, payment.currency)} · Simulated</small>}</div>
        {!history && <Link className="button subtle" to={payment.previewLessonId
          ? '/preview/' + encodeURIComponent(payment.courseId) + '/' + encodeURIComponent(payment.previewLessonId)
          : demoCheckoutPath(payment.courseId)}>Open demo course</Link>}
      </div>)}
      {receipts.data.pages > 1 && <nav className="pager" aria-label="Demo records pages">
        <button className="button subtle" onClick={() => setPage(page - 1)} disabled={page === 1}>Previous</button>
        <button className="button subtle" onClick={() => setPage(page + 1)} disabled={page === receipts.data.pages}>Next</button>
      </nav>}
    </> : <p>{history ? 'No demo payments yet.' : 'Complete a demo payment to add a course here.'}</p>}
  </section>;
}

export function DemoWorkspace() {
  const [page, setPage] = useState(1);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const action = useAction();
  const { user, loaded, demo } = useApp();
  const session = useLoad('/demo-student/me');
  const account = session.data?.account;
  const signedInStudent = !account && !demo && user?.role === 'student';
  const requestedView = params.get('view');
  const view = account && ['learning', 'payments'].includes(requestedView) ? requestedView : null;
  const catalog = useLoad(!view ? '/catalog?price=paid&page=' + page : null);
  const hasNextPage = page * 12 < (catalog.data?.total ?? 0);
  if (!loaded || !session.data) return <Loading error={session.error}/>;
  if (!account && !signedInStudent) return <Navigate to="/demo/register" replace/>;
  return <>
    <PageTitle title={account ? 'Demo Student Dashboard' : 'Demo workspace'} text={account
      ? 'Welcome, ' + account.name + '. Explore courses and practice checkout.'
      : 'Practice checkout and save demo payments to your student dashboard.'}>
      {account ? <button type="button" className="button subtle" disabled={action.pending} onClick={() => action.run(async () => {
        await api('/demo-student/logout', 'POST');
        navigate('/demo/login', { replace: true });
      })}>Sign out of demo</button> : <Link className="button subtle" to="/demo/register">Create demo account</Link>}
      <Link className="button subtle" to="/explore">Live course catalog</Link>
    </PageTitle>
    <ErrorLine>{action.error}</ErrorLine>
    <nav className="row-actions" aria-label="Demo dashboard">
      {account && <Link className="button subtle" to="/demo" aria-current={!view ? 'page' : undefined}>Explore courses</Link>}
      <Link className="button subtle" to={account ? '/demo?view=learning' : '/learning?view=demo'}
        aria-current={view === 'learning' ? 'page' : undefined}>My Learning</Link>
      <Link className="button subtle" to={account ? '/demo?view=payments' : '/demo-payments'}
        aria-current={view === 'payments' ? 'page' : undefined}>Demo Payments</Link>
    </nav>
    {view === 'learning' || view === 'payments' ? <DemoRecords key={view} history={view === 'payments'}/> :
    <section className="surface panel stack">
      <h2>Choose a course to try</h2>
      {!catalog.data ? <Loading error={catalog.error}/> : catalog.data.items.length ? <>
        {catalog.data.items.map(course => <div className="data-row" key={course._id}>
          <div><strong>{course.title}</strong><p>{money(course.price, course.currency)}</p></div>
          <Link className="button subtle" to={demoCheckoutPath(course._id)} aria-label={'Try demo payment for ' + course.title}>Try demo payment</Link>
        </div>)}
        {(page > 1 || hasNextPage) && <nav className="pager" aria-label="Demo courses">
          <button className="button subtle" onClick={() => setPage(page - 1)} disabled={page === 1}>Previous</button>
          <button className="button subtle" onClick={() => setPage(page + 1)} disabled={!hasNextPage}>Next</button>
        </nav>}
      </> : <Empty>No paid courses are available for demo checkout.</Empty>}
    </section>}
  </>;
}

export function DemoLearning({ compact = false }) {
  const [page, setPage] = useState(1);
  const history = useLoad('/demo-payments?practice=1&page=' + page);
  const receipts = history.data?.items || [];
  const browserReceipts = page === 1 ? (readDemoAccount()?.payments ?? []).filter(payment =>
    !receipts.some(receipt => receipt.courseId === payment.id)) : [];

  if (compact && !receipts.length && !browserReceipts.length) return null;
  return <section className="surface panel stack">
    <h2>Demo courses</h2>
    <p>Practice payments appear here. Use the public lesson preview to explore a demo course.</p>
    {!history.data ? <Loading error={history.error}/> : receipts.length ? <>
      {receipts.map(receipt => <div className="data-row" key={receipt._id}>
        <strong>{receipt.courseTitle}</strong>
        <Link className="button subtle" to={receipt.previewLessonId
          ? '/preview/' + encodeURIComponent(receipt.courseId) + '/' + encodeURIComponent(receipt.previewLessonId)
          : demoCheckoutPath(receipt.courseId) + '?mode=live'}>Open demo course</Link>
      </div>)}
      {!compact && history.data.pages > 1 && <nav className="pager" aria-label="Demo courses pages">
        <button type="button" className="button subtle" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {history.data.pages}</span>
        <button type="button" className="button subtle" disabled={page >= history.data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </nav>}
    </> : <p>No saved demo courses yet.</p>}
    {history.data && browserReceipts.length > 0 && <div className="stack">
      <h3>Demo payments from this tab</h3>
      {browserReceipts.map(payment => <div className="data-row" key={payment.id}>
        <strong>{payment.title}</strong>
        <Link className="button subtle" to={demoCheckoutPath(payment.id) + '?mode=live'}>Save to demo history</Link>
      </div>)}
    </div>}
    <div className="row-actions">
      <Link className="button subtle" to="/demo">Choose a course to try</Link>
      <Link className="button subtle" to="/demo-payments">Demo Payments</Link>
    </div>
  </section>;
}

export function DemoCheckout() {
  const { courseId } = useParams();
  return <DemoCoursePayment key={courseId} courseId={courseId}/>;
}

function DemoCoursePayment({ courseId }) {
  const [savedReceipt, setSavedReceipt] = useState(null);
  const { user, loaded, demo } = useApp();
  const [params] = useSearchParams();
  const session = useLoad('/demo-student/me');
  const account = params.get('mode') !== 'live' && session.data?.account;
  const saveToStudent = !account && user?.role === 'student' && !demo;
  const encodedId = encodeURIComponent(courseId);
  const course = useLoad(loaded && session.data && (account || saveToStudent) ? '/catalog/' + encodedId : null);
  const receiptsPath = account ? '/demo-student/receipts' : '/demo-payments';
  const history = useLoad(account || saveToStudent ? receiptsPath + (account ? '/' : '/course/') + encodedId : null);
  const action = useAction();
  if (!loaded || !session.data) return <Loading error={session.error}/>;
  if (!account && !saveToStudent) return <Navigate to={'/demo/register/' + encodedId} replace/>;
  const data = course.data;
  if (!data || !history.data) return <Loading error={course.error || history.error}/>;
  if (!(data.price > 0)) return <Empty>This is a free course. <Link className="text-link" to="/demo">Choose a paid course to try</Link></Empty>;
  const receipt = savedReceipt || history.data.payment;
  const paid = account ? Boolean(receipt) : receipt?.practiceOnly === true;
  const learningPath = account ? '/demo?view=learning' : '/learning?view=demo';
  const paymentsPath = account ? '/demo?view=payments' : '/demo-payments';
  const amount = money(data.price, data.currency);
  const preview = data.previewLessonId ? '/preview/' + encodedId + '/' + encodeURIComponent(data.previewLessonId) : null;

  return <>
    <PageTitle title="Demo payment" text="Simulate checkout with the displayed course price. No card details or money are needed.">
      <Link className="button subtle" to={'/courses/' + encodedId}>View live course</Link>
    </PageTitle>
    <div className="detail-layout">
      <section className="surface panel stack">
        {paid ? <>
          <p className="notice success" role="status">Demo payment completed. Your course and receipt are saved.</p>
          <div className="row-actions">
            <Link className="button primary" to={learningPath}>Open My Learning</Link>
            <Link className="button subtle" to={paymentsPath}>View Demo Payments</Link>
            {preview && <Link className="button subtle" to={preview}>Preview lesson</Link>}
          </div>
        </> : <form className="stack" onSubmit={event => {
          event.preventDefault();
          action.run(async () => {
            const response = await api(receiptsPath + (account ? '' : '/practice'), 'POST', {
              courseId: data._id, amount: data.price, currency: data.currency,
            });
            setSavedReceipt(response.payment);
          });
        }}>
          <p>This practice payment will appear in My Learning and Demo Payments.</p>
          <label className="choice"><input type="checkbox" required/> Confirm simulated payment of {amount}</label>
          <button className="button primary fit" disabled={action.pending}>Confirm demo payment</button>
          <ErrorLine>{action.error}</ErrorLine>
        </form>}
      </section>
      <aside className="surface purchase"><CourseArt course={data}/><div className="panel">
        <h2>Demo order summary</h2><p>{data.title}</p>
        <div className="data-row"><span>Simulated amount</span><strong>{amount}</strong></div>
        <div className="data-row"><span>Amount charged</span><strong>{money(0, data.currency)}</strong></div>
      </div></aside>
    </div>
  </>;
}
