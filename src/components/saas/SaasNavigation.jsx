import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { Logo } from '../../common';
import { ThemeButton } from '../layout/Header';
import { useApp } from '../../context/AppContext';
import { dashboardFor } from '../../utils/routes';
import { marketingLinks } from '../../data/saasMarketing';

const landingLinks = [
  ['home', 'Home'], ['features', 'Features'], ['how-it-works', 'How It Works'],
  ['solutions', 'Solutions'], ['pricing', 'Pricing'],
];
const resourceLinks = [
  ['/instructors', 'Explore instructors'], ['/explore', 'Course catalog'], ['/learning-hub', 'Learning hub'],
  ['#ai-learning', 'AI demos'], ['#live-learning', 'Live learning'],
  ['#faq', 'FAQs'], ['/about', 'About EduNex'],
];

export function SaasNavigation({ landing }) {
  const { user } = useApp();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const id = useId(), header = useRef(), toggle = useRef(), resources = useRef(null), nav = useRef(null);
  const [active, setActive] = useState('home');
  useEffect(() => setOpen(false), [location.key]);
  useEffect(() => {
    const element = header.current;
    if (!landing || !element) return;
    let frame;
    const update = () => {
      frame = undefined;
      if (!element.isConnected) return;
      element.dataset.scrolled = String(window.scrollY > 24);
      const threshold = (element.offsetHeight || 72) + 110;
      let current = 'home', top = -Infinity;
      for (const [section] of landingLinks) {
        const target = document.getElementById(section);
        if (!target) continue;
        const y = target.getBoundingClientRect().top;
        if (y <= threshold && y > top) {
          current = section;
          top = y;
        }
      }
      setActive(current);
    };
    const schedule = () => { if (frame === undefined) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [landing]);

  useEffect(() => {
    const element = nav.current;
    if (!landing || !element) return;
    const update = () => {
      const link = element.querySelector('[aria-current="location"]');
      if (!link) return;
      element.style.setProperty('--marker-left', link.offsetLeft + 'px');
      element.style.setProperty('--marker-width', link.offsetWidth + 'px');
    };
    update();
    const observer = 'ResizeObserver' in window ? new ResizeObserver(update) : null;
    observer?.observe(element);
    return () => observer?.disconnect();
  }, [landing, active]);

  function closeLandingMenu() {
    if (resources.current) resources.current.open = false;
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    header.current?.querySelector('nav a')?.focus();
    const outside = event => { if (!header.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  return <header className="sm-header lf-header" ref={header} data-menu-open={landing ? open : undefined}><div className="sm-container sm-nav-wrap"><div className="sm-nav-brand"><Logo/>{!landing && <span className="sm-brand-caption">Complete LMS SaaS · Vision</span>}</div>
    <div className="sm-nav-panel" id={id} data-open={open}>
      {landing ? <>
        <nav className="el-nav" aria-label="Landing page" ref={nav}><span className="el-nav-marker" aria-hidden="true"/>{landingLinks.map(([section, label]) =>
          <a key={section} href={'#' + section} aria-current={active === section ? 'location' : undefined}
            onClick={closeLandingMenu}>{label}</a>)}
          <details className="el-nav-resources" ref={resources} onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }} onKeyDown={event => {
            if (event.key === 'Escape' && event.currentTarget.open) {
              event.stopPropagation();
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary')?.focus();
            }
          }}>
            <summary>Resources <ChevronDown size={15} aria-hidden="true"/></summary>
            <div>{resourceLinks.map(([to, label]) => to.startsWith('#')
              ? <a key={to} href={to} onClick={closeLandingMenu}>{label}</a>
              : <Link key={to} to={to} onClick={closeLandingMenu}>{label}</Link>)}</div>
          </details>
        </nav>
        <div className="sm-nav-actions">
          {!user && <Link className="sm-signin" to="/login">Login</Link>}
          <Link className="sm-button sm-button-primary sm-nav-cta" to={user ? dashboardFor(user.role) : '/register'}>
            {user ? 'Open workspace' : 'Get Started'} <ArrowUpRight size={15} aria-hidden="true"/>
          </Link>
        </div>
      </> : <>
        <nav aria-label="SaaS website">{marketingLinks.map(item => <NavLink key={item.to} to={item.to}>{item.label}</NavLink>)}</nav>
        <div className="sm-nav-actions"><Link className="sm-nav-catalog" to="/explore">Course catalog</Link>{user ? <Link className="sm-button sm-button-primary sm-nav-cta" to={dashboardFor(user.role)}>Open workspace <ArrowUpRight size={15} aria-hidden="true"/></Link> : <><Link className="sm-signin" to="/login">Sign in</Link><Link className="lf-student-link" to="/register">Student registration</Link><Link className="sm-button sm-button-primary sm-nav-cta" to="/learning-hub">Explore the LMS <ArrowUpRight size={15} aria-hidden="true"/></Link></>}</div>
      </>}
    </div>
    <div className="sm-nav-tools"><ThemeButton/><button className="sm-menu-toggle" type="button" ref={toggle} aria-label={open ? 'Close website navigation' : 'Open website navigation'} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>{open ? <X size={22} aria-hidden="true"/> : <Menu size={22} aria-hidden="true"/>}</button></div>
  </div></header>;
}
