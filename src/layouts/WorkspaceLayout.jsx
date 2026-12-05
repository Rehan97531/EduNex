import { inDemoWorkspace } from '../utils/routes';
import { Dialog } from '../components/common/Dialog';
import { AnimatedButton, PageTransition } from '../components/motion/Motion';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Award, Bell, Bookmark, BookOpen, Film, HardDrive, History, CalendarDays, ChartNoAxesCombined, ChevronLeft, ClipboardCheck, ClipboardList, Compass, FileBadge2, FolderKanban, GraduationCap, LayoutDashboard, Menu, MessageSquare, PanelLeftClose, PanelLeftOpen, ReceiptText, Settings, ShieldCheck, Sparkles, Target, Users, Video, WalletCards, X } from 'lucide-react';
import { Logo } from '../common';
import { useApp } from '../context/AppContext';
import { DiscoveryPalette } from '../components/layout/DiscoveryPalette';
import { AccountControls, ThemeButton } from '../components/layout/Header';

const account = [['/profile', 'Profile & Settings', Settings], ['/notifications', 'Notifications', Bell]];
const student = [
  ['/dashboard', 'Learning Overview', LayoutDashboard, true], ['/explore', 'Explore Courses', Compass], ['/learning', 'My Learning', BookOpen, true], ['/videos', 'Video Learning', Film, true],
  ['/videos/saved','Saved Videos',Bookmark], ['/videos/recent','Recently Watched',History], ['/offline-learning','Offline Learning',HardDrive], ['/additional-learning','My Additional Learning',BookOpen],
  ['/tutor', 'AI Tutor', Sparkles], ['/ai-center', 'AI Command Center', Sparkles], ['/skills', 'Skill DNA', Target], ['/insights', 'AI Skill Growth', ChartNoAxesCombined], ['/roadmap', 'Roadmap', Compass], ['/practice', 'Practice Center', ClipboardCheck], ['/assessments', 'Assessments', ClipboardList],
  ['/student/certificates', 'Certificates', Award], ['/live-classes', 'Live Classes', Video], ['/schedule', 'Schedule', CalendarDays], ['/messages', 'Messages', MessageSquare],
  ['/orders', 'Orders', ReceiptText], ['/demo-payments', 'Demo Payments', ClipboardCheck],
];
const instructor = [
  ['/studio/ai-course', 'AI Course Creator', Sparkles], ['/studio', 'Overview', LayoutDashboard, true], ['/studio/courses', 'Courses', FolderKanban], ['/studio/curriculum','Course Curriculum',BookOpen], ['/studio/course-videos','Course Videos',Film], ['/studio/orders','Student Payments',WalletCards], ['/studio/demo-payments','Demo Course Payments',ReceiptText], ['/studio/certificates','Certificates',FileBadge2], ['/studio/reports','Reports',ChartNoAxesCombined], ['/studio/learning-progress','Learning Progress',Target], ['/studio/public-profile', 'Public Profile & Services', GraduationCap], ['/studio/subscription', 'My Subscription', ReceiptText], ['/studio/students', 'Students', Users],
  ['/studio/assignments', 'Assignments', ClipboardList], ['/live-classes', 'Live Classes', Video], ['/schedule', 'Schedule', CalendarDays], ['/messages', 'Messages', MessageSquare],
];
const admin = [
  ['/admin', 'Overview', LayoutDashboard, true], 
  ['/admin/youtube', 'YouTube Discovery', Compass], ['/admin/youtube-api','YouTube API Management',Settings],
  ['/admin/instructors', 'Instructors', GraduationCap],

  ['/admin/demo-subscriptions', 'Instructor Subscriptions', ReceiptText], 
  ['/admin/ai', 'AI Configuration', Sparkles], ['/admin/settings', 'Settings', Settings], ['/admin/audit', 'Audit Logs', ShieldCheck],
];
const roles = { student: { label: 'Student workspace', Icon: GraduationCap, links: student }, instructor: { label: 'Instructor studio', Icon: GraduationCap, links: instructor }, admin: { label: 'Administration', Icon: ShieldCheck, links: admin } };


const workspaceGuides = {
 student: [
  {title:'Find your next course',text:'Browse the existing catalog, review course details and follow its current enrollment rules.',to:'/explore',action:'Explore courses'},
  {title:'Continue your learning',text:'Open enrolled courses, resume lessons and follow recorded progress. Activity alone is not proof of mastery.',to:'/learning',action:'Open My Learning'},
  {title:'Review practice and achievements',text:'Find course quizzes and results. Assignments remain a browser preview; eligible certificates follow existing completion rules.',to:'/assessments',action:'Open assessments'}
 ],
 instructor: [
  {title:'Start in your course workspace',text:'Review assigned courses and their publication status. Existing permissions determine which edits are available.',to:'/studio/courses',action:'Open my courses'},
  {title:'Shape and review the curriculum',text:'Use the existing AI Course Creator for editable drafts where configured. Provider availability and human review still apply.',to:'/studio/ai-course',action:'Explore course drafting'},
  {title:'Understand learner progress',text:'Review authorized enrollments and progress for your assigned courses. Assignment grading is currently a browser preview.',to:'/studio/students',action:'Review students'}
 ],
 admin: [
  {title:'Review instructor subscriptions',text:'Find plan and payment records for instructors.',to:'/admin/demo-subscriptions',action:'Open subscriptions'},
  {title:'Manage instructor accounts',text:'Find instructors and review their account status.',to:'/admin/instructors',action:'Open instructors'},
  {title:'Inspect platform activity',text:'Review aggregate activity and platform health.',to:'/admin',action:'Open overview'}
 ]
};
export function WorkspaceGuide({role,onClose}) {
 const [step,setStep]=useState(0);
 const id=useId();
 const entries=workspaceGuides[role];
 if(!entries)return <Dialog title="Workspace guide" onClose={onClose}><p>No guide is available for this role.</p></Dialog>;
 const item=entries[step];
 return <Dialog title="Find your next step" onClose={onClose}><div className="product-guide"><p>A short guide to existing destinations. Selecting a step does not change your account or mark a task complete.</p><div className="product-guide-steps" role="group" aria-label="Workspace guide steps">{entries.map((entry,index)=><button type="button" key={entry.to} aria-pressed={step===index} aria-controls={id} onClick={()=>setStep(index)}><span>{step===index?'✓':'0'+(index+1)}</span>{entry.title}</button>)}</div><section id={id}><span className="vd-eyebrow">STEP {step+1} OF {entries.length}</span><h3>{item.title}</h3><p>{item.text}</p><Link className="button primary fit" to={item.to} onClick={onClose}>{item.action}</Link><p className="product-guide-status" role="status">{item.title} selected.</p></section><div className="product-guide-footer"><button type="button" className="button subtle" disabled={step===0} onClick={()=>setStep(n=>Math.max(0,n-1))}>Previous</button><button type="button" className="button subtle" disabled={step===entries.length-1} onClick={()=>setStep(n=>Math.min(entries.length-1,n+1))}>Next</button></div></div></Dialog>;
}

export function WorkspaceLayout() {
  const { user } = useApp();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('edunex-sidebar') === 'compact');
  const [drawer, setDrawer] = useState(false);
  const [guide,setGuide]=useState(false);
  const guideTrigger=useRef(null);
  const closeGuide=()=>{setGuide(false);guideTrigger.current?.focus();};
  const drawerToggle = useRef();
  const drawerClose = useRef();
  const { label: roleLabel, Icon, links: roleLinks } = roles[user.role];
  const demoWorkspace = inDemoWorkspace();
  const demoInstructor = demoWorkspace && user.role === 'instructor';
  const label = demoInstructor ? 'Demo Instructor Studio' : demoWorkspace ? 'Demo student workspace' : roleLabel;
  const links = demoInstructor ? roleLinks.filter(([path]) =>
    ['/studio/ai-course', '/studio', '/studio/courses', '/studio/course-videos', '/studio/demo-payments', '/studio/students', '/studio/assignments', '/schedule', '/messages'].includes(path)) : roleLinks;
  const all = [...links, ...account];
  const active = all.find(([path, , , end]) => end ? location.pathname === path : location.pathname === path || location.pathname.startsWith(path + '/'));
  const breadcrumb = active?.[1] || (location.pathname.startsWith('/videos/watch/') ? 'Video Learning' : location.pathname.startsWith('/learn/') ? 'Learning Player' : location.pathname.startsWith('/checkout/') ? 'Checkout' : 'Course Builder');
  const isPlayer = location.pathname.startsWith('/learn/');
  useEffect(() => setDrawer(false), [location.key]);
  useEffect(() => {
    if (!drawer) return;
    const mobile = window.matchMedia('(max-width: 870px)');
    if (!mobile.matches) { setDrawer(false); return; }
    drawerClose.current?.focus();
    const close = event => {
      if (event.key === 'Escape') { setDrawer(false); drawerToggle.current?.focus(); }
      if (event.key === 'Tab') {
        const options = [...document.querySelectorAll('.workspace-sidebar a[href], .workspace-sidebar button:not(.collapse-sidebar)')]
          .filter(element => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length > 0);
        if (!options.length) return;
        const outside = !options.includes(document.activeElement);
        if (event.shiftKey && (outside || document.activeElement === options[0])) { event.preventDefault(); options.at(-1).focus(); }
        if (!event.shiftKey && (outside || document.activeElement === options.at(-1))) { event.preventDefault(); options[0].focus(); }
      }
    };
    // A desktop sidebar is not a modal drawer; release its keyboard trap on resize.
    const resize = event => { if (!event.matches) setDrawer(false); };
    mobile.addEventListener?.('change', resize);
    window.addEventListener('keydown', close);
    return () => {
      mobile.removeEventListener?.('change', resize);
      window.removeEventListener('keydown', close);
    };
  }, [drawer]);
  const collapse = () => {
    setCollapsed(!collapsed);
    localStorage.setItem('edunex-sidebar', collapsed ? 'expanded' : 'compact');
  };
  const nav = (items, name) => <nav className="sidebar-links" aria-label={name}>{items.map(([path, text, LinkIcon, end]) => <NavLink key={path} to={path} end={end} title={text} aria-label={text}><LinkIcon size={19}/><span>{text}</span></NavLink>)}</nav>;
  return <div data-workspace-role={user.role} className={'workspace-shell visual-shell' + (collapsed ? ' compact' : '') + (drawer ? ' drawer-open' : '')}>
    <button className="workspace-shade" type="button" tabIndex={-1} aria-label="Close workspace navigation" onClick={() => setDrawer(false)}/>
    <aside className="workspace-sidebar" id="workspace-sidebar"><div className="workspace-brand"><Logo/><button className="icon-button close-drawer" ref={drawerClose} aria-label="Close navigation" onClick={() => { setDrawer(false); drawerToggle.current?.focus(); }}><X size={20}/></button></div>
      <div className="role-mark"><Icon size={17}/><span>{label}</span></div>
      <div className="sidebar-scroll">{(user.role === 'student' ? [['Learning', links.slice(0,3)], ['Videos and offline',links.slice(3,8)], ['AI and skills', links.slice(8,15)], ['Records and support', links.slice(15)]] : user.role === 'admin' ? [['Operations', links.slice(0,4)], ['Records and settings', links.slice(4)]] : [[label, links]]).map(([group, items]) => <section key={group} className="ux-nav-group"><h2>{group}</h2>{nav(items, group)}</section>)}<div className="sidebar-divider"/>{nav(account, 'Account navigation')}</div>
      <Link className="vd-sidebar-profile" to="/profile" title={user.name}><span className="vd-profile-monogram" aria-hidden="true">{user.name.split(/\s+/).slice(0,2).map(part => part[0]).join('').toUpperCase()}</span><span className="vd-sidebar-profile-copy"><strong>{user.name}</strong><small>{label}</small></span></Link>
      <div className={'sidebar-bottom' + (user.role === 'student' ? ' collapse-only' : '')}>{user.role !== 'student' && <Link to="/explore" aria-label="Explore courses" title="Explore courses"><Compass size={19}/><span>Explore courses</span></Link>}<button className="icon-button collapse-sidebar" onClick={collapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}>{collapsed ? <PanelLeftOpen size={19}/> : <PanelLeftClose size={19}/>}</button></div>
    </aside>
    <div className="workspace-body">
      <header className={'workspace-header' + (demoWorkspace ? ' demo-workspace-header' : '')}>
        <div className="workspace-crumb">
          <button className="icon-button open-drawer" ref={drawerToggle} aria-label="Open workspace navigation" aria-expanded={drawer} aria-controls="workspace-sidebar" onClick={() => setDrawer(!drawer)}><Menu size={22}/></button>
          <span>{label}</span><span className="crumb-divider">/</span><strong>{breadcrumb}</strong>
        </div>
        {demoWorkspace && <a className="text-link workspace-account-link" href="/login">Live account</a>}
        <div className="header-controls">
          <AnimatedButton type="button" className="button subtle product-guide-trigger" ref={guideTrigger} onClick={() => setGuide(true)}>Workspace guide</AnimatedButton>
          <DiscoveryPalette/><ThemeButton/><AccountControls/>
        </div>
      </header>
      <PageTransition revision={location.pathname} enabled={!isPlayer} className={'workspace-main main' + (isPlayer ? ' player-main' : '')} id="main-content">{isPlayer && <Link to="/learning" className="text-link back-to-learning"><ChevronLeft size={18}/> My Learning</Link>}<Outlet/></PageTransition>
    </div>
    {guide && <WorkspaceGuide role={user.role} onClose={closeGuide}/>}
  </div>;
}
