const eventName='edunex:course-updated';
const storageKey='edunex-course-update';
export const courseReadPath=path=>typeof path==='string' && /^(?:\/catalog(?:[/?]|$)|\/studio(?:[/?]|$)|\/me\/learning(?:[?]|$))/.test(path);
export const courseWritePath=(path,method)=>method==='POST' && path==='/studio'
  || method==='PUT' && /^(?:\/studio\/[^/]+(?:\/category-card)?|\/instructor\/ai-course\/drafts\/[^/]+)$/.test(path)
  || method==='POST' && /^\/instructor\/ai-course\/drafts\/[^/]+\/publish-demo$/.test(path)
  || method==='POST' && /^\/studio\/[^/]+\/status$/.test(path)
  || method==='PATCH' && /^\/studio\/[^/]+\/catalog$/.test(path);
export function notifyCourseChange(target=typeof window==='undefined'?null:window){
  if(!target)return;
  target.dispatchEvent(new Event(eventName));
  try{target.localStorage.setItem(storageKey,Date.now()+':'+Math.random());}catch{/* Focus/poll revalidation still works with storage disabled. */}
}
export function watchCourseChanges(path,reload,target=typeof window==='undefined'?null:window){
  if(!target||!courseReadPath(path))return ()=>{};
  const visible=()=>target.document.visibilityState!=='hidden';
  const update=()=>{if(visible())reload();};
  const storage=event=>{if(event.key===storageKey)update();};
  target.addEventListener(eventName,update);target.addEventListener('storage',storage);target.addEventListener('focus',update);
  target.document.addEventListener('visibilitychange',update);
  // Public catalog/details stay fresh across devices without subscribing every private screen.
  const timer=path.startsWith('/catalog')?target.setInterval(update,10000):null;
  return ()=>{target.removeEventListener(eventName,update);target.removeEventListener('storage',storage);target.removeEventListener('focus',update);
    target.document.removeEventListener('visibilitychange',update);if(timer!==null)target.clearInterval(timer);};
}
