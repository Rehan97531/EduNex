import {CAPABILITIES} from './registry.js';
import {check,exact,syntheticId,integer,immutable} from './canonical.js';
const factories=new WeakSet();
const kinds=['owner','super-admin','operator','reviewer','instructor','student','auditor'];
function withinCeiling(kind,cap){
 if(kind==='student'||kind==='auditor')return false;
 if(kind==='instructor')return cap==='courses.publish.request';
 if(kind==='reviewer')return cap.includes('.decide.')&&!cap.endsWith('.governance');
 if(kind==='operator')return !cap.includes('.decide.');
 if(kind==='super-admin')return !cap.endsWith('.governance');
 return kind==='owner';
}
function validate(input){
 exact(input,['id','personId','kind','status','revision','validFrom','validUntil','stepUpUntil','capabilities','deniedCapabilities','scopes']);
 syntheticId(input.id);syntheticId(input.personId);check(input.id!=='syn-system'&&input.personId!=='syn-system','invalid_identity','System event identity is reserved.');check(kinds.includes(input.kind)&&['active','revoked','disabled'].includes(input.status),'invalid_identity','Synthetic identity state required.');
 for(const k of ['revision','validFrom','validUntil','stepUpUntil'])integer(input[k]);check(input.revision>0&&input.validUntil>input.validFrom,'invalid_identity','Explicit identity validity/revision required.');
 for(const k of ['capabilities','deniedCapabilities'])check(Array.isArray(input[k])&&new Set(input[k]).size===input[k].length&&input[k].every(c=>CAPABILITIES.includes(c)),'unknown_permission','Known explicit capabilities required.');
 check(input.capabilities.every(c=>withinCeiling(input.kind,c)),'ceiling_denied','Capability exceeds synthetic principal ceiling.');
 exact(input.scopes,input.capabilities);
 for(const cap of input.capabilities)check(Array.isArray(input.scopes[cap])&&input.scopes[cap].length>0&&new Set(input.scopes[cap]).size===input.scopes[cap].length&&input.scopes[cap].every(id=>{syntheticId(id);return true;}),'invalid_scope','Explicit synthetic resource scopes required.');
 return immutable(input);
}
export function createSyntheticAuthority({identities,clock}){
 check(Array.isArray(identities)&&identities.length>0&&identities.length<=100&&typeof clock==='function','invalid_identity','Explicit synthetic directory and clock required.');
 const directory=new Map(),issued=new WeakSet();
 for(const identity of identities){const value=validate(identity);check(!directory.has(value.id),'invalid_identity','Duplicate synthetic identity.');directory.set(value.id,value);}
 const time=()=>integer(clock());
 function current(context){
  check(issued.has(context),'untrusted_context','Issued synthetic context required.');const record=directory.get(context.id),now=time();
  check(record&&record.revision===context.revision&&record.status==='active'&&record.validFrom<=now&&now<record.validUntil,'authority_denied','Current active synthetic authority required.');return record;
 }
 const api=Object.freeze({
  issue(id){syntheticId(id);const record=directory.get(id);check(record,'authority_denied','Unknown synthetic identity.');const context=Object.freeze({id,revision:record.revision,environment:'synthetic'});issued.add(context);current(context);return context;},
  inspect(context,capability,targetId){
   syntheticId(targetId);check(CAPABILITIES.includes(capability),'unknown_permission','Unknown capability.');const record=current(context);
   check(record.capabilities.includes(capability)&&!record.deniedCapabilities.includes(capability)&&record.scopes[capability].includes(targetId),'authority_denied','Capability or resource denied.');
   check(time()<record.stepUpUntil,'step_up_required','Current synthetic step-up required.');return immutable({id:record.id,personId:record.personId,revision:record.revision,kind:record.kind});
  },
  personIdFor(id){syntheticId(id);const r=directory.get(id);check(r,'authority_denied','Unknown synthetic person.');return r.personId;},
  revise(id,replacement){syntheticId(id);const old=directory.get(id),next=validate(replacement);check(old&&next.id===id&&next.personId===old.personId&&next.revision===old.revision+1,'invalid_identity','Stable person and next revision required.');directory.set(id,next);},
 });factories.add(api);return api;
}
export function requireSyntheticAuthority(authority){check(factories.has(authority),'untrusted_context','Synthetic authority factory required.');return authority;}
