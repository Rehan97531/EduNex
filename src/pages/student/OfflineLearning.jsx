import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {HardDrive,Trash2} from 'lucide-react';
import {date,Empty,ErrorLine,Loading,PageTitle} from '../../common';
import {useAction,useLoad} from '../../hooks/useRequest';
import {useApp} from '../../context/AppContext';
import {fileSize,offlineStore} from '../../services/courseDownloads';

export function OfflineLearning() {
  const {user}=useApp();
  const [files,setFiles]=useState(null);
  const [error,setError]=useState('');
  const [estimate,setEstimate]=useState(null);
  const history=useLoad('/student/offline-materials');
  const action=useAction();
  useEffect(()=>{
    let active=true;
    offlineStore().then(store=>store.listOffline(user._id)).then(items=>{if(active)setFiles(items);}).catch(error=>{if(active)setError(error.message);});
    navigator.storage?.estimate?.().then(value=>{if(active)setEstimate(value);}).catch(()=>{});
    return()=>{active=false;};
  },[user._id]);
  const groups=Map.groupBy(files||[],item=>item.courseId);
  return <>
    <PageTitle title="Offline Learning" text="Manage the course materials stored in this browser."><a className="button subtle" href="/offline.html">Open offline reader</a></PageTitle>
    <section className="surface panel stack"><h2 className="inline-icon"><HardDrive size={20}/> Device storage</h2>
      <p>{fileSize((files||[]).reduce((sum,item)=>sum+item.size,0))} of course materials stored{estimate?.quota!=null?' · '+fileSize(Math.max(0,estimate.quota-estimate.usage))+' estimated browser space available':''}.</p>
      <p>Save eligible notes, PDFs, assignments, and files from a course page. Streaming videos and AI Tutor need a connection.</p>
    </section>
    {!files?<Loading error={error}/>:groups.size===0?<Empty>No courses saved on this device. <Link className="text-link" to="/learning">Open My Learning</Link></Empty>:[...groups].map(([course,items])=><section key={course} className="surface panel stack">
      <h2>{items[0].course}</h2>{items.map(item=><OfflineFile key={item.id} item={item} remove={()=>action.run(async()=>{
        await (await offlineStore()).removeOffline(user._id,item.courseId,item.id);
        setFiles(previous=>previous.filter(file=>file.courseId!==item.courseId||file.id!==item.id));
        if(navigator.storage?.estimate)setEstimate(await navigator.storage.estimate());
      })} pending={action.pending}/>)}
    </section>)}
    <ErrorLine>{action.error}</ErrorLine>
    {history.data?.length>0&&<details className="surface panel"><summary>Recent download activity</summary>
      {history.data.map(item=><div className="data-row" key={item._id}><span>{item.title}<small>{item.resourceIds.length} materials prepared</small></span><span>{date(item.downloadedAt)}</span></div>)}
    </details>}
  </>;
}
function OfflineFile({item,remove,pending}) {
  const [url,setUrl]=useState('');
  useEffect(()=>{const link=URL.createObjectURL(item.blob);setUrl(link);return()=>URL.revokeObjectURL(link);},[item.blob]);
  const inline=/^(text\/plain|application\/pdf|image\/(png|jpeg)|video\/(mp4|webm))$/.test(item.type);
  return <div className="data-row"><span><strong>{item.name}</strong><small>{fileSize(item.size)} · Available offline</small></span>
    <div className="row-actions">{url&&<a className="button subtle" href={url} {...(inline?{target:'_blank',rel:'noopener'}:{download:item.name})}>Open</a>}
      <button className="button subtle" type="button" disabled={pending} onClick={remove}><Trash2 size={16}/> Remove</button></div></div>;
}
