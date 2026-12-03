import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BookOpen, MessageSquare } from 'lucide-react';
export function Contact() {
  return <div className="sm-container sm-page lf-contact-page vd-marketing">
    <header className="sm-page-heading vd-centered-intro"><span className="sm-eyebrow">CONTACT EDUNEX</span><h1>Find the right<br/><em>next step.</em></h1><p>Looking for learning, product information or your existing workspace? Start below. A verified public contact channel has not yet been published.</p></header>
    <div className="lf-contact-layout">
      <section className="lf-contact-notice" aria-labelledby="lf-contact-notice-title">
        <span className="sm-planned-label">Contact channel not yet published</span><h2 id="lf-contact-notice-title">Our public contact channel<br/>is not published yet.</h2><p>This page does not collect enquiries, book demonstrations or send email. Please do not enter personal or account information into an unverified contact channel.</p>
        <figure className="lf-contact-path"><div className="lf-contact-path-nodes" aria-hidden="true"><span><BookOpen size={23}/>Learn</span><i/><span><MessageSquare size={23}/>Explore</span><i/><span><ArrowUpRight size={23}/>Return</span></div><figcaption>Concept illustration—not a screenshot. Existing destinations are listed alongside.</figcaption></figure>
        <Link className="sm-text-link" to="/about">Learn about EduNex <ArrowRight size={17} aria-hidden="true"/></Link>
      </section>
      <div className="lf-contact-destinations">
        <article><span className="lf-destination-icon"><BookOpen size={24} strokeWidth={1.7} aria-hidden="true"/></span><div><h2>Looking for courses?</h2><p>Visit the existing course catalog and learning experience.</p><Link className="sm-text-link" to="/explore">Explore courses <ArrowUpRight size={16} aria-hidden="true"/></Link></div></article>
        <article><span className="lf-destination-icon"><MessageSquare size={24} strokeWidth={1.7} aria-hidden="true"/></span><div><h2>Planning a learning business?</h2><p>Compare current capabilities with planned academy, branding and subscription services. No SaaS purchase is available yet.</p><Link className="sm-text-link" to="/features">Read the feature overview <ArrowRight size={16} aria-hidden="true"/></Link></div></article>
        <article><span className="lf-destination-icon"><ArrowUpRight size={24} strokeWidth={1.7} aria-hidden="true"/></span><div><h2>Your existing workspace</h2><p>Use the existing sign-in experience to reach your current workspace.</p><Link className="sm-text-link" to="/login">Sign in to the LMS <ArrowUpRight size={16} aria-hidden="true"/></Link></div></article>
      </div>
    </div>
    <section className="sm-contact-note lf-account-note"><h2>Your existing workspace is still here.</h2><p>Registration still creates a Student account, not an organization. Existing permissions and role-based destinations remain in place.</p><Link className="sm-button sm-button-secondary" to="/login">Sign in to the LMS <ArrowUpRight size={17} aria-hidden="true"/></Link></section>
  </div>;
}
