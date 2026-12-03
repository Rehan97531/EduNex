import { Link } from 'react-router-dom';
import { date, Empty, Loading, money, PageTitle } from '../../common';
import { useLoad } from '../../hooks/useRequest';

export function InstructorSubscription() {
  const { data, error } = useLoad('/auth/instructor-subscription');
  const current = data?.current;
  return <>
    <PageTitle title="My subscription" text="Review your instructor plan and demo payment history.">
      <Link className="button subtle" to="/pricing">View plans</Link>
    </PageTitle>
    {!data ? <Loading error={error}/> : !current ? <Empty>No instructor demo subscription is linked to this workspace.</Empty> :
      <section className="surface panel stack">
        <h2>{current.plan}</h2>
        <p>{current.status} · {current.daysRemaining} days remaining · Expires {date(current.expiresAt)}</p>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th scope="col">Plan</th><th scope="col">Demo payment</th><th scope="col">Paid on</th><th scope="col">Status</th></tr></thead>
          <tbody>{[current,...data.history].map((item,index) => <tr key={item.startsAt+':'+index}>
            <th scope="row">{item.plan}</th><td>{money(item.amountCents,item.currency)}</td><td>{date(item.startsAt)}</td><td>{item.status}</td>
          </tr>)}</tbody>
        </table></div>
      </section>}
  </>;
}
