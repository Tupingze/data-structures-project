import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackup,parseBackup,validateState,validateQuestion} from '../dist/portability.js';
import {DEFAULT_QUESTIONS,DEFAULT_PROFILE} from '../dist/domain.js';
function fixture(){const q=structuredClone(DEFAULT_QUESTIONS[0]);const s={id:'session-1',profile:{...DEFAULT_PROFILE},questions:[q],index:0,elapsed:41,paused:false,startedAt:'2026-11-17T00:00:00.000Z',finishedAt:'2026-11-17T00:01:00.000Z',answers:[{questionId:q.id,text:'繁體中文 🙂\nint a = 1;\n',code:'if (x < 3) {\n  return "<>";\n}',followupText:'補充',aiFeedback:{data:{summary:'回答摘要',strengths:[],improvements:[],unassessed:[]},meta:{model:'test-model'}}}],drafts:{[q.id]:{text:'未清除草稿'}},customMetadata:{version:'future-compatible'}};return {profile:{...DEFAULT_PROFILE},questions:structuredClone(DEFAULT_QUESTIONS),history:[s],active:null};}
test('full data and binary audio roundtrip preserves every supported value',async()=>{const state=fixture(),r={id:'audio-1',sessionId:'session-1',questionId:state.questions[0].id,slot:'main',createdAt:'2026-11-17T00:00:00Z',blob:new Blob([new Uint8Array([0,255,10,128])],{type:'audio/webm'})};const parsed=await parseBackup(JSON.stringify(await createBackup(state,[r])));assert.deepEqual(parsed.state,state);assert.deepEqual(new Uint8Array(await parsed.recordings[0].blob.arrayBuffer()),new Uint8Array([0,255,10,128]));assert.equal(parsed.recordings[0].blob.type,'audio/webm');});
test('unfinished session drafts and empty recordings roundtrip',async()=>{const state=fixture();state.active=state.history.shift();delete state.active.finishedAt;assert.deepEqual((await parseBackup(await createBackup(state))).state,state);});
test('corruption is rejected before any storage writes',async()=>{const b=await createBackup(fixture());b.state.history[0].answers[0].text='modified';await assert.rejects(()=>parseBackup(b),/完整性/);});
test('future formats rejected explicitly',async()=>{const b=await createBackup(fixture());b.formatVersion=999;await assert.rejects(()=>parseBackup(b),/版本/);});
test('legacy supported state preserves metadata',async()=>{const s=fixture();const r=await parseBackup(JSON.stringify(s));assert.equal(r.legacy,true);assert.deepEqual(r.state,s);});
test('prototype names, secret fields and orphan recordings rejected',async()=>{const s=fixture();s.authorization='secret';assert.throws(()=>validateState(s),/憑證/);await assert.rejects(()=>parseBackup('{"__proto__":{"polluted":true}}'),/不安全/);const r={id:'audio',sessionId:'missing',questionId:'missing',createdAt:new Date().toISOString(),blob:new Blob(['audio'],{type:'audio/webm'})};await assert.rejects(()=>createBackup(fixture(),[r]),/不存在/);assert.equal({}.polluted,undefined);});
test('invalid progress, duplicate sessions and excessive text are rejected',()=>{const s=fixture();s.history[0].index=9;assert.throws(()=>validateState(s),/進度/);s.history[0].index=0;s.history.push(s.history[0]);assert.throws(()=>validateState(s),/重複/);const big=fixture();big.extra='a'.repeat(4*1024*1024);assert.throws(()=>validateState(big),/3 MB/);});

test('legacy backup rejects malformed AI feedback before reports can render it',async()=>{
  for(const corrupt of [false,[],{}, {data:{},meta:{model:'test'}}, {data:{summary:'s',strengths:null,improvements:[],unassessed:[]},meta:{model:'test'}}, {data:{summary:'s',strengths:[{point:'p',evidence:{}}],improvements:[],unassessed:[]},meta:{model:'test'}}, {data:{summary:'s',strengths:[],improvements:[{point:'p',evidence:''}],unassessed:[]},meta:{model:'test'}}, {data:{summary:'s',strengths:[],improvements:[],unassessed:[42]},meta:{model:'test'}}]){
    const state=fixture();state.history[0].answers[0].aiFeedback=corrupt;await assert.rejects(()=>parseBackup(JSON.stringify(state)),/AI 回饋/);
  }
});
test('AI comparison and metadata fields are validated in answers and unfinished drafts',async()=>{
  const valid={data:{summary:'s',changes:[{point:'p',before:'原回答',after:'新回答'}],remaining:['驗證方法']},meta:{model:'test',promptVersion:'2',generatedAt:'2026-11-18T00:00:00Z',usage:{input_tokens:10,output_tokens:5,total_tokens:15}}};
  for(const mutate of [v=>{v.data.changes='wrong';},v=>{v.data.changes[0].after=1;},v=>{v.data.remaining={};},v=>{v.meta=null;},v=>{v.meta.model=42;},v=>{v.meta.generatedAt='invalid';},v=>{v.meta.usage.input_tokens=-1;},v=>{v.meta.usage=[];}]){
    const state=fixture(),result=structuredClone(valid);mutate(result);state.history[0].drafts[state.questions[0].id].aiComparison=result;await assert.rejects(()=>parseBackup(JSON.stringify(state)),/AI 重答比較/);
  }
  const state=fixture();state.history[0].answers[0].aiComparison=valid;state.history[0].answers[0].aiFeedback.data.futureDetails={reviewer:'team'};state.history[0].answers[0].aiComparison.meta.futureModelDetails={revision:3};assert.deepEqual((await parseBackup(await createBackup(state))).state,state);
});
test('shared question import validation preserves extensions and rejects unsafe or malformed questions',()=>{
  const q={...structuredClone(DEFAULT_QUESTIONS[0]),futureDetails:{source:'team'}};assert.equal(validateQuestion(q),q);assert.deepEqual(q.futureDetails,{source:'team'});
  for(const patch of [{id:'__proto__'},{title:''},{checks:[{label:'x',keywords:[12]}]},{level:'unsupported'}])assert.throws(()=>validateQuestion({...q,...patch}));
  assert.throws(()=>validateQuestion(JSON.parse('{"__proto__":{},"id":"q"}')),/不安全/);
});
test('geminiApiKey is rejected as secret, and aiProvider and meta.provider roundtrip safely',async()=>{
  const secretState=fixture();secretState.geminiApiKey='secret';assert.throws(()=>validateState(secretState),/憑證/);
  const invalidProvider=fixture();invalidProvider.profile.aiProvider='other';assert.throws(()=>validateState(invalidProvider),/供應商/);
  for(const aiProvider of ['auto','openai','gemini']){
    const s=fixture();s.profile.aiProvider=aiProvider;s.profile.aiModel=aiProvider==='gemini'?'gemini-3.1-flash-lite':'auto';
    s.history[0].answers[0].aiFeedback.meta.provider=aiProvider==='auto'?'gemini':aiProvider;
    const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
    assert.equal(parsed.state.profile.aiProvider,aiProvider);
    assert.equal(parsed.state.profile.aiModel,s.profile.aiModel);
    assert.equal(parsed.state.history[0].answers[0].aiFeedback.meta.provider,aiProvider==='auto'?'gemini':aiProvider);
  }
  const badModel=fixture();badModel.profile.aiModel={bad:true};assert.throws(()=>validateState(badModel),/AI 模型/);
});

test('profile.focus roundtrips in backups and rejects overlong focus',async()=>{
  const s=fixture();
  s.profile.focus='加強指標生命週期與邊界測試';
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.profile.focus,'加強指標生命週期與邊界測試');

  const tooLong=fixture();
  tooLong.profile.focus='f'.repeat(2001);
  assert.throws(()=>validateState(tooLong),/focus/);
});

test('voiceLog and voiceCompleted roundtrip cleanly and reject invalid entries',async()=>{
  const s=fixture();
  s.history[0].answers[0].voiceCompleted=true;
  s.history[0].answers[0].voiceLog=[
    {id:'c1-turn-1-question',role:'ai',purpose:'question',text:'請說明這個問題。'},
    {id:'user-main',role:'user',purpose:'main',text:'我的主回答。'},
    {id:'c1-turn-2-followup',role:'ai',purpose:'followup',text:'如何驗證邊界？'},
    {id:'user-followup',role:'user',purpose:'followup',text:'補上空陣列測試。'},
    {id:'c1-turn-3-acknowledge',role:'ai',purpose:'acknowledge',text:'收到，你可以確認文字紀錄。'},
  ];
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.history[0].answers[0].voiceCompleted,true);
  assert.deepEqual(parsed.state.history[0].answers[0].voiceLog,s.history[0].answers[0].voiceLog);

  const badRole=fixture();
  badRole.history[0].answers[0].voiceLog=[{id:'x',role:'system',purpose:'question',text:'bad'}];
  assert.throws(()=>validateState(badRole),/語音對話/);

  const badFlag=fixture();
  badFlag.history[0].answers[0].voiceCompleted='yes';
  assert.throws(()=>validateState(badFlag),/語音完成狀態/);
});

test('live mode and liveRawPack roundtrip cleanly in backups and reject invalid modes',async()=>{
  const s=fixture();
  s.profile.mode='live';
  s.history[0].mode='live';
  s.history[0].liveRawPack='=== Q1 ===\n【主回答】\n測試紀錄包';
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.profile.mode,'live');
  assert.equal(parsed.state.history[0].mode,'live');
  assert.equal(parsed.state.history[0].liveRawPack,s.history[0].liveRawPack);

  const badMode=fixture();
  badMode.history[0].mode='hacked';
  assert.throws(()=>validateState(badMode),/練習模式/);
});

test('interviewLanguage, recordingDurationSec, and languagePolish roundtrip cleanly',async()=>{
  const s=fixture();
  s.profile.interviewLanguage='bilingual';
  s.history[0].profile.interviewLanguage='en';
  s.history[0].answers[0].recordingDurationSec=42;
  s.history[0].answers[0].aiFeedback={
    data:{summary:'ok',strengths:[],improvements:[],languagePolish:[{original:'I check null.',improved:'I validate the pointer against nullptr.',reason:'更精確'}],unassessed:[]},
    meta:{model:'gpt-4.1',provider:'openai'},
  };
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.profile.interviewLanguage,'bilingual');
  assert.equal(parsed.state.history[0].profile.interviewLanguage,'en');
  assert.equal(parsed.state.history[0].answers[0].recordingDurationSec,42);
  assert.equal(parsed.state.history[0].answers[0].aiFeedback.data.languagePolish.length,1);

  const badLang=fixture();
  badLang.profile.interviewLanguage='jp';
  assert.throws(()=>validateState(badLang),/面試語言/);
});

test('question companyId roundtrips safely in backups',async()=>{
  const s=fixture();
  s.questions[0].companyId='mediatek';
  s.pinnedQuestionIds=[s.questions[0].id];
  s.interviewTargetDate='2026-12-25';
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.questions[0].companyId,'mediatek');
  assert.deepEqual(parsed.state.pinnedQuestionIds,[s.questions[0].id]);
  assert.equal(parsed.state.interviewTargetDate,'2026-12-25');

  const badDate=fixture();
  badDate.interviewTargetDate='2026/12/25';
  assert.throws(()=>validateState(badDate),/目標面試日期/);

  const tooManyPins=fixture();
  tooManyPins.pinnedQuestionIds=['a','b','c','d','e','f'];
  assert.throws(()=>validateState(tooManyPins),/最多 5 題/);
});

test('selectedCompany null and companyData buckets roundtrip and validate safely',async()=>{
  const s=fixture();
  s.selectedCompany=null;
  s.companyData={
    mediatek:{
      checklist:{'mtk-cv':true},
      guideResearch:null,
      englishResearch:null,
      pinnedQuestionIds:[s.questions[0].id],
      interviewTargetDate:'2026-12-28',
      prepCycleStartedAt:'2026-12-20T00:00:00.000Z',
      role:'韌體工程師',
      jd:'C/C++',
      focus:'RTOS',
    },
  };
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.selectedCompany,null);
  assert.equal(parsed.state.companyData.mediatek.checklist['mtk-cv'],true);
  assert.equal(parsed.state.companyData.mediatek.interviewTargetDate,'2026-12-28');
  assert.equal(parsed.state.companyData.mediatek.prepCycleStartedAt,'2026-12-20T00:00:00.000Z');

  const badCycle=fixture();
  badCycle.companyData={mediatek:{prepCycleStartedAt:'not-a-date'}};
  assert.throws(()=>validateState(badCycle),/新一輪開始日期/);

  const badPins=fixture();
  badPins.companyData={mediatek:{pinnedQuestionIds:['1','2','3','4','5','6']}};
  assert.throws(()=>validateState(badPins),/最多 5 題/);

  const badDate=fixture();
  badDate.companyData={mediatek:{interviewTargetDate:'12-28-2026'}};
  assert.throws(()=>validateState(badDate),/目標面試日期/);
});

test('customCompanies, session companyId/companyName, and per-module overrides roundtrip and validate safely',async()=>{
  const s=fixture();
  s.profile.companyId='google';
  s.profile.companyName='Google';
  s.history[0].companyId='google';
  s.history[0].companyName='Google';
  s.customCompanies=[{
    id:'google',
    name:'Google',
    shortName:'Google',
    mark:'G',
    available:true,
    isCustom:true,
    origin:'external-llm',
    createdAt:'2026-12-21T10:00:00.000Z',
    tagline:'Cloud & Systems',
    defaultRole:'SWE',
    defaultJd:'Algorithms and Systems',
    stages:[{step:1,title:'Phone Screen',duration:'45m',summary:'DS&A',bullets:['Graph'],tip:'Explain trade-offs',cta:{label:'Start',action:'guide-start-interview'}}],
    checklist:[{id:'google-chk-1',group:'Prep',label:'Review trees'}],
    sources:[{title:'Careers',sourceLabel:'官方',url:'https://careers.google.com',summary:''}],
    quickSearchLinks:[{label:'Dcard',host:'dcard.tw',url:'https://www.dcard.tw/search?query=Google'}],
  }];
  s.companyData={google:{customStages:[{step:1,title:'自訂流程'}],customChecklist:[{id:'c1',group:'G',label:'L'}],customEnglishExpectation:{level:'高'}}};
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.customCompanies[0].id,'google');
  assert.equal(parsed.state.history[0].companyId,'google');
  assert.equal(parsed.state.history[0].companyName,'Google');
  assert.equal(parsed.state.companyData.google.customStages[0].title,'自訂流程');

  const overrideMtk=fixture();
  overrideMtk.customCompanies=[{...s.customCompanies[0],id:'mediatek'}];
  assert.throws(()=>validateState(overrideMtk),/不可覆寫內建公司/);

  const tooMany=fixture();
  tooMany.customCompanies=Array.from({length:13},(_,i)=>({...s.customCompanies[0],id:`co-${i}`}));
  assert.throws(()=>validateState(tooMany),/最多 12 家/);

  const badUrl=fixture();
  badUrl.customCompanies=[{...s.customCompanies[0],sources:[{title:'XSS',url:'javascript:alert(1)'}]}];
  assert.throws(()=>validateState(badUrl),/http 或 https/);

  const secretInside=fixture();
  secretInside.customCompanies=[{...s.customCompanies[0],apiKey:'sk-secret'}];
  assert.throws(()=>validateState(secretInside),/API 金鑰/);

  const simliSecret=fixture();
  simliSecret.simliApiKey='simli-secret-value';
  assert.throws(()=>validateState(simliSecret),/憑證/);
});

test('demoExactQuestions boolean setting roundtrips and rejects invalid types',async()=>{
  const s=fixture();
  s.demoExactQuestions=true;
  const parsed=await parseBackup(JSON.stringify(await createBackup(s)));
  assert.equal(parsed.state.demoExactQuestions,true);

  const bad=fixture();
  bad.demoExactQuestions='yes';
  assert.throws(()=>validateState(bad),/Demo 鎖定出題/);
});
