import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Compass, Sparkles } from 'lucide-react';
export function About() {
  return <div className="sm-container sm-page lf-about-page vd-marketing">
    <header className="sm-page-heading vd-about-intro"><div><span className="sm-eyebrow">ABOUT EDUNEX</span><h1>A learning foundation.<br/><em>A bigger purpose.</em></h1><p>EduNex is an existing AI-powered LMS with a Complete LMS SaaS vision: help educators, creators and institutions build and grow learning experiences without losing sight of the learner.</p></div><div className="vd-brand-statement" aria-hidden="true"><span>EDUNEX / OUR PURPOSE</span><strong>Learning<br/>in Focus<span>.</span></strong><i/></div></header>
    <section className="lf-about-foundation" aria-labelledby="lf-about-foundation-title">
      <div className="lf-about-copy"><span className="sm-eyebrow">BUILT ON WHAT’S HERE</span><h2 id="lf-about-foundation-title">Start with learning.<br/>Build around people.</h2><p>Course management, student learning, instructor workflows, AI Tutor, AI Course Creator and existing course payment paths form the current foundation. Permissions, configuration and provider availability continue to apply.</p><Link className="sm-text-link" to="/learning-hub">Discover the existing LMS <ArrowUpRight size={17} aria-hidden="true"/></Link></div>
      <figure className="lf-about-illustration"><div className="lf-about-canvas" aria-hidden="true"><svg viewBox="0 0 400 260" fill="none"><rect x="43" y="35" width="314" height="190" rx="20" className="lf-art-frame"/><path d="M96 162V77H161V162H96Z M113 99H144 M113 118H140 M179 162V94H244V179H179 M196 116H227 M196 135H223 M262 179V111H306V179H262 M83 194H318" className="lf-art-path"/><circle cx="314" cy="62" r="6" className="lf-art-point"/></svg><div className="lf-about-art-labels"><span>Idea</span><span>Learning</span><span>Practice</span></div></div><figcaption>Concept illustration—not a screenshot. A path from ideas to practice.</figcaption></figure>
    </section>
    <section className="lf-philosophy" aria-labelledby="lf-philosophy-title"><div className="lf-editorial-heading"><span className="sm-eyebrow">THE WAY WE THINK ABOUT LEARNING</span><h2 id="lf-philosophy-title">Purpose before more features.</h2></div>
      <ol className="lf-principles">
        <li><BookOpen size={24} strokeWidth={1.7} aria-hidden="true"/><div><h3>Learning at the center</h3><p>Tools should help people move from content toward understanding and purposeful practice.</p></div></li>
        <li><Compass size={24} strokeWidth={1.7} aria-hidden="true"/><div><h3>Clarity over promises</h3><p>Current capabilities and future plans are identified honestly, without invented adoption claims.</p></div></li>
        <li><Sparkles size={24} strokeWidth={1.7} aria-hidden="true"/><div><h3>Human-led, AI-assisted</h3><p>AI can support explanations and draft creation. Teachers and administrators remain part of the learning and review journey.</p></div></li>
      </ol>
    </section>
    <section className="lf-present-future" aria-labelledby="lf-present-future-title"><h2 id="lf-present-future-title">Keep the difference visible.</h2><div className="lf-present-future-grid">
      <article><span className="sm-existing-label">Existing LMS</span><h3>A working foundation to explore.</h3><p>Learning tools that already exist are identified separately from future organization services. AI helps with explanations and drafts; it does not replace human judgment or course review. Learning activity is not a promise of mastery.</p></article>
      <article><span className="sm-planned-label">Planned · not activated</span><h3>A broader education-business vision.</h3><p>The SaaS direction looks ahead to organization workspaces, branding and configurable subscriptions. Those services are not activated yet. The product vision is not a claim that those services can be provisioned or purchased today.</p></article>
    </div></section>
    <div className="sm-inline-callout"><div><h2>See the direction for yourself.</h2><p>Explore current capabilities and the audiences behind our future plans.</p></div><Link className="sm-button sm-button-secondary" to="/solutions">Explore solutions <ArrowUpRight size={17} aria-hidden="true"/></Link></div>
  </div>;
}
