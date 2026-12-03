import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, PageTitle } from '../../common';
import { api } from '../../services/api';
import { useLoad, useAction } from '../../hooks/useRequest';
import { Dialog } from '../../components/common/Dialog';

export function CertificatesAdmin() {
  const { data, error, reload } = useLoad('/studio/certificates');
  const [search, setSearch] = useState('');
  const [selected, select] = useState(null);
  const action = useAction();
  const query = search.trim().toLowerCase();
  const rows = data?.filter(row => [row.holder, row.course, row.code].some(value => value.toLowerCase().includes(query))) || [];
  return <><PageTitle title="Certificate management" text="Inspect issued certificates and verify or revoke credentials."><Link className="button subtle" to="/certificates">Public verification</Link></PageTitle>
    <section className="surface panel"><div className="section-heading"><h2>Issued certificates</h2><label className="sort-label">Search<input value={search} placeholder="Learner, course, or code" onChange={e => setSearch(e.target.value)}/></label></div>
      {!data ? <Loading error={error}/> : rows.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Certificate</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>{rows.map(row => <tr key={row.code}><th scope="row">{row.holder}<small>{row.course}</small></th><td>{date(row.issuedAt)}</td><td><span className={'tag ' + (row.status === 'valid' ? 'status-ok' : '')}>{row.status}</span></td><td><div className="row-actions"><Link className="button subtle" to={'/certificates/' + row.code}>Verify</Link>{row.status === 'valid' && <button className="button danger" onClick={() => select(row)}>Revoke</button>}</div></td></tr>)}</tbody></table></div> : <Empty icon={Award}>{query ? 'No certificates match your search.' : 'No certificates have been issued.'}</Empty>}
    </section>
    {selected && <Dialog title="Revoke certificate?" onClose={() => select(null)}><p>{selected.holder}’s certificate for {selected.course} will stop passing public verification.</p><div className="row-actions"><button className="button subtle" onClick={() => select(null)}>Cancel</button><button className="button danger" disabled={action.pending} onClick={() => action.run(async () => { await api('/studio/certificates/' + selected.code + '/revoke', 'POST'); select(null); reload(); })}>Revoke certificate</button></div><ErrorLine>{action.error}</ErrorLine></Dialog>}
  </>;
}
