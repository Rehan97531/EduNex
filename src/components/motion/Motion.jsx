import { useEffect, useRef, useState } from 'react';

export const motionPreference = '(prefers-reduced-motion: reduce)';
export const motionTiming = { quick: 180, enter: 320, reveal: 420, stagger: 45, easing: 'cubic-bezier(.2,.72,.24,1)' };

function useVisibleMotion(ref, stagger) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window) || !element.animate || matchMedia(motionPreference).matches) return;
    let animations = [];
    const preference = matchMedia(motionPreference);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (preference.matches) return;
      element.dataset.motionVisible = '';
      const targets = stagger ? [...element.children] : [element];
      animations = targets.map((target, index) => target.animate([
        { opacity: .68, translate: '0 7px' },
        { opacity: 1, translate: '0 0' },
      ], { duration: motionTiming.reveal, delay: Math.min(index, 6) * motionTiming.stagger, easing: motionTiming.easing, fill: 'backwards' }));
    }, { threshold: .12 });
    function stop() {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
      delete element.dataset.motionVisible;
    }
    observer.observe(element);
    preference.addEventListener('change', stop);
    return () => {
      stop();
      preference.removeEventListener('change', stop);
    };
  }, [ref, stagger]);
}

export function FadeIn({ as: Element = 'div', className = '', ...props }) {
  return <Element className={className + ' en-fade-in'} {...props}/>;
}
export function SlideIn({ as: Element = 'div', className = '', ...props }) {
  return <Element className={className + ' en-slide-in'} {...props}/>;
}
export function ScrollReveal({ as: Element = 'section', ...props }) {
  const ref = useRef(null);
  useVisibleMotion(ref, false);
  return <Element ref={ref} {...props}/>;
}
export function StaggerContainer({ as: Element = 'div', ...props }) {
  const ref = useRef(null);
  useVisibleMotion(ref, true);
  return <Element ref={ref} {...props}/>;
}
export function AnimatedHeading({ as: Element = 'h1', className = '', ...props }) {
  return <Element className={className + ' en-heading-in'} {...props}/>;
}
export function AnimatedCard({ as: Element = 'article', className = '', ...props }) {
  return <Element className={className + ' en-animated-card'} {...props}/>;
}
export function SpotlightCard({ as: Element = 'article', className = '', ...props }) {
  return <AnimatedCard as={Element} className={className + ' en-spotlight'} {...props}/>;
}
export function AnimatedButton({ as: Element = 'button', className = '', ...props }) {
  return <Element className={className + ' en-animated-button'} {...props}/>;
}
export function FloatingElement({ className = '', ...props }) {
  return <span className={className + ' en-floating-element'} {...props}/>;
}

export function PageTransition({ as: Element = 'main', revision, enabled = true, elementRef, ...props }) {
  const fallback = useRef(null);
  const ref = elementRef ?? fallback;
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element?.animate) return;
    const preference = matchMedia(motionPreference);
    if (preference.matches) return;
    const animation = element.animate([{ opacity: .87 }, { opacity: 1 }], {
      duration: motionTiming.enter, easing: motionTiming.easing,
    });
    const stop = () => animation.cancel();
    preference.addEventListener('change', stop);
    return () => {
      preference.removeEventListener('change', stop);
      stop();
    };
  }, [ref, revision, enabled]);
  return <Element ref={ref} {...props}/>;
}

export function AnimatedCounter({ value }) {
  const ref = useRef(null);
  const [enabled] = useState(() => typeof IntersectionObserver !== 'undefined');
  const numeric = Number.isSafeInteger(value) && value > 1;

  useEffect(() => {
    if (!enabled || !numeric || !ref.current) return;
    const element = ref.current;
    const preference = matchMedia(motionPreference);
    element.textContent = String(value);
    if (preference.matches) return;
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = now => {
        const ratio = Math.min(1, (now - start) / 580);
        element.textContent = String(Math.round(value * (1 - (1 - ratio) ** 3)));
        if (ratio < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: .35 });
    const stop = () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.textContent = String(value);
    };
    observer.observe(element);
    preference.addEventListener('change', stop);
    return () => {
      stop();
      preference.removeEventListener('change', stop);
    };
  }, [value, enabled, numeric]);

  if (!numeric) return value;
  return <span className="en-counter">
    <span className="sr-only">{value}</span>
    <span className="en-counter-reserve" aria-hidden="true">{value}</span>
    <span className="en-counter-value" ref={ref} aria-hidden="true">{value}</span>
  </span>;
}

export function SkeletonLoader() {
  return <div className="surface skeleton en-skeleton" role="status"><span className="sr-only">Loading…</span>
    <i aria-hidden="true"/><i aria-hidden="true"/><i aria-hidden="true"/>
  </div>;
}
