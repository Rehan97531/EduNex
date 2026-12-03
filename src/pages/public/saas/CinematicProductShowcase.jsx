import { useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { motionAllowed, usePlaybackControl, watchShowcase } from './ShowcasePlayback';

const dwell = 4.6;
const transition = .72;

export function CinematicProductShowcase({ views }) {
  const scope = useRef(null);
  const screen = useRef(null);
  const seek = useRef(null);
  const position = useRef(0);
  const [active, setActive] = useState(0);
  const { control, userPaused, paused, toggle } = usePlaybackControl();
  const wrap = gsap.utils.wrap(0, views.length);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add(motionAllowed, () => {
      const root = scope.current;
      const surface = screen.current;
      const panels = [...surface.children];
      const timeline = gsap.timeline({ repeat: -1, paused: true });
      root.dataset.showcaseMotion = '';
      gsap.set(panels, { autoAlpha: 0 });
      timeline.set(panels[0], { autoAlpha: 1, xPercent: 0, scale: 1 }, 0);
      panels.forEach((outgoing, index) => {
        const incoming = panels[(index + 1) % panels.length];
        const at = (index + 1) * dwell - transition;
        const direction = index % 2 ? -1 : 1;
        timeline
          .to(outgoing, { autoAlpha: 0, xPercent: -13 * direction, scale: .94, duration: transition, ease: 'power2.inOut' }, at)
          .fromTo(incoming, { autoAlpha: 0, xPercent: 18 * direction, scale: .92 }, {
            autoAlpha: 1, xPercent: 0, scale: 1, duration: transition, ease: 'power2.inOut', immediateRender: false,
          }, at);
      });

      function syncView() {
        const index = wrap(Math.floor((timeline.time() + transition / 2) / dwell));
        if (position.current === index) return;
        position.current = index;
        setActive(index);
      }
      timeline.eventCallback('onUpdate', syncView);
      seek.current = index => {
        timeline.time(index * dwell + .002, true);
        syncView();
      };
      seek.current(position.current);
      const playback = watchShowcase(root, surface, () => timeline, userPaused);
      control.current = playback;
      return () => {
        playback.dispose();
        seek.current = null;
        control.current = null;
        delete root.dataset.showcaseMotion;
      };
    }, scope.current);
    return () => media.revert();
  }, { scope, dependencies: [views, control, userPaused], revertOnUpdate: true });

  function step(offset) {
    const index = wrap(position.current + offset);
    if (seek.current) seek.current(index);
    else {
      position.current = index;
      setActive(index);
    }
  }

  return <div className="en-product-showcase" ref={scope} aria-label="Automatic product demonstration">
    <div className="en-product-showcase-screen" ref={screen} role="region" tabIndex={0}
      aria-label={'Product demonstration: ' + views[active].title} aria-keyshortcuts="Space ArrowLeft ArrowRight"
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        if (event.key === ' ' && control.current) {
          event.preventDefault();
          if (!event.repeat) toggle();
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          step(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }} aria-description={paused ? 'Autoplay paused. Press Space to resume.' : 'Press Space to pause autoplay.'}>
      {views.map(({ title, Preview }, index) => <div className="en-showcase-panel" key={title}
        data-active={index === active} inert={index !== active} aria-hidden={index !== active}>
        <Preview/>
      </div>)}
    </div>
    <p className="en-showcase-current">{views[active].title}</p>
  </div>;
}
