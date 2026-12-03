import { StaggerContainer } from '../../components/motion/Motion';
import {useEffect} from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, UserRoundCheck, Users, WalletCards } from 'lucide-react';
import { Empty, Loading, PageTitle, Stat } from '../../common';
import { SeriesChart } from '../../components/charts/Charts';
import { useLoad } from '../../hooks/useRequest';
import { saveBlob } from '../../services/demoFiles';
const currency = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
const providerNames = { openai:'OpenAI', anthropic:'Claude', groq:'Groq', 'course-search':'Course reference' };
const adminSections = [
  ['Accounts', [['Instructors','/admin/instructors'],['Instructor subscriptions','/admin/demo-subscriptions']]],
  ['Platform operations', [['AI configuration','/admin/ai'],['Audit log','/admin/audit']]],
];
const labels = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
const COLORS = { violet: 'var(--chart-purple)', blue: 'var(--chart-blue)', green: 'var(--emerald)' };

function lastMonths(months) {
  const now = new Date();
  return Array.from({ length: months }, (_, index) => {
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + index - months + 1, 1));
    return { key: month.toISOString().slice(0, 7), label: labels.format(month) };
  });
}
function chartInputs(data) {
  const revenueTrend=data.demoMode?(data.demoRevenueTrend||[]):data.revenueTrend;
  const months = lastMonths(6).map(point => ({ ...point, revenue: (revenueTrend.find(row => row._id === point.key)?.amount || 0) / 100 }));
  const trend = Object.values(data.trend.reduce((rows, point) => {
    const day = point._id.date;
    const item = rows[day] || { label: day.slice(5), enrollments: 0, completions: 0 };
    item[point._id.type === 'Enrollment' ? 'enrollments' : 'completions'] = point.count;
    rows[day] = item;
    return rows;
  }, {}));
  return { months, trend: trend.length ? trend : [{ label: 'Last 30 days', enrollments: 0, completions: 0 }] };
}
function AdminCharts({ data }) {
  const { months, trend } = chartInputs(data);
  return <div className="chart-grid equal"><section className="surface panel"><h2>{data.demoMode?'Monthly revenue (Demo)':'Monthly revenue'}</h2><p>{data.demoMode?'Successful demo course purchases in USD':'Recorded non-refunded USD orders; provider environment classification is not certified'}</p><SeriesChart data={months} series={[{ key: 'revenue', name: data.demoMode?'Demo revenue':'Revenue', color: COLORS.violet }]} value={currency}/></section>
    <section className="surface panel"><h2>Learning activity</h2><p>Enrollments and completions in the last 30 days</p><SeriesChart data={trend} labels series={[{ key: 'enrollments', name: 'Enrollments', color: COLORS.blue }, { key: 'completions', name: 'Completions', color: COLORS.green }]}/></section>
  </div>;
}
export function AdminOverview() {
  const { data, error, pending, reload } = useLoad('/admin/subscription-overview');
  useEffect(()=>{
    const refresh=()=>{if(document.visibilityState==='visible')reload();};
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    const timer=setInterval(refresh,30000);
    return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);clearInterval(timer);};
  },[reload]);
  const health = useLoad('/health');
  if (!data) return <Loading error={error}/>;
  const { subscriptions } = data;
  const payments = subscriptions?.payments || [];
  const total = payments.reduce((sum, item) => sum + item.amount, 0) / 100;
  const paymentCount = payments.reduce((sum, item) => sum + item.count, 0);
  const months = lastMonths(6).map(point => ({ ...point, revenue: (payments.find(row => row._id === point.key)?.amount || 0) / 100 }));
  return <div className="vd-dashboard admin-dashboard">
    <div className="en-dashboard-welcome vd-welcome vd-admin-welcome"><span className="vd-eyebrow">PLATFORM OPERATIONS</span>
      <PageTitle title="Platform overview" text="Review instructor accounts and EduNex subscriptions.">
        <button type="button" className="button subtle" onClick={reload} disabled={pending}>{pending ? 'Refreshing…' : 'Refresh overview'}</button>
        <Link className="button primary" to="/admin/demo-subscriptions">Instructor subscriptions</Link>
      </PageTitle>
    </div>
    <StaggerContainer className="stat-grid vd-metrics">
      <Stat animated to="/admin/instructors" label="Total instructors" value={data.instructors} icon={Users} tone="blue"/>
      <Stat animated label="Active instructor accounts" value={data.activeInstructors} icon={GraduationCap}/>
      {subscriptions && <><Stat animated label="Active demo subscriptions" value={subscriptions.active[0]?.count || 0} icon={UserRoundCheck}/>
      <Stat animated label="Subscription revenue (Demo)" value={currency(total)} icon={WalletCards} tone="orange"/>
      <Stat animated label="Recorded demo subscription payments" value={paymentCount} icon={WalletCards} tone="emerald"/></>}
    </StaggerContainer>
    <div className="vd-admin-analysis">
      <section className="vd-main-analytics surface panel stack">
        <h2>EduNex subscription payments</h2>
        {subscriptions ? <><p>Simulated instructor payments in USD, including recorded renewals.</p>
        <SeriesChart data={months} series={[{ key: 'revenue', name: 'Demo subscription payments', color: COLORS.violet }]} value={currency}/></> : <p>Live instructor subscription payments are unavailable.</p>}
        <div className="data-row"><span>API and database</span><strong>{health.data ? 'Online' : health.error ? 'Unavailable' : 'Checking'}</strong></div>
      </section>
      <aside className="vd-admin-actions"><span className="vd-eyebrow">QUICK ACCESS</span><div className="admin-shortcuts">{adminSections.map(([name, links]) => <section key={name} className="surface panel ux-panel"><h2>{name}</h2>{links.map(([label,href]) => <Link key={href} className="data-row" to={href}>{label}<span aria-hidden="true">›</span></Link>)}</section>)}</div></aside>
    </div>
  </div>;
}
export function AdminReports() {
  const { data, error } = useLoad('/studio/reports');
  if (!data) return <Loading error={error}/>;
  const done = data.enrollments ? Math.round(100 * data.completions / data.enrollments) : 0;
  const items = data.items;
  const exportReport = () => {
    const csvValue = value => '"' + String(value).replace(/^[=+@\-\t\r]/, match => "'" + match).replaceAll('"', '""') + '"';
    const lines = [['Course', 'Enrolled', 'Started', 'Completed', 'Revenue USD'], ...items.map(c => [c.title, c.metrics.enrolled, c.metrics.engaged, c.metrics.finished, (c.revenue / 100).toFixed(2)])];
    saveBlob(new Blob([lines.map(row => row.map(csvValue).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'edunex-course-report.csv');
  };
  return <><PageTitle title="Reports & analytics" text="Review enrollment trends, completion rates, and tutor usage."><button className="button primary" onClick={exportReport} disabled={!items.length}>Export course CSV</button></PageTitle>
    <div className="stat-grid"><Stat label="Your courses" value={items.length} icon={Users}/><Stat label="Active enrollments" value={data.enrollments} icon={GraduationCap} tone="blue"/><Stat label="Recorded completions" value={data.completions} icon={BookOpen} tone="emerald"/><Stat label="Completion rate" value={done + '%'} icon={UserRoundCheck}/></div>
    <AdminCharts data={data}/>
    <div className="split"><section className="surface panel"><h2>Course performance</h2>{items.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Course</th><th scope="col">Enrolled</th><th scope="col">Completion</th></tr></thead><tbody>{items.map(c => <tr key={c._id}><th scope="row">{c.title}</th><td>{c.metrics.enrolled}</td><td>{c.metrics.enrolled ? Math.round(100 * c.metrics.finished / c.metrics.enrolled) : 0}%</td></tr>)}</tbody></table></div> : <Empty>No course data.</Empty>}</section>
    <section className="surface panel"><h2>AI Tutor usage</h2>{data.ai.length ? data.ai.map(p => <div className="data-row" key={p._id}><strong>{providerNames[p._id] || 'Other provider'}</strong><span>{p.requests} replies · {p.tokens} tokens{Number.isFinite(data.aiCostRates?.[p._id]) && ' · Est. ' + new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:4}).format(p.tokens * data.aiCostRates[p._id] / 1_000_000)}</span></div>) : <p>No tutor activity recorded.</p>}</section></div>
  </>;
}
