import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatedButton, FloatingElement } from '../../../components/motion/Motion';
import { ArrowRight, ArrowUpRight, BookOpen, GraduationCap, Play, ShieldCheck } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { useLoad } from '../../../hooks/useRequest';
import { dashboardFor } from '../../../utils/routes';
import {
  AIFeaturesSection, FeaturesSection, HowItWorks, LandingFaq, LiveLearningSection,
  PricingSection, TestimonialsSection, TrustSection,
} from './AcademySections';
import { DashboardPreview, InstructorHeroPreview, PreviewTabs } from './ProductPreviews';
import { RevealWords, useLandingMotion } from './LandingMotion';
import './saas-landing.css';
import { CinematicGallery } from './CinematicSections';
import { ProductStory } from './ProductStory';
import { useCinematicMotion } from './useCinematicMotion';
import './saas-motion.css';
import './saas-cinematic.css';

const roles = [
  {
    id: 'instructor', label: 'Instructor', icon: BookOpen,
    title: 'From course outline to learner outcomes.',
    description: 'Structure lessons, follow your roster, and review activity from Instructor Studio.',
    to: '/features#instructors', action: 'See instructor tools',
  },
  {
    id: 'student', label: 'Student', icon: GraduationCap,
    title: 'Know what to learn next.',
    description: 'Resume a lesson, see your progress, and get course-aware help when you need it.',
    to: '/explore', action: 'Browse the course catalog',
  },
  {
    id: 'admin', label: 'Admin', icon: ShieldCheck,
    title: 'Keep the learning platform running.',
    description: 'Review publishing activity and manage users through the existing admin workspace.',
    to: '/features', action: 'See platform capabilities',
  },
];

function UserExperienceSection({ user }) {
  return <section id="product-tour" className="el-section el-tour" aria-labelledby="solutions">
    <div className="sm-container">
      <header className="el-section-heading">
        <h2 id="solutions" tabIndex={-1}>A workspace for every role.</h2>
        <p>Choose a role and open its tools in the preview.</p>
      </header>
      <PreviewTabs items={roles} label="Workspace roles" className="el-workspace-tabs">
        {role => <div className="el-role-showcase">
          <div className="el-role-story">
            <h3>{role.title}</h3><p>{role.description}</p>
            <Link className="sm-text-link" to={user?.role === role.id ? dashboardFor(role.id) : role.to}>
              {user?.role === role.id ? 'Open your workspace' : role.action} <ArrowUpRight size={17} aria-hidden="true"/>
            </Link>
          </div>
          <DashboardPreview role={role.id}/>
        </div>}
      </PreviewTabs>
    </div>
  </section>;
}

export function SaasLanding() {
  const { user } = useApp();
  const workspace = user ? dashboardFor(user.role) : '/login';
  const catalog = useLoad('/catalog-stats');
  const reviews = Array.isArray(catalog.data?.quotes) ? catalog.data.quotes.filter(quote =>
    typeof quote?.name === 'string' && quote.name.trim() &&
    typeof quote.comment === 'string' && quote.comment.trim()) : [];
  const landing = useRef(null);

  useCinematicMotion(landing);
  useLandingMotion(landing);

  return <div className="el-landing" ref={landing}>
    <section className="el-hero-band" aria-labelledby="home" data-pointer>
      <div className="el-cine-hero-light" aria-hidden="true"/>
      <div className="el-hero-dot-field" aria-hidden="true"/>
      <div className="en-aurora" aria-hidden="true"/>
      <div className="sm-container el-hero">
        <div className="el-hero-copy">
          <h1 id="home" tabIndex={-1}><span><RevealWords masked>Build Your Academy.</RevealWords></span> <em><RevealWords masked offset={3}>Inspire Every Learner.</RevealWords></em> <span><RevealWords masked offset={6}>Grow Without Limits.</RevealWords></span></h1>
          <p>Everything you need to create courses, manage students, deliver learning experiences and grow your online academy — powered by smarter technology.</p>
          <div className="sm-actions">
            <AnimatedButton as={Link} className="sm-button sm-button-primary" to="/teach" aria-describedby="el-academy-note"><span className="el-cine-magnet">Start Your Academy <FloatingElement><ArrowUpRight size={18} aria-hidden="true"/></FloatingElement></span></AnimatedButton>
            <a className="sm-button sm-button-secondary" href="#product-story"><span className="el-cine-magnet"><Play size={17} aria-hidden="true"/> Explore the Platform</span></a>
          </div>
          <a className="sm-text-link el-cine-jump" href="#product-story">Watch the product story <ArrowRight size={16} aria-hidden="true"/></a>
          <p className="el-availability" id="el-academy-note">Explore the teaching workspace today. Independent academies and integrated live classes are planned.</p>
        </div>
        <InstructorHeroPreview/>
      </div>
    </section>
    <ProductStory/>
    <CinematicGallery/>
    <TrustSection catalog={catalog} hasReviews={reviews.length > 0}/>
    <FeaturesSection/>
    <HowItWorks/>
    <UserExperienceSection user={user}/>
    <AIFeaturesSection user={user}/>
    <LiveLearningSection user={user}/>
    <PricingSection/>
    <TestimonialsSection reviews={reviews} loading={!catalog.data && !catalog.error} error={catalog.error}/>
    <LandingFaq/>
    <section className="sm-container el-closing" aria-labelledby="el-closing-heading" data-reveal data-pointer>
      <div>
        <h2 id="el-closing-heading">What will you teach next?</h2>
        <p>Explore the tools you can use to build courses and support learners today.</p>
        <Link className="sm-text-link" to={workspace}>Open workspace <ArrowUpRight size={16} aria-hidden="true"/></Link>
      </div>
      <div className="sm-actions">
        <Link className="sm-button sm-button-primary" to="/teach">Explore instructor tools <ArrowUpRight size={18} aria-hidden="true"/></Link>
        <a className="sm-button sm-button-secondary" href="#pricing">Explore Pricing <ArrowRight size={17} aria-hidden="true"/></a>
      </div>
    </section>
  </div>;
}

