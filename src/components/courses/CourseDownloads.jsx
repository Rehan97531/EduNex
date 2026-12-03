import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {Download,File,HardDrive} from 'lucide-react';
import {Empty,ErrorLine,Loading} from '../../common';
import {useApp} from '../../context/AppContext';
import {useAction,useLoad} from '../../hooks/useRequest';
import {Dialog} from '../common/Dialog';
import {courseDownloadsPath,fileSize,offlineStore,registerOffline,resourcePath,transfer} from '../../services/courseDownloads';
import {saveBlob} from '../../services/demoFiles';

const labels={all:'All available materials',pdf:'PDFs',notes:'Lesson notes',assignments:'Assignments',resources:'Other resources',videos:'Authorized videos'};
export function CourseDownloads({courseId}) {
  const [open,setOpen]=useState(false);
  return <><button type="button" className="button subtle" aria-haspopup="dialog" onClick={()=>setOpen(true)}><Download size={17}/> Download Course</button>
    {open&&<Dialog title="Download course materials" onClose={()=>setOpen(false)}><DownloadOptions courseId={courseId}/></Dialog>}
  </>;
}
function DownloadOptions({courseId}) {
  const course=useLoad(courseDownloadsPath(courseId));
  const {user}=useApp();
  const action=useAction();
  const [kind,setKind]=useState('all');
  const [status,setStatus]=useState('');
  const [progress,setProgress]=useState(null);
  const [retry,setRetry]=useState(null);
  const controller=useRef(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  const courseTitle=course.data?.course;
  const shown=(course.data?.items||[]).filter(item=>kind==='all'||item.kind===kind);
  const total=shown.reduce((sum,item)=>sum+item.size,0);
  function start(mode,items,category=kind) {
    if(action.pending||!items.length)return;
    const request=new AbortController();
    controller.current=request;
    setRetry({mode,items,category});setStatus('');setProgress({current:0,total:mode==='zip'?0:items.reduce((sum,item)=>sum+item.size,0)});
    action.run(async()=>{
      try {
        if(mode==='zip'){
          const blob=await transfer('/courses/'+encodeURIComponent(courseId)+'/download-package',{kind:category,signal:request.signal,onProgress:(current,total)=>setProgress({current,total})});
          saveBlob(blob,courseTitle.replace(/[^\p{L}\p{N} ._-]/gu,'_')+'-'+category+'.zip');
          setStatus('ZIP downloaded.');
        }else if(mode==='file'){
          const item=items[0],blob=await transfer(resourcePath(courseId,item.id),{signal:request.signal,onProgress:current=>setProgress({current,total:item.size})});
          saveBlob(blob,item.name);setStatus(item.name+' downloaded.');
        }else{
          await registerOffline();
          const store=await offlineStore();
          const existing=new Set((await store.listOffline(user._id)).filter(item=>item.courseId===courseId).map(item=>item.id));
          const total=items.reduce((sum,item)=>sum+item.size,0);
          let current=0;
          for(const item of items){
            if(request.signal.aborted)throw new Error('Download canceled.');
            if(!existing.has(item.id)){
              const blob=await transfer(resourcePath(courseId,item.id),{signal:request.signal,onProgress:bytes=>setProgress({current:current+bytes,total})});
              await store.saveOffline({...item,blob,course:courseTitle,userId:user._id,courseId,savedAt:Date.now()});
            }
            current+=item.size;setProgress({current,total});
          }
          setStatus('Materials saved on this device.');
        }
        setRetry(null);
      }catch(error){
        if(request.signal.aborted)throw new Error('Download canceled. Materials already saved are still available.');
        if(error.name==='QuotaExceededError')throw new Error('This device is out of browser storage. Remove a download and retry.');
        throw error;
      }finally{controller.current=null;}
    });
  }
  if(!course.data)return <Loading error={course.error}/>;
  if(!course.data.items.length)return <Empty>No course materials are available for offline saving.</Empty>;
  return <div className="stack">
    <p>Choose a ZIP, an individual file, or save materials to this device. YouTube videos stream when you’re online.</p>
    <label>Material type<select value={kind} disabled={action.pending} onChange={event=>setKind(event.target.value)}>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <p>{shown.length} resources · {fileSize(total)}</p>
    {total>course.data.maxPackage&&<p className="notice">ZIP packages support up to 32 MB. Choose a category or download individual files.</p>}
    <div className="row-actions">
      <button type="button" className="button primary" disabled={!shown.length||action.pending||total>course.data.maxPackage} onClick={()=>start('zip',shown)}><Download size={17}/> Download ZIP</button>
      <button type="button" className="button subtle" disabled={!shown.length||action.pending} onClick={()=>start('offline',shown)}><HardDrive size={17}/> Save selection offline</button>
      {action.pending&&<button type="button" className="button subtle" onClick={()=>controller.current?.abort()}>Cancel transfer</button>}
    </div>
    {action.pending&&progress&&<div role="status"><progress aria-label="Download progress" value={progress.total?Math.min(progress.current,progress.total):undefined} max={progress.total||1}/> {fileSize(progress.current)}{progress.total?' of '+fileSize(progress.total):''}</div>}
    <ErrorLine>{action.error}</ErrorLine>
    {action.error&&retry&&<button type="button" className="button subtle fit" disabled={action.pending} onClick={()=>start(retry.mode,retry.items,retry.category)}>Retry transfer</button>}
    {status&&<p className="notice success" role="status">{status} <Link className="text-link" to="/offline-learning">Open Offline Learning</Link></p>}
    {shown.length?<div className="offline-items">{shown.map(item=><div className="data-row" key={item.id}><div><strong className="inline-icon"><File size={16}/>{item.name}</strong><small>{labels[item.kind]} · {fileSize(item.size)} · {item.section}</small></div>
      <div className="row-actions"><button type="button" className="button subtle" disabled={action.pending} onClick={()=>start('file',[item])}>Download</button><button type="button" className="text-button" disabled={action.pending} onClick={()=>start('offline',[item])}>Save offline</button></div></div>)}</div>:<Empty>No materials in this category.</Empty>}
  </div>;
}
