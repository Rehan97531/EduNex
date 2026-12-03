import { createHash } from 'node:crypto';
import { db, day, duplicate, notify } from './db.js';

const minute = 60000;
const retention = 30 * 86400000;
const caps = {
  groq: { quality: 2, speed: 3, economy: 3, output: 4000, context: 12000 },
  openai: { quality: 3, speed: 2, economy: 2, output: 8000, context: 24000 },
  anthropic: { quality: 4, speed: 1, economy: 1, output: 8000, context: 24000 },
};
const tasks = {
  outline: { quality: 1, speed: 3, cost: 3, tokens: 1800 },
  curriculum: { quality: 4, speed: 1, cost: 1, tokens: 6000 },
  review: { quality: 4, speed: 2, cost: 1, tokens: 1800 },
};
const stateFor = {
  AI_RATE_LIMITED: 'rate_limited', AI_QUOTA_EXHAUSTED: 'quota_exhausted',
  AI_CONFIGURATION_REQUIRED: 'misconfigured', AI_MODEL_UNAVAILABLE: 'model_unavailable',
  AI_PROVIDER_TIMEOUT: 'unavailable', AI_CONNECTION_FAILED: 'unavailable', AI_PROVIDER_UNAVAILABLE: 'unavailable',
};
const cooldown = { rate_limited: minute, quota_exhausted: 30 * minute, unavailable: 30 * 1000 };
const fallback = new Set([...Object.keys(stateFor), 'AI_OUTPUT_TRUNCATED', 'AI_OUTPUT_INVALID', 'AI_COURSE_INVALID']);
const errorWith = (code, message, status = 503, details = {}) => Object.assign(new Error(message), { code, status, ...details });

function idFor(provider) {
  const fingerprint = [
    process.env[{openai:'OPENAI_API_KEY',anthropic:'ANTHROPIC_API_KEY',groq:'GROQ_API_KEY'}[provider.id]]?.trim(),
    process.env[{openai:'OPENAI_MODEL',anthropic:'ANTHROPIC_MODEL'}[provider.id]]?.trim(),
  ];
  return provider.id + ':' + createHash('sha256').update(JSON.stringify(fingerprint)).digest('hex');
}

export function courseProviderAllowed(id) {
  const policy = process.env.AI_COURSE_ALLOWED_PROVIDERS;
  return Object.hasOwn(caps, id) && (policy === undefined || policy.split(',').map(x => x.trim()).includes(id));
}

export function courseRouteStatus(provider, health, now = Date.now()) {
  if (!provider.configured) return 'not_configured';
  if (!courseProviderAllowed(provider.id)) return 'disabled';
  if (['misconfigured','model_unavailable'].includes(health?.blockedStatus) && !health?.retryAt) return health.blockedStatus;
  if (health?.retryAt && +health.retryAt > now) return health.blockedStatus;
  return currentQuota(health, now).some(window => window.remaining === 0) ? 'rate_limited' : 'available';
}

const currentQuota = (health, now) => ['requests','tokens'].flatMap(unit=>{
  const q=health?.quota?.[unit];
  return q && Number.isInteger(q.remaining) && (q.resetAt ? q.resetAt > now : health.quota.observedAt + minute > now)
    ? [{...q,unit}] : [];
});

export function planCourseRoute(providers, { preferred, task = 'curriculum', size = 0, rates = {}, health = {}, now = Date.now() } = {}) {
  const profile = tasks[task] || tasks.curriculum;
  return providers.filter(p => courseRouteStatus(p, health[p.id], now) === 'available').map(p => {
    const cap = caps[p.id], sample = health[p.id];
    const rate = Number.isFinite(rates[p.id]) && rates[p.id] >= 0 ? rates[p.id] : null;
    const economy = rate === null ? cap.economy : 4 / (1 + Math.log1p(rate));
    const latency = sample?.latencyMs ? Math.min(3, 12000 / Math.max(1000, sample.latencyMs)) : cap.speed;
    const capacity = Math.min(cap.output / profile.tokens, 1) * 4 + (size <= cap.context ? 0 : -7);
    const quota = currentQuota(sample, now);
    const pressure = quota.some(q => q.remaining <= 2) ? 3 : 0;
    const reliability = ((sample?.successes || 0) + 2) / ((sample?.samples || 0) + 3);
    return { id: p.id, score: cap.quality * profile.quality + latency * profile.speed + economy * profile.cost +
      capacity + reliability * 5 - pressure, manual: p.id === preferred };
  }).sort((a,b) => Number(b.manual) - Number(a.manual) || b.score - a.score || a.id.localeCompare(b.id)).map(p => p.id);
}

export async function runCourseRoute(order, call, { preferred, onSwitch } = {}) {
  let previous = preferred && order[0] !== preferred ? preferred : undefined;
  const initial = previous || order[0];
  if (!initial || !order.length) throw errorWith('AI_ALL_UNAVAILABLE','No AI provider is available right now. Try again later.');
  let last;
  for (const selected of [...new Set(order)]) {
    if (previous && previous !== selected) await onSwitch?.(previous, selected, last?.code || 'AI_PROVIDER_UNAVAILABLE');
    try {
      const result = await call(selected, previous);
      return selected === initial ? result : { ...result, fallbackFrom: initial };
    } catch (error) {
      if (!fallback.has(error.code)) throw error;
      last = error;
      previous = selected;
    }
  }
  throw errorWith('AI_ALL_UNAVAILABLE', 'The AI providers could not complete this request. Retry later; your course information is saved.',
    503, { lastProviderCode: last?.code });
}

async function healthFor(providers) {
  const byId=Object.fromEntries(providers.filter(p=>p.configured).map(p=>[idFor(p),p.id]));
  const rows=await db('aiCourseProviderHealth').find({_id:{$in:Object.keys(byId)}}).toArray();
  return Object.fromEntries(rows.map(row=>[byId[row._id],row]));
}

export async function providerAvailability(providers, administrator = false) {
  const health=await healthFor(providers);
  return providers.map(({id,label,configured})=>{
    const state=health[id], status=courseRouteStatus({id,configured},state);
    return { id,label,configured:configured&&courseProviderAllowed(id),status,
      ...(status!=='available'&&state?.retryAt&&+state.retryAt>Date.now()&&{retryAt:state.retryAt}),
      ...(administrator&&{ rateWindow:currentQuota(state,Date.now()), lastError:state?.lastError || null }) };
  });
}

export async function courseRoutingPlan(providers, options) {
  const health=await healthFor(providers);
  return planCourseRoute(providers,{...options,health});
}

async function recordEvent(event) {
  const createdAt=new Date();
  await db('aiCourseProviderEvents').insertOne({...event,createdAt,expiresAt:new Date(+createdAt+retention)});
}

export async function recordCourseRoutingEvent(event) {
  try { await recordEvent(event); }
  catch { console.error(JSON.stringify({event:'ai_course.routing_telemetry_unavailable'})); }
}

async function updateHealth(provider, latencyMs, quota, error, time) {
  const state=stateFor[error?.code];
  const resetAt=quota && Math.max(0,...currentQuota({quota},+time).filter(q=>q.remaining===0).map(q=>q.resetAt||0));
  const retryAt=state&&cooldown[state] ? new Date(Math.max(+time+cooldown[state],error.retryAt||0,resetAt||0)) : null;
  const blockedUntil=retryAt&&Number.isFinite(+retryAt)?retryAt:null;
  const newer={$lte:[{$ifNull:['$updatedAt',new Date(0)]},time]};
  const patch = {
    provider:provider.id, updatedAt:{$max:[{$ifNull:['$updatedAt',new Date(0)]},time]}, expiresAt:new Date(+time+retention),
    samples:{$add:[{$ifNull:['$samples',0]},1]},
    successes:{$add:[{$ifNull:['$successes',0]},error?0:1]},
    ...(!error&&{latencyMs:{$add:[{$multiply:[{$ifNull:['$latencyMs',latencyMs]},0.75]},latencyMs*0.25]}}),
    ...(quota&&{quota:{$cond:[newer,{$literal:quota},'$quota']}}),
    ...(error&&{lastError:{$cond:[newer,error.code||'AI_OUTPUT_INVALID','$lastError']}}),
    ...(state&&{
      blockedStatus:{$cond:[newer,state,'$blockedStatus']},
      retryAt:{$cond:[newer,blockedUntil,'$retryAt']},
    }),
  };
  const filter={_id:idFor(provider)};
  try { await db('aiCourseProviderHealth').updateOne(filter,[{$set:patch}],{upsert:true}); }
  catch(error){ if(!duplicate(error))throw error; await db('aiCourseProviderHealth').updateOne(filter,[{$set:patch}]); }
  if (state === 'misconfigured' || state === 'model_unavailable') {
    const admins = db('users').find({role:'admin',status:'active'},{projection:{_id:1}});
    for await (const admin of admins) await notify(admin._id,'ai-course-config:'+provider.id+':'+day(),
      provider.label+' is unavailable for AI Course Creator. Check the provider configuration in AI Configuration.');
  }
}

export async function trackedCourseProviderCall(provider, context, call) {
  const before=Date.now();
  let result,error,quota;
  try { result=await call(value=>{quota=value;});return result; }
  catch(failure){error=failure;throw failure;}
  finally{
    const latencyMs=Date.now()-before;
    const tokens=Number.isSafeInteger(result?.tokens)&&result.tokens>0?result.tokens:null;
    const rate=context.rate;
    const estimatedCost=tokens!==null&&Number.isFinite(rate)&&rate>=0?tokens*rate/1000000:null;
    const {rate:ignored,...metadata}=context;
    await recordCourseRoutingEvent({...metadata,kind:'attempt',provider:provider.id,latencyMs,tokens,estimatedCost,
      outcome:error?'failed':'succeeded',errorCode:error?.code||null,providerHttpStatus:error?.providerHttpStatus||null});
    try { await updateHealth(provider,latencyMs,quota||error?.quota,error,new Date()); }
    catch { console.error(JSON.stringify({event:'ai_course.provider_health_unavailable',provider:provider.id})); }
  }
}

export async function courseRoutingReport(providers) {
  const events=db('aiCourseProviderEvents');
  const since=new Date(Date.now()-retention);
  const [usage, generations, switches, errors, states, instructors]=await Promise.all([
    events.aggregate([{$match:{createdAt:{$gte:since},kind:'attempt'}},{$group:{_id:'$provider',requests:{$sum:1},
      successes:{$sum:{$cond:[{$eq:['$outcome','succeeded']},1,0]}},averageMs:{$avg:'$latencyMs'},tokens:{$sum:'$tokens'},
      estimatedCost:{$sum:'$estimatedCost'},costSamples:{$sum:{$cond:[{$isNumber:'$estimatedCost'},1,0]}}}},{$sort:{_id:1}}]).toArray(),
    events.aggregate([{$match:{createdAt:{$gte:since},kind:'generation'}},{$group:{_id:'$outcome',count:{$sum:1}}}]).toArray(),
    events.find({createdAt:{$gte:since},kind:'switch'},{projection:{_id:0,from:1,to:1,errorCode:1,createdAt:1}}).sort({createdAt:-1}).limit(12).toArray(),
    events.find({createdAt:{$gte:since},kind:'attempt',outcome:'failed'},{projection:{_id:0,provider:1,errorCode:1,providerHttpStatus:1,createdAt:1}}).sort({createdAt:-1}).limit(12).toArray(),
    providerAvailability(providers,true),
    events.aggregate([{$match:{createdAt:{$gte:since},kind:'attempt'}},{$group:{_id:'$userId',requests:{$sum:1}}},{$sort:{requests:-1}},{$limit:15},
      {$lookup:{from:'users',localField:'_id',foreignField:'_id',as:'account',pipeline:[{$project:{_id:0,name:1,role:1}}]}},
      {$project:{_id:0,requests:1,name:{$first:'$account.name'},role:{$first:'$account.role'}}}]).toArray(),
  ]);
  return {usage,generations,switches,errors,states,instructors,since,totalRequests:usage.reduce((count,p)=>count+p.requests,0)};
}
