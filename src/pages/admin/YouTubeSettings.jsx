import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Activity,CheckCircle2,Settings} from 'lucide-react';
import {date,Empty,ErrorLine,Loading,PageTitle,useAction,useLoad} from '../../common';
import {api} from '../../services/api';

const path='/admin/youtube-api';
const labels={en:'English',hi:'Hindi',ur:'Urdu'};
export function YouTubeSettings() {
  const result=useLoad(path);
  const check=useAction();
  const settings=useAction();
  const [tested,setTested]=useState('');
  const [saved,setSaved]=useState('');
  if(!result.data)return <Loading error={result.error}/>;
  const {configured,defaults,languages,usage,dailySearchLimit}=result.data;
  return <>
    <PageTitle title="YouTube API Management" text="Check the YouTube connection and manage search defaults."></PageTitle>
    <div className="split">
      <section className="surface panel stack">
        <h2 className="inline-icon"><CheckCircle2 size={19}/> Connection</h2><p role="status">{configured?'Server credential is configured. Test the connection to verify it.':'Server credential required.'}</p>
        <p>Set <code>YOUTUBE_DATA_API_KEY</code> in the backend environment and restart EduNex. Restrict the key to YouTube Data API v3 in Google Cloud.</p>
        <button className="button primary fit" type="button" disabled={!configured||check.pending} onClick={()=>check.run(async()=>{
          setTested('');const data=await api(path+'/test','POST');setTested(data.checkedAt);result.reload();
        })}>{check.pending?'Checking connection…':'Test API connection'}</button>
        {tested&&<p className="notice success" role="status">Connection verified {date(tested)}.</p>}<ErrorLine>{check.error}</ErrorLine>
      </section>
      <SettingsForm key={JSON.stringify({defaults,languages})} {...{defaults,languages,settings,saved}} onSave={()=>{setSaved('Search defaults saved.');result.reload();}}/>
    </div>
    <section className="surface panel stack">
      <h2 className="inline-icon"><Activity size={19}/> Search and API usage</h2>
      <p>Daily limit from the server is {dailySearchLimit} upstream search requests. These counts describe EduNex requests.</p>
      {usage.length?<div className="table-wrap"><table className="data-table"><thead><tr>{['UTC date','Live searches','Provider searches','Metadata calls','Cache hits','Quota errors','Other errors'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{usage.map(row=><tr key={row._id}><th scope="row">{row._id}</th>{['liveSearches','searchRequests','metadataRequests','cacheHits','quotaErrors','providerErrors'].map(key=><td key={key}>{row[key]||0}</td>)}</tr>)}</tbody></table></div>:<Empty>Search activity will appear here.</Empty>}
    </section>
  </>;
}
function SettingsForm({defaults,languages,settings,saved,onSave}) {
  const [allowed,setAllowed]=useState(languages);
  const [language,setLanguage]=useState(defaults.language||'');
  return <section className="surface panel stack">
    <h2 className="inline-icon"><Settings size={19}/> Search defaults</h2>
    <form className="stack" onSubmit={event=>{
      event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget));
      settings.run(async()=>{await api(path,'PUT',{...values,language,allowedLanguages:allowed});onSave();});
    }}>
      <fieldset><legend>Allowed languages</legend><div className="row-actions">{Object.entries(labels).map(([id,label])=><label key={id} className="choice"><input type="checkbox" checked={allowed.includes(id)} onChange={event=>{
        setAllowed(event.target.checked?[...allowed,id]:allowed.filter(item=>item!==id));if(language===id&&!event.target.checked)setLanguage('');
      }}/>{label}</label>)}</div></fieldset>
      <label>Default language<select value={language} onChange={event=>setLanguage(event.target.value)}><option value="">Any language</option>{allowed.map(id=><option key={id} value={id}>{labels[id]}</option>)}</select></label>
      <label>Default duration<select name="duration" defaultValue={defaults.duration||''}><option value="">Any duration</option><option value="short">Under 4 minutes</option><option value="medium">4–20 minutes</option><option value="long">Over 20 minutes</option></select></label>
      <label>Default sort<select name="order" defaultValue={defaults.order||'relevance'}><option value="relevance">Most relevant</option><option value="date">Recently published</option><option value="viewCount">Most viewed</option></select></label>
      <button className="button primary fit" disabled={settings.pending||!allowed.length}>Save YouTube settings</button>
      <ErrorLine>{settings.error}</ErrorLine>{saved&&<p role="status">{saved}</p>}
    </form>
  </section>;
}
