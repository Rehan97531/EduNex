import assert from 'node:assert/strict';
import test from 'node:test';
import providerErrors from './ai-provider-errors.cjs';
import { courseRouteStatus, planCourseRoute, runCourseRoute } from './ai-course-router.js';

const providers=['groq','openai','anthropic'].map(id=>({id,configured:true}));
const failure=code=>Object.assign(new Error('test failure'),{code});
const {providerError,quotaSnapshot}=providerErrors;

test('task profiles, observed capacity, costs and manual choice affect the route',()=>{
  assert.equal(planCourseRoute(providers,{task:'outline'})[0],'groq');
  assert.equal(planCourseRoute(providers,{task:'curriculum',size:16000})[0],'anthropic');
  assert.equal(planCourseRoute(providers,{task:'review',preferred:'openai'})[0],'openai');
  assert.notEqual(planCourseRoute(providers,{task:'outline',rates:{groq:100,openai:0}})[0],'groq');
  const now=Date.now();
  const cooling={blockedStatus:'rate_limited',retryAt:new Date(now+60000)};
  assert.equal(courseRouteStatus(providers[0],cooling,now),'rate_limited');
  assert.deepEqual(planCourseRoute(providers,{preferred:'groq',health:{groq:cooling},now}),['anthropic','openai']);
  assert.equal(courseRouteStatus(providers[0],cooling,now+60001),'available');
  const exhausted={quota:{observedAt:now,requests:{remaining:0,resetAt:now+1000}}};
  assert.equal(courseRouteStatus(providers[0],exhausted,now),'rate_limited');
  assert.ok(!planCourseRoute(providers,{task:'outline',health:{groq:exhausted},now}).includes('groq'));
  assert.equal(courseRouteStatus(providers[0],exhausted,now+1001),'available');
  assert.equal(courseRouteStatus(providers[1],{blockedStatus:'misconfigured'}),'misconfigured');
  const old=process.env.AI_COURSE_ALLOWED_PROVIDERS;
  process.env.AI_COURSE_ALLOWED_PROVIDERS='anthropic';
  try{assert.deepEqual(planCourseRoute(providers,{preferred:'openai'}),['anthropic']);}
  finally{if(old===undefined)delete process.env.AI_COURSE_ALLOWED_PROVIDERS;else process.env.AI_COURSE_ALLOWED_PROVIDERS=old;}
});

test('provider errors distinguish billing, throttling, outage, timeout, connection, authentication, and bad input',()=>{
  const before=Date.now();
  const limited=providerError({status:429,headers:new Headers({'Retry-After':'90','x-ratelimit-remaining-requests':'0','x-ratelimit-reset-requests':'2m5s'})});
  assert.equal(limited.code,'AI_RATE_LIMITED');
  assert.ok(limited.retryAt>=before+90000);
  assert.ok(limited.quota.requests.resetAt>=before+125000);
  const cases=[
    [{status:429,body:{error:{code:'insufficient_quota'}}},'AI_QUOTA_EXHAUSTED'],
    [{status:429,body:{error:{type:'rate_limit_error',message:'You have reached your monthly spend limit.'}}},'AI_QUOTA_EXHAUSTED'],
    [{status:529},'AI_PROVIDER_UNAVAILABLE'],
    [{status:503},'AI_PROVIDER_UNAVAILABLE'],
    [{status:504},'AI_PROVIDER_TIMEOUT'],
    [{cause:{name:'TimeoutError'}},'AI_PROVIDER_TIMEOUT'],
    [{cause:{name:'TypeError'}},'AI_CONNECTION_FAILED'],
    [{status:401},'AI_CONFIGURATION_REQUIRED'],
    [{status:404},'AI_MODEL_UNAVAILABLE'],
    [{status:400},'AI_INVALID_REQUEST'],
  ];
  for(const [input,expected] of cases)assert.equal(providerError(input).code,expected);
  assert.equal(quotaSnapshot(new Headers({'anthropic-ratelimit-tokens-remaining':'50'})).tokens.remaining,50);
});

test('walks all three providers at most once and stops for permanent request errors',async()=>{
  const route=['groq','openai','anthropic'],calls=[],changes=[];
  const errors={groq:'AI_RATE_LIMITED',openai:'AI_QUOTA_EXHAUSTED'};
  const result=await runCourseRoute(route,async id=>{
    calls.push(id);if(errors[id])throw failure(errors[id]);return {provider:id};
  },{preferred:'groq',onSwitch:(...args)=>changes.push(args)});
  assert.deepEqual(calls,route);
  assert.equal(result.fallbackFrom,'groq');
  assert.equal(result.provider,'anthropic');
  assert.deepEqual(changes.map(row=>row[2]),['AI_RATE_LIMITED','AI_QUOTA_EXHAUSTED']);
  await assert.rejects(runCourseRoute(route,async()=>{throw failure('AI_CONFIGURATION_REQUIRED');}),{code:'AI_ALL_UNAVAILABLE'});
  await assert.rejects(runCourseRoute([],async()=>assert.fail('must not call a blocked provider')),{code:'AI_ALL_UNAVAILABLE'});
  for(const error of ['AI_INVALID_REQUEST','AI_COURSE_BUDGET']){
    const attempted=[];
    await assert.rejects(runCourseRoute(route,async id=>{attempted.push(id);throw failure(error);}),{code:error});
    assert.deepEqual(attempted,['groq']);
  }
});
