import assert from 'node:assert/strict';
import { test } from 'node:test';
import openAI from './openai-tutor.cjs';

test('Tutor uses the OpenAI SDK with private, bounded Responses input and authorized citations', async () => {
  const data = {
    question: 'Is code ko samjhao', mode: 'examples', quickAction: false, courseTitle: 'React',
    history: [{ question: 'Hooks kya hain?', answer: 'Hooks state manage karte hain.' }],
    materials: [{ lessonId: 'react-hooks', title: 'Hooks', section: 'React', text: 'Hooks course notes.' }],
  };
  data.materials[0].file = { filename: 'hooks.pdf', file_data: 'data:application/pdf;base64,JVBERg==' };
  let sent;
  const answer = await openAI.generateTutorAnswer(data, {
    apiKey: 'sdk-transport-test-key', model: 'gpt-5-mini',
    fetch: async (url, options) => {
      assert.equal(String(url), 'https://api.openai.com/v1/responses');
      assert.equal(new Headers(options.headers).get('Authorization'), 'Bearer sdk-transport-test-key');
      sent = JSON.parse(options.body);
      const output = { answer: '**Hooks** ko state ke liye use karte hain.', sourceLessonIds: ['foreign', 'react-hooks'], suggestions: ['Ek misaal dein?', 'Ek misaal dein?'] };
      return Response.json({ object: 'response', status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(output) }] }], usage: { total_tokens: 82 } });
    },
  });
  assert.equal(sent.store, false);
  assert.equal(sent.max_output_tokens, 1800);
  assert.equal(sent.text.format.strict, true);
  assert.match(sent.instructions, /Urdu script, and Roman Urdu/);
  assert.match(sent.instructions, /general educational knowledge/);
  const [context, attachment] = sent.input[0].content;
  assert.deepEqual(JSON.parse(context.text).previousTurns, data.history);
  assert.deepEqual(attachment, { type: 'input_file', ...data.materials[0].file });
  assert.deepEqual(answer.citations, [{ lessonId: 'react-hooks', title: 'Hooks' }]);
  assert.deepEqual(answer.suggestions, ['Ek misaal dein?']);
  assert.equal(answer.tokens, 82);
});

test('Tutor never returns provider error bodies to students', async () => {
  await assert.rejects(openAI.generateTutorAnswer({
    question: 'Explain a topic', mode: 'ask', courseTitle: 'React', materials: [], history: [],
  }, {
    apiKey: 'sdk-transport-test-key', fetch: async () => Response.json({ error: { message: 'private provider details' } }, { status: 401 }),
  }), error => error.status === 503 && error.message.includes('check the OpenAI configuration') && !error.message.includes('private provider details'));
});

test('Claude adapter sends authorized context, accepts Roman Urdu, and validates references', async () => {
  const { askTutorProvider } = await import('./ai-providers.js');
  const input = { question: 'Middleware Roman Urdu mein samjhao', mode: 'explain', courseTitle: 'Express', lessonTitle: 'Middleware lifecycle',
    materials: [{ lessonId: 'middleware', title: 'Middleware', text: 'Authorized course content' }], history: [] };
  const answer = await askTutorProvider('anthropic', input, { apiKey: 'test-claude-key', fetch: async (url, options) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(options.headers['x-api-key'], 'test-claude-key');
    const body = JSON.parse(options.body);
    assert.match(body.system, /Roman Urdu/);
    assert.equal(body.tool_choice.name, 'tutor_answer');
    assert.match(body.messages[0].content[0].text, /Authorized course content/);
    return Response.json({ usage: { input_tokens: 12, output_tokens: 18 }, content: [
      { type: 'tool_use', name: 'tutor_answer', input: { answer: 'Middleware request ke darmiyan chalta hai.', sourceLessonIds: ['middleware', 'outside'], suggestions: [] } },
    ] });
  } });
  assert.equal(answer.provider, 'anthropic');
  assert.equal(answer.tokens, 30);
  assert.deepEqual(answer.citations.map(item => item.lessonId), ['middleware']);
  await assert.rejects(askTutorProvider('anthropic', input, {
    apiKey: 'invalid', fetch: async () => Response.json({ error: 'secret provider response' }, { status: 401 }),
  }), error => error.status === 503 && !error.message.includes('secret provider response'));
});


test('Groq errors are safe and authorized text can be used without sending binary files', async () => {
  const { askTutorProvider } = await import('./ai-providers.js');
  const input = { question: 'Explain React hooks', mode: 'ask', courseTitle: 'React', history: [],
    materials: [{ lessonId: 'hooks', title: 'Hooks', text: 'Authorized course text', file: { file_data: 'binary-pdf' } }] };
  const ask = (status, body) => askTutorProvider('groq', input, {
    apiKey: 'test-groq', fetch: async (url, options) => {
      assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
      assert.match(options.body, /Authorized course text/);
      assert.doesNotMatch(options.body, /binary-pdf/);
      return Response.json(body, { status });
    },
  });
  await assert.rejects(ask(401, { error: 'private provider details' }),
    error => error.status === 503 && !error.message.includes('private provider details'));
  await assert.rejects(ask(429, { error: 'quota' }),
    error => error.status === 429 && error.message.includes('usage limit'));
  await assert.rejects(ask(200, { choices: [{ message: { content: 'invalid JSON' } }] }),
    error => error.status === 502);
});

test('all AI providers send the requested exercise schema through their native structured interfaces', async () => {
  const { askTutorProvider } = await import('./ai-providers.js');
  const schema = { type: 'object', additionalProperties: false, required: ['title'], properties: { title: { type: 'string' } } };
  const structured = { name: 'edunex_practice', instructions: 'Create a study exercise.', schema };
  const expected = { title: 'React practice' };
  const input = { question: 'Create practice for React.', mode: 'practiceBuild', courseTitle: 'React', materials: [], history: [] };
  for (const provider of ['openai', 'anthropic', 'groq']) {
    const response = await askTutorProvider(provider, input, { apiKey: 'test-key', structured, fetch: async (_, options) => {
      const body = JSON.parse(options.body);
      if (provider === 'openai') {
        assert.deepEqual(body.text.format.schema, schema);
        assert.equal(body.text.format.name, 'edunex_practice');
        return Response.json({ object: 'response', status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(expected) }] }] });
      }
      if (provider === 'anthropic') {
        assert.deepEqual(body.tools[0].input_schema, schema);
        assert.equal(body.tool_choice.name, 'edunex_practice');
        return Response.json({ content: [{ type: 'tool_use', name: 'edunex_practice', input: expected }] });
      }
      assert.deepEqual(body.response_format.json_schema.schema, schema);
      assert.equal(body.response_format.json_schema.name, 'edunex_practice');
      return Response.json({ choices: [{ message: { content: JSON.stringify(expected) } }] });
    } });
    assert.equal(response.provider, provider);
    assert.deepEqual(response.data, expected);
  }
});

test('course Groq structured rejection retries once, retains strict schema and never leaks provider output', async () => {
 const {askTutorProvider}=await import('./ai-providers.js');
 const input={question:'Generate a Python course',mode:'ask',courseTitle:'Python',materials:[],history:[]};
 const structured={name:'edunex_course_draft',instructions:'Generate structured content',schema:{type:'object',additionalProperties:false,required:['title'],properties:{title:{type:'string'}}}};
 let calls=0;
 const result=await askTutorProvider('groq',input,{apiKey:'test-key',structured,retryStructured:true,maxTokens:8000,fetch:async(_,options)=>{
  const body=JSON.parse(options.body);assert.equal(body.response_format.json_schema.strict,true);assert.equal(body.max_completion_tokens,8000);
  if(++calls===1)return Response.json({error:{code:'json_validate_failed',message:'private provider details',failed_generation:'private output'}},{status:400});
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({title:'Python'})}}],usage:{total_tokens:100}});
 }});
 assert.equal(calls,2);assert.deepEqual(result.data,{title:'Python'});
 calls=0;
 await assert.rejects(askTutorProvider('groq',input,{apiKey:'test-key',structured,retryStructured:true,fetch:async()=>{calls++;return Response.json({error:{code:'json_validate_failed',message:'private output'}},{status:400});}}),error=>error.code==='AI_OUTPUT_INVALID'&&error.status===502&&!error.message.includes('private'));
 assert.equal(calls,2);
});

test('Groq does not retry quota, credential, ordinary Tutor or truncated-output failures',async()=>{
 const {askTutorProvider}=await import('./ai-providers.js');
 const input={question:'Generate Python',mode:'ask',materials:[],history:[]};
 const structured={name:'course',schema:{type:'object'},instructions:'Course'};
 for(const status of [401,429,500]){
  let calls=0;await assert.rejects(askTutorProvider('groq',input,{apiKey:'test',structured,retryStructured:true,fetch:async()=>{calls++;return Response.json({error:{code:'anything'}},{status});}}));assert.equal(calls,1);
 }
 let calls=0;await assert.rejects(askTutorProvider('groq',input,{apiKey:'test',fetch:async()=>{calls++;return Response.json({error:{code:'json_validate_failed'}},{status:400});}}));assert.equal(calls,1);
 await assert.rejects(askTutorProvider('groq',input,{apiKey:'test',structured,retryStructured:true,fetch:async()=>Response.json({choices:[{finish_reason:'length',message:{content:'{}'}}]})}),error=>error.code==='AI_OUTPUT_TRUNCATED');
});
