import {check,exact,syntheticId,integer,immutable,digest} from './canonical.js';
import {validatePayload} from './registry.js';
export const REASON_CODES=Object.freeze(['reviewed','insufficient_evidence','incorrect_resource','policy_rejected','withdrawn','policy_changed']);
export function resourceSnapshot(value,targetId,kind){
 exact(value,kind==='course'?['id','kind','revision','status','authorIds','beneficiaryIds']:['id','kind','revision','role','authorIds','beneficiaryIds']);
 syntheticId(value.id);check(value.id===targetId&&value.kind===kind,'resource_mismatch','Authoritative resource mismatch.');integer(value.revision);check(value.revision>0,'resource_mismatch','Resource revision required.');
 for(const key of ['authorIds','beneficiaryIds'])check(Array.isArray(value[key])&&value[key].length<=50&&new Set(value[key]).size===value[key].length&&value[key].every(id=>{syntheticId(id);return true;}),'resource_mismatch','Explicit synthetic conflict metadata required.');
 if(kind==='course')check(['draft','review','unpublished'].includes(value.status),'resource_mismatch','Publication source state required.');
 else check(['student','instructor'].includes(value.role),'resource_mismatch','Existing nonprivileged role required.');
 return immutable(value);
}
export function envelope(input){
 exact(input,['schemaVersion','environment','requestId','action','targetId','targetKind','resourceRevision','resourceDigest','payload','policyDigest','policyVersion','requesterId','requesterRevision','executorId','executorRevision','conflictPersonIds','createdAt','expiresAt']);
 check(input.schemaVersion===1&&input.environment==='synthetic','synthetic_only','Synthetic envelope version required.');
 for(const k of ['requestId','targetId','requesterId','executorId'])syntheticId(input[k]);
 check((input.action==='courses.publish'&&input.targetKind==='course')||(input.action==='users.role.change'&&input.targetKind==='user'),'invalid_envelope','Action and target kind mismatch.');
 validatePayload(input.action,input.payload);check(typeof input.policyVersion==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(input.policyVersion),'invalid_envelope','Policy version required.');
 for(const k of ['resourceRevision','requesterRevision','executorRevision','createdAt','expiresAt'])integer(input[k]);
 check(input.resourceRevision>0&&input.requesterRevision>0&&input.executorRevision>0&&input.expiresAt>input.createdAt,'invalid_envelope','Invalid envelope validity/revision.');
 for(const k of ['resourceDigest','policyDigest'])check(/^[a-f0-9]{64}$/.test(input[k]),'invalid_envelope','Canonical digest required.');
 check(Array.isArray(input.conflictPersonIds)&&input.conflictPersonIds.length>0&&input.conflictPersonIds.length<=102&&new Set(input.conflictPersonIds).size===input.conflictPersonIds.length&&input.conflictPersonIds.every(x=>{syntheticId(x);return true;}),'invalid_envelope','Conflict identities required.');
 const data=immutable(input);return immutable({value:data,digest:digest(data)});
}
