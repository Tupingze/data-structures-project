export const CODING_CHALLENGES = [
  {
    "id": "coding-two-sum",
    "kind": "coding",
    "title": "找出兩數之和",
    "category": "陣列與雜湊表",
    "level": "基礎",
    "prompt": "給定整數陣列 values 和整數 target，請找出兩個不同位置的元素，使它們的總和等於 target。回傳這兩個位置。假設恰好有一組答案，且同一個元素不能使用兩次。",
    "code": "import sys\n\ndef two_sum(values, target):\n    # TODO: 回傳兩個答案的位置\n    return [-1, -1]\n\ndata = list(map(int, sys.stdin.buffer.read().split()))\nif data:\n    n, target = data[0], data[1]\n    answer = two_sum(data[2:2 + n], target)\n    print(*answer)\n",
    "starterCode": {
      "python": "import sys\n\ndef two_sum(values, target):\n    # TODO: 回傳兩個答案的位置\n    return [-1, -1]\n\ndata = list(map(int, sys.stdin.buffer.read().split()))\nif data:\n    n, target = data[0], data[1]\n    answer = two_sum(data[2:2 + n], target)\n    print(*answer)\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\nvoid two_sum(const int* values, int n, int target, int* out_a, int* out_b) {\n    // TODO: 找出總和等於 target 的兩個索引，寫入 *out_a 與 *out_b\n    *out_a = -1;\n    *out_b = -1;\n}\n\nint main(void) {\n    int n, target;\n    if (scanf(\"%d %d\", &n, &target) != 2 || n <= 0) return 0;\n    int* values = (int*)malloc((size_t)n * sizeof(int));\n    if (!values) return 1;\n    for (int i = 0; i < n; ++i) {\n        if (scanf(\"%d\", &values[i]) != 1) values[i] = 0;\n    }\n    int a = -1, b = -1;\n    two_sum(values, n, target, &a, &b);\n    printf(\"%d %d\\n\", a, b);\n    free(values);\n    return 0;\n}\n",
      "cpp": "#include <iostream>\n#include <utility>\n#include <vector>\nusing namespace std;\n\npair<int, int> twoSum(const vector<int>& values, int target) {\n    // TODO: 回傳兩個答案的位置\n    return {-1, -1};\n}\n\nint main() {\n    int n, target;\n    if (!(cin >> n >> target) || n <= 0) return 0;\n    vector<int> values(n);\n    for (int i = 0; i < n; ++i) cin >> values[i];\n    auto ans = twoSum(values, target);\n    cout << ans.first << \" \" << ans.second << \"\\n\";\n    return 0;\n}\n"
    },
    "followup": "你會如何說明這個解法的時間與空間複雜度？",
    "hint": "先想想：走訪目前元素時，能否快速知道「還缺多少」以及它是否已經出現？",
    "checks": [],
    "reasoningChecks": [
      {
        "label": "解法或查找方式",
        "keywords": [
          "查找",
          "雜湊",
          "hash",
          "unordered_map",
          "補數",
          "差值"
        ]
      },
      {
        "label": "邊界情況",
        "keywords": [
          "邊界",
          "重複",
          "負數",
          "空陣列",
          "不存在"
        ]
      },
      {
        "label": "複雜度",
        "keywords": [
          "時間複雜度",
          "空間複雜度",
          "o(n)",
          "o(1)"
        ]
      },
      {
        "label": "測試方式",
        "keywords": [
          "測試",
          "案例",
          "輸入"
        ]
      }
    ],
    "testCases": [
      {
        "label": "一般情況",
        "input": "4 9\n2 7 11 15\n",
        "expected": "0 1"
      },
      {
        "label": "答案不在開頭",
        "input": "3 6\n3 2 4\n",
        "expected": "1 2"
      },
      {
        "label": "不能重複使用同一位置",
        "input": "2 6\n3 3\n",
        "expected": "0 1"
      }
    ]
  },
  {
    "id": "coding-valid-parentheses",
    "kind": "coding",
    "title": "檢查括號是否配對",
    "category": "字串與堆疊",
    "level": "基礎",
    "prompt": "給定只包含 ()、[]、{} 的字串 s，判斷括號是否依正確順序成對閉合。空字串視為有效。",
    "code": "import sys\n\ndef is_valid(s):\n    # TODO: 判斷括號是否正確配對\n    return False\n\ns = sys.stdin.readline().rstrip(\"\\r\\n\")\nprint(\"true\" if is_valid(s) else \"false\")\n",
    "starterCode": {
      "python": "import sys\n\ndef is_valid(s):\n    # TODO: 判斷括號是否正確配對\n    return False\n\ns = sys.stdin.readline().rstrip(\"\\r\\n\")\nprint(\"true\" if is_valid(s) else \"false\")\n",
      "c": "#include <stdbool.h>\n#include <stdio.h>\n#include <string.h>\n\nbool is_valid(const char* s) {\n    // TODO: 判斷括號是否正確配對\n    return false;\n}\n\nint main(void) {\n    char s[10005] = \"\";\n    if (fgets(s, sizeof(s), stdin)) {\n        s[strcspn(s, \"\\r\\n\")] = '\\0';\n    }\n    printf(\"%s\\n\", is_valid(s) ? \"true\" : \"false\");\n    return 0;\n}\n",
      "cpp": "#include <iostream>\n#include <string>\nusing namespace std;\n\nbool isValid(const string& s) {\n    // TODO: 判斷括號是否正確配對\n    return false;\n}\n\nint main() {\n    string s;\n    getline(cin, s);\n    if (!s.empty() && s.back() == '\\r') s.pop_back();\n    cout << (isValid(s) ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n"
    },
    "followup": "如果輸入可能包含其他字元，你會如何調整規格與測試？",
    "hint": "先處理空字串，再想想如何記住尚未閉合的左括號。",
    "checks": [],
    "reasoningChecks": [
      {
        "label": "使用堆疊追蹤括號",
        "keywords": [
          "堆疊",
          "stack",
          "後進先出"
        ]
      },
      {
        "label": "處理邊界情況",
        "keywords": [
          "空字串",
          "邊界",
          "奇數",
          "錯誤順序"
        ]
      },
      {
        "label": "複雜度",
        "keywords": [
          "時間複雜度",
          "空間複雜度",
          "o(n)"
        ]
      },
      {
        "label": "測試方式",
        "keywords": [
          "測試",
          "案例",
          "輸入"
        ]
      }
    ],
    "testCases": [
      {
        "label": "巢狀配對",
        "input": "()[]{}\n",
        "expected": "true"
      },
      {
        "label": "錯誤順序",
        "input": "([)]\n",
        "expected": "false"
      },
      {
        "label": "空字串",
        "input": "\n",
        "expected": "true"
      }
    ]
  }
];

export const ADVANCED_CODING_CHALLENGES = [
  {
    "id": "coding-longest-unique-substring",
    "kind": "coding",
    "title": "最長不重複子字串",
    "category": "字串與滑動視窗",
    "level": "進階",
    "prompt": "給定只包含 ASCII 字元的字串 s，請回傳不含重複字元的最長連續子字串長度。請讓演算法只需線性走訪字串。",
    "code": "import sys\n\ndef longest_unique(s):\n    # TODO: 回傳最長不重複連續子字串長度\n    return 0\n\ns = sys.stdin.readline().rstrip(\"\\r\\n\")\nprint(longest_unique(s))\n",
    "starterCode": {
      "python": "import sys\n\ndef longest_unique(s):\n    # TODO: 回傳最長不重複連續子字串長度\n    return 0\n\ns = sys.stdin.readline().rstrip(\"\\r\\n\")\nprint(longest_unique(s))\n",
      "c": "#include <stdio.h>\n#include <string.h>\n\nint longest_unique(const char* s) {\n    // TODO: 回傳最長不重複連續子字串長度\n    return 0;\n}\n\nint main(void) {\n    char s[10005] = \"\";\n    if (fgets(s, sizeof(s), stdin)) {\n        s[strcspn(s, \"\\r\\n\")] = '\\0';\n    }\n    printf(\"%d\\n\", longest_unique(s));\n    return 0;\n}\n",
      "cpp": "#include <iostream>\n#include <string>\nusing namespace std;\n\nint longestUnique(const string& s) {\n    // TODO: 回傳最長不重複連續子字串長度\n    return 0;\n}\n\nint main() {\n    string s;\n    getline(cin, s);\n    if (!s.empty() && s.back() == '\\r') s.pop_back();\n    cout << longestUnique(s) << \"\\n\";\n    return 0;\n}\n"
    },
    "followup": "請說明你的時間與空間複雜度，並解釋如何避免重複掃描已處理過的字元。",
    "hint": "用左右邊界維護目前沒有重複字元的視窗，記錄字元最近一次出現的位置。",
    "checks": [],
    "reasoningChecks": [
      {
        "label": "滑動視窗",
        "keywords": [
          "滑動視窗",
          "視窗",
          "left",
          "right",
          "雙指標"
        ]
      },
      {
        "label": "記錄字元位置",
        "keywords": [
          "最近位置",
          "索引",
          "last seen",
          "字元位置"
        ]
      },
      {
        "label": "線性複雜度",
        "keywords": [
          "o(n)",
          "線性",
          "每個字元"
        ]
      },
      {
        "label": "邊界測試",
        "keywords": [
          "空字串",
          "重複字元",
          "測試",
          "邊界"
        ]
      }
    ],
    "testCases": [
      {
        "label": "重複區段",
        "input": "abcabcbb\n",
        "expected": "3"
      },
      {
        "label": "全部相同",
        "input": "bbbbb\n",
        "expected": "1"
      },
      {
        "label": "重複字元後延伸",
        "input": "dvdf\n",
        "expected": "3"
      },
      {
        "label": "空字串",
        "input": "\n",
        "expected": "0"
      }
    ]
  }
];

const MAX_CODE_CHANGES = 1200;
const MAX_CODE_CHANGE_CHARS = 250000;

export function makeCodePatch(previous, next, elapsedSeconds) {
  if (previous === next) return null;
  let start = 0;
  const shared = Math.min(previous.length, next.length);
  while (start < shared && previous[start] === next[start]) start++;
  let oldEnd = previous.length, newEnd = next.length;
  while (oldEnd > start && newEnd > start && previous[oldEnd - 1] === next[newEnd - 1]) { oldEnd--; newEnd--; }
  return { at: Math.max(0, Math.floor(elapsedSeconds)), start, deleteCount: oldEnd - start, insert: next.slice(start, newEnd) };
}

export function applyCodePatches(initialCode, patches = []) {
  let code = String(initialCode ?? '');
  return patches.map((patch) => {
    const start = Math.max(0, Math.min(code.length, patch.start));
    code = code.slice(0, start) + patch.insert + code.slice(start + patch.deleteCount);
    return code;
  });
}

export function analyzeCodingSolution(code, changes = [], reflection = '', question = {}) {
  const source = String(code ?? '');
  const lines = source.split(/\r?\n/);
  const codeLines = lines.filter((line) => line.trim() && !/^\s*(\/\/|\*|\/\*|\*\/)/.test(line));
  const placeholders = /TODO|FIXME|在這裡完成|return\s+false\s*;|return\s*\{\s*-1\s*,\s*-1\s*\}/i.test(source);
  let depth = 0, maxDepth = 0, balanced = true;
  for (const char of source) {
    if (char === '{') maxDepth = Math.max(maxDepth, ++depth);
    if (char === '}' && --depth < 0) { balanced = false; depth = 0; }
  }
  if (depth !== 0) balanced = false;
  const nestedLoop = /\b(for|while)\b[\s\S]{0,1000}\b(for|while)\b/.test(source);
  const duplicateCount = codeLines.length - new Set(codeLines.map((line) => line.trim())).size;
  const finalChanged = source.length > 0;
  const firstEdit = changes[0]?.at ?? null;
  const finalEdit = changes.at(-1)?.at ?? null;
  const thought = String(reflection ?? '').toLowerCase();
  const reasoningChecks = (question.reasoningChecks || []).map((check) => ({
    label: check.label,
    matched: check.keywords.some((keyword) => thought.includes(keyword.toLowerCase())),
  }));
  return {
    versions: changes.length,
    firstEditSeconds: firstEdit,
    lastEditSeconds: finalEdit,
    codeLines: codeLines.length,
    totalLines: lines.length,
    maxBraceDepth: maxDepth,
    balanced,
    placeholders,
    nestedLoop,
    duplicateCount,
    finalChanged,
    reasoningChecks,
    notes: [
      changes.length ? `過程中保存了 ${changes.length} 個程式版本。版本只顯示程式變化，不能單獨判斷當時的思考理由。` : '尚未記錄到程式版本變更。',
      !balanced ? '括號數量看起來不平衡，提交前可再檢查。' : '大括號數量平衡；這不代表程式已通過編譯。',
      placeholders ? '程式中仍找到範例占位內容，可能尚未完成。' : '沒有找到常見的範例占位內容；仍需執行測資確認。',
      nestedLoop ? '找到巢狀迴圈。若迴圈範圍相依，時間可能隨輸入量快速增加，請再分析實際複雜度。' : '未找到明顯的巢狀迴圈；這不足以單獨判斷時間複雜度。',
      duplicateCount ? `偵測到 ${duplicateCount} 行完全重複的非空程式行，可確認是否需要保留。` : '沒有偵測到完全重複的非空程式行。',
    ],
  };
}

export function codeChangeLimit() { return MAX_CODE_CHANGES; }
export function codeChangeSizeLimit() { return MAX_CODE_CHANGE_CHARS; }
