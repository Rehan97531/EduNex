import { animate } from 'motion/mini';
import { Fragment, useEffect, useRef, useState } from 'react';

const reducedQuery = '(prefers-reduced-motion: reduce)';
const desktopQuery = '(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const clamp = value => Math.max(0, Math.min(1, value));

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(reducedQuery).matches);
  useEffect(() => {
    const query = window.matchMedia(reducedQuery);
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function RevealWords({ children, offset = 0, step = 65, masked = false }) {
  let word = offset;
  return children.split(/(\s+)/).map((part, index) => {
    if (!/\S/.test(part)) return <Fragment key={index}>{part}</Fragment>;
    const text = <span className="el-reveal-word" style={{ '--word-delay': word++ * step + 'ms' }}>{part}</span>;
    return masked ? <span key={index} className="el-cine-word">{text}</span> : <Fragment key={index}>{text}</Fragment>;
  });
}

export function AnimatedMetric({ value, format }) {
  const output = useRef(null);
  const reduced = useReducedMotion();
  const final = Number.isSafeInteger(value) && value >= 0 ? format.format(value) : 'Unavailable';

  useEffect(() => {
    const element = output.current;
    if (!element) return;
    if (reduced || !(value > 0) || !Number.isSafeInteger(value) || !('IntersectionObserver' in window)) {
      element.textContent = final;
      return;
    }
    element.textContent = format.format(0);
    let frame;

    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.intersectionRatio >= .38)) return;
      observer.disconnect();
      const start = performance.now();
      const tick = now => {
        const fraction = clamp((now - start) / 900);
        element.textContent = format.format(Math.floor(value * (1 - (1 - fraction) ** 3)));
        if (fraction < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: .38 });

    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value, format, final, reduced]);

  return <span className="el-metric">
    <span className="sr-only">{final}</span>
    <span className="el-metric-reserve" aria-hidden="true">{final}</span>
    <span className="el-metric-display" aria-hidden="true" ref={output}>{final}</span>
  </span>;
}

export function useNearViewport(ref) {
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || near) return;
    if (!('IntersectionObserver' in window)) { setNear(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      setNear(true);
    }, { rootMargin: '0px 0px 1800px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, near]);

  return near;
}

function playReveal(element, order, running, distance = 15) {
  const animation = animate(element, {
    opacity: [.56, 1],
    translate: ['0 ' + distance + 'px', '0 0'],
  }, { duration: .48, ease: [.2, .76, .23, 1], delay: Math.min(order, 5) * .055 });
  running.add(animation);
  animation.then(() => {
    if (!running.delete(animation)) return;
    element.style.removeProperty('opacity');
    element.style.removeProperty('translate');
  });
}

function stopReveals(running) {
  running.forEach(animation => animation.cancel());
  running.clear();
}

export function revealWorkspaceItem(element, index) {
  const delay = Math.min(index, 4) * 75;
  element.style.setProperty('--workspace-delay', delay + 'ms');
  element.dataset.workspaceRevealed = '';

  const counter = element.querySelector('[data-workspace-value]');
  const value = Number(counter?.dataset.workspaceValue);
  let frame;

  if (counter && Number.isFinite(value)) {
    const start = performance.now() + delay;
    counter.textContent = '0%';
    const count = now => {
      const progress = clamp((now - start) / 720);
      const displayed = Math.round(value * (1 - (1 - progress) ** 3));
      counter.textContent = displayed + '%';
      if (progress < 1) frame = requestAnimationFrame(count);
    };
    frame = requestAnimationFrame(count);
  }

  return () => {
    cancelAnimationFrame(frame);
    if (counter) counter.textContent = value + '%';
    element.style.removeProperty('--workspace-delay');
    delete element.dataset.workspaceRevealed;
  };
}

export function useStaggeredReveal(ref, revision, selector, onReveal) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !revision || !ref.current || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const root = ref.current;
    const running = new Set();
    const cleanups = [];
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(({ target }, index) => {
        observer.unobserve(target);
        playReveal(target, index, running, 10);
        if (onReveal) cleanups.push(onReveal(target, index));
      });
    }, { threshold: .18 });
    root.querySelectorAll(selector).forEach(target => observer.observe(target));
    return () => {
      observer.disconnect();
      stopReveals(running);
      cleanups.forEach(cleanup => cleanup());
    };
  }, [ref, revision, selector, reduced, onReveal]);
}

export function useLandingMotion(scope) {
  useEffect(() => {
    const root = scope.current;
    if (!root) return;
    const desktop = window.matchMedia(desktopQuery);
    const quiet = window.matchMedia(reducedQuery);
    const hero = root.querySelector('.el-hero-band');
    const journey = root.querySelector('.el-steps');
    const tour = root.querySelector('.el-tour');
    const footer = root.closest('.el-site')?.querySelector('.el-footer-grid');
    const reveals = new Set();
    const steps = [...journey.children];
    let litSteps = 0;

    function updateSteps(count) {
      if (count === litSteps) return;
      litSteps = count;
      steps.forEach((step, index) => step.toggleAttribute('data-journey-lit', index < count));
    }
    let active = new Set();
    let pointerFrame, scrollFrame;

    function reveal(entries, observer) {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const { target } = entry;
        observer.unobserve(target);
        if (quiet.matches) continue;
        if (!Element.prototype.animate || target.matches('[data-reveal]')) {
          target.classList.add('el-revealed');
        } else if (target.hasAttribute('data-motion-stagger')) {
          [...target.children].filter(child => !child.matches('legend')).forEach((child, index) => playReveal(child, index, reveals));
        } else playReveal(target, 0, reveals);
      }
    }

    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(reveal, { threshold: .1 }) : null;
    root.querySelectorAll('.el-section-heading, [data-reveal], [data-motion-stagger]').forEach(element => observer?.observe(element));
    if (footer) observer?.observe(footer);

    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target && root.contains(target)) target.scrollIntoView({ behavior: 'instant' });
    });

    function clear(element) {
      for (const property of ['--spot-x', '--spot-y', '--tilt-x', '--tilt-y']) element.style.removeProperty(property);
      element.removeAttribute('data-motion-active');
    }

    function resetPointer() {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = undefined;
      active.forEach(clear);
      active.clear();
    }

    function movePointer(event) {
      if (!desktop.matches || event.pointerType === 'touch' || !event.target.closest) return;
      const { clientX, clientY, target } = event;
      cancelAnimationFrame(pointerFrame);
      pointerFrame = requestAnimationFrame(() => {
        const surfaces = new Set();
        for (let surface = target.closest('[data-pointer]'); surface && root.contains(surface);
          surface = surface.parentElement?.closest('[data-pointer]')) {
          const rect = surface.getBoundingClientRect();
          if (!rect.width || !rect.height) continue;
          const x = clamp((clientX - rect.left) / rect.width);
          const y = clamp((clientY - rect.top) / rect.height);
          surface.style.setProperty('--spot-x', (x * 100).toFixed(1) + '%');
          surface.style.setProperty('--spot-y', (y * 100).toFixed(1) + '%');
          surface.style.setProperty('--tilt-x', ((.5 - y) * 7).toFixed(2) + 'deg');
          surface.style.setProperty('--tilt-y', ((x - .5) * 9).toFixed(2) + 'deg');
          surface.setAttribute('data-motion-active', '');
          surfaces.add(surface);
        }
        for (const surface of active) if (!surfaces.has(surface)) clear(surface);
        active = surfaces;
      });
    }

    function scroll() {
      if (scrollFrame !== undefined) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = undefined;
        if (quiet.matches) {
          journey.style.removeProperty('--journey-progress');
          updateSteps(0);
          hero.style.removeProperty('--stage-parallax');
          tour.style.removeProperty('--tour-parallax');
          return;
        }
        const heroBox = hero.getBoundingClientRect();
        const journeyBox = journey.getBoundingClientRect();
        const journeyProgress = clamp((innerHeight * .81 - journeyBox.top) / Math.max(1, journeyBox.height + innerHeight * .23));
        journey.style.setProperty('--journey-progress', journeyProgress.toFixed(3));
        updateSteps(Math.ceil(journeyProgress * steps.length));
        if (desktop.matches && heroBox.bottom > 0) {
          hero.style.setProperty('--stage-parallax', (clamp(-heroBox.top / heroBox.height) * 42).toFixed(1) + 'px');
        } else hero.style.removeProperty('--stage-parallax');

        const tourBox = tour.getBoundingClientRect();
        if (desktop.matches && tourBox.top < innerHeight && tourBox.bottom > 0) {
          const progress = clamp((innerHeight - tourBox.top) / (innerHeight + tourBox.height));
          tour.style.setProperty('--tour-parallax', ((progress - .5) * 28).toFixed(1) + 'px');
        } else tour.style.removeProperty('--tour-parallax');
      });
    }

    function tune() {
      if (quiet.matches) stopReveals(reveals);
      resetPointer();
      scroll();
    }

    root.addEventListener('pointermove', movePointer, { passive: true });
    root.addEventListener('pointerleave', resetPointer);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    desktop.addEventListener('change', tune);
    quiet.addEventListener('change', tune);
    scroll();

    return () => {
      observer?.disconnect();
      stopReveals(reveals);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      resetPointer();
      root.removeEventListener('pointermove', movePointer);
      root.removeEventListener('pointerleave', resetPointer);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      desktop.removeEventListener('change', tune);
      quiet.removeEventListener('change', tune);
    };
  }, [scope]);
}
