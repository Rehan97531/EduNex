import { useId, useRef, useState } from 'react';
import {
  Activity, ArrowRight, BookOpen, CalendarDays, Check, ClipboardCheck, CodeXml,
  GraduationCap, Layers3, MessageCircle, ShieldCheck, Sparkles, Users,
} from 'lucide-react';
import { revealWorkspaceItem, useStaggeredReveal } from './LandingMotion';

import courseArt from '../../../assets/features/reference-courses.webp';
import studentArt from '../../../assets/features/reference-students.webp';
import liveArt from '../../../assets/features/reference-live.webp';
import aiArt from '../../../assets/features/reference-ai.webp';
import progressArt from '../../../assets/features/reference-progress.webp';
import communicationArt from '../../../assets/features/communication.webp';

const featureArt = {
  courses: courseArt, students: studentArt, live: liveArt, ai: aiArt,
  progress: progressArt, communication: communicationArt,
};

export function PreviewTabs({ items, label, initial = 0, className = '', bento = false, children }) {
  const [selected, setSelected] = useState(initial);
  const refs = useRef([]);
  const id = useId();

  function move(event) {
    const next = {
      ArrowRight: (selected + 1) % items.length,
      ArrowLeft: (selected + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (typeof next !== 'number') return;
    event.preventDefault();
    setSelected(next);
    refs.current[next]?.focus();
  }

  return <div className={className}>
    <div className="el-product-tabs" data-motion-stagger={bento ? '' : undefined} role="tablist" aria-label={label} onKeyDown={move}>
      {items.map(({ id: name, label: title, cardText, icon: Icon }, index) => <button type="button" role="tab" key={name}
        id={id + '-tab-' + name} aria-controls={id + '-panel-' + name} aria-selected={index === selected} aria-label={bento ? title : undefined}
        data-pointer={bento ? '' : undefined} data-feature-art={bento && featureArt[name] ? '' : undefined} tabIndex={index === selected ? 0 : -1}
        ref={node => { refs.current[index] = node; }} onClick={() => setSelected(index)}>
        {bento && featureArt[name] ? <>
          <span className="en-ref-card-media"><img className="el-feature-card-image" src={featureArt[name]} alt="" loading="lazy" decoding="async"/></span>
          <span className="en-ref-card-caption">
            <span className="en-ref-card-icon"><Icon aria-hidden="true"/></span>
            <span className="en-ref-card-text"><strong className="el-feature-card-title">{title}</strong><small>{cardText}</small></span>
            <span className="en-ref-card-arrow" aria-hidden="true"><ArrowRight/></span>
          </span>
        </> : <><Icon size={17} aria-hidden="true"/>{title}</>}
      </button>)}
    </div>
    {items.map((item, index) => <div key={item.id} role="tabpanel" hidden={index !== selected}
      id={id + '-panel-' + item.id} aria-labelledby={id + '-tab-' + item.id}>
      {index === selected && <div className="el-panel-enter">{children(item)}</div>}
    </div>)}
  </div>;
}

export function PreviewWindow({ title, icon: Icon = GraduationCap, children, className = '' }) {
  return <div className={'el-product-window ' + className}>
    <div className="el-product-window-bar">
      <span className="el-window-name"><Icon size={17} aria-hidden="true"/>{title}</span>
      <span className="el-sample">Illustrative preview</span>
    </div>
    {children}
  </div>;
}

export function PreviewProgress({ label, value, detail, animateValue = false }) {
  return <div className="el-preview-progress">
    <div><span>{label}</span><strong>{animateValue && !detail ? <>
      <span className="sr-only">{value}%</span>
      <span className="el-workspace-counter" data-workspace-value={value} aria-hidden="true">{value}%</span>
    </> : detail ?? value + '%'}</strong></div>
    <div className="el-progress-track" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuetext={detail}>
      <i style={{ width: value + '%' }} aria-hidden="true"/>
    </div>
  </div>;
}

export function PreviewRows({ rows, icon: Icon = BookOpen, listRef }) {
  return <ul className="el-preview-rows" ref={listRef}>
    {rows.map(([name, detail]) => <li key={name}>
      <span className="el-row-icon"><Icon size={16} aria-hidden="true"/></span>
      <strong>{name}</strong><small>{detail}</small>
    </li>)}
  </ul>;
}

const timeline = [
  ['Course review', 'Intro to web development'],
  ['Assignment feedback', 'Responsive layout project'],
];

export function InstructorHeroPreview() {
  return <div className="el-hero-product" data-pointer>
    <div className="el-depth-plane">
    <PreviewWindow title="EduNex / Instructor Studio" className="el-hero-preview">
      <div className="el-hero-dashboard">
        <aside className="el-hero-rail" aria-hidden="true">
          <span><Layers3 size={15}/> Overview</span>
          <span><BookOpen size={15}/> Courses</span>
          <span><Users size={15}/> Students</span>
          <span><ClipboardCheck size={15}/> Assignments</span>
          <span><Activity size={15}/> Analytics</span>
        </aside>
        <div className="el-hero-dashboard-body">
          <div className="el-dashboard-heading"><h2>Teaching workspace</h2><p>Courses, learners, and activity in one view.</p></div>
          <div className="el-hero-course-grid">
            <div className="el-hero-course el-hero-course-blue"><CodeXml size={23} aria-hidden="true"/><strong>Web foundations</strong><small>Course overview</small></div>
            <div className="el-hero-course el-hero-course-teal"><Layers3 size={23} aria-hidden="true"/><strong>Design lab</strong><small>Course draft</small></div>
          </div>
          <div className="el-hero-analytics">
            <div><strong>Learning analytics</strong><PreviewProgress label="Web foundations" value={72}/></div>
            <div className="el-hero-bars" aria-hidden="true">{[24, 44, 35, 60, 49, 72, 65].map(height =>
              <i key={height} style={{ '--bar-height': height + '%' }}/>
            )}</div>
          </div>
          <div className="el-hero-activity">
            <strong>Recent activity</strong>
            <PreviewRows rows={timeline} icon={Activity}/>
          </div>
        </div>
      </div>
    </PreviewWindow>
    </div>
    <div className="el-floating-card el-floating-schedule">
      <span className="el-row-icon"><CalendarDays size={17} aria-hidden="true"/></span>
      <div><strong>Upcoming session</strong><small>Browser calendar preview</small></div>
    </div>
    <div className="el-floating-card el-floating-progress">
      <span className="el-row-icon"><Check size={17} aria-hidden="true"/></span>
      <div><strong>Lesson completed</strong><small>Sample learning activity</small></div>
    </div>
  </div>;
}

const dashboardViews = {
  instructor: {
    title: 'Instructor Studio', icon: BookOpen,
    sections: [
      { label: 'Courses', heading: 'Course outline', type: 'outline', icon: BookOpen },
      { label: 'Students', heading: 'Course roster', rows: [['Learner A', 'Enrolled'], ['Learner B', 'Course complete']], icon: Users },
      { label: 'Assignments', heading: 'Assignments', rows: [['Responsive layout project', 'Browser preview'], ['HTML practice', 'Feedback draft']], icon: ClipboardCheck },
      { label: 'Classes', heading: 'Course schedule', rows: [['Course outline review', 'Calendar preview'], ['Integrated live classes', 'Planned']], icon: CalendarDays },
      { label: 'Analytics', heading: 'Learning activity', type: 'analytics', icon: Activity },
    ],
  },
  student: {
    title: 'Student workspace', icon: GraduationCap,
    sections: [
      { label: 'My courses', heading: 'Continue learning', type: 'lesson', icon: BookOpen },
      { label: 'Progress', heading: 'Learning progress', type: 'analytics', icon: Activity },
      { label: 'AI Tutor', heading: 'Course-aware help', rows: [['AI Tutor', 'Course access required'], ['Lesson explanations', 'Opens in workspace']], icon: Sparkles },
      { label: 'Classes', heading: 'Upcoming schedule', rows: [['Course outline review', 'Calendar preview'], ['Integrated live classes', 'Planned']], icon: CalendarDays },
      { label: 'Assignments', heading: 'My assignments', rows: [['Build a responsive page', 'Browser preview'], ['Lesson checkpoint', 'Quiz']], icon: ClipboardCheck },
    ],
  },
  admin: {
    title: 'Admin workspace', icon: ShieldCheck,
    sections: [
      { label: 'Overview', heading: 'Course review queue', rows: [['Web foundations', 'Awaiting review'], ['Design lab', 'Draft']], icon: Activity },
      { label: 'Instructors', heading: 'Instructor management', rows: [['Instructor role', 'Assigned course access'], ['Publishing review', 'Admin approval']], icon: GraduationCap },
      { label: 'Subscriptions', heading: 'Subscription overview', rows: [['Academy billing', 'Planned'], ['Course orders', 'Existing workflow']], icon: Layers3 },
      { label: 'Users', heading: 'User management', rows: [['Student', 'Enrolled course access'], ['Instructor', 'Assigned course access']], icon: Users },
    ],
  },
};

const courseModules = [
  ['HTML essentials', ['How a web page is structured', 'Headings and content', 'Check your understanding']],
  ['Build a page', ['Plan your page', 'Add links and images', 'Review your first page']],
];

function OutlinePreview() {
  const [module, setModule] = useState(0);
  const lessons = useRef(null);
  useStaggeredReveal(lessons, courseModules[module][0], ':scope > li', revealWorkspaceItem);
  return <>
    <div className="el-mini-switch" role="group" aria-label="Sample course modules">
      {courseModules.map(([label], index) => <button type="button" key={label} aria-pressed={index === module} onClick={() => setModule(index)}>{label}</button>)}
    </div>
    <PreviewRows listRef={lessons} rows={courseModules[module][1].map((lesson, index) => [lesson, index === 2 ? 'Checkpoint' : 'Lesson'])}/>
  </>;
}

function LessonPreview() {
  const [open, setOpen] = useState(false);
  const lessonId = useId();
  return <>
    <PreviewProgress label="Web foundations" value={40} detail="2 of 5 lessons"/>
    <button type="button" className="sm-text-link el-inline-button" aria-expanded={open} aria-controls={lessonId} onClick={() => setOpen(before => !before)}>
      {open ? 'Close sample lesson' : 'Open sample lesson'} <ArrowRight size={15} aria-hidden="true"/>
    </button>
    <p className="el-sample-lesson" id={lessonId} hidden={!open}>Use a heading for the main topic and a paragraph for the explanation. A clear structure makes the page easier to read and navigate.</p>
  </>;
}

export function DashboardPreview({ role }) {
  const view = dashboardViews[role];
  const [selected, setSelected] = useState(0);
  const section = view.sections[selected];
  const work = useRef(null);
  const animateWorkspace = role === 'instructor' || role === 'student';
  const elements = section.type === 'outline' ? ':scope > h4' : ':scope > h4, .el-preview-rows > li, .el-preview-progress';
  useStaggeredReveal(work, section.heading, elements, animateWorkspace ? revealWorkspaceItem : undefined);

  return <div className="el-role-stage" data-preview-role={role} data-workspace-motion={animateWorkspace ? '' : undefined} data-pointer><div className="el-depth-plane"><PreviewWindow title={view.title} icon={view.icon}>
    <div className="el-role-dashboard">
      <div className="el-role-workspace-nav" role="group" aria-label={view.title + ' preview tools'}>
        {view.sections.map(({ label, icon: Icon }, index) => <button key={label} type="button"
          aria-pressed={selected === index} onClick={() => setSelected(index)}><Icon size={16} aria-hidden="true"/>{label}</button>)}
      </div>
      <div className="el-role-dashboard-work el-panel-enter" ref={work} key={section.heading}>
        <h4>{section.heading}</h4>
        {section.type === 'outline' ? <OutlinePreview/> : section.type === 'lesson' ? <LessonPreview/> :
          section.type === 'analytics' ? <div className="el-preview-progress-list">
            <PreviewProgress label="Web foundations" value={72} animateValue/><PreviewProgress label="Design lab" value={44} animateValue/>
          </div> : <PreviewRows rows={section.rows} icon={section.icon}/>}
      </div>
    </div>
  </PreviewWindow></div></div>;
}

const featureViews = {
  courses: { icon: BookOpen, title: 'Course curriculum', rows: [['Foundations', 'Section'], ['Build a practice project', 'Lesson'], ['Final knowledge check', 'Quiz']] },
  students: { icon: Users, title: 'Enrolled students', rows: [['Learner A', 'Course active'], ['Learner B', 'Course complete'], ['Learner C', 'Recently enrolled']] },
  live: { icon: CalendarDays, title: 'Course calendar', rows: [['Course outline review', 'Browser calendar'], ['Project planning', 'Browser calendar'], ['Integrated live rooms', 'Planned']] },
  ai: { icon: Sparkles, title: 'AI-assisted course draft', rows: [['Learning objectives', 'Suggested'], ['Core concepts', 'Suggested'], ['Practice and feedback', 'Review before use']] },
  progress: { icon: Activity, title: 'Learning progress' },
  communication: { icon: MessageCircle, title: 'Course messages', rows: [['Project question', 'Browser preview'], ['Draft instructor reply', 'Saved on device'], ['Resource discussion', 'Course materials']] },
};

export function FeaturePreview({ feature, reveal = false }) {
  const view = featureViews[feature];
  const screen = useRef(null);
  useStaggeredReveal(screen, reveal ? feature : null, '.el-feature-screen-title, .el-preview-rows > li, .el-preview-progress');
  return <PreviewWindow title={view.title} icon={view.icon} className="el-feature-preview-window">
    <div className={'el-feature-screen el-feature-screen-' + feature} ref={screen}>
      <div className="el-feature-screen-title"><view.icon size={26} aria-hidden="true"/><strong>{view.title}</strong></div>
      {view.rows ? <PreviewRows rows={view.rows} icon={view.icon}/> : <div className="el-preview-progress-list">
        <PreviewProgress label="Web foundations" value={72}/><PreviewProgress label="Design lab" value={44}/><PreviewProgress label="Project planning" value={86}/>
      </div>}
    </div>
  </PreviewWindow>;
}
