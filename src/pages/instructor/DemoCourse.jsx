import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, ErrorLine, PageTitle, useAction } from '../../common';
import { useApp } from '../../context/AppContext';

export function DemoCourse() {
  const { demo, user } = useApp();
  const navigate = useNavigate();
  const action = useAction();

  if (!demo || !user?.demoSubscription) return <Navigate to="/studio/courses" replace/>;

  return <>
    <Link className="text-link" to="/studio/courses">Back to My Courses</Link>
    <PageTitle title="Add a demo course" text="Create a private draft in your Instructor Studio. Demo courses stay out of the public catalog."/>
    <form className="surface panel stack" onSubmit={event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      action.run(async () => {
        const course = await api('/studio/demo-courses', 'POST', fields);
        navigate('/studio/' + course._id, { replace: true });
      });
    }}>
      <label>Course title<input name="title" required maxLength={100}/></label>
      <label>Short description<input name="subtitle" required maxLength={240}/></label>
      <label>First lesson<textarea name="content" required rows={6} maxLength={6000}/></label>
      <ErrorLine>{action.error}</ErrorLine>
      <button className="button primary fit" disabled={action.pending}>{action.pending ? 'Saving draft…' : 'Save private draft'}</button>
    </form>
  </>;
}
