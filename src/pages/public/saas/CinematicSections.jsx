import {
  Activity, ArrowDown, ArrowRight, BookOpen, CalendarDays,
  Sparkles, Users, Video,
} from 'lucide-react';
import { DashboardPreview, FeaturePreview, PreviewProgress, PreviewWindow } from './ProductPreviews';
import { InfiniteMarquee } from './InfiniteMarquee';
import { CinematicProductShowcase } from './CinematicProductShowcase';
import instructorScreen from '../../../assets/cinematic/instructor.webp';
import studentScreen from '../../../assets/cinematic/student.webp';

const screens = [
  { source: instructorScreen, width: 680, height: 304, alt: 'EduNex course editor showing modules, lessons, and a knowledge check.' },
  { source: studentScreen, width: 680, height: 304, alt: 'EduNex My Learning preview showing the next lesson and course completion.' },
];

function ScreenImage({ screen }) {
  return <img src={screen.source} width={screen.width} height={screen.height}
    alt={screen.alt} decoding="async"/>;
}

function ClassroomConcept() {
  return <PreviewWindow title="Classroom concept" icon={Video}>
    <div className="el-cine-panel">
      <h4><span className="el-cine-planned">Planned</span> Integrated live classes</h4>
      <div className="el-cine-classroom">
        {[[ 'Instructor', 'Lesson walkthrough', BookOpen ], [ 'Learner', 'Question for the group', Users ]].map(([role, activity, Icon]) =>
          <div className="el-cine-participant" key={role}><Icon size={20} aria-hidden="true"/><strong>{role}</strong><small>{activity}</small></div>)}
      </div>
      <p className="el-cine-chat-line"><CalendarDays size={16} aria-hidden="true"/> Today’s schedule preview saves reminders in your browser.</p>
    </div>
  </PreviewWindow>;
}

function TutorPreview() {
  return <PreviewWindow title="AI Tutor" icon={Sparkles}>
    <div className="el-cine-panel">
      <p className="el-cine-chat-line"><strong>Student</strong>How do I structure a web page?</p>
      <p className="el-cine-chat-line"><strong>Demo response</strong>Use one main heading for the topic and subheadings to group related ideas.</p>
      <p className="el-cine-chat-line"><strong>Related lesson</strong>Headings and content</p>
    </div>
  </PreviewWindow>;
}

function AnalyticsPreview() {
  return <PreviewWindow title="Learning analytics" icon={Activity}>
    <div className="el-cine-panel">
      <h4>Course completion · sample</h4>
      <div className="el-cine-bars" aria-hidden="true">{[26, 42, 37, 60, 54, 76, 68, 83].map(value =>
        <i key={value} style={{ '--cine-bar': value + '%' }}/>)}</div>
      <PreviewProgress label="Web foundations" value={72}/>
      <PreviewProgress label="Design lab" value={44}/>
    </div>
  </PreviewWindow>;
}

const gallery = [
  ['Instructor dashboard', 'See your assigned courses, their outlines, and available teaching tools.', () => <ScreenImage screen={screens[0]}/>],
  ['Student dashboard', 'See your recorded progress and next lesson.', () => <ScreenImage screen={screens[1]}/>],
  ['Course creation', 'Organize modules, lessons, and knowledge checks.', () => <FeaturePreview feature="courses"/>],
  ['Live classroom concept', 'A preview of a planned experience.', ClassroomConcept],
  ['AI Tutor', 'See an example of a course question and a suggested lesson.', TutorPreview],
  ['Learning analytics', 'Follow recorded course progress.', AnalyticsPreview],
];

function InstructorMotionPreview() { return <DashboardPreview role="instructor"/>; }
function StudentMotionPreview() { return <DashboardPreview role="student"/>; }

const productViews = gallery.map(([title, , Preview], index) => ({
  title,
  Preview: [InstructorMotionPreview, StudentMotionPreview][index] ?? Preview,
}));

export function CinematicGallery() {
  return <section className="el-cine-section el-cine-gallery" id="showcase-gallery" tabIndex={-1} aria-labelledby="showcase-gallery-title">
    <div className="el-cine-stage">
      <div className="el-cine-light" aria-hidden="true"/>
      <div className="el-cine-aura" aria-hidden="true"/>
      <div className="sm-container el-cine-inner">
        <header className="el-cine-header">
          <div><h2 id="showcase-gallery-title">Explore EduNex in motion.</h2><p>Six previews of the tools instructors and learners use.</p></div>
          <div className="el-cine-header-links">
            <a className="el-cine-skip" href="#ai-learning">Try AI Tutor <ArrowRight size={16} aria-hidden="true"/></a>
            <a className="el-cine-skip" href="#solutions">Skip to interactive workspaces <ArrowDown size={16} aria-hidden="true"/></a>
          </div>
        </header>
        <InfiniteMarquee label="Product previews" direction="right" seconds={26} className="en-product-marquee" showControls={false}>
        {gallery.map(([title, description, Example]) => <li className="el-cine-card" key={title}>
          <div className="el-cine-card-screen"><Example/></div>
          <div className="el-cine-card-label"><h3>{title}</h3><p>{description}</p></div>
        </li>)}

        </InfiniteMarquee>
        <CinematicProductShowcase views={productViews}/>
      </div>
    </div>
  </section>;
}
