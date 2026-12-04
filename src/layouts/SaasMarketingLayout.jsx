import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { PageTransition } from '../components/motion/Motion';
import { SaasNavigation } from '../components/saas/SaasNavigation';
import { SaasFooter } from '../components/saas/SaasFooter';
export function SaasMarketingLayout() {
  const { pathname } = useLocation();
  const landing = pathname === '/';
  const account = ['/login', '/register', '/account/verify', '/account/reset'].includes(pathname.replace(/\/+$/, '') || '/') || /^\/demo\/(register|login|reset|activate)(?:\/|$)/.test(pathname);

  const main = useRef(null);
  useEffect(() => {
    if (account || !main.current || !window.matchMedia || !window.IntersectionObserver || !Element.prototype.animate) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const illustrations = [...main.current.querySelectorAll('figure:not(.lf-hero-figure)')]
      .filter(element => !element.querySelector('a,button,input,select,textarea,[tabindex]'));
    const seen = new WeakSet();
    const running = new Set();
    let observer;
    const stop = () => {
      observer?.disconnect();
      running.forEach(animation => animation.cancel());
      running.clear();
    };
    const start = () => {
      stop();
      if (preference.matches) return;
      observer = new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          observer.unobserve(target);
          if (seen.has(target) || !target.isConnected || preference.matches) return;
          seen.add(target);
          // Decorative enhancement only: nothing is hidden while awaiting observation.
          try {
            const animation = target.animate(
              [{ transform: 'translateY(8px)' }, { transform: 'translateY(0)' }],
              { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }
            );
            running.add(animation);
            animation.onfinish = () => running.delete(animation);
          } catch { /* The illustration remains visible when animation is unavailable. */ }
        });
      }, { threshold: 0.12 });
      illustrations.forEach(element => { if (!seen.has(element)) observer.observe(element); });
    };
    start();
    preference.addEventListener?.('change', start);
    return () => {
      stop();
      preference.removeEventListener?.('change', start);
    };
  }, [account, pathname]);

  return <div className={'saas-site' + (landing ? ' el-site' : '')} data-marketing-motion={account ? undefined : true}><SaasNavigation landing={landing}/><PageTransition elementRef={main} revision={pathname} enabled={!landing && !account} id="main-content" className={'sm-main' + (account ? ' sm-account-main' : ' sm-marketing-main') + (landing || account ? '' : ' en-marketing-page')}><Outlet/></PageTransition><SaasFooter landing={landing}/></div>;
}
