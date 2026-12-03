import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, Building2, GraduationCap, Library, Lightbulb, Target } from 'lucide-react';
import { solutions } from '../../../data/saasMarketing';
const icons = { BriefcaseBusiness, Building2, GraduationCap, Library, Lightbulb, Target };
function AudienceIllustration({ index, Icon }) {
  const shapes = [
    'M80 75H240V175H80Z M104 101H215 M104 122H196 M104 143H205 M260 102H294V189H158',
    'M76 178V70H240V178 M105 91H152V123H105Z M168 91H215V123H168Z M105 140H215 M258 103V178H285V103Z',
    'M84 177V83H117V177 M129 177V65H166V177 M178 177V92H211V177 M224 177V75H260V177 M72 187H278',
    'M80 177V74H119V177 M130 177V89H169V177 M180 177V62H219V177 M230 177V93H268V177 M72 187H278',
    'M68 127H116 M153 127H201 M238 127H287 M83 72H111V100H83Z M168 111H196V139H168Z M253 151H281V179H253Z',
    'M85 68H236V176H85Z M110 95H204 M110 116H184 M110 137H210 M252 106H286V189H146',
  ];
  return <figure className={'lf-audience-illustration lf-audience-art-' + index}>
    <div className="lf-audience-artboard"><span className="lf-audience-symbol"><Icon size={30} strokeWidth={1.5} aria-hidden="true"/></span><svg viewBox="0 0 360 240" fill="none" aria-hidden="true"><rect x="48" y="42" width="264" height="168" rx="20" className="lf-art-frame"/><path d={shapes[index]} className="lf-art-path"/><circle cx="292" cy="56" r="6" className="lf-art-point"/></svg></div>
    <figcaption>Concept illustration—not a screenshot.</figcaption>
  </figure>;
}

export function Solutions() {
  return <div className="sm-container sm-page lf-solutions-page vd-marketing">
    <header className="sm-page-heading"><span className="sm-eyebrow">DIFFERENT TEACHING GOALS. A SHARED FOUNDATION.</span><h1>Learning takes<br/><em>many shapes.</em></h1><p>From one educator’s expertise to an institution’s training needs. Explore how the current LMS provides a foundation for our broader SaaS direction.</p><span className="sm-status"><i aria-hidden="true"/> Organization experiences are proposed—not activated</span></header>
    <div className="lf-audience-sections">{solutions.map((item, i) => {
      const Icon = icons[item.icon];
      return <article className={'lf-audience-section lf-audience-section-' + i} key={item.title}>
        <div className="lf-audience-copy"><span className="vd-audience-number" aria-hidden="true">0{i + 1}</span><span className="sm-tiny-label">PROPOSED USE CASE · EXISTING LMS FOUNDATION</span><h2>{item.title}</h2><h3>{item.line}</h3><p>{item.text}</p>
          <details><summary>Explore this learning workflow</summary><div className="sm-solution-workflow"><h4>Existing LMS foundation</h4><p>{item.workflow}</p></div></details>
          <div className="lf-audience-future"><span className="sm-planned-label">Planned · not activated</span><p>{item.future}</p></div>
          <Link className="sm-text-link" to="/features">See capability availability <ArrowRight size={17} aria-hidden="true"/><span className="sr-only"> for {item.title}</span></Link>
        </div>
        <AudienceIllustration index={i} Icon={Icon}/>
      </article>;
    })}</div>
    <section className="sm-inline-callout"><div><h2>A use case is a direction, not a deployment claim.</h2><p>These examples describe intended audiences. They do not imply existing organization customers, active private academies or institutional integrations.</p></div><Link className="sm-text-link" to="/features">Explore the current LMS <ArrowRight size={18} aria-hidden="true"/></Link></section>
  </div>;
}
