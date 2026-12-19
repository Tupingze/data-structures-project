/**
 * Honest, verifiable spoken-expression metrics and technical vocabulary glossary.
 * Computes only measurable text/duration metrics (WPM, filler words) and provides
 * browser-native speechSynthesis shadowing plus static IPA pronunciation guides.
 * Never fabricates accent or phoneme-level pronunciation scores.
 */

const EN_FILLERS = [
  { phrase: 'you know', pattern: /\byou know\b/gi },
  { phrase: 'i mean', pattern: /\bi mean\b/gi },
  { phrase: 'kind of', pattern: /\bkind of\b/gi },
  { phrase: 'sort of', pattern: /\bsort of\b/gi },
  { phrase: 'basically', pattern: /\bbasically\b/gi },
  { phrase: 'actually', pattern: /\bactually\b/gi },
  { phrase: 'literally', pattern: /\bliterally\b/gi },
  { phrase: 'like', pattern: /\blike\b/gi },
  { phrase: 'um', pattern: /\bum+\b/gi },
  { phrase: 'uh', pattern: /\buh+\b/gi },
  { phrase: 'er', pattern: /\ber+\b/gi },
];

const ZH_FILLERS = [
  { phrase: '然後', pattern: /然後/g },
  { phrase: '就是', pattern: /就是/g },
  { phrase: '那個', pattern: /那個/g },
  { phrase: '呃', pattern: /呃+/g },
  { phrase: '嗯', pattern: /嗯+/g },
];

export const INTERVIEW_LANGUAGE_OPTIONS = [
  { value: 'bilingual', label: '中英混合', desc: '技術追問與回饋採繁中說明，關鍵句與回答示範附英文。' },
  { value: 'zh', label: '繁體中文', desc: '全程繁體中文，專有名詞保留英文。' },
  { value: 'en', label: 'English', desc: '全程英文提問、追問與工程英文回饋。' },
];

export const TECH_GLOSSARY = [
  { term: 'volatile', ipa: '/ˈvɒl.ə.taɪl/', stress: 'VOL-uh-tile', zh: '易變的（硬體暫存器關鍵字）', note: '重音在第一音節 VOL，結尾唸 -tile。' },
  { term: 'mutex', ipa: '/ˈmjuː.tɛks/', stress: 'MYOO-teks', zh: '互斥鎖', note: '來自 mutual exclusion，前半唸 myoo。' },
  { term: 'semaphore', ipa: '/ˈsɛm.ə.fɔːr/', stress: 'SEM-uh-for', zh: '號誌', note: '重音在 SEM，尾音像 for。' },
  { term: 'interrupt', ipa: '/ˌɪn.təˈrʌpt/', stress: 'in-tuh-RUPT', zh: '中斷', note: '重音在第三音節 RUPT。' },
  { term: 'contiguous', ipa: '/kənˈtɪɡ.ju.əs/', stress: 'kun-TIG-yoo-us', zh: '連續的（記憶體配置）', note: '唸 kun-TIG，不要唸成 con-ti-gu-ous 平調。' },
  { term: 'latency', ipa: '/ˈleɪ.tən.si/', stress: 'LAY-tun-see', zh: '延遲', note: '重音在 LAY，不是 lah-ten-cy。' },
  { term: 'cache', ipa: '/kæʃ/', stress: 'CASH', zh: '快取', note: '同 cash，單音節，沒有「key-sh」。' },
  { term: 'deprecated', ipa: '/ˈdɛp.rə.keɪ.tɪd/', stress: 'DEP-ruh-kay-tid', zh: '已棄用', note: '開頭是 DEP，不是 deep。' },
  { term: 'heuristic', ipa: '/hjʊəˈrɪs.tɪk/', stress: 'hyoo-RIS-tik', zh: '啟發式方法', note: '重音在 RIS，開頭有輕微 h 音。' },
  { term: 'algorithm', ipa: '/ˈæl.ɡə.rɪð.əm/', stress: 'AL-guh-ri-thum', zh: '演算法', note: 'th 為有聲齒音 /ð/，重音在 AL。' },
  { term: 'asynchronous', ipa: '/eɪˈsɪŋ.krə.nəs/', stress: 'ay-SING-kruh-nus', zh: '非同步', note: '開頭明確唸 ay-，區分 synchronous。' },
  { term: 'queue', ipa: '/kjuː/', stress: 'KYOO', zh: '佇列', note: '單音節，發音同字母 Q。' },
  { term: 'endianness', ipa: '/ˈɛn.di.ən.nəs/', stress: 'EN-dee-un-nus', zh: '位元組序', note: '重音在 EN。' },
  { term: 'pointer', ipa: '/ˈpɔɪn.tər/', stress: 'POIN-tur', zh: '指標', note: '清晰發出 /t/ 與結尾 r 音。' },
  { term: 'daemon', ipa: '/ˈdiː.mən/', stress: 'DEE-mun', zh: '常駐程式', note: '同 demon，不是 day-mon。' },
  { term: 'malloc', ipa: '/ˈmæl.ɒk/', stress: 'MAL-ok', zh: '動態配置記憶體', note: '兩個音節 MAL-ok，對應 memory alloc。' },
];

export const SHADOWING_SENTENCES = [
  {
    category: '澄清需求',
    zh: '確認輸入範圍與邊界條件',
    en: 'Before jumping into the implementation, could I clarify the input constraints and edge cases?',
  },
  {
    category: '專案分工',
    zh: '清楚區分自己負責的部分與驗證方式',
    en: 'In that project, I owned the ring buffer module and verified it under concurrent stress tests.',
  },
  {
    category: '複雜度分析',
    zh: '解釋時間與空間複雜度的取捨',
    en: 'This runs in O(n) time and O(n) space; with tight memory, we can sort in place.',
  },
  {
    category: '記憶體與指標',
    zh: '說明回傳區域變數指標的風險',
    en: 'Returning the address of a local variable leaves a dangling pointer once the stack frame exits.',
  },
  {
    category: '除錯流程',
    zh: '描述如何縮小問題範圍',
    en: 'I would reproduce the issue consistently, check the logs, and narrow down the root cause step by step.',
  },
  {
    category: '誠實應對',
    zh: '遇到不確定細節時先坦白再說明推理方式',
    en: 'I am not completely sure about the exact API flag, so I would verify it in the documentation and test it.',
  },
];

export function countEnglishWords(text) {
  const matches = String(text || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return matches ? matches.length : 0;
}

export function countCjkChars(text) {
  const matches = String(text || '').match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
  return matches ? matches.length : 0;
}

export function analyzeSpeechMetrics(text, durationSec = null) {
  const raw = String(text || '').trim();
  const englishWords = countEnglishWords(raw);
  const cjkChars = countCjkChars(raw);
  const totalUnits = englishWords + cjkChars;
  const dur = Number(durationSec);
  const hasDuration = Number.isFinite(dur) && dur >= 3;

  // For English-dominant speech calculate WPM; for CJK-dominant calculate chars/min.
  let rate = null;
  let rateUnit = 'wpm';
  let rateHint = '';
  if (hasDuration && totalUnits > 0) {
    if (englishWords >= cjkChars) {
      rate = Math.round((englishWords / dur) * 60);
      rateUnit = 'WPM';
      if (rate < 105) rateHint = '偏慢（建議 120–150 WPM）';
      else if (rate <= 160) rateHint = '節奏適中（120–150 WPM 附近）';
      else rateHint = '偏快（建議放慢停頓）';
    } else {
      rate = Math.round((totalUnits / dur) * 60);
      rateUnit = '字／分';
      if (rate < 160) rateHint = '偏慢';
      else if (rate <= 260) rateHint = '節奏適中';
      else rateHint = '偏快';
    }
  }

  const fillers = [];
  let totalFillers = 0;
  for (const item of [...EN_FILLERS, ...ZH_FILLERS]) {
    item.pattern.lastIndex = 0;
    const found = raw.match(item.pattern);
    if (found && found.length > 0) {
      fillers.push({ phrase: item.phrase, count: found.length });
      totalFillers += found.length;
    }
  }
  fillers.sort((a, b) => b.count - a.count);

  const fillerRatio = totalUnits > 0 ? Math.round((totalFillers / totalUnits) * 1000) / 10 : 0;
  return {
    englishWords,
    cjkChars,
    totalUnits,
    durationSec: hasDuration ? Math.round(dur) : null,
    rate,
    rateUnit,
    rateHint,
    fillers,
    totalFillers,
    fillerRatio,
  };
}

export function highlightFillersHtml(text, escFn) {
  const esc = escFn || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const raw = String(text || '');
  if (!raw) return '';
  const combined = /(\byou know\b|\bi mean\b|\bkind of\b|\bsort of\b|\bbasically\b|\bactually\b|\bliterally\b|\blike\b|\bum+\b|\buh+\b|\ber+\b|然後|就是|那個|呃+|嗯+)/gi;
  let out = '';
  let last = 0;
  for (const match of raw.matchAll(combined)) {
    const idx = match.index ?? 0;
    out += esc(raw.slice(last, idx));
    out += `<mark class="filler-mark">${esc(match[0])}</mark>`;
    last = idx + match[0].length;
  }
  out += esc(raw.slice(last));
  return out;
}

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

export function speakEnglish(text, rate = 1.0) {
  if (!canSpeak()) return false;
  const clean = String(text || '').trim();
  if (!clean) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new window.SpeechSynthesisUtterance(clean);
    utter.lang = 'en-US';
    utter.rate = Math.min(1.5, Math.max(0.5, Number(rate) || 1.0));
    const voices = window.speechSynthesis.getVoices?.() || [];
    const preferred = voices.find((v) => /^en-US/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
