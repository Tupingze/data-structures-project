import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_QUESTIONS, QUESTION_BANK, DEFAULT_PROFILE, buildQueue,
  analyzeAnswer, compareAnswers, summarizeSession, ensureDraft, collectImprovementDigest, buildFocusPrompt,
} from '../dist/domain.js';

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
