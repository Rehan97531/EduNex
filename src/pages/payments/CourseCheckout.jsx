import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ClipboardCheck, CreditCard } from 'lucide-react';
import { Empty, ErrorLine, Loading, money, PageTitle } from '../../common';
import { CourseArt } from '../../components/courses/CourseCard';
import { api } from '../../services/api';
import { demoCheckoutPath, inDemoWorkspace } from '../../utils/routes';
import { useAction, useLoad } from '../../hooks/useRequest';

export function CourseCheckout() {
  const { courseId } = useParams();
  return <Checkout key={courseId} courseId={courseId}/>;
}

function Checkout({ courseId }) {
  const encodedId = encodeURIComponent(courseId);
  const course = useLoad('/catalog/' + encodedId);
  const paidCourse = course.data?.price > 0;
  const existing = useLoad(paidCourse && course.data.checkout?.demoAvailable && !course.data.enrolled ? '/demo-payments/course/' + encodedId : null);
  const [choice, setChoice] = useState(null);
  const [submitted, setSubmitted] = useState('');
  const action = useAction();
  const data = course.data;
  if (!data && course.error === 'Course not found.' && inDemoWorkspace()) {
    return <Empty>Choose a course from the demo catalog. <Link className="text-link" to="/explore">Explore demo courses</Link></Empty>;
  }
  if (!data) return <Loading error={course.error}/>;
  if (!paidCourse) return <Empty>This course is free. <Link className="text-link" to={'/courses/' + encodedId}>Go to the course</Link></Empty>;

  const stripeAvailable = data.checkout?.available && !data.enrolled;
  const demoAvailable = data.checkout?.demoAvailable && !data.enrolled;
  const method = choice === 'demo' && demoAvailable ? 'demo' : stripeAvailable ? 'stripe' : demoAvailable ? 'demo' : null;
  const amount = money(data.price, data.currency);
  const saved = existing.data?.payment;
  const canSubmitDemo = Boolean(existing.data && saved?.status !== 'rejected' && !submitted);
  return <>
    <PageTitle title="Checkout" text="Review the course price and choose a payment method."><Link className="button subtle" to={'/courses/' + encodedId}>Back to course</Link></PageTitle>
    <div className="detail-layout">
      <section className="surface panel stack">
        {submitted || data.enrolled ? <div className="stack">
          <div className="notice success" role="status">{submitted || 'You already have access to this course.'}</div>
          <div className="row-actions">
            <Link className="button primary" to={'/learn/' + encodedId}>Continue learning</Link>
            {submitted && <Link className="text-link" to="/demo-payments">View demo payment history</Link>}
          </div>
        </div> : !method ? <p role="status">Live checkout is currently unavailable.</p> : <form className="stack" onSubmit={event => {
          event.preventDefault();
          action.run(async () => {
            if (method === 'stripe') {
              const { url } = await api('/courses/' + encodedId + '/checkout', 'POST');
              window.location.assign(url);
            } else if (canSubmitDemo) {
              const { message } = await api('/demo-payments', 'POST', { courseId, amount: data.price, currency: data.currency });
              setSubmitted(message);
            }
          });
        }}>
          <fieldset className="stack">
            <legend>Payment method</legend>
            {stripeAvailable && <label className="choice"><input type="radio" name="payment" checked={method === 'stripe'} onChange={() => setChoice('stripe')} disabled={action.pending}/><CreditCard size={18}/> Live card payment</label>}
            {demoAvailable && <label className="choice"><input type="radio" name="payment" checked={method === 'demo'} onChange={() => setChoice('demo')} disabled={action.pending}/><ClipboardCheck size={18}/> Demo Payment</label>}
          </fieldset>
          {method === 'stripe' ? <button className="button primary fit" disabled={action.pending}>{action.pending ? 'Opening Stripe…' : 'Continue to Stripe'}</button> : <>
            <p>Demo mode. No money is charged. Your course unlocks as soon as the demo payment is confirmed.</p>
            {!existing.data && <Loading error={existing.error}/>}
            {saved?.status === 'rejected' && <div className="notice">An earlier demo payment was rejected. Contact support about your course access.</div>}
            {canSubmitDemo && <><label className="choice"><input type="checkbox" required/> I confirm the demo amount of {amount}.</label>
              <button className="button primary fit" disabled={action.pending}>{action.pending ? 'Confirming…' : 'Confirm Demo Payment'}</button></>}
          </>}
          <ErrorLine>{action.error}</ErrorLine>
        </form>}
        {!data.enrolled && !demoAvailable && <Link className="button subtle fit" to={demoCheckoutPath(courseId)}>Try demo payment</Link>}
      </section>
      <aside className="surface purchase"><CourseArt course={data}/><div className="panel"><h2>Order summary</h2><p>{data.title}</p><p>{data.instructor}</p><div className="data-row"><span>Course price</span><strong>{amount}</strong></div>
        {method === 'demo' && <div className="data-row"><span>Demo amount</span><strong>{amount} · No charge</strong></div>}</div></aside>
    </div>
  </>;
}
