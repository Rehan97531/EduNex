import {assert} from '../db.js';
const own=(o,k)=>Object.hasOwn(o,k);
export function strictUserProjection(projection,allowed=['_id','name','learningGoal']){
 assert(projection&&Object.getPrototypeOf(projection)===Object.prototype,400,'Inclusion-only user projection required.');
 const entries=Object.entries(projection);
 assert(entries.some(([key,value])=>value===1&&allowed.includes(key))&&entries.every(([key,value])=>allowed.includes(key)&&(value===1||(key==='_id'&&value===0)))&&Object.getOwnPropertySymbols(projection).length===0,400,'Inclusion-only user projection required.');
 return Object.freeze({...projection});
}
const make=fields=>strictUserProjection(Object.fromEntries(fields.map(f=>[f,1])),fields);
export const NAME_PROJECTION=make(['_id','name']);
export const DIRECTORY_PROJECTION=make(['_id','name','email','role','verified','status']);
export const IDENTITY_PROJECTION=make(['_id','name','email','role','verified','status','demoAccount','demoSubscription','simulatedSubscription','subscriptionLoginId']);
// Password hash is selected only by the existing credential verifier, never identity or directory.
export const CREDENTIAL_PROJECTION=make(['_id','name','email','role','verified','status','demoAccount','password']);
export const DELIVERY_PROJECTION=make(['_id','name','email','role','verified','selfRegisteredStudent']);
export function projectUser(record,projection,allowed){
 const selected=strictUserProjection(projection,allowed);if(!record)return record;
 return Object.fromEntries(Object.entries(selected).filter(([key,value])=>value===1&&own(record,key)).map(([key])=>[key,record[key]]));
}
