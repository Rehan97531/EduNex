import {check,exact,integer,immutable} from './canonical.js';
const issued=new WeakSet();
const definitions=Object.freeze({
 'courses.publish':{targetKind:'course',lanes:['academic','governance']},
 'users.role.change':{targetKind:'user',lanes:['institutional','governance']},
});
export const CAPABILITIES=Object.freeze(Object.entries(definitions).flatMap(([action,d])=>['request','execute','revoke',...d.lanes.map(l=>'decide.'+l)].map(s=>action+'.'+s)));
export function createActionRegistry(config){
 exact(config,['version','policies']);check(typeof config.version==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(config.version),'invalid_policy','Explicit policy version required.');
 check(Array.isArray(config.policies)&&config.policies.length>0&&config.policies.length<=2,'invalid_policy','Bounded action policies required.');
 const table=new Map();
 for(const input of config.policies){
  exact(input,['action','maxAgeMs','lanes']);check(Object.hasOwn(definitions,input.action)&&!table.has(input.action),'unknown_action','Unsupported or duplicate action.');
  integer(input.maxAgeMs);check(input.maxAgeMs>0,'invalid_policy','Explicit positive validity required.');
  check(Array.isArray(input.lanes)&&input.lanes.length>0&&input.lanes.length<=2,'invalid_policy','Explicit lanes required.');
  const lanes=input.lanes.map(l=>{exact(l,['lane','quorum']);check(definitions[input.action].lanes.includes(l.lane),'invalid_policy','Unknown action lane.');integer(l.quorum);check(l.quorum>0&&l.quorum<=8,'invalid_policy','Bounded explicit quorum required.');return {...l,capability:input.action+'.decide.'+l.lane};});
  check(new Set(lanes.map(l=>l.lane)).size===lanes.length,'invalid_policy','Duplicate lane.');
  table.set(input.action,immutable({action:input.action,targetKind:definitions[input.action].targetKind,version:config.version,maxAgeMs:input.maxAgeMs,lanes,requestCapability:input.action+'.request',executeCapability:input.action+'.execute',revokeCapability:input.action+'.revoke',authentication:'step-up'}));
 }
 const registry=Object.freeze({get(action){check(table.has(action),'unknown_action','Action is not registered.');return table.get(action);},list(){return immutable([...table.values()]);}});issued.add(registry);return registry;
}
export function requireRegistry(registry){check(issued.has(registry),'untrusted_registry','Issued synthetic registry required.');return registry;}
export function validatePayload(action,payload){
 if(action==='courses.publish'){exact(payload,['status']);check(payload.status==='published','invalid_payload','Only publication is modelled.');}
 else if(action==='users.role.change'){exact(payload,['role']);check(['student','instructor'].includes(payload.role),'invalid_payload','Only existing nonprivileged roles are modelled.');}
 else check(false,'unknown_action','No action schema.');
 return immutable(payload);
}
