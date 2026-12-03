import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, Building2, ChartNoAxesCombined, ClipboardCheck, Layers3, Palette, Sparkles, Users, Video } from 'lucide-react';
import { capabilities, capabilityGroups } from '../../../data/saasMarketing';
const icons = { Award, BookOpen, Building2, ChartNoAxesCombined, ClipboardCheck, Layers3, Palette, Sparkles, Users, Video };
function FeatureConcept({ kind }) {
  return <figure className={'lf-feature-concept lf-concept-' + kind}>
    {kind === 'tutor' ? <div className="lf-concept-conversation">
      <span className="lf-concept-kicker">FICTIONAL EXCHANGE · NOT PROVIDER OUTPUT</span>
      <div className="lf-question"><span>Example question</span><p>How do I turn a topic into a useful lesson?</p></div>
      <div className="lf-explanation"><Sparkles size={22} aria-hidden="true"/><div><span>Illustrative explanation</span><p>Start with a clear objective. Add a focused example and a chance to practice.</p></div></div>
    </div> : kind === 'ai' ? <div className="lf-concept-draft">
      <span className="lf-concept-kicker">FICTIONAL COURSE IDEA</span><p className="lf-draft-title">Web foundations</p>
      <ol><li><span>Shape an outline</span><i aria-hidden="true"/></li><li><span>Review the draft</span><i aria-hidden="true"/></li><li><span>Keep human approval</span><i aria-hidden="true"/></li></ol>
    </div> : <div className="lf-concept-curriculum">
      <span className="lf-concept-kicker">SAMPLE CURRICULUM</span><div className="lf-curriculum-heading"><BookOpen size={25} aria-hidden="true"/><strong>A lesson with purpose</strong></div>
      <div className="lf-curriculum-papers" aria-hidden="true"><div><span>Explain</span><i/><i/><i/></div><div><span>Practice</span><i/><i/><i/></div></div>
      <p>Arrange ideas. Add resources. Review the learning path.</p>
    </div>}
    <figcaption>Concept illustration—not a screenshot.</figcaption>
  </figure>;
}

function CapabilityItem({ item }) {
  const Icon = icons[item.icon];
  const art = ['courses', 'ai', 'tutor'].includes(item.id);
  return <article id={item.id} className={'sm-feature-card lf-capability-item' + (item.id === 'courses' ? ' lf-feature-primary' : '') + (['ai', 'tutor'].includes(item.id) ? ' lf-ai-panel' : '')}>
    <div className="lf-feature-copy"><div className="sm-card-top"><span className="sm-icon-tile"><Icon size={24} strokeWidth={1.7} aria-hidden="true"/></span><span className={item.status === 'existing' ? 'sm-existing-label' : 'sm-planned-label'}>{item.status === 'existing' ? 'Existing LMS' : 'Planned · not activated'}</span></div><h3>{item.title}</h3><p>{item.text}</p><p className="sm-card-detail">{item.detail}</p></div>
    {art && <FeatureConcept kind={item.id}/>}
  </article>;
}

export function Features() {
  const [filter, setFilter] = useState('all');
  const shown = capabilities.filter(item => filter === 'all' || item.status === filter);
  const { hash } = useLocation();
  useEffect(() => {
    if (!capabilities.some(item => '#' + item.id === hash)) return;
    setFilter('all');
    const frame = window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }));
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);
  return <div className="sm-container sm-page lf-features-page vd-marketing">
    <header className="sm-page-heading vd-feature-intro"><div><span className="sm-eyebrow">THE PRODUCT, CLEARLY EXPLAINED</span><h1>From course creation<br/>to <em>the next lesson.</em></h1><p>Explore the existing EduNex LMS, then see the planned services behind our Complete LMS SaaS direction. Availability is always identified.</p></div><div className="vd-capability-index" aria-label="Learning workflow"><span>01 / CREATE</span><strong>Ideas into courses.</strong><span>02 / TEACH</span><strong>Content into practice.</strong><span>03 / LEARN</span><strong>Questions into clarity.</strong><small>Existing LMS workflows · availability varies</small></div></header>
    <div className="sm-filter-row" role="group" aria-label="Filter capabilities">{[['all', 'All capabilities'], ['existing', 'Existing LMS'], ['planned', 'Planned SaaS']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} aria-controls="sm-capabilities" onClick={() => setFilter(value)}>{label}</button>)}</div>
    <p className="sm-filter-description" role="status">{filter === 'planned' ? 'Proposed features below are not activated.' : filter === 'existing' ? 'Existing LMS features remain subject to current permissions and service availability.' : 'Existing learning tools and future SaaS capabilities, clearly distinguished.'}</p>
    <div className="lf-capability-map" aria-label="Capability categories">{capabilityGroups.map(group => <span key={group.id}>{group.label}</span>)}</div>
    <div id="sm-capabilities">{capabilityGroups.map(group => {
      const items = shown.filter(item => item.group === group.id && !['ai', 'tutor'].includes(item.id));
      if (!items.length) return null;
      return <div key={group.id}>
        <section className={'sm-capability-group lf-feature-section lf-feature-section-' + group.id} aria-labelledby={'sm-group-' + group.id}>
          <div className="sm-group-heading"><div><span className="sm-tiny-label">{group.id === 'future' ? 'PLANNED · NOT ACTIVATED' : 'EXISTING LMS CAPABILITIES'}</span><h2 id={'sm-group-' + group.id}>{group.label}</h2></div><p>{group.text}</p></div>
          {group.id === 'learn' && <div className="lf-learning-ribbon"><Video size={24} aria-hidden="true"/><span>Lesson content</span><span className="lf-ribbon-line" aria-hidden="true"/><ClipboardCheck size={24} aria-hidden="true"/><span>Practice</span><span className="lf-ribbon-line" aria-hidden="true"/><Award size={24} aria-hidden="true"/><span>Eligible completion</span></div>}
          <div className="sm-feature-grid sm-feature-grid-detailed">{items.map(item => <CapabilityItem key={item.id} item={item}/>)}</div>
        </section>
        {group.id === 'create' && shown.some(item => ['ai', 'tutor'].includes(item.id)) && <section className="lf-ai-feature-section" aria-labelledby="lf-ai-feature-title">
          <div className="sm-group-heading"><div><span className="sm-tiny-label">HUMAN-LED. AI-ASSISTED.</span><h2 id="lf-ai-feature-title">A draft to shape.<br/>An explanation to explore.</h2></div><p>Existing AI tools, with configured providers, usage limits and human judgment still part of the process.</p></div>
          <div className="lf-ai-pair">{shown.filter(item => ['ai', 'tutor'].includes(item.id)).map(item => <CapabilityItem key={item.id} item={item}/>)}</div>
        </section>}
      </div>;
    })}</div>
    <div className="sm-inline-callout"><div><h2>See the learning side for yourself.</h2><p>The existing learning hub and course catalog remain available. Organization provisioning and SaaS subscriptions are not activated.</p></div><Link className="sm-text-link" to="/learning-hub">Explore the LMS <ArrowRight size={18} aria-hidden="true"/></Link></div>
  </div>;
}
