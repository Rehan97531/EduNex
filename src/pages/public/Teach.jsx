import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { ErrorLine, PageTitle } from '../../common';
import { useApp } from '../../context/AppContext';
import { useAction } from '../../hooks/useRequest';

export function Teach() {
  const { user, demo, workspace, updateWorkspace } = useApp();
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const previous = user && workspace.applications[user._id];
  return <><PageTitle title="Teach on EduNex" text="Build a course that helps developers put their skills into practice."/>
    {demo && user?.role !== 'instructor' && user?.role !== 'admin' && <section className="surface panel stack">
      <h2>Start your Instructor Studio demo</h2>
      <p>Each instructor uses their own verified email. Select a plan and confirm the simulated payment to activate that instructor’s workspace.</p>
      <Link className="button primary fit" to={user ? '/pricing' : '/register?intent=instructor&next=%2Fpricing'}>{user ? 'Choose an instructor plan' : 'Create instructor sign-in'}</Link>
    </section>}
    <div className="split"><section className="surface panel"><span className="mini-icon"><GraduationCap size={22}/></span><h2>How teaching works</h2><ol className="teaching-list"><li>Plan a course around clear outcomes and practical work.</li><li>Build lessons and assessments in Instructor Studio.</li><li>Submit your course for an administrator to review.</li></ol>{user?.role === 'instructor' && <Link className="button primary" to="/studio">Open Instructor Studio</Link>}</section>
    <section className="surface panel"><h2>Prepare an application</h2><p>Application drafts are saved in this browser. An administrator approves instructor access.</p>
      {!user ? <Link className="button primary" to="/login?next=%2Fteach">Sign in to start</Link> : <form className="stack" onSubmit={e => {
        e.preventDefault();
        const draft = Object.fromEntries(new FormData(e.currentTarget));
        action.run(() => { updateWorkspace(old => ({ ...old, applications: { ...old.applications, [user._id]: draft } })); setSaved(true); });
      }}><label>Proposed topic<input required name="topic" defaultValue={previous?.topic} maxLength={100}/></label><label>Teaching experience and course idea<textarea required name="bio" defaultValue={previous?.bio} maxLength={1500}/></label><button className="button primary fit" disabled={action.pending}>Save application draft</button>{saved && <p role="status">Draft saved in this browser.</p>}<ErrorLine>{action.error}</ErrorLine></form>}
    </section></div>
  </>;
}
