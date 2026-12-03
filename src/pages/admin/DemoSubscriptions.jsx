import { useState } from 'react';
import { api, date, Empty, ErrorLine, Loading, money, PageTitle, useAction } from '../../common';
import { Dialog } from '../../components/common/Dialog';
import { useLoad } from '../../hooks/useRequest';

export function DemoSubscriptions() {
  const [target, setTarget] = useState(null);
  const assign = useAction();
  const [page, setPage] = useState(1);
  const { data, error, pending, reload } = useLoad('/admin/demo-subscriptions?page=' + page);

  return <>
    <PageTitle title="Instructor subscriptions" text="Review simulated subscription payments and remaining access time.">
      <button type="button" className="button subtle" onClick={reload} disabled={pending}>{pending ? 'Refreshing…' : 'Refresh records'}</button>
    </PageTitle>
    {!data ? <Loading error={error}/> : !data.items.length ? <Empty>No demo subscriptions recorded on this page.</Empty> :
      <section className="surface panel">
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th scope="col">Instructor</th><th scope="col">Plan</th><th scope="col">Demo amount</th><th scope="col">Activated</th><th scope="col">Expires</th><th scope="col">Remaining</th><th scope="col">Status</th><th scope="col">Previous payments</th></tr></thead>
          <tbody>{data.items.map(item => <tr key={item.id}>
            <th scope="row">{item.name}{item.adminTest && <small>{item.linkedLogin ? 'Admin payment assigned to login' : 'Admin test payment'}</small>}{item.adminTest && !item.linkedLogin && item.status === 'Active' && <button type="button" className="button subtle" onClick={() => { assign.clearError(); setTarget(item); }}>Assign to verified login</button>}<small>{item.id}</small>{item.sourceAccountId && <small>Opened from account {item.sourceAccountId}</small>}</th>
            <td>{item.plan}</td><td>{money(item.amountCents, item.currency)}</td>
            <td>{date(item.startsAt)}</td><td>{date(item.expiresAt)}</td>
            <td>{item.daysRemaining} {item.daysRemaining === 1 ? 'day' : 'days'}</td>
            <td><span className={'tag' + (item.status === 'Active' ? ' status-ok' : item.status === 'Expired' ? ' status-warning' : ' status-danger')}>{item.status}</span></td>
            <td>{item.history?.length ? <details><summary>{item.history.length} previous</summary>
              <ul>{item.history.map((payment, index) => <li key={payment.startsAt + ':' + index}>
                {payment.plan} · {money(payment.amountCents, payment.currency)} · {date(payment.startsAt)}
              </li>)}</ul>
            </details> : '—'}</td>
          </tr>)}</tbody>
        </table></div>
      </section>}
    {target && <Dialog title="Assign demo payment to a login" onClose={() => setTarget(null)}>
      <p>Assign {target.plan} for {target.name} to an existing verified login. The original payment date and expiry are kept.</p>
      <form className="stack" onSubmit={event => {
        event.preventDefault();
        const email = new FormData(event.currentTarget).get('email');
        assign.run(async () => {
          await api('/admin/demo-subscriptions/'+target.id+'/assign', 'POST', {email});
          setTarget(null); reload();
        });
      }}>
        <label>Verified account email<input type="email" name="email" required/></label>
        <button type="submit" className="button primary fit" disabled={assign.pending}>Assign payment</button>
        <ErrorLine>{assign.error}</ErrorLine>
      </form>
    </Dialog>}
    {data && (data.pages > 1 || page > 1) && <div className="row-actions" aria-label="Subscription pages">
      <button type="button" className="button subtle" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {data.pages}</span>
      <button type="button" className="button subtle" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
  </>;
}
