import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Logo } from '../../common';
import { marketingLinks } from '../../data/saasMarketing';
export function SaasFooter({ landing }) {
  if (landing) return <footer className="sm-footer el-footer">
    <div className="sm-container">
      <div className="el-footer-grid" data-motion-stagger>
        <div><Logo/><p>Tools for creating courses, teaching, and following learner progress.</p></div>
        <nav aria-label="Platform footer links"><h2>Platform</h2>
          <a href="#features">Features</a>
          <a href="#solutions">Workspace preview</a>
          <a href="#live-learning">Live classes roadmap</a>
          <a href="#ai-learning">AI learning</a>
          <Link to="/features#courses">Course management</Link>
          <a href="#pricing">Academy pricing</a>
        </nav>
        <nav aria-label="Solutions footer links"><h2>Solutions</h2>
          <Link to="/teach">For instructors</Link>
          <Link to="/explore">For students</Link>
          <Link to="/features#organizations">For academies</Link>
        </nav>
        <nav aria-label="Resources footer links"><h2>Resources</h2>
          <Link to="/about">About us</Link>
          <Link to="/contact">Contact</Link>
          <a href="#faq">FAQs</a>
          <Link to="/explore">Course catalog</Link>
          <Link to="/learning-hub">Learning hub</Link>
          <Link to="/certificates">Verify a certificate</Link>
        </nav>
        <nav aria-label="Legal information"><h2>Legal</h2>
          <span>Privacy policy · unpublished</span>
          <span>Terms and conditions · unpublished</span>
        </nav>
      </div>
      <div className="el-footer-bottom">© {new Date().getFullYear()} EduNex</div>
    </div>
  </footer>;

  return <footer className="sm-footer lf-footer">
    <div className="sm-container">
      <div className="sm-footer-top">
        <div className="sm-footer-brand">
          <Logo/>
          <p>Learning at the center.<br/>Your business on the horizon.</p>
          <span className="sm-status"><i aria-hidden="true"/> SaaS features in development</span>
        </div>
        <div className="sm-footer-links">
          <nav aria-label="Product links"><h2>Product & direction</h2>
            {marketingLinks.map(item => <Link key={item.to} to={item.to}>{item.label}</Link>)}
          </nav>
          <nav aria-label="Existing LMS links"><h2>Keep learning</h2>
            <Link to="/learning-hub">Learning hub</Link>
            <Link to="/explore">Course catalog <ArrowUpRight size={13} aria-hidden="true"/></Link>
            <Link to="/teach">Teach on EduNex</Link>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Create a Student account</Link>
            <Link to="/certificates">Verify a certificate</Link>
          </nav>
        </div>
      </div>
      <div className="sm-footer-bottom">
        <span>EduNex · Complete LMS SaaS is our product direction.</span>
        <span>Existing LMS available. Organization activation and subscription purchases are not enabled.</span>
      </div>
    </div>
  </footer>;
}
