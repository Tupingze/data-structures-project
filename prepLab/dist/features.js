import { fetchHealth, interviewRequest, researchRequest, companyGenerateRequest, avatarTokenRequest, setAccessToken, hasAccessToken } from './ai-client.js';
import { InterviewVoice } from './realtime.js';
import { AvatarBridge } from './avatar.js';
import { createWaveformMeter } from './waveform.js';
import { createBackup, parseBackup, MAX_BACKUP_BYTES } from './portability.js';
import { putRecording, listRecordings, replaceRecordings, deleteSessionRecordings, clearRecordings } from './audio-store.js';
import { collectImprovementDigest, buildFocusPrompt, computeCrossSessionStats, buildCrossSessionFocusPrompt, feedbackExecutionNote, formatAiErrorMessage, deriveVoiceStage } from './domain.js';
import { speakEnglish, canSpeak } from './speech-coach.js';

export function createFeatures(h) {
  let health = null, busy = false, voice = null, voiceStatus = 'disconnected', audioWrites = Promise.resolve(), voiceClosing = Promise.resolve();
  let autoplayBlocked = false, liveAiDelta = null, replayAudio = null, playingAudioKey = null, connectSeq = 0;
  let avatar = null, avatarStatus = 'idle', avatarEnabled = true, currentRemoteStream = null;
  const aiMeter = createWaveformMeter(16);
  const aiAudioURLs = new Map();
  const E = h.esc, $ = s => document.querySelector(s);
  const labels = { disconnected:'尚未連線',connecting:'連線中',ready:'準備就緒',listening:'正在收音',processing:'處理回答中',speaking:'面試官說話中' };
  const MODEL_LABELS = {
    'gemini-3.1-flash-lite': 'gemini-3.1-flash-lite（輕量測試）',
    'gemini-3.5-flash-lite': 'gemini-3.5-flash-lite（平衡）',
    'gemini-3.5-flash': 'gemini-3.5-flash（進階）',
    'gpt-4.1-mini': 'gpt-4.1-mini（輕量省額度）',
    'gpt-4.1': 'gpt-4.1（標準）',
  };
  const DEFAULT_MODELS = {
    gemini: ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash'],
    openai: ['gpt-4.1-mini', 'gpt-4.1'],
  };
  const providerLabel = p => p === 'gemini' ? 'Gemini' : p === 'openai' ? 'OpenAI' : 'AI';
  const resolveClientProvider = requested => ['gemini', 'openai'].includes(requested) ? requested : (health?.defaultProvider || null);
  const isProviderReady = p => !health?.providers?.[p] || Boolean(health.providers[p].configured);
  const modelsFor = p => { const list = health?.providers?.[p]?.models; return Array.isArray(list) && list.length ? list : (DEFAULT_MODELS[p] || []); };
  function reportProvider(session) {
    const sessionPref = session?.profile?.aiProvider;
    if (['gemini', 'openai'].includes(sessionPref) && isProviderReady(sessionPref)) return sessionPref;
    const currentPref = h.getState().profile?.aiProvider;
    if (['gemini', 'openai'].includes(currentPref) && isProviderReady(currentPref)) return currentPref;
    return 'auto';
  }
  function reportModel(session, chosenProvider) {
    const targetProvider = resolveClientProvider(chosenProvider);
    if (!targetProvider) return 'auto';
    const allowed = modelsFor(targetProvider);
    for (const candidate of [session?.profile?.aiModel, h.getState().profile?.aiModel]) {
      if (candidate && candidate !== 'auto' && allowed.includes(candidate)) return candidate;
    }
    return 'auto';
  }
  async function refresh() { try { health = await fetchHealth(); } catch { health = null; } paintBadge(); return health; }
  function paintBadge() {
    const b=$('.prototype-badge');
    if(b) {
      const o=Boolean(health?.providers?.openai?.configured),g=Boolean(health?.providers?.gemini?.configured);
      if(o&&g) b.textContent='AI 已設定（OpenAI + Gemini）';
      else if(g) b.textContent='Gemini 已設定 · 可開始 AI 文字練習';
      else if(o) b.textContent='OpenAI 已設定 · 可開始 AI 練習';
      else if(health?.configured) b.textContent='AI 已設定 · 可開始 AI 練習';
      else b.textContent='示範可用 · AI 尚未設定';
    }
    if(location.hash==='#setup') syncSetupControls();
  }
  function syncSetupControls(preferredModel) {
    const modeEl=$('#practice-mode'),providerField=$('#ai-provider-field'),providerEl=$('#ai-provider'),modelField=$('#ai-model-field'),modelEl=$('#ai-model'),providerNote=$('#ai-provider-note'),aside=$('.side-summary');
    if(!modeEl||!providerField||!providerEl||!aside) return;
    const pOpenAI=health?.providers?.openai,pGemini=health?.providers?.gemini,def=health?.defaultProvider;
    const opts=providerEl.options;
    if(opts[0]) opts[0].textContent=def?`自動選擇（目前預設：${providerLabel(def)}）`:'自動選擇（依後端設定）';
    if(opts[1]) opts[1].textContent=pGemini?`Google Gemini（${pGemini.configured?'已設定':'尚未設定'} · 預設 ${pGemini.textModel}）`:'Google Gemini（免費額度文字面試）';
    if(opts[2]) opts[2].textContent=pOpenAI?`OpenAI（${pOpenAI.configured?'已設定':'尚未設定'} · 預設 ${pOpenAI.textModel}）`:'OpenAI（GPT 文字＋即時語音）';
    const mode=modeEl.value||'demo',isAi=mode==='ai',isLive=mode==='live';
    providerField.hidden=!(isAi||isLive);
    const providerLabelEl=providerField.querySelector('span');
    if(providerLabelEl) providerLabelEl.textContent=isLive?'回顧分析用 AI 供應商':'AI 模型供應商';
    const exactBanner=$('#setup-exact-banner');
    if(exactBanner) exactBanner.hidden=!(isAi&&Boolean(h.getState().demoExactQuestions));
    const selected=providerEl.value||'auto',resolved=resolveClientProvider(selected);
    const activeProvider=['gemini','openai'].includes(selected)?selected:resolved;
    if(modelField&&modelEl) {
      modelField.hidden=!(isAi||isLive)||!activeProvider;
      if(activeProvider) {
        const list=modelsFor(activeProvider);
        const defaultModel=(activeProvider==='gemini'?pGemini?.textModel:pOpenAI?.textModel)||list[0]||'';
        const currentVal=preferredModel??(modelEl.value||'auto');
        modelEl.innerHTML=`<option value="auto">跟隨系統預設（${E(defaultModel)}）</option>`+list.map(m=>`<option value="${E(m)}">${E(MODEL_LABELS[m]||m)}</option>`).join('');
        modelEl.value=list.includes(currentVal)?currentVal:'auto';
      }
    }
    const chosenModel=activeProvider?(modelEl?.value&&modelEl.value!=='auto'?modelEl.value:(activeProvider==='gemini'?pGemini?.textModel:pOpenAI?.textModel)||modelsFor(activeProvider)[0]):'';
    const gemFallbackHint=pGemini?.fallbackModels?.length?'（遇限流或 5xx 會自動切換備援模型並提示）':'';
    if(providerNote) {
      if(isLive) {
        if(health&&!health.configured) providerNote.textContent='Live 語音通話本身不需要 API 金鑰；後端尚未設定文字模型金鑰，回顧頁可先用規則式檢查。';
        else if(resolved) providerNote.textContent=`語音對談完全在外部 Gemini／ChatGPT 進行（$0 API 費）；貼回紀錄包後，將由 ${providerLabel(resolved)}（${chosenModel}）在回顧頁進行獨立引文回饋。`;
        else providerNote.textContent='語音對談完全在外部進行；此設定只決定回顧頁分析紀錄包時使用的文字模型。';
      } else if(selected==='gemini') {
        if(pGemini&&!pGemini.configured) providerNote.textContent='後端尚未設定 GEMINI_API_KEY。選擇此項送出時會提示錯誤，請改用其他模式或先設定金鑰。';
        else if(!health?.realtimeConfigured) providerNote.textContent=`將使用 Google Gemini（${chosenModel}）進行文字出題、追問與回饋${gemFallbackHint}；即時語音需另外設定 OPENAI_API_KEY，目前可用本機錄音。`;
        else providerNote.textContent=`將使用 Google Gemini（${chosenModel}）進行文字面試${gemFallbackHint}；即時語音仍由 OpenAI Realtime 提供。`;
      } else if(selected==='openai') {
        if(pOpenAI&&!pOpenAI.configured) providerNote.textContent='後端尚未設定 OPENAI_API_KEY。選擇此項送出時會提示錯誤，請改用 Gemini 或示範模式。';
        else providerNote.textContent=`將使用 OpenAI（${chosenModel}）進行文字面試與即時語音（WebRTC）。`;
      } else {
        if(health&&!health.configured) providerNote.textContent='後端尚未設定 OpenAI 或 Gemini 金鑰，AI 模式無法啟動，建議先用示範練習。';
        else if(resolved==='gemini'&&!health?.realtimeConfigured) providerNote.textContent=`目前自動採用 Gemini（${chosenModel}）${gemFallbackHint}；即時語音需另設 OPENAI_API_KEY，可用本機錄音。`;
        else if(resolved) providerNote.textContent=`目前自動採用 ${providerLabel(resolved)}（${chosenModel}）${resolved==='gemini'?gemFallbackHint:''}。`;
        else providerNote.textContent='自動依後端 .env 的 AI_PROVIDER 與可用金鑰決定供應商。';
      }
    }
    const note=aside.querySelector('.note'),formatDetail=aside.querySelector('[data-detail="format"]'),voiceDetail=aside.querySelector('[data-detail="voice"]');
    if(note) {
      if(isLive) note.innerHTML='Live 模式不消耗站內語音額度：PrepLab 會將你的背景、弱點與本場題目打包成嚴格的面試官指令包，讓你到自己的 Gemini Live 或 ChatGPT 語音對談；結束後貼回紀錄包，即可使用獨立引文回饋、待加強清單與重答比較。';
      else if(!isAi) note.innerHTML='這是可操作的示範模式。題目採預設內容，履歷與職缺目前只保存為背景，尚未用 AI 個人化出題。錄音不會自動辨識，請同時輸入回答重點。';
      else if(resolved==='gemini') note.innerHTML='示範模式在本機操作。Gemini 模式會把履歷、職缺、題目、作答與程式送往 Google Gemini；若使用 Google AI Studio 免費層，請使用虛構資料。錄音與歷史可在設定中完整備份。';
      else if(resolved==='openai') note.innerHTML='示範模式在本機操作。OpenAI 模式會把履歷、職缺、題目、作答與程式送往 OpenAI；啟用語音時亦會傳送聲音。錄音與歷史可在設定中完整備份。';
      else note.innerHTML='示範模式在本機操作。AI 模式會把履歷、職缺、題目、作答與程式送往所選供應商（OpenAI 或 Gemini）；錄音與歷史可在設定中完整備份。';
    }
    if(formatDetail) formatDetail.textContent=isLive?'Live 外部語音橋接':'程式與文字答辯';
    if(voiceDetail) {
      if(isLive) voiceDetail.textContent='使用自己的 Gemini / ChatGPT 語音';
      else if(!isAi) voiceDetail.textContent='本機錄音與回聽';
      else if(resolved==='gemini') voiceDetail.textContent=health?.realtimeConfigured?'本機錄音／OpenAI 即時語音':'本機錄音與回聽（即時語音需 OpenAI Key）';
      else if(resolved==='openai') voiceDetail.textContent='錄音回聽／OpenAI 即時語音';
      else voiceDetail.textContent=health?.realtimeConfigured?'錄音回聽／OpenAI 即時語音':'本機錄音與回聽';
    }
  }
  function stopReplay() {
    if (replayAudio) { try { replayAudio.pause(); } catch {} replayAudio = null; }
    playingAudioKey = null;
    paintReplayButtons();
  }
  function clearAiAudio(prefix = '') {
    if (playingAudioKey && (!prefix || playingAudioKey.startsWith(`ai:${prefix}`))) stopReplay();
    for (const [key, url] of [...aiAudioURLs.entries()]) {
      if (!prefix || key.startsWith(prefix)) {
        URL.revokeObjectURL(url);
        aiAudioURLs.delete(key);
      }
    }
  }
  function paintReplayButtons() {
    document.querySelectorAll('[data-action="voice-replay"]').forEach(btn => {
      const key = btn.dataset.audioKey || '';
      const active = playingAudioKey === key;
      btn.textContent = key.startsWith('ai:') ? (active ? '⏸ 暫停重播' : '▶ 重播這句') : (active ? '⏸ 暫停播放' : '▶ 重播回答');
      btn.classList.toggle('is-playing', active);
    });
  }
  function formatClock(startedAt) {
    const secs = Math.max(0, Math.floor((Date.now() - (startedAt || Date.now())) / 1000));
    return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  }
  function upsertVoiceLog(draft, entry) {
    draft.voiceLog ??= [];
    const idx = draft.voiceLog.findIndex(item => item.id === entry.id || (entry.role === 'user' && item.role === 'user' && item.purpose === entry.purpose));
    if (idx >= 0) draft.voiceLog[idx] = { ...draft.voiceLog[idx], ...entry };
    else draft.voiceLog.push(entry);
    if (draft.voiceLog.length > 20) draft.voiceLog = draft.voiceLog.slice(-20);
  }
  const isAvatarConfigured = () => Boolean(health?.avatarConfigured);
  const AVATAR_STATUS_LABELS = {
    idle: '待機中 · 連接語音自動啟動',
    connecting: '擬真視訊連線中…',
    connected: '擬真視訊已連線',
    fallback: '已自動切回純語音',
  };
  function paintAvatarStatus() {
    const stage = $('.interviewer-stage');
    if (stage) stage.classList.toggle('is-avatar-connected', avatarStatus === 'connected');
    const pill = $('#avatar-status-pill');
    if (pill) {
      const text = (avatarStatus === 'idle' && !isAvatarConfigured()) ? '純語音面試模式' : (AVATAR_STATUS_LABELS[avatarStatus] || AVATAR_STATUS_LABELS.idle);
      pill.textContent = text;
      pill.classList.toggle('is-live', avatarStatus === 'connected');
      pill.classList.toggle('is-warn', avatarStatus === 'fallback');
    }
    const btn = $('[data-action="toggle-avatar-stream"]');
    if (btn) {
      const active = avatarStatus === 'connected' || avatarStatus === 'connecting';
      btn.classList.toggle('soft', avatarStatus === 'connected');
      btn.innerHTML = `${h.icon('video')} ${E(active ? '關閉擬真視訊' : (isAvatarConfigured() ? '啟用擬真視訊' : '擬真視訊（未設定）'))}`;
    }
    const meterEl = $('#avatar-ai-meter');
    if (meterEl) {
      aiMeter.bind(meterEl);
      if (currentRemoteStream && avatarStatus !== 'connected') {
        if (!aiMeter.isActive()) aiMeter.start(currentRemoteStream, meterEl);
      } else if (aiMeter.isActive()) {
        aiMeter.stop();
      }
    } else if (aiMeter.isActive()) {
      aiMeter.stop();
    }
  }
  function ensureAvatar() {
    if (avatar) return avatar;
    avatar = new AvatarBridge({
      requestToken: payload => avatarTokenRequest(payload, `avatar:${h.current()?.id || 'session'}:${Date.now()}`),
      onStatus: status => { avatarStatus = status; paintAvatarStatus(); },
      onError: message => h.toast(message, { tone: 'error', duration: 9000 }),
      onMuteRemote: muted => { voice?.setRemoteMuted?.(muted); },
    });
    return avatar;
  }
  async function connectAvatarIfReady() {
    const s = h.current(), q = h.question();
    if (!avatarEnabled || !isAvatarConfigured() || !s || s.mode !== 'ai' || q?.kind === 'coding') return false;
    const videoEl = $('#avatar-video'), audioEl = $('#avatar-audio');
    if (!videoEl || !audioEl) return false;
    const bridge = ensureAvatar();
    if (currentRemoteStream) bridge.attachRemoteStream(currentRemoteStream);
    return bridge.connect({ videoEl, audioEl });
  }
  async function disconnectAvatar() {
    if (avatar) await avatar.close();
    avatarStatus = 'idle';
    aiMeter.stop();
    paintAvatarStatus();
  }
  function syncAvatarBindings() {
    if (avatar && avatar.videoEl && !avatar.videoEl.isConnected) {
      avatar.close().catch(() => {});
      avatarStatus = 'idle';
    }
    paintAvatarStatus();
  }
  async function toggleAvatarStream() {
    if (avatarStatus === 'connected' || avatarStatus === 'connecting') {
      avatarEnabled = false;
      await disconnectAvatar();
      h.toast('已關閉擬真視訊，改回純語音。');
      return;
    }
    if (!isAvatarConfigured()) {
      h.toast('後端尚未設定 SIMLI_API_KEY，請參考 .env.example 設定後重啟伺服器。');
      return;
    }
    avatarEnabled = true;
    if (!$('#avatar-video')) return;
    if (voice && !voice.closed) {
      await connectAvatarIfReady();
    } else {
      paintAvatarStatus();
      h.toast('已開啟擬真視訊，連接語音後會自動啟用。');
    }
  }
  function disconnect() {
    stopReplay();
    autoplayBlocked = false;
    liveAiDelta = null;
    currentRemoteStream = null;
    aiMeter.stop();
    if (avatar) avatar.close().catch(() => {});
    avatarStatus = 'idle';
    const v = voice; voice = null;
    const closed = v?.close();
    voiceClosing = Promise.all([voiceClosing, closed]).then(() => {}).catch(e => h.toast(formatAiErrorMessage(e.message), { tone: 'error', duration: 10000 }));
    voiceStatus = 'disconnected';
    paintVoice();
    paintAvatarStatus();
    return voiceClosing;
  }
  async function task(fn, opts = {}) {
    if (busy) return;
    busy = true;
    document.body.classList.add('ai-busy');
    const btn = opts?.button;
    const busyText = opts?.busyText;
    let origHTML = '', origDisabled = false, tick = null;
    if (btn && busyText) {
      origHTML = btn.innerHTML;
      origDisabled = btn.disabled;
      btn.disabled = true;
      btn.dataset.busy = 'true';
      btn.textContent = `${busyText}…`;
      let secs = 0;
      tick = setInterval(() => {
        if (!btn.isConnected) { clearInterval(tick); return; }
        btn.textContent = `${busyText}（${++secs}s）…`;
      }, 1000);
    }
    try {
      await fn();
    } catch (e) {
      h.toast(formatAiErrorMessage(e?.message || String(e)), { tone: 'error', duration: 10000 });
    } finally {
      if (tick) clearInterval(tick);
      if (btn && busyText && btn.isConnected) {
        btn.innerHTML = origHTML;
        btn.disabled = origDisabled;
        delete btn.dataset.busy;
      }
      busy = false;
      document.body.classList.remove('ai-busy');
    }
  }
  function paintVoiceTimer() {
    if (!voice?.recording) return;
    const btn = $('.voice-rec-btn');
    if (!btn) return;
    const label = btn.dataset.baseLabel || '結束回答';
    btn.textContent = `${label} · ${formatClock(voice.startedAt)}`;
  }
  function buildAiStage(s, q, d) {
    return deriveVoiceStage({
      connected: Boolean(voice && !voice.closed),
      voiceStatus,
      recording: Boolean(voice?.recording),
      recordingSlot: voice?.slot || (d.followupShown ? 'followup' : 'main'),
      purpose: voice?.purpose || null,
      followupShown: Boolean(d.followupShown),
      voiceCompleted: Boolean(d.voiceCompleted),
      paused: Boolean(s.paused),
      isLastQuestion: s.index === s.questions.length - 1,
    });
  }
  function paintStreamFeed(opts = {}) {
    const feed = $('#room-feed');
    const s = h.current(), q = h.question(), d = h.draft();
    if (!feed || !s || !q || !d || s.mode !== 'ai' || q.kind === 'coding') return;
    const roomProvider = s.planMeta?.provider || resolveClientProvider(s.profile?.aiProvider);
    const label = providerLabel(roomProvider);
    const rtReady = !health || Boolean(health.realtimeConfigured);
    const stage = opts.stage || buildAiStage(s, q, d);
    const isConnected = Boolean(voice && !voice.closed);
    const entries = Array.isArray(d.voiceLog) && d.voiceLog.length ? [...d.voiceLog] : [];
    const hasLogUserMain = entries.some(item => item.role === 'user' && item.purpose === 'main');
    const hasLogAiFollowup = entries.some(item => item.role === 'ai' && item.purpose === 'followup');
    const hasLogUserFollowup = entries.some(item => item.role === 'user' && item.purpose === 'followup');
    const mainAudioKey = `${s.id}:${q.id}:main`, followupAudioKey = `${s.id}:${q.id}:followup`;
    const mainSubmitted = Boolean(d.textSubmitted || (d.text?.trim() && (d.followupShown || hasLogUserMain)) || h.audioURLs.has(mainAudioKey));
    const followupSubmitted = Boolean(d.followupSubmitted || d.voiceCompleted || (d.followupText?.trim() && hasLogUserFollowup) || h.audioURLs.has(followupAudioKey));
    if (!hasLogUserMain && mainSubmitted) {
      entries.push({ id: 'user-main', role: 'user', purpose: 'main', text: d.text });
    }
    if (!hasLogAiFollowup && d.followupShown && d.followupPrompt?.trim()) {
      entries.push({ id: 'text-followup', role: 'ai', purpose: 'followup', text: d.followupPrompt });
    }
    if (!hasLogUserFollowup && followupSubmitted) {
      entries.push({ id: 'user-followup', role: 'user', purpose: 'followup', text: d.followupText });
    }
    if (liveAiDelta?.text?.trim() && !entries.some(item => item.id === liveAiDelta.id)) {
      entries.push({ ...liveAiDelta, role: 'ai', streaming: true });
    }
    const statusPillClass = (isConnected && (voiceStatus === 'listening' || voiceStatus === 'speaking' || voiceStatus === 'processing'))
      ? 'stream-status-pill is-live'
      : 'stream-status-pill';
    const openingStatus = rtReady ? stage.statusText : `${label} 文字面試`;
    const disconnectBtn = stage.showDisconnect
      ? '<button type="button" class="stream-disconnect-link" data-action="voice-close">結束語音</button>'
      : '';
    const parts = [];
    if (autoplayBlocked) {
      parts.push(`<div class="voice-autoplay-banner"><span>瀏覽器暫停了語音自動播放，點擊即可聽見面試官聲音。</span><button type="button" class="btn small primary" data-action="voice-play">點此開啟面試官聲音</button></div>`);
    }
    const hasAiQuestion = entries.some(item => item.role === 'ai' && item.purpose === 'question');
    if (!hasAiQuestion) {
      const openingText = rtReady
        ? '請在下方選擇「語音對談」或「文字回答」開始作答；送出主回答後會自動進行一次追問。'
        : `請在下方輸入或錄製主回答，送出後 ${label} 會針對內容提出一次追問。`;
      parts.push(`<article class="stream-turn is-interviewer"><div class="stream-turn-head"><span class="stream-turn-author">面試官</span><span id="voice-status" class="${statusPillClass}" role="status"><i></i>${E(openingStatus)}</span>${disconnectBtn}</div><div class="stream-bubble"><p class="stream-bubble-text">${E(openingText)}</p></div></article>`);
    }
    const roleLabel = entry => {
      if (entry.role === 'user') return entry.purpose === 'followup' ? '你的追問回答' : '你的回答';
      return ({ question: '面試官 · 唸題', followup: '面試官 · 追問', acknowledge: '面試官 · 本題結尾' })[entry.purpose] || '面試官';
    };
    entries.forEach((entry, idx) => {
      if (entry.role === 'ai') {
        const aiKey = `${s.id}:${q.id}:${entry.id}`;
        const hasAiAudio = aiAudioURLs.has(aiKey);
        const showHeadStatus = entry.purpose === 'question' || (idx === entries.length - 1 && entry.purpose === 'followup');
        const headStatus = showHeadStatus
          ? `<span ${entry.purpose === 'question' || !hasAiQuestion ? 'id="voice-status"' : ''} class="${statusPillClass}" role="status"><i></i>${E(entry.purpose === 'followup' && !isConnected ? `${label} 追問` : openingStatus)}</span>${entry.purpose === 'question' ? disconnectBtn : ''}`
          : '';
        const showCue = entry.purpose === 'followup' && !d.followupText?.trim() && !voice?.recording && stage.phase !== 'completed';
        const replayBtn = hasAiAudio
          ? `<button type="button" class="stream-replay-btn${playingAudioKey === `ai:${aiKey}` ? ' is-playing' : ''}" data-action="voice-replay" data-audio-key="ai:${E(aiKey)}">${playingAudioKey === `ai:${aiKey}` ? '⏸ 暫停重播' : '▶ 重播這句'}</button>`
          : '';
        const footHTML = (replayBtn || showCue)
          ? `<div class="stream-bubble-foot">${replayBtn || '<span class="stream-bubble-meta"></span>'}${showCue ? '<span class="stream-turn-cue">輪到你回答</span>' : ''}</div>`
          : '';
        parts.push(`<article class="stream-turn is-interviewer" ${entry.streaming ? 'id="voice-live-bubble"' : `data-entry-id="${E(entry.id)}"`}><div class="stream-turn-head"><span class="stream-turn-author">${E(roleLabel(entry))}</span>${headStatus}</div><div class="stream-bubble"><p class="stream-bubble-text${entry.purpose === 'followup' ? ' is-emphasis' : ''}">${E(entry.text)}</p>${footHTML}</div></article>`);
      } else {
        const field = entry.purpose === 'followup' ? 'followupText' : 'text';
        const userKey = `${s.id}:${q.id}:${entry.purpose === 'followup' ? 'followup' : 'main'}`;
        const hasAudio = h.audioURLs.has(userKey);
        const modeText = hasAudio ? (isConnected || entry.id === 'user-main' && d.voiceLog?.some(x => x.role === 'ai') ? '語音轉錄' : '口頭錄音') : '文字作答';
        const bodyText = entry.text?.trim() ? E(entry.text) : '（已錄下口頭回答，僅供回聽）';
        const replayBtn = hasAudio
          ? `<button type="button" class="stream-replay-btn${playingAudioKey === `user:${userKey}` ? ' is-playing' : ''}" data-action="voice-replay" data-audio-key="user:${E(userKey)}">${playingAudioKey === `user:${userKey}` ? '⏸ 暫停播放' : '▶ 重播回答'}</button>`
          : '';
        const footHTML = replayBtn
          ? `<div class="stream-bubble-foot"><span class="stream-bubble-meta">${h.icon('wave')} <span>已保存語音紀錄</span></span>${replayBtn}</div>`
          : '';
        const editBtn = entry.text?.trim()
          ? `<button type="button" class="stream-chip stream-chip-subtle" data-action="edit-turn" data-field="${field}" ${s.paused ? 'disabled' : ''}>${h.icon('edit')} 編輯</button>`
          : '';
        parts.push(`<article class="stream-turn is-candidate" data-turn-field="${field}" data-entry-id="${E(entry.id)}"><div class="stream-turn-head"><span>${E(roleLabel(entry))} · ${modeText}</span>${editBtn}</div><div class="stream-bubble"><p class="stream-bubble-text">${bodyText}</p>${footHTML}</div></article>`);
      }
    });
    feed.innerHTML = parts.join('');
  }
  function paintStreamDock(opts = {}) {
    // Unified V2 dock (mode slider + waveform + draft-send flow) is rendered by app.js.
    if (h.paintUnifiedDock) {
      h.paintUnifiedDock({ stage: opts.stage || buildAiStage(h.current(), h.question(), h.draft()), ...opts });
      return;
    }
  }
  function paintStream(opts = {}) {
    const s = h.current(), q = h.question(), d = h.draft();
    if (!s || !q || !d || s.mode !== 'ai' || q.kind === 'coding') return;
    const stage = buildAiStage(s, q, d);
    paintStreamFeed({ stage });
    paintStreamDock({ stage, ...opts });
  }
  function paintVoiceWorkspace() { paintStream(); }
  function paintVoice() { paintStream(); }
  async function saveAudio(blob, {sessionId,questionId,slot='main'}) {
    const id=`${sessionId}:${questionId}:${slot}`;
    const record={id,sessionId,questionId,slot,blob,createdAt:new Date().toISOString()};
    audioWrites=audioWrites.then(()=>putRecording(record));
    try { await audioWrites; await loadAudio(); } catch(e) { audioWrites=Promise.resolve(); h.toast(e.message); }
  }
  async function loadAudio() {
    const recordings=await listRecordings();
    for(const url of h.audioURLs.values())URL.revokeObjectURL(url);
    h.audioURLs.clear();
    for(const r of recordings) { const key=`${r.sessionId}:${r.questionId}:${r.slot||'main'}`;h.audioURLs.set(key,URL.createObjectURL(r.blob)); if(r.slot==='main'||!r.slot)h.audioURLs.set(`${r.sessionId}:${r.questionId}`,h.audioURLs.get(key)); }
  }
  function notifyFallback(meta) {
    if (!meta?.fallbackUsed) return;
    const reason = meta.fallbackReason === 'rate_limit' ? '速率／額度限制' : '上游暫時異常';
    h.toast(`原模型 ${meta.requestedModel} 遇${reason}，已自動切換為備援模型 ${meta.model} 完成本次回應。`);
  }
  async function start(profile, seed, id, { exactQuestions = false } = {}) {
    if(profile.mode!=='ai'||exactQuestions)return {questions:seed,meta:null};
    const result=await interviewRequest({action:'plan',provider:profile.aiProvider||'auto',model:profile.aiModel||'auto',profile,questions:seed},id);
    if(!Array.isArray(result.data?.questions)||!result.data.questions.length)throw Error('AI 未提供有效題目，請重試。');
    notifyFallback(result.meta);
    let questions=result.data.questions;
    if(profile.requireCoding&&!questions.some(question=>question.kind==='coding')) {
      const required=seed.find(question=>question.kind==='coding');
      if(required)questions=[...questions.slice(0,-1),required];
    }
    return {questions,meta:result.meta};
  }
  function afterRender() {
    paintBadge(); const s=h.current();
    if(location.hash==='#room'&&h.question()?.kind==='coding')
      document.querySelectorAll('[data-action="run-code"],[data-action="test-code"]').forEach(button=>{button.disabled=!!s?.paused;});
    if(location.hash==='#setup') {
      const aside=$('.side-summary');
      if(aside&&!$('#practice-mode')) {
        aside.insertAdjacentHTML('afterbegin',`<label class="field"><span>練習模式</span><select id="practice-mode" name="mode"><option value="demo">示範練習（不呼叫 AI）</option><option value="live">Live 外部語音（用自己的 Gemini／ChatGPT，零語音額度）</option><option value="ai">AI 面試（站內 WebRTC 語音／API 額度）</option></select></label><label class="field" id="ai-provider-field"><span>AI 模型供應商</span><select id="ai-provider" name="aiProvider"><option value="auto"></option><option value="gemini"></option><option value="openai"></option></select><small id="ai-provider-note"></small></label><label class="field" id="ai-model-field"><span>使用模型</span><select id="ai-model" name="aiModel"></select></label>`);
        const prof=h.getState().profile;
        $('#practice-mode').value=['demo','ai','live'].includes(prof.mode)?prof.mode:'demo';
        $('#ai-provider').value=['auto','gemini','openai'].includes(prof.aiProvider)?prof.aiProvider:'auto';
        $('#practice-mode').addEventListener('change',()=>{prof.mode=$('#practice-mode').value;h.save();syncSetupControls();});
        $('#ai-provider').addEventListener('change',()=>{prof.aiProvider=$('#ai-provider').value;prof.aiModel='auto';h.save();syncSetupControls('auto');});
        $('#ai-model').addEventListener('change',()=>{prof.aiModel=$('#ai-model').value;h.save();syncSetupControls();});
        syncSetupControls(prof.aiModel||'auto');
      }
    }
    if(location.hash==='#room'&&s?.mode==='ai') {
      const q=h.question(),roomProvider=s.planMeta?.provider||resolveClientProvider(s.profile?.aiProvider);
      const label=providerLabel(roomProvider);
      if(q?.kind==='coding') {
        const f=$('[data-action="followup"]');if(f)f.textContent=`請 ${label} 追問`;
        const ftag=$('.followup .answer-label span');if(ftag)ftag.textContent=`${label} 追問`;
        const disc=$('.session-disclaimer');if(disc)disc.textContent=`程式會在瀏覽器中執行；${label} 追問與回饋可能有誤，請核對依據與實際測資結果。`;
      } else {
        paintStream({ forceDock: true });
      }
    }
    if(location.hash==='#report') {
      const report=h.selectedReport();if(!report)return;
      const note=$('main > .note');if(note)note.textContent='字詞標記僅供自我檢查。AI 分析會另列引用依據，不代表執行測試、錄取機率或正式能力評分。';
      const answered=report.questions.map(q=>({q,a:report.answers.find(x=>x.questionId===q.id)})).filter(item=>item.a);
      const pending=answered.filter(item=>!item.a.aiFeedback);
      const digest=collectImprovementDigest(report);
      const digestHTML=`<section class="panel report-digest" id="report-digest"><div class="report-digest-head"><div><h3>本場 AI 回饋總覽</h3><span id="batch-feedback-status" class="feedback-note">${answered.length?`已生成 ${digest.feedbackCount} / ${answered.length} 題回饋`:'尚無已作答題目'}</span></div>${pending.length?`<button class="btn small primary" data-action="ai-feedback-all">一鍵生成剩餘 ${pending.length} 題 AI 回饋</button>`:answered.length?`<span class="tag">已完成全部 ${answered.length} 題 AI 回饋</span>`:''}</div>${digest.items.length?`<h4>本場待加強重點清單</h4><ul class="improvement-digest">${digest.items.map(item=>`<li><b>第 ${item.questionIndex} 題《${E(item.title)}》· ${E(item.point)}</b>：${E(item.suggestion)}</li>`).join('')}</ul><div class="report-digest-foot"><p class="feedback-note">由各題已生成之 AI 回饋自動彙整，不額外消耗 API。</p><button class="btn small soft" data-action="practice-weaknesses">針對本場弱點再練一場</button></div>`:digest.feedbackCount>0?'<p class="feedback-note">已完成回饋的題目目前未列出額外待改善項目（由各題已生成之 AI 回饋自動彙整，不額外消耗 API）。</p>':answered.length?'<p class="feedback-note">點選「一鍵生成」或各題「生成回饋」，系統會自動在此彙整本場待加強重點清單（不額外消耗 API）。</p>':''}</section>`;
      if(note)note.insertAdjacentHTML('afterend',digestHTML);
      document.querySelectorAll('.report-card').forEach((card,i)=>{
        const q=report.questions[i],a=report.answers.find(x=>x.questionId===q.id);if(!a)return;
        const recordings=[...h.audioURLs.entries()].filter(([key])=>key.startsWith(`${report.id}:${q.id}:`));
        for(const [key,url] of recordings)card.insertAdjacentHTML('beforeend',`<p class="compare-label">保存錄音 · ${key.endsWith(':followup')?'追問':'回答'}</p><audio controls src="${url}" aria-label="回聽保存錄音"></audio>`);
        card.insertAdjacentHTML('beforeend',`<div class="ai-feedback"><div class="section-title"><h3>AI 回饋</h3><button class="btn small" data-action="ai-feedback" data-id="${E(q.id)}">${a.aiFeedback?'重新檢視回饋':'生成回饋'}</button></div>${a.aiFeedback?feedbackHTML(a.aiFeedback,q,a):'<p class="feedback-note">尚未生成。會將本題、回答及程式交給 AI 分析。</p>'}${a.retakeText?`<button class="btn small soft" data-action="ai-compare" data-id="${E(q.id)}">分析重答差異</button>${a.aiComparison?comparisonHTML(a.aiComparison):''}`:''}</div>`);
      });
    }
  }
  function fallbackNoteHTML(meta) { return meta?.fallbackUsed ? `（原 ${E(meta.requestedModel)} 遇限流／異常，已自動切換備援）` : ''; }
  function feedbackHTML(r, q, a) {
    const d = r.data, execNote = feedbackExecutionNote(q, a);
    const tokens = r.meta?.usage?.total_tokens;
    const polish = Array.isArray(d.languagePolish) ? d.languagePolish : [];
    const renderQuote = (quote, label) => {
      if (!quote?.trim()) return '';
      return `<div class="evidence-quote-row"><blockquote class="evidence-quote">${E(quote)}</blockquote><button type="button" class="evidence-jump" data-action="highlight-evidence" data-qid="${E(q.id)}" data-quote="${E(quote)}" title="在上方原文標示此引文">✓ 已核對原文 · 定位</button></div>`;
    };
    const polishHTML = polish.length ? `<div class="polish-block"><h4>英文表達改寫</h4>${polish.map(item => `<div class="polish-card"><div class="polish-orig"><span>原句</span><p>${E(item.original)}</p><button type="button" class="evidence-jump" data-action="highlight-evidence" data-qid="${E(q.id)}" data-quote="${E(item.original)}">定位</button></div><div class="polish-next"><span>建議說法</span><p>${E(item.improved)}</p>${canSpeak() ? `<div class="polish-tts"><button type="button" class="btn small" data-action="tts-speak" data-rate="0.75" data-text="${E(item.improved)}">0.75x 跟讀</button><button type="button" class="btn small soft" data-action="tts-speak" data-rate="1" data-text="${E(item.improved)}">1.0x 播放</button></div>` : ''}</div><small class="polish-reason">${E(item.reason)}</small></div>`).join('')}</div>` : '';
    const auditItems = [
      r.meta?.provider ? providerLabel(r.meta.provider) : '',
      r.meta?.model ? E(r.meta.model) : '',
      r.meta?.fallbackUsed ? `備援自 ${E(r.meta.requestedModel)}` : '',
      Number.isFinite(tokens) ? `${tokens} tokens` : '',
      '引文核對通過',
      execNote ? E(execNote) : '',
    ].filter(Boolean);
    return `<p class="ai-summary">${E(d.summary)}</p><h4>優點</h4>${d.strengths.map(x => `<div class="ai-point"><b>${E(x.point)}</b>${renderQuote(x.evidence, x.point)}</div>`).join('')}<h4>待加強</h4>${d.improvements.map(x => `<div class="ai-point"><b>${E(x.point)}</b><p>${E(x.suggestion)}</p>${renderQuote(x.evidence, x.point)}</div>`).join('')}${polishHTML}${d.unassessed?.length ? `<p class="feedback-note">未評估：${d.unassessed.map(E).join('、')}</p>` : ''}<div class="ai-audit-bar">${auditItems.map(item => `<span>${item}</span>`).join('')}</div>`;
  }
  function comparisonHTML(r) {return `<h4>AI 重答比較</h4><p>${E(r.data.summary)}</p>${r.data.changes.map(x=>`<p><b>${E(x.point)}</b><br>原先：${E(x.before)}<br>重答：${E(x.after)}</p>`).join('')}<p>仍可補充：${r.data.remaining.map(E).join('、')||'無額外項目'}</p>${r.meta?.model?`<small>${r.meta?.provider?`${E(providerLabel(r.meta.provider))} · `:''}${E(r.meta.model)}${fallbackNoteHTML(r.meta)}</small>`:''}`;}
  async function settings() {
    await refresh();
    const o=health?.providers?.openai,g=health?.providers?.gemini;
    const statusTitle=health?.configured?'AI 金鑰已設定':'AI 尚未設定';
    const statusDetail=health
      ?`預設文字供應商：${health.defaultProvider?providerLabel(health.defaultProvider):'尚未設定'}<br>OpenAI：${o?.configured?`已設定（文字 ${E(o.textModel)} · 語音 ${E(o.realtimeModel)}）`:'尚未設定'}<br>Gemini：${g?.configured?`已設定（文字 ${E(g.textModel)} · 僅文字面試）`:'尚未設定'}`
      :'尚未連到後端';
    const demoExact=Boolean(h.getState().demoExactQuestions);
    h.modal('資料、AI 連線與交接',`<div class="dialog-body"><h3>${statusTitle}</h3><p>版本 2.0.0<br>${statusDetail}<br>示範模式隨時可用。AI 模式需要由管理者設定後端金鑰。</p><label class="field"><span>網站存取碼（不是 OpenAI 或 Gemini 金鑰）</span><input id="access-token" name="accessToken" type="password" autocomplete="current-password" placeholder="若管理者有設定才需填入"><small>只存於本次頁面，不會加入備份。</small></label><button class="btn small" data-action="save-access">套用存取碼</button><div class="divider"></div><h3>Demo 展示模式（僅鎖定出題）</h3><label class="field coding-required-toggle" style="margin-bottom:6px"><span><input type="checkbox" id="demo-exact-questions" ${demoExact?'checked':''}> 自選題目時原題直出（不經 AI 改寫）</span></label><p class="feedback-note" style="margin-top:0">僅在「AI 面試 + 自選指定題目」時跳過出題改寫，讓預備好的回答稿與程式碼 100% 對應；追問、即時語音／視訊、引文回饋與重答比較仍全部由真實 AI 執行。</p><div class="divider"></div><h3>完整資料移轉</h3><p>包含履歷、題庫、進行中練習、所有歷史、AI 回饋、重答與保存錄音。備份含個人資料，請妥善保存。金鑰與網站存取碼不包含在內。</p><div class="toolbar"><button class="btn primary" data-action="backup-export">下載完整備份</button><button class="btn" data-action="backup-import">還原完整備份</button></div><input type="file" id="backup-file" accept=".json,application/json" hidden><p class="feedback-note">文字最多 3 MB、錄音總量 50 MB。還原前會驗證完整性並下載目前資料的復原副本。跨裝置仍需自行移交備份檔。</p><div class="divider"></div><button class="btn danger" data-action="clear-data">清除本機資料</button></div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">完成</button></div>`);
  }
  async function exportBackup() { await disconnect();await h.stopMic();await audioWrites; const backup=await createBackup(h.getState(),await listRecordings());h.download(JSON.stringify(backup),'preplab-backup-'+new Date().toISOString().slice(0,10)+'.json','application/json');return backup; }
  async function restore(file) {
    if(file.size>MAX_BACKUP_BYTES)throw Error('備份檔案超過 80 MB。');
    const parsed=await parseBackup(await file.text()),x=parsed.summary;
    h.modal('確認還原完整備份',`<div class="dialog-body"><p>將還原 ${x.questions} 題、${x.sessions} 場紀錄、${x.recordings} 段錄音${x.active?'，以及一場進行中的練習':''}，並取代目前瀏覽器的資料。</p><p>確認後會先下載目前資料的復原備份。${parsed.legacy?'此為舊版資料，沒有包含錄音。':''}</p></div>`,`<div class="dialog-actions"><button class="btn" data-action="close-dialog">取消</button><button id="restore-confirm" class="btn primary">備份目前資料並還原</button></div>`);
    $('#restore-confirm').onclick=()=>task(async()=>{
      await exportBackup();await audioWrites;
      const previous=await listRecordings(),previousState=localStorage.getItem('preplab.v1');
      await replaceRecordings(parsed.recordings);
      try {localStorage.setItem('preplab.v1',JSON.stringify(parsed.state));}catch(e){await replaceRecordings(previous);if(previousState!==null)localStorage.setItem('preplab.v1',previousState);throw Error('儲存空間不足，已還原原有資料。');}
      h.setState(parsed.state);await loadAudio();h.closeDialog();h.go('dashboard');h.toast('完整備份已還原，可以繼續練習');
    });
  }
  document.addEventListener('change',e=>{if(e.target.id==='backup-file'&&e.target.files[0])task(()=>restore(e.target.files[0]));if(e.target.id==='demo-exact-questions'){h.getState().demoExactQuestions=Boolean(e.target.checked);h.save();if(location.hash==='#setup')syncSetupControls();h.toast(e.target.checked?'已開啟 Demo 鎖定出題（AI 自選題目將原題直出）':'已關閉 Demo 鎖定出題（恢復 AI 客製改寫出題）');}});
  document.addEventListener('input',e=>{
    const field=e.target.dataset?.voiceField;if(!field)return;
    const d=h.draft(),q=h.question();if(!d||!q)return;
    d[field]=e.target.value;
    const hiddenEl=$(field==='text'?'#answer':'#followup-answer');
    if(hiddenEl)hiddenEl.value=d[field];
    if(field==='text'){const cc=$('#char-count');if(cc)cc.textContent=`${d.text.replace(/\s+/g,'').length} 字元`;}
    const purpose=field==='text'?'main':'followup';
    if(Array.isArray(d.voiceLog)&&d.voiceLog.some(item=>item.role==='user'&&item.purpose===purpose)){
      upsertVoiceLog(d,{id:field==='text'?'user-main':'user-followup',role:'user',purpose,text:d[field]});
      const bubble=$(`.voice-bubble[data-entry-id="${field==='text'?'user-main':'user-followup'}"] .voice-bubble-text`);
      if(bubble)bubble.textContent=d[field];
    }
    const summary=$('.voice-transcript-edit summary');
    if(summary)summary.textContent=`核對與微調文字稿（主回答 ${d.text.trim().length} 字${d.followupText.trim()?` · 追問 ${d.followupText.trim().length} 字`:''}）`;
    h.save();
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action,id=b.dataset.id;
    if(busy&&!['close-dialog','dismiss-toast','voice-replay','voice-close'].includes(action)){e.preventDefault();e.stopImmediatePropagation();h.toast('正在處理，請稍候。');return;}
    if(voice?.busy&&['next','followup','finish-early','confirm-finish','mic'].includes(action)){e.preventDefault();e.stopImmediatePropagation();h.toast('請先結束語音回答並等待文字紀錄完成，或點「結束語音」。');return;}
    const custom=['settings','save-access','backup-export','backup-import','ai-feedback','ai-feedback-all','ai-compare','practice-weaknesses','practice-top-weaknesses','tts-speak','highlight-evidence','voice-replay','voice-connect','voice-record','voice-play','voice-close'];
    if(action==='followup'&&h.current()?.mode==='ai')custom.push('followup');
    if(!custom.includes(action)) {if(['next','pause','confirm-finish','confirm-clear','tour-start'].includes(action)){disconnect();if(action==='confirm-clear')clearAiAudio();}return;}
    e.preventDefault();e.stopImmediatePropagation();
    if(action==='tts-speak'){const text=b.dataset.text||'',rate=Number(b.dataset.rate)||1;if(!speakEnglish(text,rate))h.toast('目前瀏覽器不支援語音朗讀。');return;}
    if(action==='highlight-evidence'){
      const qid=b.dataset.qid||'',quote=String(b.dataset.quote||'').trim();
      const card=document.querySelector(`.report-card[data-qid="${CSS.escape(qid)}"]`);
      if(!card||!quote){h.toast('找不到對應原文。');return;}
      card.querySelectorAll('.evidence-hit').forEach(el=>{el.replaceWith(document.createTextNode(el.textContent));});
      const norm=s=>s.replace(/\r\n/g,'\n').trim().replace(/^[「『"'`]+|[」』"'`]+$/g,'').replace(/[。，、；：.,;!?]+$/g,'').trim();
      const needle=norm(quote)||quote;
      let matched=null;
      for(const box of card.querySelectorAll('[data-evidence-source]')){
        const raw=box.textContent||'';
        const idx=raw.indexOf(quote)>=0?raw.indexOf(quote):raw.indexOf(needle);
        const len=raw.indexOf(quote)>=0?quote.length:needle.length;
        if(idx>=0){
          const parentDetails=box.closest('details');if(parentDetails)parentDetails.open=true;
          box.innerHTML=E(raw.slice(0,idx))+`<mark class="evidence-hit">${E(raw.slice(idx,idx+len))}</mark>`+E(raw.slice(idx+len));
          matched=box.querySelector('.evidence-hit');
          break;
        }
      }
      if(matched){matched.scrollIntoView({behavior:'smooth',block:'center'});h.toast('已在原文標示引文位置');}
      else h.toast('此引文對應未展開區塊或程式碼，請展開檢視。');
      return;
    }
    if(action==='practice-top-weaknesses'){const stats=computeCrossSessionStats(h.getState().history);const focusText=buildCrossSessionFocusPrompt(stats);if(!focusText){h.toast('尚未累積足夠的 AI 待加強項目。');return;}h.getState().profile.focus=focusText;h.save();h.go('setup');h.toast('已帶入跨場次高頻弱點');return;}
    if(action==='practice-weaknesses'){const s=h.selectedReport();if(!s)return;const focusText=buildFocusPrompt(s);if(!focusText){h.toast('目前尚無待加強重點可帶入。');return;}h.getState().profile.focus=focusText;h.save();h.go('setup');h.toast('已將本場待加強重點帶入「本次想加強的方向」，可調整後開始新練習。');return;}
    if(action==='voice-replay'){
      const audioKey=b.dataset.audioKey||'';
      if(playingAudioKey===audioKey){stopReplay();return;}
      const url=audioKey.startsWith('ai:')?aiAudioURLs.get(audioKey.slice(3)):h.audioURLs.get(audioKey.slice(5));
      if(!url){h.toast('找不到這段語音的本地音檔。');return;}
      stopReplay();
      const player=new Audio(url);replayAudio=player;playingAudioKey=audioKey;paintReplayButtons();
      player.addEventListener('ended',()=>stopReplay(),{once:true});
      player.addEventListener('error',()=>{stopReplay();h.toast('無法播放這段錄音。');},{once:true});
      player.play().catch(()=>{stopReplay();h.toast('瀏覽器暫停了播放，請再試一次。');});
      return;
    }
    if(action==='voice-record'){if(voice?.recording)voice.stop();else if(!h.draft()?.voiceCompleted)voice?.start(h.draft().followupShown?'followup':'main');return;}
    if(action==='voice-close'){disconnect();return;}
    if(action==='voice-play'){voice?.play()?.then(()=>{autoplayBlocked=false;paintVoiceWorkspace();}).catch(()=>h.toast('瀏覽器仍暫停聲音播放，請確認裝置音量或頁面靜音設定。',{tone:'error',duration:10000}));return;}
    if(action==='backup-import'){$('#backup-file').click();return;}
    const busyLabel={followup:'AI 正在生成追問','ai-feedback':'AI 正在生成回饋','ai-compare':'AI 正在分析重答差異','ai-feedback-all':'正在批次生成回饋'}[action];
    task(async()=>{
      if(action==='settings'){await settings();return;}
      if(action==='save-access'){setAccessToken($('#access-token').value);await settings();h.toast(hasAccessToken()?'存取碼已套用':'已清除存取碼');return;}
      if(action==='backup-export'){await exportBackup();h.toast('完整備份已下載');return;}
      if(action==='followup'){
        const s=h.current(),q=h.question(),d=h.draft();if(s.paused||d.followupShown)return;
        if(q?.kind==='coding'){
          h.captureCodeChange?.();
          const hasCodingWork=Boolean(d.text.trim()||h.codingModified?.(q,d)||(d.codeChanges||[]).length||(d.executionHistory||[]).length);
          if(!hasCodingWork)throw Error('請先修改程式、執行測資或輸入解題思路。');
        }else if(!d.text.trim())throw Error('請先輸入回答重點。');
        disconnect();const r=await interviewRequest({action:'followup',provider:s.planMeta?.provider||s.profile?.aiProvider||'auto',model:s.profile?.aiModel||'auto',profile:s.profile,question:q,answer:d},`${s.id}:${q.id}`);
        if(h.current()?.id!==s.id||h.question()?.id!==q.id)return;
        d.followupShown=true;d.followupPrompt=r.data.followup;d.followupMeta=r.meta;h.save();h.render();notifyFallback(r.meta);$('#followup-answer')?.focus();return;
      }
      if(action==='ai-feedback-all'){
        const s=h.selectedReport();if(!s)return;
        const targets=s.questions.map(q=>({q,a:s.answers.find(x=>x.questionId===q.id)})).filter(item=>item.a&&!item.a.aiFeedback);
        if(!targets.length){h.toast('所有已作答題目皆已完成 AI 回饋。');return;}
        const chosenProvider=reportProvider(s),chosenModel=reportModel(s,chosenProvider);
        let okCount=0,failCount=0,stoppedEarly=false;
        for(let i=0;i<targets.length;i++){
          if(location.hash!=='#report'||h.selectedReport()?.id!==s.id)return;
          const {q,a}=targets[i];
          const statusEl=$('#batch-feedback-status');
          if(statusEl)statusEl.textContent=`正在生成第 ${i+1} / ${targets.length} 題（${q.title}）AI 回饋……`;
          try{
            const r=await interviewRequest({action:'feedback',provider:chosenProvider,model:chosenModel,profile:s.profile,question:q,answer:a},`${s.id}:${q.id}`);
            a.aiFeedback=r;okCount++;h.save();
            if(location.hash==='#report'&&h.selectedReport()?.id===s.id)h.render();
            notifyFallback(r.meta);
          }catch(err){
            failCount++;
            const msg=String(err?.message||'');
            if(/金鑰|存取碼|額度|速率|限制|OPENAI_API_KEY|GEMINI_API_KEY/.test(msg)){
              stoppedEarly=true;h.toast(`已生成 ${okCount} 題；第 ${i+1} 題中止：${formatAiErrorMessage(msg)}`,{tone:'error',duration:10000});break;
            }
          }
        }
        if(failCount&&location.hash==='#report'&&h.selectedReport()?.id===s.id)h.render();
        if(!stoppedEarly)h.toast(failCount?`已生成 ${okCount} 題 AI 回饋，另有 ${failCount} 題失敗，可單獨重試。`:`已完成全部 ${okCount} 題 AI 回饋。`);
        return;
      }
      if(action==='ai-feedback'||action==='ai-compare'){
        const s=h.selectedReport(),q=s.questions.find(q=>q.id===id),a=s.answers.find(a=>a.questionId===id);if(!a)return;
        const chosenProvider=reportProvider(s);
        const r=await interviewRequest({action:action==='ai-feedback'?'feedback':'compare',provider:chosenProvider,model:reportModel(s,chosenProvider),profile:s.profile,question:q,answer:action==='ai-feedback'?a:{text:a.retakeText,code:a.retakeCode,language:a.language||'python',followupText:''},...(action==='ai-compare'?{previousAnswer:a}:{})},`${s.id}:${id}`);
        a[action==='ai-feedback'?'aiFeedback':'aiComparison']=r;h.save();h.render();notifyFallback(r.meta);return;
      }
      if(action==='voice-connect'){
        const s=h.current(),q=h.question(),d=h.draft();if(!s||s.paused)return;await disconnect();await h.stopMic();
        const cid=++connectSeq,valid=()=>h.current()?.id===s.id&&h.question()?.id===q.id;
        voice=new InterviewVoice({
          onState:value=>{voiceStatus=value;paintVoiceWorkspace();},
          onAutoplayBlocked:blocked=>{autoplayBlocked=blocked;paintVoiceWorkspace();},
          onError:message=>h.toast(formatAiErrorMessage(message),{tone:'error',duration:10000}),
          onAiDelta:(text,{id:tid,purpose})=>{
            if(!valid())return;
            const entryId=`c${cid}-${tid}`;
            liveAiDelta={id:entryId,purpose,text};
            const liveText=$('#voice-live-bubble .stream-bubble-text');
            if(liveText)liveText.textContent=text;
            else paintStreamFeed();
          },
          onAiMessage:({id:tid,purpose,text})=>{
            if(!valid()||!text.trim())return;
            const entryId=`c${cid}-${tid}`;
            if(liveAiDelta?.id===entryId)liveAiDelta=null;
            upsertVoiceLog(d,{id:entryId,role:'ai',purpose,text});
            if(purpose==='followup'&&!d.followupShown){d.followupShown=true;d.followupPrompt=text;}
            h.save();paintVoiceWorkspace();
          },
          onAiAudio:(blob,{id:tid})=>{
            const entryId=`c${cid}-${tid}`,key=`${s.id}:${q.id}:${entryId}`;
            const old=aiAudioURLs.get(key);if(old)URL.revokeObjectURL(old);
            aiAudioURLs.set(key,URL.createObjectURL(blob));
            if(valid())paintVoiceWorkspace();
          },
          onTranscript:(text,slot)=>{
            if(!valid())return;
            const field=slot==='main'?'text':'followupText',purpose=slot==='main'?'main':'followup';
            d[field]=[d[field],text].filter(Boolean).join('\n');
            upsertVoiceLog(d,{id:slot==='main'?'user-main':'user-followup',role:'user',purpose,text:d[field]});
            const el=$(slot==='main'?'#answer':'#followup-answer');if(el)el.value=d[field];
            h.save();paintVoiceWorkspace();
          },
          onFollowup:prompt=>{if(!valid()||d.followupShown||!prompt.trim())return;d.followupShown=true;d.followupPrompt=prompt;h.save();paintVoiceWorkspace();},
          onRecording:async(blob,slot)=>{const secs=voice?.startedAt?Math.max(0,(Date.now()-voice.startedAt)/1000):0;if(secs>0&&valid()){d.recordingDurationSec=(d.recordingDurationSec||0)+Math.round(secs);h.save();}await saveAudio(blob,{sessionId:s.id,questionId:q.id,slot});if(valid())paintVoiceWorkspace();},
          onTurnSettled:({purpose})=>{if(valid()&&purpose==='acknowledge'){d.voiceCompleted=true;h.save();paintVoiceWorkspace();}},
          onRemoteStream:stream=>{currentRemoteStream=stream;avatar?.attachRemoteStream(stream);paintAvatarStatus();},
        });
        const voiceTask=voice.connect({profile:s.profile,question:q,followupPrompt:d.followupShown?d.followupPrompt:''});
        connectAvatarIfReady().catch(()=>{});
        await voiceTask;
      }
    }, busyLabel ? { button: b, busyText: busyLabel } : {});
  },true);
  window.addEventListener('hashchange',()=>{if(location.hash!=='#room')disconnect();});
  window.addEventListener('beforeunload',()=>disconnect());
  async function runGuideResearch({ company, query, button, cacheKey = 'guideResearch', viewHash = '#company/research' }) {
    await task(async () => {
      const s = h.getState();
      const chosenProvider = reportProvider({ profile: s.profile });
      const chosenModel = reportModel({ profile: s.profile }, chosenProvider);
      const r = await researchRequest({
        provider: chosenProvider,
        model: chosenModel,
        company: company.name,
        role: s.profile?.role || company.defaultRole,
        query,
      }, `${cacheKey}:${company.id}:${Date.now()}`);
      s[cacheKey] ??= {};
      s[cacheKey][company.id] = r;
      s.companyData ??= {};
      s.companyData[company.id] ??= {};
      s.companyData[company.id][cacheKey] = r;
      h.save();
      notifyFallback(r.meta);
      if (location.hash === viewHash || (viewHash === '#company/research' && location.hash === '#guide')) h.render();
      const count = Array.isArray(r.data?.sources) ? r.data.sources.length : 0;
      h.toast(count ? `已完成整理，附上 ${count} 個可點擊的真實搜尋來源。` : '已完成整理，但未取得搜尋引註網址，請配合已查證連結閱讀。');
    }, { button, busyText: 'AI 正在連網搜尋與整理' });
  }
  async function requestAutoFollowup(s, q, d, { button } = {}) {
    await task(async () => {
      if (s.paused || d.followupShown) return;
      if (!d.text?.trim() && !h.audioURLs.has(`${s.id}:${q.id}:main`)) return;
      const r = await interviewRequest({
        action: 'followup',
        provider: s.planMeta?.provider || s.profile?.aiProvider || 'auto',
        model: s.profile?.aiModel || 'auto',
        profile: s.profile,
        question: q,
        answer: d,
      }, `${s.id}:${q.id}`);
      if (h.current()?.id !== s.id || h.question()?.id !== q.id) return;
      d.followupShown = true;
      d.followupPrompt = r.data.followup;
      d.followupMeta = r.meta;
      h.save();
      h.render();
      notifyFallback(r.meta);
      $('#room-draft-input')?.focus();
    }, button ? { button, busyText: '面試官思考追問中' } : {});
  }
  async function generateCompany({ companyName, role, notes = '', questionCount = 5, provider, model, button } = {}) {
    let result = null;
    await task(async () => {
      const s = h.getState();
      const chosenProvider = provider || reportProvider({ profile: s.profile });
      const chosenModel = model || reportModel({ profile: s.profile }, chosenProvider);
      const r = await companyGenerateRequest({
        provider: chosenProvider,
        model: chosenModel,
        companyName,
        role,
        notes,
        questionCount,
      }, `company-gen:${companyName}:${role}:${Date.now()}`);
      notifyFallback(r.meta);
      result = r;
    }, { button, busyText: 'AI 正在連網查證並組裝公司工作區' });
    return result;
  }
  async function ready(){await refresh();try{await loadAudio();}catch(e){h.toast(e.message);}h.render();}
  return {
    afterRender,start,task,ready,disconnect,runGuideResearch,generateCompany,requestAutoFollowup,
    getHealth:()=>health,
    getDefaultProvider:()=>reportProvider({profile:h.getState().profile}),
    getModelCatalog:()=>({modelLabels:MODEL_LABELS,modelsFor,resolveProvider:resolveClientProvider,providerLabel}),
    paintVoiceTimer,paintStream,paintStreamFeed,saveAudio,loadAudio,
    deleteSessionRecordings,clearRecordings,waitAudio:()=>audioWrites,
    isBusy:()=>busy||!!voice?.busy,
    isRealtimeReady:()=>Boolean(!health||health.realtimeConfigured),
    isVoiceConnected:()=>Boolean(voice&&!voice.closed),
    isVoiceRecording:()=>Boolean(voice?.recording),
    isVoicePending:()=>Boolean(voice?.pending),
    isAvatarConfigured,
    getAvatarStatus:()=>avatarStatus,
    isAvatarEnabled:()=>avatarEnabled,
    toggleAvatarStream,
    disconnectAvatar,
    syncAvatarBindings,
    getVoiceStream:()=>voice?.stream||null,
    getVoiceStage:()=>{const s=h.current(),q=h.question(),d=h.draft();return (s&&q&&d)?buildAiStage(s,q,d):null;},
    getProviderLabel:()=>{const s=h.current();return providerLabel(s?.planMeta?.provider||resolveClientProvider(s?.profile?.aiProvider));},
    syncVoiceWaveform:()=>{if(voice?.recording&&voice?.stream)h.startWaveform?.(voice.stream);else if(!h.isLocalRecording?.())h.stopWaveform?.();},
  };
}
