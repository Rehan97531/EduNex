import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PricingPlans } from './PricingPlans';

export function Pricing() {
  return <div className="sm-container sm-page en-pricing-page">
    <header className="sm-page-heading en-pricing-intro">
      <span className="sm-eyebrow">INSTRUCTOR SUBSCRIPTIONS</span>
      <h1>Choose your billing term.</h1>
      <p>Explore the LMS for free or compare four instructor subscription terms.</p>
    </header>
    <PricingPlans/>
    <section className="en-pricing-faq" aria-labelledby="pricing-questions">
      <h2 id="pricing-questions">Subscription questions</h2>
      <details><summary>When can I subscribe?</summary><p>Demo checkout opens Instructor Studio in the demo environment. Live billing and private academy provisioning are still planned.</p></details>
      <details><summary>How will renewals work?</summary><p>Renewal and upgrade terms will be published before subscriptions open.</p></details>
      <details><summary>Where do I find student course prices?</summary><p>Course fees are separate from instructor subscriptions. See individual course prices in the existing catalog.</p><Link className="sm-text-link" to="/explore">Browse courses <ArrowRight size={16} aria-hidden="true"/></Link></details>
    </section>
  </div>;
}
