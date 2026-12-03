import { useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calendar, CalendarDays, CalendarRange, CalendarCheck, Check, Clock, ShieldCheck } from 'lucide-react';
import { instructorPlans } from '../../../../shared/subscription-plans';
import { useApp } from '../../../context/AppContext';
import { api } from '../../../services/api';
import './saas-pricing.css';

const planIcons = [Calendar, CalendarDays, CalendarRange, CalendarCheck];

const availableTools = [
  'Personal instructor dashboard', 'Course creation and management',
  'Student management for assigned courses', 'Course content uploads',
  'Learning analytics for assigned courses', 'AI-powered teaching assistance where configured',
];

const plannedTools = [
  'Private academy setup and management', 'Integrated live classes',
  'Server-backed student communication', 'Academy branding',
];

function PlanDetails({ plan }) {
  return <dl className="en-plan-details">
    <div><dt>Billing duration</dt><dd>{plan.duration}</dd></div>
    <div><dt>Total per term</dt><dd>${plan.total} USD</dd></div>
  </dl>;
}

export function PricingPlans({ showPricingLink = false }) {
  const id = useId();
  const [params] = useSearchParams();
  const [selected, setSelected] = useState(() => Math.max(0, instructorPlans.findIndex(plan => String(plan.months) === params.get('plan'))));
  const dialog = useRef(null);
  const [pending, setPending] = useState(false);
  const attempt = useRef(null);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const { demo, user, loaded, setUser } = useApp();
  const plan = instructorPlans[selected];
  const staff = user?.role === 'instructor' || user?.role === 'admin';
  const canCheckout = demo;
  const adminTest = user?.role === 'admin';
  const onboardingQuery = new URLSearchParams({ intent: 'instructor', next: '/pricing?plan=' + plan.months });

  function openCheckout() {
    setError('');
    setReceipt(null);
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
    attempt.current = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
    dialog.current.showModal();
  }

  async function activate(event) {
    event.preventDefault();
    if (pending) return;
    const instructorName = new FormData(event.currentTarget).get('instructorName') || undefined;
    setPending(true);
    setError('');
    try {
      const result = await api('/auth/demo-instructor-subscription', 'POST', { months: plan.months, confirm: true, instructorName, attemptId: attempt.current });
      if (result.user) setUser(result.user);
      setReceipt(result.subscription);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return <div className="en-pricing">
    <div className="en-plan-review en-free-preview">
      <div><span className="en-plan-caption">FREE · VIEW ONLY</span><h3>Explore EduNex</h3>
        <p>Browse the public LMS and course catalog. Instructor tools require workspace access.</p></div>
      <Link className="sm-button sm-button-secondary" to="/explore">Browse free preview <ArrowRight size={17} aria-hidden="true"/></Link>
    </div>
    <p className="en-pricing-notice" id={id + '-availability'}><Clock size={18} aria-hidden="true"/>
      <span>{demo ? <><strong>Demo checkout available.</strong> Try Instructor Studio without a real charge. The demo workspace is linked to your sign-in and stays active for the selected term.</> : <><strong>Live billing is not active.</strong> Compare instructor plans in USD. Demo checkout is available in the demo environment.</>}</span>
    </p>
    <fieldset className="en-plan-grid">
      <legend className="sr-only">Choose an instructor subscription plan</legend>
      {instructorPlans.map(({ months, name, total, term, duration, badge }, index) => {
        const Icon = planIcons[index];
        return <label className="en-plan-card" key={months} data-plan={months} data-selected={selected === index}>
          <span className="en-plan-top"><span className="en-plan-icon"><Icon size={21} aria-hidden="true"/></span>
            {badge && <span className="en-plan-badge">{badge}</span>}
          </span>
          <strong className="en-plan-name">{name}</strong>
          <span className="en-plan-price"><strong>${total}</strong><span> / {term}</span></span>
          <span className="en-plan-term" id={id + '-term-' + months}>${total} USD total · {duration}</span>
          <span className="en-plan-card-includes"><span>Instructor Studio access</span><span>Course draft creation</span><span>Private demo course preview</span></span>
          <span className="en-plan-choice">
            <input type="radio" name={id + '-plan'} value={months} checked={selected === index}
              onChange={() => setSelected(index)} aria-label={name} aria-describedby={id + '-term-' + months}/>
            <span>{selected === index ? 'Selected' : 'Select plan'}</span>
          </span>
        </label>})}
    </fieldset>
    <div className="en-plan-review">
      <div className="en-plan-selection" aria-live="polite" aria-atomic="true">
        <span className="en-plan-caption">Selected plan</span>
        <h3>{plan.name}</h3>
        <PlanDetails plan={plan}/>
      </div>
      <div className="en-plan-actions">
        {staff && <Link className="sm-button sm-button-secondary" to={user.role === 'admin' ? '/admin' : '/studio'}>Open your workspace <ArrowRight size={17} aria-hidden="true"/></Link>}
        {demo && !user && <>
          <Link className="sm-button sm-button-primary" to={'/register?' + onboardingQuery}>Create instructor sign-in <ArrowRight size={17} aria-hidden="true"/></Link>
          <Link className="sm-button sm-button-secondary" to={'/login?' + onboardingQuery}>Sign in for demo checkout</Link>
        </>}
        {(canCheckout && user || !demo && !staff) &&
          <button className="sm-button sm-button-primary" type="button" aria-haspopup="dialog" disabled={!loaded}
            aria-describedby={id + '-availability'} onClick={openCheckout}>
            {demo ? (adminTest ? 'Run demo payment' : 'Start demo checkout') : 'Review plan'} <ArrowRight size={17} aria-hidden="true"/>
          </button>}
        {showPricingLink && <Link className="sm-text-link" to="/pricing">View full pricing details</Link>}
      </div>
    </div>
    <div className="en-pricing-capabilities">
      <div>
        <h3>Available instructor tools</h3>
        <ul>{availableTools.map(tool => <li key={tool}><Check size={16} aria-hidden="true"/>{tool}</li>)}</ul>
      </div>
      <div>
        <h3>Planned academy features</h3>
        <ul>{plannedTools.map(tool => <li key={tool}><Clock size={16} aria-hidden="true"/>{tool}</li>)}</ul>
      </div>
    </div>
    <div className="en-plan-separation">
      <ShieldCheck size={22} aria-hidden="true"/>
      <div><h3>Instructor subscriptions and student course fees</h3>
        <p>Instructors subscribe to EduNex for platform access when live billing launches. Students pay their instructors for courses and have no EduNex subscription fee. The current course checkout does not send payments directly to instructors.</p>
      </div>
    </div>
    <dialog ref={dialog} className="en-plan-dialog" aria-labelledby={id + '-title'} aria-describedby={id + '-notice'}>
      <span className="sm-planned-label">{demo ? 'Simulated payment' : 'Live checkout unavailable'}</span>
      <h2 id={id + '-title'}> {receipt ? 'Demo payment confirmed' : 'Review your subscription'}</h2>
      <h3>{plan.name}</h3>
      <PlanDetails plan={plan}/>
      <p id={id + '-notice'}>{receipt ? (adminTest ? 'Demo payment recorded. Your admin session is still active.' : 'Demo payment recorded. Your workspace is ready.') : demo
        ? (adminTest ? 'Record a simulated instructor subscription to test the payment and admin reporting flow. No money is collected.' : 'Confirm the simulated payment to open a separate Instructor Studio demo. No card details or money are collected.')
        : 'Live billing is unavailable. Demo activation is available in the demo environment.'}</p>
      {demo && user && !adminTest && !user.demoSubscription && <p>Your sign-in will open Instructor Studio while this subscription is active. You can still choose Student workspace at sign-in.</p>}
      {demo && user?.demoSubscription && !receipt && <p>Confirming starts a new term immediately and replaces the current demo term. Your courses stay in this workspace.</p>}
      {receipt ? <div className="stack">
        <p role="status"><strong>{receipt.plan}</strong> · Active through {new Date(receipt.expiresAt).toLocaleDateString()} · {receipt.daysRemaining} days remaining</p>
        <Link className="sm-button sm-button-primary" to={adminTest ? "/admin/demo-subscriptions" : "/studio"} onClick={() => dialog.current?.close()}>{adminTest ? "View instructor subscriptions" : "Open Instructor Studio"} <ArrowRight size={17} aria-hidden="true"/></Link>
      </div> : <form className="stack" onSubmit={activate}>
        {demo && (!user || adminTest) && <label>{adminTest ? 'Test instructor name' : 'Instructor name'}<input name="instructorName" required maxLength={80} autoComplete={adminTest ? "off" : "name"}/></label>}
        <div className="en-plan-dialog-actions">
        <button className="sm-button sm-button-secondary" type="button" disabled={pending} onClick={() => dialog.current.close()} autoFocus>Back to plans</button>
        {demo ? <button className="sm-button sm-button-primary" disabled={pending}>{pending ? 'Activating demo…' : 'Confirm demo payment'}</button>
          : <Link className="sm-button sm-button-primary" to="/teach">Explore instructor tools <ArrowRight size={16} aria-hidden="true"/></Link>}
        </div>
      </form>}
      {error && <p role="alert">{error}</p>}
    </dialog>
  </div>;
}
