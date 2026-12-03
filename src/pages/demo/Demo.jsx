import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CourseArt } from '../../components/courses/CourseCard';
import { Empty, ErrorLine, Loading, money, PageTitle } from '../../common';
import { useAction, useLoad } from '../../hooks/useRequest';
import { demoCheckoutPath } from '../../utils/routes';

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
  const catalog = useLoad('/catalog?price=paid&page=' + page);
  const account = readDemoAccount();
  const hasNextPage = page * 12 < (catalog.data?.total ?? 0);
  if (!account) return <Navigate to="/demo/register" replace/>;
  return <>
    <PageTitle title="Demo workspace" text={'Welcome, ' + account.name + '. Demo payments are simulated and stay in this tab.'}>
      <Link className="button subtle" to="/explore">Live course catalog</Link>
    </PageTitle>
    <section className="surface panel stack">
      <h2>Demo payment history</h2>
      {account.payments.length ? account.payments.map(payment => <div className="data-row" key={payment.id}>
        <Link className="text-link" to={demoCheckoutPath(payment.id)}>{payment.title}</Link>
        <span>{money(payment.price, payment.currency)} · Simulated</span>
      </div>) : <p role="status">No demo payments yet.</p>}
    </section>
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

export function DemoCheckout() {
  const { courseId } = useParams();
  return <DemoCoursePayment key={courseId} courseId={courseId}/>;
}

function DemoCoursePayment({ courseId }) {
  const [account, setAccount] = useState(readDemoAccount);
  const encodedId = encodeURIComponent(courseId);
  const course = useLoad(account ? '/catalog/' + encodedId : null);
  const action = useAction();
  if (!account) return <Navigate to={'/demo/register/' + encodedId} replace/>;
  const data = course.data;
  if (!data) return <Loading error={course.error}/>;
  if (!(data.price > 0)) return <Empty>This is a free course. <Link className="text-link" to="/demo">Choose a paid course to try</Link></Empty>;
  const paid = account.payments.some(payment => payment.id === data._id);
  const amount = money(data.price, data.currency);
  const preview = data.previewLessonId ? '/preview/' + encodedId + '/' + encodeURIComponent(data.previewLessonId) : null;

  return <>
    <PageTitle title="Demo payment" text="Simulate checkout with the displayed course price. No card details or money are needed.">
      <Link className="button subtle" to={'/courses/' + encodedId}>View live course</Link>
    </PageTitle>
    <div className="detail-layout">
      <section className="surface panel stack">
        {paid ? <>
          <p className="notice success" role="status">Demo payment completed. Your practice receipt is in the demo workspace.</p>
          <div className="row-actions">
            <Link className="button primary" to="/demo">Open demo workspace</Link>
            {preview && <Link className="button subtle" to={preview}>Preview lesson</Link>}
          </div>
        </> : <form className="stack" onSubmit={event => {
          event.preventDefault();
          action.run(() => {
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
          <p>This practice payment appears in your demo history. Live course enrollment uses live checkout.</p>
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
