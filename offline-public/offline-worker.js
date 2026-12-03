const key='edunex-offline-shell-v2';
const files=['/offline.html','/offline-shell.css','/offline-shell.js','/offline-store.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(name=>name.startsWith('edunex-offline-shell-')&&name!==key).map(name=>caches.delete(name)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  if(event.request.mode==='navigate'&&(url.pathname==='/offline-learning'||url.pathname==='/offline.html')){
    event.respondWith(fetch(event.request).catch(()=>caches.match('/offline.html')));
  }else if(files.includes(url.pathname)){
    event.respondWith(fetch(event.request).catch(()=>caches.match(url.pathname)));
  }
});
