import { Link, Outlet, useLocation } from 'react-router-dom';
import { PageTransition } from '../components/motion/Motion';
import { Logo } from '../common';
import { PublicHeader } from '../components/layout/Header';
export function PublicLayout() {
  const location = useLocation();
  return <><PublicHeader/><PageTransition revision={location.pathname} id="main-content" className={'shell main public-main en-public-page' + (location.pathname === '/' ? ' landing-main' : '')}><Outlet/></PageTransition>
    <footer className="site-footer"><div className="shell"><div><Logo/><p>Practical learning for developers.</p></div><nav aria-label="Footer"><Link to="/explore">Course catalog</Link><Link to="/teach">Become an instructor</Link><Link to="/certificates">Verify a certificate</Link></nav></div></footer>
  </>;
}
