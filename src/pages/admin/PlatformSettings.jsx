import { useState } from 'react';
import { Bell, CreditCard, ShieldCheck, Sparkles } from 'lucide-react';
import { ErrorLine, Loading, PageTitle } from '../../common';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { useLoad, useAction } from '../../hooks/useRequest';

const providerLabels = {openai:'OpenAI GPT',anthropic:'Claude',groq:'Groq'};
const providerStatus = {available:'Available',not_configured:'Not configured',disabled:'Disabled',rate_limited:'Rate limited',
  quota_exhausted:'Quota exhausted',unavailable:'Temporarily unavailable',misconfigured:'Configuration required',model_unavailable:'Model unavailable'};
const count = value => Intl.NumberFormat().format(value);
const cost = value => new Intl.NumberFormat(undefined,{style:'currency',currency:'USD',maximumFractionDigits:6}).format(value);

function CourseRoutingMonitor() {
  const {data,error,reload}=useLoad('/admin/ai-course-monitoring');
  if(!data)return <Loading error={error}/>;
  const generations=Object.fromEntries(data.generations.map(row=>[row._id,row.count]));
  return <section className="surface panel stack" aria-labelledby="course-routing-heading">
    <div className="section-heading"><div><h2 id="course-routing-heading">AI Course Creator monitoring</h2>
      <p>Last 30 days of routed course activity.</p></div>
      <button type="button" className="button subtle" onClick={reload}>Refresh</button></div>
    <div className="row-actions">
      <span className="tag">{count(data.totalRequests)} provider requests</span>
      <span className="tag">{count(generations.succeeded||0)} completed generations</span>
      <span className="tag">{count(generations.failed||0)} failed generations</span>
    </div>
    <div className="live-table"><table>
     <thead><tr><th scope="col">Provider</th><th scope="col">Status</th><th scope="col">Requests</th><th scope="col">Avg. response</th><th scope="col">Reported tokens</th><th scope="col">Est. cost</th></tr></thead>
     <tbody>{data.states.map(state=>{
      const usage=data.usage.find(row=>row._id===state.id);
      return <tr key={state.id}>
       <th scope="row">{providerLabels[state.id]}</th>
       <td>{providerStatus[state.status]}
        {state.retryAt && <small> · {new Date(state.retryAt).toLocaleString()}</small>}
        {state.rateWindow?.length>0 && <small> · {state.rateWindow.map(window=>count(window.remaining)+' '+window.unit+' remaining').join(', ')}</small>}</td>
       <td>{count(usage?.requests||0)}</td><td>{usage?(usage.averageMs/1000).toFixed(2)+' s':'—'}</td>
       <td>{usage?count(usage.tokens):'—'}</td><td>{usage?.costSamples?cost(usage.estimatedCost):'—'}</td>
      </tr>;
     })}</tbody>
    </table></div>
    <small>Provider rate windows are separate from billing credits. Costs cover reported tokens where a blended rate was configured and may be partial.</small>
    <details><summary>Provider switching history</summary>
     {data.switches.length?<ul>{data.switches.map((item,i)=><li key={i}>{providerLabels[item.from] || item.from} → {providerLabels[item.to] || item.to} · {item.errorCode} · {new Date(item.createdAt).toLocaleString()}</li>)}</ul>:<p>No switches recorded yet.</p>}
    </details>
    <details><summary>Recent API errors</summary>
     {data.errors.length?<ul>{data.errors.map((item,i)=><li key={i}>{providerLabels[item.provider] || item.provider} · {item.errorCode || 'Unknown error'}{item.providerHttpStatus?' · HTTP '+item.providerHttpStatus:''} · {new Date(item.createdAt).toLocaleString()}</li>)}</ul>:<p>No provider errors recorded yet.</p>}
    </details>
    <details><summary>Requests by instructor or administrator</summary>
     {data.instructors.length?<ul>{data.instructors.map((item,i)=><li key={i}>{item.name || 'Account unavailable'} · {item.role || 'Former account'} · {count(item.requests)} requests</li>)}</ul>:<p>No account usage recorded yet.</p>}
    </details>
    <ErrorLine>{error}</ErrorLine>
  </section>;
}

export function PlatformSettings({ aiOnly = false }) {
  const { workspace, updateWorkspace } = useApp();
  const result = useLoad('/admin/configuration');
  const tutor = useLoad('/admin/overview');
  const real = useAction();
  const automation = useAction();
  const mail = useAction();
  const [mailMessage, setMailMessage] = useState('');
  const [saved, setSaved] = useState('');
  if (!result.data || !tutor.data) return <Loading error={result.error || tutor.error}/>;
  const config = result.data;
  const draft = workspace.settings;
  return <><PageTitle title={aiOnly ? 'AI Configuration' : 'Platform settings'} text={aiOnly ? 'Review course generation and manage Tutor usage.' : 'Configure the tutor and review provider and policy settings.'}/>
    <div className={aiOnly ? 'stack' : 'split'}>{!aiOnly && <><section className="surface panel"><h2 className="inline-icon"><CreditCard size={20}/> Payment provider</h2><div className="data-row"><span>Stripe checkout</span><span className={'tag ' + (config.stripe ? 'status-ok' : '')}>{config.stripe ? 'Configured' : 'Setup required'}</span></div><div className="data-row"><span>Checkout currency</span><strong>USD</strong></div><p>Payment credentials and webhook secrets are managed through the server environment.</p></section>
    <section className="surface panel"><h2 className="inline-icon"><ShieldCheck size={20}/> Security</h2><div className="data-row"><span>App mode</span><strong>{config.demo ? 'Local demo' : 'Standard'}</strong></div><div className="data-row"><span>HTTPS-only cookies in this environment</span><strong>{config.secure ? 'Enabled' : 'Development mode'}</strong></div><p>Role and course access checks are applied by the API.</p></section></>}
    <section className="surface panel"><h2 className="inline-icon"><Sparkles size={20}/> AI Tutor</h2><p>{[config.openAI && 'GPT available', config.claude && 'Claude available', config.groq && 'GPT-OSS (Groq) available'].filter(Boolean).join(' · ') || 'Course reference mode active.'}</p><form className="stack" onSubmit={e => { e.preventDefault(); const fields = new FormData(e.currentTarget); const limit = Number(fields.get('limit')); const aiCostRates = Object.fromEntries(['openai','anthropic','groq'].filter(provider => fields.get(provider) !== '').map(provider => [provider, Number(fields.get(provider))])); real.run(async () => { await api('/admin/settings', 'PATCH', { aiLimit: limit, aiProvider: fields.get('provider'), aiCostRates }); setSaved('Tutor quota saved.'); tutor.reload(); }); }}>
      <label>Default AI provider<select name="provider" defaultValue={config.aiProvider}><option value="">First configured provider</option><option value="openai">GPT</option><option value="anthropic">Claude</option><option value="groq">GPT-OSS (Groq)</option></select></label><label>Requests per student per day<input defaultValue={tutor.data.aiLimit} type="number" min="0" max="1000" name="limit" required/></label><fieldset className="stack"><legend>Optional blended rates in USD per million tokens</legend><div className="field-grid">{[['openai','GPT'],['anthropic','Claude'],['groq','Groq']].map(([provider,label]) => <label key={provider}>{label}<input type="number" min="0" max="1000" step="0.001" name={provider} defaultValue={tutor.data.aiCostRates?.[provider]}/></label>)}</div></fieldset><button className="button primary fit" disabled={real.pending}>Save AI settings</button></form></section>
    {!aiOnly && <section className="surface panel"><h2 className="inline-icon"><Bell size={20}/> Notifications</h2><p>Account email · {config.mail ? 'SMTP configured' : 'SMTP setup required'}</p>
      <p>Instructor and student accounts use this service for verification and password reset.{config.demo && ' In this local demo, .test addresses use on-screen links.'}</p>
      {!config.mailTest && <p>Set SMTP_TEST_TO to the test inbox in the server environment.</p>}
      <button className="button subtle fit" type="button" disabled={!config.mail || !config.mailTest || mail.pending}
        onClick={() => { setMailMessage(''); mail.run(async () => {
          setMailMessage((await api('/admin/configuration/email-test', 'POST')).message);
        }); }}>{mail.pending ? 'Sending…' : 'Send test email'}</button>
      <ErrorLine>{mail.error}</ErrorLine>
      {mailMessage && <p className="notice" role="status">{mailMessage}</p>}
      <form className="stack" onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const message = new FormData(form).get('message'); real.run(async () => { await api('/admin/announcements', 'POST', { message }); form.reset(); setSaved('Announcement published.'); }); }}>
      <label>Announcement<textarea name="message" required maxLength={500}/></label><button className="button primary fit">Publish announcement</button></form></section>}</div>
    {aiOnly && <CourseRoutingMonitor/>}
    <ErrorLine>{real.error}</ErrorLine>
    {!aiOnly && <section className="surface panel"><h2>General, policy, and automation drafts</h2><p>Browser preview. These drafts help plan configuration and don’t change server policies or send n8n requests.</p>
      <form className="stack" onSubmit={e => { e.preventDefault(); const fields = new FormData(e.currentTarget); automation.run(() => {
        updateWorkspace(old => ({ ...old, settings: { ...Object.fromEntries(fields), notifications: fields.has('notifications'), approval: fields.has('approval') } }));
        setSaved('Configuration draft saved in this browser.');
      }); }}>
        <div className="field-grid"><label>Platform display name<input name="title" defaultValue={draft.title} required maxLength={80}/></label><label>Support email<input name="support" type="email" defaultValue={draft.support} required/></label><label>Proposed retention (days)<input name="retention" type="number" min="1" max="3650" defaultValue={draft.retention} required/></label></div>
        <label>Planned n8n tutor workflow URL<input name="tutorWorkflow" type="url" defaultValue={draft.tutorWorkflow} placeholder="https://workflow.example.com/webhook/tutorial"/></label>
        <label className="choice"><input name="approval" type="checkbox" defaultChecked={draft.approval}/> Require approval before publishing new courses</label>
        <label className="choice"><input name="notifications" type="checkbox" defaultChecked={draft.notifications}/> Include email in the notification policy</label>
        <button className="button primary fit">Save configuration draft</button>
      </form><ErrorLine>{automation.error}</ErrorLine>
    </section>}
    {saved && <p className="notice success" role="status">{saved}</p>}
  </>;
}
