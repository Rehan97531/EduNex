import { apiUrl } from './api.js';
export const accountKey='edunex-offline-account';
export const courseDownloadsPath=courseId=>'/courses/'+encodeURIComponent(courseId)+'/downloads';
export const resourcePath=(courseId,id)=>courseDownloadsPath(courseId)+'/'+encodeURIComponent(id);
export const offlineStore=()=>{
  const url = new URL('/offline-store.js', window.location.origin).href;
  return import(/* @vite-ignore */ url);
};
export function registerOffline() {
  if('serviceWorker' in navigator&&window.isSecureContext)return navigator.serviceWorker.register('/offline-worker.js');
  return Promise.reject(new Error('Offline access requires a secure connection and a supported browser.'));
}
export function fileSize(value) {
  if(!Number.isFinite(value))return 'Unknown size';
  const unit=value>=1048576?'MB':value>=1024?'KB':'B';
  return new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(value/({MB:1048576,KB:1024,B:1}[unit]))+' '+unit;
}
export async function transfer(path,{kind,onProgress,signal}={}) {
  const response=await fetch(apiUrl(path),{signal,...(kind&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind})})});
  if(!response.ok){const error=await response.json().catch(()=>null);throw new Error(error?.error||'This file could not be downloaded.');}
  const total=Number(response.headers.get('content-length'));
  if(!response.body)return response.blob();
  let bytes=0;
  const reader=response.body.getReader(),chunks=[];
  for(;;){const {value,done}=await reader.read();if(done)break;chunks.push(value);bytes+=value.byteLength;onProgress?.(bytes,total);}
  return new Blob(chunks,{type:response.headers.get('content-type')?.split(';')[0]||'application/octet-stream'});
}
