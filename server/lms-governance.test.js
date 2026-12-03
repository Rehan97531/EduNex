import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalCopy,canonicalBytes,digest,immutable} from './governance/canonical.js';
import {createActionRegistry,validatePayload} from './governance/registry.js';
import {createSyntheticAuthority} from './governance/authority.js';
import {createSyntheticApprovalCore} from './governance/approvals.js';
import {envelope} from './governance/models.js';
import {governanceEvent,verifyGovernanceStream,GENESIS} from './governance/audit.js';
const C='courses.publish',U='users.role.change',A=C+'.decide.academic',G=C+'.decide.governance',I=U+'.decide.institutional';
const rejects=(fn,code)=>assert.throws(fn,e=>e.code===code);
function identity(id,kind,capabilities,personId=id){return {id,personId,kind,status:'active',revision:1,validFrom:0,validUntil:10000,stepUpUntil:8000,capabilities,deniedCapabilities:[],scopes:Object.fromEntries(capabilities.map(c=>[c,['syn-course-a','syn-learner']]))};}
function fixture({quorum=1,lanes,people=[]}={}){
 let now=1000;
 const identities=[
  identity('syn-requester','super-admin',[C+'.request',C+'.execute',C+'.revoke',A,U+'.request',U+'.execute',U+'.revoke']),
  identity('syn-executor','super-admin',[C+'.execute',U+'.execute',A]),
  identity('syn-reviewer','reviewer',[A,I]),identity('syn-reviewer-alias','reviewer',[A,I],'syn-reviewer'),
  identity('syn-second','reviewer',[A,I]),identity('syn-author','super-admin',[A]),
  identity('syn-beneficiary','super-admin',[A]),identity('syn-owner','owner',[G,C+'.request',C+'.execute']),
  identity('syn-student','student',[]),identity('syn-learner','student',[]),...people,
 ];
 const byId=new Map(identities.map(x=>[x.id,x]));
 const authority=createSyntheticAuthority({identities:[...byId.values()],clock:()=>now});
 let registry=createActionRegistry({version:'synthetic-v1',policies:[{action:C,maxAgeMs:5000,lanes:lanes||[{lane:'academic',quorum}]},{action:U,maxAgeMs:5000,lanes:[{lane:'institutional',quorum:1}]}]});
 const resources=new Map([['syn-course-a',{id:'syn-course-a',kind:'course',revision:1,status:'review',authorIds:['syn-author'],beneficiaryIds:['syn-beneficiary']}],['syn-learner',{id:'syn-learner',kind:'user',revision:1,role:'student',authorIds:[],beneficiaryIds:[]}]]);
 const core=createSyntheticApprovalCore({registry,authority,readResource:id=>resources.get(id),clock:()=>now,currentRegistry:()=>registry});
 const actor=id=>authority.issue(id),submit=(extra={})=>core.submit({actor:actor('syn-requester'),action:C,targetId:'syn-course-a',payload:{status:'published'},executorId:'syn-executor',expiresAt:2000,idempotencyKey:'request-1',...extra});
 const decide=(requestId,who='syn-reviewer',extra={})=>core.decide({requestId,actor:actor(who),decision:'approve',lane:'academic',reasonCode:'reviewed',...extra});
 const revise=(id,patch)=>{const next={...byId.get(id),...patch,revision:byId.get(id).revision+1};authority.revise(id,next);byId.set(id,next);};
 return {core,authority,resources,actor,submit,decide,revise,byId,setTime:x=>now=x,setRegistry:x=>registry=x};
}
const head=events=>({streamId:events[0].streamId,sequence:events.length,hash:events.at(-1).hash});

test('registry requires explicit supported policy, quorum and validity; unknown actions deny',()=>{
 rejects(()=>createActionRegistry({version:'v1',policies:[]}), 'invalid_policy');
 rejects(()=>createActionRegistry({version:'v1',policies:[{action:'refunds.execute',maxAgeMs:1,lanes:[{lane:'finance',quorum:1}]}]}),'unknown_action');
 rejects(()=>createActionRegistry({version:'v1',policies:[{action:C,maxAgeMs:0,lanes:[{lane:'academic',quorum:1}]}]}),'invalid_policy');
 rejects(()=>createActionRegistry({version:'v1',policies:[{action:C,maxAgeMs:1,lanes:[{lane:'academic',quorum:0}]}]}),'invalid_policy');
 rejects(()=>fixture().submit({action:'constructor'}),'unknown_action');
});
test('policy registry and output cannot be mutated by callers',()=>{
 const r=createActionRegistry({version:'v1',policies:[{action:C,maxAgeMs:500,lanes:[{lane:'academic',quorum:1}]}]});
 assert.throws(()=>r.get(C).lanes.push({lane:'governance',quorum:0}),TypeError);assert.throws(()=>r.get(C).maxAgeMs=1,TypeError);assert.equal(r.list().length,1);
});
test('no implicit Owner, Super Admin, student or auditor permissions',()=>{
 const f=fixture();for(const id of ['syn-owner','syn-student'])rejects(()=>f.authority.inspect(f.actor(id),A,'syn-course-a'),'authority_denied');
 const a=createSyntheticAuthority({identities:[identity('syn-auditor','auditor',[])],clock:()=>1000});rejects(()=>a.inspect(a.issue('syn-auditor'),C+'.request','syn-course-a'),'authority_denied');
});
test('principal ceilings reject blind capability union and unknown privileges',()=>{
 rejects(()=>createSyntheticAuthority({identities:[identity('syn-student','student',[A])],clock:()=>1000}),'ceiling_denied');
 rejects(()=>createSyntheticAuthority({identities:[identity('syn-operator','operator',[G])],clock:()=>1000}),'ceiling_denied');
 rejects(()=>createSyntheticAuthority({identities:[identity('syn-owner','owner',['*'])],clock:()=>1000}),'unknown_permission');
});
test('real IDs, personal-data fields and wildcard scope cannot enter fixture directory',()=>{
 rejects(()=>createSyntheticAuthority({identities:[{...identity('real-user','owner',[])}],clock:()=>1000}),'synthetic_only');
 rejects(()=>createSyntheticAuthority({identities:[{...identity('syn-user','owner',[]),email:'not-accepted'}],clock:()=>1000}),'invalid_shape');
 const i=identity('syn-user','operator',[C+'.request']);i.scopes[C+'.request']=['*'];rejects(()=>createSyntheticAuthority({identities:[i],clock:()=>1000}),'synthetic_only');
});
test('forged, cloned and cross-factory contexts cannot confer authority',()=>{
 const f=fixture(),other=fixture(),ctx=f.actor('syn-requester');
 for(const actor of [{id:'syn-requester',revision:1,role:'owner'},{...ctx},other.actor('syn-requester')])rejects(()=>f.submit({actor}),'untrusted_context');
});
test('explicit deny overrides capability and unrelated resource scope is rejected',()=>{
 const f=fixture();f.revise('syn-requester',{deniedCapabilities:[C+'.request']});rejects(()=>f.submit(),'authority_denied');
 const g=fixture();rejects(()=>g.authority.inspect(g.actor('syn-requester'),C+'.request','syn-course-b'),'authority_denied');
});
test('revoked, disabled, expired or not-yet-valid fixture authority denies',()=>{
 for(const patch of [{status:'revoked'},{status:'disabled'},{validUntil:900},{validFrom:1500}]){const f=fixture();f.revise('syn-requester',patch);rejects(()=>f.actor('syn-requester'),'authority_denied');}
});
test('step-up must be current, and old contexts fail after authority revision',()=>{
 const f=fixture(),old=f.actor('syn-requester');f.revise('syn-requester',{stepUpUntil:1000});rejects(()=>f.submit(),'step_up_required');rejects(()=>f.submit({actor:old}),'authority_denied');
});
test('fixture revision cannot replace stable person identity or reuse revision',()=>{
 const f=fixture(),v=f.byId.get('syn-reviewer');rejects(()=>f.authority.revise(v.id,{...v,revision:2,personId:'syn-other'}),'invalid_identity');rejects(()=>f.authority.revise(v.id,v),'invalid_identity');
});
test('canonical bytes are deterministic across object insertion order',()=>{
 assert.equal(canonicalBytes({z:[1,{b:true,a:null}],a:'course'}),canonicalBytes({a:'course',z:[1,{a:null,b:true}]}));assert.equal(digest({b:2,a:1}),digest({a:1,b:2}));assert.notEqual(digest({a:1}),digest({a:2}));
});
test('canonical encoding rejects unsupported numbers, values, prototypes, cycles and symbols',()=>{
 const cycle={};cycle.self=cycle;
 for(const input of [NaN,Infinity,-0,0.5,Number.MAX_SAFE_INTEGER+1,undefined,1n,new Date(),cycle,{x:undefined},{[Symbol('x')]:1},Object.create({x:1})])assert.throws(()=>canonicalCopy(input));
 assert.throws(()=>canonicalCopy(JSON.parse('{"__proto__":{}}')));assert.throws(()=>canonicalCopy('e\u0301'));assert.throws(()=>canonicalCopy('\ud800'));
});
test('canonical encoding never invokes getters or toJSON; sparse and accessor arrays reject',()=>{
 let invoked=false;const getter={get x(){invoked=true;return 1;}};assert.throws(()=>canonicalCopy(getter));assert.equal(invoked,false);
 assert.throws(()=>canonicalCopy({toJSON(){throw new Error('must not execute');}}));assert.throws(()=>canonicalCopy(Array(2)));
 const a=[1];Object.defineProperty(a,'0',{get(){invoked=true;return 1;},enumerable:true});assert.throws(()=>canonicalCopy(a));assert.equal(invoked,false);
});
test('canonical encoding bounds depth and bytes; copies are deeply immutable',()=>{
 let value={};for(let i=0;i<14;i++)value={a:value};rejects(()=>canonicalCopy(value),'input_limit');rejects(()=>canonicalCopy('x'.repeat(16001)),'invalid_string');
 const data=immutable({a:[{b:1}]});assert.throws(()=>data.a[0].b=2,TypeError);
});
test('payload schemas reject unsupported privilege, unknown fields and prompt-like metadata',()=>{
 rejects(()=>validatePayload(U,{role:'admin'}),'invalid_payload');rejects(()=>validatePayload(C,{status:'published',password:'no'}),'invalid_shape');rejects(()=>validatePayload(C,{status:'draft'}),'invalid_payload');
});
test('submission derives current resource and canonical binding without mutating course',()=>{
 const f=fixture(),before=digest(f.resources.get('syn-course-a')),r=f.submit();assert.equal(r.state,'submitted');assert.equal(r.digest,digest(r.envelope));assert.equal(r.envelope.environment,'synthetic');assert.equal(r.envelope.resourceDigest,before);assert.equal(digest(f.resources.get('syn-course-a')),before);assert.equal(r.envelope.requesterId,'syn-requester');
});
test('identical request retry is idempotent and changed material conflicts',()=>{
 const f=fixture(),r=f.submit();f.setTime(1100);assert.equal(f.submit().envelope.requestId,r.envelope.requestId);assert.equal(f.core.events(r.envelope.requestId).length,1);rejects(()=>f.submit({expiresAt:2100}),'idempotency_conflict');
});
test('expiry is caller-specified within explicit policy and never extended silently',()=>{
 const f=fixture();for(const expiresAt of [1000,6001,-1,'2000'])assert.throws(()=>f.submit({expiresAt}));const r=f.submit();f.setTime(2000);rejects(()=>f.decide(r.envelope.requestId),'expired');assert.equal(f.core.expire(r.envelope.requestId).state,'expired');
});
test('missing, mismatched and invalid resource references fail closed',()=>{
 const f=fixture();f.resources.set('syn-course-a',undefined);rejects(()=>f.submit(),'invalid_shape');
 const g=fixture();g.resources.get('syn-course-a').id='syn-course-b';rejects(()=>g.submit(),'resource_mismatch');
 const h=fixture();h.resources.get('syn-course-a').beneficiaryIds=['unknown-real-user'];rejects(()=>h.submit(),'synthetic_only');
});
test('requester and designated executor cannot self-approve',()=>{
 for(const who of ['syn-requester','syn-executor']){const f=fixture(),r=f.submit();rejects(()=>f.decide(r.envelope.requestId,who),'conflict_of_interest');assert.equal(f.core.get(r.envelope.requestId).state,'submitted');}
});
test('course author and beneficiary cannot approve even with matching capability',()=>{
 for(const who of ['syn-author','syn-beneficiary']){const f=fixture(),r=f.submit();rejects(()=>f.decide(r.envelope.requestId,who),'conflict_of_interest');}
});
test('same-person alias cannot bypass requester conflict',()=>{
 const alias=identity('syn-requester-alias','reviewer',[A],'syn-requester');const f=fixture({people:[alias]}),r=f.submit();rejects(()=>f.decide(r.envelope.requestId,'syn-requester-alias'),'conflict_of_interest');
});
test('one person under multiple accounts cannot satisfy quorum twice',()=>{
 const f=fixture({quorum:2}),r=f.submit();assert.equal(f.decide(r.envelope.requestId).state,'submitted');rejects(()=>f.decide(r.envelope.requestId,'syn-reviewer-alias'),'duplicate_decision');assert.equal(f.decide(r.envelope.requestId,'syn-second').state,'approved');
});
test('cross-lane authority cannot substitute for required independent decisions',()=>{
 const f=fixture({lanes:[{lane:'academic',quorum:1},{lane:'governance',quorum:1}]}),r=f.submit();rejects(()=>f.decide(r.envelope.requestId,'syn-owner'),'authority_denied');assert.equal(f.decide(r.envelope.requestId).state,'submitted');assert.equal(f.decide(r.envelope.requestId,'syn-owner',{lane:'governance'}).state,'approved');
});
test('Owner requester still cannot approve its own governance-lane action',()=>{
 const f=fixture({lanes:[{lane:'governance',quorum:1}]}),r=f.submit({actor:f.actor('syn-owner')});rejects(()=>f.decide(r.envelope.requestId,'syn-owner',{lane:'governance'}),'conflict_of_interest');
});
test('recipient of a role change cannot approve its own change',()=>{
 const learner=identity('syn-learner','reviewer',[I]);const f=fixture({people:[learner]}),r=f.submit({action:U,targetId:'syn-learner',payload:{role:'instructor'}});rejects(()=>f.decide(r.envelope.requestId,'syn-learner',{lane:'institutional'}),'conflict_of_interest');assert.equal(f.decide(r.envelope.requestId,'syn-reviewer',{lane:'institutional'}).state,'approved');assert.equal(f.resources.get('syn-learner').role,'student');
});
test('rejection requires a safe reason and cannot be reversed or reused',()=>{
 const f=fixture(),r=f.submit();rejects(()=>f.decide(r.envelope.requestId,'syn-reviewer',{decision:'reject',reasonCode:'reviewed'}),'invalid_decision');assert.equal(f.decide(r.envelope.requestId,'syn-reviewer',{decision:'reject',reasonCode:'insufficient_evidence'}).state,'rejected');rejects(()=>f.decide(r.envelope.requestId),'invalid_transition');rejects(()=>f.core.previewExecution({requestId:r.envelope.requestId,actor:f.actor('syn-executor')}),'invalid_transition');
});
test('revocation needs explicit scoped authority and remains terminal',()=>{
 const f=fixture(),r=f.submit();f.decide(r.envelope.requestId);rejects(()=>f.core.revoke({requestId:r.envelope.requestId,actor:f.actor('syn-reviewer'),reasonCode:'withdrawn'}),'authority_denied');assert.equal(f.core.revoke({requestId:r.envelope.requestId,actor:f.actor('syn-requester'),reasonCode:'withdrawn'}).state,'revoked');rejects(()=>f.decide(r.envelope.requestId),'invalid_transition');
});
test('resource and policy changes invalidate pending decisions and readiness',()=>{
 const f=fixture(),r=f.submit();f.resources.get('syn-course-a').revision++;rejects(()=>f.decide(r.envelope.requestId),'binding_mismatch');
 const g=fixture(),s=g.submit();g.decide(s.envelope.requestId);g.setRegistry(createActionRegistry({version:'new-policy',policies:[{action:C,maxAgeMs:5000,lanes:[{lane:'academic',quorum:1}]}]}));rejects(()=>g.core.previewExecution({requestId:s.envelope.requestId,actor:g.actor('syn-executor')}),'binding_mismatch');
});
test('revoked approver cannot keep an approved request ready',()=>{
 const f=fixture(),r=f.submit();f.decide(r.envelope.requestId);f.revise('syn-reviewer',{status:'revoked'});rejects(()=>f.core.previewExecution({requestId:r.envelope.requestId,actor:f.actor('syn-executor')}),'authority_denied');
});
test('requester or executor authority revision changes require fresh review',()=>{
 for(const who of ['syn-requester','syn-executor']){const f=fixture(),r=f.submit();f.decide(r.envelope.requestId);f.revise(who,{});rejects(()=>f.core.previewExecution({requestId:r.envelope.requestId,actor:f.actor('syn-executor')}),'authority_changed');}
});
test('expired approver step-up denies readiness and no clock rollback is allowed',()=>{
 const f=fixture(),r=f.submit();f.decide(r.envelope.requestId);f.revise('syn-reviewer',{stepUpUntil:1000});rejects(()=>f.core.previewExecution({requestId:r.envelope.requestId,actor:f.actor('syn-executor')}),'step_up_required');
 const g=fixture();g.submit();g.setTime(999);rejects(()=>g.submit(),'clock_regression');
});
test('readiness preview is bound to designated executor and never executes or claims',()=>{
 const f=fixture(),r=f.submit();f.decide(r.envelope.requestId);rejects(()=>f.core.previewExecution({requestId:r.envelope.requestId,actor:f.actor('syn-requester')}),'executor_denied');const before=digest([...f.resources.values()]),events=f.core.events(r.envelope.requestId).length;
 for(let i=0;i<2;i++)assert.equal(f.core.previewExecution({requestId:r.envelope.requestId,actor:f.actor('syn-executor')}).ready,true);
 assert.equal(digest([...f.resources.values()]),before);assert.equal(f.core.events(r.envelope.requestId).length,events);assert.equal(f.core.get(r.envelope.requestId).state,'approved');assert.equal('execute' in f.core,false);
});
test('decision and envelope snapshots cannot be changed by callers',()=>{
 const f=fixture(),r=f.submit();assert.throws(()=>r.envelope.executorId='syn-requester',TypeError);assert.throws(()=>r.state='approved',TypeError);const approved=f.decide(r.envelope.requestId);assert.throws(()=>approved.decisions[0].personId='syn-other',TypeError);
});
test('rejected resubmission is a new request with no carried decisions',()=>{
 const f=fixture(),r=f.submit();f.decide(r.envelope.requestId,'syn-reviewer',{decision:'reject',reasonCode:'policy_rejected'});const fresh=f.submit({idempotencyKey:'request-2'});assert.notEqual(fresh.envelope.requestId,r.envelope.requestId);assert.equal(fresh.state,'submitted');assert.deepEqual(fresh.decisions,[]);
});
test('governance event structures verify ordered chain against explicit expected head',()=>{
 const f=fixture(),r=f.submit();f.decide(r.envelope.requestId);const events=f.core.events(r.envelope.requestId);assert.equal(verifyGovernanceStream(events,head(events)),true);assert.equal(events[0].previousHash,GENESIS);assert.equal(events[0].environment,'synthetic');assert.equal(events[1].details.decision,'approve');
});
test('event tamper, reordering, truncation, duplicate and wrong expected head are detected',()=>{
 const f=fixture(),r=f.submit();f.decide(r.envelope.requestId);const events=f.core.events(r.envelope.requestId),expected=head(events);
 for(const bad of [[{...events[0],actorId:'syn-other'},events[1]],[events[1],events[0]],[events[0]],[events[0],events[0]]])assert.throws(()=>verifyGovernanceStream(bad,expected));rejects(()=>verifyGovernanceStream(events,{...expected,hash:GENESIS}),'event_integrity');
});
test('events reject secret/free-form fields and foreign environment; data is immutable',()=>{
 const f=fixture(),r=f.submit(),event=f.core.events(r.envelope.requestId)[0];const {hash,schemaVersion,environment,...body}=event;
 rejects(()=>governanceEvent({...body,details:{state:'submitted',password:'private'}}),'invalid_shape');rejects(()=>governanceEvent({...body,details:{state:'submitted',reasonCode:'free text'}}),'invalid_event');rejects(()=>verifyGovernanceStream([{...event,environment:'production'}],head([event])),'event_integrity');assert.throws(()=>event.details.state='approved',TypeError);
});
test('untrusted adapters, unsupported flags and client supplied approver fields reject',()=>{
 const f=fixture();rejects(()=>createSyntheticApprovalCore({registry:{},authority:f.authority,readResource:()=>{},clock:()=>1000}),'untrusted_registry');rejects(()=>f.submit({approvedBy:'syn-owner'}),'invalid_shape');const r=f.submit();rejects(()=>f.core.decide({requestId:r.envelope.requestId,actor:f.actor('syn-reviewer'),decision:'approve',lane:'academic',reasonCode:'reviewed',role:'owner'}),'invalid_shape');
});

test('canonical object keys must use unambiguous normalized Unicode',()=>{
 assert.throws(()=>canonicalCopy({'e\u0301':1}));assert.throws(()=>canonicalCopy({'\ud800':1}));
});
test('direct envelope validation enforces action schema, kind, version and unique conflicts',()=>{
 const f=fixture(),r=f.submit();rejects(()=>envelope({...r.envelope,action:'refunds.execute'}),'invalid_envelope');rejects(()=>envelope({...r.envelope,targetKind:'user'}),'invalid_envelope');rejects(()=>envelope({...r.envelope,payload:{status:'draft'}}),'invalid_payload');rejects(()=>envelope({...r.envelope,conflictPersonIds:['syn-one','syn-one']}),'invalid_envelope');
});
test('event type, outcome and actor must agree; no fake approval history structure',()=>{
 const f=fixture(),r=f.submit();const {hash,schemaVersion,environment,...body}=f.core.events(r.envelope.requestId)[0];
 rejects(()=>governanceEvent({...body,details:{state:'approved'}}),'invalid_event');rejects(()=>governanceEvent({...body,type:'approval.decided',details:{state:'approved',decision:'reject',lane:'academic',reasonCode:'reviewed'}}),'invalid_event');rejects(()=>governanceEvent({...body,type:'approval.expired',details:{state:'expired'}}),'invalid_event');
});
test('synthetic system actor cannot be granted human authority',()=>{
 rejects(()=>createSyntheticAuthority({identities:[identity('syn-system','owner',[])],clock:()=>1000}),'invalid_identity');
});
test('failed decision validation appends no false success evidence',()=>{
 const f=fixture(),r=f.submit(),before=digest(f.core.events(r.envelope.requestId));rejects(()=>f.decide(r.envelope.requestId,'syn-author'),'conflict_of_interest');assert.equal(digest(f.core.events(r.envelope.requestId)),before);assert.equal(f.core.get(r.envelope.requestId).revision,1);
});
