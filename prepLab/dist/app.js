import {QUESTION_BANK,RETIRED_QUESTION_IDS,DEFAULT_PROFILE,buildQueue,analyzeAnswer,compareAnswers,summarizeSession,ensureDraft,collectImprovementDigest,latestExecutionForLanguage,LIVE_EXPORT_TRIGGER_TEXT,buildLiveInterviewPrompt,parseLiveTranscriptPack,computeCrossSessionStats,MAX_PINNED_QUESTIONS,sanitizePinnedIds,movePinnedId,computePrepJourney,shouldUseExactQuestions} from './domain.js';
import {COMPANIES,MAX_CUSTOM_COMPANIES,getAllCompanies,getAvailableCompanies,getCompanyById,getSelectedCompanyOrNull,getEffectiveCompany,ensureCompanyBucket,migrateCompanyState,getCompanyLabel,questionMatchesCompany,computeChecklistProgress,buildSafeResearchHref,extractResearchHost,formatCleanDisplayUrl,createBlankCompany,normalizeCustomCompany,sanitizeCompanyQuestions,buildCompanyPackPrompt,parseCompanyPackResponse,buildModulePrompt,parseModuleResponse,validateCompanyInput,findDuplicateCompany} from './company-guide.js';
import {INTERVIEW_LANGUAGE_OPTIONS,TECH_GLOSSARY,SHADOWING_SENTENCES,analyzeSpeechMetrics,highlightFillersHtml,canSpeak} from './speech-coach.js';
import {createWaveformMeter,renderWaveformBars} from './waveform.js';
import {createFeatures} from './features.js';
import {validateQuestion} from './portability.js';
import {makeCodePatch,applyCodePatches,analyzeCodingSolution,computeLineDiff,codeChangeLimit,codeChangeSizeLimit} from './coding.js';
import {executeWasmCode} from './coding-runner.js';
const KEY='preplab.v1';
const $=(s)=>document.querySelector(s);
const esc=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',compass:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M16.2 7.8l-2 6.4-6.4 2 2-6.4z',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M8 22h8',video:'M3 6h12v12H3z M15 10l6-4v12l-6-4z',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2',layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',settings:'M9 3h6l1 4 4 2v6l-4 2-1 4H9l-1-4-4-2V9l4-2z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',arrow:'M4 12h16 M14 6l6 6-6 6',play:'m8 4 13 8-13 8z',code:'m8 7-5 5 5 5 m8-10 5 5-5 5 M14 4l-4 16',check:'m5 12 4 4L19 6',download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',edit:'m4 15 12-12 5 5L9 20l-6 1z M13 6l5 5',close:'m6 6 12 12 M18 6 6 18',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16',file:'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h6',repeat:'M4 7h13l3 3 M20 3v7h-7 M20 17H7l-3-3 M4 21v-7h7',pause:'M8 5v14 M16 5v14',trash:'M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 11v6 M12 7v.5',plus:'M12 5v14 M5 12h14',upload:'M12 17V3 M7 8l5-5 5 5 M4 16v5h16v-5',lightbulb:'M9 18h6 M10 22h4 M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z',keyboard:'M3 6h18v12H3z M7 10h.01 M11 10h.01 M15 10h.01 M19 10h.01 M7 14h10',wave:'M4 12v0 M8 8v8 M12 5v14 M16 9v6 M20 12v0'};
const icon=(name)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.file}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

let storageNotice=false;
function readStore(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&Array.isArray(d.questions)&&d.questions.length&&Array.isArray(d.history)){const questions=d.questions.filter(q=>!RETIRED_QUESTION_IDS.includes(q.id)).map(q=>{const seed=QUESTION_BANK.find(item=>item.id===q.id),companyId=q.companyId||seed?.companyId||'common',kind=q.kind||(q.code?'code-review':'discussion');if(kind!=='coding')return {...q,kind,companyId};const starterCode={python:q.starterCode?.python||seed?.starterCode?.python||'',c:q.starterCode?.c||seed?.starterCode?.c||'',cpp:q.starterCode?.cpp||seed?.starterCode?.cpp||''};return {...q,kind,companyId,code:starterCode.python,starterCode};});for(const q of QUESTION_BANK)if(!questions.some(item=>item.id===q.id))questions.push(structuredClone(q));const hydrated=migrateCompanyState({...d,demoExactQuestions:Boolean(d.demoExactQuestions),customCompanies:Array.isArray(d.customCompanies)?d.customCompanies:[],interviewTargetDate:typeof d.interviewTargetDate==='string'?d.interviewTargetDate:'',pinnedQuestionIds:sanitizePinnedIds(d.pinnedQuestionIds,questions),guideChecklist:d.guideChecklist&&typeof d.guideChecklist==='object'?d.guideChecklist:{},guideResearch:d.guideResearch&&typeof d.guideResearch==='object'?d.guideResearch:{},englishResearch:d.englishResearch&&typeof d.englishResearch==='object'?d.englishResearch:{},profile:{...DEFAULT_PROFILE,...d.profile},questions});const curCid=hydrated.selectedCompany,curBucket=curCid?hydrated.companyData?.[curCid]:null;if(curBucket){hydrated.pinnedQuestionIds=sanitizePinnedIds(curBucket.pinnedQuestionIds,questions);hydrated.interviewTargetDate=curBucket.interviewTargetDate||'';}return hydrated;}}catch{}return {profile:{...DEFAULT_PROFILE},questions:structuredClone(QUESTION_BANK),history:[],active:null,selectedCompany:null,demoExactQuestions:false,customCompanies:[],companyData:{},interviewTargetDate:'',pinnedQuestionIds:[],guideChecklist:{},guideResearch:{},englishResearch:{}};}
let state=readStore();
let reportId=null;
let hintOpen=false;
let guideStep=1;
let companyTab='process';
let companySearchFilter='';
let historyScope='all';
let pendingCompanyDraft=null;
let addCompanyCtx={tab:'ai',presetId:'',name:'',role:'',notes:'',questionCount:5,shortName:'',jd:'',aiProvider:'auto',aiModel:'auto'};
let activeModulePromptKey='research';
let guideQueryDraft={};
let englishQueryDraft={};
let glossaryFilter='';
let setupQuestionSource='auto';
let setupPickerFilter='';
let setupPickerScope='every';
let replayTimers=new Map();
let replayCache=new Map();
function stopAllReplays(){for(const t of replayTimers.values())clearInterval(t);replayTimers.clear();}
let composerOpen=null;
let editingField=null;
let roomInputMode=null;
let roomDraft={text:'',followupText:''};
let pendingSwitchTarget=null;
let videoRoomOpen=false;
let selfCamStream=null,selfCamPending=false;
let questionView={scope:'every',kind:'all',level:'all',context:'all',coding:'all',sort:'default'};
const waveform=createWaveformMeter(24);
let toastTimer;
let recorder=null,mediaStream=null,recordStarted=0,micPending=false,recordingDone=Promise.resolve();
let audioURLs=new Map();
const features=createFeatures({getState:()=>state,setState:v=>{state=migrateCompanyState(v);reportId=null;},current,question,draft,selectedReport,esc,icon,toast,save,render,modal,closeDialog,go,download,stopMic,captureCodeChange,codingModified,audioURLs,getComposerState:()=>({composerOpen,editingField}),setComposerState:(patch={})=>{if('composerOpen' in patch)composerOpen=patch.composerOpen;if('editingField' in patch)editingField=patch.editingField;},paintUnifiedDock,startWaveform:stream=>{const el=$('#room-waveform');if(el)waveform.start(stream,el);},stopWaveform:()=>waveform.stop(),isLocalRecording:()=>recorder?.state==='recording'});
const dialog=$('#dialog');
function hideToast(el=$('#toast')){if(!el)return;el.classList.remove('visible','is-error');try{if(el.matches(':popover-open'))el.hidePopover();}catch{}}
function toast(message,options={}){const isError=options?.tone==='error',ms=Number(options?.duration)>0?Number(options.duration):(isError?10000:3800),el=$('#toast');el.classList.toggle('is-error',isError);el.setAttribute('role',isError?'alert':'status');if(isError)el.innerHTML=`<span>${esc(message)}</span><button type="button" class="toast-close" data-action="dismiss-toast" aria-label="關閉提示">✕</button>`;else el.textContent=message;try{if(typeof el.showPopover==='function'){if(el.matches(':popover-open'))el.hidePopover();el.showPopover();}}catch{}el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>hideToast(el),ms);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{if(!storageNotice){toast('瀏覽器無法保存紀錄；目前內容仍可使用，請匯出後再離開。');storageNotice=true;}}}
function uid(){return crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;}
function formatDate(iso){return new Intl.DateTimeFormat('zh-TW',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso));}
const duration=(secs)=>`${String(Math.floor(secs/60)).padStart(2,'0')}:${String(secs%60).padStart(2,'0')}`;
function go(view){if(location.hash===`#${view}`)render();else location.hash=view;}
function closeDialog(){dialog.close();dialog.innerHTML='';}
function modal(title,body,actions=''){dialog.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-button" data-action="close-dialog" aria-label="關閉">${icon('close')}</button></div>${body}${actions}`;dialog.showModal();}
function confirmAction(title,text,action){modal(title,`<div class="dialog-body"><p class="muted">${esc(text)}</p></div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">取消</button><button class="btn danger" data-action="${action}">確認</button></div>`);}
function heading(kicker,title,desc,action=''){return `<div class="page-heading"><div>${kicker?`<div class="eyebrow">${kicker}</div>`:''}<h1>${title}</h1>${desc?`<p class="subtitle">${desc}</p>`:''}</div>${action}</div>`;}
function stat(label,value,unit,ico,aside=''){return `<div class="metric"><div class="metric-icon">${icon(ico)}</div><div><div class="metric-label">${label}</div><strong>${value}<span class="unit">${unit}</span></strong></div>${aside?`<span class="aside">${aside}</span>`:''}</div>`;}
function current(){return state.active;}
function pickQuestions(count,difficulty,requireCoding=false){const companyId=selectedCompany().id;const scoped=state.questions.filter(q=>questionMatchesCompany(q,companyId,'all'));const all=scoped.length?scoped:state.questions,preferred=all.filter(q=>q.level===difficulty),other=all.filter(q=>q.level!==difficulty);const shuffle=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};const take=Math.min(Math.max(1,Math.floor(Number(count)||3)),all.length);const coding=all.filter(q=>q.kind==='coding');if(requireCoding&&!coding.length){toast('目前公司與通用題庫沒有編寫程式題，請先在題目管理新增一題。');return null;}const ordered=[...shuffle([...preferred]),...shuffle([...other])];let selected;if(requireCoding){const required=coding[Math.floor(Math.random()*coding.length)];selected=[required,...ordered.filter(q=>q.id!==required.id).slice(0,Math.max(0,take-1))];const at=Math.floor(Math.random()*(selected.length+1));const others=selected.filter(q=>q.id!==required.id);selected=[...others.slice(0,at),required,...others.slice(at)];}else selected=ordered.slice(0,take);return buildQueue(selected,take);}
function question(){return current()?.questions[current().index];}
function draft(){const s=current(),q=question();if(!s||!q)return null;s.drafts??={};const d=ensureDraft(s.drafts,q.id,q.kind==='coding'?(q.starterCode?.python||''):q.code||'');if(q.kind==='coding'){d.codes??={};d.language=['python','c','cpp'].includes(d.language)?d.language:'python';if(!d.codes.python)d.codes.python=d.code&&d.code!==q.code?d.code:q.starterCode?.python||q.code||'';for(const lang of ['c','cpp'])if(!d.codes[lang])d.codes[lang]=q.starterCode?.[lang]||starterForLanguage(q,lang);d.code=d.codes[d.language]||q.starterCode?.[d.language]||starterForLanguage(q,d.language);}return d;}
function starterForLanguage(q,language){const seedStarter=QUESTION_BANK.find(item=>item.id===q.id)?.starterCode?.[language];if(seedStarter)return seedStarter;return language==='c'?'#include <stdio.h>\n\nint main(void) {\n    // TODO: 讀取標準輸入並輸出答案\n    return 0;\n}':language==='python'?'# TODO: 讀取標準輸入並輸出答案\n':'#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // TODO: 讀取標準輸入並輸出答案\n    return 0;\n}';}
function codingModified(q,d){return ['python','c','cpp'].some(language=>{const starter=q.starterCode?.[language]||starterForLanguage(q,language),code=d.codes?.[language]??(d.language===language?d.code:starter);return code!==starter;});}
function audioKey(){return current()?`${current().id}:${question()?.id}`:'';}
async function stopMic(){waveform.stop();if(recorder?.state==='recording')recorder.stop();mediaStream?.getTracks().forEach(t=>t.stop());mediaStream=null;await recordingDone;await features.waitAudio();}
function stopSelfCam(){selfCamStream?.getTracks().forEach(t=>t.stop());selfCamStream=null;const el=$('#self-cam-video');if(el)el.srcObject=null;}
function syncSelfCamElement(){const el=$('#self-cam-video');if(!el)return;if(selfCamStream){if(el.srcObject!==selfCamStream)el.srcObject=selfCamStream;el.play?.().catch(()=>{});}else if(el.srcObject){el.srcObject=null;}}
async function toggleSelfCam(){
 if(selfCamStream){stopSelfCam();render();return;}
 if(selfCamPending)return;
 if(!navigator.mediaDevices?.getUserMedia){toast('此瀏覽器不支援視訊鏡頭預覽。');return;}
 selfCamPending=true;
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:360}},audio:false});
  if(location.hash!=='#room'||!videoRoomOpen||current()?.paused){stream.getTracks().forEach(t=>t.stop());return;}
  selfCamStream=stream;
  stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(selfCamStream===stream){selfCamStream=null;if(location.hash==='#room')render();}},{once:true}));
  render();
 }catch{toast('未取得鏡頭權限，仍可正常進行語音或文字練習。');}
 finally{selfCamPending=false;}
}

function activeCompany(){const raw=getSelectedCompanyOrNull(state.selectedCompany,state.customCompanies);return raw?getEffectiveCompany(raw,state.companyData?.[raw.id]||null):null;}
function selectedCompany(){const raw=getCompanyById(state.selectedCompany,state.customCompanies);return getEffectiveCompany(raw,state.companyData?.[raw.id]||null);}
function currentBucket(cid=activeCompany()?.id){return cid?ensureCompanyBucket(state,cid):null;}
function companyPinnedIds(cid=activeCompany()?.id){const b=currentBucket(cid);return sanitizePinnedIds(b?b.pinnedQuestionIds:state.pinnedQuestionIds,state.questions);}
function setCompanyPinnedIds(ids,cid=activeCompany()?.id){const clean=sanitizePinnedIds(ids,state.questions);const b=currentBucket(cid);if(b)b.pinnedQuestionIds=clean;state.pinnedQuestionIds=clean;return clean;}
function companyTargetDate(cid=activeCompany()?.id){const b=currentBucket(cid);return b?b.interviewTargetDate:(state.interviewTargetDate||'');}
function setCompanyTargetDate(val,cid=activeCompany()?.id){const clean=typeof val==='string'?val:'';const b=currentBucket(cid);if(b)b.interviewTargetDate=clean;state.interviewTargetDate=clean;return clean;}
function syncProfileToBucket(){const c=activeCompany();if(!c)return;const b=ensureCompanyBucket(state,c.id);b.role=state.profile.role||'';b.jd=state.profile.jd||'';b.focus=state.profile.focus||'';}
function loadCompanyIntoProfile(company){const b=ensureCompanyBucket(state,company.id);state.profile.companyId=company.id;state.profile.companyName=company.name;state.profile.role=b.role||company.defaultRole||'';state.profile.jd=b.jd||company.defaultJd||'';state.profile.focus=b.focus||'';state.pinnedQuestionIds=sanitizePinnedIds(b.pinnedQuestionIds,state.questions);state.interviewTargetDate=b.interviewTargetDate||'';}
function originLabel(origin){return origin==='ai'?'AI 建立':origin==='external-llm'?'外部匯入':'手動建立';}
function syncCompanyShell(){
 const c=activeCompany();
 document.body.classList.toggle('no-company-selected',!c);
 const btn=$('#sidebar-company-btn');
 if(!btn)return;
 btn.classList.toggle('is-selected',Boolean(c));
 btn.innerHTML=c
  ? `<span class="company-mark small">${esc(c.mark)}</span><span class="sidebar-company-text"><b>${esc(c.shortName)}</b><small>目前目標公司</small></span><span class="sidebar-company-switch">切換</span>`
  : `<span class="sidebar-company-plus">${icon('plus')}</span><span class="sidebar-company-text"><b>選擇目標公司</b><small>開始公司專屬準備</small></span>`;
 btn.setAttribute('aria-label',c?`目前目標公司：${c.name}，點擊切換公司`:'尚未選擇目標公司，點擊前往公司列表');
}
function companyCardsHTML(filter=''){
 const kw=String(filter||'').trim().toLowerCase();
 const currentId=activeCompany()?.id||null;
 const list=getAllCompanies(state.customCompanies).filter(c=>!kw||c.name.toLowerCase().includes(kw)||c.shortName.toLowerCase().includes(kw)||c.tagline.toLowerCase().includes(kw)||(c.defaultRole||'').toLowerCase().includes(kw));
 if(!list.length)return `<div class="empty-row"><span>找不到符合「${esc(filter)}」的公司。</span><button type="button" class="btn small primary" data-action="open-add-company" data-preset-name="${esc(filter)}">＋ 新增／生成「${esc(filter)}」</button></div>`;
 return list.map(raw=>{
  const bucket=state.companyData?.[raw.id];
  const c=getEffectiveCompany(raw,bucket);
  const isCurrent=c.id===currentId;
  const exclusiveCount=state.questions.filter(q=>q.companyId===c.id).length;
  const checkedMap=(bucket?.checklist&&Object.keys(bucket.checklist).length)?bucket.checklist:(state.guideChecklist?.[c.id]||{});
  const prog=computeChecklistProgress(c,checkedMap);
  const cycleLabel=bucket?.prepCycleStartedAt?`新一輪自 ${formatDate(bucket.prepCycleStartedAt).split(' ')[0]}`:'預設準備輪次';
  if(!c.available){
   return `<article class="panel company-portfolio-card is-disabled"><div class="company-card-top"><span class="company-mark muted">${esc(c.mark)}</span><div class="company-card-title"><h3>${esc(c.name)}</h3></div><span class="tag">待建立</span></div><p class="company-card-tagline">${esc(c.tagline)}</p><p class="company-card-role">${esc(c.defaultRole||'軟體／系統工程師')}</p><div class="company-card-foot"><button type="button" class="btn full" data-action="open-add-company" data-preset-id="${esc(c.id)}" data-preset-name="${esc(c.name)}" data-preset-role="${esc(c.defaultRole||'')}">＋ 建立此公司工作區</button></div></article>`;
  }
  const statusBadge=isCurrent?'<span class="tag matched">目前選擇</span>':(c.isCustom?`<span class="tag">${esc(originLabel(c.origin))}</span>`:'<span class="tag">內建</span>');
  const originChip=isCurrent&&c.isCustom?`<span class="tag">${esc(originLabel(c.origin))}</span>`:'';
  const delBtn=c.isCustom?`<button type="button" class="icon-button company-delete-btn" data-action="delete-custom-company" data-id="${esc(c.id)}" aria-label="刪除 ${esc(c.name)}">${icon('trash')}</button>`:'';
  return `<article class="panel company-portfolio-card${isCurrent?' is-current':''}"><div class="company-card-top"><span class="company-mark">${esc(c.mark)}</span><div class="company-card-title"><h3>${esc(c.name)}</h3></div><div class="company-card-top-right">${statusBadge}${delBtn}</div></div><p class="company-card-tagline">${esc(c.tagline)}</p><p class="company-card-role">${esc(c.defaultRole||'系統軟體／韌體工程師')}</p><div class="tag-row">${originChip}<span class="tag">專屬 ${exclusiveCount} 題</span><span class="tag">行前清單 ${prog.done}/${prog.total}</span><span class="tag">${esc(cycleLabel)}</span></div><div class="company-card-foot"><button type="button" class="btn${isCurrent?' soft':' primary'} full" data-action="select-company" data-id="${esc(c.id)}">${isCurrent?'進入工作區':'選擇此公司'} ${icon('arrow')}</button></div></article>`;
 }).join('');
}
function companiesView(){
 const c=activeCompany();
 const customCount=(state.customCompanies||[]).length;
 return `${heading('','目標公司',`已建立 ${getAvailableCompanies(state.customCompanies).length} 家公司工作區（自訂上限 ${customCount} / ${MAX_CUSTOM_COMPANIES}）。`,`<div class="header-actions">${c?`<button type="button" class="btn" data-action="unselect-company">取消選擇公司</button>`:''}<button type="button" class="btn primary" data-action="open-add-company">${icon('plus')} 新增／生成公司</button></div>`)}
 <div class="company-portfolio-toolbar"><label class="sr-only" for="company-search">搜尋目標公司</label><input id="company-search" type="search" value="${esc(companySearchFilter)}" placeholder="搜尋公司名稱或職缺方向（找不到可直接點右上角新增）"></div>
 <div class="company-portfolio-grid" id="company-portfolio-grid">${companyCardsHTML(companySearchFilter)}</div>
 <div class="note">所有準備進度、行前清單、連網面經、自選題目、練習場次與目標日期都會依公司獨立保存；取消、切換或刪除公司不會影響其他公司與既有歷史紀錄。</div>`;
}
function buildAddCompanyModelOptions(provider='auto',currentModel='auto'){
 const cat=features.getModelCatalog?.();
 const health=features.getHealth?.();
 const resolved=['gemini','openai'].includes(provider)?provider:(cat?.resolveProvider?.(provider)||health?.defaultProvider||null);
 if(!resolved)return `<option value="auto" selected>跟隨系統預設</option>`;
 const pInfo=health?.providers?.[resolved];
 const list=cat?.modelsFor?.(resolved)||[];
 const defModel=pInfo?.textModel||list[0]||'';
 const labels=cat?.modelLabels||{};
 const selected=list.includes(currentModel)?currentModel:'auto';
 return `<option value="auto" ${selected==='auto'?'selected':''}>跟隨系統預設（${esc(defModel)}）</option>`+list.map(m=>`<option value="${esc(m)}" ${selected===m?'selected':''}>${esc(labels[m]||m)}</option>`).join('');
}
function openAddCompanyModal(opts={}){
 if('tab' in opts)addCompanyCtx.tab=opts.tab;
 if('presetId' in opts)addCompanyCtx.presetId=opts.presetId||'';
 if('name' in opts)addCompanyCtx.name=opts.name||'';
 if('role' in opts)addCompanyCtx.role=opts.role||'';
 if('notes' in opts)addCompanyCtx.notes=opts.notes||'';
 if('aiProvider' in opts)addCompanyCtx.aiProvider=opts.aiProvider||'auto';
 if('aiModel' in opts)addCompanyCtx.aiModel=opts.aiModel||'auto';
 const tab=['ai','external','manual'].includes(addCompanyCtx.tab)?addCompanyCtx.tab:'ai';
 const health=features.getHealth?.();
 const aiReady=!health||Boolean(health.configured);
 const cat=features.getModelCatalog?.();
 const defProv=health?.defaultProvider||features.getDefaultProvider?.();
 const defProvLabel=cat?.providerLabel?.(defProv)||'後端預設';
 const pGem=health?.providers?.gemini,pOai=health?.providers?.openai;
 const selProv=['auto','gemini','openai'].includes(addCompanyCtx.aiProvider)?addCompanyCtx.aiProvider:'auto';
 const tabsHTML=`<div class="modal-tabs" role="tablist" aria-label="建立公司方式"><button type="button" role="tab" aria-selected="${tab==='ai'}" class="modal-tab${tab==='ai'?' is-active':''}" data-action="add-company-tab" data-tab="ai">AI 一鍵生成</button><button type="button" role="tab" aria-selected="${tab==='external'}" class="modal-tab${tab==='external'?' is-active':''}" data-action="add-company-tab" data-tab="external">外部 LLM 貼回匯入</button><button type="button" role="tab" aria-selected="${tab==='manual'}" class="modal-tab${tab==='manual'?' is-active':''}" data-action="add-company-tab" data-tab="manual">手動建立</button></div>`;
 let body='';
 let actions='';
 if(tab==='ai'){
  const warn=!aiReady?`<div class="note" style="margin:0 0 12px">後端 <code>.env</code> 尚未設定 OpenAI 或 Gemini API 金鑰（前端不保存金鑰）。你可以直接切換到 <b>外部 LLM 貼回匯入</b> 或 <b>手動建立</b>。</div>`:`<div class="note" style="margin:0 0 12px">使用後端 <code>.env</code> 金鑰兩段式查證：先連網搜尋公開資料與真實網址，再組裝流程、清單與問答／程式閱讀題（不會硬生三語言程式題）。</div>`;
  const provOpts=`<option value="auto" ${selProv==='auto'?'selected':''}>${esc(defProv?`自動選擇（目前預設：${defProvLabel}）`:'自動選擇（依後端設定）')}</option><option value="gemini" ${selProv==='gemini'?'selected':''}>${esc(pGem?`Google Gemini（${pGem.configured?'已設定':'未設定'} · ${pGem.textModel}）`:'Google Gemini')}</option><option value="openai" ${selProv==='openai'?'selected':''}>${esc(pOai?`OpenAI（${pOai.configured?'已設定':'未設定'} · ${pOai.textModel}）`:'OpenAI')}</option>`;
  body=`<form id="add-company-ai-form">${tabsHTML}${warn}<div class="form-pair"><label class="field"><span>AI 供應商</span><select id="ac-provider" name="aiProvider">${provOpts}</select></label><label class="field"><span>模型</span><select id="ac-model" name="aiModel">${buildAddCompanyModelOptions(selProv,addCompanyCtx.aiModel)}</select></label></div><label class="field"><span>公司名稱</span><input id="ac-name" name="companyName" required maxlength="120" value="${esc(addCompanyCtx.name)}" placeholder="例如：TSMC 台積電、Google、瑞昱"></label><div class="form-pair"><label class="field"><span>目標職務</span><input id="ac-role" name="role" required maxlength="200" value="${esc(addCompanyCtx.role||'軟體工程師')}" placeholder="例如：IT 軟體工程師／後端工程師"></label><label class="field"><span>專屬題目數量</span><select name="questionCount">${[3,4,5,6].map(n=>`<option value="${n}" ${addCompanyCtx.questionCount===n?'selected':''}>${n} 題（問答／程式閱讀）</option>`).join('')}</select></label></div><label class="field"><span>補充部門或技術方向 <span class="optional">選填</span></span><textarea id="ac-notes" name="notes" rows="2" maxlength="1000" placeholder="例如：智慧製造、Java/Spring、強調分散式系統或 OS">${esc(addCompanyCtx.notes)}</textarea></label><div id="ac-progress" class="ai-gen-progress" role="status" aria-live="polite" hidden><span class="ai-spinner" aria-hidden="true"></span><div><b id="ac-progress-title">第 1／2 階段：連網搜尋公開資料與來源網址（0s）…</b><small id="ac-progress-detail">兩段式作業：先搜尋公開資訊，再組裝流程、清單與專屬題目，約需 15–45 秒，請勿關閉視窗。</small></div></div></form>`;
  actions=`<div class="dialog-actions">${!aiReady?`<button type="button" class="btn soft" data-action="add-company-tab" data-tab="external">改用外部 LLM 匯入</button>`:''}<button type="button" class="btn" data-action="close-dialog">取消</button><button type="submit" id="ac-submit-btn" form="add-company-ai-form" class="btn primary" ${!aiReady?'disabled':''}>開始查證並生成 ${icon('arrow')}</button></div>`;
 }else if(tab==='external'){
  const promptText=buildCompanyPackPrompt({companyName:addCompanyCtx.name||'目標公司',role:addCompanyCtx.role||'軟體工程師',notes:addCompanyCtx.notes||'',questionCount:5});
  body=`<div>${tabsHTML}<p class="feedback-note" style="margin:0 0 12px">免 API 金鑰：填入公司與職務後複製指令給 ChatGPT／Gemini／Claude，再將回傳的 JSON 貼回下方預覽匯入。</p><div class="form-pair"><label class="field"><span>公司名稱</span><input id="ac-ext-name" maxlength="120" value="${esc(addCompanyCtx.name)}" placeholder="例如：TSMC 台積電"></label><label class="field"><span>目標職務</span><input id="ac-ext-role" maxlength="200" value="${esc(addCompanyCtx.role||'軟體工程師')}" placeholder="例如：後端工程師"></label></div><label class="field"><span>補充方向 <span class="optional">選填</span></span><input id="ac-ext-notes" maxlength="1000" value="${esc(addCompanyCtx.notes)}" placeholder="例如：雲端、C++、嵌入式"></label><div class="toolbar" style="margin-bottom:10px"><button type="button" class="btn small soft" data-action="copy-company-pack-prompt">複製整包生成指令</button></div><details class="live-prompt-preview" style="margin-bottom:12px"><summary>預覽完整指令內容</summary><pre class="live-prompt-box" id="external-pack-preview">${esc(promptText)}</pre></details><label class="field"><span>貼回外部 LLM 產出的 JSON</span><textarea id="external-company-json" rows="6" spellcheck="false" style="font-family:var(--mono)" placeholder='貼上含 "company" 與 "questions" 的 JSON（有 \`\`\`json 圍欄也可以）'></textarea></label></div>`;
  actions=`<div class="dialog-actions"><button type="button" class="btn" data-action="close-dialog">取消</button><button type="button" class="btn primary" data-action="parse-external-company">解析並預覽匯入 ${icon('arrow')}</button></div>`;
 }else{
  body=`<form id="add-company-manual-form">${tabsHTML}<p class="feedback-note" style="margin:0 0 12px">立即建立空白公司工作區（含預設 4 步流程與 6 項清單），後續每一項都能各自用「外部 LLM 輔助」或手動編輯補齊。</p><div class="form-pair"><label class="field"><span>公司名稱</span><input id="ac-man-name" name="name" required maxlength="120" value="${esc(addCompanyCtx.name)}" placeholder="例如：瑞昱 Realtek"></label><label class="field"><span>簡稱 <span class="optional">選填</span></span><input name="shortName" maxlength="40" value="${esc(addCompanyCtx.shortName)}" placeholder="例如：瑞昱"></label></div><label class="field"><span>目標職務</span><input name="role" required maxlength="200" value="${esc(addCompanyCtx.role||'軟體工程師')}" placeholder="例如：韌體工程師"></label><label class="field"><span>職缺說明或重點 <span class="optional">選填</span></span><textarea name="jd" rows="2" maxlength="12000" placeholder="可貼上職缺 JD">${esc(addCompanyCtx.jd)}</textarea></label></form>`;
  actions=`<div class="dialog-actions"><button type="button" class="btn" data-action="close-dialog">取消</button><button type="submit" form="add-company-manual-form" class="btn primary">建立並切換 ${icon('arrow')}</button></div>`;
 }
 modal('新增／生成目標公司',`<div class="dialog-body">${body}</div>`,actions);
}
function openCompanyPreviewModal(draftPack){
 pendingCompanyDraft=draftPack;
 const {company,questions,meta}=draftPack;
 const remaining=Math.max(0,100-state.questions.length);
 const isLowConf=Boolean(meta?.lowConfidence||(company.origin==='ai'&&!company.sources?.length));
 const warnHTML=isLowConf
  ? `<div class="preview-warning-banner"><b>公開資料有限：未查到可驗證的來源網址</b><p>${esc(meta?.validityReason||'以下內容僅依職務性質整理通用準備架構，建議先確認是否符合目標團隊再匯入。')}</p></div>`
  : '';
 const qHTML=questions.length
  ? `<div class="company-preview-questions">${questions.map((q,i)=>`<label class="journey-reset-item"><input type="checkbox" data-preview-q="${i}" ${i<remaining?'checked':''} ${i>=remaining?'disabled':''}><span><b>${esc(q.title)} <span class="tag">${q.kind==='code-review'?'程式閱讀':'問答'}</span> <span class="tag">${esc(q.level)}</span></b><small>${esc(q.prompt.slice(0,95))}${q.prompt.length>95?'…':''}</small></span></label>`).join('')}</div>`
  : '<p class="feedback-note">未包含專屬新題目，仍會保留通用題庫與程式挑戰。</p>';
 const srcText=company.sources?.length?`已核對 ${company.sources.length} 個真實來源網址`:'未附外部網址（可於面經搜尋頁補充）';
 modal('確認匯入公司工作區',`<div class="dialog-body">${warnHTML}<div class="company-preview-summary"><div class="role-head"><span class="company-mark">${esc(company.mark)}</span><div><h3>${esc(company.name)}</h3><small>${esc(company.tagline)}</small></div><span class="tag matched">${esc(originLabel(company.origin))}</span></div><div class="tag-row" style="margin-top:12px"><span class="tag">職務：${esc(company.defaultRole)}</span><span class="tag">${company.stages.length} 步流程</span><span class="tag">${company.checklist.length} 項清單</span><span class="tag">${esc(srcText)}</span></div></div><div class="divider"></div><div class="section-title"><h3>預計加入題庫的專屬題目</h3><span class="tag">題庫剩餘額度 ${remaining} 題</span></div><p class="feedback-note" style="margin:0 0 10px">這些題目均標註為練習設計，非公司真實洩漏考題；你可取消勾選不想匯入的題目。</p>${qHTML}</div>`,`<div class="dialog-actions"><button type="button" class="btn" data-action="open-add-company">返回修改</button><button type="button" class="btn primary" data-action="confirm-import-company">加入並切換到此公司 ${icon('arrow')}</button></div>`);
}
function openModulePromptModal(moduleKey){
 const company=selectedCompany();
 activeModulePromptKey=moduleKey;
 const titles={process:'流程須知',research:'面經搜尋',checklist:'行前清單',english:'英文要求',questions:'公司專屬題庫'};
 const hints={
  process:'貼回含 stages 的 JSON，會更新目前公司的 4 步準備流程（可隨時恢復預設）。',
  research:'貼回 Markdown 大綱（可含真實連結），會顯示「外部 LLM 整理」誠實標記，不混充站內搜尋驗證結果。',
  checklist:'貼回 JSON 或每行一條的清單項目，會更新目前公司的行前清單。',
  english:'貼回 JSON 或 Markdown，會更新目前公司的英文要求摘要與整理內容。',
  questions:'貼回含 questions 的 JSON（僅限問答／程式閱讀，最多 8 題），會直接加入目前公司的專屬題庫。',
 };
 const promptText=buildModulePrompt(moduleKey,company,state.profile);
 modal(`外部 LLM 輔助 · ${titles[moduleKey]||moduleKey}`,`<div class="dialog-body"><p class="feedback-note" style="margin:0 0 12px">免 API 金鑰：複製下方指令給你的 ChatGPT／Gemini／Claude，將回覆貼回即可套用到「<b>${esc(company.name)}</b>」。</p><div class="toolbar" style="margin-bottom:10px"><button type="button" class="btn small soft" data-action="copy-module-prompt">複製「${esc(titles[moduleKey]||moduleKey)}」指令</button></div><details class="live-prompt-preview" open style="margin-bottom:12px"><summary>指令內容預覽</summary><pre class="live-prompt-box">${esc(promptText)}</pre></details><label class="field"><span>貼回外部 LLM 結果</span><textarea id="module-external-input" rows="7" placeholder="${esc(hints[moduleKey]||'貼上外部 LLM 輸出')}"></textarea></label><p class="feedback-note" style="margin:6px 0 0">${esc(hints[moduleKey]||'')}</p></div>`,`<div class="dialog-actions"><button type="button" class="btn" data-action="close-dialog">取消</button><button type="button" class="btn primary" data-action="apply-module-prompt">解析並套用</button></div>`);
}
function glossaryCardsHTML(filter=''){
 const kw=String(filter||'').trim().toLowerCase();
 const list=TECH_GLOSSARY.filter(item=>!kw||item.term.toLowerCase().includes(kw)||item.zh.toLowerCase().includes(kw)||item.note.toLowerCase().includes(kw));
 if(!list.length)return '<div class="empty-row">沒有符合條件的詞彙。</div>';
 return list.map(item=>`<article class="glossary-card"><div class="glossary-head"><b>${esc(item.term)}</b><span class="glossary-ipa">${esc(item.ipa)}</span></div><div class="glossary-meta"><span>${esc(item.stress)}</span> · ${esc(item.zh)}</div><p>${esc(item.note)}</p>${canSpeak()?`<div class="glossary-actions"><button type="button" class="btn small" data-action="tts-speak" data-rate="0.75" data-text="${esc(item.term)}">0.75x</button><button type="button" class="btn small soft" data-action="tts-speak" data-rate="1" data-text="${esc(item.term)}">1.0x</button></div>`:''}</article>`).join('');
}
function english(){
 const company=selectedCompany();
 const bucket=currentBucket(company.id);
 const eng=company.englishExpectation||{level:'依部門差異大',summary:'建議直接搜尋此公司與職缺的公開面試分享，並先準備 1–2 分鐘英文自我介紹。',searchQuery:`${company.shortName} 英文面試 要求 心得`,searchPresets:[]};
 const savedResearch=bucket?.englishResearch||state.englishResearch?.[company.id]||null;
 const shadowHTML=SHADOWING_SENTENCES.map(item=>`<article class="shadow-card"><div class="shadow-head"><span class="tag">${esc(item.category)}</span><small>${esc(item.zh)}</small></div><p class="shadow-en">${esc(item.en)}</p>${canSpeak()?`<div class="shadow-actions"><button type="button" class="btn small" data-action="tts-speak" data-rate="0.75" data-text="${esc(item.en)}">0.75x 跟讀</button><button type="button" class="btn small soft" data-action="tts-speak" data-rate="1" data-text="${esc(item.en)}">1.0x 播放</button></div>`:''}</article>`).join('');
 return `${heading('','英文練習','',`<div class="header-actions"><button type="button" class="btn" data-action="start-bilingual-setup">中英混合模擬</button><button type="button" class="btn primary" data-action="start-english-setup">全英文模擬 ${icon('arrow')}</button></div>`)}
 <section class="panel english-section"><div class="english-role-head"><div><h3>${esc(company.shortName)} · ${esc(state.profile.role)}</h3><span class="feedback-note">英文要求整理（非公司官方標準）</span></div><div class="toolbar"><span class="tag">${esc(eng.level)}</span><button type="button" class="btn small" data-action="open-module-prompt" data-module="english">外部 LLM 輔助</button></div></div><p class="english-summary">${esc(eng.summary)}</p><div class="guide-research-presets">${(eng.searchPresets||[]).map(p=>`<button type="button" class="question-filter-button" data-action="english-preset-query" data-query="${esc(p.query)}">${esc(p.label)}</button>`).join('')}</div><form id="english-research-form" class="guide-research-form"><label class="sr-only" for="english-research-query">搜尋英文面試要求</label><input id="english-research-query" name="query" maxlength="200" value="${esc(englishQueryDraft[company.id]??savedResearch?.data?.query??eng.searchQuery)}" placeholder="例如：${esc(company.shortName)} ${esc(state.profile.role)} 英文面試 要求 心得"><button type="submit" class="btn primary">查詢英文要求</button></form><div id="english-research-output">${renderResearchResult(savedResearch,'english-clear-research')}</div></section>
 <section class="panel english-section"><div class="section-title"><h2>工程詞彙發音參考（IPA）</h2><span class="tag" id="glossary-count">${TECH_GLOSSARY.length} 詞</span></div><div class="english-search-bar"><label class="sr-only" for="glossary-search">搜尋工程詞彙</label><input id="glossary-search" type="search" value="${esc(glossaryFilter)}" placeholder="搜尋英文詞彙或中文意思（例如：mutex、中斷）"></div><div class="glossary-grid" id="glossary-grid">${glossaryCardsHTML(glossaryFilter)}</div></section>
 <section class="panel english-section"><div class="section-title"><h2>工程面試短句跟讀</h2><span class="tag">瀏覽器 TTS</span></div><div class="shadow-grid">${shadowHTML}</div></section>
 <div class="note">系統不會對口音或發音打假分數。進入「中英混合」或「English」模擬面試後，回顧頁會提供真實語速（WPM）、贅詞高亮，以及經原文核對的工程英文改寫。</div>`;
}
function dashboard(){
 const stats=computeCrossSessionStats(state.history);
 const company=activeCompany();
 if(!company){
  const availableCards=getAvailableCompanies(state.customCompanies).map(c=>{
   const exclusiveCount=state.questions.filter(q=>q.companyId===c.id).length;
   return `<article class="panel company-portfolio-card"><div class="company-card-top"><span class="company-mark">${esc(c.mark)}</span><div class="company-card-title"><h3>${esc(c.name)}</h3></div><span class="tag">${c.isCustom?esc(originLabel(c.origin)):'已開放'}</span></div><p class="company-card-tagline">${esc(c.tagline)}</p><p class="company-card-role">${esc(c.defaultRole)}</p><div class="tag-row"><span class="tag">專屬 ${exclusiveCount} 題</span><span class="tag">含行前清單與面經整理</span></div><div class="company-card-foot"><button type="button" class="btn primary full" data-action="select-company" data-id="${esc(c.id)}">選擇此公司 ${icon('arrow')}</button></div></article>`;
  }).join('');
  return `${heading('','總覽','',`<div class="date-chip">${icon('calendar')} ${new Intl.DateTimeFormat('zh-TW',{month:'long',day:'numeric',weekday:'short'}).format(new Date())}</div>`)}
  ${state.active?`<div class="resume-banner"><span>有一場未完成的練習。</span><button class="btn small soft" data-action="resume">繼續練習 ${icon('arrow')}</button></div>`:''}
  <section class="panel unselected-onboarding"><div><h2>先選擇目標公司</h2><p>選完後會解鎖該公司的準備流程、行前清單、連網面經搜尋、英文練習與專屬題庫；也可以直接新增或用 AI 生成新公司。</p></div><div class="unselected-onboarding-actions"><button type="button" class="btn" data-action="open-add-company">${icon('plus')} 新增公司</button><a class="btn primary" href="#companies">前往公司列表 ${icon('arrow')}</a></div></section>
  <div class="company-portfolio-grid" style="margin:20px 0 26px">${availableCards}</div>
  ${state.history.length?`<div class="metrics">${stat('已完成場次',stats.sessions,'場','check')}${stat('已作答',stats.totalAnswered,'題','code')}${stat('程式測資通過率',stats.codingPassRate!==null?stats.codingPassRate:'—',stats.codingPassRate!==null?'%':'','play')}</div><section class="section-space"><div class="section-title"><h2>最近練習</h2><a class="text-button" href="#history">全部紀錄 ${icon('arrow')}</a></div>${historyTable(state.history.slice(0,3))}</section>`:`<div class="empty-row"><div class="empty-message">${icon('clock')}<span>尚未有練習紀錄。選完目標公司後即可開始第一場模擬。</span></div></div>`}`;
 }
 const companyHistory=state.history.filter(s=>(s.companyId||'mediatek')===company.id);
 const companyStats=computeCrossSessionStats(companyHistory);
 const bucket=currentBucket(company.id);
 const checkedMap=(bucket?.checklist&&Object.keys(bucket.checklist).length)?bucket.checklist:(state.guideChecklist?.[company.id]||{});
 const progress=computeChecklistProgress(company,checkedMap);
 const journey=computePrepJourney(state,company);
 const rec=journey.recommended;
 const recBtnHTML=rec.ctaHref
  ? `<a class="btn primary" href="${esc(rec.ctaHref)}">${esc(rec.ctaLabel)} ${icon('arrow')}</a>`
  : rec.ctaAction
   ? `<button type="button" class="btn primary" data-action="${esc(rec.ctaAction)}"${rec.ctaId?` data-id="${esc(rec.ctaId)}"`:''}>${esc(rec.ctaLabel)} ${icon('arrow')}</button>`
   : `<a class="btn primary" href="#setup">開始設定 ${icon('arrow')}</a>`;
 const stageCardsHTML=journey.stages.map(st=>{
  const isRec=!journey.allDone&&st.step===rec.step;
  const badge=st.status==='done'?'<span class="tag matched">已完成</span>':(isRec?'<span class="tag stage-now">建議現在做</span>':st.status==='active'?'<span class="tag">進行中</span>':'<span class="tag">待開始</span>');
  const btn=st.ctaHref
   ? `<a class="btn small${isRec?' soft':''}" href="${esc(st.ctaHref)}">${esc(st.ctaLabel)}</a>`
   : st.ctaAction
    ? `<button type="button" class="btn small${isRec?' soft':''}" data-action="${esc(st.ctaAction)}"${st.ctaId?` data-id="${esc(st.ctaId)}"`:''}>${esc(st.ctaLabel)}</button>`
    : `<span class="feedback-note" style="margin:0">${esc(st.ctaLabel)}</span>`;
  return `<article class="journey-card is-${st.status}${isRec?' is-recommended':''}"><div class="journey-card-head"><span class="journey-step-num">0${st.step}</span>${badge}</div><h3>${esc(st.title)}</h3><ul class="journey-tasks">${st.tasks.map(t=>`<li class="${t.done?'is-done':''}"><span>${t.done?'✓':'○'}</span>${esc(t.label)}</li>`).join('')}</ul><div class="journey-card-foot">${btn}</div></article>`;
 }).join('');
 const dateBadge=journey.daysLeft!==null
  ? `<span class="tag ${journey.daysLeft>=0&&journey.daysLeft<=2?'failed':'matched'}">${journey.daysLeft<0?'已過期':journey.daysLeft===0?'今天面試':`倒數 ${journey.daysLeft} 天`}</span>`
  : '';
 const cycleBadge=journey.cycleStartedAt?`<span class="tag">本輪自 ${esc(formatDate(journey.cycleStartedAt).split(' ')[0])} 起</span>`:'';
 return `${heading('','總覽','',`<div class="date-chip">${icon('calendar')} ${new Intl.DateTimeFormat('zh-TW',{month:'long',day:'numeric',weekday:'short'}).format(new Date())}</div>`)}
 ${state.active?`<div class="resume-banner"><span>有一場未完成的練習。</span><button class="btn small soft" data-action="resume">繼續練習 ${icon('arrow')}</button></div>`:''}
 <section class="panel journey-panel" aria-label="目前準備階段與下一步"><div class="journey-top"><div class="journey-rec"><div class="journey-rec-meta"><span class="stream-round-pill">階段 ${journey.completedCount} / ${journey.totalStages} 完成</span>${dateBadge}${cycleBadge}<button type="button" class="text-button journey-reset-link" data-action="open-reset-cycle">重設階段進度</button></div><h2>${journey.allDone?esc(rec.title):`現在建議：${esc(rec.title)}`}</h2><p>${esc(journey.urgentNote||rec.reason)}</p></div><div class="journey-top-actions">${recBtnHTML}<label class="journey-date-field"><span>目標面試日（選填）</span><div class="journey-date-row"><input type="date" id="target-interview-date" value="${esc(journey.targetDateStr||'')}">${journey.targetDateStr?'<button type="button" class="text-button" data-action="clear-interview-date">清除</button>':''}</div></label></div></div><div class="journey-grid">${stageCardsHTML}</div></section>
 <div class="metrics">${stat(`${esc(company.shortName)} 場次`,companyStats.sessions,'場','check')}${stat('已作答',companyStats.totalAnswered,'題','code')}${stat('程式測資通過率',companyStats.codingPassRate!==null?companyStats.codingPassRate:'—',companyStats.codingPassRate!==null?'%':'','play')}${stat('自選待練題',journey.pinnedCount,'題','layers')}</div>
 <div class="dashboard-grid"><section><div class="section-title"><h2>目標公司</h2></div><div class="panel"><div class="role-head"><span class="company-mark">${esc(company.mark)}</span><div><h3>${esc(company.name)}</h3><small>${esc(company.tagline)}</small></div><span class="tag">${esc(state.profile.interviewLanguage==='en'?'English':state.profile.interviewLanguage==='zh'?'繁體中文':'中英混合')}</span></div><p class="role-desc">${esc(state.profile.role)}</p><div class="tag-row"><span class="tag">行前清單 ${progress.done}/${progress.total}</span><span class="tag">C／C++／Python</span><span class="tag">引文驗證</span></div><div class="role-bottom"><a href="#company/process" class="text-button">${icon('compass')} 公司準備</a><a href="#setup" class="text-button">開始設定 ${icon('arrow')}</a></div></div></section><section><div class="section-title"><h2>常用入口</h2></div><div class="panel quick-links-panel"><a class="quick-link-row" href="#questions"><div><h3>自選待練題目</h3><p>指定想面試的 1–5 題，依順序排入練習室</p></div>${icon('arrow')}</a><a class="quick-link-row" href="#company/checklist"><div><h3>行前清單</h3><p>分組檢核資料、技術與面試當天準備項目</p></div>${icon('arrow')}</a><a class="quick-link-row" href="#company/research"><div><h3>公開面經搜尋</h3><p>AI 連網整理大綱與可點擊來源網址</p></div>${icon('arrow')}</a><a class="quick-link-row" href="#history"><div><h3>弱點追蹤與紀錄</h3><p>跨場次待加強統計、匯出與備份</p></div>${icon('arrow')}</a></div></section></div>
 <section class="section-space"><div class="section-title"><h2>${esc(company.shortName)} 最近練習</h2><a class="text-button" href="#history">全部紀錄 ${icon('arrow')}</a></div>${companyHistory.length?historyTable(companyHistory.slice(0,3)):`<div class="empty-row"><div class="empty-message">${icon('clock')}<span>「${esc(company.shortName)}」尚無練習紀錄。</span></div><a href="#setup" class="text-button">開始第一場 ${icon('arrow')}</a></div>`}</section>`;
}
function formatResearchMarkdown(raw){
 const lines=String(raw||'').replace(/\r\n/g,'\n').split('\n');
 const out=[];let inList=false;
 const closeList=()=>{if(inList){out.push('</ul>');inList=false;}};
 const inline=str=>{
  const tokens=[];
  const withLinks=String(str||'').replace(/\(\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)\s*\)|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(_m,l1,u1,l2,u2)=>{
   const label=(l1||l2||'').trim(),url=(u1||u2||'').trim();
   const href=buildSafeResearchHref(url);
   if(!href)return label;
   const host=extractResearchHost(href)||label;
   const idx=tokens.push(`<a class="research-inline-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label.length>36?host:label)} ↗</a>`)-1;
   return `\u0000LINK${idx}\u0000`;
  });
  return esc(withLinks)
   .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')
   .replace(/`([^`]+)`/g,'<code>$1</code>')
   .replace(/\u0000LINK(\d+)\u0000/g,(_m,i)=>tokens[Number(i)]||'');
 };
 for(const rawLine of lines){
  const line=rawLine.trim();
  if(!line){closeList();continue;}
  if(/^#{1,3}\s+/.test(line)){closeList();out.push(`<h4>${inline(line.replace(/^#{1,3}\s+/,''))}</h4>`);continue;}
  if(/^[-*•]\s+/.test(line)){if(!inList){out.push('<ul>');inList=true;}out.push(`<li>${inline(line.replace(/^[-*•]\s+/,''))}</li>`);continue;}
  closeList();out.push(`<p>${inline(line)}</p>`);
 }
 closeList();
 return out.join('');
}
function renderResearchResult(saved,clearAction='guide-clear-research'){
 if(!saved?.data)return `<div class="guide-research-empty"><p class="feedback-note">尚未執行連網整理。點上方按鈕，AI 會使用搜尋工具整理公開資訊大綱，並在底部附上搜尋引擎實際回傳的來源網址（不會憑空捏造網址）。</p></div>`;
 const d=saved.data,m=saved.meta||{},sources=Array.isArray(d.sources)?d.sources:[],queries=Array.isArray(d.queries)?d.queries:[];
 const isExternal=Boolean(m.external||m.provider==='external');
 const groundedBadge=isExternal
  ? `<span class="tag">外部 LLM 整理</span>`
  : sources.length
   ? `<span class="tag matched">已核對 ${sources.length} 個搜尋來源</span>`
   : `<span class="tag failed">未取得可驗證來源網址</span>`;
 const warningHTML=isExternal
  ? `<div class="note">此內容由外部 LLM 貼回匯入，未經站內搜尋引擎驗證引註；請自行點擊原文連結核對事實。</div>`
  : (!sources.length?`<div class="note">本次搜尋未回傳可驗證的引註網址，請勿直接採信內容，建議直接點下方「快速搜尋入口」親自查看原文。</div>`:'');
 const sourceCards=sources.map(src=>{
  const href=buildSafeResearchHref(src.url);if(!href)return '';
  const host=extractResearchHost(href),displayUrl=formatCleanDisplayUrl(href);
  return `<a class="guide-source-card" href="${esc(href)}" target="_blank" rel="noopener noreferrer"><span class="guide-source-host">${esc(host||'外部網站')} ↗</span><b>${esc(src.title||host||href)}</b><small class="guide-source-url">${esc(displayUrl)}</small></a>`;
 }).filter(Boolean).join('');
 const providerText=isExternal?'外部 LLM 貼回匯入':m.provider==='gemini'?'Gemini Google Search':m.provider==='openai'?'OpenAI Web Search':'AI Web Search';
 const modelPart=!isExternal&&m.model?` · ${esc(m.model)}`:'';
 const timeText=m.generatedAt?formatDate(m.generatedAt):'';
 const fallbackText=m.fallbackUsed?`（原 ${esc(m.requestedModel)} 切換備援）`:'';
 return `<div class="guide-research-result"><div class="guide-research-meta">${groundedBadge}<span class="feedback-note">${esc(providerText)}${modelPart}${fallbackText}${timeText?` · ${esc(timeText)}`:''}</span><button type="button" class="text-button" data-action="${esc(clearAction)}">清除結果</button></div>${queries.length?`<p class="guide-queries"><b>實際搜尋詞：</b>${queries.map(q=>`<span class="tag">${esc(q)}</span>`).join(' ')}</p>`:''}${warningHTML}<div class="guide-research-body">${formatResearchMarkdown(d.summary)}</div>${sourceCards?`<div class="guide-sources-block"><h4>參考來源網址（點擊前往原文）</h4><div class="guide-source-grid">${sourceCards}</div></div>`:''}</div>`;
}
function companyHub(tab='process'){
 const company=selectedCompany();
 const bucket=currentBucket(company.id);
 const checked=(bucket?.checklist&&Object.keys(bucket.checklist).length)?bucket.checklist:(state.guideChecklist?.[company.id]||{});
 const progress=computeChecklistProgress(company,checked);
 const savedResearch=bucket?.guideResearch||state.guideResearch?.[company.id]||null;
 const tabs=[
  {id:'process',label:'流程須知'},
  {id:'research',label:'面經搜尋'},
  {id:'checklist',label:`行前清單 (${progress.done}/${progress.total})`},
  {id:'sources',label:'公開來源'},
 ];
 const activeTab=tabs.some(t=>t.id===tab)?tab:'process';
 const tabBar=`<nav class="company-tabs" role="tablist" aria-label="公司準備模組">${tabs.map(t=>`<a role="tab" aria-selected="${t.id===activeTab}" class="company-tab${t.id===activeTab?' is-active':''}" href="#company/${t.id}">${esc(t.label)}</a>`).join('')}</nav>`;
 let bodyHTML='';
 if(activeTab==='process'){
  const activeStage=company.stages.find(st=>st.step===guideStep)||company.stages[0];
  const stepPills=company.stages.map(st=>`<button type="button" class="guide-step-pill${st.step===activeStage.step?' is-active':''}" data-action="guide-step" data-step="${st.step}"><span class="guide-step-num">0${st.step}</span><span class="guide-step-label">${esc(st.title)}</span></button>`).join('');
  bodyHTML=`<section class="panel guide-stepper-panel"><div class="section-title"><h2>面試準備流程</h2><div class="toolbar"><span class="tag">${esc(activeStage.duration)}</span>${company._hasCustomStages?'<button type="button" class="text-button" data-action="reset-module-override" data-module="process">恢復預設</button>':''}<button type="button" class="btn small" data-action="open-module-prompt" data-module="process">外部 LLM 輔助</button></div></div><div class="guide-step-pills" role="tablist" aria-label="面試準備步驟">${stepPills}</div><div class="guide-step-body" role="tabpanel"><div class="guide-step-head"><div><span class="eyebrow">STEP 0${activeStage.step} / 0${company.stages.length}</span><h3>${esc(activeStage.title)}</h3></div><span class="tag">${esc(activeStage.duration)}</span></div><p class="guide-step-summary">${esc(activeStage.summary)}</p><ul class="guide-bullets">${activeStage.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul><div class="guide-step-tip">${icon('lightbulb')}<span>${esc(activeStage.tip)}</span></div><div class="guide-step-foot"><div class="guide-step-nav">${activeStage.step>1?`<button type="button" class="btn small" data-action="guide-step" data-step="${activeStage.step-1}">← 上一步</button>`:''}${activeStage.step<company.stages.length?`<button type="button" class="btn small soft" data-action="guide-step" data-step="${activeStage.step+1}">下一步 →</button>`:''}</div><button type="button" class="btn primary" data-action="${esc(activeStage.cta.action)}">${esc(activeStage.cta.label)} ${icon('arrow')}</button></div></div></section>`;
 }else if(activeTab==='research'){
  bodyHTML=`<section class="panel guide-research-panel" id="guide-research"><div class="section-title"><h2>公開面經與評價整理</h2><div class="toolbar"><span class="tag">搜尋引擎引註</span><button type="button" class="btn small" data-action="open-module-prompt" data-module="research">外部 LLM 輔助</button></div></div><p class="feedback-note">透過 Gemini Google Search 或 OpenAI Web Search 整理大綱；來源網址僅取自搜尋引擎回傳中繼資料。</p><div class="guide-research-presets">${company.searchPresets.map(p=>`<button type="button" class="question-filter-button" data-action="guide-preset-query" data-query="${esc(p.query)}">${esc(p.label)}</button>`).join('')}</div><form id="guide-research-form" class="guide-research-form"><label class="sr-only" for="guide-research-query">搜尋關鍵字</label><input id="guide-research-query" name="query" maxlength="200" value="${esc(guideQueryDraft[company.id]??savedResearch?.data?.query??company.defaultSearchQuery)}" placeholder="例如：${esc(company.shortName)} ${esc(company.defaultRole)} 面試心得 準備"><button type="submit" class="btn primary" data-action="guide-research-submit">搜尋並整理</button></form><div id="guide-research-output">${renderResearchResult(savedResearch)}</div></section>`;
 }else if(activeTab==='checklist'){
  const groupedChecklist=[];
  for(const item of company.checklist){
   let g=groupedChecklist.find(x=>x.name===item.group);
   if(!g){g={name:item.group,items:[]};groupedChecklist.push(g);}
   g.items.push(item);
  }
  const checklistHTML=groupedChecklist.map(g=>`<div class="guide-check-group"><h4>${esc(g.name)}</h4>${g.items.map(item=>`<label class="guide-check-item${checked[item.id]?' is-done':''}"><input type="checkbox" data-guide-check="${esc(item.id)}" ${checked[item.id]?'checked':''}><span>${esc(item.label)}</span></label>`).join('')}</div>`).join('');
  bodyHTML=`<section class="panel guide-checklist-panel" id="guide-checklist"><div class="section-title"><h2>行前清單 <small id="guide-check-label">已完成 ${progress.done} / ${progress.total}（${progress.percent}%）</small></h2><div class="toolbar">${company._hasCustomChecklist?'<button type="button" class="text-button" data-action="reset-module-override" data-module="checklist">恢復預設</button>':''}<button type="button" class="btn small" data-action="open-module-prompt" data-module="checklist">外部 LLM 輔助</button><button type="button" class="text-button" data-action="guide-reset-checklist">重設勾選</button></div></div><div class="guide-progress-bar" aria-hidden="true"><span id="guide-check-bar" style="width:${progress.percent}%"></span></div>${checklistHTML}</section>`;
 }else{
  const staticSourcesHTML=company.sources.length?company.sources.map(src=>{
   const href=buildSafeResearchHref(src.url);if(!href)return '';
   const host=extractResearchHost(href);
   return `<a class="guide-source-card" href="${esc(href)}" target="_blank" rel="noopener noreferrer"><div class="guide-source-top"><span class="tag">${esc(src.sourceLabel)}</span><span class="guide-source-host">${esc(host)} ↗</span></div><b>${esc(src.title)}</b><p>${esc(src.summary)}</p></a>`;
  }).join(''):'<div class="empty-row">此公司尚未附加預設來源連結，可直接點下方社群搜尋入口或使用「面經搜尋」整理真實網址。</div>';
  const quickLinksHTML=company.quickSearchLinks.map(link=>{
   const href=buildSafeResearchHref(link.url);if(!href)return '';
   return `<a class="btn small" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(link.label)} ↗</a>`;
  }).join('');
  bodyHTML=`<section class="panel guide-sources-panel"><div class="section-title"><h2>官方與公開來源</h2><span class="tag">已查證連結</span></div><div class="guide-source-grid">${staticSourcesHTML}</div><div class="divider"></div><h4>社群搜尋入口</h4><div class="toolbar">${quickLinksHTML}</div><p class="feedback-note">Dcard／PTT 阻擋 iframe 嵌入，點擊於新分頁開啟。</p></section>`;
 }
 return `${heading('','公司準備',`${esc(company.name)} · 公開資訊整理，非公司官方標準或真實題庫。`,`<a class="btn primary" href="#setup">開始練習 ${icon('arrow')}</a>`)}${tabBar}${bodyHTML}`;
}

function companyTagClass(qCompanyId,currentCompanyId){
 const cid=qCompanyId||'common';
 if(cid===currentCompanyId)return ' matched';
 if(cid!=='common')return ' other-company';
 return '';
}
function renderSetupPickerOptions(company){
 const pinned=companyPinnedIds(company.id);
 const kw=setupPickerFilter.trim().toLowerCase();
 const pool=state.questions.filter(q=>questionMatchesCompany(q,company.id,setupPickerScope||'every')&&(!kw||q.title.toLowerCase().includes(kw)||q.category.toLowerCase().includes(kw)||getCompanyLabel(q.companyId,state.customCompanies).toLowerCase().includes(kw)));
 if(!pool.length)return '<div class="empty-row">找不到符合的題目。</div>';
 return pool.map(q=>{
  const isPinned=pinned.includes(q.id),full=!isPinned&&pinned.length>=MAX_PINNED_QUESTIONS;
  return `<div class="setup-pick-row${isPinned?' is-picked':''}"><div class="setup-pick-info"><b>${esc(q.title)}</b><div class="question-meta"><span class="tag${companyTagClass(q.companyId,company.id)}">${esc(getCompanyLabel(q.companyId,state.customCompanies))}</span><span class="tag">${esc(q.level)}</span><span class="tag">${questionTypeLabel(q)}</span></div></div><button type="button" class="btn small${isPinned?' soft':''}" data-action="toggle-pin-question" data-id="${esc(q.id)}" ${full?'disabled':''}>${isPinned?'✓ 已選':'＋ 加入'}</button></div>`;
 }).join('');
}
function setup(){
 const p=state.profile,langVal=['zh','bilingual','en'].includes(p.interviewLanguage)?p.interviewLanguage:'bilingual',company=selectedCompany();
 const pinnedIds=companyPinnedIds(company.id);
 const pinnedQuestions=pinnedIds.map(id=>state.questions.find(q=>q.id===id)).filter(Boolean);
 const isCustom=setupQuestionSource==='custom';
 const hasOther=state.questions.some(q=>questionMatchesCompany(q,company.id,'other'));
 const effectivePickerScope=(setupPickerScope==='other'&&!hasOther)?'every':(setupPickerScope||'every');
 const pickerScopeOpts=[['every','全部題庫'],['company',`僅 ${company.shortName}`],['common','通用題庫'],...(hasOther?[['other','其他公司']]:[])];
 const pickerScopeHTML=`<div class="setup-picker-scopes" role="group" aria-label="篩選題目範圍">${pickerScopeOpts.map(([val,lbl])=>`<button type="button" class="question-filter-button${effectivePickerScope===val?' is-active':''}" data-action="setup-picker-scope" data-value="${val}" aria-pressed="${effectivePickerScope===val}">${esc(lbl)}</button>`).join('')}</div>`;
 const journey=computePrepJourney(state,company);
 const queueHTML=pinnedQuestions.length
  ? `<div class="setup-queue-list">${pinnedQuestions.map((q,i)=>`<div class="setup-queue-item"><span class="setup-queue-num">Q${i+1}</span><div class="setup-queue-info"><b>${esc(q.title)}</b><small>${esc(getCompanyLabel(q.companyId,state.customCompanies))} · ${esc(q.level)} · ${questionTypeLabel(q)}</small></div><div class="setup-queue-actions"><button type="button" class="icon-button" data-action="move-pin-up" data-id="${esc(q.id)}" aria-label="上移" ${i===0?'disabled':''}>↑</button><button type="button" class="icon-button" data-action="move-pin-down" data-id="${esc(q.id)}" aria-label="下移" ${i===pinnedQuestions.length-1?'disabled':''}>↓</button><button type="button" class="icon-button" data-action="toggle-pin-question" data-id="${esc(q.id)}" aria-label="移除">${icon('close')}</button></div></div>`).join('')}</div>`
  : `<div class="empty-row">尚未指定題目。請從下方勾選 1–5 題，或切回「自動抽題」。</div>`;
 const adviceText=journey.urgentNote||(p.focus?'已帶入待加強重點，本場將優先針對該方向出題與追問。':'');
 return `${heading('','開始面試','')}
 ${adviceText?`<div class="setup-advice-bar">${icon('info')}<span>${esc(adviceText)}</span></div>`:''}
 <form id="setup-form"><div class="form-grid"><div><section class="panel form-panel"><h2>01 <span class="muted">／</span> 面試目標與出題</h2><div class="role-head" style="margin-bottom:20px"><span class="company-mark">${esc(company.mark)}</span><div><h3>${esc(company.name)}</h3><small>${esc(company.tagline)}</small></div></div><label class="field"><span>目標職務</span><input name="role" value="${esc(p.role)}" maxlength="100" required placeholder="例如：系統軟體／韌體工程師"></label><div class="setup-source-bar"><span class="setup-source-label">出題方式</span><div class="setup-source-tabs" role="tablist" aria-label="出題方式"><button type="button" role="tab" aria-selected="${!isCustom}" class="question-filter-button${!isCustom?' is-active':''}" data-action="setup-source" data-source="auto">自動抽題</button><button type="button" role="tab" aria-selected="${isCustom}" class="question-filter-button${isCustom?' is-active':''}" data-action="setup-source" data-source="custom">自選指定題目（${pinnedIds.length}/${MAX_PINNED_QUESTIONS}）</button></div></div>${isCustom?`<div class="setup-custom-box"><div class="field-toolbar"><strong>本場出題順序（最多 ${MAX_PINNED_QUESTIONS} 題）</strong>${pinnedIds.length?'<button type="button" class="text-button" data-action="clear-pinned-questions">清空全部</button>':''}</div>${queueHTML}<div id="setup-exact-banner" class="setup-exact-banner"${state.profile.mode==='ai'&&state.demoExactQuestions?'':' hidden'}>Demo 鎖定出題已開啟：AI 模式下自選題目將原題直出（不改寫題幹），追問／語音／回饋仍為真實 AI。</div>${pickerScopeHTML}<div class="english-search-bar" style="margin-top:8px"><label class="sr-only" for="setup-picker-search">搜尋題庫</label><input id="setup-picker-search" type="search" value="${esc(setupPickerFilter)}" placeholder="搜尋想加入的題目名稱、分類或公司…"></div><div class="setup-pick-list" id="setup-pick-list">${renderSetupPickerOptions(company)}</div></div>`:`<div class="form-pair"><label class="field"><span>難度偏好</span><select name="difficulty"><option ${p.difficulty==='基礎'?'selected':''}>基礎</option><option ${p.difficulty==='進階'?'selected':''}>進階</option></select></label><label class="field"><span>練習題數</span><select name="count"><option value="3" ${p.count===3?'selected':''}>3 題</option><option value="5" ${p.count===5?'selected':''}>5 題</option></select></label></div><label class="field coding-required-toggle"><span><input type="checkbox" name="requireCoding" ${p.requireCoding?'checked':''}> 必定包含一題程式挑戰</span></label>`}<label class="field" style="margin-top:16px"><span>面試語言</span><select name="interviewLanguage" id="interview-language">${INTERVIEW_LANGUAGE_OPTIONS.map(o=>`<option value="${o.value}" ${langVal===o.value?'selected':''}>${o.label}</option>`).join('')}</select><small>預設中英混合；可隨時切換為純繁中或全程英文。</small></label><label class="field"><span>職缺重點 <span class="optional">選填</span></span><textarea name="jd" maxlength="12000" placeholder="貼上職缺能力要求">${esc(p.jd)}</textarea></label><label class="field"><span>本次加強方向 <span class="optional">選填</span></span><textarea id="focus" name="focus" rows="3" maxlength="2000" placeholder="可從回顧頁待加強清單帶入，或輸入重點主題">${esc(p.focus||'')}</textarea></label></section>
 <section class="panel form-panel"><h2>02 <span class="muted">／</span> 履歷與背景</h2><label class="field"><span>稱呼 <span class="optional">選填</span></span><input name="name" maxlength="50" value="${esc(p.name)}" placeholder="暱稱"></label><div class="field-toolbar"><label for="resume">履歷與專案重點 <span class="muted">（選填）</span></label><button type="button" class="text-button" data-action="sample-resume">帶入範例</button></div><textarea id="resume" name="resume" class="textarea-block" rows="6" maxlength="20000" placeholder="專案經驗、使用技術與負責模組">${esc(p.resume)}</textarea><div class="field" style="margin-top:12px"><input type="file" id="resume-file" accept=".txt,.md,text/plain" aria-label="匯入文字履歷"><small>支援 TXT／Markdown。</small></div></section></div>
 <aside class="panel side-summary"><h2>練習設定</h2><div class="detail-line"><span>出題方式</span><b data-detail="source">${isCustom?`自選 ${pinnedIds.length} 題（依順序）`:'自動抽題'}</b></div><div class="detail-line"><span>面試形式</span><b data-detail="format">程式與文字答辯</b></div><div class="detail-line"><span>語音功能</span><b data-detail="voice">語音對談／文字滑桿</b></div><div class="detail-line"><span>追問上限</span><b>每題 1 次</b></div><div class="note">示範模式在本機運行；AI 模式會將背景與回答送往所選供應商（OpenAI 或 Gemini）。</div><button class="btn primary full" type="submit">進入面試室 ${icon('arrow')}</button></aside></div></form>`;
}

function executionResults(result,testCases=[]){const items=Array.isArray(result?.results)?result.results:[];const passedCount=items.filter(r=>r.passed===true).length;const failedCount=items.filter(r=>r.passed===false).length;const checkedCount=passedCount+failedCount;const isItemError=item=>item.passed===false||(item.passed===null&&Boolean(item.stderr||item.compileOutput||/錯誤|逾時/.test(item.status||'')));const hasError=items.some(isItemError);const verdictClass=checkedCount>0&&failedCount===0?'is-passed':(failedCount>0||hasError)?'is-failed':'is-neutral';const verdictText=checkedCount>0&&failedCount===0?`✓ ${passedCount} / ${checkedCount} 全部通過`:failedCount>0?`✕ ${passedCount} / ${checkedCount} 通過 · ${failedCount} 組未通過`:hasError?'✕ 執行異常':'自訂輸入 · 執行完成';const langText=esc(String(result?.language||'python').toUpperCase());const cardsHTML=items.map((item,i)=>{const failed=isItemError(item),stateClass=item.passed===true?'is-passed':failed?'is-failed':'is-neutral';const badgeText=item.passed===true?'✓ 通過':item.passed===false?`✕ ${item.status&&item.status!=='執行完成'?item.status:'未通過'}`:failed?`✕ ${item.status||'執行異常'}`:(item.status||'已執行');const expected=item.expected??(result?.mode==='test'?(testCases?.[i]?.expected||''):'');const metaParts=[item.time?`${esc(item.time)} 秒`:'',item.memory!==null&&item.memory!==undefined?`${esc(item.memory)} KB`:''].filter(Boolean).join(' · ');const outputHTML=failed&&expected?`<div class="exec-diff-grid"><div class="exec-diff-box is-actual"><span class="exec-field-label">實際輸出</span><pre>${esc(item.stdout||'（沒有輸出）')}</pre></div><div class="exec-diff-box is-expected"><span class="exec-field-label">預期輸出</span><pre>${esc(expected)}</pre></div></div>`:`<div class="exec-output-box"><span class="exec-field-label">標準輸出</span><pre>${esc(item.stdout||'（沒有輸出）')}</pre></div>`;const compileHTML=item.compileOutput?`<div class="exec-error-box"><span class="exec-field-label">編譯訊息</span><pre>${esc(item.compileOutput)}</pre></div>`:'';const errHTML=item.stderr?`<div class="exec-error-box"><span class="exec-field-label">錯誤訊息</span><pre>${esc(item.stderr)}</pre></div>`:'';return `<article class="execution-case ${stateClass}"><div class="exec-case-head"><div class="exec-case-title"><span class="exec-badge ${stateClass}">${esc(badgeText)}</span><b>${i+1}. ${esc(item.label)}</b></div>${metaParts?`<span class="exec-case-meta ${stateClass}">${metaParts}</span>`:''}</div>${compileHTML}${outputHTML}${errHTML}</article>`;}).join('');return `<div class="execution-results"><div class="exec-verdict-banner"><div class="exec-verdict-left"><h3>執行結果</h3><span class="exec-verdict-pill ${verdictClass}">${esc(verdictText)}</span></div><span class="exec-lang-chip">${langText}</span></div><div class="exec-case-list">${cardsHTML}</div></div>`;}
function codingPrompt(q,d,s){const language=d.language||'python',code=d.codes?.[language]??d.code??q.starterCode?.[language]??q.code??'',label={python:'Python 3',c:'C',cpp:'C++'}[language]||'Python 3',latestRun=latestExecutionForLanguage(d.executionHistory,language);return `<div class="coding-layout"><section class="panel coding-problem"><div class="question-index">QUESTION ${String(s.index+1).padStart(2,'0')} / ${String(s.questions.length).padStart(2,'0')} · 線上程式題</div><div class="tag-row"><span class="tag">${esc(q.category)}</span><span class="tag">${esc(q.level)}</span><span class="tag">${esc(label)}</span></div><h2>${esc(q.title)}</h2><p class="question-prompt">${esc(q.prompt)}</p><div class="coding-tests"><div class="section-title"><h3>範例測資</h3><span class="tag">可執行</span></div>${(q.testCases||[]).map((t,i)=>`<div class="test-case"><b>${i+1}. ${esc(t.label)}</b><code>輸入：${esc(t.input)}</code><code>預期輸出：${esc(t.expected)}</code></div>`).join('')||'<p class="feedback-note">尚未提供範例測資。</p>'}</div><div class="question-hint"><button class="text-button" data-action="hint">${icon('info')} ${hintOpen?'收起提示':'需要一點提示？'}</button>${hintOpen?`<p>${esc(q.hint)}</p>`:''}</div></section><section class="panel coding-editor-panel"><div class="code-toolbar coding-editor-toolbar"><label class="language-select-label" for="code-language">語言</label><select id="code-language" aria-label="選擇程式語言" ${s.paused?'disabled':''}><option value="python" ${language==='python'?'selected':''}>Python 3</option><option value="c" ${language==='c'?'selected':''}>C</option><option value="cpp" ${language==='cpp'?'selected':''}>C++</option></select><span class="coding-version-count">已記錄 ${(d.codeChanges||[]).length} 個版本</span><button class="text-button" data-action="reset-code" ${s.paused?'disabled':''}>重設程式</button></div><span id="code-runner-status" class="feedback-note">${language==='python'?'Python 會使用 Pyodide 在瀏覽器執行；首次載入需要網路。':'C/C++ 會使用 WebAssembly 在瀏覽器編譯與執行；首次載入需要下載約 29 MB 編譯器資源。'}</span><label class="sr-only" for="code-editor">${esc(label)} 程式編輯器</label><textarea id="code-editor" class="code-editor coding-editor" aria-label="${esc(label)} 程式編輯器" spellcheck="false" maxlength="20000" ${s.paused?'disabled':''}>${esc(code)}</textarea><p class="save-state">括號與引號會自動補齊；Enter 延續縮排，Tab 插入兩格空白。程式留在此瀏覽器，停止輸入約一秒會記錄一個版本。</p><label class="field run-input-field" for="run-input"><span>自訂標準輸入 <small>執行程式時傳入</small></span><textarea id="run-input" rows="3" maxlength="5000" ${s.paused?'disabled':''}>${esc(d.runInput??q.testCases?.[0]?.input??'')}</textarea></label><div class="toolbar run-toolbar"><button class="btn" data-action="run-code" ${s.paused?'disabled':''}>執行目前輸入</button><button class="btn soft" data-action="test-code" ${s.paused?'disabled':''}>執行全部範例測資</button></div><p class="feedback-note">程式碼不會送到網站後端。每次執行最多 5 秒；範例測資通過不代表通過所有輸入。</p><div id="code-results" aria-live="polite">${latestRun?executionResults(latestRun,q.testCases):''}</div><label class="field coding-reflection" for="coding-reflection"><span>解題思路與複雜度說明</span><textarea id="coding-reflection" rows="4" maxlength="4000" placeholder="說明你的解法、邊界情況、效率與驗證想法……" ${s.paused?'disabled':''}>${esc(d.text)}</textarea></label>${d.followupShown?`<div class="followup coding-followup"><div class="answer-label">一次追問 <span>示範規則產生</span></div><div class="message">${esc(d.followupPrompt)}</div><label class="answer-label" for="followup-answer">補充你的回答</label><textarea id="followup-answer" class="answer-area" style="min-height:100px" maxlength="10000" placeholder="補充時間／空間複雜度、邊界條件或修改想法……" ${s.paused?'disabled':''}>${esc(d.followupText)}</textarea></div>`:''}<div class="coding-submit-row"><span class="feedback-note">提交後會和其他題目一起進入本場回顧。</span><div class="coding-submit-actions">${!d.followupShown?`<button class="btn" data-action="followup" ${s.paused?'disabled':''}>查看示範追問 ${icon('plus')}</button>`:''}<button class="btn primary" data-action="next" ${s.paused?'disabled':''}>${s.index===s.questions.length-1?'完成並查看回顧':'保存並下一題'} ${icon('arrow')}</button></div></div></section></div>`;}
function liveRoom(s){
 const promptText=buildLiveInterviewPrompt({profile:s.profile,questions:s.questions});
 const filledCount=s.questions.filter(q=>{const d=s.drafts?.[q.id];return Boolean(d?.text?.trim()||d?.followupText?.trim());}).length;
 const cardsHTML=s.questions.map((q,i)=>{
  const d=ensureDraft(s.drafts,q.id,q.kind==='coding'?(q.starterCode?.python||''):(q.code||''));
  const filled=Boolean(d.text.trim()||d.followupText.trim());
  return `<article class="live-q-card" data-live-card="${esc(q.id)}"><div class="live-q-head"><div><h3>Q${i+1} ／ ${esc(q.title)}</h3><div class="tag-row"><span class="tag">${esc(q.category)}</span><span class="tag">${esc(q.level)}</span></div></div><span class="tag ${filled?'matched':''}" data-live-status="${esc(q.id)}">${filled?'已填入':'尚未填入'}</span></div><p class="feedback-note">${esc(q.prompt)}</p><div class="live-q-fields"><label class="field"><span>Q${i+1} 主回答內容</span><textarea data-live-qid="${esc(q.id)}" data-live-field="text" rows="3" maxlength="20000" placeholder="解析紀錄包後會自動填入，也可手動補充……" ${s.paused?'disabled':''}>${esc(d.text)}</textarea></label><div class="form-pair"><label class="field"><span>AI 追問內容 <span class="optional">選填</span></span><textarea data-live-qid="${esc(q.id)}" data-live-field="followupPrompt" rows="2" maxlength="4000" placeholder="外部面試官提出的追問……" ${s.paused?'disabled':''}>${esc(d.followupPrompt)}</textarea></label><label class="field"><span>追問回答內容 <span class="optional">選填</span></span><textarea data-live-qid="${esc(q.id)}" data-live-field="followupText" rows="2" maxlength="10000" placeholder="你對追問的補充回答……" ${s.paused?'disabled':''}>${esc(d.followupText)}</textarea></label></div></div></article>`;
 }).join('');
 return `<div class="session-top"><div class="session-title"><h1>Live 外部語音面試室</h1><span class="tag">${esc(s.profile.role)}</span><span class="tag">零語音 API 額度</span></div><div class="session-controls"><span class="timer" id="timer">${duration(s.elapsed||0)}</span><button class="btn small" data-action="pause">${icon(s.paused?'play':'pause')} ${s.paused?'繼續':'暫停'}</button><button class="text-button" data-action="finish-early">結束</button></div></div>
 ${s.paused?'<div class="paused-banner">練習已暫停，計時與編輯已暫停。點「繼續」回到練習。</div>':''}
 <div class="live-room">
  <section class="panel live-step-panel"><div class="section-title"><h2>01 <span class="muted">／</span> 複製指令包，前往 Gemini 或 ChatGPT 語音面試</h2><span class="tag">${s.questions.length} 題 · ${esc(s.profile.difficulty)}</span></div><p class="feedback-note">PrepLab 已將你的職缺重點、履歷、${s.profile.focus?'上次弱點加強方向與':''}本場題目打包成嚴格的面試官角色設定。貼到外部語音聊天室即可自然對談；結束時再貼上「收尾輸出指令」。</p><div class="live-question-chips">${s.profile.focus?'<span class="tag matched">已帶入上次弱點方向</span>':''}${s.questions.map((q,i)=>`<span class="tag">Q${i+1} ${esc(q.title)}</span>`).join('')}</div><div class="toolbar"><button type="button" class="btn primary" data-action="live-copy-prompt">${icon('file')} 複製面試官指令包</button><a class="btn" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">開啟 Gemini ↗</a><a class="btn" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">開啟 ChatGPT ↗</a><button type="button" class="btn soft" data-action="live-copy-finish">複製收尾輸出指令</button></div><details class="live-prompt-preview"><summary>檢視完整指令包內容（${promptText.length} 字）</summary><pre class="live-prompt-box">${esc(promptText)}</pre></details></section>
  <section class="panel live-step-panel"><div class="section-title"><h2>02 <span class="muted">／</span> 貼回外部聊天室輸出的紀錄包</h2><span class="tag" id="live-filled-count">已填入 ${filledCount} / ${s.questions.length} 題</span></div><textarea id="live-raw-pack" class="answer-area" rows="8" maxlength="120000" placeholder="面試結束後，對 Gemini／ChatGPT 送出「收尾輸出指令」，將對方輸出的 === Q1 === 紀錄包整段貼在這裡……" ${s.paused?'disabled':''}>${esc(s.liveRawPack||'')}</textarea><div class="toolbar"><button type="button" class="btn primary" data-action="live-parse-pack" ${s.paused?'disabled':''}>自動解析填入下方各題</button><button type="button" class="text-button" data-action="live-clear-pack" ${s.paused?'disabled':''}>清空貼上欄</button></div></section>
  <section class="panel live-step-panel"><div class="section-title"><h2>03 <span class="muted">／</span> 核對各題回答並進入獨立 AI 引文回顧</h2></div><p class="feedback-note">確認拆分內容沒有遺漏或被外部 AI 潤飾後，點下方按鈕進入回顧頁，使用後端文字 AI 進行逐字引文檢視與弱點追蹤。</p><div class="live-question-cards">${cardsHTML}</div><div class="live-finish-row"><span class="feedback-note">將保存所有已填入的題目與追問紀錄</span><button type="button" class="btn primary" data-action="live-finish" ${s.paused?'disabled':''}>完成並進入 AI 引文回顧 ${icon('arrow')}</button></div></section>
 </div>
 <div class="session-disclaimer">${icon('info')} Live 外部語音模式由你在官方 Gemini／ChatGPT 進行口頭面試，不消耗站內語音額度；回顧頁仍會以獨立文字 AI 進行逐字引文檢視與弱點追蹤。</div>`;
}
function getRoomState(s,q,d){
 const mainAudioKey=`${s.id}:${q.id}:main`,followupAudioKey=`${s.id}:${q.id}:followup`;
 const hasMainAudio=audioURLs.has(mainAudioKey),hasFollowupAudio=audioURLs.has(followupAudioKey);
 const hasLogMain=Array.isArray(d.voiceLog)&&d.voiceLog.some(x=>x.role==='user'&&x.purpose==='main');
 const hasLogFollowup=Array.isArray(d.voiceLog)&&d.voiceLog.some(x=>x.role==='user'&&x.purpose==='followup');
 const mainSubmitted=Boolean(d.textSubmitted||(d.text?.trim()&&(d.followupShown||hasLogMain))||hasMainAudio);
 const followupSubmitted=Boolean(d.followupSubmitted||d.voiceCompleted||(d.followupText?.trim()&&hasLogFollowup)||hasFollowupAudio);
 const round=!mainSubmitted?1:(d.followupShown&&!followupSubmitted?2:3);
 const activeField=editingField||(round===2?'followupText':'text');
 return {mainAudioKey,followupAudioKey,hasMainAudio,hasFollowupAudio,mainSubmitted,followupSubmitted,round,activeField};
}
function defaultRoomMode(s){return (s?.mode==='ai'&&features.isRealtimeReady?.())?'voice':'text';}
function activeRoomMode(s){return roomInputMode==='voice'||roomInputMode==='text'?roomInputMode:defaultRoomMode(s);}
function renderDemoFeed(q,d,s){
 const rs=getRoomState(s,q,d);
 const turns=[];
 turns.push(`<article class="stream-turn is-interviewer"><div class="stream-turn-head"><span class="stream-turn-author">面試官</span><span class="stream-status-pill is-muted">示範模式</span></div><div class="stream-bubble"><p class="stream-bubble-text">請先說明你的思考過程、選擇理由與驗證方式。送出主回答後，系統會自動提出一次追問。</p></div></article>`);
 if(rs.mainSubmitted){
  const hasText=Boolean(d.text?.trim());
  turns.push(`<article class="stream-turn is-candidate" data-turn-field="text"><div class="stream-turn-head"><span>你的主回答 · ${rs.hasMainAudio?'口頭錄音':'文字作答'}</span>${hasText?`<button type="button" class="stream-chip stream-chip-subtle" data-action="edit-turn" data-field="text" ${s.paused?'disabled':''}>${icon('edit')} 編輯</button>`:''}</div><div class="stream-bubble"><p class="stream-bubble-text">${hasText?esc(d.text):'（已錄下口頭回答，可點擊下方重播）'}</p>${rs.hasMainAudio?`<div class="stream-bubble-foot"><span class="stream-bubble-meta">${icon('wave')} <span>已保存本機錄音</span></span><button type="button" class="stream-replay-btn" data-action="voice-replay" data-audio-key="user:${esc(rs.mainAudioKey)}">▶ 重播回答</button></div>`:''}</div></article>`);
 }
 if(d.followupShown&&d.followupPrompt){
  turns.push(`<article class="stream-turn is-interviewer"><div class="stream-turn-head"><span class="stream-turn-author">面試官 · 追問</span><span class="stream-status-pill is-muted">示範規則</span></div><div class="stream-bubble"><p class="stream-bubble-text is-emphasis">${esc(d.followupPrompt)}</p>${!rs.followupSubmitted?`<div class="stream-bubble-foot"><span class="stream-bubble-meta"></span><span class="stream-turn-cue">輪到你回答</span></div>`:''}</div></article>`);
 }
 if(rs.followupSubmitted){
  const hasFText=Boolean(d.followupText?.trim());
  turns.push(`<article class="stream-turn is-candidate" data-turn-field="followupText"><div class="stream-turn-head"><span>你的追問回答 · ${rs.hasFollowupAudio?'口頭錄音':'文字作答'}</span>${hasFText?`<button type="button" class="stream-chip stream-chip-subtle" data-action="edit-turn" data-field="followupText" ${s.paused?'disabled':''}>${icon('edit')} 編輯</button>`:''}</div><div class="stream-bubble"><p class="stream-bubble-text">${hasFText?esc(d.followupText):'（已錄下追問語音回答）'}</p>${rs.hasFollowupAudio?`<div class="stream-bubble-foot"><span class="stream-bubble-meta">${icon('wave')} <span>已保存本機錄音</span></span><button type="button" class="stream-replay-btn" data-action="voice-replay" data-audio-key="user:${esc(rs.followupAudioKey)}">▶ 重播回答</button></div>`:''}</div></article>`);
 }
 return turns.join('');
}
function buildUnifiedDockHTML(s,q,d){
 const rs=getRoomState(s,q,d);
 const mode=activeRoomMode(s);
 const isLast=s.index===s.questions.length-1;
 const nextLabel=isLast?'完成並查看回顧':'下一題';
 const isAi=s.mode==='ai';
 const rtReady=isAi&&features.isRealtimeReady?.();
 const voicePending=isAi&&features.isVoicePending?.();
 const voiceConnected=isAi&&features.isVoiceConnected?.();
 const voiceRecording=isAi&&features.isVoiceRecording?.();
 const localRecording=recorder?.state==='recording';
 const anyRecording=voiceRecording||localRecording;
 const sliderDisabled=Boolean(s.paused||voicePending);
 const sliderHTML=`<div class="mode-slider" role="tablist" aria-label="作答模式切換" data-active="${mode}"><span class="mode-slider-thumb" aria-hidden="true"></span><button type="button" role="tab" aria-selected="${mode==='voice'}" class="mode-slider-btn${mode==='voice'?' is-active':''}" data-action="room-mode" data-mode="voice" ${sliderDisabled?'disabled':''}>${icon('wave')} 語音對談</button><button type="button" role="tab" aria-selected="${mode==='text'}" class="mode-slider-btn${mode==='text'?' is-active':''}" data-action="room-mode" data-mode="text" ${sliderDisabled?'disabled':''}>${icon('keyboard')} 文字回答</button></div>`;
 if(rs.round===3&&!editingField){
  return `<div class="stream-dock-card stream-dock-complete"><div class="stream-complete-row"><span class="stream-completed-pill">✓ 本題兩輪回答已保存</span><button type="button" class="btn primary" data-action="next" ${s.paused?'disabled':''}>${nextLabel} ${icon('arrow')}</button></div></div>`;
 }
 const skipLink=`<button type="button" class="stream-skip-link" data-action="next-skip" ${s.paused||voicePending||anyRecording?'disabled':''}>略過，直接下一題</button>`;
 const roundLabel=editingField?`編輯已送出回答（${editingField==='followupText'?'追問':'主回答'}）`:(rs.round===2?'第 2 輪 · 追問回答':'第 1 輪 · 主回答');
 if(mode==='voice'){
  const draftLen=(roomDraft[rs.activeField]||'').trim().length;
  const draftNotice=draftLen>0?`<p class="mode-draft-notice">你有尚未送出的文字草稿（${draftLen} 字），切回「文字回答」即可繼續編輯或送出。</p>`:'';
  let statusText='準備就緒',primaryBtn='',helperNote='';
  if(rtReady){
   const vs=features.getVoiceStage?.();
   statusText=vs?.statusText||'等待連線';
   if(!voiceConnected){
    primaryBtn=`<button type="button" class="btn primary voice-stage-btn" data-action="voice-connect" ${s.paused?'disabled':''}>${icon('mic')} 開啟即時語音</button>`;
   }else{
    const btnCls=voiceRecording?'btn primary voice-stage-btn is-recording voice-rec-btn recording':'btn primary voice-stage-btn';
    const act=vs?.primaryAction?`data-action="${vs.primaryAction}"`:'';
    const lbl=voiceRecording?'發言完畢，送出回答':(vs?.primaryLabel||'開始口頭回答');
    primaryBtn=`<button type="button" class="${btnCls}" ${act} data-base-label="${esc(lbl)}" ${vs?.primaryDisabled?'disabled':''}>${icon('mic')} <span>${esc(lbl)}</span></button>`;
   }
   helperNote=vs?.hint||'即時語音直連 OpenAI，送出後自動追問。';
  }else{
   statusText=localRecording?'正在收音，請自然回答…':'準備就緒';
   primaryBtn=localRecording
    ? `<button type="button" class="btn primary voice-stage-btn is-recording" data-action="mic" ${s.paused?'disabled':''}>${icon('mic')} <span id="mic-label">發言完畢，送出回答</span></button>`
    : `<button type="button" class="btn primary voice-stage-btn" data-action="mic" ${s.paused?'disabled':''}>${icon('mic')} <span id="mic-label">開始發言</span></button>`;
   helperNote=isAi?'目前僅支援本機錄音與回聽（即時 AI 語音需 OpenAI Key）。':'示範模式為本機錄音回聽（不自動轉逐字稿），結束發言後自動跳出追問。';
  }
  return `<div class="stream-dock-card voice-stage-card"><div class="voice-stage-top">${sliderHTML}<span class="stream-round-pill">${esc(roundLabel)}</span></div>${draftNotice}<div class="voice-stage-center"><div class="voice-stage-status${anyRecording?' is-live':''}"><i></i><span>${esc(statusText)}</span></div><div id="room-waveform" class="live-waveform${anyRecording?' is-live':''}" aria-label="即時麥克風聲紋">${renderWaveformBars(24)}</div><p class="voice-stage-hint">${esc(helperNote)}</p></div><div class="stream-dock-actions">${skipLink}${primaryBtn}</div></div>`;
 }
 const draftVal=roomDraft[rs.activeField]??'';
 const charCount=analyzeAnswer(draftVal,q).wordCount;
 const placeholder=editingField?'修改已送出的文字內容……':(rs.round===2?'針對上方追問補充你的理由、邊界條件或驗證方式……':'輸入你的分析、作法與理由……');
 const submitLabel=editingField?'保存修改':(rs.round===2?'送出回覆':'送出回答');
 const cancelEditBtn=editingField?`<button type="button" class="btn small" data-action="cancel-edit">取消編輯</button>`:'';
 const retryFollowupBtn=(isAi&&rs.mainSubmitted&&!d.followupShown&&!editingField)
  ? `<button type="button" class="btn small soft" data-action="retry-followup" ${s.paused?'disabled':''}>重新產生追問</button>`:'';
 return `<div class="stream-dock-card"><div class="voice-stage-top">${sliderHTML}<span class="stream-round-pill">${esc(roundLabel)}</span></div><div class="stream-composer"><div class="stream-composer-head"><label for="room-draft-input">${esc(roundLabel)}</label><span id="char-count">${charCount} 字元 · Ctrl+Enter 送出</span></div><textarea id="room-draft-input" maxlength="${rs.activeField==='followupText'?10000:20000}" placeholder="${placeholder}" ${s.paused?'disabled':''}>${esc(draftVal)}</textarea></div><div class="stream-dock-actions"><div class="stream-dock-left-links">${cancelEditBtn}${retryFollowupBtn}${editingField?'':skipLink}</div><button type="button" class="btn primary" data-action="send-turn" ${s.paused?'disabled':''}>${submitLabel} ${icon('arrow')}</button></div></div>`;
}
function paintUnifiedDock(opts={}){
 const dock=$('#room-dock'),s=current(),q=question(),d=draft();
 if(!dock||!s||!q||!d||s.mode==='live'||q.kind==='coding')return;
 const activeEl=document.activeElement;
 if(!opts.forceDock&&activeEl&&dock.contains(activeEl)&&activeEl.id==='room-draft-input')return;
 dock.innerHTML=buildUnifiedDockHTML(s,q,d);
 const wfEl=$('#room-waveform');
 if(wfEl){
  waveform.bind(wfEl);
  const liveStream=features.isVoiceRecording?.()?features.getVoiceStream?.():(recorder?.state==='recording'?mediaStream:null);
  if(liveStream&&!waveform.isActive())waveform.start(liveStream,wfEl);
  else if(!liveStream&&waveform.isActive())waveform.stop();
 }else waveform.stop();
}
function buildVideoStageHTML(s){
 const comp=activeCompany()||selectedCompany();
 const avatarConfigured=Boolean(features.isAvatarConfigured?.());
 const avatarStatus=features.getAvatarStatus?.()||'idle';
 const activeAvatar=avatarStatus==='connected'||avatarStatus==='connecting';
 const statusText=avatarStatus==='connecting'?'擬真視訊連線中…':avatarStatus==='connected'?'擬真視訊已連線':avatarStatus==='fallback'?'已自動切回純語音':(avatarConfigured?'待機中 · 連接語音自動啟動':'純語音面試模式');
 const avatarBtnLabel=activeAvatar?'關閉擬真視訊':(avatarConfigured?'啟用擬真視訊':'擬真視訊（未設定）');
 return `<aside class="video-stage-col" aria-label="視訊面試舞台">
  <div class="interviewer-stage${avatarStatus==='connected'?' is-avatar-connected':''}">
   <video id="avatar-video" class="avatar-video" autoplay playsinline></video>
   <audio id="avatar-audio" autoplay hidden></audio>
   <div class="avatar-standby">
    <div class="avatar-ring"><span class="company-mark">${esc(comp.mark)}</span></div>
    <div class="avatar-stage-title">${esc(comp.shortName)} 面試官</div>
    <div id="avatar-ai-meter" class="avatar-ai-meter" aria-label="面試官語音訊號">${renderWaveformBars(16)}</div>
    <span id="avatar-status-pill" class="avatar-status-pill${avatarStatus==='connected'?' is-live':avatarStatus==='fallback'?' is-warn':''}">${esc(statusText)}</span>
   </div>
  </div>
  <div class="video-stage-controls">
   <button type="button" class="btn small${avatarStatus==='connected'?' soft':''}" data-action="toggle-avatar-stream" ${!avatarConfigured?'title="需在後端 .env 設定 SIMLI_API_KEY"':''}>${icon('video')} ${esc(avatarBtnLabel)}</button>
   <button type="button" class="btn small${selfCamStream?' soft':''}" data-action="toggle-self-cam" ${s.paused?'disabled':''}>${icon('video')} ${selfCamStream?'關閉本機鏡頭':'開啟本機鏡頭'}</button>
  </div>
  ${!avatarConfigured?'<p class="video-stage-note">後端尚未設定 <code>SIMLI_API_KEY</code>，目前以純語音／聲紋待機顯示；設定後重啟伺服器即可啟用 Face-Only WebRTC 人像。</p>':''}
  ${selfCamStream?`<div class="self-cam-card"><video id="self-cam-video" autoplay playsinline muted></video><span class="self-cam-caption">僅本機鏡像預覽，不會上傳或分析表情</span></div>`:''}
 </aside>`;
}
function streamRoom(s,q,d){
 const isLast=s.index===s.questions.length-1;
 return `<header class="stream-header"><div class="stream-header-left"><span class="stream-brand"><span class="stream-brand-dot" aria-hidden="true"></span><span>PrepLab</span></span><span class="stream-header-sep" aria-hidden="true">|</span><span class="stream-role-badge">${esc(s.profile.role)}</span></div><div class="stream-header-right"><span class="stream-progress-label">第 ${String(s.index+1).padStart(2,'0')} / ${String(s.questions.length).padStart(2,'0')} 題</span><span class="stream-timer-pill">${icon('clock')}<span id="timer">${duration(s.elapsed||0)}</span></span><button type="button" class="stream-header-btn${videoRoomOpen?' is-active':''}" data-action="toggle-video-room" aria-pressed="${videoRoomOpen}">${icon('video')} ${videoRoomOpen?'收合視訊':'視訊視窗'}</button><button type="button" class="stream-header-btn" data-action="pause">${icon(s.paused?'play':'pause')} ${s.paused?'繼續':'暫停'}</button><button type="button" class="stream-exit-btn" data-action="finish-early">結束</button></div></header>
 <div class="stream-progress" aria-label="目前第 ${s.index+1} 題，共 ${s.questions.length} 題">${s.questions.map((_,i)=>`<span class="${i<s.index?'done':i===s.index?'current':''}"></span>`).join('')}</div>
 ${s.paused?'<div class="paused-banner">練習已暫停，計時與作答已暫停。</div>':''}
 <div class="stream-workspace${videoRoomOpen?' is-split':''}">${videoRoomOpen?buildVideoStageHTML(s):''}<div class="stream-main">
  <section class="stream-question-card"><div class="stream-q-meta"><span class="stream-q-tag">${esc(q.category)} · ${esc(q.level)}</span><button type="button" class="stream-chip${hintOpen?' is-active':''}" data-action="hint" aria-expanded="${hintOpen}">${icon('lightbulb')} ${hintOpen?'收起提示':'提示'}</button></div><h1>${esc(q.title)}</h1><p class="stream-q-prompt">${esc(q.prompt)}</p>${q.code?`<details class="stream-code-details" open><summary>${icon('code')} 參考程式片段（可編輯）</summary><div class="code-box"><div class="code-toolbar"><span>solution.cpp</span><button type="button" class="text-button" style="color:#b3c8ac;font-size:11px" data-action="reset-code" ${s.paused?'disabled':''}>重設</button></div><textarea id="code-editor" class="code-editor" aria-label="程式作答區" spellcheck="false" ${s.paused?'disabled':''}>${esc(d.code)}</textarea></div></details>`:''}${hintOpen?`<div class="stream-hint-panel">${icon('info')}<p>${esc(q.hint)}</p></div>`:''}</section>
  <section id="room-feed" class="stream-feed" aria-label="面試對話流" aria-live="polite">${renderDemoFeed(q,d,s)}</section>
  <footer id="room-dock" class="stream-dock" data-last="${isLast}">${buildUnifiedDockHTML(s,q,d)}</footer>
 </div></div>`;
}
function room(){const s=current();if(!s)return `${heading('','先設定一場練習','設定面試目標後，即可進入面試室。')}<a class="btn primary" href="#setup">開始面試 ${icon('arrow')}</a>`;if(s.mode==='live')return liveRoom(s);const q=question(),d=draft();if(q.kind!=='coding')return streamRoom(s,q,d);return `<div class="session-top"><div class="session-title"><h1>面試練習室</h1><span class="tag">${esc(s.profile.role)}</span></div><div class="session-controls"><span class="timer" id="timer">${duration(s.elapsed||0)}</span><button class="btn small" data-action="pause">${icon(s.paused?'play':'pause')} ${s.paused?'繼續':'暫停'}</button><button class="text-button" data-action="finish-early">結束</button></div></div>
 <div class="session-progress" aria-label="目前第 ${s.index+1} 題，共 ${s.questions.length} 題">${s.questions.map((_,i)=>`<span class="${i<s.index?'done':i===s.index?'current':''}"></span>`).join('')}</div>
 ${s.paused?'<div class="paused-banner">練習已暫停，計時與作答已暫停。點「繼續」回到練習。</div>':''}
  ${codingPrompt(q,d,s)}<div class="session-disclaimer">${icon('info')} 程式會在瀏覽器中執行；版本紀錄與回顧採規則分析，不代表 AI 評分。</div>`;}

function historyTable(sessions){return `<div class="table-wrap"><table><thead><tr><th>練習目標</th><th>完成時間</th><th>作答</th><th>重答</th><th style="text-align:right">操作</th></tr></thead><tbody>${sessions.map(s=>{const m=summarizeSession(s),aiLabel=({gemini:'Gemini 面試',openai:'OpenAI 面試'})[s.planMeta?.provider||s.profile?.aiProvider]||'AI 面試',modeLabel=s.mode==='ai'?aiLabel:s.mode==='live'?'Live 外部語音':'示範練習';const cid=s.companyId||'mediatek';const compLabel=s.companyName||(cid==='mediatek'?'MediaTek 聯發科技':getCompanyLabel(cid,state.customCompanies).replace(/ 專屬$/,''));return `<tr><td>${esc(s.profile.role)}<span class="cell-sub">${esc(compLabel)} · ${modeLabel}</span></td><td>${formatDate(s.finishedAt)}</td><td>${m.answered} / ${m.total} 題</td><td>${m.retakes} 次</td><td><div class="row-actions"><button class="text-button" data-action="report" data-id="${esc(s.id)}">查看回顧 ${icon('arrow')}</button><button class="icon-button" data-action="delete-session" data-id="${esc(s.id)}" aria-label="刪除此場練習">${icon('trash')}</button></div></td></tr>`;}).join('')}</tbody></table></div>`;}
function history(){
 const active=activeCompany();
 const scope=active&&historyScope==='current'?'current':'all';
 const filteredHistory=scope==='current'?state.history.filter(s=>(s.companyId||'mediatek')===active.id):state.history;
 const stats=computeCrossSessionStats(filteredHistory);
 const scopeBar=active&&state.history.length?`<div class="history-scope-bar" role="group" aria-label="篩選公司紀錄"><button type="button" class="question-filter-button${scope==='all'?' is-active':''}" data-action="history-scope" data-scope="all">全部公司（${state.history.length}）</button><button type="button" class="question-filter-button${scope==='current'?' is-active':''}" data-action="history-scope" data-scope="current">僅 ${esc(active.shortName)}（${state.history.filter(s=>(s.companyId||'mediatek')===active.id).length}）</button></div>`:'';
 const trackerHTML=filteredHistory.length?`<div class="metrics">${stat('已完成場次',stats.sessions,'場','check')}${stat('累積作答',stats.totalAnswered,'題','code')}${stat('程式測資通過',stats.codingPassRate!==null?`${stats.codingCasesPassed}/${stats.codingCasesTotal}`:'—',stats.codingPassRate!==null?`（${stats.codingPassRate}%）`:'','play')}${stat('完成重答',stats.totalRetakes,'次','repeat')}</div>${stats.topWeaknesses.length?`<section class="panel weakness-panel"><div class="section-title"><h2>跨場次高頻待加強項目</h2><button type="button" class="btn small soft" data-action="practice-top-weaknesses">針對高頻弱點再練一場</button></div><div class="weakness-list">${stats.topWeaknesses.map(w=>`<div class="weakness-row"><div class="weakness-head"><b>${esc(w.point)}</b><span class="tag">${w.count} 次</span></div><div class="weakness-bar"><span style="width:${Math.min(100,Math.round((w.count/stats.topWeaknesses[0].count)*100))}%"></span></div>${w.suggestion?`<p class="feedback-note">${esc(w.suggestion)}</p>`:''}</div>`).join('')}</div></section>`:''}`:'';
 return `${heading('','練習紀錄','',`<a href="#setup" class="btn primary">新增練習 ${icon('plus')}</a>`)}${scopeBar}${trackerHTML}${filteredHistory.length?historyTable(filteredHistory):`<div class="empty-large">${icon('clock')}<h2>${scope==='current'&&state.history.length?`「${esc(active.shortName)}」尚無練習紀錄`:'尚無練習紀錄'}</h2><a class="btn primary" href="#setup">開始練習 ${icon('arrow')}</a></div>`}`;
}
function originalAnswer(a){return [a?.text,a?.followupText?'追問補充：'+a.followupText:''].filter(Boolean).join('\n\n');}
function selectedReport(){return state.history.find(s=>s.id===reportId)||state.history[0];}
function renderDiffLines(before,after){
 const diff=computeLineDiff(before,after);
 return diff.map(line=>{const cls=line.type==='add'?'diff-add':line.type==='remove'?'diff-rem':'diff-same';const prefix=line.type==='add'?'+ ':line.type==='remove'?'- ':'  ';return `<div class="diff-line ${cls}">${esc(prefix+line.text)}</div>`;}).join('');
}
function codingReplay(q,a,language){
 const items=(a?.codeChanges||[]).filter(c=>(c.language||'cpp')===language);
 if(!items.length)return '';
 const initial=q.starterCode?.[language]||starterForLanguage(q,language);
 const versions=[initial,...applyCodePatches(initial,items)];
 const timestamps=[0,...items.map(c=>c.at||0)];
 const executions=(a?.executionHistory||[]).filter(r=>(r.language||'python')===language);
 const key=`${q.id}:${language}`;
 replayCache.set(key,{versions,timestamps,executions,language});
 const maxIdx=versions.length-1;
 const markerHTML=executions.map(run=>{const passed=(run.results||[]).filter(r=>r.passed===true).length,total=(run.results||[]).filter(r=>typeof r.passed==='boolean').length;const status=total>0?(passed===total?'passed':'failed'):'ran';const label=total>0?`${passed}/${total} 通過`:'執行';return `<span class="replay-event ${status}" title="${duration(run.at||0)} 執行紀錄">${duration(run.at||0)} · ${label}</span>`;}).join('');
 return `<div class="replay-player" data-replay-key="${esc(key)}"><div class="replay-head"><div class="replay-controls"><button type="button" class="btn small" data-action="replay-prev" data-replay-key="${esc(key)}" aria-label="上一版">◀</button><button type="button" class="btn small primary" data-action="replay-play" data-replay-key="${esc(key)}">▶ 播放</button><button type="button" class="btn small" data-action="replay-next" data-replay-key="${esc(key)}" aria-label="下一版">▶|</button></div><span class="replay-meta" data-replay-meta="${esc(key)}">版本 ${maxIdx} / ${maxIdx} · ${duration(timestamps[maxIdx])}</span></div><input type="range" class="replay-slider" min="0" max="${maxIdx}" value="${maxIdx}" data-replay-slider="${esc(key)}" aria-label="程式版本時間軸">${markerHTML?`<div class="replay-events">${markerHTML}</div>`:''}<div class="replay-diff" data-replay-view="${esc(key)}">${renderDiffLines(maxIdx>0?versions[maxIdx-1]:versions[0],versions[maxIdx])}</div></div>`;
}
function speechMetricsBlock(a){
 const raw=originalAnswer(a);if(!raw.trim())return '';
 const m=analyzeSpeechMetrics(raw,a?.recordingDurationSec);
 if(!m.totalUnits)return '';
 const fillerChips=m.fillers.map(f=>`<span class="tag">${esc(f.phrase)} ×${f.count}</span>`).join(' ');
 return `<div class="speech-metrics"><div class="speech-metrics-row">${m.rate!==null?`<span class="speech-stat"><b>${m.rate}</b> ${esc(m.rateUnit)}${m.rateHint?` · ${esc(m.rateHint)}`:''}</span>`:`<span class="speech-stat"><b>${m.englishWords}</b> 英文字 / <b>${m.cjkChars}</b> 中文字</span>`}<span class="speech-stat">贅詞 <b>${m.totalFillers}</b> 次${m.fillerRatio?`（${m.fillerRatio}%）`:''}</span>${fillerChips}</div>${m.totalFillers>0?`<details class="filler-preview"><summary>檢視贅詞標記</summary><div class="quote">${highlightFillersHtml(raw,esc)}</div></details>`:''}</div>`;
}
function codingTimeline(q,changes){return ['python','c','cpp'].map(language=>{const items=changes.filter(change=>(change.language||'cpp')===language);if(!items.length)return '';const label={python:'Python',c:'C',cpp:'C++'}[language];return `<h5>${label} · ${items.length} 個版本</h5>${codingReplay(q,{codeChanges:changes,executionHistory:[]},language)}`;}).join('');}
function codingReview(q,a,index){const language=a?.language||'python',code=a?.codes?.[language]??a?.code??q.starterCode?.[language]??q.code,changes=a?.codeChanges||[],analysis=analyzeCodingSolution(code,changes.filter(change=>(change.language||'cpp')===language),originalAnswer(a),q),executions=a?.executionHistory||[],comparison=a?.retakeText?compareAnswers(originalAnswer(a),a.retakeText,{...q,checks:q.reasoningChecks||[]}):null;const replayHTML=['python','c','cpp'].map(lang=>{const hasLang=changes.some(c=>(c.language||'cpp')===lang);if(!hasLang)return '';return `<h5>${{python:'Python',c:'C',cpp:'C++'}[lang]} 版本回放</h5>${codingReplay(q,a,lang)}`;}).join('');return `<section class="panel report-card" data-qid="${esc(q.id)}"><div class="report-card-head"><h3><span class="muted">${String(index+1).padStart(2,'0')} ／</span> ${esc(q.title)} <span class="tag">程式挑戰</span><span class="tag">${language.toUpperCase()}</span></h3>${a?`<button class="btn small soft" data-action="retake" data-id="${esc(q.id)}">${icon('repeat')} ${a.retakeText?'更新重答':'再回答一次'}</button>`:'<span class="tag">本次未作答</span>'}</div><p class="feedback-note">${esc(q.prompt)}</p>${a?.codeChangesTruncated?'<p class="feedback-note">版本紀錄已達容量上限，部分變化未保存。</p>':''}<h4>解題歷程回放 · ${changes.length} 個版本</h4>${replayHTML||'<div class="empty-row">沒有記錄到程式版本變化。</div>'}${executions.length?`<div class="divider"></div><h4>執行紀錄 · ${executions.length} 次</h4>${executions.map((run,i)=>`<details class="execution-case"><summary>${i+1}. ${run.mode==='test'?'執行全部範例':'自訂輸入'} · ${String(run.language||'python').toUpperCase()} · ${duration(run.at||0)}</summary>${run.results.map(item=>`<p><b>${esc(item.label)}</b> · ${item.passed===true?'通過':item.passed===false?'未通過':esc(item.status)}</p>${item.compileOutput?`<pre>${esc(item.compileOutput)}</pre>`:''}<pre>${esc(item.stdout||'（沒有輸出）')}</pre>${item.stderr?`<pre>${esc(item.stderr)}</pre>`:''}`).join('')}</details>`).join('')}`:''}<div class="divider"></div><h4>解題思路</h4><div class="quote" data-evidence-source="text">${esc(a?.text||'尚未填寫解題思路。')}</div>${a?.followupText?`<p class="compare-label" style="margin-top:12px">追問回答${a.followupPrompt?` · ${esc(a.followupPrompt)}`:''}</p><div class="quote" data-evidence-source="followupText">${esc(a.followupText)}</div>`:''}${speechMetricsBlock(a)}<div class="feedback-list">${analysis.reasoningChecks.map(check=>`<span class="feedback-item ${check.matched?'matched':''}">${check.matched?'✓':'○'} ${esc(check.label)}</span>`).join('')}</div><div class="divider"></div><h4>${language.toUpperCase()} 最終程式 · ${analysis.codeLines} 行</h4><pre class="code-snapshot" data-evidence-source="code">${esc(code||'尚未編寫程式。')}</pre><div class="coding-feedback-grid"><article><h4>完成度線索</h4><p>${executions.length?(executions.flatMap(run=>run.results||[]).filter(item=>item.passed===true).length?'至少一組範例測資通過':'尚未通過範例測資'):'尚未執行範例測資'}；${analysis.placeholders?'仍有範例占位內容':'未偵測到常見範例占位內容'}。</p></article><article><h4>程式效率</h4><p>${executions.flatMap(run=>run.results||[]).filter(item=>item.time).length?'已記錄執行時間與記憶體資訊。':'尚無執行時間數據。'} ${analysis.nestedLoop?'靜態偵測到巢狀迴圈。':'未偵測到明顯巢狀迴圈。'}</p></article><article><h4>精簡度線索</h4><p>${analysis.duplicateCount?`${analysis.duplicateCount} 行完全重複`:'無完全重複行'}。</p></article></div>${comparison?`<div class="divider"></div><div class="section-title"><h3>重答前後比較</h3><span class="tag">相同題目</span></div><div class="compare-grid"><div><p class="compare-label">第一次 · ${comparison.before.wordCount} 字元</p><div class="quote">${esc(originalAnswer(a))}</div></div><div><p class="compare-label">重答後 · ${comparison.after.wordCount} 字元</p><div class="quote">${esc(a.retakeText)}</div></div></div><p class="feedback-note">${comparison.newlyMentioned.length?'重答新增提及：'+comparison.newlyMentioned.map(esc).join('、')+'。':'未偵測到新增預設關鍵詞。'}</p>${a.retakeCode&&a.retakeCode!==code?`<details><summary>重答後程式（${language.toUpperCase()}）</summary><pre class="code-snapshot">${esc(a.retakeCode)}</pre></details>`:''}`:''}</section>`;}
function report(){const s=selectedReport();if(!s)return history();replayCache.clear();stopAllReplays();const m=summarizeSession(s);const showGlossary=(s.profile?.interviewLanguage||'bilingual')!=='zh';return `${heading('','練習回顧',esc(s.profile.role)+' · '+(s.mode==='live'?'Live 外部語音 · ':'')+({en:'English',zh:'繁體中文',bilingual:'中英混合'}[s.profile?.interviewLanguage]||'中英混合')+' · '+formatDate(s.finishedAt),`<button class="btn" data-action="export-report">${icon('download')} 匯出回顧</button>`)}<div class="metrics">${stat('作答',`${m.answered}/${m.total}`,'題','check')}${stat('回答字元',m.totalChars,'字元','file')}${stat('重答',m.retakes,'次','repeat')}</div><div class="note">字詞標記為規則式提示；AI 回饋的每段引文均經後端核對出自回答原文。</div><div class="section-title"><h2>逐題回顧</h2><a href="#setup" class="text-button">再練習一場 ${icon('arrow')}</a></div>${s.questions.map((q,i)=>{const a=s.answers.find(a=>a.questionId===q.id);if(q.kind==='coding')return codingReview(q,a,i);const result=analyzeAnswer(originalAnswer(a),q);const comparison=a?.retakeText?compareAnswers(originalAnswer(a),a.retakeText,q):null;return `<section class="panel report-card" data-qid="${esc(q.id)}"><div class="report-card-head"><h3><span class="muted">${String(i+1).padStart(2,'0')} ／</span> ${esc(q.title)}</h3>${a?`<button class="btn small soft" data-action="retake" data-id="${esc(q.id)}">${icon('repeat')} ${a.retakeText?'更新重答':'再回答一次'}</button>`:'<span class="tag">本次未作答</span>'}</div><p class="feedback-note">${esc(q.prompt)}</p><div class="quote" data-evidence-source="text">${esc(a?.text||'尚無文字回答紀錄。')}</div>${a?.followupText?`<p class="compare-label" style="margin-top:12px">追問回答</p><div class="quote" data-evidence-source="followupText">${esc(a.followupText)}</div>`:''}${speechMetricsBlock(a)}${a?.code?`<details><summary>保存的程式</summary><pre class="code-snapshot" data-evidence-source="code">${esc(a.code)}</pre></details>`:''}${a?`<div class="feedback-list">${result.checks.map(c=>`<span class="feedback-item ${c.matched?'matched':''}">${c.matched?'✓':'○'} ${esc(c.label)}</span>`).join('')}</div>`:''}${comparison?`<div class="divider"></div><div class="section-title"><h3>重答前後比較</h3><span class="tag">相同題目</span></div><div class="compare-grid"><div><p class="compare-label">第一次 · ${comparison.before.wordCount} 字元</p><div class="quote">${esc(originalAnswer(a))}</div></div><div><p class="compare-label">重答後 · ${comparison.after.wordCount} 字元</p><div class="quote">${esc(a.retakeText)}</div></div></div><p class="feedback-note">${comparison.newlyMentioned.length?'重答新增提及：'+comparison.newlyMentioned.map(esc).join('、')+'。':'未偵測到新增預設關鍵詞。'}</p>${a.retakeCode&&a.retakeCode!==a.code?`<details><summary>重答後程式</summary><pre class="code-snapshot">${esc(a.retakeCode)}</pre></details>`:''}`:''}</section>`;}).join('')}${showGlossary?`<div class="report-english-link"><a class="btn small soft" href="#english">${icon('wave')} 前往英文練習（IPA 與短句跟讀） ${icon('arrow')}</a></div>`:''}`;}

function hasCodeContext(q){return Boolean(q.code||q.starterCode?.python||q.starterCode?.c||q.starterCode?.cpp);}
function questionTypeLabel(q){return q.kind==='coding'?'線上程式挑戰':q.kind==='code-review'?'程式閱讀／分析':'一般問答';}
function visibleQuestions(){const companyId=selectedCompany().id;let items=state.questions.map((q,index)=>({q,index}));items=items.filter(({q})=>questionMatchesCompany(q,companyId,questionView.scope||'every')&&(questionView.kind==='all'||q.kind===questionView.kind)&&(questionView.level==='all'||q.level===questionView.level)&&(questionView.context==='all'||(questionView.context==='yes')===hasCodeContext(q))&&(questionView.coding==='all'||(questionView.coding==='yes')===(q.kind==='coding')));const order=(a,b)=>a.index-b.index;if(questionView.sort==='level-asc')items.sort((a,b)=>(a.q.level==='基礎'?0:1)-(b.q.level==='基礎'?0:1)||order(a,b));else if(questionView.sort==='level-desc')items.sort((a,b)=>(a.q.level==='進階'?0:1)-(b.q.level==='進階'?0:1)||order(a,b));else if(questionView.sort==='context-yes')items.sort((a,b)=>Number(hasCodeContext(b.q))-Number(hasCodeContext(a.q))||order(a,b));else if(questionView.sort==='context-no')items.sort((a,b)=>Number(hasCodeContext(a.q))-Number(hasCodeContext(b.q))||order(a,b));return items.map(({q})=>q);}
function questionRows(){const companyId=selectedCompany().id,items=visibleQuestions(),pinned=companyPinnedIds();return items.length?items.map((q)=>{const isPinned=pinned.includes(q.id);return `<article class="question-row" data-action="preview-question" data-id="${esc(q.id)}" tabindex="0" aria-label="預覽題目：${esc(q.title)}"><span class="num">${String(state.questions.indexOf(q)+1).padStart(2,'0')}</span><div class="question-row-content"><button class="question-title" data-action="preview-question" data-id="${esc(q.id)}">${esc(q.title)}</button><p>${esc(q.prompt)}</p><div class="question-meta"><span class="tag${companyTagClass(q.companyId,companyId)}">${esc(getCompanyLabel(q.companyId,state.customCompanies))}</span><span class="tag">${esc(q.category)}</span><span class="tag">${esc(q.level)}</span><span class="tag">${questionTypeLabel(q)}</span></div></div><button type="button" class="btn small${isPinned?' soft':''}" data-action="toggle-pin-question" data-id="${esc(q.id)}">${isPinned?'✓ 已選待練':'＋ 待練'}</button><button class="btn small" data-action="edit-question" data-id="${esc(q.id)}">${icon('edit')} 編輯</button><button class="icon-button" data-action="delete-question" data-id="${esc(q.id)}" aria-label="刪除題目 ${esc(q.title)}">${icon('trash')}</button></article>`;}).join(''):'<div class="empty-row">沒有符合條件的題目，請調整篩選條件。</div>';}
function questions(){const company=selectedCompany(),v=questionView,pinnedIds=companyPinnedIds(company.id),totalCount=state.questions.length,hasOther=state.questions.some(q=>questionMatchesCompany(q,company.id,'other'));const scopeOpts=[['every','全部題庫'],['company',`僅 ${company.shortName}`],['common','通用題庫'],...(hasOther?[['other','其他公司']]:[])];const pinnedBanner=pinnedIds.length?`<div class="pinned-bar"><span>已自選 <b>${pinnedIds.length} / ${MAX_PINNED_QUESTIONS}</b> 題待練（可於開始面試頁調整順序）</span><div class="toolbar"><button type="button" class="btn small" data-action="clear-pinned-questions">清空</button><button type="button" class="btn small primary" data-action="start-pinned-setup">用這些題目開始面試 ${icon('arrow')}</button></div></div>`:'';const filterButtons=(name,selected,options)=>options.map(([value,label])=>`<button type="button" class="question-filter-button${selected===value?' is-active':''}" data-action="question-filter" data-filter="${name}" data-value="${value}" aria-pressed="${selected===value}">${label}</button>`).join('');return `${heading('','題目管理',`${esc(company.name)}（自動抽題僅用本公司＋通用題庫；也可瀏覽或自選其他公司題目，共 ${totalCount} 題）。`,`<div class="header-actions"><button type="button" class="btn" data-action="open-module-prompt" data-module="questions">外部 LLM 輔助</button><button class="btn" data-action="export-questions">${icon('download')} 匯出</button><button class="btn primary" data-action="new-question">${icon('plus')} 新增題目</button></div>`)}${pinnedBanner}<div class="section-title"><h2>題庫 <small id="question-count">${visibleQuestions().length} / ${totalCount} 題</small></h2><div class="toolbar"><button class="text-button" data-action="import-questions">${icon('upload')} 匯入 JSON</button><button class="text-button" data-action="restore-questions">恢復範例</button></div></div><section class="panel question-filter-panel" aria-label="題庫篩選與排序"><div class="question-filter-grid"><div class="question-filter-group" role="group" aria-label="適用範圍"><span class="question-filter-label">適用範圍</span><div class="question-filter-options">${filterButtons('scope',v.scope||'every',scopeOpts)}</div></div><div class="question-filter-group" role="group" aria-label="題型"><span class="question-filter-label">題型</span><div class="question-filter-options">${filterButtons('kind',v.kind,[['all','全部'],['discussion','一般問答'],['code-review','程式閱讀／分析'],['coding','線上程式挑戰']])}</div></div><div class="question-filter-group" role="group" aria-label="難度"><span class="question-filter-label">難度</span><div class="question-filter-options">${filterButtons('level',v.level,[['all','全部'],['基礎','基礎'],['進階','進階']])}</div></div><label>排列方式<select data-question-filter="sort"><option value="default" ${v.sort==='default'?'selected':''}>題庫原順序</option><option value="level-asc" ${v.sort==='level-asc'?'selected':''}>基礎排在前面</option><option value="level-desc" ${v.sort==='level-desc'?'selected':''}>進階排在前面</option><option value="context-yes" ${v.sort==='context-yes'?'selected':''}>含程式情境排在前面</option><option value="context-no" ${v.sort==='context-no'?'selected':''}>沒有程式情境排在前面</option></select></label><button class="btn small question-clear" data-action="clear-question-filters">清除條件</button></div></section><div class="question-list" id="question-list">${questionRows()}</div><input type="file" id="question-file" accept=".json,application/json" hidden>`;}
function previewQuestion(id){const q=state.questions.find(item=>item.id===id);if(!q)return;const codeHTML=q.kind==='coding'?[['python','Python 3'],['c','C'],['cpp','C++']].map(([lang,label])=>{const src=q.starterCode?.[lang]||(lang==='python'?q.code:'')||'';return `<details class="preview-lang" ${lang==='python'?'open':''}><summary>${label}</summary>${src?`<pre class="code-snapshot question-preview-code">${esc(src)}</pre>`:'<p class="feedback-note">尚未設定此語言起始程式。</p>'}</details>`;}).join(''):(q.code?`<pre class="code-snapshot question-preview-code">${esc(q.code)}</pre>`:'<p class="feedback-note">此題沒有程式碼。</p>');modal('題目預覽',`<div class="dialog-body question-preview"><h3>${esc(q.title)}</h3><div class="question-meta"><span class="tag">${esc(q.category)}</span><span class="tag">${esc(q.level)}</span><span class="tag">${questionTypeLabel(q)}</span>${hasCodeContext(q)?'<span class="tag">含程式情境</span>':''}</div><h4>題幹</h4><div class="quote question-preview-prompt">${esc(q.prompt)}</div><h4>程式碼</h4>${codeHTML}${q.kind==='coding'&&(q.testCases||[]).length?`<h4>範例測資</h4><div class="question-preview-tests">${q.testCases.map((test,index)=>`<div class="test-case"><b>${index+1}. ${esc(test.label)}</b><code>輸入：${esc(test.input)}</code><code>預期輸出：${esc(test.expected)}</code></div>`).join('')}</div>`:''}</div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">關閉</button><button class="btn primary" data-action="edit-question" data-id="${esc(q.id)}">編輯題目</button></div>`);}

function editQuestion(id){const q=state.questions.find(q=>q.id===id)||{id:'',companyId:selectedCompany().id,kind:'discussion',title:'',category:'自訂情境',level:'基礎',prompt:'',code:'',starterCode:{python:'',c:'',cpp:''},followup:'你會如何驗證這個做法？',hint:'試著補充具體作法、選擇理由與驗證方式。',checks:[],testCases:[],reasoningChecks:[]};const isCoding=q.kind==='coding';const companyOpts=[['common','通用題庫'],...getAvailableCompanies(state.customCompanies).map(c=>[c.id,`${c.name} 專屬`])].map(([val,lbl])=>`<option value="${esc(val)}" ${(q.companyId||'common')===val?'selected':''}>${esc(lbl)}</option>`).join('');modal(q.id?'編輯練習題目':'新增練習題目',`<form id="question-form" data-id="${esc(q.id)}"><div class="dialog-body"><label class="field"><span>題目名稱</span><input name="title" required maxlength="100" value="${esc(q.title)}"></label><div class="form-pair"><label class="field"><span>適用公司／題庫</span><select name="companyId">${companyOpts}</select></label><label class="field"><span>分類</span><input name="category" required maxlength="50" value="${esc(q.category)}"></label></div><div class="form-pair"><label class="field"><span>難度</span><select name="level"><option ${q.level==='基礎'?'selected':''}>基礎</option><option ${q.level==='進階'?'selected':''}>進階</option></select></label><label class="field"><span>題目類型</span><select name="kind"><option value="discussion" ${(q.kind||'discussion')==='discussion'?'selected':''}>一般問答</option><option value="code-review" ${q.kind==='code-review'?'selected':''}>程式閱讀／分析</option><option value="coding" ${isCoding?'selected':''}>線上程式挑戰</option></select></label></div><label class="field"><span>面試題目</span><textarea name="prompt" maxlength="10000" required>${esc(q.prompt)}</textarea></label><div class="non-coding-code-field" ${isCoding?'hidden':''}><label class="field"><span>程式片段或參考程式碼</span><textarea name="code" maxlength="30000" spellcheck="false" style="font-family:var(--mono)">${esc(q.code)}</textarea></label></div><div class="coding-only-fields" ${isCoding?'':'hidden'}><label class="field"><span>Python 3 起始程式</span><textarea name="starterPython" rows="5" maxlength="30000" spellcheck="false" style="font-family:var(--mono)">${esc(q.starterCode?.python||(isCoding?q.code:'')||'')}</textarea></label><label class="field"><span>C 起始程式</span><textarea name="starterC" rows="5" maxlength="30000" spellcheck="false" style="font-family:var(--mono)">${esc(q.starterCode?.c||'')}</textarea></label><label class="field"><span>C++ 起始程式</span><textarea name="starterCpp" rows="5" maxlength="30000" spellcheck="false" style="font-family:var(--mono)">${esc(q.starterCode?.cpp||'')}</textarea></label><label class="field"><span>程式挑戰範例測資（最多 10 組 JSON）</span><textarea name="testCases" rows="3" placeholder='[{"label":"一般情況","input":"values = [2, 7]","expected":"[0, 1]"}]'>${esc(JSON.stringify(q.testCases||[]))}</textarea></label><label class="field"><span>程式挑戰思路檢查（JSON 陣列）</span><textarea name="reasoningChecks" rows="3" placeholder='[{"label":"複雜度","keywords":["時間複雜度","O(n)"]}]'>${esc(JSON.stringify(q.reasoningChecks||[]))}</textarea></label></div><label class="field"><span>示範追問</span><input name="followup" required maxlength="1000" value="${esc(q.followup)}"></label><label class="field"><span>提示與回顧重點</span><textarea name="hint" required maxlength="3000">${esc(q.hint)}</textarea></label><label class="field"><span>字詞提示規則 <span class="optional">選填，不代表技術評分</span></span><textarea name="checks" rows="3" placeholder="驗證方法 | 測試,驗證\n邊界情況 | 空陣列,邊界">${esc(q.checks.map(c=>`${c.label} | ${c.keywords.join(',')}`).join('\n'))}</textarea><small>每行：顯示名稱 | 關鍵詞,關鍵詞。只用於示範回顧的字面提及標記。</small></label></div><div class="dialog-actions"><button type="button" class="btn" data-action="close-dialog">取消</button><button class="btn primary" type="submit">保存題目 ${icon('check')}</button></div></form>`);}
function editRetake(qid){const s=selectedReport(),q=s.questions.find(q=>q.id===qid),a=s.answers.find(a=>a.questionId===qid);if(!a)return;const language=a.language||'python',currentCode=q.kind==='coding'?(a.codes?.[language]??a.code??q.starterCode?.[language]??q.code):(a.code||q.code);modal('再回答一次',`<form id="retake-form" data-id="${esc(qid)}"><div class="dialog-body"><h3>${esc(q.title)}</h3><div class="note">${esc(q.hint)}</div><p class="compare-label">第一次的回答（含追問）</p><div class="quote">${esc(originalAnswer(a)||'未輸入文字回答')}</div><label class="field" style="margin-top:20px"><span>這一次，你會怎麼說？</span><textarea name="retakeText" required maxlength="20000" style="min-height:160px" placeholder="補充你的理由、方法或驗證方式……">${esc(a.retakeText||'')}</textarea></label>${currentCode?`<label class="field"><span>程式修改${q.kind==='coding'?`（${language.toUpperCase()}）`:''} <span class="optional">不執行</span></span><textarea name="retakeCode" maxlength="30000" spellcheck="false" style="font-family:var(--mono)">${esc(a.retakeCode||currentCode)}</textarea></label>`:''}</div><div class="dialog-actions"><button type="button" class="btn" data-action="close-dialog">取消</button><button type="submit" class="btn primary">保存並比較 ${icon('arrow')}</button></div></form>`);}
function download(text,name,type='text/plain;charset=utf-8'){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);toast('已準備下載檔案');}
function exportReport(){const s=selectedReport();if(!s)return;const digest=collectImprovementDigest(s);let out=`# PrepLab 練習回顧\n\n目標：${s.profile.role}\n時間：${formatDate(s.finishedAt)}\n\n此回顧包含已保存的作答與程式執行紀錄；範例測資結果不代表通過所有輸入，也不是錄取判斷。\n`;if(digest.items.length)out+=`\n## 本場待加強重點清單\n\n`+digest.items.map(item=>`- 第 ${item.questionIndex} 題《${item.title}》· ${item.point}：${item.suggestion}\n`).join('');for(const q of s.questions){const a=s.answers.find(a=>a.questionId===q.id),fence=q.kind==='coding'?(a?.language||'python'):'cpp';out+=`\n## ${q.title}\n\n${q.prompt}\n\n回答：\n${a?.text||'未作答'}\n`;if(a?.code)out+=`\n程式：\n\n\`\`\`${fence}\n${a.code}\n\`\`\`\n`;if(a?.codeChanges?.length)out+='\n### 程式版本軌跡\n'+a.codeChanges.map((change,i)=>`- 版本 ${i+1}（${duration(change.at)}）：新增 ${change.insert.length}、刪除 ${change.deleteCount} 字元\n`).join('');if(a?.executionHistory?.length)out+='\n### 程式執行紀錄\n'+a.executionHistory.map((run,i)=>{const modeLabel=run.mode==='test'?'執行全部範例':'自訂輸入',langLabel=String(run.language||'python').toUpperCase();const cases=(run.results||[]).map(item=>{const statusLabel=item.passed===true?'通過':item.passed===false?'未通過':(item.status||'已執行');const timeLabel=item.time?`（${item.time} 秒）`:'';const blocks=[item.compileOutput?`編譯：\n${item.compileOutput}`:'',item.stdout?`輸出：\n${item.stdout}`:'',item.stderr?`錯誤：\n${item.stderr}`:''].filter(Boolean).join('\n');return `  - ${item.label}：${statusLabel}${timeLabel}${blocks?`\n${blocks.split('\n').map(l=>'    '+l).join('\n')}`:''}`;}).join('\n');return `- 第 ${i+1} 次（${modeLabel} · ${langLabel} · ${duration(run.at||0)}）\n${cases}\n`;}).join('');if(a?.followupText)out+=`\n追問：${a.followupPrompt||q.followup}\n\n補充：${a.followupText}\n`;if(a?.retakeText)out+=`\n重答：\n${a.retakeText}\n`;if(a?.retakeCode)out+=`\n重答程式：\n\n\`\`\`${fence}\n${a.retakeCode}\n\`\`\`\n`;if(a?.aiFeedback)out+=`\n### AI 回饋\n\n${a.aiFeedback.data.summary}\n`+a.aiFeedback.data.strengths.map(x=>`- ${x.point}${x.evidence?.trim()?`；依據：${x.evidence}`:''}\n`).join('')+a.aiFeedback.data.improvements.map(x=>`- ${x.point}${x.evidence?.trim()?`；依據：${x.evidence}`:''}；建議：${x.suggestion}\n`).join('')+`\n未評估：${a.aiFeedback.data.unassessed.join('、')}\n模型：${a.aiFeedback.meta.provider?a.aiFeedback.meta.provider+' / ':''}${a.aiFeedback.meta.model}\n`;if(a?.aiComparison)out+=`\n### AI 重答比較\n${a.aiComparison.data.summary}\n`+a.aiComparison.data.changes.map(x=>`- ${x.point}：${x.before} → ${x.after}\n`).join('')+`\n仍可補充：${a.aiComparison.data.remaining.join('、')}\n`;out+=`\n回顧提示：${q.hint}\n`;}download(out,`PrepLab-${s.finishedAt.slice(0,10)}.md`,'text/markdown;charset=utf-8');}
let codeCaptureTimer=null;
function captureCodeChange(){const s=current(),q=question();if(!s||q?.kind!=='coding')return;const d=draft(),language=d.language||'python';d.codeChanges??=[];d.codes??={};d.lastCodeCheckpointByLanguage??={};clearTimeout(codeCaptureTimer);codeCaptureTimer=null;const initial=q.starterCode?.[language]||starterForLanguage(q,language);const previous=d.lastCodeCheckpointByLanguage[language]??initial;const patch=makeCodePatch(previous,d.code,s.elapsed||0);const used=d.codeChanges.reduce((sum,item)=>sum+item.insert.length+32,0);if(patch&&d.codeChanges.length<codeChangeLimit()&&used+patch.insert.length+32<=codeChangeSizeLimit())d.codeChanges.push({...patch,language});else if(patch)d.codeChangesTruncated=true;d.lastCodeCheckpointByLanguage[language]=d.code;d.codes[language]=d.code;save();const count=$('.coding-version-count');if(count)count.textContent=`已記錄 ${d.codeChanges.length} 個版本${d.codeChangesTruncated?'（已達上限）':''}`;}
function scheduleCodeChange(){clearTimeout(codeCaptureTimer);codeCaptureTimer=setTimeout(captureCodeChange,1000);}
function recordAnswer(){const s=current(),q=question(),d=draft();if(!s||!q)return;if(q.kind==='coding')captureCodeChange();const existing=s.answers.find(a=>a.questionId===q.id);const hasContent=q.kind==='coding'?(d.text.trim()||d.followupText.trim()||codingModified(q,d)):(d.text.trim()||d.followupText.trim()||d.code.trim()!==(q.code||'').trim());if(!hasContent)return;const {lastCodeCheckpoint,lastCodeCheckpointByLanguage,...storedDraft}=d;delete d.lastCodeCheckpoint;delete d.lastCodeCheckpointByLanguage;const a={questionId:q.id,...storedDraft};if(existing)Object.assign(existing,a);else s.answers.push(a);}
async function executeDraftCode(mode){const s=current(),q=question(),d=draft();if(!s||!q||q.kind!=='coding'||s.paused)return;const cases=mode==='run'?[{label:'自訂輸入',input:d.runInput||'',expected:''}]:q.testCases||[];if(!cases.length){toast('這題沒有範例測資。');return;}const sessionId=s.id,questionId=q.id,language=d.language||'python',sourceCode=d.codes?.[d.language]??d.code,target=$('#code-results');if(language!=='python'){const buttons=document.querySelectorAll('[data-action="run-code"],[data-action="test-code"]'),status=$('#code-runner-status');buttons.forEach(button=>button.disabled=true);if(status)status.textContent='正在載入 C/C++ WebAssembly 編譯器…';try{const results=await executeWasmCode(language,sourceCode,cases,{onProgress:(stage,download,index,total)=>{if(status)status.textContent=download?`${stage} ${Math.round(download.got/1048576)} / ${Math.max(1,Math.round(download.total/1048576))} MB`:`${stage}（測資 ${index+1}/${total}）`;}});if(current()?.id!==sessionId||question()?.id!==questionId)return;d.executionHistory??=[];d.executionHistory.push({mode,language,at:current().elapsed||0,results});d.executionHistory=d.executionHistory.slice(-8);save();if(target)target.innerHTML=executionResults({mode,language,results},q.testCases);}finally{buttons.forEach(button=>button.disabled=!!current()?.paused);}return;}const buttons=document.querySelectorAll('[data-action="run-code"],[data-action="test-code"]'),frame=document.createElement('iframe'),nonce=crypto.randomUUID().replace(/-/g,'');frame.hidden=true;frame.title='Python 程式執行環境';frame.setAttribute('sandbox','allow-scripts');const policy=`default-src 'none'; script-src 'nonce-${nonce}' https://cdn.jsdelivr.net 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net; worker-src blob:; style-src 'unsafe-inline'`;frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}"><script nonce="${nonce}">const workerCode=\`importScripts('https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.js');const ready=loadPyodide().then(runtime=>{postMessage({type:'ready',version:runtime.version});return runtime});onmessage=async({data})=>{if(data?.type!=='run')return;let stdout='',stderr='';try{const pyodide=await ready,bytes=new TextEncoder().encode(String(data.input??''));let offset=0;pyodide.setStdin({read(buffer){const count=Math.min(buffer.length,bytes.length-offset);if(count<=0)return 0;buffer.set(bytes.subarray(offset,offset+count));offset+=count;return count}});pyodide.setStdout({batched:chunk=>{stdout=(stdout+chunk+String.fromCharCode(10)).slice(0,12000)}});pyodide.setStderr({batched:chunk=>{stderr=(stderr+chunk+String.fromCharCode(10)).slice(0,12000)}});pyodide.globals.set('__preplab_source',String(data.sourceCode??''));const started=performance.now();await pyodide.runPythonAsync('exec(compile(__preplab_source, "<answer.py>", "exec"), {"__name__": "__main__"})');const expected=String(data.expected??'').replace(/\\\\r\\\\n/g,'\\\\n').trimEnd(),actual=stdout.replace(/\\\\r\\\\n/g,'\\\\n').trimEnd();postMessage({id:data.id,stdout,stderr,status:'執行完成',time:((performance.now()-started)/1000).toFixed(3),passed:expected?actual===expected:null})}catch(error){postMessage({id:data.id,stdout,stderr:(stderr+(error?.message||String(error))).slice(0,12000),status:'執行錯誤',time:null,passed:data.expected?false:null})}};\`;const blobUrl=URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'})),runner=new Worker(blobUrl);URL.revokeObjectURL(blobUrl);runner.onmessage=event=>parent.postMessage(event.data,'*');runner.onerror=event=>parent.postMessage({type:'runner-error',message:event.message},'*');addEventListener('message',event=>{if(event.source===parent&&event.data?.type==='run')runner.postMessage(event.data)});</script>`;buttons.forEach(button=>button.disabled=true);if(target)target.innerHTML='<p class="feedback-note">首次載入 Python 執行環境可能需要一些時間……</p>';await features.task(async()=>{try{const results=await new Promise((resolve,reject)=>{let index=0;const output=[];let timer=setTimeout(()=>{output.push({label:'Python 執行環境',passed:null,status:'執行環境逾時',stdout:'',stderr:'Python 執行環境載入逾時，請檢查網路後重試。',compileOutput:'',time:null,memory:null});cleanup();resolve(output);},30000);const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',onMessage);};const next=()=>{if(index>=cases.length){cleanup();resolve(output);return;}const item=cases[index];timer=setTimeout(()=>{output.push({label:item.label||'測資',passed:item.expected?false:null,status:'逾時停止',stdout:'',stderr:'程式執行超過 5 秒，已停止。',compileOutput:'',time:null,memory:null});cleanup();resolve(output);},5000);frame.contentWindow.postMessage({type:'run',id:index,sourceCode,input:item.input,expected:item.expected},'*');};const onMessage=event=>{if(event.source!==frame.contentWindow)return;const data=event.data;if(data?.type==='ready'){clearTimeout(timer);next();return;}if(data?.type==='runner-error'){output.push({label:cases[index]?.label||'Python 執行環境',passed:cases[index]?.expected?false:null,status:'執行環境錯誤',stdout:'',stderr:'無法載入 Python 執行環境：'+String(data.message||'未知錯誤'),compileOutput:'',time:null,memory:null});cleanup();resolve(output);return;}if(data?.id!==index)return;clearTimeout(timer);const item=cases[index];output.push({label:item.label||'測資',passed:data.passed,status:data.status,stdout:String(data.stdout||'').slice(0,800),expected:String(item.expected||'').slice(0,800),stderr:String(data.stderr||'').slice(0,800),compileOutput:'',time:data.time,memory:null});index++;next();};window.addEventListener('message',onMessage);document.body.append(frame);});if(current()?.id!==sessionId||question()?.id!==questionId)return;d.language='python';d.executionHistory??=[];d.executionHistory.push({mode,language:'python',at:current().elapsed||0,results});d.executionHistory=d.executionHistory.slice(-8);save();const output=$('#code-results');if(output)output.innerHTML=executionResults({mode,language:'python',results},q.testCases);}finally{frame.remove();buttons.forEach(button=>button.disabled=!!current()?.paused);}});}
async function copyText(str,okMessage){try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(str);}else{const el=document.createElement('textarea');el.value=str;el.setAttribute('readonly','');el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();document.execCommand('copy');el.remove();}toast(okMessage);}catch{toast('瀏覽器拒絕自動複製，請展開下方指令包手動選取複製。',{tone:'error',duration:7000});}}
function commitLiveDrafts(s){let count=0;for(const q of s.questions){const d=s.drafts?.[q.id];if(!d)continue;const hasContent=Boolean(d.text?.trim()||d.followupText?.trim()||d.followupPrompt?.trim());if(!hasContent)continue;count++;const existing=s.answers.find(a=>a.questionId===q.id);const a={questionId:q.id,text:d.text||'',code:d.code||'',...(q.kind==='coding'?{language:d.language||'python'}:{}),followupText:d.followupText||'',followupShown:Boolean(d.followupPrompt?.trim()||d.followupText?.trim()),followupPrompt:d.followupPrompt||''};if(existing)Object.assign(existing,a);else s.answers.push(a);}return count;}
async function finishSession(){await features.disconnect();await stopMic();stopSelfCam();videoRoomOpen=false;const s=current();if(!s)return;if(s.mode==='live')commitLiveDrafts(s);else recordAnswer();s.finishedAt=new Date().toISOString();s.paused=false;state.history.unshift(structuredClone(s));reportId=s.id;state.active=null;save();closeDialog();go('report');}
async function toggleMic(){if(recorder?.state==='recording'){const dur=Math.round((Date.now()-recordStarted)/1000);const s=current(),q=question(),d=draft();const rs=getRoomState(s,q,d);if(d&&dur>0){d.recordingDurationSec=(d.recordingDurationSec||0)+dur;save();}await stopMic();if(s&&q&&d&&q.kind!=='coding'){if(rs.round===1){d.textSubmitted=true;if(s.mode==='demo'){d.followupShown=true;d.followupPrompt=analyzeAnswer(d.text,q).followup;}else if(s.mode==='ai'){save();render();await features.requestAutoFollowup(s,q,d);return;}}else if(rs.round===2){d.followupSubmitted=true;}save();render();}return;}if(micPending)return;if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('此瀏覽器不支援錄音，請切到「文字回答」。');return;}micPending=true;const key=audioKey(),s0=current(),q0=question(),d0=draft(),rs0=getRoomState(s0,q0,d0),slot=(rs0.round===2)?'followup':'main',recKey=`${s0.id}:${q0.id}:${slot}`;try{mediaStream=await navigator.mediaDevices.getUserMedia({audio:true});if(location.hash!=='#room'||audioKey()!==key||current()?.paused){mediaStream.getTracks().forEach(t=>t.stop());mediaStream=null;return;}const chunks=[];const r=new MediaRecorder(mediaStream);let settleRecording;recordingDone=new Promise(resolve=>{settleRecording=resolve;});recorder=r;recordStarted=Date.now();r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};r.onstop=async()=>{try{waveform.stop();const old=audioURLs.get(recKey);if(old)URL.revokeObjectURL(old);if(chunks.length){const blob=new Blob(chunks,{type:r.mimeType});audioURLs.set(recKey,URL.createObjectURL(blob));await features.saveAudio(blob,{sessionId:s0.id,questionId:q0.id,slot});}if(recorder===r)recorder=null;if(location.hash==='#room'&&audioKey()===key)render();}finally{settleRecording();}};r.start();render();const wfEl=$('#room-waveform');if(wfEl)waveform.start(mediaStream,wfEl);}catch{toast('未取得麥克風權限。可切換至「文字回答」繼續。');mediaStream?.getTracks().forEach(t=>t.stop());mediaStream=null;}finally{micPending=false;}}

function render(){
 const raw=location.hash.slice(1)||'dashboard';
 let view=raw;
 if(raw==='guide'){view='company';companyTab='process';window.history.replaceState(null,'','#company/process');}
 else if(raw==='company'||raw.startsWith('company/')){const sub=raw.split('/')[1]||'process';view='company';companyTab=['process','research','checklist','sources'].includes(sub)?sub:'process';}
 if(!['dashboard','companies','company','english','setup','room','history','report','questions'].includes(view))view='dashboard';
 if(!activeCompany()&&['company','english','setup','questions'].includes(view)){
  view='companies';
  window.history.replaceState(null,'','#companies');
  toast('請先選擇目標公司');
 }
 syncCompanyShell();
 const companyTabLabels={process:'流程須知',research:'面經搜尋',checklist:'行前清單',sources:'公開來源'};
 const labels={dashboard:'總覽',companies:'目標公司',company:`公司準備 · ${companyTabLabels[companyTab]||'流程須知'}`,english:'英文練習',setup:'開始面試',room:'面試練習室',history:'練習紀錄',report:'練習回顧',questions:'題目管理'};
 $('#page-name').textContent=labels[view];
 document.title=`${labels[view]} · PrepLab`;
 document.body.classList.toggle('is-room-focus',view==='room'&&Boolean(current())&&current().mode!=='live'&&question()?.kind!=='coding');
 document.body.classList.toggle('is-room-video',view==='room'&&Boolean(current())&&current().mode!=='live'&&question()?.kind!=='coding'&&videoRoomOpen);
 document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===view||(view==='report'&&a.dataset.nav==='history');a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const renderers={dashboard,companies:companiesView,company:()=>companyHub(companyTab),english,setup,room,history,report,questions};
 $('#main').innerHTML=renderers[view]();
 features.afterRender();
 syncSelfCamElement();
 features.syncAvatarBindings?.();
}
window.addEventListener('hashchange',()=>{if(location.hash!=='#room'){stopMic();stopSelfCam();videoRoomOpen=false;roomInputMode=null;roomDraft={text:'',followupText:''};}hintOpen=false;composerOpen=null;editingField=null;glossaryFilter='';render();window.scrollTo(0,0);$('#main').focus({preventScroll:true});});
document.addEventListener('change',e=>{if(e.target.id==='ac-provider'){addCompanyCtx.aiProvider=e.target.value||'auto';addCompanyCtx.aiModel='auto';const modelSel=$('#ac-model');if(modelSel)modelSel.innerHTML=buildAddCompanyModelOptions(addCompanyCtx.aiProvider,'auto');return;}if(e.target.id==='ac-model'){addCompanyCtx.aiModel=e.target.value||'auto';return;}if(e.target.id==='target-interview-date'){setCompanyTargetDate(e.target.value||'');save();render();return;}if(e.target.matches('[data-guide-check]')){const company=selectedCompany(),cid=company.id,bucket=ensureCompanyBucket(state,cid);bucket.checklist[e.target.dataset.guideCheck]=e.target.checked;state.guideChecklist??={};state.guideChecklist[cid]={...bucket.checklist};save();e.target.closest('.guide-check-item')?.classList.toggle('is-done',e.target.checked);const p=computeChecklistProgress(company,bucket.checklist);const label=$('#guide-check-label'),bar=$('#guide-check-bar');if(label)label.textContent=`已完成 ${p.done} / ${p.total}（${p.percent}%）`;if(bar)bar.style.width=`${p.percent}%`;const tab=document.querySelector('.company-tab[href="#company/checklist"]');if(tab)tab.textContent=`行前清單 (${p.done}/${p.total})`;return;}if(e.target.matches('#question-form select[name="kind"]')){const form=e.target.closest('form'),isCoding=e.target.value==='coding';form?.querySelector('.coding-only-fields')?.toggleAttribute('hidden',!isCoding);form?.querySelector('.non-coding-code-field')?.toggleAttribute('hidden',isCoding);return;}if(e.target.matches('[data-question-filter]')){questionView[e.target.dataset.questionFilter]=e.target.value;const totalCount=state.questions.length;$('#question-list').innerHTML=questionRows();$('#question-count').textContent=`${visibleQuestions().length} / ${totalCount} 題`;return;}if(e.target.id==='code-language'&&current()&&question()?.kind==='coding'){captureCodeChange();const d=draft();d.codes[d.language]=d.code;d.language=e.target.value;d.code=d.codes[d.language]||question().starterCode?.[d.language]||starterForLanguage(question(),d.language);d.codes[d.language]=d.code;save();render();}});
function paintReplayFrame(key,idx){
 const data=replayCache.get(key);if(!data)return;
 const clamped=Math.max(0,Math.min(data.versions.length-1,Number(idx)||0));
 const slider=document.querySelector(`[data-replay-slider="${CSS.escape(key)}"]`);if(slider)slider.value=String(clamped);
 const meta=document.querySelector(`[data-replay-meta="${CSS.escape(key)}"]`);if(meta)meta.textContent=`版本 ${clamped} / ${data.versions.length-1} · ${duration(data.timestamps[clamped]||0)}`;
 const view=document.querySelector(`[data-replay-view="${CSS.escape(key)}"]`);if(view)view.innerHTML=renderDiffLines(clamped>0?data.versions[clamped-1]:data.versions[0],data.versions[clamped]);
}
document.addEventListener('input',e=>{if(['ac-ext-name','ac-ext-role','ac-ext-notes'].includes(e.target.id)){addCompanyCtx.name=$('#ac-ext-name')?.value??addCompanyCtx.name;addCompanyCtx.role=$('#ac-ext-role')?.value??addCompanyCtx.role;addCompanyCtx.notes=$('#ac-ext-notes')?.value??addCompanyCtx.notes;const pre=$('#external-pack-preview');if(pre)pre.textContent=buildCompanyPackPrompt({companyName:addCompanyCtx.name||'目標公司',role:addCompanyCtx.role||'軟體工程師',notes:addCompanyCtx.notes||'',questionCount:5});return;}if(['ac-name','ac-role','ac-notes','ac-man-name'].includes(e.target.id)){if(e.target.id==='ac-name'||e.target.id==='ac-man-name')addCompanyCtx.name=e.target.value;if(e.target.id==='ac-role')addCompanyCtx.role=e.target.value;if(e.target.id==='ac-notes')addCompanyCtx.notes=e.target.value;return;}const rk=e.target.dataset?.replaySlider;if(rk){paintReplayFrame(rk,e.target.value);return;}if(e.target.id==='company-search'){companySearchFilter=e.target.value;const grid=$('#company-portfolio-grid');if(grid)grid.innerHTML=companyCardsHTML(companySearchFilter);return;}if(e.target.id==='setup-picker-search'){setupPickerFilter=e.target.value;const list=$('#setup-pick-list');if(list)list.innerHTML=renderSetupPickerOptions(selectedCompany());return;}if(e.target.id==='glossary-search'){glossaryFilter=e.target.value;const kw=glossaryFilter.trim().toLowerCase();const matched=TECH_GLOSSARY.filter(item=>!kw||item.term.toLowerCase().includes(kw)||item.zh.toLowerCase().includes(kw)||item.note.toLowerCase().includes(kw)).length;const grid=$('#glossary-grid');if(grid)grid.innerHTML=glossaryCardsHTML(glossaryFilter);const cnt=$('#glossary-count');if(cnt)cnt.textContent=kw?`${matched} / ${TECH_GLOSSARY.length} 詞`:`${TECH_GLOSSARY.length} 詞`;return;}if(e.target.id==='english-research-query'){englishQueryDraft[selectedCompany().id]=e.target.value;return;}if(e.target.id==='guide-research-query'){guideQueryDraft[selectedCompany().id]=e.target.value;return;}const s=current();if(s?.mode==='live'){if(e.target.id==='live-raw-pack'){s.liveRawPack=e.target.value;save();return;}const qid=e.target.dataset?.liveQid,field=e.target.dataset?.liveField;if(qid&&['text','followupPrompt','followupText'].includes(field)){const q=s.questions.find(item=>item.id===qid);if(!q)return;const d=ensureDraft(s.drafts,qid,q.kind==='coding'?(q.starterCode?.python||''):(q.code||''));d[field]=e.target.value;if(field==='followupPrompt'||field==='followupText')d.followupShown=Boolean(d.followupPrompt?.trim()||d.followupText?.trim());const filled=Boolean(d.text.trim()||d.followupText.trim());const statusEl=document.querySelector(`[data-live-status="${CSS.escape(qid)}"]`);if(statusEl){statusEl.textContent=filled?'已填入':'尚未填入';statusEl.classList.toggle('matched',filled);}const countEl=$('#live-filled-count');if(countEl){const totalFilled=s.questions.filter(item=>{const itemDraft=s.drafts?.[item.id];return Boolean(itemDraft?.text?.trim()||itemDraft?.followupText?.trim());}).length;countEl.textContent=`已填入 ${totalFilled} / ${s.questions.length} 題`;}save();return;}}if(s&&e.target.id==='room-draft-input'){const q=question(),d=draft(),rs=getRoomState(s,q,d);roomDraft[rs.activeField]=e.target.value;const cc=$('#char-count');if(cc)cc.textContent=`${analyzeAnswer(e.target.value,q).wordCount} 字元 · Ctrl+Enter 送出`;return;}if(s&&['code-editor','coding-reflection','run-input'].includes(e.target.id)){const d=draft(),q=question();const field={'code-editor':'code','coding-reflection':'text','run-input':'runInput'}[e.target.id];d[field]=e.target.value;if(e.target.id==='code-editor'&&q?.kind==='coding'){d.codes??={};d.codes[d.language||'python']=e.target.value;scheduleCodeChange();}save();}});
document.addEventListener('keydown',e=>{
 if(e.target.id==='room-draft-input'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();document.querySelector('[data-action="send-turn"]')?.click();return;}
 const previewRow=e.target.closest?.('.question-row[data-action="preview-question"]');if(previewRow&&e.target===previewRow&&['Enter',' '].includes(e.key)){e.preventDefault();previewQuestion(previewRow.dataset.id);return;}
 const t=e.target;if(t.id!=='code-editor'||t.disabled)return;
 let key=e.key;
 const shiftedPhysical={Digit9:'(',Digit0:')',BracketLeft:'{',BracketRight:'}',Quote:'"'},plainPhysical={BracketLeft:'[',BracketRight:']',Quote:"'"};
 if(e.shiftKey&&shiftedPhysical[e.code])key=shiftedPhysical[e.code];else if(plainPhysical[e.code])key=plainPhysical[e.code];
 const value=t.value,start=t.selectionStart,end=t.selectionEnd,selected=value.slice(start,end);
 const input=()=>t.dispatchEvent(new Event('input',{bubbles:true}));
 const replace=(from,to,text,caret=from+text.length)=>{t.value=value.slice(0,from)+text+value.slice(to);t.selectionStart=t.selectionEnd=caret;input();};
 if(key==='Tab'){
  e.preventDefault();
  if(start===end){replace(start,end,'  ',start+2);return;}
  const lineStart=value.lastIndexOf('\n',start-1)+1,lineEnd=value.indexOf('\n',end),stop=lineEnd<0?value.length:lineEnd;
  const block=value.slice(lineStart,stop),indented=block.split('\n').map(line=>'  '+line).join('\n'),lineCount=(block.match(/\n/g)||[]).length+1;
  t.value=value.slice(0,lineStart)+indented+value.slice(stop);t.selectionStart=start+2;t.selectionEnd=end+lineCount*2;input();return;
 }
 if(key==='Backspace'&&start===end&&start>0){const closers={'(':')','[':']','{':'}','"':'"',"'":"'"};if(closers[value[start-1]]===value[start]){e.preventDefault();replace(start-1,start+1,'',start-1);return;}}
 const pairs={'(':')','[':']','{':'}','"':'"',"'":"'"};
 if(start===end&&[')',']','}','"',"'"].includes(key)&&value[start]===key){e.preventDefault();t.selectionStart=t.selectionEnd=start+1;return;}
 if(pairs[key]){
  if((key==='"'||key==="'")&&start>0){let slashes=0;for(let i=start-1;i>=0&&value[i]==='\\';i--)slashes++;if(slashes%2)return;}
  e.preventDefault();
  if(selected){const wrapped=key+selected+pairs[key];replace(start,end,wrapped,start+1);t.selectionEnd=start+1+selected.length;return;}
  if(value[start]===pairs[key]){replace(start,end,key,start+1);return;}
  replace(start,end,key+pairs[key],start+1);return;
 }
 if(key==='Enter'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  const lineStart=value.lastIndexOf('\n',start-1)+1,line=value.slice(lineStart,start),indent=(line.match(/^\s*/)||[''])[0];
  if(value[start-1]==='{'&&value[start]==='}'){
   e.preventDefault();const inner=indent+'  ',insert='\n'+inner+'\n'+indent;replace(start,end,insert,start+1+inner.length);return;
  }
  if(indent){e.preventDefault();replace(start,end,'\n'+indent,start+1+indent.length);}
 }
});

document.addEventListener('click',async e=>{if(e.target.closest('.skip')){e.preventDefault();$('#main').focus();return;}const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action,id=b.dataset.id;
 if(action==='close-dialog'){closeDialog();return;}
 if(action==='dismiss-toast'){clearTimeout(toastTimer);hideToast($('#toast'));return;}
 if(action==='live-copy-prompt'){const s=current();if(!s)return;await copyText(buildLiveInterviewPrompt({profile:s.profile,questions:s.questions}),'已複製面試官指令包！貼到 Gemini 或 ChatGPT 即可開始語音面試。');return;}
 if(action==='live-copy-finish'){await copyText(LIVE_EXPORT_TRIGGER_TEXT,'已複製收尾輸出指令！聊完後貼給對方即可產生標準紀錄包。');return;}
 if(action==='live-clear-pack'){const s=current();if(!s||s.paused)return;s.liveRawPack='';save();render();return;}
 if(action==='live-parse-pack'){const s=current();if(!s||s.paused)return;const raw=$('#live-raw-pack')?.value??s.liveRawPack??'';s.liveRawPack=raw;const res=parseLiveTranscriptPack(raw,s.questions);if(!res.matchedSections){save();toast('未偵測到 === Q1 === 分段標記；請先對外部聊天室送出「收尾輸出指令」，或直接於下方各題手動貼上。',{tone:'error',duration:9000});return;}for(const entry of res.entries){if(!entry.hasContent&&!entry.followupPrompt)continue;const q=s.questions.find(item=>item.id===entry.questionId);if(!q)continue;const d=ensureDraft(s.drafts,q.id,q.kind==='coding'?(q.starterCode?.python||''):(q.code||''));if(entry.text)d.text=entry.text;if(entry.followupPrompt)d.followupPrompt=entry.followupPrompt;if(entry.followupText)d.followupText=entry.followupText;d.followupShown=Boolean(d.followupPrompt?.trim()||d.followupText?.trim());}save();render();toast(`已成功解析並填入 ${res.parsedCount} / ${res.total} 題，請核對後點「完成並進入 AI 引文回顧」。`);return;}
 if(action==='live-finish'){const s=current();if(!s||s.paused)return;if(!commitLiveDrafts(s)){toast('請先貼上並解析紀錄包，或在下方至少填寫一題回答內容。');return;}await finishSession();return;}
 if(action==='tour'){modal('一場練習，三個步驟',`<div class="dialog-body"><div class="step-row"><span class="step-number">01</span><div><h3>設定背景</h3><p>選擇題數與難度，填入履歷和職缺重點。</p></div></div><div class="step-row"><span class="step-number">02</span><div><h3>進入面試室</h3><p>閱讀程式、輸入回答，或錄下口頭說明供自己回聽。</p></div></div><div class="step-row"><span class="step-number">03</span><div><h3>回顧與重答</h3><p>保留第一次的回答，再嘗試補充理由與驗證方式。</p></div></div><div class="note">設定頁可選示範或 AI 面試。AI 模式需管理者設定金鑰，即時語音需 OpenAI 金鑰與麥克風權限。</div></div>`,`<div class="dialog-actions"><button class="btn primary" data-action="tour-start">開始設定 ${icon('arrow')}</button></div>`);return;}
 if(action==='tour-start'){closeDialog();go('setup');return;}
 if(action==='open-companies'){go('companies');return;}
 if(action==='history-scope'){historyScope=b.dataset.scope==='current'?'current':'all';render();return;}
 if(action==='open-add-company'){
  pendingCompanyDraft=null;
  const health=features.getHealth?.();
  const defaultTab=(!health||health.configured)?'ai':'external';
  openAddCompanyModal({
   tab:b.dataset.tab||defaultTab,
   presetId:b.dataset.presetId??'',
   name:b.dataset.presetName??'',
   role:b.dataset.presetRole??'',
   notes:'',
   shortName:'',
   jd:'',
   aiProvider:state.profile?.aiProvider||'auto',
   aiModel:state.profile?.aiModel||'auto',
  });
  return;
 }
 if(action==='add-company-tab'){openAddCompanyModal({tab:b.dataset.tab||'ai'});return;}
 if(action==='copy-company-pack-prompt'){
  const promptText=buildCompanyPackPrompt({companyName:$('#ac-ext-name')?.value||addCompanyCtx.name||'目標公司',role:$('#ac-ext-role')?.value||addCompanyCtx.role||'軟體工程師',notes:$('#ac-ext-notes')?.value||addCompanyCtx.notes||'',questionCount:5});
  await copyText(promptText,'已複製整包生成指令！貼到 ChatGPT／Gemini／Claude 執行後再貼回 JSON。');
  return;
 }
 if(action==='parse-external-company'){
  const raw=$('#external-company-json')?.value||'';
  try{
   const existingIds=getAvailableCompanies(state.customCompanies).map(c=>c.id);
   const parsed=parseCompanyPackResponse(raw,{fallbackName:$('#ac-ext-name')?.value||addCompanyCtx.name,fallbackRole:$('#ac-ext-role')?.value||addCompanyCtx.role,preferredId:addCompanyCtx.presetId,existingIds,existingQuestionIds:state.questions.map(q=>q.id)});
   openCompanyPreviewModal({company:parsed.company,questions:parsed.questions,research:null});
  }catch(err){toast(err.message||'JSON 解析失敗，請確認格式。',{tone:'error',duration:8000});}
  return;
 }
 if(action==='confirm-import-company'){
  if(!pendingCompanyDraft){closeDialog();return;}
  const {company,questions,research}=pendingCompanyDraft;
  const existingCustomIdx=(state.customCompanies||[]).findIndex(c=>c.id===company.id);
  if(existingCustomIdx<0&&(state.customCompanies||[]).length>=MAX_CUSTOM_COMPANIES){
   toast(`自訂公司上限為 ${MAX_CUSTOM_COMPANIES} 家，請先刪除不需要的公司。`,{tone:'error'});return;
  }
  const checkedIndices=[...dialog.querySelectorAll('[data-preview-q]:checked')].map(el=>Number(el.dataset.previewQ));
  const pickedQuestions=checkedIndices.map(i=>questions[i]).filter(Boolean);
  const room=Math.max(0,100-state.questions.length);
  const toAdd=pickedQuestions.slice(0,room);
  for(const q of toAdd){validateQuestion(q);}
  state.customCompanies=Array.isArray(state.customCompanies)?state.customCompanies:[];
  if(existingCustomIdx>=0)state.customCompanies[existingCustomIdx]=company;
  else state.customCompanies.push(company);
  if(toAdd.length)state.questions.push(...toAdd);
  const bucket=ensureCompanyBucket(state,company.id);
  if(research){bucket.guideResearch=research;state.guideResearch??={};state.guideResearch[company.id]=research;}
  if(activeCompany()&&activeCompany().id!==company.id)syncProfileToBucket();
  state.selectedCompany=company.id;
  loadCompanyIntoProfile(company);
  pendingCompanyDraft=null;guideStep=1;questionView.scope='every';setupPickerScope='every';
  save();closeDialog();go('company/process');
  toast(`已建立「${company.name}」並加入 ${toAdd.length} 題專屬題目`);
  return;
 }
 if(action==='delete-custom-company'){
  const target=(state.customCompanies||[]).find(c=>c.id===id);
  if(!target)return;
  const exCount=state.questions.filter(q=>q.companyId===target.id).length;
  modal(`刪除「${esc(target.name)}」？`,`<div class="dialog-body"><p class="muted">將移除此公司的準備流程、清單與設定。<b>通用題庫與所有歷史練習紀錄都會完整保留。</b></p>${exCount?`<div class="journey-reset-options"><label class="journey-reset-item"><input type="checkbox" id="del-company-questions" checked><span><b>同時刪除該公司的 ${exCount} 題專屬題目</b><small>取消勾選則會保留這些題目在題庫中</small></span></label></div>`:''}</div>`,`<div class="dialog-actions"><button type="button" class="btn" data-action="close-dialog">取消</button><button type="button" class="btn danger" data-action="confirm-delete-custom-company" data-id="${esc(target.id)}">確認刪除</button></div>`);
  return;
 }
 if(action==='confirm-delete-custom-company'){
  const target=(state.customCompanies||[]).find(c=>c.id===id);if(!target){closeDialog();return;}
  const delQuestions=Boolean($('#del-company-questions')?.checked);
  state.customCompanies=state.customCompanies.filter(c=>c.id!==id);
  if(state.companyData)delete state.companyData[id];
  if(state.guideChecklist)delete state.guideChecklist[id];
  if(state.guideResearch)delete state.guideResearch[id];
  if(state.englishResearch)delete state.englishResearch[id];
  if(delQuestions)state.questions=state.questions.filter(q=>q.companyId!==id);
  if(state.selectedCompany===id)state.selectedCompany=null;
  save();closeDialog();render();
  toast(`已刪除「${target.name}」`);
  return;
 }
 if(action==='open-module-prompt'){openModulePromptModal(b.dataset.module||'research');return;}
 if(action==='copy-module-prompt'){
  await copyText(buildModulePrompt(activeModulePromptKey,selectedCompany(),state.profile),'已複製專用指令！貼到外部 LLM 執行後再貼回結果。');
  return;
 }
 if(action==='apply-module-prompt'){
  const company=selectedCompany(),bucket=ensureCompanyBucket(state,company.id);
  const raw=$('#module-external-input')?.value||'';
  try{
   const parsed=parseModuleResponse(activeModulePromptKey,raw,company,state.questions.map(q=>q.id));
   if(activeModulePromptKey==='process'){bucket.customStages=parsed.stages;guideStep=1;save();closeDialog();render();toast(`已更新「${company.shortName}」的 ${parsed.stages.length} 步準備流程`);return;}
   if(activeModulePromptKey==='checklist'){bucket.customChecklist=parsed.checklist;save();closeDialog();render();toast(`已更新「${company.shortName}」的 ${parsed.checklist.length} 項行前清單`);return;}
   if(activeModulePromptKey==='research'){bucket.guideResearch=parsed.researchRecord;state.guideResearch??={};state.guideResearch[company.id]=parsed.researchRecord;save();closeDialog();render();toast('已匯入外部 LLM 面經整理（已標示未經站內搜尋驗證）');return;}
   if(activeModulePromptKey==='english'){if(parsed.expectationPatch)bucket.customEnglishExpectation={...(bucket.customEnglishExpectation||{}),...parsed.expectationPatch};if(parsed.researchRecord){bucket.englishResearch=parsed.researchRecord;state.englishResearch??={};state.englishResearch[company.id]=parsed.researchRecord;}save();closeDialog();render();toast(`已更新「${company.shortName}」英文要求整理`);return;}
   if(activeModulePromptKey==='questions'){
    const room=Math.max(0,100-state.questions.length);
    if(room<=0)throw new Error('題庫已達 100 題上限，請先刪除舊題目再匯入。');
    const toAdd=parsed.questions.slice(0,room);
    for(const q of toAdd)validateQuestion(q);
    state.questions.push(...toAdd);save();closeDialog();render();toast(`已新增 ${toAdd.length} 題「${company.shortName}」專屬題目`);return;
   }
  }catch(err){toast(err.message||'解析失敗，請確認貼回內容格式。',{tone:'error',duration:8000});}
  return;
 }
 if(action==='reset-module-override'){
  const company=selectedCompany(),bucket=ensureCompanyBucket(state,company.id),mod=b.dataset.module;
  if(mod==='process')bucket.customStages=null;
  else if(mod==='checklist')bucket.customChecklist=null;
  else if(mod==='english')bucket.customEnglishExpectation=null;
  save();render();toast('已恢復此模組預設內容');
  return;
 }
 if(action==='select-company'||action==='guide-select-company'){
  const target=getAllCompanies(state.customCompanies).find(c=>c.id===id&&c.available);
  if(!target)return;
  if(activeCompany()&&activeCompany().id!==target.id)syncProfileToBucket();
  state.selectedCompany=target.id;
  loadCompanyIntoProfile(target);
  guideStep=1;
  questionView.scope='every';
  setupPickerScope='every';
  save();
  if(action==='select-company')go('dashboard');else render();
  toast(`已切換至 ${target.name}`);
  return;
 }
 if(action==='unselect-company'){
  syncProfileToBucket();
  state.selectedCompany=null;
  save();
  go('dashboard');
  toast('已取消選擇目標公司');
  return;
 }
 if(action==='open-reset-cycle'){
  const company=activeCompany();if(!company)return;
  modal('重設本輪準備階段',`<div class="dialog-body"><p class="muted">重設後只會調整「${esc(company.name)}」的階段 1–4 進度，<b>所有練習紀錄與跨場次弱點統計都會完整保留</b>。</p><div class="journey-reset-options"><label class="journey-reset-item"><input type="checkbox" id="reset-opt-cycle" checked><span><b>開啟新一輪衝刺</b><small>階段 2–4 從現在重新計算完成狀態</small></span></label><label class="journey-reset-item"><input type="checkbox" id="reset-opt-checklist"><span><b>同時重設行前清單</b><small>清除「${esc(company.shortName)}」的勾選狀態</small></span></label><label class="journey-reset-item"><input type="checkbox" id="reset-opt-pinned"><span><b>同時清空自選待練題目</b><small>移除目前自選的 1–5 題排程</small></span></label><label class="journey-reset-item"><input type="checkbox" id="reset-opt-date"><span><b>同時清除目標面試日期</b><small>移除倒數天數提醒</small></span></label></div></div>`,`<div class="dialog-actions"><button type="button" class="btn" data-action="close-dialog">取消</button><button type="button" class="btn primary" data-action="confirm-reset-cycle">確認重設</button></div>`);
  return;
 }
 if(action==='confirm-reset-cycle'){
  const company=activeCompany();if(!company){closeDialog();return;}
  const bucket=ensureCompanyBucket(state,company.id);
  const doCycle=Boolean($('#reset-opt-cycle')?.checked);
  const doChecklist=Boolean($('#reset-opt-checklist')?.checked);
  const doPinned=Boolean($('#reset-opt-pinned')?.checked);
  const doDate=Boolean($('#reset-opt-date')?.checked);
  if(!doCycle&&!doChecklist&&!doPinned&&!doDate){toast('請至少勾選一項要重設的內容。');return;}
  if(doCycle)bucket.prepCycleStartedAt=new Date().toISOString();
  if(doChecklist){bucket.checklist={};if(state.guideChecklist)delete state.guideChecklist[company.id];}
  if(doPinned)setCompanyPinnedIds([],company.id);
  if(doDate)setCompanyTargetDate('',company.id);
  save();closeDialog();render();toast(doCycle?'已開啟新一輪衝刺，歷史紀錄完整保留':'已更新準備階段設定');
  return;
 }
 if(action==='guide-step'){const next=Number(b.dataset.step);if(Number.isInteger(next)&&next>=1){guideStep=next;render();}return;}
 if(action==='guide-apply-role'){const company=selectedCompany();state.profile.role=company.defaultRole;if(company.defaultJd)state.profile.jd=company.defaultJd;syncProfileToBucket();save();go('setup');toast(`已帶入 ${company.shortName} 的職務與職缺重點`);return;}
 if(action==='guide-start-coding'){const company=selectedCompany();state.profile.role=company.defaultRole;state.profile.requireCoding=true;syncProfileToBucket();save();go('setup');toast('已勾選「必定包含一題編寫程式題」，可直接開始練習');return;}
 if(action==='guide-start-interview'){const company=selectedCompany();state.profile.role=company.defaultRole;syncProfileToBucket();save();go('setup');toast('設定完成後即可進入面試室');return;}
 if(action==='guide-scroll-checklist'){go('company/checklist');return;}
 if(action==='guide-reset-checklist'){const company=selectedCompany(),bucket=ensureCompanyBucket(state,company.id);bucket.checklist={};if(state.guideChecklist)delete state.guideChecklist[company.id];save();render();toast('已重設行前清單');return;}
 if(action==='guide-preset-query'){const q=b.dataset.query||'';guideQueryDraft[selectedCompany().id]=q;const input=$('#guide-research-query');if(input){input.value=q;input.focus();}return;}
 if(action==='guide-clear-research'){const company=selectedCompany(),bucket=ensureCompanyBucket(state,company.id);delete guideQueryDraft[company.id];bucket.guideResearch=null;if(state.guideResearch)delete state.guideResearch[company.id];save();render();toast('已清除本次搜尋紀錄');return;}
 if(action==='english-preset-query'){const q=b.dataset.query||'';englishQueryDraft[selectedCompany().id]=q;const input=$('#english-research-query');if(input){input.value=q;input.focus();}return;}
 if(action==='english-clear-research'){const company=selectedCompany(),bucket=ensureCompanyBucket(state,company.id);delete englishQueryDraft[company.id];bucket.englishResearch=null;if(state.englishResearch)delete state.englishResearch[company.id];save();render();toast('已清除本次搜尋紀錄');return;}
 if(action==='start-bilingual-setup'){state.profile.interviewLanguage='bilingual';save();go('setup');toast('已切換為「中英混合」模式');return;}
 if(action==='start-english-setup'){state.profile.interviewLanguage='en';save();go('setup');toast('已切換為「English」全英文模式');return;}
 if(action==='clear-interview-date'){setCompanyTargetDate('');save();render();toast('已清除目標面試日期');return;}
 if(action==='setup-source'){setupQuestionSource=b.dataset.source==='custom'?'custom':'auto';render();return;}
 if(action==='start-pinned-setup'){setupQuestionSource='custom';go('setup');return;}
 if(action==='clear-pinned-questions'){setCompanyPinnedIds([]);save();render();toast('已清空自選待練題目');return;}
 if(action==='toggle-pin-question'){
  const list=companyPinnedIds();
  if(list.includes(id)){setCompanyPinnedIds(list.filter(x=>x!==id));save();render();toast('已從待練清單移除');return;}
  if(list.length>=MAX_PINNED_QUESTIONS){toast(`最多只能自選 ${MAX_PINNED_QUESTIONS} 題待練。`);return;}
  const next=setCompanyPinnedIds([...list,id]);save();render();toast(`已加入待練清單（${next.length}/${MAX_PINNED_QUESTIONS}）`);return;
 }
 if(action==='move-pin-up'||action==='move-pin-down'){
  setCompanyPinnedIds(movePinnedId(companyPinnedIds(),id,action==='move-pin-up'?-1:1));
  save();render();return;
 }
 if(action==='replay-prev'||action==='replay-next'){const key=b.dataset.replayKey||'';const slider=document.querySelector(`[data-replay-slider="${CSS.escape(key)}"]`);if(!slider)return;const delta=action==='replay-prev'?-1:1;paintReplayFrame(key,Number(slider.value)+delta);return;}
 if(action==='replay-play'){const key=b.dataset.replayKey||'';const data=replayCache.get(key);const slider=document.querySelector(`[data-replay-slider="${CSS.escape(key)}"]`);if(!data||!slider)return;if(replayTimers.has(key)){clearInterval(replayTimers.get(key));replayTimers.delete(key);b.textContent='▶ 播放';return;}let cur=Number(slider.value)>=data.versions.length-1?0:Number(slider.value);paintReplayFrame(key,cur);b.textContent='⏸ 暫停';const timer=setInterval(()=>{cur++;if(cur>=data.versions.length){clearInterval(timer);replayTimers.delete(key);b.textContent='▶ 播放';return;}paintReplayFrame(key,cur);},900);replayTimers.set(key,timer);return;}
 if(action==='resume'){go('room');return;}
 if(action==='run-code'){await executeDraftCode('run');return;}
 if(action==='test-code'){await executeDraftCode('test');return;}
 if(action==='sample-resume'){$('#resume').value='資訊相關科系學生，熟悉 Python。\n曾以 Python 製作課程專案，負責資料結構、檔案讀寫與測試。\n希望練習：說明自己的設計選擇、分析邊界情況，並具體描述驗證方法。';toast('已帶入虛構範例，可自行修改');return;}
 if(action==='hint'){hintOpen=!hintOpen;render();return;}
 if(action==='room-mode'){
  const target=b.dataset.mode==='voice'?'voice':'text';
  const s=current(),q=question();if(!s||!q||q.kind==='coding')return;
  if(target===activeRoomMode(s))return;
  if(s.mode==='ai'&&features.isVoicePending?.()){toast('正在整理語音與逐字稿，請稍候再切換。');return;}
  const anyRec=(recorder?.state==='recording')||Boolean(features.isVoiceRecording?.());
  if(anyRec&&target==='text'){
   pendingSwitchTarget='text';
   confirmAction('停止收音並切換為文字回答？','目前正在收音中；切換模式會停止本次收音並保留已錄下的內容。','confirm-room-mode-switch');
   return;
  }
  if(target==='voice'&&editingField)editingField=null;
  roomInputMode=target;
  render();
  if(target==='text')$('#room-draft-input')?.focus();
  return;
 }
 if(action==='confirm-room-mode-switch'){
  const target=pendingSwitchTarget||'text';pendingSwitchTarget=null;
  closeDialog();
  if(features.isVoiceRecording?.())await features.disconnect();
  else if(recorder?.state==='recording')await stopMic();
  roomInputMode=target;
  render();
  if(target==='text')$('#room-draft-input')?.focus();
  return;
 }
 if(action==='cancel-edit'){editingField=null;render();return;}
 if(action==='send-turn'){
  const s=current(),q=question(),d=draft();if(!s||!q||!d||s.paused)return;
  const rs=getRoomState(s,q,d);
  const val=String($('#room-draft-input')?.value??roomDraft[rs.activeField]??'').trim();
  if(!val){toast('請先輸入內容再送出。');$('#room-draft-input')?.focus();return;}
  if(editingField){
   d[editingField]=val;
   if(Array.isArray(d.voiceLog)){
    const purpose=editingField==='followupText'?'followup':'main';
    const entry=d.voiceLog.find(item=>item.role==='user'&&item.purpose===purpose);
    if(entry)entry.text=val;
   }
   roomDraft[editingField]='';editingField=null;save();render();toast('已更新回答內容');return;
  }
  if(rs.round===1){
   d.text=val;d.textSubmitted=true;roomDraft.text='';
   if(s.mode==='demo'){d.followupShown=true;d.followupPrompt=analyzeAnswer(d.text,q).followup;save();render();$('#room-draft-input')?.focus();return;}
   save();render();
   await features.requestAutoFollowup(s,q,d,{button:document.querySelector('[data-action="send-turn"]')});
   return;
  }
  if(rs.round===2){
   d.followupText=val;d.followupSubmitted=true;roomDraft.followupText='';save();render();return;
  }
  return;
 }
 if(action==='retry-followup'){
  const s=current(),q=question(),d=draft();if(!s||!q||!d||s.paused||d.followupShown)return;
  await features.requestAutoFollowup(s,q,d,{button:b});return;
 }
 if(action==='next-skip'){
  if(!current()||current().paused)return;
  await features.disconnect();await stopMic();recordAnswer();
  if(current().index>=current().questions.length-1){await finishSession();return;}
  current().index++;hintOpen=false;composerOpen=null;editingField=null;roomInputMode=null;roomDraft={text:'',followupText:''};save();render();window.scrollTo(0,0);return;
 }
 if(action==='edit-turn'){const field=b.dataset.field==='followupText'?'followupText':'text';const d=draft();editingField=field;roomInputMode='text';roomDraft[field]=d?.[field]||'';render();$('#room-draft-input')?.focus();return;}
 if(action==='toggle-video-room'){if(videoRoomOpen){await features.disconnectAvatar?.();stopSelfCam();videoRoomOpen=false;}else videoRoomOpen=true;render();return;}
 if(action==='toggle-self-cam'){await toggleSelfCam();return;}
 if(action==='toggle-avatar-stream'){await features.toggleAvatarStream?.();return;}
 if(action==='pause'){if(!current())return;if(question()?.kind==='coding')captureCodeChange();current().paused=!current().paused;await stopMic();if(current().paused)stopSelfCam();save();render();return;}
 if(action==='mic'){await toggleMic();return;}
 if(action==='reset-code'){const d=draft(),q=question(),language=d.language||'python';d.code=q.starterCode?.[language]||starterForLanguage(q,language);d.codes[language]=d.code;save();render();toast(`已還原 ${language.toUpperCase()} 起始程式`);return;}
 if(action==='followup'){if(current().paused)return;const q=question(),d=draft();if(q?.kind==='coding'){captureCodeChange();if(!d.text.trim()&&!codingModified(q,d)&&!(d.executionHistory||[]).length){toast('先修改程式、執行測資或寫下解題思路，再查看示範追問。');$('#coding-reflection').focus();return;}}else if(!d.text.trim()){toast('先輸入回答重點，再查看示範追問。');composerOpen=true;editingField='text';render();$('#answer')?.focus();return;}d.followupShown=true;d.followupPrompt=analyzeAnswer(d.text,q).followup;editingField='followupText';composerOpen=true;save();render();$('#followup-answer')?.focus();return;}
  if(action==='next'){if(!current()||current().paused)return;const d=draft(),q=question();if(q.kind==='coding'&&!d.text.trim()&&!d.followupText.trim()&&!codingModified(q,d)){toast('先修改程式或寫下解題思路，再繼續。');$('#code-editor').focus();return;}if(q.kind!=='coding'&&!d.text.trim()&&!d.followupText.trim()&&!audioURLs.has(`${current().id}:${q.id}:main`)&&d.code.trim()===(q.code||'').trim()){toast('請先送出回答，或點「略過，直接下一題」。');return;}await stopMic();recordAnswer();if(current().index>=current().questions.length-1){await finishSession();return;}current().index++;hintOpen=false;composerOpen=null;editingField=null;roomInputMode=null;roomDraft={text:'',followupText:''};save();render();window.scrollTo(0,0);return;}
 if(action==='finish-early'){confirmAction('結束這場練習？','已作答的內容會保存至回顧，其他題目會標示為未作答。','confirm-finish');return;}
 if(action==='confirm-finish'){await finishSession();return;}
 if(action==='report'){reportId=id;go('report');return;}
 if(action==='preview-question'){previewQuestion(id);return;}
 if(action==='setup-picker-scope'){setupPickerScope=b.dataset.value||'every';const list=$('#setup-pick-list');if(list)list.innerHTML=renderSetupPickerOptions(selectedCompany());document.querySelectorAll('[data-action="setup-picker-scope"]').forEach(button=>{const active=button.dataset.value===setupPickerScope;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});return;}
 if(action==='question-filter'){questionView[b.dataset.filter]=b.dataset.value;const totalCount=state.questions.length;$('#question-list').innerHTML=questionRows();$('#question-count').textContent=`${visibleQuestions().length} / ${totalCount} 題`;document.querySelectorAll('.question-filter-button[data-action="question-filter"]').forEach(button=>{const active=questionView[button.dataset.filter]===button.dataset.value;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});return;}
 if(action==='clear-question-filters'){questionView={scope:'every',kind:'all',level:'all',context:'all',coding:'all',sort:'default'};render();return;}
 if(action==='export-report'){exportReport();return;}
 if(action==='retake'){editRetake(id);return;}
 if(action==='new-question'||action==='edit-question'){if(dialog.open)closeDialog();editQuestion(id);return;}
 if(action==='delete-question'){if(state.questions.length<=1){toast('至少保留一題才能開始練習。');return;}modal('刪除這道題目？',`<div class="dialog-body"><p>已完成的練習仍會保留原題目。新的練習將不再使用這題。</p></div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">取消</button><button class="btn danger" data-action="confirm-delete-question" data-id="${esc(id)}">刪除題目</button></div>`);return;}
 if(action==='confirm-delete-question'){state.questions=state.questions.filter(q=>q.id!==id);save();closeDialog();render();toast('已刪除題目');return;}
 if(action==='restore-questions'){confirmAction('恢復範例題目？','這會還原內建範例題庫（其他自訂公司的專屬題目會保留），練習紀錄不受影響。','confirm-restore');return;}
 if(action==='confirm-restore'){const customQs=state.questions.filter(q=>q.companyId&&q.companyId!=='common'&&q.companyId!=='mediatek');state.questions=[...structuredClone(QUESTION_BANK),...customQs].slice(0,100);save();closeDialog();render();toast(customQs.length?`已恢復範例題庫（保留 ${customQs.length} 題自訂公司題目）`:'已恢復範例題庫');return;}
 if(action==='export-questions'){download(JSON.stringify(state.questions,null,2),'preplab-questions.json','application/json');return;}
 if(action==='import-questions'){$('#question-file').click();return;}
 if(action==='delete-session'){modal('刪除此場練習？',`<div class="dialog-body"><p>這會刪除本機的回答與重答紀錄，無法復原。</p></div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">取消</button><button class="btn danger" data-action="confirm-delete-session" data-id="${esc(id)}">刪除紀錄</button></div>`);return;}
 if(action==='confirm-delete-session'){await features.deleteSessionRecordings(id);state.history=state.history.filter(s=>s.id!==id);save();closeDialog();render();toast('已刪除練習紀錄');return;}
 if(action==='settings'){modal('你的資料與連線狀態',`<div class="dialog-body"><h3>目前為示範模式</h3><p class="feedback-note">未連接任何 AI API，也不會將履歷、回答或錄音送往模型服務。文字與程式保存在此瀏覽器，錄音僅在本次頁面暫存。</p><div class="divider"></div><h3>本機資料</h3><p class="feedback-note">共 ${state.history.length} 場練習、${state.questions.length} 道題目。建議透過題目匯出及回顧匯出保留副本。</p><button class="btn danger" data-action="clear-data">${icon('trash')} 清除本機資料</button></div>`,`<div class="dialog-actions"><button class="btn primary" data-action="close-dialog">完成</button></div>`);return;}
 if(action==='clear-data'){closeDialog();confirmAction('清除所有本機資料？','將移除履歷、作答、練習紀錄與自訂題目，並恢復範例題庫。此操作無法復原。','confirm-clear');return;}
 if(action==='confirm-clear'){await features.disconnect();await stopMic();stopSelfCam();videoRoomOpen=false;await features.clearRecordings();for(const u of audioURLs.values())URL.revokeObjectURL(u);audioURLs.clear();state={profile:{...DEFAULT_PROFILE},questions:structuredClone(QUESTION_BANK),history:[],active:null,selectedCompany:null,demoExactQuestions:false,customCompanies:[],companyData:{},interviewTargetDate:'',pinnedQuestionIds:[],guideChecklist:{},guideResearch:{},englishResearch:{}};save();closeDialog();go('dashboard');toast('已清除本機資料');return;}
});

document.addEventListener('submit',async e=>{
 if(e.target.id==='add-company-ai-form'){
  e.preventDefault();
  const f=new FormData(e.target);
  const companyName=String(f.get('companyName')||'').trim(),role=String(f.get('role')||'').trim(),notes=String(f.get('notes')||'').trim(),questionCount=Number(f.get('questionCount'))||5;
  const provider=String(f.get('aiProvider')||'auto'),model=String(f.get('aiModel')||'auto');
  const check=validateCompanyInput(companyName,role);
  if(!check.ok){toast(check.message,{tone:'error',duration:7000});return;}
  const dup=findDuplicateCompany(companyName,getAvailableCompanies(state.customCompanies));
  if(dup){
   toast(dup.id==='mediatek'?`「${dup.name}」已是內建公司工作區，請直接從目標公司列表選擇。`:`已存在「${dup.name}」工作區；若要重新生成，請先在列表刪除舊公司。`,{tone:'error',duration:8000});
   return;
  }
  addCompanyCtx={...addCompanyCtx,name:companyName,role,notes,questionCount,aiProvider:provider,aiModel:model};
  const submitBtn=$('#ac-submit-btn');
  const progressBox=$('#ac-progress');
  const progressTitle=$('#ac-progress-title');
  const controls=[...e.target.querySelectorAll('input,select,textarea'),...dialog.querySelectorAll('.modal-tab')];
  controls.forEach(el=>{el.disabled=true;});
  let elapsedSec=0;
  let progressTimer=null;
  if(progressBox){
   progressBox.hidden=false;
   progressBox.scrollIntoView({behavior:'smooth',block:'nearest'});
   const paintProgress=()=>{
    if(!progressTitle)return;
    progressTitle.textContent=elapsedSec<12
     ? `第 1／2 階段：連網搜尋公開資料與來源網址（${elapsedSec}s）…`
     : `第 2／2 階段：組裝公司工作區與專屬題目（${elapsedSec}s）…`;
   };
   paintProgress();
   progressTimer=setInterval(()=>{elapsedSec++;paintProgress();},1000);
  }
  let res=null;
  try{
   res=await features.generateCompany({companyName,role,notes,questionCount,provider,model,button:submitBtn});
  }finally{
   if(progressTimer)clearInterval(progressTimer);
   if(progressBox&&progressBox.isConnected)progressBox.hidden=true;
   controls.forEach(el=>{if(el.isConnected)el.disabled=false;});
  }
  if(!res?.data?.company)return;
  const existingIds=getAvailableCompanies(state.customCompanies).map(c=>c.id);
  const company=normalizeCustomCompany(res.data.company,{existingIds,preferredId:addCompanyCtx.presetId,origin:'ai',groundedSources:res.data.company.sources||[]});
  const questions=sanitizeCompanyQuestions(res.data.questions,company.id,state.questions.map(q=>q.id));
  const research=res.data.research?{data:res.data.research,meta:res.meta}:null;
  openCompanyPreviewModal({company,questions,research,meta:res.meta});
  return;
 }
 if(e.target.id==='add-company-manual-form'){
  e.preventDefault();
  const f=new FormData(e.target);
  const rawName=String(f.get('name')||'').trim(),rawRole=String(f.get('role')||'').trim();
  const check=validateCompanyInput(rawName,rawRole);
  if(!check.ok){toast(check.message,{tone:'error',duration:7000});return;}
  const dup=findDuplicateCompany(rawName,getAvailableCompanies(state.customCompanies));
  if(dup){
   toast(dup.id==='mediatek'?`「${dup.name}」已是內建公司工作區，請直接從目標公司列表選擇。`:`已存在「${dup.name}」工作區，請勿重複建立。`,{tone:'error',duration:8000});
   return;
  }
  try{
   const existingIds=getAvailableCompanies(state.customCompanies).map(c=>c.id);
   const company=createBlankCompany({name:rawName,shortName:String(f.get('shortName')||''),role:rawRole,jd:String(f.get('jd')||''),preferredId:addCompanyCtx.presetId,existingIds});
   state.customCompanies=Array.isArray(state.customCompanies)?state.customCompanies:[];
   if(state.customCompanies.length>=MAX_CUSTOM_COMPANIES&&!state.customCompanies.some(c=>c.id===company.id)){toast(`自訂公司上限為 ${MAX_CUSTOM_COMPANIES} 家。`,{tone:'error'});return;}
   const idx=state.customCompanies.findIndex(c=>c.id===company.id);
   if(idx>=0)state.customCompanies[idx]=company;else state.customCompanies.push(company);
   if(activeCompany()&&activeCompany().id!==company.id)syncProfileToBucket();
   state.selectedCompany=company.id;
   loadCompanyIntoProfile(company);
   guideStep=1;questionView.scope='every';setupPickerScope='every';
   save();closeDialog();go('company/process');
   toast(`已建立空白公司「${company.name}」，可隨時使用外部 LLM 輔助補齊各模組`);
  }catch(err){toast(err.message||'建立失敗。',{tone:'error'});}
  return;
 }
 if(e.target.id==='english-research-form'){e.preventDefault();const company=selectedCompany(),query=String($('#english-research-query')?.value||'').trim();if(!query){toast('請輸入想搜尋的英文面試關鍵字');$('#english-research-query')?.focus();return;}await features.runGuideResearch({company,query,button:e.target.querySelector('button[type="submit"]'),cacheKey:'englishResearch',viewHash:'#english'});return;}if(e.target.id==='guide-research-form'){e.preventDefault();const company=selectedCompany(),query=String($('#guide-research-query')?.value||'').trim();if(!query){toast('請輸入想搜尋的主題或關鍵字');$('#guide-research-query')?.focus();return;}await features.runGuideResearch({company,query,button:e.target.querySelector('button[type="submit"]')});return;}if(e.target.id==='setup-form'){e.preventDefault();const form=new FormData(e.target),company=selectedCompany();const p={companyId:company.id,companyName:company.name,mode:String(form.get('mode')||'demo'),aiProvider:String(form.get('aiProvider')||'auto'),aiModel:String(form.get('aiModel')||'auto'),interviewLanguage:['zh','bilingual','en'].includes(String(form.get('interviewLanguage')))?String(form.get('interviewLanguage')):'bilingual',name:String(form.get('name')).trim(),role:String(form.get('role')).trim(),difficulty:String(form.get('difficulty')),count:Number(form.get('count')),requireCoding:form.get('requireCoding')==='on',resume:String(form.get('resume')),jd:String(form.get('jd')),focus:String(form.get('focus')||'').trim()};if(!p.role){toast('請填寫目標職務');return;}const sessionId=uid();let seed;if(setupQuestionSource==='custom'){const pinned=companyPinnedIds();if(!pinned.length){toast('請先在下方選擇至少 1 題，或切回「自動抽題」。');return;}seed=buildQueue(pinned.map(pid=>state.questions.find(q=>q.id===pid)).filter(Boolean),pinned.length);p.count=seed.length;}else{seed=pickQuestions(p.count,p.difficulty,p.requireCoding);}if(!seed)return;const exactQuestions=shouldUseExactQuestions({mode:p.mode,questionSource:setupQuestionSource,demoExactQuestions:state.demoExactQuestions});const start=()=>features.task(async()=>{const generated=await features.start(p,structuredClone(seed),sessionId,{exactQuestions});await features.disconnect();await stopMic();if(state.active)await features.deleteSessionRecordings(state.active.id);state.profile=p;syncProfileToBucket();state.active={id:sessionId,companyId:company.id,companyName:company.name,mode:p.mode,planMeta:generated.meta||null,profile:{...p},startedAt:new Date().toISOString(),questions:generated.questions,index:0,elapsed:0,paused:false,answers:[],drafts:{}};save();go('room');},(p.mode==='ai'&&!exactQuestions)?{button:$('#setup-form button[type="submit"]'),busyText:'AI 正在出題中'}:{});if(state.active){modal('開始新的練習？',`<div class="dialog-body"><p>你還有一場未完成的練習。開始新場次會取代該場進度，已完成的歷史紀錄不受影響。</p></div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">取消</button><button id="start-replace" class="btn primary">開始新練習</button></div>`);$('#start-replace').onclick=()=>{closeDialog();start();};}else start();}
  if(e.target.id==='question-form'){e.preventDefault();const f=new FormData(e.target),kind=String(f.get('kind'));const checks=String(f.get('checks')).split('\n').filter(l=>l.trim()).map(l=>{const [label,...r]=l.split('|');return {label:label.trim(),keywords:r.join('|').split(/[,，]/).map(s=>s.trim()).filter(Boolean)};}).filter(c=>c.label&&c.keywords.length);let testCases=[],reasoningChecks=[];if(kind==='coding'){try{testCases=JSON.parse(String(f.get('testCases')||'[]'));reasoningChecks=JSON.parse(String(f.get('reasoningChecks')||'[]'));}catch{toast('測資與思路檢查必須是有效的 JSON。');return;}}const previous=state.questions.find(x=>x.id===e.target.dataset.id)||{};const q={...previous,id:e.target.dataset.id||uid(),companyId:String(f.get('companyId')||'common'),kind,title:String(f.get('title')).trim(),category:String(f.get('category')).trim(),level:String(f.get('level')),prompt:String(f.get('prompt')).trim(),code:String(f.get('code')||''),followup:String(f.get('followup')).trim(),hint:String(f.get('hint')).trim(),checks};if(kind==='coding'){const starterCode={python:String(f.get('starterPython')||''),c:String(f.get('starterC')||''),cpp:String(f.get('starterCpp')||'')};q.starterCode=starterCode;q.code=starterCode.python;q.testCases=testCases;q.reasoningChecks=reasoningChecks;}else{delete q.starterCode;delete q.testCases;delete q.reasoningChecks;}if(!q.title||!q.prompt||!q.followup||!q.hint){toast('請完整填寫題目、追問與提示');return;}try{validateQuestion(q);if(state.questions.length>=100&&!state.questions.some(x=>x.id===q.id))throw Error('題庫最多 100 題。');}catch(err){toast(err.message);return;}const i=state.questions.findIndex(x=>x.id===q.id);if(i>=0)state.questions[i]=q;else state.questions.push(q);save();closeDialog();render();toast('已保存，下次練習即會套用');}
 if(e.target.id==='retake-form'){e.preventDefault();const f=new FormData(e.target),text=String(f.get('retakeText')).trim();if(!text){toast('請輸入重答內容');return;}const a=selectedReport().answers.find(a=>a.questionId===e.target.dataset.id);delete a.aiComparison;a.retakeText=text;a.retakeCode=String(f.get('retakeCode')||'');save();closeDialog();render();toast('已保存重答，可對照兩次回答');}
});
document.addEventListener('change',async e=>{if(e.target.id==='resume-file'){const file=e.target.files[0];if(!file)return;if(file.size>200000||!(/\.(txt|md)$/i).test(file.name)){toast('請選擇 200 KB 以內的 TXT 或 Markdown 文字檔。');return;}try{$('#resume').value=(await file.text()).slice(0,20000);toast('已匯入文字，請確認內容後開始練習');}catch{toast('無法讀取檔案，請直接貼上文字。');}}
 if(e.target.id==='question-file'){const file=e.target.files[0];if(!file)return;try{if(file.size>1000000)throw Error();const data=JSON.parse(await file.text());if(!Array.isArray(data)||!data.length||data.length>100)throw Error();const ids=new Set();const clean=data.map(q=>{if(!q||typeof q!=='object'||!['title','prompt','category','followup','hint','code','level'].every(k=>typeof q[k]==='string')||!q.title.trim()||!q.prompt.trim()||!['基礎','進階'].includes(q.level))throw Error();const id=typeof q.id==='string'&&q.id?q.id:uid();if(ids.has(id))throw Error();ids.add(id);if(q.checks!==undefined&&(!Array.isArray(q.checks)||q.checks.some(c=>!c||typeof c.label!=='string'||!Array.isArray(c.keywords)||c.keywords.some(k=>typeof k!=='string'))))throw Error();return validateQuestion({...q,id,checks:q.checks||[]});});modal('匯入題庫？',`<div class="dialog-body"><p>將以檔案中的 ${clean.length} 道題目取代目前題庫。已開始或完成的練習不受影響。</p></div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">取消</button><button id="confirm-import" class="btn primary">確認匯入</button></div>`);$('#confirm-import').onclick=()=>{state.questions=clean;save();closeDialog();render();toast('已匯入題庫');};}catch{toast('題庫格式不符。請使用從本網站匯出的 JSON 格式（1–100 題）。');}}});
setInterval(()=>{if(recorder?.state==='recording'&&Date.now()-recordStarted>300000){stopMic();toast('已達單次五分鐘錄音上限，錄音已停止。');}if(current()&&!current().paused&&location.hash==='#room'){current().elapsed=(current().elapsed||0)+1;const t=$('#timer');if(t)t.textContent=duration(current().elapsed);if(current().elapsed%5===0)save();}if(recorder?.state==='recording'){const label=$('#mic-label');if(label)label.textContent=`發言完畢，送出回答 · ${duration(Math.floor((Date.now()-recordStarted)/1000))}`;}features.paintVoiceTimer?.();},1000);
window.addEventListener('beforeunload',()=>{if(question()?.kind==='coding')captureCodeChange();save();stopMic();});
render();

features.ready();
