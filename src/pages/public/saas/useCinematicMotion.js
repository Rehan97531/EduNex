import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';

import { motionAllowed } from './ShowcasePlayback';
const precisePointer = '(hover: hover) and (pointer: fine)';

function playHero(root) {
  const hero = root.querySelector('.el-hero-band');
  const words = hero.querySelectorAll('h1 .el-reveal-word');
  const dashboard = hero.querySelector('.el-hero-preview');
  const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } });

  hero.dataset.cinematicHero = '';
  const blur = matchMedia('(min-width: 900px) and ' + precisePointer).matches ? { filter: 'blur(5px)' } : {};
  entrance.from(words, { yPercent: 105, rotateX: -28, ...blur, duration: .72, stagger: .058 }, .04)
    .from(hero.querySelectorAll('.el-hero-copy > :is(p,.sm-actions,.el-cine-jump)'), { y: 14, opacity: .44, stagger: .085, duration: .56 }, .30)
    .fromTo(dashboard, {
      clipPath: 'inset(10% 8% 19% 8% round 30px)',
      rotationX: 12, rotationY: -14, transformPerspective: 950,
      x: 24, y: 37, scale: .93, opacity: .48,
    }, { clipPath: 'inset(0% 0% 0% 0% round 17px)', rotationX: 0, rotationY: 0, x: 0, y: 0, scale: 1, opacity: 1,
      duration: 1.12, clearProps: 'clipPath,transform',
    }, .13)
    .from(dashboard.querySelectorAll('.el-hero-dashboard-body > *'), {
      x: 15, opacity: .46, duration: .55, stagger: .08,
    }, .44)
    .from(dashboard.querySelectorAll('.el-hero-bars i'), { scaleY: .13, duration: .56, stagger: .055 }, .63)
    .from(dashboard.querySelector('.el-progress-track i'), { scaleX: .12, duration: .74 }, .64);

  hero.querySelectorAll('.el-floating-card').forEach((node, index) => {
    entrance.from(node, {
      x: index === 0 ? 20 : -19, opacity: .2, scale: .94, duration: .55,
    }, .65 + index * .14);
    gsap.fromTo(node, { y: 0 }, {
      y: index === 0 ? -6 : -9, repeat: 3, yoyo: true,
      duration: 1.45 + index * .51, delay: 1.26 + index * .31, ease: 'sine.inOut',
    });
  });

  gsap.to(hero.querySelector('.el-cine-hero-light'), {
    xPercent: 11, yPercent: -9, scale: 1.13, ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .5 },
  });
  return () => { delete hero.dataset.cinematicHero; };
}

function magnetize(root) {
  const buttons = [...root.querySelectorAll('.el-hero-copy .sm-actions .sm-button')];
  const cleanups = buttons.map(button => {
    const inner = button.querySelector('.el-cine-magnet');
    const x = gsap.quickTo(inner, 'x', { duration: .28, ease: 'power3.out' });
    const y = gsap.quickTo(inner, 'y', { duration: .28, ease: 'power3.out' });
    const move = event => {
      if (event.pointerType === 'touch') return;
      const rect = button.getBoundingClientRect();
      x((event.clientX - rect.left - rect.width / 2) * .12);
      y((event.clientY - rect.top - rect.height / 2) * .2);
    };
    const reset = () => { x(0); y(0); };
    button.addEventListener('pointermove', move, { passive: true });
    button.addEventListener('pointerleave', reset);
    button.addEventListener('blur', reset);
    return () => {
      button.removeEventListener('pointermove', move);
      button.removeEventListener('pointerleave', reset);
      button.removeEventListener('blur', reset);
    };
  });
  return () => cleanups.forEach(cleanup => cleanup());
}

export function useCinematicMotion(ref) {
  useGSAP(() => {
    const root = ref.current;
    if (!root) return;
    const media = gsap.matchMedia();
    media.add(motionAllowed, () => playHero(root), root);

    media.add(precisePointer + ' and ' + motionAllowed, () => magnetize(root), root);
    return () => media.revert();
  }, { scope: ref });
}
