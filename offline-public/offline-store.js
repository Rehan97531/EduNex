export const accountKey='edunex-offline-account';
function database() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('edunex-offline-v1',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('files',{keyPath:['userId','courseId','id']}).createIndex('owner','userId');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function transaction(mode,work) {
  const db=await database();
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('files',mode);
      const request=work(tx.objectStore('files'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error||new Error('Offline storage could not be updated.'));
    });
  } finally {db.close();}
}
function confirmOwner(id) {
  if(!id||localStorage.getItem(accountKey)!==id)throw new Error('Sign in to this account to manage offline materials.');
}
export async function listOffline(userId) {
  confirmOwner(userId);
  const items=await transaction('readonly',store=>store.index('owner').getAll(userId));
  confirmOwner(userId);
  return items.sort((a,b)=>b.savedAt-a.savedAt);
}
export function saveOffline(record) {
  confirmOwner(record.userId);
  return transaction('readwrite',store=>store.put(record));
}
export function removeOffline(userId,courseId,id) {
  confirmOwner(userId);
  return transaction('readwrite',store=>store.delete([userId,courseId,id]));
}
