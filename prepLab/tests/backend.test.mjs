import test from 'node:test';
import assert from 'node:assert/strict';
import {createApiHandler} from '../server/api.mjs';

const profile={role:'韌體工程師',resume:'我寫過 C++',count:1};
const question={id:'q1',kind:'discussion',title:'邊界',category:'C++',level:'基礎',prompt:'如何測試？',code:'',starterCode:{python:'',c:'',cpp:''},followup:'舉例？',hint:'檢查邊界',checks:[],testCases:[],reasoningChecks:[]};
const body={action:'followup',requestId:'request-1',profile,question,answer:{text:'我會測試空陣列'}};
const responseData=data=>new Response(JSON.stringify({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(data)}]}],usage:{input_tokens:20,output_tokens:10,total_tokens:30}}));
const request=(data=body,headers={},url='http://127.0.0.1:4173/api/interview')=>new Request(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(data)});
const handler=(extra={},fetchImpl=async()=>responseData({followup:'空陣列應有什麼結果？'}))=>createApiHandler({env:{OPENAI_API_KEY:'fake-test-key',...extra},fetchImpl});

test('health discloses configuration but never key, and missing key does not fake AI',async()=>{
  const api=createApiHandler();const health=await(await api(new Request('http://localhost/api/health'))).json();assert.equal(health.configured,false);assert.equal(health.version,'2.0.0');const r=await api(request());assert.equal(r.status,503);assert.equal((await r.json()).error.code,'AI_NOT_CONFIGURED');
});
test('structured Responses request uses developer instructions, disabled storage and metadata',async()=>{
  let upstream;const api=handler({},async(url,options)=>{upstream={url,options,body:JSON.parse(options.body)};return responseData({followup:'空陣列應有什麼結果？'});});const r=await api(request());assert.equal(r.status,200);const output=await r.json();assert.equal(output.data.followup,'空陣列應有什麼結果？');assert.equal(output.meta.usage.total_tokens,30);assert.equal(upstream.body.store,false);assert.equal(upstream.body.text.format.strict,true);assert.equal(upstream.body.model,'gpt-4.1');assert.equal(upstream.url,'https://api.openai.com/v1/responses');assert.ok(!JSON.stringify(output).includes('fake-test-key'));
});
test('concurrent identical requests share one paid upstream call; changed contents conflict',async()=>{
  let calls=0;const api=handler({},async()=>{calls++;await new Promise(resolve=>setTimeout(resolve,20));return responseData({followup:'空陣列呢？'});});const results=await Promise.all([api(request()),api(request())]);assert.deepEqual(results.map(r=>r.status),[200,200]);assert.equal(calls,1);assert.equal((await api(request({...body,answer:{text:'不同內容'}}))).status,409);assert.equal(calls,1);
});
test('failed in-flight requests are deduplicated but a later explicit retry can succeed',async()=>{
  let calls=0;const api=handler({},async()=>{calls++;await new Promise(resolve=>setTimeout(resolve,20));return calls===1?new Response('temporary failure',{status:503}):responseData({followup:'重試成功的追問'});});
  const failed=await Promise.all([api(request()),api(request())]);assert.deepEqual(failed.map(r=>r.status),[502,502]);assert.equal(calls,1);
  const retried=await api(request());assert.equal(retried.status,200);assert.equal((await retried.json()).data.followup,'重試成功的追問');assert.equal(calls,2);
  assert.equal((await api(request())).status,200);assert.equal(calls,2);
});
test('bearer auth protects remote access and cross-origin requests are rejected',async()=>{
  const api=handler({APP_ACCESS_TOKEN:'test-access'});assert.equal((await api(request())).status,401);assert.equal((await api(request(body,{authorization:'Bearer test-access',origin:'https://evil.example'}))).status,403);assert.equal((await api(request(body,{authorization:'Bearer test-access'}))).status,200);assert.equal((await handler()(request(body,{},'https://public.example/api/interview'))).status,503);
});
test('private hosted gate can be explicitly selected; provider errors do not disclose secrets',async()=>{
  const api=handler({TRUST_SITES_GATE:'true'},async()=>new Response('fake-test-key private error',{status:401}));const r=await api(request(body,{},'https://private.example/api/interview'));assert.equal(r.status,502);assert.ok(!(await r.text()).includes('fake-test-key'));
});
test('bad action, empty answer, oversized fields, prototype names and too many questions are refused before network',async()=>{
  let calls=0;const api=handler({},async()=>{calls++;return responseData({});});for(const data of [{...body,action:'__proto__'},{...body,answer:{text:''}},{...body,profile:{...profile,resume:'x'.repeat(20001)}},{...body,action:'plan',profile:{...profile,count:6}}])assert.equal((await api(request(data))).status,400);assert.equal(calls,0);
});
test('invalid or unfinished model output never reaches the report as feedback',async()=>{
  for(const value of [new Response(JSON.stringify({status:'incomplete',output:[]})),responseData({unexpected:'yes'}),new Response(JSON.stringify({status:'completed',output:[{content:[{type:'refusal',refusal:'No'}]}]}))]){const r=await handler({},async()=>value)(request());assert.ok([422,502].includes(r.status));}
});
test('feedback rejects fabricated quoted evidence',async()=>{
  const data={summary:'摘要',strengths:[{point:'測試',evidence:'未曾說過的話'}],improvements:[],languagePolish:[],unassessed:[]};const api=handler({},async()=>responseData(data));const r=await api(request({...body,action:'feedback'}));assert.equal(r.status,502);assert.equal((await r.json()).error.code,'INVALID_MODEL_OUTPUT');
});
test('feedback accepts exact answer evidence and missing-detail suggestions',async()=>{
  const data={summary:'摘要',strengths:[{point:'測試',evidence:'空陣列'}],improvements:[{point:'尚未提及預期結果',evidence:'',suggestion:'補充回傳值'}],languagePolish:[],unassessed:['效能']};assert.equal((await handler({},async()=>responseData(data))(request({...body,action:'feedback'}))).status,200);
});
test('plan enforces question count and unique identifiers',async()=>{
  const api=handler({},async()=>responseData({questions:[question,question]}));assert.equal((await api(request({...body,action:'plan',profile:{...profile,count:2},questions:[]}))).status,502);
});
test('generated question IDs are safe and editable question lengths are enforced without truncation',async()=>{
  const invalid=[{id:'__proto__'},{id:'constructor'},{id:'prototype'},{id:'a/b'},{id:'含中文'},{id:'q'.repeat(151)},{title:'t'.repeat(101)},{category:'c'.repeat(51)},{prompt:'p'.repeat(10001)},{code:'c'.repeat(30001)},{followup:'f'.repeat(1001)},{hint:'h'.repeat(3001)},{title:'  '}];
  for(const patch of invalid){const api=handler({},async()=>responseData({questions:[{...question,...patch}]}));assert.equal((await api(request({...body,action:'plan',questions:[]}))).status,502,JSON.stringify(Object.keys(patch)));}
  assert.equal((await handler({},async()=>responseData({questions:[{...question,id:'q_1-abc'}]}))(request({...body,action:'plan',questions:[]}))).status,200);
});
test('JD accepts the same 12000 character limit exposed by the interface',async()=>{
  const api=handler();assert.equal((await api(request({...body,profile:{...profile,jd:'職'.repeat(12000)}}))).status,200);assert.equal((await api(request({...body,requestId:'overlong-jd',profile:{...profile,jd:'職'.repeat(12001)}}))).status,400);
});
test('rate limit applies before new paid calls while cached request remains available',async()=>{
  const api=handler({MAX_REQUESTS_PER_MINUTE:'1'});assert.equal((await api(request())).status,200);assert.equal((await api(request())).status,200);assert.equal((await api(request({...body,requestId:'request-2'}))).status,429);
});
test('Realtime creates native audio session with manual turns and returns only ephemeral credential',async()=>{
  let sent;const api=handler({},async(url,options)=>{sent={url,body:JSON.parse(options.body)};return new Response(JSON.stringify({value:'ek_example',expires_at:123456789,session:{internal:'not-returned'}}));});const r=await api(request({requestId:'voice-1',profile,question},{},'http://localhost/api/realtime-token'));assert.equal(r.status,200);assert.deepEqual(await r.json(),{value:'ek_example',expiresAt:123456789,model:'gpt-realtime'});assert.equal(sent.url,'https://api.openai.com/v1/realtime/client_secrets');assert.equal(sent.body.session.audio.input.turn_detection,null);assert.deepEqual(sent.body.session.output_modalities,['audio']);assert.equal(sent.body.expires_after.seconds,120);
});
test('malformed JSON and oversized body return bounded client errors',async()=>{
  const api=handler();const malformed=new Request('http://localhost/api/interview',{method:'POST',headers:{'content-type':'application/json'},body:'{'});assert.equal((await api(malformed)).status,400);assert.equal((await api(request({...body,extra:'x'.repeat(260000)}))).status,413);
});

const geminiResponse=(data,extra={})=>new Response(JSON.stringify({candidates:[{content:{parts:[{thought:true,text:'internal reasoning'},{text:JSON.stringify(data)}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:25,candidatesTokenCount:15,totalTokenCount:40},...extra}));
const geminiHandler=(extra={},fetchImpl=async()=>geminiResponse({followup:'Gemini 追問？'}))=>createApiHandler({env:{GEMINI_API_KEY:'fake-gemini-key',...extra},fetchImpl});

test('health discloses dual-provider status and realtime availability without leaking keys',async()=>{
  const api=createApiHandler({env:{OPENAI_API_KEY:'secret-oai',GEMINI_API_KEY:'secret-gem',AI_PROVIDER:'gemini',GEMINI_TEXT_MODEL:'gemini-3.5-flash-lite'}});
  const raw=await(await api(new Request('http://localhost/api/health'))).text();
  assert.ok(!raw.includes('secret-oai')&&!raw.includes('secret-gem'));
  const health=JSON.parse(raw);
  assert.equal(health.configured,true);
  assert.equal(health.defaultProvider,'gemini');
  assert.equal(health.textModel,'gemini-3.5-flash-lite');
  assert.equal(health.realtimeConfigured,true);
  assert.deepEqual(health.providers,{
    openai:{configured:true,textModel:'gpt-4.1',models:['gpt-4.1','gpt-4.1-mini'],realtimeModel:'gpt-realtime',voiceSupported:true},
    gemini:{configured:true,textModel:'gemini-3.5-flash-lite',fallbackModels:['gemini-3.1-flash-lite','gemini-3.5-flash'],models:['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.5-flash'],voiceSupported:false},
  });
});

test('Gemini structured request uses x-goog-api-key header, skips thought parts, maps usage, and verifies evidence',async()=>{
  let upstream;
  const api=geminiHandler({},async(url,options)=>{upstream={url,headers:options.headers,body:JSON.parse(options.body)};return geminiResponse({followup:'Gemini 追問？'});});
  const r=await api(request());assert.equal(r.status,200);
  const output=await r.json();
  assert.equal(output.data.followup,'Gemini 追問？');
  assert.equal(output.meta.provider,'gemini');
  assert.equal(output.meta.model,'gemini-3.5-flash-lite');
  assert.deepEqual(output.meta.usage,{input_tokens:25,output_tokens:15,total_tokens:40});
  assert.equal(upstream.url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
  assert.ok(!upstream.url.includes('fake-gemini-key'));
  assert.equal(upstream.headers['x-goog-api-key'],'fake-gemini-key');
  assert.equal(upstream.body.generationConfig.responseMimeType,'application/json');
  assert.ok(upstream.body.generationConfig.responseJsonSchema);
  assert.ok(upstream.body.systemInstruction?.parts?.[0]?.text);
  assert.ok(upstream.body.contents?.[0]?.parts?.[0]?.text);
  assert.ok(upstream.body.generationConfig.maxOutputTokens>=3000);

  const badEvidenceApi=geminiHandler({},async()=>geminiResponse({summary:'摘要',strengths:[{point:'測試',evidence:'憑空捏造的引文'}],improvements:[],unassessed:[]}));
  const badRes=await badEvidenceApi(request({...body,action:'feedback'}));
  assert.equal(badRes.status,502);assert.equal((await badRes.json()).error.code,'INVALID_MODEL_OUTPUT');
});

test('Gemini error mapping handles safety, truncation, rate limit, invalid key, and missing OpenAI realtime honestly',async()=>{
  const refusalRes=await geminiHandler({},async()=>new Response(JSON.stringify({promptFeedback:{blockReason:'SAFETY'}})))(request());
  assert.equal(refusalRes.status,422);assert.equal((await refusalRes.json()).error.code,'MODEL_REFUSAL');

  const safetyFinish=await geminiHandler({},async()=>new Response(JSON.stringify({candidates:[{finishReason:'SAFETY',content:{parts:[]}}]})))(request());
  assert.equal(safetyFinish.status,422);assert.equal((await safetyFinish.json()).error.code,'MODEL_REFUSAL');

  const truncated=await geminiHandler({},async()=>new Response(JSON.stringify({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'{'}]}}]})))(request());
  assert.equal(truncated.status,502);assert.equal((await truncated.json()).error.code,'INCOMPLETE_RESPONSE');

  const limited=await geminiHandler({},async()=>new Response('rate limit',{status:429}))(request());
  assert.equal(limited.status,429);assert.equal((await limited.json()).error.code,'PROVIDER_LIMIT');

  const badKey=await geminiHandler({},async()=>new Response(JSON.stringify({error:{code:400,message:'API key not valid fake-gemini-key',details:[{reason:'API_KEY_INVALID'}]}}),{status:400}))(request());
  assert.equal(badKey.status,502);
  const badKeyBody=await badKey.text();
  assert.equal(JSON.parse(badKeyBody).error.code,'PROVIDER_ACCESS');
  assert.ok(!badKeyBody.includes('fake-gemini-key'));

  const forbidden=await geminiHandler({},async()=>new Response('forbidden fake-gemini-key',{status:403}))(request());
  assert.equal(forbidden.status,502);
  const forbiddenBody=await forbidden.text();
  assert.equal(JSON.parse(forbiddenBody).error.code,'PROVIDER_ACCESS');
  assert.ok(!forbiddenBody.includes('fake-gemini-key'));

  const voiceRes=await geminiHandler()(request({requestId:'voice-gem',profile,question},{},'http://localhost/api/realtime-token'));
  assert.equal(voiceRes.status,503);assert.equal((await voiceRes.json()).error.code,'AI_NOT_CONFIGURED');
});

test('dual-provider routing obeys AI_PROVIDER, explicit provider, unconfigured rejection, validation, and conflict detection',async()=>{
  const calls=[];
  const dual=createApiHandler({
    env:{OPENAI_API_KEY:'oai-k',GEMINI_API_KEY:'gem-k',AI_PROVIDER:'gemini'},
    fetchImpl:async(url,options)=>{
      calls.push({url,body:JSON.parse(options.body)});
      return url.includes('generativelanguage.googleapis.com')
        ? geminiResponse({followup:'Gemini default'})
        : responseData({followup:'OpenAI explicit'});
    }
  });
  const autoRes=await dual(request({ ...body, requestId:'req-auto' }));
  assert.equal(autoRes.status,200);
  assert.equal((await autoRes.json()).meta.provider,'gemini');
  assert.ok(calls[0].url.includes('generativelanguage.googleapis.com'));
  assert.equal(calls[0].body.contents[0].parts[0].text.includes('"provider"'),false);

  const explicitAuto=await dual(request({ ...body, requestId:'req-auto-2', provider:'auto' }));
  assert.equal(explicitAuto.status,200);assert.equal((await explicitAuto.json()).meta.provider,'gemini');

  const explicitOai=await dual(request({ ...body, requestId:'req-oai', provider:'openai' }));
  assert.equal(explicitOai.status,200);assert.equal((await explicitOai.json()).meta.provider,'openai');
  assert.equal(calls[2].url,'https://api.openai.com/v1/responses');

  const explicitGem=await dual(request({ ...body, requestId:'req-gem', provider:'gemini' }));
  assert.equal(explicitGem.status,200);assert.equal((await explicitGem.json()).meta.provider,'gemini');

  const conflictRes=await dual(request({ ...body, requestId:'req-oai', provider:'gemini' }));
  assert.equal(conflictRes.status,409);assert.equal((await conflictRes.json()).error.code,'REQUEST_CONFLICT');

  let networkHits=0;
  const openaiOnly=handler({},async()=>{networkHits++;return responseData({followup:'x'});});
  const missingGem=await openaiOnly(request({ ...body, requestId:'req-missing-gem', provider:'gemini' }));
  assert.equal(missingGem.status,503);assert.equal((await missingGem.json()).error.code,'AI_NOT_CONFIGURED');

  const badProvider=await openaiOnly(request({ ...body, requestId:'req-bad-prov', provider:'claude' }));
  assert.equal(badProvider.status,400);assert.equal((await badProvider.json()).error.code,'INVALID_INPUT');
  assert.equal(networkHits,0);
});

test('Gemini plan schema omits maxLength/maxItems while server validateOutput still rejects oversized output',async()=>{
  let sentSchema;
  const api=geminiHandler({},async(_url,options)=>{
    sentSchema=JSON.parse(options.body).generationConfig.responseJsonSchema;
    return geminiResponse({questions:[{...question,id:'q_gem_1'}]});
  });
  const ok=await api(request({...body,action:'plan',requestId:'gem-schema-ok',questions:[question]}));
  assert.equal(ok.status,200);
  const serialized=JSON.stringify(sentSchema);
  assert.equal(serialized.includes('"maxLength"'),false);
  assert.equal(serialized.includes('"maxItems"'),false);
  assert.equal(sentSchema.properties.questions.items.additionalProperties,false);

  const oversized=geminiHandler({},async()=>geminiResponse({questions:[{...question,id:'q_gem_big',title:'t'.repeat(101)}]}));
  const rejected=await oversized(request({...body,action:'plan',requestId:'gem-schema-big',questions:[question]}));
  assert.equal(rejected.status,502);assert.equal((await rejected.json()).error.code,'INVALID_MODEL_OUTPUT');
});

test('Gemini automatically retries once on transient 5xx and succeeds',async()=>{
  let calls=0;
  const api=createApiHandler({
    env:{GEMINI_API_KEY:'fake-gemini-key'},
    sleepImpl:async()=>{},
    fetchImpl:async()=>{calls++;return calls===1?new Response('upstream error',{status:503}):geminiResponse({followup:'重試成功'});},
  });
  const r=await api(request({...body,requestId:'gem-retry-503'}));
  assert.equal(r.status,200);
  assert.equal(calls,2);
  assert.equal((await r.json()).data.followup,'重試成功');
});

test('Gemini switches to GEMINI_FALLBACK_MODELS on 429 or persistent 5xx and reports actual model',async()=>{
  const seenUrls=[];
  const api429=createApiHandler({
    env:{GEMINI_API_KEY:'fake-gemini-key',GEMINI_FALLBACK_MODELS:'gemini-3.1-flash-lite,gemini-3.5-flash'},
    sleepImpl:async()=>{},
    fetchImpl:async(url)=>{
      seenUrls.push(url);
      if(url.includes('gemini-3.5-flash-lite'))return new Response('rate limit',{status:429});
      return geminiResponse({followup:'備援模型成功'});
    },
  });
  const res429=await api429(request({...body,requestId:'gem-fb-429'}));
  assert.equal(res429.status,200);
  const data429=await res429.json();
  assert.equal(data429.meta.model,'gemini-3.1-flash-lite');
  assert.equal(seenUrls.length,2);

  let primaryHits=0,fallbackHits=0;
  const api5xx=createApiHandler({
    env:{GEMINI_API_KEY:'fake-gemini-key',GEMINI_FALLBACK_MODELS:'gemini-3.1-flash-lite'},
    sleepImpl:async()=>{},
    fetchImpl:async(url)=>{
      if(url.includes('gemini-3.5-flash-lite')){primaryHits++;return new Response('bad gateway',{status:502});}
      fallbackHits++;return geminiResponse({followup:'5xx備援成功'});
    },
  });
  const res5xx=await api5xx(request({...body,requestId:'gem-fb-5xx'}));
  assert.equal(res5xx.status,200);
  assert.equal(primaryHits,2);
  assert.equal(fallbackHits,1);
  const data5xx=await res5xx.json();
  assert.equal(data5xx.meta.model,'gemini-3.1-flash-lite');
  assert.equal(data5xx.meta.fallbackUsed,true);
  assert.equal(data5xx.meta.requestedModel,'gemini-3.5-flash-lite');
  assert.equal(data5xx.meta.fallbackReason,'upstream_error');
});

test('Gemini enables built-in fallback by default with notification metadata, and supports GEMINI_FALLBACK_MODELS=none',async()=>{
  const seen=[];
  const defaultApi=createApiHandler({
    env:{GEMINI_API_KEY:'fake-gemini-key'},
    sleepImpl:async()=>{},
    fetchImpl:async(url)=>{
      seen.push(url);
      if(url.includes('gemini-3.5-flash-lite'))return new Response('rate limit',{status:429});
      return geminiResponse({followup:'預設內建備援成功'});
    },
  });
  const res=await defaultApi(request({...body,requestId:'gem-default-fb'}));
  assert.equal(res.status,200);
  const out=await res.json();
  assert.equal(out.meta.model,'gemini-3.1-flash-lite');
  assert.equal(out.meta.fallbackUsed,true);
  assert.equal(out.meta.requestedModel,'gemini-3.5-flash-lite');
  assert.equal(out.meta.fallbackReason,'rate_limit');
  assert.equal(seen.length,2);

  let noFbCalls=0;
  const noFbApi=createApiHandler({
    env:{GEMINI_API_KEY:'fake-gemini-key',GEMINI_FALLBACK_MODELS:'none'},
    sleepImpl:async()=>{},
    fetchImpl:async()=>{noFbCalls++;return new Response('rate limit',{status:429});},
  });
  const limited=await noFbApi(request({...body,requestId:'gem-no-fb'}));
  assert.equal(limited.status,429);
  assert.equal(noFbCalls,1);
});

test('plan repairs malformed C/C++ preprocessor directives and restores full seed starterCode',async()=>{
  const seedCoding={
    ...question,id:'coding-two-sum',kind:'coding',title:'兩數之和',
    code:'print(1)',
    starterCode:{
      python:'print(1)',
      c:'#include <stdio.h>\nint main(void){int x; if(scanf("%d",&x)!=1)return 0; return 0;}',
      cpp:'#include <iostream>\nusing namespace std;\nint main(){int x; cin>>x; return 0;}',
    },
    testCases:[{label:'t',input:'1',expected:'1'}],
  };
  const aiBadSeed={
    ...seedCoding,
    starterCode:{python:'print(1)',c:'#include <stdio.h>\nint main(){return 0;}',cpp:'#iostream\nint main(){return 0;}'},
  };
  const aiBadCustom={
    ...seedCoding,id:'custom-coding-1',
    starterCode:{python:'print(1)',c:'#stdio.h\nint main(){int x; scanf("%d",&x); return 0;}',cpp:'#iostream\nint main(){int x; cin>>x; return 0;}'},
  };
  const api=geminiHandler({},async()=>geminiResponse({questions:[aiBadSeed,aiBadCustom]}));
  const res=await api(request({...body,action:'plan',requestId:'gem-repair-starters',profile:{...profile,count:2},questions:[seedCoding]}));
  assert.equal(res.status,200);
  const out=await res.json();
  assert.equal(out.data.questions[0].starterCode.c,seedCoding.starterCode.c);
  assert.equal(out.data.questions[0].starterCode.cpp,seedCoding.starterCode.cpp);
  assert.ok(out.data.questions[1].starterCode.c.startsWith('#include <stdio.h>'));
  assert.ok(out.data.questions[1].starterCode.cpp.startsWith('#include <iostream>'));
});

test('allowlisted model selection routes correctly, rejects unlisted models, and detects model conflicts',async()=>{
  const seen=[];
  const dual=createApiHandler({
    env:{OPENAI_API_KEY:'oai-k',GEMINI_API_KEY:'gem-k'},
    fetchImpl:async(url,options)=>{
      seen.push({url,body:JSON.parse(options.body)});
      return url.includes('generativelanguage.googleapis.com')
        ? geminiResponse({followup:'Gemini lite'})
        : responseData({followup:'OpenAI mini'});
    },
  });

  const gemRes=await dual(request({...body,requestId:'model-gem',provider:'gemini',model:'gemini-3.1-flash-lite'}));
  assert.equal(gemRes.status,200);
  assert.equal((await gemRes.json()).meta.model,'gemini-3.1-flash-lite');
  assert.ok(seen[0].url.includes('models/gemini-3.1-flash-lite:generateContent'));

  const oaiRes=await dual(request({ ...body,requestId:'model-oai',provider:'openai',model:'gpt-4.1-mini' }));
  assert.equal(oaiRes.status,200);
  assert.equal((await oaiRes.json()).meta.model,'gpt-4.1-mini');
  assert.equal(seen[1].body.model,'gpt-4.1-mini');

  const conflictRes=await dual(request({ ...body,requestId:'model-oai',provider:'openai',model:'gpt-4.1' }));
  assert.equal(conflictRes.status,409);assert.equal((await conflictRes.json()).error.code,'REQUEST_CONFLICT');

  const beforeCalls=seen.length;
  const badModel=await dual(request({ ...body,requestId:'model-bad',provider:'gemini',model:'gemini-2.5-pro-ultra-fake' }));
  assert.equal(badModel.status,400);assert.equal((await badModel.json()).error.code,'INVALID_INPUT');
  const mismatch=await dual(request({ ...body,requestId:'model-mismatch',provider:'gemini',model:'gpt-4.1-mini' }));
  assert.equal(mismatch.status,400);assert.equal((await mismatch.json()).error.code,'INVALID_INPUT');
  assert.equal(seen.length,beforeCalls);
});

test('coding followup accepts code, codes, language, and executionHistory even when text is empty on OpenAI and Gemini',async()=>{
  const codingQ={
    id:'coding-two-sum',kind:'coding',title:'兩數之和',category:'陣列與雜湊表',level:'基礎',
    prompt:'找兩數索引',code:'print(1)',
    starterCode:{python:'print(1)',c:'int main(){return 0;}',cpp:'#include <iostream>\nint main(){return 0;}'},
    followup:'複雜度為何？',hint:'用雜湊表',checks:[],
    testCases:[{label:'t1',input:'2 4\n2 2\n',expected:'0 1'}],reasoningChecks:[],
  };
  const codingAnswer={
    text:'',
    code:'#include <iostream>\nint main(){/* brute force */}',
    codes:{python:'print(1)',c:'int main(){return 0;}',cpp:'#include <iostream>\nint main(){/* brute force */}'},
    language:'cpp',
    executionHistory:[{mode:'test',language:'cpp',results:[{label:'t1',passed:true,status:'執行完成',stdout:'0 1',stderr:'',compileOutput:'',time:'0.002'}]}],
  };

  let oaiBody;
  const oaiApi=handler({},async(_url,options)=>{oaiBody=JSON.parse(options.body);return responseData({followup:'你的 C++ 雙層迴圈時間複雜度為何？'});});
  const oaiRes=await oaiApi(request({action:'followup',requestId:'coding-fu-oai',profile,question:codingQ,answer:codingAnswer}));
  assert.equal(oaiRes.status,200);
  assert.equal((await oaiRes.json()).data.followup,'你的 C++ 雙層迴圈時間複雜度為何？');
  assert.ok(oaiBody.instructions.includes('executionHistory'));

  let gemBody;
  const gemApi=geminiHandler({},async(_url,options)=>{gemBody=JSON.parse(options.body);return geminiResponse({followup:'如果輸入有十萬筆資料，這份 C++ 解法會發生什麼事？'});});
  const gemRes=await gemApi(request({action:'followup',requestId:'coding-fu-gem',profile,question:codingQ,answer:codingAnswer}));
  assert.equal(gemRes.status,200);
  assert.equal((await gemRes.json()).data.followup,'如果輸入有十萬筆資料，這份 C++ 解法會發生什麼事？');
  assert.ok(gemBody.systemInstruction.parts[0].text.includes('executionHistory'));
});

test('evidence validation normalizes outer quotes/trailing punctuation while rejecting punctuation-only or paraphrased evidence',async()=>{
  const reqPayload={...body,action:'feedback',answer:{text:'我負責設計雜湊索引與檔案讀寫模組，並撰寫單元測試。',code:'',followupText:''}};
  const okData={summary:'摘要',strengths:[{point:'模組',evidence:'「我負責設計雜湊索引與檔案讀寫模組。」'}],improvements:[{point:'缺少細節',evidence:'',suggestion:'補充說明'}],languagePolish:[],unassessed:[]};
  const okRes=await handler({},async()=>responseData(okData))(request({...reqPayload,requestId:'ev-ok-punct'}));
  assert.equal(okRes.status,200);

  for(const badEvidence of ['。','「」','解答中沒有描述空陣列處理','未曾說過的話']){
    const badData={summary:'摘要',strengths:[{point:'模組',evidence:badEvidence}],improvements:[],languagePolish:[],unassessed:[]};
    const badRes=await handler({},async()=>responseData(badData))(request({...reqPayload,requestId:`ev-bad-${badEvidence.length}`}));
    assert.equal(badRes.status,502);
    assert.equal((await badRes.json()).error.code,'INVALID_MODEL_OUTPUT');
  }
});

test('plan syncs coding question code field to starterCode.python so solutions cannot leak via q.code',async()=>{
  const qWithLeak={
    ...question,id:'coding-two-sum',kind:'coding',title:'兩數之和',
    code:'def two_sum(values, target): return [0, 1] # leaked solution',
    starterCode:{
      python:'def two_sum(values, target):\n    # TODO\n    return [-1, -1]',
      c:'#include <stdio.h>\nint main(void){int x; if(scanf("%d",&x)!=1)return 0; return 0;}',
      cpp:'#include <iostream>\nint main(){int x; std::cin>>x; return 0;}',
    },
    testCases:[{label:'t',input:'1',expected:'1'}],
  };
  const res=await geminiHandler({},async()=>geminiResponse({questions:[qWithLeak]}))(request({...body,action:'plan',requestId:'plan-sync-code',questions:[]}));
  assert.equal(res.status,200);
  const out=await res.json();
  assert.equal(out.data.questions[0].code,qWithLeak.starterCode.python);
});

test('plan forwards profile.focus to upstream instructions/input and rejects focus over 2000 chars',async()=>{
  let sentBody;
  const api=handler({},async(_url,options)=>{sentBody=JSON.parse(options.body);return responseData({questions:[{...question,id:'q_focus-1'}]});});
  const okRes=await api(request({...body,action:'plan',requestId:'focus-ok',profile:{...profile,focus:'加強空指標與邊界條件分析'},questions:[]}));
  assert.equal(okRes.status,200);
  assert.ok(sentBody.instructions.includes('profile.focus'));
  const sentInput=JSON.parse(sentBody.input);
  assert.equal(sentInput.profile.focus,'加強空指標與邊界條件分析');

  const tooLong=await api(request({...body,action:'plan',requestId:'focus-long',profile:{...profile,focus:'f'.repeat(2001)},questions:[]}));
  assert.equal(tooLong.status,400);
  assert.equal((await tooLong.json()).error.code,'INVALID_INPUT');
});

test('POST /api/research uses Gemini google_search grounding metadata and filters unsafe/duplicate URLs',async()=>{
  let sentBody;
  const api=geminiHandler({},async(_url,options)=>{
    sentBody=JSON.parse(options.body);
    return new Response(JSON.stringify({
      candidates:[{
        content:{parts:[{text:'## 1. 面試流程\n- 線上測驗後一面與二面'}]},
        finishReason:'STOP',
        groundingMetadata:{
          webSearchQueries:['聯發科 軟體 面試', '聯發科 軟體 面試'],
          groundingChunks:[
            {web:{uri:'https://careers.mediatek.com/en/jobs',title:'MediaTek Careers'}},
            {web:{uri:'https://careers.mediatek.com/en/jobs',title:'Duplicate Link'}},
            {web:{uri:'javascript:alert(1)',title:'Bad Link'}},
            {web:{uri:'https://www.dcard.tw/f/tech_job',title:'Dcard Tech Job'}},
          ],
        },
      }],
      usageMetadata:{promptTokenCount:100,candidatesTokenCount:200,totalTokenCount:300},
    }),{status:200,headers:{'content-type':'application/json'}});
  });
  const req=new Request('http://127.0.0.1:4173/api/research',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'research-gem-1',provider:'gemini',company:'MediaTek 聯發科技',role:'系統軟體／韌體工程師',query:'聯發科 軟體 面試'}),
  });
  const res=await api(req);
  assert.equal(res.status,200);
  assert.deepEqual(sentBody.tools,[{google_search:{}}]);
  assert.equal(sentBody.generationConfig?.responseJsonSchema,undefined);
  const out=await res.json();
  assert.equal(out.meta.provider,'gemini');
  assert.equal(out.meta.grounded,true);
  assert.deepEqual(out.data.queries,['聯發科 軟體 面試']);
  assert.deepEqual(out.data.sources,[
    {title:'MediaTek Careers',url:'https://careers.mediatek.com/en/jobs'},
    {title:'Dcard Tech Job',url:'https://www.dcard.tw/f/tech_job'},
  ]);
});

test('POST /api/research uses OpenAI web_search annotations and flags ungrounded responses',async()=>{
  let sentBody;
  const api=handler({},async(_url,options)=>{
    sentBody=JSON.parse(options.body);
    return new Response(JSON.stringify({
      status:'completed',
      output:[
        {type:'web_search_call',status:'completed',action:{type:'search',queries:['MediaTek firmware interview']}},
        {type:'message',role:'assistant',content:[{
          type:'output_text',
          text:'## 1. 面試流程\n- 包含 C 語言與 OS 問答',
          annotations:[
            {type:'url_citation',url:'https://careers.mediatek.com/en/jobs/MTK120211122002',title:'MediaTek 5G NR Job'},
            {type:'url_citation',url:'ftp://invalid.example.com/file',title:'Invalid Scheme'},
          ],
        }]},
      ],
      usage:{input_tokens:80,output_tokens:120,total_tokens:200},
    }),{status:200,headers:{'content-type':'application/json'}});
  });
  const req=new Request('http://127.0.0.1:4173/api/research',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'research-oai-1',provider:'openai',company:'MediaTek',query:'MediaTek firmware interview'}),
  });
  const res=await api(req);
  assert.equal(res.status,200);
  assert.deepEqual(sentBody.tools,[{type:'web_search'}]);
  assert.equal(sentBody.text,undefined);
  const out=await res.json();
  assert.equal(out.meta.provider,'openai');
  assert.equal(out.meta.grounded,true);
  assert.deepEqual(out.data.sources,[{title:'MediaTek 5G NR Job',url:'https://careers.mediatek.com/en/jobs/MTK120211122002'}]);

  const ungroundedApi=handler({},async()=>new Response(JSON.stringify({
    status:'completed',
    output:[{type:'message',role:'assistant',content:[{type:'output_text',text:'公開資料有限',annotations:[]}]}],
  }),{status:200,headers:{'content-type':'application/json'}}));
  const res2=await ungroundedApi(new Request('http://127.0.0.1:4173/api/research',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'research-oai-2',company:'MediaTek',query:'unknown'}),
  }));
  assert.equal(res2.status,200);
  assert.equal((await res2.json()).meta.grounded,false);
});

test('POST /api/research rejects missing keys and blank query',async()=>{
  const noKeyApi=createApiHandler({env:{}});
  const noKeyRes=await noKeyApi(new Request('http://127.0.0.1:4173/api/research',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'research-no-key',company:'MediaTek',query:'面試心得'}),
  }));
  assert.equal(noKeyRes.status,503);
  assert.equal((await noKeyRes.json()).error.code,'AI_NOT_CONFIGURED');

  const badQueryRes=await geminiHandler({},async()=>{throw Error('should not fetch');})(new Request('http://127.0.0.1:4173/api/research',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'research-empty-q',company:'MediaTek',query:'   '}),
  }));
  assert.equal(badQueryRes.status,400);
  assert.equal((await badQueryRes.json()).error.code,'INVALID_INPUT');
});

test('feedback languagePolish validates exact original quotes and rejects fabricated sentences',async()=>{
  const reqPayload={...body,action:'feedback',profile:{...profile,interviewLanguage:'bilingual'},answer:{text:'I make the queue full check before push item.',code:'',followupText:''}};
  const okData={
    summary:'ok',
    strengths:[{point:'Queue check',evidence:'queue full check'}],
    improvements:[],
    languagePolish:[{original:'I make the queue full check before push item.',improved:'I check whether the queue is full before pushing a new item.',reason:'更精簡自然的動詞搭配。'}],
    unassessed:[],
  };
  const okRes=await handler({},async()=>responseData(okData))(request({...reqPayload,requestId:'polish-ok'}));
  assert.equal(okRes.status,200);

  const badData={...okData,languagePolish:[{original:'I never said this sentence.',improved:'I improved it.',reason:'fake'}]};
  const badRes=await handler({},async()=>responseData(badData))(request({...reqPayload,requestId:'polish-bad'}));
  assert.equal(badRes.status,502);
  assert.equal((await badRes.json()).error.code,'INVALID_MODEL_OUTPUT');
});

test('realtime token honors interviewLanguage for transcription language',async()=>{
  const captured=[];
  const api=handler({},async(_url,options)=>{
    captured.push(JSON.parse(options.body));
    return new Response(JSON.stringify({value:'ek_test',expires_at:Math.floor(Date.now()/1000)+120}));
  });
  for(const [id,lang] of [['rt-en','en'],['rt-zh','zh'],['rt-bi','bilingual']]){
    const res=await api(new Request('http://127.0.0.1:4173/api/realtime-token',{
      method:'POST',
      headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
      body:JSON.stringify({requestId:id,profile:{...profile,interviewLanguage:lang},question}),
    }));
    assert.equal(res.status,200);
  }
  assert.equal(captured[0].session.audio.input.transcription.language,'en');
  assert.equal(captured[1].session.audio.input.transcription.language,'zh');
  assert.equal(captured[2].session.audio.input.transcription.language,undefined);
});

test('dynamic profile.companyName is injected into interview and realtime instructions',async()=>{
  let sentInterview;
  const oai=handler({},async(_url,options)=>{
    sentInterview=JSON.parse(options.body);
    return responseData({followup:'請補充設計取捨。'});
  });
  const r1=await oai(request({...body,requestId:'co-inst-1',profile:{...profile,companyName:'TSMC 台積電'}}));
  assert.equal(r1.status,200);
  assert.ok(sentInterview.instructions.includes('TSMC 台積電'));
  assert.ok(!sentInterview.instructions.includes('情境是聯發科'));

  let sentLegacy;
  const oaiLegacy=handler({},async(_url,options)=>{
    sentLegacy=JSON.parse(options.body);
    return responseData({followup:'ok'});
  });
  const rLegacy=await oaiLegacy(request({...body,requestId:'co-inst-legacy'}));
  assert.equal(rLegacy.status,200);
  assert.ok(sentLegacy.instructions.includes('聯發科'));

  let sentRt;
  const oaiRt=handler({},async(_url,options)=>{
    sentRt=JSON.parse(options.body);
    return new Response(JSON.stringify({value:'ek_co',expires_at:Math.floor(Date.now()/1000)+120}));
  });
  const rRt=await oaiRt(new Request('http://127.0.0.1:4173/api/realtime-token',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'rt-co',profile:{...profile,companyName:'Google Taiwan'},question}),
  }));
  assert.equal(rRt.status,200);
  assert.ok(sentRt.session.instructions.includes('Google Taiwan'));
});

test('POST /api/company-generate runs two-stage search + structured JSON on OpenAI and Gemini with metadata-only URLs',async()=>{
  const validPack={
    validity:'valid',
    validityReason:'',
    company:{
      name:'TSMC 台積電',
      shortName:'台積電',
      mark:'T',
      tagline:'半導體製造與智慧 IT 系統',
      defaultRole:'IT 軟體工程師',
      defaultJd:'Java / Spring / 分散式系統與資料庫效能。',
      defaultSearchQuery:'台積電 IT 軟體 面試心得',
      englishExpectation:{level:'依部門差異大',summary:'需讀寫英文技術文件。',searchQuery:'台積電 IT 英文面試',searchPresets:[{label:'英文要求',query:'台積電 英文'}]},
      searchPresets:[{label:'流程',query:'台積電 IT 流程'}],
      stages:[{title:'認識職缺',duration:'1 天',summary:'確認部門需求',bullets:['整理專案'],tip:'誠實描述分工',ctaAction:'guide-apply-role'}],
      checklist:[{group:'資料準備',label:'核對履歷專案'}],
    },
    questions:[{
      id:'tsmc-q1',
      kind:'discussion',
      title:'交易隔離等級',
      category:'資料庫',
      level:'基礎',
      prompt:'請說明 SQL 交易隔離等級與常見競態問題。',
      code:'',
      followup:'你會如何選擇隔離等級？',
      hint:'比較 Read Committed 與 Serializable',
      checks:[{label:'隔離',keywords:['Read Committed','Serializable']}],
    }],
  };

  let callNum=0;
  const oai=handler({},async(_url,options)=>{
    callNum++;
    const payload=JSON.parse(options.body);
    if(callNum===1){
      assert.deepEqual(payload.tools,[{type:'web_search'}]);
      return new Response(JSON.stringify({
        status:'completed',
        output:[
          {type:'web_search_call',action:{queries:['台積電 IT 面試']}},
          {type:'message',content:[{type:'output_text',text:'## 1. 流程\n- 筆試與主管面談',annotations:[{type:'url_citation',title:'Official Careers',url:'https://careers.tsmc.com'},{type:'url_citation',title:'Bad',url:'javascript:alert(1)'}]}]},
        ],
        usage:{input_tokens:50,output_tokens:40,total_tokens:90},
      }));
    }
    return responseData(validPack);
  });
  const oaiRes=await oai(new Request('http://127.0.0.1:4173/api/company-generate',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'cg-oai-1',provider:'openai',companyName:'TSMC 台積電',role:'IT 軟體工程師',notes:'Java',questionCount:3}),
  }));
  assert.equal(oaiRes.status,200);
  const oaiBody=await oaiRes.json();
  assert.equal(oaiBody.data.company.sources.length,1);
  assert.equal(oaiBody.data.company.sources[0].url,'https://careers.tsmc.com/');
  assert.equal(oaiBody.data.questions[0].id,'tsmc-q1');
  assert.equal(oaiBody.meta.usage.total_tokens,120);

  let gCall=0;
  const gem=geminiHandler({},async()=>{
    gCall++;
    if(gCall===1){
      return new Response(JSON.stringify({
        candidates:[{
          content:{parts:[{text:'## 1. 流程\n- 線上測驗與技術面'}]},
          finishReason:'STOP',
          groundingMetadata:{webSearchQueries:['NVIDIA interview'],groundingChunks:[{web:{title:'NVIDIA Jobs',uri:'https://www.nvidia.com/en-us/about-nvidia/careers/'}}]},
        }],
        usageMetadata:{promptTokenCount:30,candidatesTokenCount:20,totalTokenCount:50},
      }));
    }
    return geminiResponse({...validPack,company:{...validPack.company,name:'NVIDIA',shortName:'NVIDIA',mark:'N'}});
  });
  const gRes=await gem(new Request('http://127.0.0.1:4173/api/company-generate',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'cg-gem-1',provider:'gemini',companyName:'NVIDIA',role:'System SW',questionCount:3}),
  }));
  assert.equal(gRes.status,200);
  const gBody=await gRes.json();
  assert.equal(gBody.data.company.name,'NVIDIA');
  assert.equal(gBody.data.company.sources[0].url,'https://www.nvidia.com/en-us/about-nvidia/careers/');
  assert.equal(gBody.meta.usage.total_tokens,90);

  const noKeyRes=await createApiHandler()(new Request('http://127.0.0.1:4173/api/company-generate',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'cg-nokey',companyName:'TSMC',role:'SWE'}),
  }));
  assert.equal(noKeyRes.status,503);

  let badCall=0;
  const badKindApi=handler({},async()=>{
    badCall++;
    if(badCall===1){
      return new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'summary',annotations:[]}]}]}));
    }
    return responseData({...validPack,questions:[{...validPack.questions[0],kind:'coding'}]});
  });
  const badRes=await badKindApi(new Request('http://127.0.0.1:4173/api/company-generate',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'cg-bad-kind',companyName:'TSMC',role:'SWE',questionCount:3}),
  }));
  assert.equal(badRes.status,502);
});

test('POST /api/company-generate rejects garbage inputs before calling upstream and surfaces invalid/uncertain validity honestly',async()=>{
  let upstreamCalls=0;
  const zeroCostApi=handler({},async()=>{upstreamCalls++;throw Error('should not call upstream');});
  for(const [id,cName,cRole] of [
    ['g-sym','???','SWE'],
    ['g-num','123456','SWE'],
    ['g-rep','aaaaa','SWE'],
    ['g-short','a','SWE'],
    ['g-url','https://evil.com','SWE'],
    ['g-role','Google','11111'],
  ]){
    const res=await zeroCostApi(new Request('http://127.0.0.1:4173/api/company-generate',{
      method:'POST',
      headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
      body:JSON.stringify({requestId:id,companyName:cName,role:cRole}),
    }));
    assert.equal(res.status,400,id);
    assert.equal((await res.json()).error.code,'INVALID_INPUT',id);
  }
  assert.equal(upstreamCalls,0);

  const packBase={
    company:{
      name:'Test',shortName:'Test',mark:'T',tagline:'t',defaultRole:'SWE',defaultJd:'jd',defaultSearchQuery:'q',
      englishExpectation:{level:'未知',summary:'s',searchQuery:'q',searchPresets:[]},
      searchPresets:[],
      stages:[{title:'s1',duration:'1d',summary:'sum',bullets:['b'],tip:'t',ctaAction:'guide-apply-role'}],
      checklist:[{group:'g',label:'l'}],
    },
    questions:[{id:'q1',kind:'discussion',title:'t',category:'c',level:'基礎',prompt:'p',code:'',followup:'f',hint:'h',checks:[]}],
  };

  let invStep=0;
  const invalidApi=handler({},async()=>{
    invStep++;
    if(invStep===1)return new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'no results',annotations:[]}]}]}));
    return responseData({...packBase,validity:'invalid',validityReason:'看起來是無意義亂碼，無法辨識為真實公司。'});
  });
  const invRes=await invalidApi(new Request('http://127.0.0.1:4173/api/company-generate',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'cg-invalid',companyName:'asdfghjkl',role:'SWE'}),
  }));
  assert.equal(invRes.status,422);
  const invJson=await invRes.json();
  assert.equal(invJson.error.code,'INVALID_COMPANY_INPUT');
  assert.ok(invJson.error.message.includes('無意義亂碼'));

  let uncStep=0;
  const uncertainApi=handler({},async()=>{
    uncStep++;
    if(uncStep===1)return new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'limited data',annotations:[]}]}]}));
    return responseData({...packBase,validity:'uncertain',validityReason:'公開資料有限，內容依職務性質整理。'});
  });
  const uncRes=await uncertainApi(new Request('http://127.0.0.1:4173/api/company-generate',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'cg-uncertain',companyName:'小新創工作室',role:'後端工程師'}),
  }));
  assert.equal(uncRes.status,200);
  const uncJson=await uncRes.json();
  assert.equal(uncJson.meta.lowConfidence,true);
  assert.equal(uncJson.meta.validity,'uncertain');
  assert.ok(uncJson.meta.validityReason.includes('公開資料有限'));
});

test('health exposes avatarConfigured without leaking SIMLI_API_KEY and /api/avatar-token mints compose token securely',async()=>{
  const unconfigured=createApiHandler({env:{OPENAI_API_KEY:'secret-oai'}});
  const h0=await(await unconfigured(new Request('http://127.0.0.1:4173/api/health'))).json();
  assert.equal(h0.avatarConfigured,false);
  assert.equal(h0.avatarProvider,null);
  const r503=await unconfigured(new Request('http://127.0.0.1:4173/api/avatar-token',{
    method:'POST',
    headers:{'content-type':'application/json',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'av-503'}),
  }));
  assert.equal(r503.status,503);
  assert.equal((await r503.json()).error.code,'AI_NOT_CONFIGURED');

  let seen;
  const configured=createApiHandler({
    env:{SIMLI_API_KEY:'secret-simli-key',SIMLI_FACE_ID:'face-abc-123',APP_ACCESS_TOKEN:'site-code'},
    fetchImpl:async(url,options)=>{
      seen={url,headers:options.headers,body:JSON.parse(options.body)};
      return new Response(JSON.stringify({session_token:'simli-sess-tok-999'}),{status:200});
    },
  });
  const h1Raw=await(await configured(new Request('http://127.0.0.1:4173/api/health'))).text();
  assert.ok(!h1Raw.includes('secret-simli-key'));
  const h1=JSON.parse(h1Raw);
  assert.equal(h1.avatarConfigured,true);
  assert.equal(h1.avatarProvider,'simli');

  const r401=await configured(new Request('http://127.0.0.1:4173/api/avatar-token',{
    method:'POST',
    headers:{'content-type':'application/json'},
    body:JSON.stringify({requestId:'av-401'}),
  }));
  assert.equal(r401.status,401);

  const r403=await configured(new Request('http://127.0.0.1:4173/api/avatar-token',{
    method:'POST',
    headers:{'content-type':'application/json',authorization:'Bearer site-code',origin:'https://evil.example'},
    body:JSON.stringify({requestId:'av-403'}),
  }));
  assert.equal(r403.status,403);

  const r200=await configured(new Request('http://127.0.0.1:4173/api/avatar-token',{
    method:'POST',
    headers:{'content-type':'application/json',authorization:'Bearer site-code',origin:'http://127.0.0.1:4173'},
    body:JSON.stringify({requestId:'av-200'}),
  }));
  assert.equal(r200.status,200);
  const raw200=await r200.text();
  assert.ok(!raw200.includes('secret-simli-key'));
  assert.deepEqual(JSON.parse(raw200),{sessionToken:'simli-sess-tok-999',faceId:'face-abc-123',provider:'simli'});
  assert.equal(seen.url,'https://api.simli.ai/compose/token');
  assert.equal(seen.headers['x-simli-api-key'],'secret-simli-key');
  assert.deepEqual(seen.body,{faceId:'face-abc-123',handleSilence:true,maxSessionLength:600,maxIdleTime:180});
});
