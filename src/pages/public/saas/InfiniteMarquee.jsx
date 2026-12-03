import { useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { motionAllowed, usePlaybackControl, watchShowcase } from './ShowcasePlayback';
import './InfiniteMarquee.css';

export function InfiniteMarquee({ children, label, direction = 'right', seconds = 26, className = '', copyChildren, showControls = true }) {
  const id = useId();
  const scope = useRef(null);
  const viewport = useRef(null);
  const track = useRef(null);
  const original = useRef(null);
  const move = useRef(null);
  const [copies, setCopies] = useState(1);
  const { control, userPaused, paused, toggle } = usePlaybackControl();

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add(motionAllowed, () => {
      const root = scope.current;
      const view = viewport.current;
      const belt = track.current;
      const group = original.current;
      const right = direction === 'right';
      const wrap = gsap.utils.wrap(0, 1);
      let width = 0;
      let tween;
      let gesture;
      let resizeFrame;

      // Keep only the current resize tween in each GSAP context.
      let resizeContext;
      const playback = watchShowcase(root, view, () => tween, userPaused);
      control.current = playback;
      function measure() {
        const nextWidth = group.getBoundingClientRect().width;
        if (!nextWidth || !view.clientWidth) return;
        setCopies(Math.max(1, Math.ceil(view.clientWidth / nextWidth)));
        if (Math.abs(nextWidth - width) < .1) return;
        const phase = tween?.progress() ?? 0;
        resizeContext?.revert();
        width = nextWidth;
        resizeContext = gsap.context(() => {
          tween = gsap.fromTo(belt, { x: right ? -width : 0 }, {
            x: right ? 0 : -width, duration: seconds, repeat: -1, ease: 'none', paused: true,
          });
          tween.progress(phase);
        }, root);
        playback.sync();
      }

      function scheduleMeasure() {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(measure);
      }

      root.dataset.marqueeReady = '';
      view.scrollLeft = 0;
      measure();
      const observer = 'ResizeObserver' in window ? new ResizeObserver(scheduleMeasure) : null;
      observer?.observe(view);
      observer?.observe(group);
      window.addEventListener('resize', scheduleMeasure);

      function step(sign) {
        if (!tween) return;
        const first = group.firstElementChild;
        const pitch = first?.nextElementSibling ? first.nextElementSibling.offsetLeft - first.offsetLeft : width;
        tween.progress(wrap(tween.progress() + (right ? -sign : sign) * pitch / width));
      }
      move.current = step;

      function startDrag(event) {
        if (!tween || !event.isPrimary || event.button !== 0 ||
          event.target.closest('a,button,input,select,textarea,[contenteditable]')) return;
        gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, phase: tween.progress(), dragging: false };
        view.setPointerCapture(event.pointerId);
        playback.hold(true);
      }
      function drag(event) {
        if (event.pointerId !== gesture?.id) return;
        const dx = event.clientX - gesture.x;
        if (!gesture.dragging) {
          if (Math.abs(event.clientY - gesture.y) > Math.abs(dx) + 8) { endDrag(event); return; }
          if (Math.abs(dx) < 8) return;
          gesture.dragging = true;
        }
        tween.progress(wrap(gesture.phase + (right ? dx : -dx) / width));
      }
      function endDrag(event) {
        if (event.pointerId !== gesture?.id) return;
        gesture = undefined;
        playback.hold(false);
      }
      function revealFocusedItem(event) {
        if (!tween || !event.target.matches(':focus-visible')) return;
        const item = event.target.closest('li');
        if (!item || !group.contains(item)) return;
        const bounds = item.getBoundingClientRect();
        const visibleBounds = view.getBoundingClientRect();
        if (bounds.left >= visibleBounds.left && bounds.right <= visibleBounds.right) return;
        const offset = Math.max(0, bounds.left - group.getBoundingClientRect().left - 4);
        const phase = offset / width;
        tween.progress(right ? 1 - phase : phase);
      }
      view.addEventListener('focusin', revealFocusedItem);
      view.addEventListener('pointerdown', startDrag);
      view.addEventListener('pointermove', drag);
      view.addEventListener('pointerup', endDrag);
      view.addEventListener('pointercancel', endDrag);
      view.addEventListener('lostpointercapture', endDrag);
      return () => {
        observer?.disconnect();
        cancelAnimationFrame(resizeFrame);
        window.removeEventListener('resize', scheduleMeasure);
        view.removeEventListener('focusin', revealFocusedItem);
        view.removeEventListener('pointerdown', startDrag);
        view.removeEventListener('pointermove', drag);
        view.removeEventListener('pointerup', endDrag);
        view.removeEventListener('pointercancel', endDrag);
        view.removeEventListener('lostpointercapture', endDrag);
        playback.dispose();
        resizeContext?.revert();
        move.current = null;
        control.current = null;
        delete root.dataset.marqueeReady;
      };
    }, scope.current);
    return () => media.revert();
  }, { scope, dependencies: [direction, seconds, control, userPaused], revertOnUpdate: true });

  function step(sign) {
    if (move.current) move.current(sign);
    else viewport.current.scrollBy({ left: sign * viewport.current.clientWidth, behavior: 'instant' });
  }

  return <div className={'en-marquee ' + className} ref={scope} data-direction={direction}>
    <div className="en-marquee-viewport" id={id} ref={viewport} role="region" aria-label={label} tabIndex={0}
      aria-keyshortcuts={showControls ? undefined : 'Space ArrowLeft ArrowRight'}
      aria-description={showControls ? undefined : (paused ? 'Autoplay paused. Press Space to resume.' : 'Press Space to pause autoplay.')}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        if (!showControls && event.key === ' ' && control.current) {
          event.preventDefault();
          if (!event.repeat) toggle();
          return;
        }
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      }}>
      <div className="en-marquee-track" ref={track}>
        <ul className="en-marquee-group" ref={original}>{children}</ul>
        {Array.from({ length: copies }, (_, index) =>
          <ul className="en-marquee-group en-marquee-copy" key={index} inert={!copyChildren} aria-hidden="true">{copyChildren ?? children}</ul>)}
      </div>
    </div>
    {showControls && <div className="en-showcase-controls" role="group" aria-label={label + ' controls'}>
      <button type="button" aria-label={'Previous ' + label.toLowerCase()} aria-controls={id} onClick={() => step(-1)}><ArrowLeft size={17} aria-hidden="true"/></button>
      <button type="button" aria-label={'Next ' + label.toLowerCase()} aria-controls={id} onClick={() => step(1)}><ArrowRight size={17} aria-hidden="true"/></button>
      <button type="button" className="en-marquee-resume" aria-controls={id} onClick={toggle}>
        {paused ? <Play size={16} aria-hidden="true"/> : <Pause size={16} aria-hidden="true"/>}
        {paused ? 'Play' : 'Pause'} <span className="sr-only">{label}</span>
      </button>
    </div>}
  </div>;
}
