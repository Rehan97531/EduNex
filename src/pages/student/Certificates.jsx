import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Download, Link2 } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { useLoad, useAction } from '../../hooks/useRequest';
import { Dialog } from '../../components/common/Dialog';
import { skillEvidence } from '../../data/skillEvidence';
import { downloadCertificate } from '../../services/certificatePdf';

export function Certificates() {
  const learning = useLoad('/me/learning');
  const insights = useLoad('/me/insights');
  const skills = skillEvidence(insights.data?.courses).filter(skill=>skill.verified);
  const [selected, select] = useState(null);
  const [copied, setCopied] = useState('');
  const action = useAction();
  const items = learning.data?.items.filter(c => c.certificate);
  const share = certificate => action.run(async () => {
    await navigator.clipboard.writeText(window.location.origin + '/certificates/' + certificate.code);
    setCopied(certificate.code);
  });
  return <><PageTitle title="Certificates" text="View and share your verified course achievements."><Link className="button subtle" to="/certificates">Verify a certificate</Link></PageTitle>
    {skills.length>0 && <section className="surface panel stack ux-panel"><h2>Skill Passport</h2><p>Topics backed by completed coursework, a passed assessment and an active course certificate.</p>
      <div className="row-actions">{skills.map(skill=><Link className="button subtle" key={skill.id} to={'/skills?skill='+skill.id}>{skill.title}</Link>)}</div>
    </section>}
    <ErrorLine>{action.error}</ErrorLine>{!items ? <Loading error={learning.error}/> : items.length ? <div className="certificate-grid">{items.map(course => <article key={course._id} className="surface certificate-card"><div className="certificate-icon"><Award size={44} strokeWidth={1.45}/></div><div className="panel"><h2>{course.title}</h2><p>{date(course.certificate.issuedAt)} · {course.certificate.instructor || course.instructor}</p><small className="break-word">Verification ID · {course.certificate.code}</small><div className="row-actions"><button className="button primary" onClick={() => select(course)}>Preview</button><button className="button subtle" onClick={() => action.run(() => downloadCertificate(course.certificate, course.instructor))}><Download size={17}/> Download PDF</button><button className="button subtle" onClick={() => share(course.certificate)}><Link2 size={17}/> {copied === course.certificate.code ? 'Link copied' : 'Share'}</button></div></div></article>)}</div> : <Empty icon={Award}>Finish an eligible course to earn your first certificate. <Link className="text-link" to="/learning">Go to My Learning</Link></Empty>}
    {selected && <Dialog title="Certificate preview" onClose={() => select(null)}><div className="certificate-preview"><Award size={35}/><h2>Certificate of completion</h2><p>Awarded to</p><strong>{selected.certificate.holder}</strong><p>for completing {selected.title}</p><small>{date(selected.certificate.issuedAt)} · {selected.certificate.instructor || selected.instructor}</small><small className="break-word">{selected.certificate.code}</small></div><Link className="text-link" to={'/certificates/' + selected.certificate.code}>Open verification page</Link></Dialog>}
  </>;
}
