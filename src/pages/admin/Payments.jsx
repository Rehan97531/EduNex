import { useState } from 'react';
import { Download, WalletCards } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, money, PageTitle } from '../../common';
import { api } from '../../services/api';
import { useLoad, useAction } from '../../hooks/useRequest';
import { Dialog } from '../../components/common/Dialog';
import { saveBlob } from '../../services/demoFiles';
const choices = [['all', 'All payments'], ['paid', 'Successful'], ['pending', 'Pending'], ['failed', 'Failed'], ['refunds', 'Refund requests'], ['refunded', 'Refunded']];
export function Payments() {
  const [filter, setFilter] = useState('all');
  const [page,setPage]=useState(1);
  const { data, error, reload } = useLoad('/studio/orders?'+new URLSearchParams({page,status:filter}));
  const [selected, select] = useState(null);
  const action = useAction();
  const rows = data?.items;
  const exportPayments = () => {
    const escape = value => '"' + String(value).replace(/^[=+@\-\t\r]/, prefix => "'" + prefix).replaceAll('"', '""') + '"';
    const lines = [['Order', 'Course', 'Student', 'Email', 'Amount', 'Currency', 'Status', 'Date'], ...rows.map(o => [o._id, o.title, o.studentName || '', o.studentEmail || '', (o.amount / 100).toFixed(2), o.currency, o.status, o.createdAt])];
    saveBlob(new Blob([lines.map(row => row.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'edunex-payments.csv');
  };
  return <><PageTitle title="Student course payments" text="Inspect transactions and review refund decisions."><button className="button subtle" disabled={!rows?.length} onClick={exportPayments}><Download size={17}/> Export page CSV</button></PageTitle><div className="pills" aria-label="Payment status">{choices.map(([key, text]) => <button key={key} aria-pressed={key === filter} className={key === filter ? 'selected' : ''} onClick={() => {setPage(1);setFilter(key);}}>{text}</button>)}</div>
    {!data ? <Loading error={error}/> : rows.length ? <section className="surface panel"><h2>Transactions</h2><div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Order</th><th scope="col">Student</th><th scope="col">Amount</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Refund</th></tr></thead><tbody>{rows.map(o => <tr key={o._id}><th scope="row">{o.title}<small>{o._id}</small></th><td>{o.studentName || 'Student account'}<small>{o.studentEmail}</small></td><td>{money(o.amount, o.currency)}</td><td>{date(o.createdAt)}</td><td><span className={'tag capitalize ' + (o.status === 'paid' ? 'status-ok' : '')}>{o.status}</span></td><td>{o.status === 'paid' && ['requested', 'submitted'].includes(o.refundStatus) ? <button className="button subtle" onClick={() => select(o)}>{o.refundStatus === 'requested' ? 'Review refund' : 'Retry refund'}</button> : o.refundStatus || '—'}</td></tr>)}</tbody></table></div></section> : <Empty icon={WalletCards}>No transactions match this view.</Empty>}
    {data&&(page>1||data.pages>1)&&<div className="pager">
      <button className="button subtle" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button>
      <span>Page {page} of {data.pages}</span>
      <button className="button subtle" disabled={page>=data.pages} onClick={()=>setPage(page+1)}>Next</button>
    </div>}
    {selected && <Dialog title="Refund decision" onClose={() => select(null)}><p>{selected.title} · {money(selected.amount, selected.currency)}</p><p>Approving requests a refund from Stripe. Access changes after Stripe verifies it.</p>
      <div className="row-actions">{(selected.refundStatus === 'requested' ? [true, false] : [true]).map(approve => <button className={'button ' + (approve ? 'danger' : 'subtle')} key={String(approve)} disabled={action.pending} onClick={() => action.run(async () => { await api('/studio/orders/' + selected._id + '/refund', 'POST', { approve }); reload(); select(null); })}>{approve ? selected.refundStatus === 'submitted' ? 'Retry refund' : 'Approve refund' : 'Decline request'}</button>)}</div><ErrorLine>{action.error}</ErrorLine></Dialog>}
  </>;
}
