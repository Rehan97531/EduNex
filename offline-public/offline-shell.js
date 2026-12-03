import {accountKey,listOffline,removeOffline} from './offline-store.js';
const list=document.querySelector('#files'),status=document.querySelector('#status'),urls=new Set();
function clear() {
  list.replaceChildren();
  for(const url of urls)URL.revokeObjectURL(url);
  urls.clear();
}
window.addEventListener('pagehide',clear);
window.addEventListener('storage',event=>{if(event.key===accountKey||event.key===null)load();});
window.addEventListener('pageshow',event=>{if(event.persisted)load();});
async function load() {
  clear();
  try {
    const owner=localStorage.getItem(accountKey);
    if(!owner){status.textContent='Sign in while online to access downloads saved for your account.';return;}
    const rows=await listOffline(owner);
    status.textContent=rows.length?rows.length+' resources available on this device.':'No materials are saved on this device.';
    for(const item of rows){
      const row=document.createElement('li'),name=document.createElement('strong'),detail=document.createElement('p');
      name.textContent=item.name;detail.textContent=item.course+' · '+Math.ceil(item.size/1024)+' KB';
      const open=document.createElement('a');
      open.className='button';open.textContent='Open material';open.target='_blank';open.rel='noopener';
      const url=URL.createObjectURL(item.blob);urls.add(url);open.href=url;
      if(!/^(text\/plain|application\/pdf|image\/(png|jpeg)|video\/(mp4|webm))$/.test(item.type))open.download=item.name;
      const remove=document.createElement('button');remove.textContent='Remove';
      remove.onclick=async()=>{try{await removeOffline(owner,item.courseId,item.id);await load();}catch(error){status.textContent=error.message;}};
      row.append(name,detail,open,remove);
      if(item.type==='text/plain'){
        const notes=document.createElement('details'),summary=document.createElement('summary'),text=document.createElement('pre');
        summary.textContent='Read notes';notes.append(summary,text);row.append(notes);
        notes.addEventListener('toggle',async()=>{
          if(notes.open&&!text.textContent)text.textContent=await item.blob.text();
        });
      }
      list.append(row);
    }
  }catch(error){status.textContent=error.message||'Offline storage is unavailable.';}
}
load();
