/**
 * Extensible company onboarding & interview guide data.
 * Curated links come exclusively from verified public career/prep pages or safe search portals.
 * Dynamic web reviews are fetched via POST /api/research using grounded search metadata only.
 */
export const COMPANIES = [
  {
    id: 'mediatek',
    name: 'MediaTek 聯發科技',
    shortName: '聯發科',
    mark: 'M',
    available: true,
    tagline: '晶片與平台系統軟體／韌體方向',
    subtitle: '以公開職缺與面試準備主題整理，非公司官方標準或真實考古題',
    defaultRole: '系統軟體／韌體工程師',
    defaultJd: '以聯發科公開系統軟體職缺為情境參考：C／C++ 程式設計、作業系統、多執行緒、平台驗證與問題分析。以下題目由本專案設計，並非聯發科真實題庫或內部評分標準。',
    defaultSearchQuery: '聯發科 軟體 韌體 面試流程 心得 準備',
    englishExpectation: {
      level: '依部門與職缺差異大',
      summary: '聯發科台灣軟韌體缺多數技術問答以中文為主，但英文文件閱讀幾乎是基本要求；部分跨國產品線、外籍主管或實習／二面團隊，可能會要求英文自我介紹或英文問答。建議直接以職缺關鍵字搜尋實際面試分享，並至少備妥 1–2 分鐘英文自介與專案說明。',
      searchQuery: '聯發科 軟體 韌體 英文面試 自我介紹 要求 心得',
      searchPresets: [
        { label: '英文面試要求', query: '聯發科 軟體 韌體 英文面試 要求 心得' },
        { label: '英文自介與考題', query: '聯發科 面試 英文自我介紹 英文口說' },
      ],
    },
    searchPresets: [
      { label: '面試流程與準備', query: '聯發科 軟體 韌體 面試流程 心得 準備' },
      { label: 'C 語言與上機考', query: '聯發科 C語言 韌體 上機考 白板題 準備' },
      { label: '部門風氣與工時', query: '聯發科 軟韌 部門 風氣 工時 Dcard PTT' },
    ],
    quickSearchLinks: [
      { label: '在 Dcard 搜尋聯發科面經', host: 'dcard.tw', url: 'https://www.dcard.tw/search?query=%E8%81%AF%E7%99%BC%E7%A7%91%20%E9%9D%A2%E8%A9%A6' },
      { label: '在 PTT Tech_Job 搜尋', host: 'ptt.cc', url: 'https://www.ptt.cc/bbs/Tech_Job/search?q=%E8%81%AF%E7%99%BC%E7%A7%91' },
      { label: '瀏覽官方職缺頁', host: 'careers.mediatek.com', url: 'https://careers.mediatek.com/en/jobs' },
    ],
    stages: [
      {
        step: 1,
        title: '看懂職缺與履歷重點',
        duration: '約 1–2 天',
        summary: '先搞清楚這個缺偏「底層韌體／驅動」還是「平台軟體／驗證」，履歷每一行都要能接受追問。',
        bullets: [
          '把履歷中實際寫過的 C/C++、OS、微控制器或除錯工具列在最前面。',
          '不要放不熟的關鍵字：面試官常直接從你寫的專案往下挖。',
          '準備一段 1–2 分鐘自我介紹：背景 → 最具代表性的專案 → 你解決的問題。',
        ],
        tip: '剛畢業沒有產業經驗沒關係，把課堂專題、實驗室研究或開源貢獻講清楚「問題、分工、驗證方式」就很有說服力。',
        cta: { label: '帶入職缺背景到練習設定', action: 'guide-apply-role', mode: 'setup' },
      },
      {
        step: 2,
        title: '準備線上測驗／程式題',
        duration: '約 1–2 週',
        summary: '多數軟韌體職缺會先篩基礎 C/C++ 觀念與資料結構解題，重點是寫得穩、講得出邊界與複雜度。',
        bullets: [
          '熟練指標、生命週期、volatile / const / static、位元運算與記憶體對齊。',
          '常見實作題型：陣列、字串、雜湊表、堆疊、滑動視窗、鏈結串列反轉。',
          '練習在沒有自動補齊的環境寫程式，並自己設計空輸入、重複值等邊界測資。',
        ],
        tip: '遇到不會的題目別沉默，先說出暴力解法與時間／空間複雜度，再一步步往更好的方向推導。',
        cta: { label: '直接練含程式題的模擬面試', action: 'guide-start-coding', mode: 'setup' },
      },
      {
        step: 3,
        title: '技術面試與專案追問',
        duration: '約 60–90 分鐘／關',
        summary: '主管通常會一邊聽你講專案、一邊穿插 OS／並行／中斷與除錯情境題，測試你的推理與溝通節奏。',
        bullets: [
          '作業系統必考核心：Process vs Thread、Mutex / Semaphore、Deadlock、Race Condition、Interrupt。',
          '若部門偏嵌入式或驅動，加練 UART / I²C / SPI 差異與「開機卡住／記憶體飆高」排查步驟。',
          '回答後留意識給自己：「假設條件 → 解法選擇 → 缺點或取捨 → 怎麼驗證」。',
        ],
        tip: '不知道某個冷門 API 時直接坦白並說明會怎麼查文件與驗證，比硬猜更容易獲得信任。',
        cta: { label: '前往練習室開始口說答辯', action: 'guide-start-interview', mode: 'setup' },
      },
      {
        step: 4,
        title: '行前準備與反問主管',
        duration: '面試前 1 天',
        summary: '把行政與硬體細節先處理好，當天才能專心思考；反問環節則能幫你判斷這個團隊適不適合自己。',
        bullets: [
          '若為線上會議：提早 15 分鐘測試麥克風、鏡頭、網路與螢幕分享權限。',
          '若為實體面試：準備身分證件、成績單／履歷副本、筆記本與可展示的專案圖表。',
          '準備 2–3 個好問題反問：例如團隊主要產品階段、新人前 3 個月訓練方式、跨團隊協作節奏。',
        ],
        tip: '面試是雙向選擇，建議先勾完下方的行前清單，確認每項都準備妥當。',
        cta: { label: '前往下方勾選行前清單', action: 'guide-scroll-checklist', mode: 'scroll' },
      },
    ],
    checklist: [
      { id: 'mtk-cv', group: '資料準備', label: '核對履歷上的每個專案，確保都能講出「問題、自己的工作、驗證方式」' },
      { id: 'mtk-slides', group: '資料準備', label: '整理 3–5 頁專案重點簡報（背景架構、遇到的 bug、量化成果或限制）' },
      { id: 'mtk-c', group: '技術複習', label: '複習 C/C++ 指標生命週期、溢位、緩衝區邊界與 volatile / atomic 差異' },
      { id: 'mtk-os', group: '技術複習', label: '複習 Process/Thread、競爭條件、死結預防與中斷延後處理概念' },
      { id: 'mtk-code', group: '技術複習', label: '在 PrepLab 至少完成 1 題程式挑戰並跑通全部範例測資' },
      { id: 'mtk-env', group: '面試當天', label: '確認證件／通知信／交通，或提早 15 分鐘測試線上麥克風與螢幕分享' },
      { id: 'mtk-ask', group: '面試當天', label: '準備 2–3 個反問主管的問題（團隊分工、產品週期、新人培養、工時現況）' },
    ],
    sources: [
      {
        title: 'MediaTek Careers：5G NR Platform Software/Firmware Engineer',
        sourceLabel: '官方職缺',
        url: 'https://careers.mediatek.com/en/jobs/MTK120211122002',
        summary: '公開職缺需求包含 C/C++、Linux kernel driver、ARM、RTOS、裝置驅動、記憶體管理與系統除錯。',
      },
      {
        title: 'MediaTek Careers：High-speed Transmission Interface IP SW/FW Engineer',
        sourceLabel: '官方職缺',
        url: 'https://careers.mediatek.com/en/jobs/MTK120200817001?langKey=en-US',
        summary: '公開職缺列出 C/C++、Linux/RTOS、處理器韌體、平台驗證、效能調整與除錯工具需求。',
      },
      {
        title: 'MediaTek Careers：System Software（Internship）',
        sourceLabel: '官方職缺',
        url: 'https://careers.mediatek.com/en/jobs/MUS120250314000?searchKey=Internship',
        summary: '公開職缺提到平台 bring-up、問題分析、嵌入式 OS、周邊匯流排與技術溝通能力。',
      },
      {
        title: 'Microsoft Careers：Technical Interviewing Guide',
        sourceLabel: '公開指南',
        url: 'https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html',
        summary: '說明工程技術面試常見面向：解題思路、資料結構、程式撰寫、測試與溝通表達。',
      },
      {
        title: 'Amazon Jobs：Software Development Interview Topics',
        sourceLabel: '公開指南',
        url: 'https://www.amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics',
        summary: '彙整軟體工程面試常見準備主題：演算法、作業系統、網路與系統設計基礎。',
      },
    ],
  },
  {
    id: 'tsmc',
    name: 'TSMC 台積電',
    shortName: '台積電',
    mark: 'T',
    available: false,
    tagline: 'IT／智慧製造與軟體工程（預留擴充）',
    subtitle: '資料尚未建立，架構已預留可擴充其他公司',
    defaultRole: '軟體／IT 工程師',
    defaultJd: '',
    defaultSearchQuery: '台積電 IT 軟體 面試心得',
    searchPresets: [],
    quickSearchLinks: [],
    stages: [],
    checklist: [],
    sources: [],
  },
  {
    id: 'nvidia',
    name: 'NVIDIA',
    shortName: 'NVIDIA',
    mark: 'N',
    available: false,
    tagline: '系統軟體／GPU 與驅動工程（預留擴充）',
    subtitle: '資料尚未建立，架構已預留可擴充其他公司',
    defaultRole: 'System Software Engineer',
    defaultJd: '',
    defaultSearchQuery: 'NVIDIA system software interview experience',
    searchPresets: [],
    quickSearchLinks: [],
    stages: [],
    checklist: [],
    sources: [],
  },
];

export const MAX_CUSTOM_COMPANIES = 12;

const VALID_STAGE_CTAS = new Set([
  'guide-apply-role',
  'guide-start-coding',
  'guide-start-interview',
  'guide-scroll-checklist',
]);

const DEFAULT_CTA_LABELS = {
  'guide-apply-role': '帶入職缺背景到練習設定',
  'guide-start-coding': '直接練含程式題的模擬面試',
  'guide-start-interview': '前往練習室開始口說答辯',
  'guide-scroll-checklist': '前往勾選行前清單',
};

const KNOWN_COMPANY_SLUGS = [
  [/台積電|tsmc/i, 'tsmc'],
  [/輝達|nvidia/i, 'nvidia'],
  [/聯詠|novatek/i, 'novatek'],
  [/瑞昱|realtek/i, 'realtek'],
  [/群聯|phison/i, 'phison'],
  [/谷歌|google/i, 'google'],
  [/亞馬遜|amazon|aws/i, 'amazon'],
  [/微軟|microsoft/i, 'microsoft'],
  [/蘋果|apple/i, 'apple'],
  [/\bline\b|line\s*台灣/i, 'line'],
  [/台達|delta/i, 'delta'],
  [/鴻海|foxconn/i, 'foxconn'],
  [/華碩|asus/i, 'asus'],
];

const FORBIDDEN_IDS = new Set(['mediatek', 'common', '__proto__', 'constructor', 'prototype']);

function clampStr(v, max = 200) {
  return String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
}

function shortHash(str) {
  let h = 5381;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(0, 6) || '1';
}

const LETTER_RE = /[A-Za-z\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const ALNUM_CJK_RE = /[A-Za-z0-9\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;

function isPlausibleLabel(raw) {
  const s = String(raw ?? '').trim();
  if (s.length < 2) return false;
  if (/^https?:\/\//i.test(s)) return false;
  if (!LETTER_RE.test(s)) return false;
  const alnumCount = (s.match(ALNUM_CJK_RE) || []).length;
  if (alnumCount < 2) return false;
  const compact = s.replace(/\s+/g, '');
  if (/^\d+$/.test(compact)) return false;
  if (/^(.)\1+$/u.test(compact)) return false;
  return true;
}

export function validateCompanyInput(companyName, role) {
  const name = String(companyName ?? '').trim();
  const targetRole = String(role ?? '').trim();
  if (!isPlausibleLabel(name)) {
    return { ok: false, message: '請輸入有效的公司名稱（至少 2 個中英文字元，不可為純數字、純符號、網址或重複單字元）。' };
  }
  if (!isPlausibleLabel(targetRole)) {
    return { ok: false, message: '請輸入有效的目標職務名稱（至少 2 個中英文字元，不可為純數字、純符號或無意義字元）。' };
  }
  return { ok: true };
}

export function findDuplicateCompany(companyName, availableCompanies = []) {
  const raw = String(companyName ?? '').trim();
  if (!raw) return null;
  const norm = raw.toLowerCase();
  const isMtkAlias = /\bmediatek\b|聯發科|聯發科技/i.test(raw);
  const candidateSlug = slugifyCompanyId(raw, []);
  for (const c of Array.isArray(availableCompanies) ? availableCompanies : []) {
    if (!c || !c.available) continue;
    if (isMtkAlias && c.id === 'mediatek') return c;
    if (String(c.name || '').trim().toLowerCase() === norm) return c;
    if (String(c.shortName || '').trim().toLowerCase() === norm) return c;
    if (c.id === norm) return c;
    if (!candidateSlug.startsWith('co-') && c.id === candidateSlug) return c;
  }
  return null;
}

export function buildQuickSearchLinks(shortName, name = shortName) {
  const shortLabel = clampStr(shortName || name, 40) || '目標公司';
  const fullLabel = clampStr(name || shortName, 120) || shortLabel;
  return [
    {
      label: `在 Dcard 搜尋${shortLabel}面經`,
      host: 'dcard.tw',
      url: `https://www.dcard.tw/search?query=${encodeURIComponent(`${shortLabel} 面試`)}`,
    },
    {
      label: '在 PTT Tech_Job 搜尋',
      host: 'ptt.cc',
      url: `https://www.ptt.cc/bbs/Tech_Job/search?q=${encodeURIComponent(shortLabel)}`,
    },
    {
      label: '搜尋官方職缺頁',
      host: 'google.com',
      url: `https://www.google.com/search?q=${encodeURIComponent(`${fullLabel} careers`)}`,
    },
  ];
}

export function slugifyCompanyId(name, existingIds = [], preferredId = '') {
  const builtinPlaceholders = new Set(COMPANIES.filter((c) => !c.available).map((c) => c.id));
  const used = new Set(Array.isArray(existingIds) ? existingIds : []);
  const pref = String(preferredId || '').trim().toLowerCase();
  if (/^[a-z0-9][a-z0-9-]{0,39}$/.test(pref) && !FORBIDDEN_IDS.has(pref) && (!used.has(pref) || builtinPlaceholders.has(pref))) {
    return pref;
  }
  const rawName = String(name || '').trim();
  let base = '';
  for (const [re, slug] of KNOWN_COMPANY_SLUGS) {
    if (re.test(rawName)) { base = slug; break; }
  }
  if (!base) {
    base = rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
  }
  if (!base || FORBIDDEN_IDS.has(base)) base = `co-${shortHash(rawName)}`;
  if (!used.has(base) || builtinPlaceholders.has(base)) return base;
  for (let i = 2; i < 100; i++) {
    const candidate = `${base}-${i}`.slice(0, 40);
    if (!used.has(candidate) && !FORBIDDEN_IDS.has(candidate)) return candidate;
  }
  return `co-${shortHash(rawName + Date.now())}`;
}

export function getAllCompanies(customCompanies = []) {
  const list = COMPANIES.map((c) => c);
  const indexById = new Map(list.map((c, i) => [c.id, i]));
  for (const raw of Array.isArray(customCompanies) ? customCompanies : []) {
    if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || FORBIDDEN_IDS.has(raw.id)) continue;
    const entry = {
      ...raw,
      available: true,
      isCustom: true,
      quickSearchLinks: Array.isArray(raw.quickSearchLinks) && raw.quickSearchLinks.length
        ? raw.quickSearchLinks
        : buildQuickSearchLinks(raw.shortName || raw.name, raw.name),
    };
    const existingIdx = indexById.get(entry.id);
    if (existingIdx !== undefined) {
      if (!COMPANIES[existingIdx].available) list[existingIdx] = entry;
    } else {
      indexById.set(entry.id, list.length);
      list.push(entry);
    }
  }
  return list;
}

export function getCompanyById(id, customCompanies = []) {
  const all = getAllCompanies(customCompanies);
  return all.find((c) => c.id === id && c.available) || all.find((c) => c.available) || COMPANIES[0];
}

export function getSelectedCompanyOrNull(id, customCompanies = []) {
  if (!id || typeof id !== 'string') return null;
  return getAllCompanies(customCompanies).find((c) => c.id === id && c.available) || null;
}

export function getAvailableCompanies(customCompanies = []) {
  return getAllCompanies(customCompanies).filter((c) => c.available);
}

export function getEffectiveCompany(company, bucket = null) {
  if (!company) return company;
  const hasCustomStages = Array.isArray(bucket?.customStages) && bucket.customStages.length > 0;
  const hasCustomChecklist = Array.isArray(bucket?.customChecklist) && bucket.customChecklist.length > 0;
  const hasCustomEnglish = bucket?.customEnglishExpectation && typeof bucket.customEnglishExpectation === 'object';
  if (!hasCustomStages && !hasCustomChecklist && !hasCustomEnglish) return company;
  return {
    ...company,
    stages: hasCustomStages ? bucket.customStages : company.stages,
    checklist: hasCustomChecklist ? bucket.customChecklist : company.checklist,
    englishExpectation: hasCustomEnglish
      ? { ...(company.englishExpectation || {}), ...bucket.customEnglishExpectation }
      : company.englishExpectation,
    _hasCustomStages: hasCustomStages,
    _hasCustomChecklist: hasCustomChecklist,
    _hasCustomEnglish: hasCustomEnglish,
  };
}

function buildStarterStages(shortName, role) {
  return [
    {
      step: 1,
      title: '看懂職缺與履歷重點',
      duration: '約 1–2 天',
      summary: `先對齊「${shortName} · ${role}」的核心需求，確保履歷每個專案都能經得起追問。`,
      bullets: [
        '將與目標職務最相關的技術、語言與實作專案放在最前面。',
        '移除不熟的關鍵字，避免面試時被深入追問卡住。',
        '準備 1–2 分鐘自我介紹：背景 → 代表專案 → 問題與驗證結果。',
      ],
      tip: '剛畢業或轉職可用課堂專題、開源或實習成果具體呈現「問題、分工、驗證方式」。',
      cta: { label: DEFAULT_CTA_LABELS['guide-apply-role'], action: 'guide-apply-role', mode: 'setup' },
    },
    {
      step: 2,
      title: '準備線上測驗／程式題',
      duration: '約 1–2 週',
      summary: '先鞏固核心資料結構、演算法或職缺必備語言基礎，重點是邊界條件與複雜度說明。',
      bullets: [
        '熟悉陣列、雜湊表、字串、堆疊／佇列與常見邊界輸入。',
        '練習不依賴自動補齊寫程式，自己設計測試案例驗證輸出。',
        '答題時先說明思路與時間／空間複雜度，再開始實作。',
      ],
      tip: '可搭配 PrepLab 通用程式挑戰練習，並記錄版本變化與執行結果。',
      cta: { label: DEFAULT_CTA_LABELS['guide-start-coding'], action: 'guide-start-coding', mode: 'setup' },
    },
    {
      step: 3,
      title: '技術面試與專案追問',
      duration: '約 45–90 分鐘／關',
      summary: '練習在口語對談中清楚說出設計假設、取捨理由與問題排查流程。',
      bullets: [
        `整理 1–2 個最有深度的專案，預期面試官會追問瓶頸與除錯過程。`,
        '回答技術題時套用結構：「假設條件 → 解法選擇 → 取捨 → 驗證方式」。',
        '若不確定某個細節，誠實說明判斷依據與查證方法。',
      ],
      tip: '用中英混合或全英文模擬口說，提前熟悉高頻工程詞彙。',
      cta: { label: DEFAULT_CTA_LABELS['guide-start-interview'], action: 'guide-start-interview', mode: 'setup' },
    },
    {
      step: 4,
      title: '行前準備與反問主管',
      duration: '面試前 1 天',
      summary: '把硬體、文件與反問問題準備妥當，當天即可專注在技術思考與溝通。',
      bullets: [
        '線上會議提早 15 分鐘測試麥克風、鏡頭、網路與螢幕分享。',
        '實體面試備齊證件、履歷副本、筆記本與專案說明資料。',
        '準備 2–3 個反問主管的問題：團隊目標、協作方式、新人培養節奏。',
      ],
      tip: '建議先勾完行前清單再上場，避免遺漏基本準備事項。',
      cta: { label: DEFAULT_CTA_LABELS['guide-scroll-checklist'], action: 'guide-scroll-checklist', mode: 'scroll' },
    },
  ];
}

function buildStarterChecklist(companyId, shortName) {
  return [
    { id: `${companyId}-chk-1`, group: '資料準備', label: `核對履歷中每個專案都能說明「問題、自己的貢獻、驗證方式」` },
    { id: `${companyId}-chk-2`, group: '資料準備', label: `確認「${shortName}」職缺需求關鍵字與個人經驗對應處` },
    { id: `${companyId}-chk-3`, group: '技術複習', label: '複習核心語言基礎、資料結構與常見邊界條件' },
    { id: `${companyId}-chk-4`, group: '技術複習', label: '在 PrepLab 至少完成 1 場模擬面試並檢視待加強重點' },
    { id: `${companyId}-chk-5`, group: '面試當天', label: '確認證件／通知信／交通，或提早 15 分鐘測試線上設備' },
    { id: `${companyId}-chk-6`, group: '面試當天', label: '準備 2–3 個反問主管的問題（團隊分工、產品階段、新人訓練）' },
  ];
}

function normalizeStagesList(rawStages, shortName, role) {
  const list = Array.isArray(rawStages) ? rawStages.slice(0, 4) : [];
  if (!list.length) return buildStarterStages(shortName, role);
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const st = list[i];
    if (!st || typeof st !== 'object') continue;
    const title = clampStr(st.title, 80);
    if (!title) continue;
    const rawCta = typeof st.ctaAction === 'string' ? st.ctaAction : (typeof st.cta?.action === 'string' ? st.cta.action : '');
    const defaultCta = i === 0 ? 'guide-apply-role' : i === 1 ? 'guide-start-coding' : i === list.length - 1 ? 'guide-scroll-checklist' : 'guide-start-interview';
    const action = VALID_STAGE_CTAS.has(rawCta) ? rawCta : defaultCta;
    const bullets = (Array.isArray(st.bullets) ? st.bullets : []).map((b) => clampStr(b, 300)).filter(Boolean).slice(0, 6);
    out.push({
      step: out.length + 1,
      title,
      duration: clampStr(st.duration, 40) || '依準備進度',
      summary: clampStr(st.summary, 400) || `針對${shortName}進行第 ${out.length + 1} 階段準備。`,
      bullets: bullets.length ? bullets : ['梳理核心觀念與常見問題。'],
      tip: clampStr(st.tip, 300) || '誠實區分確定事實與自己的假設，並清楚說明驗證方式。',
      cta: {
        label: clampStr(st.ctaLabel || st.cta?.label, 40) || DEFAULT_CTA_LABELS[action],
        action,
        mode: action === 'guide-scroll-checklist' ? 'scroll' : 'setup',
      },
    });
  }
  return out.length ? out : buildStarterStages(shortName, role);
}

function normalizeChecklistList(rawItems, companyId, shortName) {
  const list = Array.isArray(rawItems) ? rawItems.slice(0, 12) : [];
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (typeof item === 'string') {
      const label = clampStr(item, 220);
      if (label) out.push({ id: `${companyId}-chk-${out.length + 1}`, group: '準備項目', label });
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const label = clampStr(item.label || item.text, 220);
    if (!label) continue;
    const rawId = typeof item.id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$/.test(item.id)
      ? item.id
      : `${companyId}-chk-${out.length + 1}`;
    out.push({
      id: rawId,
      group: clampStr(item.group, 40) || '準備項目',
      label,
    });
  }
  return out.length ? out : buildStarterChecklist(companyId, shortName);
}

function normalizeSearchPresets(rawPresets, fallbackQuery, shortName) {
  const out = [];
  for (const p of Array.isArray(rawPresets) ? rawPresets : []) {
    if (!p || typeof p !== 'object') continue;
    const label = clampStr(p.label, 40);
    const query = clampStr(p.query, 200);
    if (label && query) out.push({ label, query });
    if (out.length >= 4) break;
  }
  if (out.length) return out;
  return [
    { label: '面試流程與準備', query: fallbackQuery || `${shortName} 軟體 面試流程 心得` },
    { label: '考題與技術方向', query: `${shortName} 技術面試 考題 準備` },
    { label: '部門風氣與工時', query: `${shortName} 風氣 工時 Dcard PTT` },
  ];
}

function normalizeSourcesList(rawSources) {
  const seen = new Set();
  const out = [];
  for (const src of Array.isArray(rawSources) ? rawSources : []) {
    if (!src || typeof src !== 'object') continue;
    const url = buildSafeResearchHref(src.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      title: clampStr(src.title, 200) || extractResearchHost(url) || url,
      sourceLabel: clampStr(src.sourceLabel, 30) || '公開來源',
      url,
      summary: clampStr(src.summary, 300),
    });
    if (out.length >= 12) break;
  }
  return out;
}

export function normalizeCustomCompany(raw, { existingIds = [], preferredId = '', origin = 'manual', groundedSources = null } = {}) {
  if (!raw || typeof raw !== 'object') throw new Error('公司資料格式不正確。');
  const name = clampStr(raw.name, 120);
  if (!name) throw new Error('請填寫公司名稱。');
  const shortName = clampStr(raw.shortName, 40) || name.replace(/\s*\(.*?\)\s*/g, '').slice(0, 12).trim() || name.slice(0, 12);
  const id = slugifyCompanyId(name, existingIds, preferredId || raw.id);
  const markRaw = clampStr(raw.mark, 4);
  const mark = markRaw
    ? markRaw.slice(0, 2).toUpperCase()
    : (shortName.match(/[A-Za-z]/)?.[0]?.toUpperCase() || shortName.slice(0, 1));
  const defaultRole = clampStr(raw.defaultRole || raw.role, 200) || '軟體工程師';
  const tagline = clampStr(raw.tagline, 200) || `${defaultRole}面試準備`;
  const defaultJd = clampStr(raw.defaultJd || raw.jd, 12000) || `以 ${name} ${defaultRole} 公開資訊整理的練習背景，非公司官方標準或真實題庫。`;
  const defaultSearchQuery = clampStr(raw.defaultSearchQuery, 200) || `${shortName} ${defaultRole} 面試流程 心得`;
  const rawEng = raw.englishExpectation && typeof raw.englishExpectation === 'object' ? raw.englishExpectation : {};
  const engSearchQuery = clampStr(rawEng.searchQuery, 200) || `${shortName} ${defaultRole} 英文面試 要求 心得`;
  const englishExpectation = {
    level: clampStr(rawEng.level, 60) || '依部門與職缺差異大',
    summary: clampStr(rawEng.summary, 600) || `建議搜尋 ${shortName} 目標團隊的公開面試心得確認英文要求，並先準備 1–2 分鐘英文自我介紹與專案重點。`,
    searchQuery: engSearchQuery,
    searchPresets: normalizeSearchPresets(rawEng.searchPresets, engSearchQuery, shortName).slice(0, 3),
  };
  const sources = Array.isArray(groundedSources)
    ? normalizeSourcesList(groundedSources)
    : normalizeSourcesList(raw.sources);

  return {
    id,
    name,
    shortName,
    mark,
    available: true,
    isCustom: true,
    origin: ['ai', 'external-llm', 'manual'].includes(origin) ? origin : 'manual',
    createdAt: typeof raw.createdAt === 'string' && Number.isFinite(Date.parse(raw.createdAt))
      ? raw.createdAt
      : new Date().toISOString(),
    tagline,
    subtitle: clampStr(raw.subtitle, 200) || '公開資訊與情境整理，非公司官方標準或真實題庫',
    defaultRole,
    defaultJd,
    defaultSearchQuery,
    englishExpectation,
    searchPresets: normalizeSearchPresets(raw.searchPresets, defaultSearchQuery, shortName),
    quickSearchLinks: buildQuickSearchLinks(shortName, name),
    stages: normalizeStagesList(raw.stages, shortName, defaultRole),
    checklist: normalizeChecklistList(raw.checklist, id, shortName),
    sources,
  };
}

export function createBlankCompany({ name, shortName = '', role = '', jd = '', tagline = '', preferredId = '', existingIds = [] } = {}) {
  const cleanName = clampStr(name, 120);
  if (!cleanName) throw new Error('請填寫公司名稱。');
  const cleanRole = clampStr(role, 200) || '軟體工程師';
  return normalizeCustomCompany({
    name: cleanName,
    shortName: clampStr(shortName, 40),
    tagline: clampStr(tagline, 200) || `${cleanRole}面試準備（自建）`,
    defaultRole: cleanRole,
    defaultJd: clampStr(jd, 12000),
  }, { existingIds, preferredId, origin: 'manual', groundedSources: [] });
}

export function extractJsonPayload(rawText) {
  let text = String(rawText ?? '').replace(/^\uFEFF/, '').trim();
  if (!text) throw new Error('貼上的內容是空的，請貼上外部 LLM 回傳的 JSON。');
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1].trim()) text = fenced[1].trim();
  try {
    return JSON.parse(text);
  } catch {
    // Fall back to locating the outermost JSON object or array inside surrounding prose.
    const objStart = text.indexOf('{');
    const arrStart = text.indexOf('[');
    let start = -1;
    let openChar = '{';
    let closeChar = '}';
    if (objStart >= 0 && (arrStart < 0 || objStart < arrStart)) {
      start = objStart;
    } else if (arrStart >= 0) {
      start = arrStart;
      openChar = '[';
      closeChar = ']';
    }
    if (start < 0) throw new Error('找不到有效的 JSON 資料，請確認已完整複製 LLM 的 JSON 區塊。');
    const end = text.lastIndexOf(closeChar);
    if (end <= start) throw new Error('JSON 結尾不完整，請重新複製 LLM 輸出。');
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      throw new Error('JSON 格式解析失敗，請確認沒有漏複製括號或引號。');
    }
  }
}

export function sanitizeCompanyQuestions(rawQuestions, companyId, existingQuestionIds = []) {
  const list = Array.isArray(rawQuestions) ? rawQuestions.slice(0, 8) : [];
  const used = new Set(Array.isArray(existingQuestionIds) ? existingQuestionIds : []);
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    if (!q || typeof q !== 'object') continue;
    const title = clampStr(q.title, 100);
    const prompt = clampStr(q.prompt, 10000);
    if (!title || !prompt) continue;
    // Never import executable 'coding' questions from external LLM text to avoid broken 3-language runners.
    const kind = q.kind === 'code-review' ? 'code-review' : 'discussion';
    let qid = typeof q.id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/.test(q.id.trim()) && !FORBIDDEN_IDS.has(q.id.trim())
      ? q.id.trim()
      : `${companyId}-q-${i + 1}`;
    if (used.has(qid)) {
      let n = 2;
      while (used.has(`${qid}-${n}`)) n++;
      qid = `${qid}-${n}`.slice(0, 140);
    }
    used.add(qid);
    const checks = (Array.isArray(q.checks) ? q.checks : [])
      .map((c) => ({
        label: clampStr(c?.label, 200),
        keywords: (Array.isArray(c?.keywords) ? c.keywords : []).map((k) => clampStr(k, 100)).filter(Boolean).slice(0, 15),
      }))
      .filter((c) => c.label && c.keywords.length)
      .slice(0, 10);
    out.push({
      id: qid,
      companyId,
      kind,
      title,
      category: clampStr(q.category, 50) || '技術問答',
      level: q.level === '進階' ? '進階' : '基礎',
      prompt,
      code: kind === 'code-review' ? clampStr(q.code, 30000) : '',
      followup: clampStr(q.followup, 1000) || '你會如何驗證這個設計並處理邊界情況？',
      hint: clampStr(q.hint, 3000) || '建議從假設條件、方案選擇、取捨與驗證方式四個面向作答。',
      checks,
    });
  }
  return out;
}

export function buildCompanyPackPrompt({ companyName, role, notes = '', questionCount = 5 } = {}) {
  const name = clampStr(companyName, 120) || '目標公司';
  const targetRole = clampStr(role, 200) || '軟體工程師';
  const count = Math.min(6, Math.max(3, Math.floor(Number(questionCount) || 5)));
  const extra = clampStr(notes, 1000);
  return [
    `請幫我為「${name}」的「${targetRole}」整理一份公開面試準備工作區與練習題庫。`,
    extra ? `補充方向：${extra}` : '',
    '【嚴格規則】',
    '1. 只能輸出「一個」符合下方結構的 JSON 程式碼區塊，不要加多餘寒暄或解釋。',
    '2. 請以繁體中文撰寫（專有名詞可用英文），不可宣稱代表該公司官方立場或洩漏真實內部考題。',
    '3. sources 若沒有你確定可驗證的真實公開網址，請直接填 []（空陣列），禁止編造或猜測 URL。',
    `4. questions 請產生 ${count} 題，kind 只能是 "discussion" 或 "code-review"（禁止 "coding"）。`,
    '',
    '```json',
    JSON.stringify({
      company: {
        name,
        shortName: name.slice(0, 12),
        mark: name.slice(0, 1).toUpperCase(),
        tagline: '一句話描述該公司與職缺技術方向',
        defaultRole: targetRole,
        defaultJd: '整理公開常見技術要求（2-4 句，標註非官方）',
        defaultSearchQuery: `${name} ${targetRole} 面試流程 心得`,
        englishExpectation: {
          level: '例如：依部門差異大 / 中等以上',
          summary: '說明該公司／職缺公開常見英文面試與文件閱讀需求',
          searchQuery: `${name} ${targetRole} 英文面試 要求`,
          searchPresets: [{ label: '英文面試要求', query: `${name} 英文面試 心得` }],
        },
        searchPresets: [
          { label: '面試流程與準備', query: `${name} ${targetRole} 面試流程 心得` },
          { label: '技術考題方向', query: `${name} ${targetRole} 考題 準備` },
        ],
        stages: [
          {
            title: '階段標題（共 4 個）',
            duration: '約 1-2 天',
            summary: '本階段重點摘要',
            bullets: ['重點 1', '重點 2', '重點 3'],
            tip: '給新手的一句實用提醒',
            ctaAction: 'guide-apply-role',
          },
        ],
        checklist: [
          { group: '資料準備', label: '具體可勾選的準備項目（共 6-8 項）' },
        ],
        sources: [],
      },
      questions: [
        {
          id: 'q-1',
          kind: 'discussion',
          title: '簡短題名',
          category: '分類（如 OS / 系統設計 / 語言基礎）',
          level: '基礎',
          prompt: '一個清晰的核心面試問題',
          code: '',
          followup: '針對回答的具體追問一句',
          hint: '給學生的答題結構與檢查提示',
          checks: [{ label: '檢視面向', keywords: ['關鍵詞1', '關鍵詞2'] }],
        },
      ],
    }, null, 2),
    '```',
  ].filter(Boolean).join('\n');
}

export function parseCompanyPackResponse(rawText, { fallbackName = '', fallbackRole = '', preferredId = '', existingIds = [], existingQuestionIds = [] } = {}) {
  const parsed = extractJsonPayload(rawText);
  const rawCompany = parsed?.company && typeof parsed.company === 'object' ? parsed.company : parsed;
  if (!rawCompany || typeof rawCompany !== 'object' || Array.isArray(rawCompany)) {
    throw new Error('JSON 缺少 company 物件，請確認已貼回完整結果。');
  }
  const merged = {
    ...rawCompany,
    name: rawCompany.name || fallbackName,
    defaultRole: rawCompany.defaultRole || rawCompany.role || fallbackRole,
  };
  const company = normalizeCustomCompany(merged, { existingIds, preferredId, origin: 'external-llm' });
  const questions = sanitizeCompanyQuestions(parsed?.questions, company.id, existingQuestionIds);
  return { company, questions };
}

export function buildModulePrompt(moduleKey, company, profile = {}) {
  const name = company?.name || '目標公司';
  const shortName = company?.shortName || name;
  const role = profile?.role || company?.defaultRole || '軟體工程師';
  const jd = clampStr(profile?.jd || '', 1200);
  const contextLine = `目標公司：${name}｜目標職務：${role}${jd ? `\n職缺背景：${jd}` : ''}`;
  if (moduleKey === 'process') {
    return [
      `請為以下目標整理「4 步面試準備流程」，僅輸出一個 JSON 程式碼區塊（繁體中文，不宣稱官方標準）：`,
      contextLine,
      'ctaAction 只能使用：guide-apply-role、guide-start-coding、guide-start-interview、guide-scroll-checklist。',
      '```json',
      JSON.stringify({ stages: [{ title: '步驟名稱', duration: '約 1-2 天', summary: '重點說明', bullets: ['重點 1', '重點 2'], tip: '提醒', ctaAction: 'guide-apply-role' }] }, null, 2),
      '```',
    ].join('\n');
  }
  if (moduleKey === 'checklist') {
    return [
      `請為以下目標整理「6–10 項行前準備清單」，僅輸出一個 JSON 程式碼區塊（繁體中文）：`,
      contextLine,
      '```json',
      JSON.stringify({ checklist: [{ group: '資料準備', label: '具體可勾選項目' }, { group: '技術複習', label: '具體可勾選項目' }, { group: '面試當天', label: '具體可勾選項目' }] }, null, 2),
      '```',
    ].join('\n');
  }
  if (moduleKey === 'english') {
    return [
      `請整理以下目標的「英文面試要求與準備方向」，僅輸出一個 JSON 程式碼區塊（繁體中文；若無確定網址 sources 請填 []）：`,
      contextLine,
      '```json',
      JSON.stringify({ level: '依部門差異大', summary: '英文閱讀／自我介紹／口說要求整理', researchMarkdown: '## 英文要求整理\n- ...', sources: [] }, null, 2),
      '```',
    ].join('\n');
  }
  if (moduleKey === 'questions') {
    return [
      `請為以下目標整理 5 題公開常見方向的練習題（非洩漏考題），僅輸出一個 JSON 程式碼區塊：`,
      contextLine,
      '規則：kind 只能是 "discussion" 或 "code-review"（不要 "coding"）；繁體中文；level 為 "基礎" 或 "進階"。',
      '```json',
      JSON.stringify({ questions: [{ id: 'q-1', kind: 'discussion', title: '題名', category: '分類', level: '基礎', prompt: '題幹', code: '', followup: '一句追問', hint: '提示重點', checks: [{ label: '面向', keywords: ['關鍵詞'] }] }] }, null, 2),
      '```',
    ].join('\n');
  }
  return [
    `請幫我搜尋並整理「${shortName} ${role}」的公開面試心得與注意事項，以繁體中文輸出精簡 Markdown 大綱（區分確定資訊與個人經驗分享；找不到真實網址就不要編造 URL）：`,
    contextLine,
    '## 1. 面試流程與關卡重點\n- ...\n## 2. 常見考題與準備方向\n- ...\n## 3. 公開討論常見提醒\n- ...\n## 4. 給新手的下一步建議\n- ...\n## 參考來源（僅列真實網址）',
  ].join('\n');
}

function extractMarkdownSources(markdown) {
  const seen = new Set();
  const out = [];
  const mdLinkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let m;
  while ((m = mdLinkRe.exec(markdown)) !== null) {
    const url = buildSafeResearchHref(m[2]);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({ title: clampStr(m[1], 180) || extractResearchHost(url) || url, url });
    if (out.length >= 12) break;
  }
  const bareRe = /https?:\/\/[^\s)>"'\]`]+/g;
  while ((m = bareRe.exec(markdown)) !== null && out.length < 12) {
    const cleaned = m[0].replace(/[.,;。，、]+$/, '');
    const url = buildSafeResearchHref(cleaned);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({ title: extractResearchHost(url) || url, url });
  }
  return out;
}

export function parseModuleResponse(moduleKey, rawText, company, existingQuestionIds = []) {
  const raw = String(rawText ?? '').trim();
  if (!raw) throw new Error('請先貼上外部 LLM 的回覆內容。');
  const shortName = company?.shortName || company?.name || '目標公司';
  const role = company?.defaultRole || '軟體工程師';
  if (moduleKey === 'process') {
    const parsed = extractJsonPayload(raw);
    const list = Array.isArray(parsed) ? parsed : parsed?.stages;
    if (!Array.isArray(list) || !list.length) throw new Error('找不到 stages 陣列，請確認 JSON 格式。');
    return { stages: normalizeStagesList(list, shortName, role) };
  }
  if (moduleKey === 'checklist') {
    try {
      const parsed = extractJsonPayload(raw);
      const list = Array.isArray(parsed) ? parsed : parsed?.checklist;
      if (Array.isArray(list) && list.length) {
        return { checklist: normalizeChecklistList(list, company.id, shortName) };
      }
    } catch {
      // Allow plain Markdown bullet list fallback for checklist.
    }
    const bullets = raw
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*(?:\[[ xX]\]\s*)?/, '').trim())
      .filter((line) => line.length >= 3 && !line.startsWith('#'))
      .slice(0, 12);
    if (!bullets.length) throw new Error('無法辨識清單項目，請貼上 JSON 或每行一條的文字清單。');
    return { checklist: normalizeChecklistList(bullets, company.id, shortName) };
  }
  if (moduleKey === 'questions') {
    const parsed = extractJsonPayload(raw);
    const list = Array.isArray(parsed) ? parsed : parsed?.questions;
    const questions = sanitizeCompanyQuestions(list, company.id, existingQuestionIds);
    if (!questions.length) throw new Error('未能解析出有效題目（需含 title 與 prompt），請檢查 JSON 格式。');
    return { questions };
  }
  if (moduleKey === 'english') {
    let level = '';
    let summary = '';
    let body = raw;
    let sources = [];
    try {
      const parsed = extractJsonPayload(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        level = clampStr(parsed.level, 60);
        summary = clampStr(parsed.summary, 600);
        body = clampStr(parsed.researchMarkdown || parsed.markdown || parsed.summary || '', 8000);
        sources = normalizeSourcesList(parsed.sources).map((s) => ({ title: s.title, url: s.url }));
      }
    } catch {
      sources = extractMarkdownSources(raw);
    }
    if (!sources.length) sources = extractMarkdownSources(body);
    return {
      expectationPatch: (level || summary) ? { ...(level ? { level } : {}), ...(summary ? { summary } : {}) } : null,
      researchRecord: body ? {
        data: { company: company.name, query: `${shortName} 英文面試要求（外部 LLM）`, summary: body, queries: [], sources },
        meta: { provider: 'external', model: '外部 LLM 匯入', grounded: false, external: true, generatedAt: new Date().toISOString() },
      } : null,
    };
  }
  // 'research'
  let summary = raw;
  let sources = [];
  try {
    const parsed = extractJsonPayload(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.summary === 'string') {
      summary = parsed.summary.trim();
      sources = normalizeSourcesList(parsed.sources).map((s) => ({ title: s.title, url: s.url }));
    }
  } catch {
    // Plain markdown research outline is expected and preferred.
  }
  if (!sources.length) sources = extractMarkdownSources(summary);
  return {
    researchRecord: {
      data: { company: company.name, query: `${shortName} 公開面經（外部 LLM）`, summary, queries: [], sources },
      meta: { provider: 'external', model: '外部 LLM 匯入', grounded: false, external: true, generatedAt: new Date().toISOString() },
    },
  };
}

export function ensureCompanyBucket(state, companyId) {
  const company = getCompanyById(companyId, state?.customCompanies);
  state.companyData = state.companyData && typeof state.companyData === 'object' ? state.companyData : {};
  if (!state.companyData[company.id] || typeof state.companyData[company.id] !== 'object') {
    state.companyData[company.id] = {
      checklist: {},
      guideResearch: null,
      englishResearch: null,
      pinnedQuestionIds: [],
      interviewTargetDate: '',
      prepCycleStartedAt: null,
      role: company.defaultRole || '',
      jd: company.defaultJd || '',
      focus: '',
      customStages: null,
      customChecklist: null,
      customEnglishExpectation: null,
    };
  }
  const bucket = state.companyData[company.id];
  if (!bucket.checklist || typeof bucket.checklist !== 'object') bucket.checklist = {};
  if (!Array.isArray(bucket.pinnedQuestionIds)) bucket.pinnedQuestionIds = [];
  if (typeof bucket.interviewTargetDate !== 'string') bucket.interviewTargetDate = '';
  if (bucket.prepCycleStartedAt !== null && typeof bucket.prepCycleStartedAt !== 'string') bucket.prepCycleStartedAt = null;
  if (typeof bucket.role !== 'string') bucket.role = company.defaultRole || '';
  if (typeof bucket.jd !== 'string') bucket.jd = company.defaultJd || '';
  if (typeof bucket.focus !== 'string') bucket.focus = '';
  if (!Array.isArray(bucket.customStages)) bucket.customStages = null;
  if (!Array.isArray(bucket.customChecklist)) bucket.customChecklist = null;
  if (!bucket.customEnglishExpectation || typeof bucket.customEnglishExpectation !== 'object') bucket.customEnglishExpectation = null;
  return bucket;
}

export function migrateCompanyState(rawState) {
  if (!rawState || typeof rawState !== 'object') return rawState;
  const s = rawState;
  s.customCompanies = Array.isArray(s.customCompanies) ? s.customCompanies : [];
  s.companyData = s.companyData && typeof s.companyData === 'object' ? s.companyData : {};

  // Auto-select MediaTek only for legacy states that already contain real data.
  const hasLegacyActivity =
    (Array.isArray(s.history) && s.history.length > 0) ||
    Boolean(s.active) ||
    Boolean(s.guideChecklist && Object.keys(s.guideChecklist).length > 0) ||
    Boolean(s.guideResearch && Object.keys(s.guideResearch).length > 0) ||
    Boolean(s.englishResearch && Object.keys(s.englishResearch).length > 0) ||
    (Array.isArray(s.pinnedQuestionIds) && s.pinnedQuestionIds.length > 0);

  if (s.selectedCompany === undefined) {
    s.selectedCompany = hasLegacyActivity ? 'mediatek' : null;
  } else if (s.selectedCompany !== null && !getSelectedCompanyOrNull(s.selectedCompany, s.customCompanies)) {
    s.selectedCompany = hasLegacyActivity ? 'mediatek' : null;
  }

  for (const company of getAvailableCompanies(s.customCompanies)) {
    const cid = company.id;
    const existed = Boolean(s.companyData?.[cid] && typeof s.companyData[cid] === 'object');
    const bucket = ensureCompanyBucket(s, cid);
    if (s.guideChecklist?.[cid] && !Object.keys(bucket.checklist).length) {
      bucket.checklist = { ...s.guideChecklist[cid] };
    }
    if (s.guideResearch?.[cid] && !bucket.guideResearch) {
      bucket.guideResearch = s.guideResearch[cid];
    }
    if (s.englishResearch?.[cid] && !bucket.englishResearch) {
      bucket.englishResearch = s.englishResearch[cid];
    }
    if (cid === (s.selectedCompany || 'mediatek')) {
      if (Array.isArray(s.pinnedQuestionIds) && s.pinnedQuestionIds.length && !bucket.pinnedQuestionIds.length) {
        bucket.pinnedQuestionIds = [...s.pinnedQuestionIds];
      }
      if (typeof s.interviewTargetDate === 'string' && s.interviewTargetDate && !bucket.interviewTargetDate) {
        bucket.interviewTargetDate = s.interviewTargetDate;
      }
      if (!existed && s.profile?.role) bucket.role = s.profile.role;
      if (!existed && s.profile?.jd) bucket.jd = s.profile.jd;
      if (s.profile?.focus && !bucket.focus) bucket.focus = s.profile.focus;
    }
  }
  return s;
}

export function getCompanyLabel(companyId, customCompanies = []) {
  if (!companyId || companyId === 'common') return '通用題庫';
  const found = getAllCompanies(customCompanies).find((c) => c.id === companyId);
  return found ? `${found.shortName} 專屬` : String(companyId);
}

export function questionMatchesCompany(question, companyId, scope = 'all') {
  const qCompany = question?.companyId || 'common';
  if (scope === 'every') return true;
  if (scope === 'company') return qCompany === companyId;
  if (scope === 'common') return qCompany === 'common';
  if (scope === 'other') return qCompany !== 'common' && qCompany !== companyId;
  return qCompany === 'common' || qCompany === companyId;
}

export function computeChecklistProgress(company, checkedMap = {}) {
  const items = Array.isArray(company?.checklist) ? company.checklist : [];
  const total = items.length;
  const done = items.filter((item) => Boolean(checkedMap?.[item.id])).length;
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

export function buildSafeResearchHref(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.href;
  } catch {
    return '';
  }
}

export function extractResearchHost(rawUrl) {
  const safe = buildSafeResearchHref(rawUrl);
  if (!safe) return '';
  try {
    return new URL(safe).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

export function formatCleanDisplayUrl(rawUrl) {
  const safe = buildSafeResearchHref(rawUrl);
  if (!safe) return '';
  try {
    const u = new URL(safe);
    for (const key of [...u.searchParams.keys()]) {
      if (/^utm_/i.test(key)) u.searchParams.delete(key);
    }
    const decodedPath = (() => {
      try { return decodeURIComponent(u.pathname); } catch { return u.pathname; }
    })();
    const search = u.searchParams.toString();
    const out = `${u.hostname.replace(/^www\./i, '')}${decodedPath === '/' ? '' : decodedPath}${search ? '?' + search : ''}`;
    return out.length > 72 ? out.slice(0, 69) + '…' : out;
  } catch {
    return safe;
  }
}
