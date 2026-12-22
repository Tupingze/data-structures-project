import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_QUESTIONS, QUESTION_BANK, DEFAULT_PROFILE, buildQueue,
  analyzeAnswer, compareAnswers, summarizeSession, ensureDraft, collectImprovementDigest, buildFocusPrompt,
  latestExecutionForLanguage, feedbackExecutionNote, formatAiErrorMessage, deriveVoiceStage,
  LIVE_EXPORT_TRIGGER_TEXT, buildLiveInterviewPrompt, parseLiveTranscriptPack,
  computeCrossSessionStats, buildCrossSessionFocusPrompt,
  sanitizePinnedIds, movePinnedId, computeDaysUntil, computePrepJourney, shouldUseExactQuestions,
} from '../dist/domain.js';
import {
  COMPANIES, getAllCompanies, getCompanyById, getSelectedCompanyOrNull, getAvailableCompanies, getEffectiveCompany,
  ensureCompanyBucket, migrateCompanyState, getCompanyLabel, questionMatchesCompany,
  computeChecklistProgress, buildSafeResearchHref, extractResearchHost, formatCleanDisplayUrl,
  createBlankCompany, normalizeCustomCompany, buildCompanyPackPrompt, parseCompanyPackResponse,
  buildModulePrompt, parseModuleResponse, validateCompanyInput, findDuplicateCompany,
} from '../dist/company-guide.js';
import {
  TECH_GLOSSARY, SHADOWING_SENTENCES, analyzeSpeechMetrics, highlightFillersHtml,
} from '../dist/speech-coach.js';
import { computeLineDiff, ADVANCED_CODING_CHALLENGES } from '../dist/coding.js';

test('question seed has seven unique editable scenarios, including three-language coding challenges', () => {
  assert.equal(DEFAULT_QUESTIONS.length, 7);
  assert.equal(new Set(DEFAULT_QUESTIONS.map((question) => question.id)).size, 7);
  assert.equal(DEFAULT_QUESTIONS.filter((question) => question.code).length, 5);
  const coding = DEFAULT_QUESTIONS.filter((question) => question.kind === 'coding');
  assert.equal(coding.length, 2);
  for (const question of QUESTION_BANK.filter((q) => q.kind === 'coding')) {
    assert.ok(question.starterCode.python);
    assert.ok(question.starterCode.c);
    assert.ok(question.starterCode.cpp);
    assert.ok(question.testCases.length > 0);
  }
  assert.match(DEFAULT_PROFILE.jd, /非聯發科真實題庫/);
  for (const question of DEFAULT_QUESTIONS) {
    assert.ok(['基礎', '進階'].includes(question.level));
    assert.ok(question.prompt && question.followup && question.hint);
  }
});

test('queue takes a bounded count and clones editable checks', () => {
  const queue = buildQueue(DEFAULT_QUESTIONS, 3);
  assert.deepEqual(queue.map((q) => q.id), DEFAULT_QUESTIONS.slice(0, 3).map((q) => q.id));
  queue[0].title = 'Changed';
  queue[0].checks[0].keywords.push('new keyword');
  assert.notEqual(DEFAULT_QUESTIONS[0].title, 'Changed');
  assert.ok(!DEFAULT_QUESTIONS[0].checks[0].keywords.includes('new keyword'));
  assert.equal(buildQueue(DEFAULT_QUESTIONS, 99).length, 7);
  assert.equal(buildQueue(DEFAULT_QUESTIONS, -2).length, 0);
  assert.equal(buildQueue(DEFAULT_QUESTIONS, 'invalid').length, 3);
  assert.deepEqual(buildQueue(null, 3), []);
});

test('wordCount counts non-whitespace Unicode code points rather than UTF-16 units', () => {
  assert.equal(analyzeAnswer('中文 😀 A\nB\t').wordCount, 5);
  assert.equal(analyzeAnswer('   \n').wordCount, 0);
  assert.equal(analyzeAnswer(null).wordCount, 0);
});

test('empty answers explicitly disclose non-AI behavior and absent transcription', () => {
  const report = analyzeAnswer('', DEFAULT_QUESTIONS[0]);
  assert.ok(report.checks.every((check) => !check.matched));
  assert.match(report.suggestion, /非 AI/);
  assert.match(report.suggestion, /不會自動轉成文字/);
});

test('literal keyword detection is not represented as correctness or a score', () => {
  const question = { checks: [{ label: '測試方式', keywords: ['test', ''] }] };
  const result = analyzeAnswer('I did NOT TEST this.', question);
  assert.equal(result.checks[0].matched, true);
  assert.match(result.suggestion, /不代表內容正確/);
  assert.ok(!('score' in result));
  assert.ok(!('correct' in result));
  assert.equal(analyzeAnswer('其他內容', question).checks[0].matched, false);
});

test('comparison reports only newly detected topics without guaranteeing improvement', () => {
  const q = DEFAULT_QUESTIONS[0];
  const result = compareAnswers('目標是完成工具', '目標是完成工具，我負責介面並進行測試', q);
  assert.deepEqual(result.newlyMentioned, ['個人貢獻', '驗證方式']);
  assert.deepEqual(compareAnswers('測試', '需求', q).newlyMentioned, ['問題背景']);
  assert.deepEqual(compareAnswers('', '', q).newlyMentioned, []);
});

test('summaries count legitimate answered questions and distinguish retakes', () => {
  const session = {
    questions: DEFAULT_QUESTIONS.slice(0, 3),
    answers: [
      { questionId: 'project-story', text: '我做測試', followupText: '原因', retakeText: '重新說明' },
      { questionId: 'array-boundary', text: '', code: 'return 0;', retakeCode: 'return 1;' },
      { questionId: 'pointer-lifetime', text: '  ', code: '' },
      { questionId: 'unknown', text: '不應計算' },
    ],
  };
  const before = JSON.stringify(session);
  assert.deepEqual(summarizeSession(session), { answered: 2, total: 3, retakes: 2, totalChars: 10 });
  assert.equal(JSON.stringify(session), before);
  assert.deepEqual(summarizeSession(), { answered: 0, total: 0, retakes: 0, totalChars: 0 });
});

test('summary uses most recent record and does not double-count duplicate answers', () => {
  assert.deepEqual(summarizeSession({
    questions: [DEFAULT_QUESTIONS[0]],
    answers: [
      { questionId: 'project-story', text: '舊回答' },
      { questionId: 'project-story', text: '新版' },
    ],
  }), { answered: 1, total: 1, retakes: 0, totalChars: 2 });
});

test('imported prototype-like question IDs create own draft records without prototype pollution', () => {
  const drafts = {};
  const originalPrototype = Object.getPrototypeOf(drafts);
  for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    const draft = ensureDraft(drafts, key, 'int value = 1;');
    assert.ok(Object.hasOwn(drafts, key));
    assert.notEqual(draft, Object.prototype);
    assert.equal(draft.text, '');
    assert.equal(draft.code, 'int value = 1;');
    draft.text = `answer for ${key}`;
    assert.equal(ensureDraft(drafts, key, 'replacement').text, `answer for ${key}`);
  }
  assert.equal(Object.getPrototypeOf(drafts), originalPrototype);
  assert.equal(Object.hasOwn(Object.prototype, 'text'), false);
  const restored = JSON.parse(JSON.stringify(drafts));
  assert.equal(ensureDraft(restored, '__proto__').text, 'answer for __proto__');
  assert.equal(Object.getPrototypeOf(restored), Object.prototype);
});

test('draft helper preserves saved edits and repairs invalid records', () => {
  const drafts = { existing: { text: 'saved', code: 'edited', followupText: 'more' }, bad: null };
  assert.equal(ensureDraft(drafts, 'existing', 'original'), drafts.existing);
  assert.equal(ensureDraft(drafts, 'existing').code, 'edited');
  assert.equal(ensureDraft(drafts, 'bad').text, '');
  drafts.partial={text:'saved',extension:'keep'};
  assert.deepEqual(ensureDraft(drafts,'partial','seed'),{text:'saved',code:'seed',followupText:'',followupShown:false,followupPrompt:'',extension:'keep'});
  assert.throws(() => ensureDraft([], 'question'), TypeError);
});

test('collectImprovementDigest aggregates answered AI feedback improvements and skips unanswered questions', () => {
  const q1 = { id: 'q1', title: '題目一' };
  const q2 = { id: 'q2', title: '題目二' };
  const q3 = { id: 'q3', title: '題目三' };
  assert.deepEqual(collectImprovementDigest({}), { totalAnswered: 0, feedbackCount: 0, items: [] });

  const partial = collectImprovementDigest({
    questions: [q1, q2, q3],
    answers: [
      { questionId: 'q1', text: 'ans1', aiFeedback: { data: { improvements: [{ point: '缺少邊界', suggestion: '補空輸入測試' }, { point: '', suggestion: '' }] } } },
      { questionId: 'q2', text: 'ans2' },
    ],
  });
  assert.equal(partial.totalAnswered, 2);
  assert.equal(partial.feedbackCount, 1);
  assert.deepEqual(partial.items, [{ questionIndex: 1, questionId: 'q1', title: '題目一', point: '缺少邊界', suggestion: '補空輸入測試' }]);

  const full = collectImprovementDigest({
    questions: [q1, q2],
    answers: [
      { questionId: 'q1', text: 'ans1', aiFeedback: { data: { improvements: [{ point: 'P1', suggestion: 'S1' }] } } },
      { questionId: 'q2', text: 'ans2', aiFeedback: { data: { improvements: [{ point: 'P2', suggestion: 'S2' }] } } },
    ],
  });
  assert.equal(full.totalAnswered, 2);
  assert.equal(full.feedbackCount, 2);
  assert.equal(full.items.length, 2);
  assert.equal(full.items[1].questionIndex, 2);
});

test('compareAnswers detects newly added coding reasoning topics on retake', () => {
  const codingQ = QUESTION_BANK.find((q) => q.id === 'coding-two-sum');
  const result = compareAnswers('我用雙層迴圈暴力解。', '我改用雜湊表記錄補數，時間複雜度是 O(n)，並測試空陣列邊界。', {
    ...codingQ,
    checks: codingQ.reasoningChecks || [],
  });
  assert.ok(result.newlyMentioned.includes('解法或查找方式'));
  assert.ok(result.newlyMentioned.includes('複雜度'));
  assert.ok(result.newlyMentioned.includes('邊界情況'));
});

test('buildFocusPrompt formats deduplicated improvement items and respects maxLength', () => {
  assert.equal(buildFocusPrompt({}), '');
  assert.equal(DEFAULT_PROFILE.focus, '');

  const session = {
    questions: [
      { id: 'q1', title: '邊界問題' },
      { id: 'q2', title: '指標生命週期' },
      { id: 'q3', title: '兩數之和' },
    ],
    answers: [
      {
        questionId: 'q1',
        text: 'a1',
        aiFeedback: {
          data: {
            improvements: [
              { point: '缺少邊界條件', suggestion: '補充空陣列與單元素處理' },
              { point: '缺少邊界條件', suggestion: '補充空陣列與單元素處理' },
            ],
          },
        },
      },
      {
        questionId: 'q2',
        text: 'a2',
        aiFeedback: {
          data: {
            improvements: [{ point: '未說明所有權', suggestion: '明確定義誰負責釋放記憶體' }],
          },
        },
      },
      {
        questionId: 'q3',
        text: 'a3',
        aiFeedback: {
          data: {
            improvements: [{ point: '複雜度過高', suggestion: '改用雜湊表降至 O(n)' }],
          },
        },
      },
    ],
  };

  const full = buildFocusPrompt(session);
  assert.ok(full.startsWith('上次練習待加強重點'));
  assert.equal(full.match(/缺少邊界條件/g)?.length, 1);
  assert.ok(full.includes('《邊界問題》缺少邊界條件：補充空陣列與單元素處理'));
  assert.ok(full.includes('《指標生命週期》未說明所有權：明確定義誰負責釋放記憶體'));
  assert.ok(full.includes('《兩數之和》複雜度過高：改用雜湊表降至 O(n)'));

  const bounded = buildFocusPrompt(session, 95);
  assert.ok(bounded.length <= 95);
  assert.ok(bounded.includes('缺少邊界條件'));
  assert.ok(!bounded.includes('複雜度過高'));
});

test('latestExecutionForLanguage returns the latest run matching the selected language', () => {
  assert.equal(latestExecutionForLanguage([], 'python'), null);
  assert.equal(latestExecutionForLanguage(null, 'cpp'), null);
  const history = [
    { language: 'python', results: [{ label: 'py1' }] },
    { language: 'cpp', results: [{ label: 'cpp1' }] },
    { language: 'python', results: [{ label: 'py2' }] },
  ];
  assert.equal(latestExecutionForLanguage(history, 'python')?.results?.[0]?.label, 'py2');
  assert.equal(latestExecutionForLanguage(history, 'cpp')?.results?.[0]?.label, 'cpp1');
  assert.equal(latestExecutionForLanguage(history, 'c'), null);
});

test('feedbackExecutionNote reflects question kind and recorded execution history', () => {
  assert.equal(feedbackExecutionNote({ kind: 'discussion', code: '' }, {}), '');
  assert.equal(feedbackExecutionNote({ kind: 'code-review', code: 'int x;' }, {}), '程式閱讀題，未實際編譯執行');
  assert.equal(feedbackExecutionNote({ kind: 'coding' }, { executionHistory: [] }), '尚未執行範例測資，僅依程式與思路分析');
  assert.equal(
    feedbackExecutionNote({ kind: 'coding' }, { executionHistory: [{ language: 'python', results: [] }] }),
    '依程式、思路與瀏覽器測資紀錄分析（未經隱藏測資）',
  );
});

test('formatAiErrorMessage appends actionable next steps without duplicating hints', () => {
  assert.match(formatAiErrorMessage('後端尚未設定 GEMINI_API_KEY。'), /切換另一家已設定供應商/);
  assert.match(formatAiErrorMessage('需要網站存取碼。'), /資料與連線設定/);
  assert.match(formatAiErrorMessage('目前使用量已達限制，請稍後重試。'), /改用示範練習/);
  assert.match(formatAiErrorMessage('無法連到後端，請檢查網路。'), /已保留在本機/);
  const alreadyHinted = '後端尚未設定 AI API 金鑰，請選擇示範模式。';
  assert.equal(formatAiErrorMessage(alreadyHinted), alreadyHinted);
});

test('deriveVoiceStage transitions cleanly across all 5 interview phases, reconnect, pause, and completion', () => {
  const idle = deriveVoiceStage({ connected: false, voiceStatus: 'disconnected' });
  assert.equal(idle.step, 1);
  assert.equal(idle.phase, 'idle');
  assert.equal(idle.primaryAction, 'voice-connect');
  assert.equal(idle.showDisconnect, false);

  const connecting = deriveVoiceStage({ connected: true, voiceStatus: 'connecting' });
  assert.equal(connecting.step, 1);
  assert.equal(connecting.primaryDisabled, true);
  assert.equal(connecting.showDisconnect, true);

  const speakingQ = deriveVoiceStage({ connected: true, voiceStatus: 'speaking', purpose: 'question' });
  assert.equal(speakingQ.step, 1);
  assert.equal(speakingQ.phase, 'speaking_question');
  assert.equal(speakingQ.primaryDisabled, true);

  const readyMain = deriveVoiceStage({ connected: true, voiceStatus: 'ready', followupShown: false });
  assert.equal(readyMain.step, 2);
  assert.equal(readyMain.primaryAction, 'voice-record');
  assert.match(readyMain.primaryLabel, /主回答/);

  const recMain = deriveVoiceStage({ connected: true, voiceStatus: 'listening', recording: true, recordingSlot: 'main' });
  assert.equal(recMain.step, 2);
  assert.equal(recMain.isRecording, true);
  assert.match(recMain.primaryLabel, /結束主回答/);

  const waitFollowup = deriveVoiceStage({ connected: true, voiceStatus: 'processing', purpose: 'followup' });
  assert.equal(waitFollowup.step, 3);
  assert.equal(waitFollowup.primaryDisabled, true);

  const speakFollowup = deriveVoiceStage({ connected: true, voiceStatus: 'speaking', purpose: 'followup', followupShown: true });
  assert.equal(speakFollowup.step, 3);
  assert.equal(speakFollowup.phase, 'speaking_followup');

  const readyFollowup = deriveVoiceStage({ connected: true, voiceStatus: 'ready', followupShown: true });
  assert.equal(readyFollowup.step, 4);
  assert.match(readyFollowup.primaryLabel, /回答追問/);

  const reconnectFollowup = deriveVoiceStage({ connected: false, voiceStatus: 'disconnected', followupShown: true });
  assert.equal(reconnectFollowup.step, 4);
  assert.equal(reconnectFollowup.primaryAction, 'voice-connect');
  assert.match(reconnectFollowup.primaryLabel, /重新連線以語音回答追問/);

  const recFollowup = deriveVoiceStage({ connected: true, voiceStatus: 'listening', recording: true, recordingSlot: 'followup', followupShown: true });
  assert.equal(recFollowup.step, 4);
  assert.equal(recFollowup.isRecording, true);
  assert.match(recFollowup.primaryLabel, /結束追問/);

  const waitAck = deriveVoiceStage({ connected: true, voiceStatus: 'processing', purpose: 'acknowledge', followupShown: true });
  assert.equal(waitAck.step, 4);
  assert.equal(waitAck.phase, 'waiting_ack');

  const completed = deriveVoiceStage({ connected: true, voiceStatus: 'ready', voiceCompleted: true, isLastQuestion: false });
  assert.equal(completed.step, 5);
  assert.equal(completed.phase, 'completed');
  assert.equal(completed.primaryAction, 'next');
  assert.equal(completed.primaryLabel, '保存並下一題');

  const completedLast = deriveVoiceStage({ connected: false, voiceStatus: 'disconnected', voiceCompleted: true, isLastQuestion: true, paused: true });
  assert.equal(completedLast.primaryLabel, '完成並查看回顧');
  assert.equal(completedLast.primaryDisabled, true);
});

test('buildLiveInterviewPrompt packs context, focus, questions, anti-rewrite rule, and === Qn === template', () => {
  const prompt = buildLiveInterviewPrompt({
    profile: {
      name: '小王',
      role: '韌體工程師',
      difficulty: '進階',
      jd: '熟悉 C/C++ 與 RTOS',
      resume: '曾實作 SPI driver',
      focus: '加強中斷安全與邊界條件',
    },
    questions: DEFAULT_QUESTIONS.slice(0, 2),
  });
  assert.match(prompt, /韌體工程師/);
  assert.match(prompt, /進階/);
  assert.match(prompt, /熟悉 C\/C\+\+ 與 RTOS/);
  assert.match(prompt, /曾實作 SPI driver/);
  assert.match(prompt, /加強中斷安全與邊界條件/);
  assert.match(prompt, /Q1\. 【/);
  assert.match(prompt, /Q2\. 【/);
  assert.match(prompt, /嚴格禁止潤飾/);
  assert.match(prompt, /=== Q1 ===/);
  assert.match(prompt, /=== Q2 ===/);
  assert.ok(LIVE_EXPORT_TRIGGER_TEXT.includes('=== Q1 ==='));
});

test('parseLiveTranscriptPack parses fenced/unfenced packs, cleans placeholders, and handles alternate headings', () => {
  const qs = DEFAULT_QUESTIONS.slice(0, 3);
  const raw = [
    '這是面試官為你整理的紀錄包：',
    '```text',
    '=== Q1 ===',
    '【主回答】',
    '我負責 SPI driver 的緩衝區設計。',
    '【AI追問】',
    '如果中斷重複觸發怎麼辦？',
    '【追問回答】',
    '我會用 ring buffer 並加上 atomic index。',
    '',
    '## Q2：找出陣列邊界問題',
    '主回答：把 <= 改成 <，避免越界讀取。',
    'AI追問：（無）',
    '追問回答：（未作答）',
    '',
    '第 3 題',
    '指標回傳區域變數會變成懸空指標。',
    '```',
  ].join('\n');

  const parsed = parseLiveTranscriptPack(raw, qs);
  assert.equal(parsed.matchedSections, 3);
  assert.equal(parsed.parsedCount, 3);
  assert.equal(parsed.entries[0].text, '我負責 SPI driver 的緩衝區設計。');
  assert.equal(parsed.entries[0].followupPrompt, '如果中斷重複觸發怎麼辦？');
  assert.equal(parsed.entries[0].followupText, '我會用 ring buffer 並加上 atomic index。');
  assert.equal(parsed.entries[1].text, '把 <= 改成 <，避免越界讀取。');
  assert.equal(parsed.entries[1].followupPrompt, '');
  assert.equal(parsed.entries[1].followupText, '');
  assert.equal(parsed.entries[2].text, '指標回傳區域變數會變成懸空指標。');

  const unformatted = parseLiveTranscriptPack('只有一般聊天內容，沒有分段標記', qs);
  assert.equal(unformatted.matchedSections, 0);
  assert.equal(unformatted.parsedCount, 0);
});

test('company guide data, checklist progress, and URL sanitizer stay safe and accurate', () => {
  const mtk = getCompanyById('mediatek');
  assert.equal(mtk.id, 'mediatek');
  assert.equal(mtk.stages.length, 4);
  assert.ok(mtk.checklist.length >= 5);
  assert.ok(mtk.englishExpectation?.searchQuery && mtk.englishExpectation?.summary);
  assert.ok(mtk.sources.length >= 3);
  assert.equal(getCompanyById('nonexistent').id, 'mediatek');
  assert.equal(getCompanyById('tsmc').id, 'mediatek');
  assert.ok(getAvailableCompanies().every((c) => c.available));
  assert.ok(COMPANIES.some((c) => !c.available));

  assert.deepEqual(computeChecklistProgress(mtk, {}), { done: 0, total: mtk.checklist.length, percent: 0 });
  const twoDone = { [mtk.checklist[0].id]: true, [mtk.checklist[1].id]: true };
  const p = computeChecklistProgress(mtk, twoDone);
  assert.equal(p.done, 2);
  assert.equal(p.percent, Math.round((2 / mtk.checklist.length) * 100));

  assert.equal(buildSafeResearchHref('https://careers.mediatek.com/en/jobs'), 'https://careers.mediatek.com/en/jobs');
  assert.equal(buildSafeResearchHref('javascript:alert(1)'), '');
  assert.equal(buildSafeResearchHref('data:text/html,<script>'), '');
  assert.equal(extractResearchHost('https://www.dcard.tw/f/tech_job'), 'dcard.tw');
  assert.equal(formatCleanDisplayUrl('https://careers.mediatek.com/zh-tw/how-we-hire?utm_source=openai&lang=zh'), 'careers.mediatek.com/zh-tw/how-we-hire?lang=zh');
  assert.equal(formatCleanDisplayUrl('javascript:alert(1)'), '');
  assert.equal(getCompanyLabel('common'), '通用題庫');
  assert.equal(getCompanyLabel('mediatek'), '聯發科 專屬');
  assert.equal(questionMatchesCompany({ companyId: 'mediatek' }, 'mediatek', 'company'), true);
  assert.equal(questionMatchesCompany({ companyId: 'common' }, 'mediatek', 'company'), false);
  assert.equal(questionMatchesCompany({ companyId: 'common' }, 'mediatek', 'common'), true);
  assert.equal(questionMatchesCompany({ companyId: 'mediatek' }, 'tsmc', 'all'), false);
  assert.equal(questionMatchesCompany({ companyId: 'mediatek' }, 'tsmc', 'every'), true);
  assert.equal(questionMatchesCompany({ companyId: 'common' }, 'tsmc', 'every'), true);
  assert.equal(questionMatchesCompany({ companyId: 'mediatek' }, 'tsmc', 'other'), true);
  assert.equal(questionMatchesCompany({ companyId: 'tsmc' }, 'tsmc', 'other'), false);
  assert.equal(questionMatchesCompany({ companyId: 'common' }, 'tsmc', 'other'), false);
  assert.equal(questionMatchesCompany({}, 'mediatek', 'all'), true);
  assert.ok(QUESTION_BANK.some((q) => q.id === 'coding-ring-buffer' && q.companyId === 'mediatek'));
  assert.ok(QUESTION_BANK.some((q) => q.id === 'coding-two-sum' && q.companyId === 'common'));
});

test('speech metrics compute honest WPM/fillers and highlight safely without XSS', () => {
  const sample = 'Um, I basically check if <script> is null, like before we push the item, you know.';
  const m = analyzeSpeechMetrics(sample, 10);
  assert.equal(m.rateUnit, 'WPM');
  assert.ok(m.rate > 50);
  assert.ok(m.totalFillers >= 4);
  const html = highlightFillersHtml(sample);
  assert.ok(html.includes('<mark class="filler-mark">Um</mark>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));

  const noDur = analyzeSpeechMetrics('然後我就是用指標', null);
  assert.equal(noDur.rate, null);
  assert.equal(noDur.totalFillers, 2);
  assert.ok(TECH_GLOSSARY.some((x) => x.term === 'volatile' && x.ipa.includes('/')));
  assert.ok(SHADOWING_SENTENCES.length >= 4 && SHADOWING_SENTENCES.every((s) => s.category && s.en && s.zh));
});

test('firmware coding challenges and line diff helper work cleanly', () => {
  const ring = ADVANCED_CODING_CHALLENGES.find((q) => q.id === 'coding-ring-buffer');
  const ones = ADVANCED_CODING_CHALLENGES.find((q) => q.id === 'coding-max-consecutive-ones');
  assert.ok(ring && ones);
  for (const q of [ring, ones]) {
    assert.ok(q.starterCode.python && q.starterCode.c && q.starterCode.cpp);
    assert.ok(q.testCases.length >= 3);
  }
  const diff = computeLineDiff('int a = 1;\nreturn a;', 'int a = 2;\nreturn a;\n// done');
  assert.ok(diff.some((d) => d.type === 'remove' && d.text.includes('= 1')));
  assert.ok(diff.some((d) => d.type === 'add' && d.text.includes('= 2')));
  assert.ok(diff.some((d) => d.type === 'add' && d.text.includes('// done')));
});

test('cross-session stats aggregate coding pass rate and recurring weaknesses', () => {
  const history = [
    {
      questions: [{ id: 'q1' }, { id: 'q2' }],
      answers: [
        {
          questionId: 'q1',
          text: 'ans1',
          executionHistory: [{ results: [{ passed: true }, { passed: false }] }],
          aiFeedback: { data: { improvements: [{ point: '邊界條件', suggestion: '補空輸入' }] } },
        },
        {
          questionId: 'q2',
          text: 'ans2',
          retakeText: 'better',
          aiFeedback: { data: { improvements: [{ point: '邊界條件', suggestion: '補溢位檢查' }] } },
        },
      ],
    },
  ];
  const stats = computeCrossSessionStats(history);
  assert.equal(stats.sessions, 1);
  assert.equal(stats.totalAnswered, 2);
  assert.equal(stats.totalRetakes, 1);
  assert.equal(stats.codingPassRate, 50);
  assert.equal(stats.topWeaknesses[0].point, '邊界條件');
  assert.equal(stats.topWeaknesses[0].count, 2);
  assert.ok(buildCrossSessionFocusPrompt(stats).includes('邊界條件'));
  assert.ok(buildLiveInterviewPrompt({ profile: { interviewLanguage: 'en' }, questions: [] }).includes('engineering English'));
});

test('pinned question queue helpers and prep journey planner compute honest next steps', () => {
  const qs = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }, { id: 'q4' }, { id: 'q5' }, { id: 'q6' }];
  assert.deepEqual(sanitizePinnedIds(['q2', 'q2', 'missing', 'q1', 'q3', 'q4', 'q5', 'q6'], qs), ['q2', 'q1', 'q3', 'q4', 'q5']);
  assert.deepEqual(movePinnedId(['q1', 'q2', 'q3'], 'q2', -1), ['q2', 'q1', 'q3']);
  assert.deepEqual(movePinnedId(['q1', 'q2', 'q3'], 'q2', 1), ['q1', 'q3', 'q2']);
  assert.deepEqual(movePinnedId(['q1', 'q2'], 'q1', -1), ['q1', 'q2']);

  const now = new Date(2026, 11, 20);
  assert.equal(computeDaysUntil('2026-12-22', now), 2);
  assert.equal(computeDaysUntil('2026-12-20', now), 0);
  assert.equal(computeDaysUntil('bad-date', now), null);

  const company = getCompanyById('mediatek');
  const fresh = computePrepJourney({ selectedCompany: 'mediatek', questions: qs, history: [], interviewTargetDate: '2026-12-21', pinnedQuestionIds: ['q1', 'q2'] }, company, now);
  assert.equal(fresh.completedCount, 0);
  assert.equal(fresh.daysLeft, 1);
  assert.equal(fresh.pinnedCount, 2);
  assert.ok(fresh.urgentNote.includes('倒數 1 天'));
  assert.equal(fresh.recommended.step, 1);

  const activeSession = computePrepJourney({ selectedCompany: 'mediatek', questions: qs, active: { id: 's1' }, history: [] }, company, now);
  assert.equal(activeSession.recommended.ctaAction, 'resume');

  const doneChecklist = Object.fromEntries(company.checklist.map((item) => [item.id, true]));
  const progressed = computePrepJourney({
    selectedCompany: 'mediatek',
    questions: qs,
    guideChecklist: { mediatek: doneChecklist },
    history: [{ id: 'h1', questions: [{ id: 'q1' }], answers: [{ questionId: 'q1', executionHistory: [{ results: [{ passed: true }] }], aiFeedback: { data: { improvements: [{ point: '邊界', suggestion: '補空輸入' }] } } }], profile: { interviewLanguage: 'bilingual' } }],
  }, company, now);
  assert.equal(progressed.stages[0].status, 'done');
  assert.equal(progressed.stages[1].status, 'done');
  assert.equal(progressed.stages[2].status, 'done');
  assert.equal(progressed.recommended.step, 4);
  assert.equal(progressed.recommended.ctaAction, 'practice-top-weaknesses');
});

test('company state migration isolates per-company buckets and keeps fresh state unselected', () => {
  assert.equal(getSelectedCompanyOrNull(null), null);
  assert.equal(getSelectedCompanyOrNull('unknown'), null);
  assert.equal(getSelectedCompanyOrNull('mediatek')?.id, 'mediatek');

  const fresh = migrateCompanyState({ history: [], profile: { role: 'R' } });
  assert.equal(fresh.selectedCompany, null);
  assert.ok(fresh.companyData.mediatek);

  const legacy = migrateCompanyState({
    history: [{ id: 'h1' }],
    guideChecklist: { mediatek: { 'mtk-cv': true } },
    pinnedQuestionIds: ['q1'],
    interviewTargetDate: '2026-12-30',
    profile: { role: 'FW', jd: 'C/C++', focus: 'ISR' },
  });
  assert.equal(legacy.selectedCompany, 'mediatek');
  assert.equal(legacy.companyData.mediatek.checklist['mtk-cv'], true);
  assert.deepEqual(legacy.companyData.mediatek.pinnedQuestionIds, ['q1']);
  assert.equal(legacy.companyData.mediatek.interviewTargetDate, '2026-12-30');
  assert.equal(legacy.companyData.mediatek.role, 'FW');
  assert.equal(legacy.companyData.mediatek.focus, 'ISR');

  const b = ensureCompanyBucket(fresh, 'mediatek');
  b.checklist['mtk-cv'] = true;
  assert.equal(ensureCompanyBucket(fresh, 'mediatek').checklist['mtk-cv'], true);
});

test('prep journey supports prepCycleStartedAt reset without dropping history weaknesses', () => {
  const company = getCompanyById('mediatek');
  const qs = [{ id: 'q1' }];
  const doneChecklist = Object.fromEntries(company.checklist.map((item) => [item.id, true]));
  const oldSession = {
    id: 'old-1',
    finishedAt: '2026-12-10T10:00:00.000Z',
    questions: [{ id: 'q1' }],
    answers: [{ questionId: 'q1', retakeText: 'retake', executionHistory: [{ results: [{ passed: true }] }], aiFeedback: { data: { improvements: [{ point: '死結', suggestion: '鎖順序' }] } } }],
    profile: { interviewLanguage: 'bilingual' },
  };
  const oldSession2 = {
    ...oldSession,
    id: 'old-2',
    finishedAt: '2026-12-12T10:00:00.000Z',
  };

  const completed = computePrepJourney({
    selectedCompany: 'mediatek',
    questions: qs,
    companyData: { mediatek: { checklist: doneChecklist, prepCycleStartedAt: null } },
    history: [oldSession2, oldSession],
  }, company, new Date('2026-12-20T10:00:00.000Z'));
  assert.equal(completed.allDone, true);
  assert.equal(completed.completedCount, 4);
  assert.equal(completed.recommended.ctaAction, 'open-reset-cycle');

  const reset = computePrepJourney({
    selectedCompany: 'mediatek',
    questions: qs,
    companyData: { mediatek: { checklist: doneChecklist, prepCycleStartedAt: '2026-12-20T00:00:00.000Z' } },
    history: [oldSession2, oldSession],
  }, company, new Date('2026-12-20T10:00:00.000Z'));
  assert.equal(reset.allDone, false);
  assert.equal(reset.cycleSessionCount, 0);
  assert.equal(reset.stages[0].status, 'done');
  assert.equal(reset.stages[1].status, 'pending');
  assert.equal(reset.stages[2].status, 'pending');
  assert.equal(reset.stages[3].status, 'pending');
  // Weaknesses from full history remain available for targeted retry.
  assert.equal(reset.stages[3].ctaAction, 'practice-top-weaknesses');
});

test('custom company registry, blank factory, and external LLM pack/module parsers work cleanly', () => {
  const tsmc = createBlankCompany({ name: 'TSMC 台積電', role: 'IT 軟體工程師', preferredId: 'tsmc', existingIds: ['mediatek', 'tsmc'] });
  assert.equal(tsmc.id, 'tsmc');
  assert.equal(tsmc.available, true);
  assert.equal(tsmc.isCustom, true);
  assert.ok(tsmc.quickSearchLinks.every((l) => l.url.startsWith('https://')));

  const all = getAllCompanies([tsmc]);
  assert.equal(all.filter((c) => c.id === 'tsmc').length, 1);
  assert.equal(getSelectedCompanyOrNull('tsmc', [tsmc])?.available, true);
  assert.equal(getCompanyLabel('tsmc', [tsmc]), 'TSMC 台積電 專屬'.replace('TSMC 台積電', tsmc.shortName));
  assert.ok(getAvailableCompanies([tsmc]).some((c) => c.id === 'tsmc'));

  // Reject unsafe URLs inside normalizeCustomCompany sources.
  const sanitized = normalizeCustomCompany({
    name: 'Acme Labs',
    sources: [{ title: 'Safe', url: 'https://example.com/a' }, { title: 'XSS', url: 'javascript:alert(1)' }],
  }, { existingIds: ['mediatek'], origin: 'external-llm' });
  assert.equal(sanitized.sources.length, 1);
  assert.equal(sanitized.sources[0].url, 'https://example.com/a');

  // External LLM full-pack prompt + tolerant fenced JSON parser (strips 'coding' kind safely).
  const packPrompt = buildCompanyPackPrompt({ companyName: 'Google', role: 'SWE', notes: 'Systems', questionCount: 4 });
  assert.ok(packPrompt.includes('Google') && packPrompt.includes('禁止 "coding"'));
  const rawPack = `好的！以下為結果：\n\`\`\`json\n${JSON.stringify({
    company: { name: 'Google', shortName: 'Google', mark: 'G', tagline: 'Cloud & Systems', defaultRole: 'SWE', stages: [{ title: 'Phone Screen', duration: '45m', summary: 'DS&A', bullets: ['BFS/DFS'], tip: 'Think aloud', ctaAction: 'guide-start-coding' }], checklist: [{ group: 'Prep', label: 'Review graphs' }], sources: [] },
    questions: [{ id: 'g1', kind: 'coding', title: 'LRU 設計', category: '系統', level: '進階', prompt: '設計 LRU cache', followup: '鎖粒度？', hint: 'hash + DLL', checks: [{ label: 'DLL', keywords: ['雙向鏈結'] }] }],
  })}\n\`\`\`\n希望有幫助！`;
  const parsedPack = parseCompanyPackResponse(rawPack, { existingIds: ['mediatek'], existingQuestionIds: [] });
  assert.equal(parsedPack.company.id, 'google');
  assert.equal(parsedPack.questions.length, 1);
  assert.equal(parsedPack.questions[0].kind, 'discussion');
  assert.equal(parsedPack.questions[0].companyId, 'google');

  // Per-module prompts + parsers (process, checklist markdown fallback, research, english, questions).
  assert.ok(buildModulePrompt('process', tsmc).includes('stages'));
  assert.ok(buildModulePrompt('checklist', tsmc).includes('checklist'));
  assert.ok(buildModulePrompt('english', tsmc).includes('english'.slice(0, 0) + '英文'));
  assert.ok(buildModulePrompt('questions', tsmc).includes('questions'));
  assert.ok(buildModulePrompt('research', tsmc).includes('Markdown'));

  const modProcess = parseModuleResponse('process', JSON.stringify({ stages: [{ title: '初試', duration: '1h', summary: '基礎', bullets: ['Java'], tip: '準備專題', ctaAction: 'guide-start-interview' }] }), tsmc);
  assert.equal(modProcess.stages[0].title, '初試');
  const modChecklist = parseModuleResponse('checklist', '- 複習 SQL\n- 測試網路與麥克風', tsmc);
  assert.equal(modChecklist.checklist.length, 2);
  const modResearch = parseModuleResponse('research', '## 1. 流程\n參考 [TSMC](https://careers.tsmc.com)', tsmc);
  assert.equal(modResearch.researchRecord.meta.external, true);
  assert.equal(modResearch.researchRecord.data.sources[0].url, 'https://careers.tsmc.com/');
  const modEnglish = parseModuleResponse('english', JSON.stringify({ level: '中等', summary: '需讀英文文件', researchMarkdown: '## 英文\n- 簡短自介', sources: [] }), tsmc);
  assert.equal(modEnglish.expectationPatch.level, '中等');
  assert.equal(modEnglish.researchRecord.meta.external, true);
  const modQuestions = parseModuleResponse('questions', JSON.stringify({ questions: [{ id: 'x1', kind: 'code-review', title: 'SQL 索引', category: 'DB', level: '基礎', prompt: '說明 B-Tree 索引', code: 'SELECT * FROM t;', followup: '何時失效？', hint: '看最左前綴', checks: [] }] }), tsmc, ['x1']);
  assert.equal(modQuestions.questions[0].id, 'x1-2');
  assert.equal(modQuestions.questions[0].companyId, 'tsmc');

  // Effective overlay preserves built-in company immutability.
  const overlaid = getEffectiveCompany(tsmc, { customStages: modProcess.stages, customChecklist: modChecklist.checklist, customEnglishExpectation: modEnglish.expectationPatch });
  assert.equal(overlaid.stages[0].title, '初試');
  assert.equal(overlaid.checklist.length, 2);
  assert.equal(overlaid.englishExpectation.level, '中等');
  assert.equal(tsmc.checklist.length, 6);
});

test('computePrepJourney isolates sessions per companyId and Live prompt includes companyName', () => {
  const mtk = getCompanyById('mediatek');
  const google = createBlankCompany({ name: 'Google', role: 'SWE', existingIds: ['mediatek'] });
  const mtkSession = {
    id: 'm1',
    finishedAt: '2026-12-20T09:00:00.000Z',
    questions: [{ id: 'q1' }],
    answers: [{ questionId: 'q1', executionHistory: [{ results: [{ passed: true }] }], aiFeedback: { data: { improvements: [{ point: 'ISR', suggestion: '短' }] } } }],
    profile: { interviewLanguage: 'bilingual' },
  };
  const googleJourney = computePrepJourney({
    selectedCompany: google.id,
    customCompanies: [google],
    questions: [{ id: 'q1' }],
    history: [mtkSession],
  }, google, new Date('2026-12-20T10:00:00.000Z'));
  assert.equal(googleJourney.cycleSessionCount, 0);
  assert.equal(googleJourney.stages[1].status, 'pending');
  assert.equal(googleJourney.stages[2].status, 'pending');

  const mtkJourney = computePrepJourney({
    selectedCompany: mtk.id,
    questions: [{ id: 'q1' }],
    history: [mtkSession],
  }, mtk, new Date('2026-12-20T10:00:00.000Z'));
  assert.equal(mtkJourney.cycleSessionCount, 1);
  assert.equal(mtkJourney.stages[1].status, 'done');

  const livePrompt = buildLiveInterviewPrompt({ profile: { companyName: 'Google Taiwan', role: 'Backend SWE' }, questions: [] });
  assert.ok(livePrompt.includes('目標公司：Google Taiwan'));
});

test('validateCompanyInput and findDuplicateCompany block garbage and duplicate companies', () => {
  for (const [name, role] of [['TSMC', 'SWE'], ['3M', '韌體工程師'], ['聯發科', '系統軟體'], ['Google Taiwan', 'Backend Engineer'], ['HP', 'QA'], ['LINE', 'iOS']]) {
    assert.equal(validateCompanyInput(name, role).ok, true, `${name} / ${role}`);
  }
  for (const [name, role] of [['???', 'SWE'], ['123456', 'SWE'], ['aaaaa', 'SWE'], ['a', 'SWE'], ['https://evil.com', 'SWE'], ['Google', '11111'], ['Google', '!!!']]) {
    assert.equal(validateCompanyInput(name, role).ok, false, `${name} / ${role}`);
  }
  const available = [getCompanyById('mediatek'), createBlankCompany({ name: 'Acme Labs', role: 'SWE', existingIds: ['mediatek'] })];
  assert.equal(findDuplicateCompany('聯發科', available)?.id, 'mediatek');
  assert.equal(findDuplicateCompany('MediaTek', available)?.id, 'mediatek');
  assert.equal(findDuplicateCompany('acme labs', available)?.name, 'Acme Labs');
  assert.equal(findDuplicateCompany('NVIDIA', available), null);
});

test('shouldUseExactQuestions gates verbatim AI question mode strictly on settings toggle + custom + ai', () => {
  assert.equal(shouldUseExactQuestions({ mode: 'ai', questionSource: 'custom', demoExactQuestions: true }), true);
  assert.equal(shouldUseExactQuestions({ mode: 'ai', questionSource: 'custom', demoExactQuestions: false }), false);
  assert.equal(shouldUseExactQuestions({ mode: 'ai', questionSource: 'auto', demoExactQuestions: true }), false);
  assert.equal(shouldUseExactQuestions({ mode: 'demo', questionSource: 'custom', demoExactQuestions: true }), false);
  assert.equal(shouldUseExactQuestions({ mode: 'live', questionSource: 'custom', demoExactQuestions: true }), false);
  assert.equal(shouldUseExactQuestions({}), false);
});
