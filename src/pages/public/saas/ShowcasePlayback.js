import { useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export const motionAllowed = '(prefers-reduced-motion: no-preference)';

export function usePlaybackControl() {
  const control = useRef(null);
  const userPaused = useRef(false);
  const [paused, setPaused] = useState(false);
  function toggle() {
    userPaused.current = !userPaused.current;
    setPaused(userPaused.current);
    control.current?.sync();
  }
  return { control, userPaused, paused, toggle };
}

export function watchShowcase(scope, surface, getAnimation, userPaused) {
  let visible = !('IntersectionObserver' in window);
  let hovered = surface.matches(':hover') && matchMedia('(hover: hover) and (pointer: fine)').matches;
  let focused = surface.contains(document.activeElement);
  let held = false;

  function sync() {
    const playing = visible && !document.hidden && !userPaused.current && !hovered && !focused && !held;
    getAnimation()?.paused(!playing);
    scope.toggleAttribute('data-showcase-playing', playing);
  }

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { threshold: 0 }) : null;
  observer?.observe(surface);

  const enter = event => { if (event.pointerType !== 'touch') { hovered = true; sync(); } };
  const leave = () => { hovered = false; sync(); };
  const focus = () => { focused = true; sync(); };
  const blur = event => { focused = (event.relatedTarget instanceof Node && surface.contains(event.relatedTarget)); sync(); };
  surface.addEventListener('pointerenter', enter);
  surface.addEventListener('pointerleave', leave);
  surface.addEventListener('focusin', focus);
  surface.addEventListener('focusout', blur);
  document.addEventListener('visibilitychange', sync);
  sync();

  return {
    sync,
    hold(value) { held = value; sync(); },
    dispose() {
      observer?.disconnect();
      surface.removeEventListener('pointerenter', enter);
      surface.removeEventListener('pointerleave', leave);
      surface.removeEventListener('focusin', focus);
      surface.removeEventListener('focusout', blur);
      document.removeEventListener('visibilitychange', sync);
      delete scope.dataset.showcasePlaying;
    },
  };
}
