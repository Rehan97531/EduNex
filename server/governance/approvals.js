import {randomUUID} from 'node:crypto';
import {check,exact,syntheticId,integer,immutable,digest} from './canonical.js';
import {requireRegistry,validatePayload} from './registry.js';
import {requireSyntheticAuthority} from './authority.js';
import {resourceSnapshot,envelope,REASON_CODES} from './models.js';
import {governanceEvent,GENESIS} from './audit.js';
// Pure synchronous synthetic model. No persistence, claims, handlers or live authority.
export function createSyntheticApprovalCore({registry,authority,readResource,clock,currentRegistry=()=>registry}){
 requireRegistry(registry);requireSyntheticAuthority(authority);check(typeof readResource==='function'&&typeof clock==='function'&&typeof currentRegistry==='function','invalid_adapter','Explicit pure fixture adapters required.');
 const requests=new Map(),streams=new Map(),keys=new Map();const id=()=> 'syn-'+randomUUID();let lastTime=0;
 const time=()=>{const n=integer(clock());check(n>=lastTime,'clock_regression','Synthetic clock cannot move backwards.');lastTime=n;return n;};
 const policy=action=>requireRegistry(currentRegistry()).get(action);
 const resource=p=>resourceSnapshot(readResource(p.targetId),p.targetId,p.targetKind);
 function load(requestId){syntheticId(requestId);const r=requests.get(requestId);check(r,'not_found','Synthetic request not found.');return r;}
 function append(next,type,actorId,details){
  const prior=streams.get(next.envelope.requestId)||[];const event=governanceEvent({eventId:id(),streamId:next.envelope.requestId,sequence:prior.length+1,previousHash:prior.at(-1)?.hash||GENESIS,at:time(),type,actorId,targetId:next.envelope.targetId,envelopeDigest:next.digest,details});
  const value=immutable(next);streams.set(next.envelope.requestId,Object.freeze([...prior,event]));requests.set(next.envelope.requestId,value);return value;
 }
 function stillBound(r){
  const e=r.envelope,p=policy(e.action);check(time()<e.expiresAt,'expired','Approval validity ended.');check(digest(p)===e.policyDigest&&digest(e)===r.digest,'binding_mismatch','Policy or envelope changed.');
  check(digest(resource(e))===e.resourceDigest,'binding_mismatch','Authoritative resource changed.');
  for(const [who,revision,cap] of [[e.requesterId,e.requesterRevision,p.requestCapability],[e.executorId,e.executorRevision,p.executeCapability]]){
   const actor=authority.inspect(authority.issue(who),cap,e.targetId);check(actor.revision===revision,'authority_changed','Bound authority revision changed.');
  }
  for(const d of r.decisions){const lane=p.lanes.find(l=>l.lane===d.lane);check(lane,'binding_mismatch','Decision lane changed.');const who=authority.inspect(authority.issue(d.actorId),lane.capability,e.targetId);check(who.revision===d.revision&&who.personId===d.personId&&!e.conflictPersonIds.includes(who.personId),'authority_changed','Independent decision authority changed.');}
  return p;
 }
 return Object.freeze({
  submit(input){
   exact(input,['actor','action','targetId','payload','executorId','expiresAt','idempotencyKey']);syntheticId(input.targetId);syntheticId(input.executorId);
   check(typeof input.idempotencyKey==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(input.idempotencyKey),'invalid_key','Bounded idempotency key required.');
   const p=policy(input.action),payload=validatePayload(input.action,input.payload),now=time();integer(input.expiresAt);check(input.expiresAt>now&&input.expiresAt-now<=p.maxAgeMs,'invalid_expiry','Validity exceeds explicit policy.');
   const requester=authority.inspect(input.actor,p.requestCapability,input.targetId),executor=authority.inspect(authority.issue(input.executorId),p.executeCapability,input.targetId);
   const snapshot=resourceSnapshot(readResource(input.targetId),input.targetId,p.targetKind);
   const conflictIds=[requester.personId,executor.personId,...snapshot.authorIds.map(x=>authority.personIdFor(x)),...snapshot.beneficiaryIds.map(x=>authority.personIdFor(x)),...(p.targetKind==='user'?[authority.personIdFor(input.targetId)]:[])];
   const fingerprint=digest({action:p.action,targetId:input.targetId,payload,executorId:executor.id,expiresAt:input.expiresAt,policyDigest:digest(p),resourceDigest:digest(snapshot),requesterRevision:requester.revision,executorRevision:executor.revision});const key=requester.id+':'+input.idempotencyKey;
   if(keys.has(key)){const previous=keys.get(key);check(previous.fingerprint===fingerprint,'idempotency_conflict','Idempotency key bound to different material.');return load(previous.requestId);}
   const bound=envelope({schemaVersion:1,environment:'synthetic',requestId:id(),action:p.action,targetId:input.targetId,targetKind:p.targetKind,resourceRevision:snapshot.revision,resourceDigest:digest(snapshot),payload,policyDigest:digest(p),policyVersion:p.version,requesterId:requester.id,requesterRevision:requester.revision,executorId:executor.id,executorRevision:executor.revision,conflictPersonIds:[...new Set(conflictIds)].sort(),createdAt:now,expiresAt:input.expiresAt});
   const next=append({envelope:bound.value,digest:bound.digest,state:'submitted',revision:1,decisions:[]},'approval.submitted',requester.id,{state:'submitted'});keys.set(key,{fingerprint,requestId:next.envelope.requestId});return next;
  },
  decide(input){
   exact(input,['requestId','actor','decision','lane','reasonCode']);const r=load(input.requestId);check(r.state==='submitted','invalid_transition','Only pending requests accept decisions.');const p=stillBound(r),lane=p.lanes.find(l=>l.lane===input.lane);check(lane,'lane_denied','Wrong approval lane.');
   check(['approve','reject'].includes(input.decision)&&REASON_CODES.includes(input.reasonCode)&&(input.decision==='approve'?input.reasonCode==='reviewed':['insufficient_evidence','incorrect_resource','policy_rejected'].includes(input.reasonCode)),'invalid_decision','Explicit safe decision reason required.');
   const who=authority.inspect(input.actor,lane.capability,r.envelope.targetId);check(!r.envelope.conflictPersonIds.includes(who.personId),'conflict_of_interest','Requester, executor, author or beneficiary cannot approve.');check(!r.decisions.some(d=>d.personId===who.personId),'duplicate_decision','One independent person cannot count twice.');
   const decisions=[...r.decisions,{id:id(),actorId:who.id,personId:who.personId,revision:who.revision,lane:lane.lane,decision:input.decision,reasonCode:input.reasonCode,at:time()}];
   const state=input.decision==='reject'?'rejected':p.lanes.every(l=>decisions.filter(d=>d.lane===l.lane&&d.decision==='approve').length>=l.quorum)?'approved':'submitted';
   return append({...r,decisions,state,revision:r.revision+1},'approval.decided',who.id,{state,decision:input.decision,lane:lane.lane,reasonCode:input.reasonCode});
  },
  revoke(input){
   exact(input,['requestId','actor','reasonCode']);const r=load(input.requestId);check(['submitted','approved'].includes(r.state),'invalid_transition','Only unexecuted requests can be revoked.');check(time()<r.envelope.expiresAt,'expired','Approval validity ended.');check(['withdrawn','policy_changed'].includes(input.reasonCode),'invalid_decision','Safe revocation reason required.');const p=policy(r.envelope.action),who=authority.inspect(input.actor,p.revokeCapability,r.envelope.targetId);
   return append({...r,state:'revoked',revision:r.revision+1},'approval.revoked',who.id,{state:'revoked',reasonCode:input.reasonCode});
  },
  expire(requestId){const r=load(requestId);check(['submitted','approved'].includes(r.state)&&time()>=r.envelope.expiresAt,'invalid_transition','Request is not expirable.');return append({...r,state:'expired',revision:r.revision+1},'approval.expired','syn-system',{state:'expired'});},
  previewExecution(input){
   exact(input,['requestId','actor']);const r=load(input.requestId);check(r.state==='approved','invalid_transition','Approved request required.');const p=stillBound(r),who=authority.inspect(input.actor,p.executeCapability,r.envelope.targetId);check(who.id===r.envelope.executorId,'executor_denied','Only the designated executor may preview.');
   return immutable({environment:'synthetic',ready:true,requestId:r.envelope.requestId,digest:r.digest,notice:'Validation only: no claim, business mutation, durable audit or execution is implemented.'});
  },
  get:requestId=>load(requestId),
  events(requestId){load(requestId);return streams.get(requestId);},
 });
}
