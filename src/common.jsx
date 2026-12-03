import { Link } from 'react-router-dom';
import { AnimatedCard, AnimatedCounter, AnimatedHeading, SkeletonLoader } from './components/motion/Motion';
import { Atom, BookOpen, Braces, Database, GraduationCap, Terminal, CodeXml, Palette, FileCode2 } from 'lucide-react';

export { useLoad, useAction } from './hooks/useRequest';
export { api } from './services/api';

export const money = (amount, currency = 'usd') => amount === 0 ? 'Free' : new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase(), maximumFractionDigits: amount % 100 === 0 ? 0 : 2 }).format(amount / 100);
export const date = value => new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });
export function Loading({ error }) { return error ? <div className="notice error" role="alert">{error}</div> : <SkeletonLoader/>; }
export function ErrorLine({ children }) { return children ? <div className="notice error" role="alert">{children}</div> : null; }
export function Empty({ children, icon: Icon = BookOpen }) { return <div className="surface blank"><Icon size={25}/><p>{children}</p></div>; }
export const icons = { react: Atom, node: Terminal, express: Braces, mongo: Database, html: CodeXml, css: Palette, javascript: FileCode2 };
export function Tech({ theme, size = 39 }) {
  const Icon = icons[theme] || BookOpen;
  return <Icon size={size} strokeWidth={1.6} aria-hidden="true"/>;
}
export function Logo() {
  return <Link className="brand" to="/" aria-label="EduNex home"><span className="brand-icon"><GraduationCap size={21}/></span><span>Edu<span>Nex</span></span></Link>;
}
export function PageTitle({ label, title, text, children }) {
  return <header className="page-title"><div>{label && <div className="eyebrow">{label}</div>}<AnimatedHeading>{title}</AnimatedHeading>{text && <p>{text}</p>}</div>{children}</header>;
}
export function Stat({ label, value, icon: Icon, tone = 'violet', to, animated = false }) {
  const Card = to ? Link : 'div';
  return <AnimatedCard as={Card} className={'surface stat' + (to ? ' stat-link' : '') + (animated ? ' en-stat-accent' : '')} {...(to ? { to, 'aria-label': label + ': ' + value + '. Open details.' } : {})}>{Icon && <span className={'mini-icon ' + tone}><Icon size={19} aria-hidden="true"/></span>}<strong>{animated ? <AnimatedCounter value={value}/> : value}</strong><span>{label}</span></AnimatedCard>;
}
export function ListControls({ label, query, onQuery, placeholder, children, onReset, summary }) {
  return <section className="surface panel list-controls" aria-label={label}>
    <div className="list-controls-fields"><label className="list-controls-search">{label}<input type="search" value={query} onChange={event => onQuery(event.target.value)} placeholder={placeholder} maxLength={120}/></label>{children}
      <button className="button subtle" type="button" onClick={onReset}>Clear filters</button>
    </div><p className="list-result-count" role="status" aria-live="polite" aria-atomic="true">{summary}</p>
  </section>;
}
