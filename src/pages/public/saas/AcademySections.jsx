import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FadeIn, SpotlightCard } from '../../../components/motion/Motion';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChartNoAxesCombined,
  Check, CircleUserRound, GraduationCap, Layers3, LockKeyhole, MessagesSquare, Minus,
  Pause, Play, Plus, ShieldCheck, Sparkles, Users,
} from 'lucide-react';
import coursePanelArt from '../../../assets/features/reference-course-panel.webp';
import { PricingPlans } from './PricingPlans';
import { FeaturePreview, PreviewTabs } from './ProductPreviews';
import { AnimatedMetric, RevealWords, useReducedMotion } from './LandingMotion';

const features = [
  { id: 'courses', label: 'Course Creation', cardText: 'Build and organize your courses.', icon: BookOpen, title: 'Give every course a clear path.',
    text: 'Organize lessons, resources, and knowledge checks in the existing editor.',
    items: ['Build a curriculum by section', 'Preview lessons and quizzes', 'Submit for publication review'], to: '/features#courses' },
  { id: 'students', label: 'Student Management', cardText: 'See enrollments and learner activity.', icon: Users, title: 'See who’s learning and where they’re at.',
    text: 'Instructors can view the learners enrolled in their assigned courses.',
    items: ['View your course roster', 'See authorized quiz results', 'Follow learner activity'], to: '/features#instructors' },
  { id: 'live', label: 'Live Learning', cardText: 'Plan sessions. Integrated live rooms are planned.', icon: CalendarDays, title: 'Plan sessions around your course.',
    text: 'Use the browser-local schedule to plan learning activities. Integrated live rooms are on the roadmap.',
    items: ['Create calendar reminders on this device', 'Keep lesson resources accessible', 'See the planned live learning experience'], to: '#live-learning' },
  { id: 'ai', label: 'AI Learning', cardText: 'Draft courses and get learning support.', icon: Sparkles, title: 'Start with a draft. Help learners get unstuck.',
    text: 'Use AI Course Creator to plan a curriculum and AI Tutor to answer course questions where configured.',
    items: ['Generate an editable course draft', 'Ask course-aware questions', 'Review suggestions before publishing'], to: '#ai-learning' },
  { id: 'progress', label: 'Progress Analytics', cardText: 'Track course completion and progress.', icon: ChartNoAxesCombined, title: 'See learning progress as it happens.',
    text: 'Follow recorded completion and recognize eligible learners with verifiable certificates.',
    items: ['Review lesson completion', 'See progress for assigned courses', 'Verify eligible certificates'], to: '/features#progress' },
  { id: 'communication', label: 'Communication', cardText: 'Preview messages and assignment feedback.', icon: MessagesSquare, title: 'Keep questions close to the course.',
    text: 'Preview course messages and assignment feedback on this device.',
    items: ['Open a sample course thread', 'Review assignment feedback', 'Access course resources'], to: '#live-learning' },
];

const steps = [
  [GraduationCap, 'Create Your Academy', 'Explore instructor access and prepare a teaching application. Independent academy setup and branding are planned.', '/teach', 'Explore teaching'],
  [Layers3, 'Build Your Courses', 'Organize your assigned courses, add learning materials, and prepare lessons for publication review.', '/features#courses', 'Explore course tools'],
  [ChartNoAxesCombined, 'Teach, Track and Grow', 'Review course activity and use configured AI tools to support teaching and learning.', '#solutions', 'Explore workspaces'],
];

const faq = [
  ['What is EduNex?', 'EduNex is a learning management system for creating courses, studying lessons, assessing understanding, and tracking progress.'],
  ['Who can use EduNex?', 'Visitors can browse public courses and try the product preview. Students can register. Instructor and administrator privileges are managed separately.'],
  ['How can I create my online academy?', 'Independent academy provisioning and white-label branding are planned. Visit Teach on EduNex to explore the current instructor workflow.'],
  ['What subscription plans are available?', 'Instructor plans are listed at $10 monthly, $30 for 3 months, $60 for 6 months, and $120 annually. Demo checkout is available in the demo environment. Live billing is planned.'],
  ['Can instructors manage their own students?', 'Instructors can view enrolled learners, progress, and available results for courses assigned to them.'],
  ['Can I host live classes?', 'Integrated live conferencing is planned. The current calendar preview lets you organize events on this device.'],
  ['Does EduNex provide AI learning assistance?', 'Yes. The course-aware AI Tutor and AI Course Creator depend on permissions, configured providers, and usage limits.'],
  ['How do students pay their course fees?', 'The business model is for students to pay course fees directly to their instructors. The current checkout does not support direct-to-instructor settlement.'],
  ['Can I upgrade my subscription?', 'Upgrade and renewal rules will be published if academy billing is activated. There is no current subscription to upgrade.'],
  ['Can students track their learning progress?', 'Yes. Eligible learners can view lesson completion and progress and receive certificates when they meet the course requirements.'],
];

export function SectionHeading({ id, title, description }) {
  return <header className="el-section-heading">
    <h2 id={id} tabIndex={-1}>{title}</h2>
    {description && <p>{description}</p>}
  </header>;
}

const publicCounts = [['courses', 'Published courses'], ['learners', 'Unique enrolled learners'], ['certificates', 'Active certificates']];
const countFormat = new Intl.NumberFormat('en');

export function TrustSection({ catalog, hasReviews }) {
  const { data, error, reload } = catalog;
  return <section className="el-trust" aria-labelledby="trust-heading">
    <div className="sm-container el-trust-content">
      <div className="el-trust-top">
        <div>
          <h2 id="trust-heading">Learning on EduNex today</h2>
          {hasReviews && <a className="sm-text-link" href="#community">Read published student reviews <ArrowRight size={16} aria-hidden="true"/></a>}
        </div>
        {data ? <dl className="el-trust-metrics">
          {publicCounts.map(([key, label]) => <div key={key}>
            <dt>{label}</dt><dd><AnimatedMetric value={data[key]} format={countFormat}/></dd>
          </div>)}
        </dl> : <div className="el-dashboard-status" role="status">
          <p>{error ? 'Catalog statistics are temporarily unavailable.' : 'Loading catalog statistics…'}</p>
          {error && <button type="button" className="sm-text-link" onClick={reload}>Try again</button>}
        </div>}
      </div>
      <div className="el-trust-grid" data-motion-stagger>
        {[
          [ShieldCheck, 'Role-based access', 'Separate instructor, student, and administrator permissions.'],
          [LockKeyhole, 'Enrollment-aware content', 'Protected lessons follow course access rules.'],
          [BookOpen, 'Structured teaching', 'Course sections, resources, and knowledge checks.'],
          [GraduationCap, 'Clear learner progress', 'Resume lessons and see recorded completion.'],
        ].map(([Icon, title, text]) => <div key={title}><Icon size={21} aria-hidden="true"/>
          <div><strong>{title}</strong><p>{text}</p></div>
        </div>)}
      </div>
    </div>
  </section>;
}

export function FeaturesSection() {
  return <section className="sm-container el-section el-feature-section" aria-labelledby="features">
    <SectionHeading id="features" title="See how the platform works."
      description="Choose a workflow to see the tools you’d use and what they do."/>
    <PreviewTabs items={features} label="Explore features" className="el-feature-tabs el-feature-ref" bento>
      {feature => <SpotlightCard as="div" className="el-feature-panel" data-pointer>
        <div className="el-feature-story">
          <div className="en-feature-ref-intro">
            <div>
              <span className="en-feature-badge"><Sparkles size={14} aria-hidden="true"/> EduNex LMS</span>
              <h3>{feature.id === 'courses' ? <>Give every course a <em>clear path.</em></> : feature.title}</h3>
              <p>{feature.text}</p>
            </div>
            {feature.id === 'courses' && <img className="en-feature-panel-art" src={coursePanelArt} alt="" loading="lazy" decoding="async"/>}
          </div>
          <details className="en-feature-details" open><summary>Capabilities</summary>
            <ul className="el-capability-points">{feature.items.map(item => <li key={item}><Check size={17} aria-hidden="true"/>{item}</li>)}</ul>
          </details>
          {feature.to.startsWith('#') ? <a className="sm-text-link" href={feature.to}>Explore {feature.label.toLowerCase()} <ArrowRight size={16} aria-hidden="true"/></a>
            : <Link className="sm-text-link" to={feature.to}>Explore {feature.label.toLowerCase()} <ArrowRight size={16} aria-hidden="true"/></Link>}
        </div>
        <FeaturePreview feature={feature.id} reveal/>
      </SpotlightCard>}
    </PreviewTabs>
  </section>;
}

export function HowItWorks() {
  return <section className="el-section el-band" aria-labelledby="how-it-works">
    <div className="sm-container">
      <SectionHeading id="how-it-works" title="Get Your Online Academy Running in Three Simple Steps."
        description="See the path from today’s teaching tools to the planned academy experience."/>
      <ol className="el-steps">
        {steps.map(([Icon, title, text, to, action], index) => <li key={title} data-reveal>
          <span className="el-step-number">{index + 1}</span>
          <Icon size={24} aria-hidden="true"/><h3>{title}</h3><p>{text}</p>
          {to.startsWith('#') ? <a className="sm-text-link" href={to}>{action} <ArrowRight size={16} aria-hidden="true"/></a>
            : <Link className="sm-text-link" to={to}>{action} <ArrowRight size={16} aria-hidden="true"/></Link>}
        </li>)}
      </ol>
    </div>
  </section>;
}

function CreatorDemo() {
  const [topic, setTopic] = useState('');
  const [outline, setOutline] = useState('');
  const [error, setError] = useState('');
  const modules = [
    ['Foundations', 'Define the key terms', 'Identify a practical goal'],
    ['Core concepts', 'Study a worked example', 'Explain the main ideas'],
    ['Practice and review', 'Complete a guided project', 'Check understanding'],
  ];
  return <>
    <form className="el-ai-form" onSubmit={event => {
      event.preventDefault();
      const submitted = topic.trim();
      setError(submitted ? '' : 'Enter a course topic.');
      if (submitted) setOutline(submitted);
    }}>
      <label htmlFor="el-course-topic">Course topic</label>
      <div><input id="el-course-topic" value={topic} maxLength={80} required placeholder="e.g. Web design" onChange={e => { setTopic(e.target.value); setError(''); }}/>
        <button type="submit" className="sm-button sm-button-primary">Generate Preview</button></div>
      {error && <p role="alert">{error}</p>}
    </form>
    <div className="el-ai-preview el-outline-preview" aria-live="polite" data-has-result={Boolean(outline)}>
      {outline ? <FadeIn key={outline}>
        <h4>{outline}</h4>
        <ol>{modules.map(([module, first, second]) => <li key={module}><strong>{module}</strong><span>{first} · {second}</span></li>)}</ol>
      </FadeIn> : <p>Enter a topic to see how a course draft is organized into modules and lessons.</p>}
    </div>
  </>;
}

function tutorPreviewAnswer(question) {
  if (/\b(html|heading|headings|web page)\b/i.test(question)) return 'Use one main heading for the page topic, then use subheadings to group related ideas. Try outlining the sections before writing the paragraphs.';
  if (/\b(quiz|quizzes|assessment|assessments)\b/i.test(question)) return 'Review the lesson objective, attempt a practice question without notes, then revisit the part that was hardest to explain.';
  if (/\b(progress|completion|certificate)\b/i.test(question)) return 'Open My Learning to check which lessons are complete. Certificate eligibility follows the requirements of each course.';
  return 'The preview covers headings, quiz practice, and course progress. In the student workspace, the AI Tutor can use material from a course you’re enrolled in.';
}

const tutorExamples = [
  ['HTML headings', 'How should I use headings on a web page?'],
  ['Quiz practice', 'How should I prepare for a quiz?'],
  ['Course progress', 'Where can I check my course progress?'],
];

function TutorDemo() {
  const [question, setQuestion] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  function ask(value) {
    const submitted = value.trim();
    setError(submitted ? '' : 'Enter a question.');
    if (submitted) { setMessage(submitted); setQuestion(''); }
  }
  return <>
    <form className="el-ai-form" onSubmit={event => {
      event.preventDefault();
      ask(question);
    }}>
      <label htmlFor="el-tutor-question">Ask a sample question</label>
      <div><input id="el-tutor-question" value={question} maxLength={150} required placeholder="e.g. How do I use headings?" onChange={e => { setQuestion(e.target.value); setError(''); }}/>
        <button type="submit" className="sm-button sm-button-primary">Ask Preview</button></div>
      {error && <p role="alert">{error}</p>}
      <div className="el-tutor-examples" role="group" aria-label="Sample AI Tutor questions">
        {tutorExamples.map(([label, sample]) => <button type="button" key={label} aria-pressed={message === sample}
          aria-controls="el-tutor-preview" onClick={() => ask(sample)}>{label}</button>)}
      </div>
    </form>
    <div className="el-ai-preview el-chat-preview" id="el-tutor-preview" aria-live="polite" data-has-result={Boolean(message)}>
      {message ? <div className="el-panel-enter" key={message}>
        <p className="el-chat-user"><strong>You</strong>{message}</p>
        <p className="el-chat-answer"><strong>Demo response</strong><RevealWords step={21}>{tutorPreviewAnswer(message)}</RevealWords></p>
      </div> : <p>Ask about HTML headings, quiz practice, or how to check your progress.</p>}
    </div>
  </>;
}

export function AIFeaturesSection({ user }) {
  const instructorPath = user?.role === 'instructor' ? '/studio/ai-course' : '/features#ai';
  const studentPath = user?.role === 'student' ? '/tutor' : '/features#tutor';
  return <section className="el-section el-ai" aria-labelledby="ai-learning">
    <div className="sm-container">
      <SectionHeading id="ai-learning" title="Try the AI teaching and learning workflows."
        description="These public demos run in your browser with example content. The workspace tools use the configured AI providers."/>
      <div className="el-ai-grid">
        <article data-reveal data-pointer><div className="el-ai-title"><Sparkles size={24} aria-hidden="true"/><h3>AI Course Creator</h3></div>
          <CreatorDemo/>
          <Link className="sm-button sm-button-secondary" to={instructorPath}>Explore AI Course Creator <ArrowUpRight size={16} aria-hidden="true"/></Link>
        </article>
        <article data-reveal data-pointer><div className="el-ai-title"><MessagesSquare size={24} aria-hidden="true"/><h3>AI Tutor</h3></div>
          <TutorDemo/>
          <Link className="sm-button sm-button-secondary" to={studentPath}>Explore AI Tutor <ArrowUpRight size={16} aria-hidden="true"/></Link>
        </article>
      </div>
    </div>
  </section>;
}

export function LiveLearningSection({ user }) {
  const panels = [
    [CalendarDays, 'Schedule', 'Sample calendar', 'Tuesday · Review your course outline', 'The schedule and reminders stay in this browser. Integrated live classes are planned.'],
    [MessagesSquare, 'Messages', 'Sample course thread', 'Question about preparing for the next lesson', 'Instructor and student message previews stay on this device.'],
    [BookOpen, 'Resources', 'Sample course resources', 'Lesson reading, a reference link, and a quiz', 'Enrolled students can open eligible course materials and learning activities.'],
  ];
  const [active, setActive] = useState(0);
  const [PreviewIcon, , title, sample, detail] = panels[active];
  const canUseWorkspace = user?.role === 'student' || user?.role === 'instructor';
  const destination = [canUseWorkspace ? '/schedule' : '/features#live', canUseWorkspace ? '/messages' : '/features#live', '/explore'][active];
  const action = [canUseWorkspace ? 'Open schedule' : 'See scheduling details', canUseWorkspace ? 'Open messages' : 'See collaboration details', 'Browse courses'][active];
  return <section className="sm-container el-section el-live-layout" aria-labelledby="live-learning">
    <div>
      <SectionHeading id="live-learning" title="Keep learning connected between lessons."
        description="Use course resources and knowledge checks. Explore scheduling and communication in the browser preview."/>
      <Link className="sm-text-link" to="/features#live">See the live learning roadmap <ArrowRight size={17} aria-hidden="true"/></Link>
    </div>
    <div className="el-demo-window" data-reveal data-pointer>
      <div className="el-demo-bar"><strong>Course workspace</strong><span className="el-sample">Sample data</span></div>
      <div className="el-demo-options" role="group" aria-label="Collaboration previews">
        {panels.map(([Icon, label], index) => <button key={label} type="button" aria-pressed={active === index}
          aria-controls="collaboration-preview" onClick={() => setActive(index)}><Icon size={16} aria-hidden="true"/>{label}</button>)}
      </div>
      <div className="el-demo-content el-live-preview" id="collaboration-preview" aria-live="polite">
        <div className="el-panel-enter el-collaboration-panel" key={title}><span className="el-collaboration-icon el-row-icon" aria-hidden="true"><PreviewIcon size={23}/></span><p className="el-demo-meta">{title}</p><h4>{sample}</h4><p>{detail}</p></div>
        <Link className="sm-text-link" to={destination}>{action} <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
    </div>
  </section>;
}

export function PricingSection() {
  return <section className="el-section el-pricing" aria-labelledby="pricing">
    <div className="sm-container">
      <SectionHeading id="pricing" title="Subscription plans for instructors."
        description="Choose a billing duration and review the total in USD."/>
      <PricingPlans showPricingLink/>
    </div>
  </section>;
}

export function TestimonialsSection({ reviews, loading, error }) {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const card = useRef(null);
  const touchStart = useRef(null);
  const count = reviews.length;
  const index = count ? position % count : 0;
  const current = reviews[index];
  const rotating = count > 1 && playing && inView && !hovered && !focused && !reduced;

  useEffect(() => {
    const element = card.current;
    if (!element) return;
    if (!('IntersectionObserver' in window)) { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: .25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [count]);

  useEffect(() => {
    if (!rotating) return;
    const timer = setInterval(() => {
      if (!document.hidden) setPosition(previous => (previous + 1) % count);
    }, 6500);
    return () => clearInterval(timer);
  }, [count, rotating]);

  function advance(offset) {
    setPlaying(false);
    setPosition(previous => (previous + offset + count) % count);
  }

  return <section className="sm-container el-section el-testimonials" aria-labelledby="community">
    <SectionHeading id="community" title="What Our Learning Community Says."
      description="Student reviews from published EduNex courses."/>
    {current ? <div className="el-review-card" role="group" aria-roledescription="carousel" aria-label="Learning community feedback"
      ref={card} data-pointer onPointerEnter={event => setHovered(event.pointerType === 'mouse')} onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={event => {
        if (count < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        advance(event.key === 'ArrowRight' ? 1 : -1);
      }}
      onTouchStart={event => { touchStart.current = [event.touches[0].clientX, event.touches[0].clientY]; }}
      onTouchCancel={() => { touchStart.current = null; }}
      onTouchEnd={event => {
        if (!touchStart.current) return;
        const dx = event.changedTouches[0].clientX - touchStart.current[0];
        const dy = event.changedTouches[0].clientY - touchStart.current[1];
        touchStart.current = null;
        if (count > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) advance(dx < 0 ? 1 : -1);
      }}>
      <div className="el-review-stage" aria-live={rotating ? 'off' : 'polite'}>
        {reviews.map(({ _id, comment, name }, i) => <div className="el-review-slide" key={_id} data-active={i === index} aria-hidden={i !== index}>
          {count > 1 && <span className="sr-only">Review {i + 1} of {count}</span>}
          <blockquote>{comment}</blockquote>
          <div className="el-review-author"><span className="el-icon"><CircleUserRound size={24} aria-hidden="true"/></span>
            <div><strong>{name}</strong><small>Student review</small></div>
          </div>
        </div>)}
      </div>
      {count > 1 && <div className="el-review-controls">
        {!reduced && <button type="button" className="el-rotation-toggle" aria-label={playing ? 'Pause testimonial rotation' : 'Play testimonial rotation'}
          onClick={() => setPlaying(before => !before)}>
          {playing ? <Pause size={17} aria-hidden="true"/> : <Play size={17} aria-hidden="true"/>}
        </button>}
        <button type="button" aria-label="Previous testimonial" onClick={() => advance(-1)}><ArrowLeft size={19} aria-hidden="true"/></button>
        {reviews.map((review, i) => <button type="button" key={review._id} aria-label={'Show testimonial ' + (i + 1)}
          aria-pressed={i === index} onClick={() => { setPosition(i); setPlaying(false); }}>{i + 1}</button>)}
        <button type="button" aria-label="Next testimonial" onClick={() => advance(1)}><ArrowRight size={19} aria-hidden="true"/></button>
      </div>}
    </div> : <div className="el-review-card el-review-empty">
      <span className="el-row-icon"><MessagesSquare size={22} aria-hidden="true"/></span>
      <p role="status">{loading ? 'Loading published reviews…' : error ? 'Published reviews are temporarily unavailable.' : 'No student reviews are featured here yet.'}</p>
      <Link className="sm-text-link" to="/explore">Explore the course catalog <ArrowRight size={16} aria-hidden="true"/></Link>
    </div>}
  </section>;
}

export function LandingFaq() {
  return <section className="sm-container el-section el-faq" aria-labelledby="faq">
    <div><SectionHeading id="faq" title="Frequently Asked Questions."/>
      <Link className="sm-text-link" to="/features#organizations">See planned academy features <ArrowRight size={17} aria-hidden="true"/></Link>
    </div>
    <div className="el-faq-list">
      {faq.map(([question, answer]) => <details key={question} name="edunex-faq">
        <summary>{question}<span className="el-faq-sign" aria-hidden="true"><Plus size={18}/><Minus size={18}/></span></summary>
        <div className="el-faq-answer"><p>{answer}</p></div>
      </details>)}
    </div>
  </section>;
}
