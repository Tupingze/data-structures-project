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

export function getCompanyById(id) {
  return COMPANIES.find((c) => c.id === id && c.available) || COMPANIES[0];
}

export function getSelectedCompanyOrNull(id) {
  if (!id || typeof id !== 'string') return null;
  return COMPANIES.find((c) => c.id === id && c.available) || null;
}

export function getAvailableCompanies() {
  return COMPANIES.filter((c) => c.available);
}

export function ensureCompanyBucket(state, companyId) {
  const company = getCompanyById(companyId);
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
  return bucket;
}

export function migrateCompanyState(rawState) {
  if (!rawState || typeof rawState !== 'object') return rawState;
  const s = rawState;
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
  } else if (s.selectedCompany !== null && !getSelectedCompanyOrNull(s.selectedCompany)) {
    s.selectedCompany = hasLegacyActivity ? 'mediatek' : null;
  }

  for (const company of getAvailableCompanies()) {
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

export function getCompanyLabel(companyId) {
  if (!companyId || companyId === 'common') return '通用題庫';
  const found = COMPANIES.find((c) => c.id === companyId);
  return found ? `${found.shortName} 專屬` : String(companyId);
}

export function questionMatchesCompany(question, companyId, scope = 'all') {
  const qCompany = question?.companyId || 'common';
  if (scope === 'company') return qCompany === companyId;
  if (scope === 'common') return qCompany === 'common';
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
