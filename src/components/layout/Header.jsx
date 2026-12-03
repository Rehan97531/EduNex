import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Moon, Settings, Sun } from 'lucide-react';
import { Logo, date, ErrorLine } from '../../common';
import { useLoad } from '../../hooks/useRequest';
import { watchClassroomUpdates } from '../../services/classroomUpdates';
import { useApp } from '../../context/AppContext';
import { dashboardFor } from '../../utils/routes';
import { localDate } from '../../data/workspace';
import { DiscoveryPalette } from './DiscoveryPalette';
import { Avatar } from '../common/Avatar';
import { SlideIn } from '../motion/Motion';

export function ThemeButton() {
  const { theme, setTheme } = useApp();
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return <button className="icon-button theme-switch" aria-label={label} title={label} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>;
}
export function AccountControls() {
  const { user, signOut, preferences, workspace } = useApp();
  const notifications = useLoad(user ? '/me/notifications' : null);
  const reloadNotices = notifications.reload;
  const userId = user?._id;
  const classroomUser = user?.role === 'instructor' || user?.role === 'student';
  useEffect(() => {
    if (!userId) return;
    const refresh = () => { if (!document.hidden) reloadNotices(); };
    const unsubscribe = classroomUser ? watchClassroomUpdates(reloadNotices) : () => {};
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [reloadNotices, userId, classroomUser]);
  const [open, setOpen] = useState('');
  const [error, setError] = useState('');
  const account = useRef();
  const id = useId();
  const location = useLocation();
  useEffect(() => setOpen(''), [location.key]);
  useEffect(() => {
    if (!open) return;
    const close = event => {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !account.current?.contains(event.target))) setOpen('');
    };
    window.addEventListener('keydown', close);
    window.addEventListener('pointerdown', close);
    return () => { window.removeEventListener('keydown', close); window.removeEventListener('pointerdown', close); };
  }, [open]);
  if (!user) return <><Link className="button signin" to="/login">Sign in</Link><Link className="button primary get-started" to="/register">Get started</Link></>;
  const toggle = item => {
    if (item === 'notices' && open !== item) notifications.reload();
    setOpen(open === item ? '' : item);
  };
  const reminders = preferences.reminders === false ? [] : Object.values(workspace.reminders[user._id] || {}).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
  const today = new Date();
  return <div className="header-controls" ref={account}>
    <button className="icon-button notification-button" aria-label="Notifications" aria-expanded={open === 'notices'} aria-controls={id + '-notices'} onClick={() => toggle('notices')}><Bell size={20}/>{(notifications.data?.some(n => !n.read) || reminders.some(item => item.date === localDate(today))) && <i aria-label="Unread or due notifications"/>}</button>
    {open === 'notices' && <SlideIn as="section" className="header-popover notice-pop surface" id={id + '-notices'}><div className="section-heading"><h2>Notifications</h2><Link className="text-link" to="/notifications">View all</Link></div>{notifications.error ? <ErrorLine>{notifications.error}</ErrorLine> : notifications.data?.length ? notifications.data.slice(0, 4).map(n => <div className="data-row" key={n._id}><span>{n.message}<small>{date(n.createdAt)}</small></span>{!n.read && <span className="unread-dot" aria-label="Unread"/>}</div>) : <p>{notifications.data ? 'You’re all caught up.' : 'Loading notifications…'}</p>}{reminders.slice(0, 2).map(item => <div className="data-row" key={item.title + item.date}><span>{item.title}<small>Schedule reminder · {item.date}</small></span></div>)}</SlideIn>}
    <button className="user-trigger" aria-label="Account options" aria-expanded={open === 'account'} aria-controls={id + '-account'} onClick={() => toggle('account')}><Avatar name={user.name} src={preferences.showAvatar === false ? undefined : preferences.avatar}/><span className="header-name">{user.name}</span><ChevronDown size={14}/></button>
    {open === 'account' && <section className="header-popover account-popover surface" id={id + '-account'}><strong>{user.name}</strong><small>{user.email}</small><Link to={dashboardFor(user.role)}>{user.role === 'admin' ? 'Admin dashboard' : 'Workspace'}</Link>{user.role === 'admin' && <Link to="/admin/instructors">Manage instructors</Link>}<Link to="/profile"><Settings size={16}/> Profile & settings</Link><button onClick={async () => { try { await signOut(); } catch (error) { setError(error.message); } }}><LogOut size={16}/> Sign out</button><ErrorLine>{error}</ErrorLine></section>}
  </div>;
}
export function PublicHeader() {
  const { user } = useApp();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.key]);
  return <header className="site-header public-header"><div className="shell header-inner"><Logo/>
    <button className="icon-button mobile-toggle" aria-label="Toggle website navigation" aria-expanded={open} aria-controls="public-nav" onClick={() => setOpen(!open)}><Menu size={22}/></button>
    <nav id="public-nav" className={'navigation' + (open ? ' open' : '')} aria-label="Main navigation"><NavLink to="/instructors">Explore instructors</NavLink><NavLink to="/explore">Explore courses</NavLink><NavLink to="/teach">Teach on EduNex</NavLink>{user && <NavLink to={dashboardFor(user.role)}>{user.role === 'admin' ? 'Admin dashboard' : 'Workspace'}</NavLink>}</nav>
    <div className="account-actions"><DiscoveryPalette/><ThemeButton/><AccountControls/></div>
  </div></header>;
}
