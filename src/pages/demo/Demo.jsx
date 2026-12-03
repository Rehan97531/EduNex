import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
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

function saveDemoAccount(account) {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(account));
  } catch {
    throw new Error('Enable browser session storage to use the demo account.');
  }
}

export function DemoAccount() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const action = useAction();
  const next = courseId ? demoCheckoutPath(courseId) : '/demo';
  if (readDemoAccount()) return <Navigate to={next} replace/>;
  return <>
    <PageTitle title="Create demo account" text="Practice checkout with a demo account in this browser tab. Only a display name is needed."/>
    <form className="surface panel stack" onSubmit={event => {
      event.preventDefault();
      const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
      action.run(() => {
        if (!name) throw new Error('Enter a demo display name.');
        saveDemoAccount({ name, payments: [] });
        navigate(next, { replace: true });
      });
    }}>
      <label>Display name<input name="name" autoComplete="nickname" required maxLength={60}/></label>
      <ErrorLine>{action.error}</ErrorLine>
      <div className="row-actions">
        <button className="button primary" disabled={action.pending}>Create demo account</button>
        <Link className="button subtle" to="/register">Create live account</Link>
      </div>
    </form>
  </>;
}

export function DemoWorkspace() {
  const [page, setPage] = useState(1);
  const { user, loaded, demo } = useApp();
  const signedInStudent = !demo && user?.role === 'student';
  const catalog = useLoad('/catalog?price=paid&page=' + page);
  const account = readDemoAccount();
  const hasNextPage = page * 12 < (catalog.data?.total ?? 0);
  if (!loaded) return <Loading/>;
  if (!account && !signedInStudent) return <Navigate to="/demo/register" replace/>;
  return <>
    <PageTitle title="Demo workspace" text={signedInStudent ? 'Practice checkout and save demo payments to your student dashboard.' : 'Welcome, ' + account.name + '. Demo payments are simulated and stay in this tab.'}>
      <Link className="button subtle" to="/explore">Live course catalog</Link>
    </PageTitle>
    {signedInStudent ? <nav className="row-actions" aria-label="Demo dashboard">
      <Link className="button subtle" to="/learning?view=demo">My Learning</Link>
      <Link className="button subtle" to="/demo-payments">Demo Payments</Link>
    </nav> : <>
    <section className="surface panel stack">
      <h2>My Learning</h2>
      {account.payments.length ? account.payments.map(payment => <div className="data-row" key={payment.id}>
        <strong>{payment.title}</strong>
        <Link className="button subtle" to={demoCheckoutPath(payment.id)}>Open demo course</Link>
      </div>) : <p>Complete a demo payment to add a course here.</p>}
    </section>
    <section className="surface panel stack">
      <h2>Demo payment history</h2>
      {account.payments.length ? account.payments.map(payment => <div className="data-row" key={payment.id}>
        <Link className="text-link" to={demoCheckoutPath(payment.id)}>{payment.title}</Link>
        <span>{money(payment.price, payment.currency)} · Simulated</span>
      </div>) : <p role="status">No demo payments yet.</p>}
    </section>
    </>}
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
    </section>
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
          : demoCheckoutPath(receipt.courseId)}>Open demo course</Link>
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
        <Link className="button subtle" to={demoCheckoutPath(payment.id)}>Save to demo history</Link>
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
  const [account, setAccount] = useState(readDemoAccount);
  const [savedReceipt, setSavedReceipt] = useState(null);
  const { user, loaded, demo } = useApp();
  const saveToStudent = user?.role === 'student' && !demo;
  const encodedId = encodeURIComponent(courseId);
  const course = useLoad(loaded && (account || saveToStudent) ? '/catalog/' + encodedId : null);
  const history = useLoad(saveToStudent ? '/demo-payments/course/' + encodedId : null);
  const action = useAction();
  if (!loaded) return <Loading/>;
  if (!account && !saveToStudent) return <Navigate to={'/demo/register/' + encodedId} replace/>;
  const data = course.data;
  if (!data || (saveToStudent && !history.data)) return <Loading error={course.error || history.error}/>;
  if (!(data.price > 0)) return <Empty>This is a free course. <Link className="text-link" to="/demo">Choose a paid course to try</Link></Empty>;
  const savedOnline = savedReceipt || history.data?.payment;
  const paid = saveToStudent ? savedOnline?.practiceOnly === true : account.payments.some(payment => payment.id === data._id);
  const amount = money(data.price, data.currency);
  const preview = data.previewLessonId ? '/preview/' + encodedId + '/' + encodeURIComponent(data.previewLessonId) : null;

  return <>
    <PageTitle title="Demo payment" text="Simulate checkout with the displayed course price. No card details or money are needed.">
      <Link className="button subtle" to={'/courses/' + encodedId}>View live course</Link>
    </PageTitle>
    <div className="detail-layout">
      <section className="surface panel stack">
        {paid ? <>
          <p className="notice success" role="status">{saveToStudent ? 'Demo payment completed. Your course and receipt are saved.' : 'Demo payment completed. Your practice receipt is in the demo workspace.'}</p>
          <div className="row-actions">
            {saveToStudent ? <>
              <Link className="button primary" to="/learning?view=demo">Open My Learning</Link>
              <Link className="button subtle" to="/demo-payments">View Demo Payments</Link>
            </> : <Link className="button primary" to="/demo">Open demo workspace</Link>}
            {preview && <Link className="button subtle" to={preview}>Preview lesson</Link>}
          </div>
        </> : <form className="stack" onSubmit={event => {
          event.preventDefault();
          action.run(async () => {
            if (saveToStudent) {
              const response = await api('/demo-payments/practice', 'POST', { courseId: data._id, amount: data.price, currency: data.currency });
              setSavedReceipt(response.payment);
              return;
            }
            const current = readDemoAccount();
            if (!current) throw new Error('Create a demo account before simulating checkout.');
            if (current.payments.some(payment => payment.id === data._id)) {
              setAccount(current);
              return;
            }
            const next = { ...current, payments: [...current.payments, { id: data._id, title: data.title, price: data.price, currency: data.currency }] };
            saveDemoAccount(next);
            setAccount(next);
          });
        }}>
          <p>{saveToStudent ? 'This practice payment will appear in My Learning and Demo Payments.' : 'This practice payment stays in this tab. Sign in as a student to save demo payments to your dashboard.'}</p>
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
