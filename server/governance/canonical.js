import {createHash} from 'node:crypto';
export function check(ok,code,message){if(!ok)throw Object.assign(new Error(message),{code});}
export function exact(value,keys,required=keys){
 check(value&&Object.getPrototypeOf(value)===Object.prototype,'invalid_shape','Plain object required.');
 const names=Reflect.ownKeys(value);
 check(names.every(k=>typeof k==='string'&&keys.includes(k))&&required.every(k=>Object.hasOwn(value,k)),'invalid_shape','Unknown or missing fields.');
 for(const key of names){const d=Object.getOwnPropertyDescriptor(value,key);check(d.enumerable&&Object.hasOwn(d,'value'),'invalid_shape','Data properties required.');}
 return value;
}
export function syntheticId(value){check(typeof value==='string'&&/^syn-[A-Za-z0-9_-]{1,76}$/.test(value),'synthetic_only','Synthetic identifiers required.');return value;}
export function integer(value){check(Number.isSafeInteger(value)&&value>=0&&!Object.is(value,-0),'invalid_number','Nonnegative safe integer required.');return value;}
export function canonicalCopy(input){
 let count=0;const seen=new WeakSet();
 function copy(v,depth){
  check(depth<=12&&++count<=2000,'input_limit','Canonical input limit exceeded.');
  if(v===null||typeof v==='boolean')return v;
  if(typeof v==='string'){check(v.length<=16000&&v.normalize('NFC')===v&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(v),'invalid_string','Canonical NFC string required.');return v;}
  if(typeof v==='number'){check(Number.isSafeInteger(v)&&!Object.is(v,-0),'invalid_number','Safe integer required.');return v;}
  check(v&&typeof v==='object'&&!seen.has(v),'invalid_value','Unsupported or cyclic canonical value.');seen.add(v);
  let result;
  if(Array.isArray(v)){
   check(Object.getPrototypeOf(v)===Array.prototype&&Reflect.ownKeys(v).length===v.length+1,'invalid_shape','Dense plain arrays required.');
   result=Array.from({length:v.length},(_,i)=>{const d=Object.getOwnPropertyDescriptor(v,String(i));check(d&&d.enumerable&&Object.hasOwn(d,'value'),'invalid_shape','Array data properties required.');return copy(d.value,depth+1);});
  }else{
   check(Object.getPrototypeOf(v)===Object.prototype,'invalid_shape','Plain canonical objects required.');
   const names=Reflect.ownKeys(v);check(names.every(k=>typeof k==='string'&&k.normalize('NFC')===k&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(k)&&!['__proto__','prototype','constructor'].includes(k)),'invalid_shape','Unsafe canonical key.');
   result=Object.fromEntries(names.sort().map(k=>{const d=Object.getOwnPropertyDescriptor(v,k);check(d.enumerable&&Object.hasOwn(d,'value'),'invalid_shape','Canonical data properties required.');return [k,copy(d.value,depth+1)];}));
  }
  seen.delete(v);return result;
 }
 const result=copy(input,0);check(Buffer.byteLength(JSON.stringify(result),'utf8')<=65536,'input_limit','Canonical byte limit exceeded.');return result;
}
export const canonicalBytes=value=>JSON.stringify(canonicalCopy(value));
export const digest=value=>createHash('sha256').update(canonicalBytes(value),'utf8').digest('hex');
export function immutable(value){const data=canonicalCopy(value);function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}return freeze(data);}
