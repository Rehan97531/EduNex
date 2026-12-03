import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Award, BookOpen, Code2, Database, GraduationCap, Layers3, MonitorPlay, Search, Sparkles, Terminal, UsersRound } from 'lucide-react';
import { AnimatedButton, FloatingElement } from '../../components/motion/Motion';
import { Empty, Loading } from '../../common';
import { previewCategories } from '../../data/catalogPreviews';
import { InstructorCards } from './InstructorProfile';
import { InfiniteMarquee } from './saas/InfiniteMarquee';
import { useLoad } from '../../hooks/useRequest';
import hubHero from '../../assets/marketplace-learning.jpg';
import backendCover from '../../assets/categories/backend.jpg';
import businessCover from '../../assets/categories/business-category.jpg';
import databaseCover from '../../assets/categories/database.jpg';
import frontendCover from '../../assets/categories/frontend.jpg';
import languageCover from '../../assets/categories/language-course.jpg';
import programmingCover from '../../assets/categories/programming.jpg';
import webDevelopmentCover from '../../assets/categories/web-development.jpg';
import './learning-hub.css';

const benefits = [
  [MonitorPlay, 'Learn by doing', 'Follow focused lessons, then apply what you learned in hands-on projects.'],
  [Sparkles, 'Get help when you need it', 'Ask the AI Tutor to explain a concept and find references in your course.'],
  [Award, 'Show what you’ve learned', 'Finish eligible courses to earn certificates people can verify.'],
];
const categories = { Frontend: Code2, Backend: Terminal, Database };
const categoryDetails = new Map([
  ['backend', {cover: backendCover, description: 'Build the server side of web applications with Node.js and Express. Learn how routes, APIs, and application logic fit together.'}],
  ['business', {cover: businessCover, description: 'Explore how businesses make decisions, organize their work, and turn an idea into a plan they can act on.'}],
  ['database', {cover: databaseCover, description: 'Learn how to model, store, and query application data with MongoDB, from your first document to more structured collections.'}],
  ['frontend', {cover: frontendCover, description: 'Build responsive interfaces with HTML, CSS, JavaScript, and React that feel natural to use on any screen.'}],
  ['language course', {cover: languageCover, description: 'Build confidence in everyday communication through vocabulary, listening, and speaking practice.'}],
  ['programming', {cover: programmingCover, description: 'Learn to break problems into steps, write clear code, and test your solutions as you build your programming skills.'}],
  ['web development', {cover: webDevelopmentCover, description: 'Learn how the browser, server, and data layer work together to turn an idea into a working website.'}],
]);
const questions = [
  ['Can I start for free?', 'Yes. Use the Free filter in the catalog, create a student account, and enroll in any free course.'],
  ['Do I need programming experience?', 'The initial catalog is beginner-friendly. Each course lists its prerequisites so you can choose a comfortable starting point.'],
  ['What can the AI Tutor see?', 'The tutor uses course materials you’re authorized to access. It references relevant lessons and may pause while a quiz is active.'],
  ['How do certificates work?', 'Complete a course’s required lessons and assessments to unlock its certificate. Each certificate has a public verification code.'],
];
function Heading({ eyebrow, title, children }) {
  return <div className="landing-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2></div>{children}</div>;
}
function CategoryRail({ catalog }) {
  const { data, error, pending } = useLoad('/catalog/categories', { retainOnNetworkError: true });
  const id = useId();
  const fallback = (catalog?.categories || []).map(name => ({ name }));
  const showingPreviews = !data?.length && !fallback.length && catalog?.total === 0;
  const cards = data?.length ? data : fallback.length ? fallback : showingPreviews ? previewCategories : [];
  const card = ({ name, description, image, artKey }, index, copy = false) => {
    const Icon = categories[name] || Layers3;
    const defaults = categoryDetails.get(artKey || name.trim().toLowerCase());
    const cover = image || defaults?.cover;
    const summary = description || defaults?.description || 'Explore the published courses in ' + name + ' and find one that fits your learning goals.';
    const titleId = copy ? undefined : id + '-title-' + index;
    const descriptionId = copy ? undefined : id + '-description-' + index;
    return <li key={name}><Link className="surface category-tile category-rail-tile" tabIndex={copy ? -1 : undefined}
      to={'/explore?category=' + encodeURIComponent(name)} aria-labelledby={titleId} aria-describedby={descriptionId}>
      <span className="category-rail-cover">
        <span className="category-rail-image" aria-hidden="true">
          {cover ? <img src={cover} alt="" width="704" height="396" loading="lazy" decoding="async"/> :
            <span className="mini-icon"><Icon size={24}/></span>}
        </span>
        <span className="category-rail-description" id={descriptionId}>{summary}</span>
      </span>
      <span className="category-rail-copy"><strong id={titleId}>{name}</strong><span>Browse courses</span></span>
    </Link></li>;
  };
  return <section className="landing-section" id="course-categories">
    <Heading title="Explore by category"/>
    {showingPreviews && <p>Sample categories. Courses will appear as they are published.</p>}
    {cards.length > 0 ? <InfiniteMarquee label="Course categories" direction="left" seconds={28} className="learning-category-marquee"
      showControls={false} copyChildren={cards.map((item, index) => card(item, index, true))}>
      {cards.map((item, index) => card(item, index))}
    </InfiniteMarquee> : pending ? <Loading /> :
      error ? <Loading error={error} /> : <Empty>Course categories will appear as courses are published.</Empty>}
  </section>;
}

function Hero({ directory, catalog }) {
  const course = catalog?.items?.[0];
  const instructor = directory?.items?.[0];
  return <header className="hub-masthead">
    <div className="hub-hero">
      <div className="hub-hero-copy">
        <p className="hub-hero-kicker"><span/> EduNex Learning Hub</p>
        <h1><span>Learn from</span><span>people who <em>build.</em></span></h1>
        <p className="hub-hero-intro">Meet instructors, preview real lessons, and build practical skills at your own pace.</p>
        <div className="hub-hero-actions row-actions">
          <AnimatedButton as="a" className="button primary" href="#instructors">Explore Instructors <ArrowDown size={17} aria-hidden="true"/></AnimatedButton>
          <AnimatedButton as={Link} className="button subtle" to="/explore">Explore Courses <ArrowRight size={17} aria-hidden="true"/></AnimatedButton>
        </div>
      </div>
      <div className="hub-hero-visual">
        <img className="hub-hero-photo" src={hubHero} alt="Two learners working together on a web design project" width="1280" height="800" fetchPriority="high"/>
        {course && <FloatingElement className="hub-hero-feature hub-hero-course"><Link to={'/courses/' + encodeURIComponent(course._id)}>
          <span className="mini-icon"><BookOpen size={18} aria-hidden="true"/></span><span><small>In the course catalog</small><strong>{course.title}</strong></span><ArrowUpRight size={16} aria-hidden="true"/>
        </Link></FloatingElement>}
        {instructor && <FloatingElement className="hub-hero-feature hub-hero-instructor"><Link to={'/instructors/' + encodeURIComponent(instructor.id)}>
          <span className="mini-icon"><GraduationCap size={18} aria-hidden="true"/></span><span><small>Meet an instructor</small><strong>{instructor.name}</strong></span><ArrowUpRight size={16} aria-hidden="true"/>
        </Link></FloatingElement>}
      </div>
    </div>
  </header>;
}


// Snapshot from the local demo catalog. Live totals come from the catalog statistics endpoint.
const demoActivity = { learners: 8, certificates: 2 };

export function Landing() {
  const courses = useLoad('/catalog');
  const stats = useLoad('/catalog-stats');
  const directory = useLoad('/instructors');
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  return <>
    <Hero directory={directory.data} catalog={courses.data}/>
    <div className="landing-strip">
      <form className="searchbox landing-search" role="search" onSubmit={e => { e.preventDefault(); navigate('/explore' + (search.trim() ? '?q=' + encodeURIComponent(search.trim()) : '')); }}><Search size={20}/><input aria-label="Search courses and skills" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search React, Node.js, MongoDB…" maxLength={100}/><button className="button primary" type="submit">Search</button></form>
      {stats.data && <div className="landing-stat-groups">
        <div className="landing-stats"><span><strong>{stats.data.courses}</strong> Published courses</span><span><strong>{stats.data.learners}</strong> Live enrolled learners</span><span><strong>{stats.data.certificates}</strong> Live certificates earned</span></div>
        <p className="landing-demo-stats"><strong>Demo snapshot</strong> <span>{demoActivity.learners} enrolled learners · {demoActivity.certificates} certificates earned</span></p>
      </div>}
    </div>
    <section className="landing-section" id="instructors"><Heading title="Explore Our Instructors"/>
      <InstructorCards preview/>
    </section>
    <CategoryRail catalog={courses.data}/>
    <section className="landing-section"><Heading title="Why choose EduNex?"/><div className="category-grid">{benefits.map(([Icon, title, text]) => <article className="surface category-tile" key={title}><span className="mini-icon"><Icon size={21}/></span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
    <section className="landing-section landing-band"><div><h2>How it works</h2><ol><li>Choose a free or paid course from the catalog.</li><li>Work through the curriculum and practice what you learn.</li><li>Complete assessments and earn an eligible certificate.</li></ol></div><div><h2>Teach on EduNex</h2><Link className="button subtle" to="/teach"><UsersRound size={17}/> Become an instructor</Link></div></section>
    {stats.data?.certificates>0 && <section className="landing-section landing-band"><div><h2>Student achievements</h2><p>{stats.data.certificates} eligible course certificates earned.</p></div><Link className="button subtle fit" to="/certificates">Verify a certificate</Link></section>}
    <section className="landing-section"><Heading title="What learners say"/>{stats.data?.quotes?.length ? <div className="category-grid">{stats.data.quotes.map(review => <figure className="surface category-tile" key={review._id}><blockquote>{review.comment}</blockquote><figcaption>{review.name}</figcaption></figure>)}</div> : <p>Featured student reviews will appear here as learners share their experiences.</p>}</section>
    <section className="landing-section"><Heading title="Choose how you learn"/><div className="split">{[['Learn for free', 'Start with open-enrollment courses and work at your own pace.', 'free'], ['Premium courses', 'Purchase individual courses and continue learning in the same workspace.', 'paid']].map(([title, text, price]) => <div key={price} className="surface category-tile plan"><h3>{title}</h3><p>{text}</p><Link className={'button ' + (price === 'free' ? 'primary' : 'subtle')} to={'/explore?price=' + price}>Browse {price} courses</Link></div>)}</div></section>
    <section className="landing-section faq-section"><Heading title="Frequently asked questions"/>{questions.map(([question, answer]) => <details key={question}><summary>{question}<span>+</span></summary><p>{answer}</p></details>)}</section>
  </>;
}
