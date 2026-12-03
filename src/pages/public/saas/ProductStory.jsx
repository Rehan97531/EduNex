import { useEffect, useRef, useState } from 'react';
import { ArrowDown, BarChart3, BookOpen, Layers3, Pause, Play, Sparkles } from 'lucide-react';
import workspace from '../../../assets/cinematic/workspace.webp';
import builder from '../../../assets/cinematic/instructor.webp';
import learner from '../../../assets/cinematic/student.webp';
import progress from '../../../assets/cinematic/progress.webp';
import './saas-product-story.css';

function StoryImage({ source, alt }) {
  return <img src={source} alt={alt} decoding="async"/>;
}

function StoryCards({ duplicate = false }) {
  return <div className="en-story-sequence" inert={duplicate} aria-hidden={duplicate || undefined} data-copy={duplicate || undefined}>
    <article className="en-story-card en-story-intro-card">
      <Layers3 size={20} aria-hidden="true"/>
      <h3>From first lesson to learner progress.</h3>
      <p>Build a course in Instructor Studio and follow what happens after students enroll.</p>
      <StoryImage source={workspace} alt="Illustrative Instructor Studio overview"/>
    </article>
    <div className="en-story-pair">
      <article className="en-story-card en-story-learner">
        <BookOpen size={19} aria-hidden="true"/><h3>Pick up where you left off.</h3>
        <StoryImage source={learner} alt="Illustrative student workspace with next lesson and course progress"/>
      </article>
      <article className="en-story-card en-story-ai">
        <Sparkles size={19} aria-hidden="true"/><h3>Ask a course question.</h3>
        <p>How should I structure my page?</p>
        <p className="en-story-answer">Demo answer: Use one main heading and group related ideas under subheadings.</p>
      </article>
    </div>
    <article className="en-story-card en-story-builder">
      <h3>Give every course a clear path.</h3><p>Organize lessons, resources, and knowledge checks.</p>
      <StoryImage source={builder} alt="Illustrative course builder with modules, lessons, and a checkpoint"/>
    </article>
    <div className="en-story-pair en-story-pair-end">
      <article className="en-story-card en-story-progress">
        <BarChart3 size={19} aria-hidden="true"/><h3>See what learners finish.</h3>
        <StoryImage source={progress} alt="Illustrative lesson completion for two courses"/>
      </article>
      <article className="en-story-card en-story-flow">
        <h3>Keep the next step clear.</h3>
        <ol><li>Organize the outline</li><li>Submit for review</li><li>Follow learner progress</li></ol>
      </article>
    </div>
  </div>;
}

export function ProductStory() {
  const stage = useRef(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .15 });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  return <section className="el-cine-section en-product-story" id="product-story" tabIndex={-1} aria-labelledby="product-story-title">
    <div className="sm-container el-cine-inner">
      <header className="el-cine-header">
        <div><h2 id="product-story-title">See the EduNex workflow in motion.</h2>
          <p>Follow a course from Instructor Studio to the student workspace.</p></div>
        <a className="el-cine-skip" href="#features">Skip to features <ArrowDown size={16} aria-hidden="true"/></a>
      </header>
      <div className="en-story-frame">
        <div className="en-story-toolbar">
          <span className="en-story-dots" aria-hidden="true"><i/><i/><i/></span>
          <span>EduNex product tour</span>
          <button type="button" className="en-story-playback" aria-controls="en-story-stage" onClick={() => setPaused(!paused)}>
            {paused ? <Play size={15} aria-hidden="true"/> : <Pause size={15} aria-hidden="true"/>}
            {paused ? 'Play' : 'Pause'} <span className="sr-only">animation</span>
          </button>
        </div>
        <div className="en-story-stage" id="en-story-stage" ref={stage} data-playing={visible && !paused}
          tabIndex={0} role="region" aria-label="Illustrative EduNex workflow cards">
          <div className="en-story-track"><StoryCards/><StoryCards duplicate/></div>
        </div>
      </div>
    </div>
  </section>;
}
