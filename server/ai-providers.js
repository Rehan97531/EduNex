import openAI from './openai-tutor.cjs';
import providerErrors from './ai-provider-errors.cjs';
const { providerError, quotaSnapshot } = providerErrors;
import { assert, db, day, http, inDemoWorkspace, throttle } from './db.js';

const claudeKey = () => process.env.ANTHROPIC_API_KEY?.trim();
const groqKey = () => process.env.GROQ_API_KEY?.trim();
const groqModel = 'openai/gpt-oss-20b';
const claudeModel = () => process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-4-6';

export function tutorProviders() {
  return inDemoWorkspace() ? [] : courseAIProviders();
}

export function courseAIProviders() {
  return [
    { id: 'openai', label: 'GPT', configured: openAI.isOpenAIConfigured() },
    { id: 'anthropic', label: 'Claude', configured: Boolean(claudeKey()) },
    { id: 'groq', label: 'GPT-OSS (Groq)', configured: Boolean(groqKey()) },
  ];
}

export function selectTutorProvider(requested, preferred) {
  const providers = tutorProviders();
  if (requested === 'reference') return 'reference';
  if (!requested) return providers.find(provider => provider.id === preferred && provider.configured)?.id
    || providers.find(provider => provider.configured)?.id || 'reference';
  const provider = providers.find(item => item.id === requested);
  assert(provider, 400, 'Choose a supported Tutor provider.');
  assert(provider.configured, 503, provider.label + ' is unavailable. Ask an administrator to configure it.');
  return provider.id;
}

export async function consumeLearningAI(userId, settings) {
  const limit = settings?.aiLimit ?? (Number(process.env.AI_DAILY_LIMIT) || 20);
  assert(limit > 0, 503, 'AI learning tools are paused.');
  await throttle('tutor-burst:' + userId, 6, 60000);
  await throttle('tutor:' + userId + ':' + day(), limit, 86400000);
}

export async function askTutorProvider(provider, input, options = {}) {
  if (provider === 'openai') return openAI.generateTutorAnswer(input, options);
  if (provider === 'groq') return askGroq(input, options);
  assert(provider === 'anthropic', 400, 'Choose a supported Tutor provider.');
  const key = options.apiKey || claudeKey();
  assert(key, 503, 'Claude is unavailable. Ask an administrator to configure it.');
  const model = options.model || claudeModel();
  const custom = options.structured;
  const toolName = custom?.name || 'tutor_answer';
  const { materials, ...question } = input;
  const content = [{ type: 'text', text: JSON.stringify({
    ...question, task: openAI.modes[input.mode],
    courseSources: materials.map(({ file, ...item }) => ({ ...item, attachedFile: file?.filename })),
  }) }];
  const file = materials.find(item => item.file)?.file;
  if (file) content.push({ type: 'document', title: file.filename,
    source: { type: 'base64', media_type: 'application/pdf', data: file.file_data.split(',')[1] } });
  const response = await (options.fetch || fetch)('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(28000), redirect: 'error',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model, max_tokens: Math.min(8000, Math.max(256, Number(options.maxTokens) || 1800)), system: custom?.instructions || openAI.instructions, messages: [{ role: 'user', content }],
      tools: [{ name: toolName, description: custom ? 'Return the requested exercise.' : 'Return the tutorial, course source IDs, and follow-up questions.', input_schema: custom?.schema || openAI.format.schema }],
      tool_choice: { type: 'tool', name: toolName },
    }),
  }).catch(cause => { if (options.routeCourse) throw providerError({cause}); return null; });
  const data = await response?.json().catch(() => null);
  if (options.routeCourse && !response?.ok) throw providerError({status:response?.status,body:data,headers:response?.headers});
  if (response?.status === 429) throw http(429, 'Claude is rate limited. Try again later.');
  if ([401, 403].includes(response?.status)) throw http(503, 'Claude is unavailable. Ask an administrator to check the configuration.');
  assert(response?.ok, 503, 'Claude is temporarily unavailable. Please try again.');
  options.onQuota?.(quotaSnapshot(response.headers));
  const structured = data?.content?.find(item => item.type === 'tool_use' && item.name === toolName)?.input;
  return providerResult(custom, structured, materials, provider, model, (data?.usage?.input_tokens || 0) + (data?.usage?.output_tokens || 0), 'Claude');
}

async function askGroq(input, options) {
  const key = options.apiKey || groqKey();
  assert(key, 503, 'GPT-OSS is unavailable. Ask an administrator to configure Groq.');
  const { materials, ...question } = input;
  const { type, ...schema } = openAI.format;
  const custom = options.structured;
  // Course generation may retry one structured-output rejection; ordinary Tutor calls retain one attempt.
  const attempts = custom && options.retryStructured === true ? 2 : 1;
  let data;
  for (let attempt = 0; attempt < attempts; attempt++) {
  const response = await (options.fetch || fetch)('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(28000), redirect: 'error',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: groqModel, max_completion_tokens: Math.min(8000, Math.max(256, Number(options.maxTokens) || 2500)), reasoning_effort: 'low', include_reasoning: false,
      response_format: { type, json_schema: custom ? { ...schema, name: custom.name, schema: custom.schema } : schema },
      messages: [
        { role: 'system', content: custom?.instructions || openAI.instructions },
        { role: 'user', content: JSON.stringify({
          ...question, task: openAI.modes[input.mode],
          courseSources: materials.map(({ file, ...source }) => source),
        }) },
      ],
    }),
  }).catch(cause => { if (options.routeCourse) throw providerError({cause}); return null; });
  data = await response?.json().catch(() => null);
  if (options.routeCourse && !response?.ok && !(response?.status === 400 && data?.error?.code === 'json_validate_failed')) {
    throw providerError({status:response?.status,body:data,headers:response?.headers});
  }
  if (response?.status === 429) throw Object.assign(http(429, 'GPT-OSS has reached its Groq usage limit. Try again later.'), { code: 'AI_RATE_LIMITED' });
  if ([401, 403].includes(response?.status)) throw Object.assign(http(503, 'GPT-OSS is unavailable. Ask an administrator to check the Groq configuration.'), { code: 'AI_CONFIGURATION_REQUIRED' });
  if (custom && response?.status === 400 && data?.error?.code === 'json_validate_failed') {
    if (attempt + 1 < attempts) continue;
    throw Object.assign(http(502, 'AI could not produce the required course format. Retry generation safely.'), { code: 'AI_OUTPUT_INVALID' });
  }
  if (!response?.ok) throw Object.assign(http(503, 'GPT-OSS is temporarily unavailable. Please try again.'), { code: 'AI_PROVIDER_UNAVAILABLE' });
  options.onQuota?.(quotaSnapshot(response.headers));
  if (custom && data?.choices?.[0]?.finish_reason === 'length') throw Object.assign(http(502, 'AI reached the response limit before completing the course. Retry safely.'), { code: 'AI_OUTPUT_TRUNCATED' });
  let structured;
  try { structured = JSON.parse(data?.choices?.[0]?.message?.content); } catch { /* Validated below. */ }
  if (custom && (!structured || typeof structured !== 'object' || Array.isArray(structured))) {
    if (attempt + 1 < attempts) continue;
    throw Object.assign(http(502, 'AI returned invalid structured content. Retry generation safely.'), { code: 'AI_OUTPUT_INVALID' });
  }
  return providerResult(custom, structured, materials, 'groq', groqModel, data?.usage?.total_tokens || 0, 'GPT-OSS');
  }
}

function providerResult(custom, structured, materials, provider, model, tokens, label) {
  if (custom) {
    if (!structured || typeof structured !== 'object' || Array.isArray(structured)) throw Object.assign(http(502, label + ' returned an unreadable exercise.'), {code:'AI_OUTPUT_INVALID'});
    return { data: structured, provider, model, tokens };
  }
  assert(typeof structured?.answer === 'string' && structured.answer.trim() && Array.isArray(structured.sourceLessonIds)
    && Array.isArray(structured.suggestions), 502, label + ' returned an unreadable response. Please retry.');
  const ids = new Set(structured.sourceLessonIds);
  return {
    answer: structured.answer.trim().slice(0, 12000),
    suggestions: [...new Set(structured.suggestions.filter(item => typeof item === 'string').map(item => item.trim())
      .filter(item => item.length >= 3 && item.length <= 200))].slice(0, 3),
    citations: materials.filter(item => ids.has(item.lessonId)).map(({ lessonId, title }) => ({ lessonId, title })),
    provider, model, tokens,
  };
}

export async function discoveryAI(question) {
  if (inDemoWorkspace() || process.env.VIDEO_AI_MATCHING === 'false') return null;
  const available=tutorProviders().filter(item=>item.configured);
  const provider=(available.find(item=>item.id==='groq')||available[0])?.id;
  if (!provider) return null;
  try {
    return (await askTutorProvider(provider, { question, mode: 'ask', quickAction: false, courseTitle: 'Educational video discovery', history: [], materials: [] })).answer;
  } catch {
    return null;
  }
}
