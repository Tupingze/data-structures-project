/** Versioned, portable backups. Validation never silently truncates or drops data. */
export const BACKUP_FORMAT_VERSION = 1;
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
export const MAX_BACKUP_BYTES = 80 * 1024 * 1024;
export const MAX_STATE_BYTES = 3 * 1024 * 1024;
export const MAX_RECORDINGS = 2000;
const MAX_DEPTH = 40;
const badNames = new Set(['__proto__', 'prototype', 'constructor']);
const secretNames = new Set(['apikey', 'openaiapikey', 'geminiapikey', 'simliapikey', 'accesstoken', 'appaccesstoken', 'authorization', 'clientsecret', 'secretkey', 'bearertoken']);
const fail = (message) => { throw new Error(message); };
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const bytes = (value) => new TextEncoder().encode(value).byteLength;

function inspectJSON(value, depth = 0, seen = new Set()) {
  if (depth > MAX_DEPTH) fail('備份資料巢狀層級過深。');
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return;
  if (typeof value === 'number' && Number.isFinite(value)) return;
  if (typeof value !== 'object') fail('備份只能包含可保存的 JSON 資料。');
  if (seen.has(value)) fail('備份資料包含循環參照。');
  const proto = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && proto !== Object.prototype && proto !== null) fail('備份包含不支援的物件。');
  seen.add(value);
  for (const key of Object.keys(value)) {
    if (badNames.has(key)) fail('備份包含不安全的欄位名稱。');
    if (secretNames.has(key.replace(/[-_\s]/g, '').toLowerCase())) fail('備份中不可包含 API 金鑰或登入憑證。請先移除機密設定。');
    inspectJSON(value[key], depth + 1, seen);
  }
  seen.delete(value);
}

function text(value, field, max = 30000, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(`${field}格式不正確或過長。`);
}
function identifier(value, field) {
  text(value, field, 200, true);
  if (badNames.has(value) || /[\u0000-\u001f]/.test(value)) fail(`${field}含不支援的識別字。`);
}
function date(value, field) {
  if (typeof value !== 'string' || value.length > 50 || !Number.isFinite(Date.parse(value))) fail(`${field}日期格式不正確。`);
}
function profile(value) {
  if (!isObject(value)) fail('面試背景格式不正確。');
  for (const key of ['name', 'role', 'difficulty', 'resume', 'jd']) {
    if (value[key] !== undefined) text(value[key], `面試背景 ${key}`, key === 'resume' || key === 'jd' ? 30000 : 300);
  }
  if (value.focus !== undefined) text(value.focus, '面試背景 focus', 2000);
  if (value.companyId !== undefined) identifier(value.companyId, '目標公司代碼');
  if (value.companyName !== undefined) text(value.companyName, '目標公司名稱', 120);
  if (value.mode !== undefined && !['demo', 'ai', 'live'].includes(value.mode)) fail('練習模式格式不正確。');
  if (value.aiProvider !== undefined && !['auto', 'openai', 'gemini'].includes(value.aiProvider)) fail('AI 供應商格式不正確。');
  if (value.interviewLanguage !== undefined && !['zh', 'bilingual', 'en'].includes(value.interviewLanguage)) fail('面試語言格式不正確。');
  if (value.aiModel !== undefined) text(value.aiModel, 'AI 模型', 100);
  if (value.count !== undefined && (!Number.isInteger(value.count) || value.count < 1 || value.count > 100)) fail('練習題數格式不正確。');
}
function question(value) {
  if (!isObject(value)) fail('題目格式不正確。');
  identifier(value.id, '題目編號');
  for (const key of ['title', 'category', 'level', 'prompt', 'code', 'followup', 'hint']) text(value[key], `題目 ${key}`, key === 'code' ? 50000 : 30000, key === 'title' || key === 'prompt');
  if (!['基礎', '進階'].includes(value.level)) fail('題目難度格式不正確。');
  if (!Array.isArray(value.checks) || value.checks.length > 100) fail('題目提示規則格式不正確。');
  for (const check of value.checks) {
    if (!isObject(check)) fail('題目提示規則格式不正確。');
    text(check.label, '提示名稱', 500);
    if (!Array.isArray(check.keywords) || check.keywords.length > 100) fail('提示字詞格式不正確。');
    check.keywords.forEach((keyword) => text(keyword, '提示字詞', 1000));
  }
  if (value.kind !== undefined && !['discussion', 'code-review', 'coding'].includes(value.kind)) fail('題目類型格式不正確。');
  if (value.companyId !== undefined) text(value.companyId, '適用公司', 100);
  if (value.starterCode !== undefined) {
    if (!isObject(value.starterCode)) fail('不同語言的起始程式格式不正確。');
    for (const language of ['python', 'c', 'cpp']) if (value.starterCode[language] !== undefined) text(value.starterCode[language], `${language} 起始程式`, 30000);
  }
  if (value.testCases !== undefined) {
    if (!Array.isArray(value.testCases) || value.testCases.length > 10) fail('程式題範例測資格式不正確。');
    for (const item of value.testCases) {
      if (!isObject(item)) fail('程式題範例測資格式不正確。');
      text(item.label, '測資名稱', 300, true);
      text(item.input, '測資輸入', 2000);
      text(item.expected, '預期輸出', 2000);
    }
  }
  if (value.reasoningChecks !== undefined) {
    if (!Array.isArray(value.reasoningChecks) || value.reasoningChecks.length > 30) fail('程式題思路檢查項目格式不正確。');
    for (const check of value.reasoningChecks) {
      if (!isObject(check)) fail('程式題思路檢查項目格式不正確。');
      text(check.label, '思路檢查名稱', 300, true);
      if (!Array.isArray(check.keywords) || check.keywords.length > 30) fail('程式題思路檢查字詞格式不正確。');
      check.keywords.forEach((keyword) => text(keyword, '思路檢查字詞', 100));
    }
  }
  if (value.kind === 'coding' && (!value.code?.trim() || !Array.isArray(value.testCases) || value.testCases.length === 0)) fail('程式挑戰需要起始程式與至少一個範例測資。');
}
/** Shared import validation. Return the original object without dropping extensions. */
export function validateQuestion(value) {
  inspectJSON(value);
  question(value);
  return value;
}
function questionList(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) fail('題庫必須包含 1–100 題。');
  const ids = new Set();
  for (const q of value) { question(q); if (ids.has(q.id)) fail('同一題庫內的題目編號不能重複。'); ids.add(q.id); }
  return ids;
}
function aiList(value, label, fields = null) {
  if (!Array.isArray(value) || value.length > 100) fail(`${label}格式不正確。`);
  for (const item of value) {
    if (!fields) { text(item, label); continue; }
    if (!isObject(item)) fail(`${label}項目格式不正確。`);
    for (const field of fields) text(item[field], `${label} ${field}`, 100000);
  }
}
function aiResult(value, comparison) {
  const label = comparison ? 'AI 重答比較' : 'AI 回饋';
  if (!isObject(value) || !isObject(value.data) || !isObject(value.meta)) fail(`${label}格式不正確。`);
  text(value.data.summary, `${label}摘要`);
  text(value.meta.model, `${label}模型`, 200, true);
  if (value.meta.promptVersion !== undefined) text(value.meta.promptVersion, `${label}提示詞版本`, 200);
  if (value.meta.generatedAt !== undefined) date(value.meta.generatedAt, `${label}建立`);
  if (value.meta.usage !== undefined && value.meta.usage !== null) {
    if (!isObject(value.meta.usage)) fail(`${label}用量格式不正確。`);
    for (const key of ['input_tokens', 'output_tokens', 'total_tokens']) {
      const count = value.meta.usage[key];
      if (count !== undefined && (!Number.isSafeInteger(count) || count < 0)) fail(`${label}用量格式不正確。`);
    }
  }
  if (comparison) {
    aiList(value.data.changes, `${label}變化`, ['point', 'before', 'after']);
    aiList(value.data.remaining, `${label}待改善項目`);
  } else {
    aiList(value.data.strengths, `${label}優點`, ['point', 'evidence']);
    aiList(value.data.improvements, `${label}建議`, ['point', 'evidence', 'suggestion']);
    if (value.data.languagePolish !== undefined) aiList(value.data.languagePolish, `${label}英文表達改寫`, ['original', 'improved', 'reason']);
    aiList(value.data.unassessed, `${label}未評估項目`);
  }
}
function answer(value) {
  if (!isObject(value)) fail('回答格式不正確。');
  for (const key of ['text', 'code', 'followupText', 'followupPrompt', 'retakeText', 'retakeCode']) {
    if (value[key] !== undefined) text(value[key], `回答 ${key}`, 100000);
  }
  if (value.followupShown !== undefined && typeof value.followupShown !== 'boolean') fail('追問狀態格式不正確。');
  if (value.codeChanges !== undefined) {
    if (!Array.isArray(value.codeChanges) || value.codeChanges.length > 1200) fail('程式版本紀錄數量不正確。');
    for (const change of value.codeChanges) {
      if (!isObject(change) || !Number.isSafeInteger(change.at) || change.at < 0 || !Number.isSafeInteger(change.start) || change.start < 0 || !Number.isSafeInteger(change.deleteCount) || change.deleteCount < 0) fail('程式版本紀錄格式不正確。');
      text(change.insert, '程式版本內容', 20000);
    }
  }
  if (value.codeChangesTruncated !== undefined && typeof value.codeChangesTruncated !== 'boolean') fail('程式版本紀錄狀態格式不正確。');
  if (value.voiceCompleted !== undefined && typeof value.voiceCompleted !== 'boolean') fail('語音完成狀態格式不正確。');
  if (value.recordingDurationSec !== undefined && (!Number.isFinite(value.recordingDurationSec) || value.recordingDurationSec < 0 || value.recordingDurationSec > 36000)) fail('錄音時長格式不正確。');
  if (value.voiceLog !== undefined) {
    if (!Array.isArray(value.voiceLog) || value.voiceLog.length > 20) fail('語音對話紀錄數量不正確。');
    for (const entry of value.voiceLog) {
      if (!isObject(entry) || typeof entry.id !== 'string' || entry.id.length > 120) fail('語音對話紀錄格式不正確。');
      if (!['ai', 'user'].includes(entry.role) || !['question', 'main', 'followup', 'acknowledge'].includes(entry.purpose)) fail('語音對話角色或階段不正確。');
      text(entry.text, '語音對話內容', 20000);
    }
  }
  // Null denotes no result. A present result must support every report renderer field.
  if (value.aiFeedback != null) aiResult(value.aiFeedback, false);
  if (value.aiComparison != null) aiResult(value.aiComparison, true);
}
function validateHttpUrl(value, field) {
  text(value, field, 2048, true);
  let parsed;
  try { parsed = new URL(value); } catch { fail(`${field}網址格式不正確。`); }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') fail(`${field}僅支援 http 或 https 網址。`);
}
function customCompany(value) {
  if (!isObject(value)) fail('自訂公司資料格式不正確。');
  identifier(value.id, '自訂公司代碼');
  if (value.id === 'mediatek') fail('不可覆寫內建公司代碼 mediatek。');
  text(value.name, '公司名稱', 120, true);
  text(value.shortName, '公司簡稱', 40, true);
  text(value.mark, '公司代號', 4, true);
  if (value.tagline !== undefined) text(value.tagline, '公司簡介', 200);
  if (value.subtitle !== undefined) text(value.subtitle, '公司副標', 200);
  if (value.defaultRole !== undefined) text(value.defaultRole, '預設職務', 200);
  if (value.defaultJd !== undefined) text(value.defaultJd, '預設職缺說明', 12000);
  if (value.defaultSearchQuery !== undefined) text(value.defaultSearchQuery, '預設搜尋詞', 200);
  if (value.origin !== undefined && !['ai', 'external-llm', 'manual'].includes(value.origin)) fail('公司建立來源格式不正確。');
  if (value.createdAt !== undefined) date(value.createdAt, '公司建立');
  if (value.stages !== undefined) {
    if (!Array.isArray(value.stages) || value.stages.length > 6) fail('公司準備流程格式不正確。');
  }
  if (value.checklist !== undefined) {
    if (!Array.isArray(value.checklist) || value.checklist.length > 20) fail('公司行前清單格式不正確。');
  }
  if (value.sources !== undefined) {
    if (!Array.isArray(value.sources) || value.sources.length > 20) fail('公司來源連結數量過多。');
    for (const src of value.sources) {
      if (!isObject(src)) fail('公司來源格式不正確。');
      validateHttpUrl(src.url, '公司來源');
    }
  }
  if (value.quickSearchLinks !== undefined) {
    if (!Array.isArray(value.quickSearchLinks) || value.quickSearchLinks.length > 10) fail('快速搜尋連結數量過多。');
    for (const link of value.quickSearchLinks) {
      if (!isObject(link)) fail('快速搜尋連結格式不正確。');
      validateHttpUrl(link.url, '快速搜尋連結');
    }
  }
}
function session(value, active) {
  if (!isObject(value)) fail('面試紀錄格式不正確。');
  identifier(value.id, '面試編號');
  if (value.companyId !== undefined) identifier(value.companyId, '面試公司代碼');
  if (value.companyName !== undefined) text(value.companyName, '面試公司名稱', 120);
  profile(value.profile);
  date(value.startedAt, '面試開始');
  if (value.finishedAt !== undefined) date(value.finishedAt, '面試完成');
  if (!active && !value.finishedAt) fail('已完成紀錄缺少完成時間。');
  const ids = questionList(value.questions);
  if (!Number.isInteger(value.index) || value.index < 0 || value.index >= value.questions.length) fail('面試題目進度格式不正確。');
  if (value.elapsed !== undefined && (!Number.isFinite(value.elapsed) || value.elapsed < 0)) fail('面試計時格式不正確。');
  if (value.paused !== undefined && typeof value.paused !== 'boolean') fail('面試暫停狀態格式不正確。');
  if (value.mode !== undefined && !['demo', 'ai', 'live'].includes(value.mode)) fail('練習模式格式不正確。');
  if (value.liveRawPack !== undefined) text(value.liveRawPack, 'Live 紀錄包原文', 120000);
  if (!Array.isArray(value.answers) || value.answers.length > value.questions.length) fail('面試回答數量不正確。');
  const answered = new Set();
  for (const a of value.answers) {
    answer(a);
    if (!ids.has(a.questionId) || answered.has(a.questionId)) fail('回答對應的題目不存在或重複。');
    answered.add(a.questionId);
  }
  if (!isObject(value.drafts)) fail('回答草稿格式不正確。');
  for (const [id, draft] of Object.entries(value.drafts)) {
    if (!ids.has(id)) fail('草稿對應的題目不存在。');
    answer(draft);
  }
  return ids;
}

export function validateState(state) {
  inspectJSON(state);
  if (!isObject(state)) fail('備份缺少應用程式資料。');
  if (bytes(JSON.stringify(state)) > MAX_STATE_BYTES) fail('文字資料超過 3 MB，無法安全還原到瀏覽器。請先分別匯出舊紀錄。');
  profile(state.profile);
  questionList(state.questions);
  if (!Array.isArray(state.history) || state.history.length > 500) fail('歷史紀錄最多可還原 500 場。');
  const sessions = new Map();
  for (const entry of state.history) {
    if (sessions.has(entry.id)) fail('面試編號重複。');
    sessions.set(entry.id, session(entry, false));
  }
  if (state.active !== null) {
    if (sessions.has(state.active?.id)) fail('進行中的面試編號與歷史紀錄重複。');
    const ids = session(state.active, true);
    sessions.set(state.active.id, ids);
  }
  if (state.pinnedQuestionIds !== undefined) {
    if (!Array.isArray(state.pinnedQuestionIds) || state.pinnedQuestionIds.length > 5) fail('自選待練題目清單最多 5 題。');
    state.pinnedQuestionIds.forEach((qid) => identifier(qid, '自選題目編號'));
  }
  if (state.interviewTargetDate !== undefined && state.interviewTargetDate !== '') {
    if (typeof state.interviewTargetDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(state.interviewTargetDate)) fail('目標面試日期格式不正確。');
  }
  if (state.selectedCompany !== undefined && state.selectedCompany !== null) {
    identifier(state.selectedCompany, '目標公司');
  }
  if (state.demoExactQuestions !== undefined && typeof state.demoExactQuestions !== 'boolean') {
    fail('Demo 鎖定出題設定格式不正確。');
  }
  if (state.customCompanies !== undefined) {
    if (!Array.isArray(state.customCompanies) || state.customCompanies.length > 12) fail('自訂公司最多 12 家。');
    const customIds = new Set();
    for (const item of state.customCompanies) {
      customCompany(item);
      if (customIds.has(item.id)) fail('自訂公司代碼重複。');
      customIds.add(item.id);
    }
  }
  if (state.companyData !== undefined) {
    if (!isObject(state.companyData)) fail('公司模組資料格式不正確。');
    for (const [cid, bucket] of Object.entries(state.companyData)) {
      identifier(cid, '公司代碼');
      if (!isObject(bucket)) fail('公司模組資料項目格式不正確。');
      if (bucket.pinnedQuestionIds !== undefined) {
        if (!Array.isArray(bucket.pinnedQuestionIds) || bucket.pinnedQuestionIds.length > 5) fail('自選待練題目清單最多 5 題。');
        bucket.pinnedQuestionIds.forEach((qid) => identifier(qid, '自選題目編號'));
      }
      if (bucket.interviewTargetDate !== undefined && bucket.interviewTargetDate !== '') {
        if (typeof bucket.interviewTargetDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(bucket.interviewTargetDate)) fail('目標面試日期格式不正確。');
      }
      if (bucket.prepCycleStartedAt !== undefined && bucket.prepCycleStartedAt !== null) {
        date(bucket.prepCycleStartedAt, '新一輪開始');
      }
      if (bucket.customStages !== undefined && bucket.customStages !== null) {
        if (!Array.isArray(bucket.customStages) || bucket.customStages.length > 6) fail('自訂準備流程格式不正確。');
      }
      if (bucket.customChecklist !== undefined && bucket.customChecklist !== null) {
        if (!Array.isArray(bucket.customChecklist) || bucket.customChecklist.length > 20) fail('自訂行前清單格式不正確。');
      }
      if (bucket.customEnglishExpectation !== undefined && bucket.customEnglishExpectation !== null && !isObject(bucket.customEnglishExpectation)) {
        fail('自訂英文要求格式不正確。');
      }
    }
  }
  return sessions;
}

/** Stable key order makes integrity verification independent of JSON formatting. */
export function canonicalJSON(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalJSON).join(',') + ']';
  return '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + canonicalJSON(value[key])).join(',') + '}';
}
async function checksum(value) {
  if (!globalThis.crypto?.subtle) fail('此瀏覽器無法驗證備份。請使用 HTTPS 或 localhost 開啟網站。');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalJSON(value)));
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
function toBase64(buffer) {
  const data = new Uint8Array(buffer);
  let result = '';
  for (let offset = 0; offset < data.length; offset += 32768) result += String.fromCharCode(...data.subarray(offset, offset + 32768));
  return btoa(result);
}
function fromBase64(value, expected) {
  if (typeof value !== 'string' || value.length !== Math.ceil(expected / 3) * 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) fail('錄音編碼不正確。');
  let raw;
  try { raw = atob(value); } catch { fail('錄音編碼不正確。'); }
  if (raw.length !== expected) fail('錄音大小與內容不符。');
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

export function validateRecording(record) {
  if (!isObject(record)) fail('錄音資料格式不正確。');
  identifier(record.id, '錄音編號');
  identifier(record.sessionId, '錄音面試編號');
  identifier(record.questionId, '錄音題目編號');
  date(record.createdAt, '錄音建立');
  if (!(record.blob instanceof Blob)) fail('錄音缺少二進位內容。');
  if (record.blob.size > MAX_AUDIO_BYTES) fail('單一錄音超過 50 MB。');
  if (record.blob.type && !/^audio\/[a-z0-9.+-]+(?:;[^\r\n]*)?$/i.test(record.blob.type)) fail('只支援音訊格式的錄音。');
  const { blob, ...metadata } = record;
  inspectJSON(metadata);
  return record;
}
export function validateRecordings(records) {
  if (!Array.isArray(records) || records.length > MAX_RECORDINGS) fail('錄音數量超過 2000 筆。');
  let total = 0;
  const ids = new Set();
  for (const record of records) {
    validateRecording(record);
    if (ids.has(record.id)) fail('錄音編號重複。');
    ids.add(record.id);
    total += record.blob.size;
    if (total > MAX_AUDIO_BYTES) fail('錄音總量超過 50 MB。請先匯出備份並整理舊紀錄。');
  }
  return total;
}
function validateReferences(records, sessions) {
  for (const r of records) if (!sessions.get(r.sessionId)?.has(r.questionId)) fail('錄音對應的面試或題目不存在，無法無損還原。');
}

export async function createBackup(state, recordings = []) {
  const sessions = validateState(state);
  validateRecordings(recordings);
  validateReferences(recordings, sessions);
  const packed = [];
  for (const { blob, ...metadata } of recordings) packed.push({ ...metadata, mimeType: blob.type, size: blob.size, encoding: 'base64', data: toBase64(await blob.arrayBuffer()) });
  const payload = { app: 'PrepLab', formatVersion: BACKUP_FORMAT_VERSION, appVersion: '2.0.0', exportedAt: new Date().toISOString(), state: JSON.parse(JSON.stringify(state)), recordings: packed };
  const result = { ...payload, checksum: { algorithm: 'SHA-256', value: await checksum(payload) } };
  if (bytes(JSON.stringify(result)) > MAX_BACKUP_BYTES) fail('完整備份超過 80 MB。');
  return result;
}

/** Validates everything before returning. Callers must not overwrite stores before this resolves. */
export async function parseBackup(input) {
  let data;
  if (typeof input === 'string') {
    if (bytes(input) > MAX_BACKUP_BYTES) fail('備份檔案超過 80 MB。');
    try { data = JSON.parse(input); } catch { fail('備份不是有效的 JSON 檔案。'); }
  } else {
    inspectJSON(input);
    if (bytes(JSON.stringify(input)) > MAX_BACKUP_BYTES) fail('備份檔案超過 80 MB。');
    data = JSON.parse(JSON.stringify(input));
  }
  inspectJSON(data);
  if (!isObject(data)) fail('備份格式不正確。');
  if (!Object.hasOwn(data, 'app') && Object.hasOwn(data, 'profile') && Object.hasOwn(data, 'questions') && Object.hasOwn(data, 'history')) {
    validateState(data);
    return { state: data, recordings: [], legacy: true, summary: { questions: data.questions.length, sessions: data.history.length, active: Boolean(data.active), recordings: 0, audioBytes: 0 } };
  }
  if (data.app !== 'PrepLab') fail('這不是 PrepLab 完整備份。');
  if (data.formatVersion !== BACKUP_FORMAT_VERSION) fail('備份版本不支援，請使用對應或更新版本的 PrepLab 還原。');
  date(data.exportedAt, '備份匯出');
  const { checksum: saved, ...payload } = data;
  if (!isObject(saved) || saved.algorithm !== 'SHA-256' || typeof saved.value !== 'string' || !/^[a-f0-9]{64}$/.test(saved.value)) fail('備份缺少有效的完整性檢查碼。');
  if (await checksum(payload) !== saved.value) fail('備份完整性檢查失敗，檔案可能受損或遭到修改。');
  const sessions = validateState(data.state);
  if (!Array.isArray(data.recordings) || data.recordings.length > MAX_RECORDINGS) fail('錄音清單格式或數量不正確。');
  const recordings = [];
  let total = 0;
  for (const r of data.recordings) {
    if (!isObject(r) || r.encoding !== 'base64' || !Number.isInteger(r.size) || r.size < 0 || r.size > MAX_AUDIO_BYTES || typeof r.mimeType !== 'string') fail('錄音格式不正確。');
    total += r.size;
    if (total > MAX_AUDIO_BYTES) fail('錄音總量超過 50 MB。');
    const { data: base64, encoding, size, mimeType, ...metadata } = r;
    const blob = new Blob([fromBase64(base64, size)], { type: mimeType });
    if (blob.type !== mimeType) fail('錄音 MIME 類型格式不正確。');
    recordings.push({ ...metadata, blob });
  }
  validateRecordings(recordings);
  validateReferences(recordings, sessions);
  return { state: data.state, recordings, legacy: false, summary: { questions: data.state.questions.length, sessions: data.state.history.length, active: Boolean(data.state.active), recordings: recordings.length, audioBytes: total } };
}
