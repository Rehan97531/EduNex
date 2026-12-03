import test from 'node:test';
import assert from 'node:assert/strict';
import {usdToCents,centsToUsd} from '../src/utils/coursePrice.js';
import {watchCourseChanges,notifyCourseChange,courseWritePath} from '../src/services/courseUpdates.js';
import {api} from '../src/services/api.js';
function browser(){const target=new EventTarget();target.document=new EventTarget();target.document.visibilityState='visible';target.timers=new Map();target.setInterval=fn=>{target.timers.set(1,fn);return 1;};target.clearInterval=id=>target.timers.delete(id);target.localStorage={setItem(){}};return target;}
test('dollar input stores exact integer cents and existing prices reopen without inflation',()=>{
 assert.equal(usdToCents('60'),6000);assert.equal(usdToCents('60.25'),6025);assert.equal(usdToCents('0.60'),60);assert.equal(usdToCents('0'),0);
 assert.equal(usdToCents('9999.99'),999999);assert.equal(centsToUsd(6000),'60.00');assert.equal(centsToUsd(60),'0.60');
 for(const amount of ['', '-1','1.001','1e2','10000','NaN'])assert.throws(()=>usdToCents(amount));
});
test('course refresh handles same-tab saves, other tabs, focus, visibility and poll cleanup',()=>{
 const target=browser();let count=0;const stop=watchCourseChanges('/catalog?price=paid',()=>count++,target);
 notifyCourseChange(target);assert.equal(count,1);
 const storage=new Event('storage');storage.key='edunex-course-update';target.dispatchEvent(storage);assert.equal(count,2);
 target.dispatchEvent(new Event('focus'));assert.equal(count,3);target.timers.get(1)();assert.equal(count,4);
 target.document.visibilityState='hidden';notifyCourseChange(target);target.timers.get(1)();assert.equal(count,4);
 target.document.visibilityState='visible';target.document.dispatchEvent(new Event('visibilitychange'));assert.equal(count,5);
 stop();assert.equal(target.timers.size,0);notifyCourseChange(target);assert.equal(count,5);
});
test('course refresh does not poll private screens or trigger on checkout/failed writes',async()=>{
 assert.equal(courseWritePath('/courses/node/checkout','POST'),false);assert.equal(courseWritePath('/studio/node','PUT'),true);
 const target=browser();let count=0;const stop=watchCourseChanges('/auth/me',()=>count++,target);notifyCourseChange(target);assert.equal(count,0);assert.equal(target.timers.size,0);stop();
 const oldFetch=globalThis.fetch,oldWindow=globalThis.window;globalThis.window=target;
 const unsubscribe=watchCourseChanges('/catalog',()=>count++,target);let options;
 try{
  globalThis.fetch=async(url,opts)=>{options=opts;return {ok:true,json:async()=>({price:6000})};};
  assert.equal((await api('/studio/javascript','PUT',{price:6000})).price,6000);assert.equal(count,1);
  await api('/catalog');assert.equal(options.cache,'no-store');
  globalThis.fetch=async()=>({ok:false,json:async()=>({error:'Rejected'})});
  await assert.rejects(api('/studio/javascript','PUT',{price:-1}),/Rejected/);assert.equal(count,1);
 }finally{unsubscribe();globalThis.fetch=oldFetch;if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;}
});
