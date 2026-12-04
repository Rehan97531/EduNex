import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { date, Empty, ErrorLine, Loading, money, PageTitle } from '../../common';
import { api } from '../../services/api';
import { useAction, useLoad } from '../../hooks/useRequest';
import { useApp } from '../../context/AppContext';
import { inDemoWorkspace } from '../../utils/routes';

export function DemoPayments({ instructor = false, embedded = false, previous = false }) {
  const [params, setParams] = useSearchParams();
  const { demo } = useApp();
  const filters = new URLSearchParams();
  if (params.get('page')) filters.set('page', params.get('page'));
  if (instructor && params.get('status')) filters.set('status', params.get('status'));
  const path = (instructor ? '/studio' : '') + '/demo-payments';
  const { data, error, reload } = useLoad(path + '?' + filters);
  const action = useAction();

  useEffect(() => {
    const refresh=()=>{if(document.visibilityState==='visible')reload();};
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange',refresh);
    const timer=setInterval(refresh,30000);
    return ()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);clearInterval(timer);};
  }, [reload]);

  const page = number => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (number > 1) next.set('page', number);
    else next.delete('page');
    return next;
  });

  return <>
    {!embedded && <PageTitle title={previous ? 'Previous practice payments' : 'Demo Payments'} text={instructor ? 'View completed demo payments and review earlier pending requests.' : 'View your simulated course payments.'}>
      {!instructor && (previous
        ? <Link className="button subtle" to="/demo-payments">Open demo account</Link>
        : <Link className="button subtle" to={demo ? '/explore' : '/learning?view=demo'}>{demo ? 'Browse courses' : 'Open demo courses'}</Link>)}
    </PageTitle>}
    {!instructor && inDemoWorkspace() && <div className="row-actions">
      <a className="text-link" href="/demo-payments/history">Previous practice payments from Live</a>
    </div>}
    <section className="surface panel stack">
      <div className="section-heading">
        <h2>{instructor ? 'Submitted demo payments' : 'Your demo payments'}</h2>
        <div className="row-actions">
          {instructor && <label className="sort-label">Status<select aria-label="Filter by payment status" value={params.get('status') || ''} onChange={event => setParams(event.target.value ? { status: event.target.value } : {})}><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Successful or approved</option><option value="rejected">Rejected</option></select></label>}
          <button className="button subtle" onClick={reload}>Refresh</button>
        </div>
      </div>
      <ErrorLine>{action.error}</ErrorLine>
      {!data ? <Loading error={error}/> : data.items.length ? <div className="table-wrap"><table className="data-table">
        <thead><tr>{instructor && <th scope="col">Student</th>}<th scope="col">Course</th><th scope="col">Amount</th><th scope="col">Payment date</th><th scope="col">Status</th>{instructor && <th scope="col">Review</th>}</tr></thead>
        <tbody>{data.items.map(record => <tr key={record._id}>
          {instructor && <td><strong>{record.studentName}</strong><small>{record.studentEmail}</small></td>}
          <th scope="row">{record.courseTitle}{record.practiceOnly && <small>Practice payment · No charge</small>}</th>
          <td>{money(record.amount, record.currency)}</td><td>{date(record.createdAt)}</td>
          <td><span className={'tag capitalize' + (record.status === 'approved' ? ' status-ok' : '')}>{record.completion === 'automatic' ? 'Successful (Demo)' : record.status}</span></td>
          {instructor && <td>{record.status === 'pending' ? <div className="row-actions">{['approved', 'rejected'].map(status => <button key={status} className={'button ' + (status === 'approved' ? 'primary' : 'danger')} disabled={action.pending} onClick={() => action.run(async () => {
            try { await api(path + '/' + record._id, 'PATCH', { status }); }
            finally { reload(); }
          })}>{status === 'approved' ? 'Approve' : 'Reject'}</button>)}</div> : record.completion === 'automatic' ? 'Automatic' : 'Reviewed'}</td>}
        </tr>)}</tbody>
      </table></div> : <Empty>No demo payments to show.</Empty>}
      {data && (data.pages > 1 || data.page > 1) && <div className="pager">
        <button className="button subtle" disabled={data.page <= 1} onClick={() => page(data.page - 1)}>Previous</button><span>Page {data.page} of {data.pages}</span><button className="button subtle" disabled={data.page >= data.pages} onClick={() => page(data.page + 1)}>Next</button>
      </div>}
    </section>
  </>;
}
