import {check,exact,syntheticId,integer,immutable,digest} from './canonical.js';
const types=['approval.submitted','approval.decided','approval.revoked','approval.expired'];
export const GENESIS='0'.repeat(64);
export function governanceEvent(input){
 exact(input,['eventId','streamId','sequence','previousHash','at','type','actorId','targetId','envelopeDigest','details']);
 for(const k of ['eventId','streamId','actorId','targetId'])syntheticId(input[k]);integer(input.sequence);integer(input.at);
 check(input.sequence>0&&types.includes(input.type)&&/^[a-f0-9]{64}$/.test(input.previousHash)&&/^[a-f0-9]{64}$/.test(input.envelopeDigest),'invalid_event','Known versioned event required.');
 exact(input.details,['state','decision','lane','reasonCode'],['state']);
 check(['submitted','approved','rejected','revoked','expired'].includes(input.details.state),'invalid_event','Known lifecycle state required.');
 if(Object.hasOwn(input.details,'decision'))check(['approve','reject'].includes(input.details.decision),'invalid_event','Known decision required.');
 if(Object.hasOwn(input.details,'lane'))check(['academic','institutional','governance'].includes(input.details.lane),'invalid_event','Known lane required.');
 if(Object.hasOwn(input.details,'reasonCode'))check(['reviewed','insufficient_evidence','incorrect_resource','policy_rejected','withdrawn','policy_changed'].includes(input.details.reasonCode),'invalid_event','Safe reason code required.');
 if(input.type==='approval.submitted'){exact(input.details,['state']);check(input.details.state==='submitted','invalid_event','Submission state mismatch.');}
 if(input.type==='approval.expired'){exact(input.details,['state']);check(input.details.state==='expired'&&input.actorId==='syn-system','invalid_event','Expiry state/actor mismatch.');}
 else check(input.actorId!=='syn-system','invalid_event','System identity cannot act as a person.');
 if(input.type==='approval.revoked'){exact(input.details,['state','reasonCode']);check(input.details.state==='revoked'&&['withdrawn','policy_changed'].includes(input.details.reasonCode),'invalid_event','Revocation state mismatch.');}
 if(input.type==='approval.decided'){exact(input.details,['state','decision','lane','reasonCode']);const d=input.details;check(d.decision==='approve'?['submitted','approved'].includes(d.state)&&d.reasonCode==='reviewed':d.state==='rejected'&&['insufficient_evidence','incorrect_resource','policy_rejected'].includes(d.reasonCode),'invalid_event','Decision state/reason mismatch.');}
 const value=immutable({schemaVersion:1,environment:'synthetic',...input});return immutable({...value,hash:digest(value)});
}
export function verifyGovernanceStream(events,expectedHead){
 exact(expectedHead,['streamId','sequence','hash']);syntheticId(expectedHead.streamId);integer(expectedHead.sequence);check(/^[a-f0-9]{64}$/.test(expectedHead.hash),'invalid_event','Expected head required.');
 check(Array.isArray(events)&&events.length===expectedHead.sequence,'event_integrity','Stream length differs from expected head.');
 let previous=GENESIS;const seen=new Set();
 for(let i=0;i<events.length;i++){
  const event=events[i];exact(event,['schemaVersion','environment','eventId','streamId','sequence','previousHash','at','type','actorId','targetId','envelopeDigest','details','hash']);
  const {hash,schemaVersion,environment,...body}=event;check(schemaVersion===1&&environment==='synthetic','event_integrity','Event environment/version mismatch.');
  const rebuilt=governanceEvent(body);check(hash===rebuilt.hash&&body.previousHash===previous&&body.sequence===i+1&&body.streamId===expectedHead.streamId&&!seen.has(body.eventId),'event_integrity','Broken governance event stream.');seen.add(body.eventId);previous=hash;
 }
 check(previous===expectedHead.hash,'event_integrity','Head hash mismatch.');return true;
}
