import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, date, Empty, ErrorLine, Loading, money, PageTitle, useAction, useLoad } from '../../common';

import { DemoPayments } from '../payments/DemoPayments';

function CheckoutReturn({ orderId, reload }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    setResult(null);
    setError('');
    api('/me/orders/' + encodeURIComponent(orderId) + '/confirm', 'POST', {}, controller.signal)
      .then(value => {
        if (!controller.signal.aborted) {
          setResult(value);
          reload();
        }
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [orderId, attempt, reload]);

  const verified = result?.status === 'paid' && result.enrollmentActive;
  const pending = Boolean(orderId && !result && !error);
  const message = verified ? 'Payment confirmed. Your course is ready.'
    : pending ? 'Checking payment with Stripe…'
    : result?.status === 'paid' ? 'Payment confirmed. Check My Learning for course access.'
    : ['failed', 'expired', 'refunded'].includes(result?.status) ? 'Payment status: ' + result.status + '.'
    : 'Your course appears in My Learning after Stripe confirms payment.';

  return <section className={'notice' + (verified ? ' success' : '')}>
    <div role="status">{message}</div>
    {verified ? <Link className="text-link" to={'/learn/' + result.courseId}>Start course</Link>
      : <button className="button subtle" disabled={pending} onClick={orderId ? () => setAttempt(n => n + 1) : reload}>Refresh status</button>}
    <ErrorLine>{error}</ErrorLine>
  </section>;
}

export function Orders() {
  const [query] = useSearchParams();
  const { data, error, reload } = useLoad('/me/orders');
  const action = useAction();
  const returnedOrder = query.get('checkout') === 'returned' ? query.get('order') : null;
  return <>
    <PageTitle title="Orders" text="View your course purchases and payment status."/>
    {query.has('checkout') && <CheckoutReturn key={returnedOrder || 'previous'} orderId={returnedOrder} reload={reload}/>}
    <ErrorLine>{action.error}</ErrorLine>
    {!data ? <Loading error={error}/> : data.length ? <section className="surface panel">
      {data.map(order => <div className="data-row" key={order._id}>
        <div><strong>{order.title}</strong><small>{date(order.createdAt)} · {money(order.amount, order.currency)} · {order.status}</small></div>
        {order.refundStatus && <span className="tag">Refund {order.refundStatus}</span>}
        {order.status === 'paid' && !order.refundStatus && <button className="button subtle" onClick={() => action.run(async () => {
          await api('/me/orders/' + order._id + '/refund-request', 'POST');
          reload();
        })} disabled={action.pending}>Request refund</button>}
      </div>)}
    </section> : <Empty>Your paid course orders will appear here.</Empty>}
    <DemoPayments embedded/>
  </>;
}
