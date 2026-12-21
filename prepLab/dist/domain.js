/**
 * PrepLab demo domain. These rules detect literal wording only.
 * They are not AI evaluation and cannot establish technical correctness.
 */
export const DEFAULT_PROFILE = {
  name: '',
  role: '系統軟體／韌體工程師',
  difficulty: '基礎',
  count: 3,
  requireCoding: false,
  aiProvider: 'auto',
  aiModel: 'auto',
  resume: '',
  jd: '以聯發科公開系統軟體職缺為情境參考：C／C++ 程式設計、作業系統、多執行緒、平台驗證與問題分析。以下題目由本專案設計，並非聯發科真實題庫或內部評分標準。',
  focus: '',
  interviewLanguage: 'bilingual',
};

import { CODING_CHALLENGES, ADVANCED_CODING_CHALLENGES } from './coding.js';

export const DEFAULT_QUESTIONS = [
  {
    id: 'project-story',
    kind: 'discussion',
    title: '把專案經驗說清楚',
    category: '專案經驗',
    level: '基礎',
    prompt: '請介紹一個你參與過的程式專案。當時想解決什麼問題？你實際負責哪些工作，又如何確認成果？',
    code: '',
    followup: '如果重新做一次這個專案，你最想調整哪個決定？請說明原因。',
    hint: '可以依「問題、自己的工作、驗證方式」整理回答。還沒完成的部分也可以如實說明。',
    checks: [
      { label: '問題背景', keywords: ['問題', '需求', '目標', '目的', '背景'] },
      { label: '個人貢獻', keywords: ['我負責', '我實作', '我設計', '我開發', '我完成', '我的工作'] },
      { label: '驗證方式', keywords: ['測試', '驗證', '量測', '比較', 'test'] },
    ],
  },
  {
    id: 'array-boundary',
    kind: 'code-review',
    title: '找出陣列邊界問題',
    category: 'C++ 基礎',
    level: '基礎',
    prompt: '這段程式想計算陣列的總和。請說明可能的問題、你會如何修改，以及會用哪些輸入測試。可以直接編輯程式並解釋你的修改。',
    code: 'int sum(const int* values, int count) {\n    int total = 0;\n    for (int i = 0; i <= count; ++i) {\n        total += values[i];\n    }\n    return total;\n}',
    followup: '如果輸入是空陣列，你的修改會如何處理？你會如何定義 count 的有效範圍？',
    hint: '先說明索引可以取哪些值，再考慮一般輸入與邊界情況。此原型不會執行或驗證程式。',
    checks: [
      { label: '索引與邊界', keywords: ['邊界', '索引', '越界', '超出', 'index', 'count - 1', 'count-1'] },
      { label: '修改理由', keywords: ['小於', '改成', '修改', '條件', 'i < count'] },
      { label: '測試案例', keywords: ['測試', '空陣列', '零個', '一個元素', 'test'] },
    ],
  },
  {
    id: 'pointer-lifetime',
    kind: 'code-review',
    title: '指標指向的資料還在嗎',
    category: '記憶體管理',
    level: '進階',
    prompt: '請閱讀這段函式，說明回傳的指標可能有什麼問題。你會如何修改介面，讓呼叫端能安全取得結果？',
    code: 'const int* makeValue() {\n    int result = 42;\n    return &result;\n}\n\nint main() {\n    const int* value = makeValue();\n    // 呼叫端接下來會使用 value\n}',
    followup: '如果結果是一組較大的資料，你會如何描述資料的擁有者與使用期限？',
    hint: '從 result 的生命週期開始分析，並說明你的修改由誰管理資料。',
    checks: [
      { label: '資料生命週期', keywords: ['生命週期', '區域變數', '作用域', '失效', 'lifetime', '懸空'] },
      { label: '介面修改', keywords: ['回傳值', '傳值', '值回傳', '改成', '修改', '容器', 'vector'] },
      { label: '所有權', keywords: ['所有權', '擁有者', '呼叫端', '管理', 'ownership'] },
    ],
  },
  {
    id: 'system-buffer',
    kind: 'discussion',
    title: '資料來不及處理時怎麼辦',
    category: '系統思考',
    level: '進階',
    prompt: '裝置持續收到資料，但處理速度偶爾跟不上。你會如何設計資料緩衝與處理流程？請先提出需要釐清的條件，再描述你的方案。',
    code: '',
    followup: '現在加上一個條件：可用記憶體有上限。緩衝區滿了之後，你會採用什麼策略，為什麼？',
    hint: '可以先確認資料能否遺失、延遲需求與記憶體限制，再討論方案的取捨。',
    checks: [
      { label: '需求釐清', keywords: ['需求', '釐清', '確認', '延遲', '遺失'] },
      { label: '緩衝策略', keywords: ['緩衝', '佇列', 'queue', 'buffer', '背壓'] },
      { label: '限制與取捨', keywords: ['限制', '上限', '取捨', '丟棄', '等待', '記憶體'] },
    ],
  },
  {
    id: 'duplicate-search',
    kind: 'code-review',
    title: '資料量變大後的效能',
    category: '問題分析',
    level: '進階',
    prompt: '這段程式檢查是否有重複的數字。資料量變大後可能發生什麼事？請提出一個調整方向，並說明你會如何比較修改前後的表現。',
    code: 'bool hasDuplicate(const std::vector<int>& values) {\n    for (size_t i = 0; i < values.size(); ++i) {\n        for (size_t j = i + 1; j < values.size(); ++j) {\n            if (values[i] == values[j]) return true;\n        }\n    }\n    return false;\n}',
    followup: '如果不能使用太多額外記憶體，你會重新選擇哪種方法？請解釋時間與空間的取捨。',
    hint: '先估計目前需要多少次比較，再說明替代方法、額外成本與測試方式。',
    checks: [
      { label: '複雜度分析', keywords: ['複雜度', '平方', 'n²', 'n^2', 'o(n', '比較次數'] },
      { label: '替代方法', keywords: ['排序', '雜湊', 'hash', 'set', 'sort'] },
      { label: '量測與取捨', keywords: ['量測', '測試', '記憶體', '空間', '取捨', '資料量'] },
    ],
  },
  ...CODING_CHALLENGES,
];

// Original practice prompts shaped by public software interview preparation
// topics and published systems/firmware role requirements. They are not
// copied from or represented as actual company interview questions.
const DISCUSSION_QUESTION_CANDIDATES = [
  {
    id: 'algo-complexity-choice', kind: 'discussion', title: '如何比較兩種解法', category: '演算法與複雜度', level: '基礎',
    prompt: '同一個問題可以用排序後掃描，或用雜湊表處理。你會如何比較時間複雜度、額外空間與實際使用情境？', code: '',
    followup: '如果資料量很小，或記憶體非常有限，你的選擇會改變嗎？', hint: '先說明輸入規模與限制，再比較漸進複雜度、常數成本及空間用量。',
    checks: [{label:'時間成本',keywords:['時間複雜度','o(n)','o(n log n)','排序']},{label:'空間取捨',keywords:['空間','記憶體','雜湊']},{label:'依條件選擇',keywords:['資料量','限制','取捨']}],
  },
  {
    id: 'hash-collision-tradeoff', kind: 'discussion', title: '雜湊表碰撞與效能', category: '資料結構', level: '進階',
    prompt: '雜湊表平均查找很快，但不同鍵可能落在同一個位置。請說明碰撞如何處理，以及什麼情況會讓效能退化。', code: '',
    followup: '若輸入由外部使用者控制，你會如何降低大量碰撞造成的風險？', hint: '可以談鏈結串列或開放定址、負載因子、雜湊函式與最壞情況。',
    checks: [{label:'碰撞處理',keywords:['鏈結','開放定址','碰撞']},{label:'複雜度退化',keywords:['最壞','o(n)','負載因子']},{label:'風險緩解',keywords:['雜湊函式','限制','輸入']}],
  },
  {
    id: 'stack-heap-lifetime', kind: 'discussion', title: '堆疊、堆積與物件生命週期', category: 'C／C++ 與記憶體', level: '基礎',
    prompt: '在 C 或 C++ 程式中，區域變數、動態配置資料與全域資料的生命週期有何不同？函式回傳指標或參考時要注意什麼？', code: '',
    followup: 'C++ 中你會用哪些方式避免資源忘記釋放或指標懸空？', hint: '從作用域、配置與釋放責任、物件生命週期說明，並舉安全介面設計的例子。',
    checks: [{label:'生命週期',keywords:['作用域','生命週期','區域變數']},{label:'所有權與釋放',keywords:['所有權','釋放','RAII','智能指標']},{label:'懸空風險',keywords:['懸空','失效','dangling']}],
  },
  {
    id: 'memory-leak-debug', kind: 'discussion', title: '程式長時間執行後記憶體上升', category: '除錯與效能', level: '進階',
    prompt: '一個 C++ 背景服務運作數小時後，記憶體使用量持續增加。你會如何判斷是記憶體洩漏、快取成長，還是正常波動？', code: '',
    followup: '如果問題只在正式設備出現，而且無法直接連接除錯器，你會收集哪些證據？', hint: '先重現與量測，再用記憶體快照、配置追蹤、資源計數和負載測試縮小範圍。',
    checks: [{label:'建立基準與重現',keywords:['重現','基準','量測']},{label:'記憶體分析工具',keywords:['快照','heap','配置追蹤','洩漏檢查']},{label:'正式環境證據',keywords:['日誌','指標','設備','負載']}],
  },
  {
    id: 'process-thread-difference', kind: 'discussion', title: '程式與執行緒的差異', category: '作業系統', level: '基礎',
    prompt: '請比較程式與執行緒在位址空間、資源共享與切換成本上的差異。什麼情況下你會選擇多執行緒？', code: '',
    followup: '多執行緒共用資料會增加哪些問題？', hint: '說明程式隔離、執行緒共享記憶體、建立與切換成本，再連結到工作需求。',
    checks: [{label:'位址空間',keywords:['位址空間','記憶體','隔離']},{label:'資源共享',keywords:['共享','共用','資源']},{label:'使用情境',keywords:['平行','併發','切換成本']}],
  },
  {
    id: 'race-condition', kind: 'discussion', title: '如何找出競爭條件', category: '作業系統與並行', level: '進階',
    prompt: '兩個執行緒會同時更新一個計數器，測試時偶爾少算。你會如何解釋原因、重現問題並修正？', code: '',
    followup: '若改用互斥鎖，哪些地方還需要留意以免造成新的效能或正確性問題？', hint: '說明讀取與寫入交錯、臨界區、同步方式，以及高併發和鎖範圍的測試。',
    checks: [{label:'非原子操作',keywords:['競爭條件','race','讀取','寫入']},{label:'同步工具',keywords:['互斥鎖','mutex','原子']},{label:'鎖的代價',keywords:['死鎖','效能','臨界區']}],
  },
  {
    id: 'deadlock-investigation', kind: 'discussion', title: '兩把鎖造成的死結', category: '作業系統與並行', level: '進階',
    prompt: '執行緒 A 先取得鎖 1 再等鎖 2，執行緒 B 先取得鎖 2 再等鎖 1。請說明為何可能卡住，並提出兩種預防或處理方式。', code: '',
    followup: '你會如何在測試或正式環境中確認確實發生死結？', hint: '可以描述互斥、持有並等待、不可搶占、循環等待等條件，並討論鎖順序或逾時。',
    checks: [{label:'循環等待',keywords:['循環等待','鎖順序']},{label:'預防作法',keywords:['固定順序','逾時','一次取得','try_lock']},{label:'診斷證據',keywords:['堆疊','thread dump','追蹤','死結']}],
  },
  {
    id: 'volatile-atomic', kind: 'discussion', title: 'volatile 與原子操作', category: 'C／C++ 與並行', level: '進階',
    prompt: '在 C／C++ 中，volatile 能否保證多執行緒的計數器不遺失更新？請說明它與 atomic 的用途差異，並提到硬體暫存器的情境。', code: '',
    followup: '若兩個 atomic 變數需要維持一致關係，單獨使用 atomic 是否足夠？', hint: '區分編譯器可觀察性、原子性與同步順序；硬體 I/O 通常還需遵守平台定義。',
    checks: [{label:'volatile 不等同同步',keywords:['不保證原子','不是原子','volatile']},{label:'atomic 用途',keywords:['atomic','原子性','同步']},{label:'硬體情境',keywords:['暫存器','記憶體映射','MMIO']}],
  },
  {
    id: 'interrupt-handler', kind: 'discussion', title: '中斷處理函式應該做多少事', category: '韌體與嵌入式', level: '進階',
    prompt: '裝置中斷發生時，處理函式需要讀取狀態並通知其他工作。哪些工作適合留在中斷上下文，哪些工作應延後處理？', code: '',
    followup: '如果中斷頻率突然變高，系統可能出現什麼症狀？你會如何調查？', hint: '考慮中斷延遲、不可阻塞限制、快速確認硬體狀態，以及工作佇列或 deferred work。',
    checks: [{label:'快速且短小',keywords:['短','快速','延遲']},{label:'不可阻塞限制',keywords:['不可阻塞','sleep','鎖']},{label:'延後處理',keywords:['工作佇列','tasklet','deferred','排程']}],
  },
  {
    id: 'peripheral-bus-choice', kind: 'discussion', title: '選擇 UART、I²C 或 SPI', category: '韌體與嵌入式', level: '基礎',
    prompt: '要連接感測器與主控晶片時，你會如何在 UART、I²C、SPI 之間選擇？請比較連線方式、裝置數量、速度與系統需求。', code: '',
    followup: '若通訊偶爾失敗，你會先檢查哪些訊號或設定？', hint: '不要只背速度；也考慮線數、主從拓樸、位址、時鐘、距離和除錯工具。',
    checks: [{label:'比較介面特性',keywords:['線數','速度','主從','位址']},{label:'依需求取捨',keywords:['需求','裝置數量','功耗','距離']},{label:'故障檢查',keywords:['邏輯分析儀','示波器','時序','波特率']}],
  },
  {
    id: 'priority-inversion', kind: 'discussion', title: '即時系統的優先權反轉', category: 'RTOS 與韌體', level: '進階',
    prompt: 'RTOS 中低優先權工作持有鎖，高優先權工作等待該鎖，而中優先權工作持續執行。請解釋可能的問題與改善方向。', code: '',
    followup: '你會如何驗證修正後仍符合任務的截止時間？', hint: '說明優先權反轉，再談優先權繼承或上限協定與最壞執行時間量測。',
    checks: [{label:'說明優先權反轉',keywords:['優先權反轉','高優先權','低優先權']},{label:'同步策略',keywords:['優先權繼承','優先權上限','mutex']},{label:'截止時間驗證',keywords:['截止時間','最壞執行時間','量測']}],
  },
  {
    id: 'driver-hang-debug', kind: 'discussion', title: 'Linux 驅動載入後系統卡住', category: 'Linux 與驅動程式', level: '進階',
    prompt: '新增 Linux 裝置驅動後，設備偶爾在開機階段卡住。你會如何切分問題範圍並安排除錯步驟？', code: '',
    followup: '如果只在特定硬體版本發生，你會再比對哪些資訊？', hint: '從可重現性、核心日誌、啟動階段、資源與中斷設定、硬體差異逐步排查。',
    checks: [{label:'取得核心證據',keywords:['dmesg','核心日誌','stack trace','堆疊']},{label:'縮小觸發條件',keywords:['重現','二分','版本','啟動階段']},{label:'檢查硬體與資源',keywords:['中斷','時鐘','電源','資源']}],
  },
  {
    id: 'tcp-udp-choice', kind: 'discussion', title: '即時資料該用 TCP 還是 UDP', category: '網路', level: '基礎',
    prompt: '裝置要週期性回報感測資料，其中部分資料遲到就失去用途。你會如何選擇 TCP 或 UDP，並補足可靠性需求？', code: '',
    followup: '如果改走 TCP，連線中斷或重送造成延遲時會如何處理？', hint: '從可靠、有序傳輸、延遲、遺失可否接受，以及應用層序號／逾時／重試討論。',
    checks: [{label:'傳輸特性',keywords:['可靠','有序','重送','連線']},{label:'需求取捨',keywords:['延遲','遺失','即時']},{label:'應用層補強',keywords:['序號','逾時','重試','校驗']}],
  },
  {
    id: 'network-layer-debug', kind: 'discussion', title: '服務無法連線時如何分層排查', category: '網路與安全', level: '基礎',
    prompt: '程式突然無法連接遠端 HTTPS 服務。請從名稱解析、網路連線、TLS 到 HTTP 回應，描述你會如何逐層檢查。', code: '',
    followup: '如果只有部分設備失敗，你還會比較哪些環境資訊？', hint: '使用錯誤訊息與日誌定位層次，再比較 DNS、路由、防火牆、憑證與伺服器狀態。',
    checks: [{label:'分層定位',keywords:['DNS','解析','TCP','連線']},{label:'TLS 與憑證',keywords:['TLS','憑證','握手']},{label:'比較環境',keywords:['日誌','版本','網路','時間']}],
  },
  {
    id: 'database-index-tradeoff', kind: 'discussion', title: '資料庫索引的效益與成本', category: '資料庫', level: '基礎',
    prompt: '一張資料表的查詢變慢。你會如何判斷是否要新增索引？請同時考慮讀取、寫入、儲存空間與查詢計畫。', code: '',
    followup: '若新增索引後查詢仍然很慢，你會接著檢查什麼？', hint: '先找實際慢查詢與執行計畫，再看選擇性、複合索引順序和寫入成本。',
    checks: [{label:'量測查詢',keywords:['慢查詢','執行計畫','explain','量測']},{label:'索引成本',keywords:['寫入','儲存空間','維護']},{label:'欄位與選擇性',keywords:['選擇性','欄位順序','複合索引']}],
  },
  {
    id: 'database-transaction', kind: 'discussion', title: '多步驟更新如何避免資料不一致', category: '資料庫與交易', level: '進階',
    prompt: '一次操作需要更新兩張資料表，第二步失敗可能留下不一致資料。你會如何設計交易與錯誤處理？', code: '',
    followup: '若流程還包含外部服務呼叫，資料庫交易能否涵蓋整個流程？', hint: '說明原子性、提交／回復、隔離需求；跨服務流程要另行考慮補償或可靠事件。',
    checks: [{label:'原子性與回復',keywords:['原子性','rollback','回復','交易']},{label:'一致性邊界',keywords:['一致性','隔離','提交']},{label:'跨服務補償',keywords:['補償','saga','事件','重試']}],
  },
  {
    id: 'test-plan-boundaries', kind: 'discussion', title: '如何替新功能設計測試', category: '測試與品質', level: '基礎',
    prompt: '你完成一個接收使用者輸入並更新資料的功能。請說明會設計哪些單元、整合與邊界測試，並指出安全或錯誤情況。', code: '',
    followup: '若時間有限，你會優先測哪些案例，理由是什麼？', hint: '涵蓋正常流程、空值／極端值、錯誤回應、權限與回歸，並說明風險排序。',
    checks: [{label:'正常與邊界案例',keywords:['正常','邊界','空值','極端值']},{label:'整合與回歸',keywords:['整合','回歸','單元']},{label:'錯誤與安全',keywords:['錯誤','權限','安全']}],
  },
  {
    id: 'flaky-test-debug', kind: 'discussion', title: '偶爾失敗的自動化測試', category: '測試與除錯', level: '進階',
    prompt: 'CI 中有一項測試偶爾失敗，但在本機重跑多半通過。你會如何避免只用重跑掩蓋問題，並找到根因？', code: '',
    followup: '你會如何向團隊說明暫時隔離測試的風險與後續安排？', hint: '保留失敗環境資訊，檢查時間依賴、共享狀態、執行順序、競爭條件與資源限制。',
    checks: [{label:'保存失敗證據',keywords:['日誌','環境','種子','重現']},{label:'檢查非決定性來源',keywords:['競爭','時間','順序','共享狀態']},{label:'修復與追蹤',keywords:['根因','追蹤','隔離','期限']}],
  },
  {
    id: 'retry-idempotency', kind: 'discussion', title: '網路重試會不會重複執行', category: '系統設計', level: '進階',
    prompt: '客戶端呼叫服務逾時，不知道伺服器是否已完成操作，因此再次送出請求。你會如何避免重複扣款或重複寫入？', code: '',
    followup: '如果伺服器在完成寫入後、回覆客戶端前當機，系統如何恢復狀態？', hint: '談逾時不等於失敗、冪等鍵、去重紀錄、原子寫入及可觀測性。',
    checks: [{label:'理解逾時的不確定性',keywords:['逾時','不知道','不確定']},{label:'冪等與去重',keywords:['冪等','idempotency','去重']},{label:'持久化與恢復',keywords:['持久化','原子','恢復','紀錄']}],
  },
  {
    id: 'team-bug-ownership', kind: 'discussion', title: '分享一次你追查問題的經驗', category: '專案合作', level: '基礎',
    prompt: '請分享一次你在專案中遇到難以重現的錯誤或與他人一起解決問題的經驗。你做了什麼、如何同步進度，最後學到什麼？', code: '',
    followup: '如果當時的作法沒有奏效，你接下來會怎麼調整？', hint: '以真實經驗描述背景、你採取的步驟、結果與反思；若是課堂專案也可以。',
    checks: [{label:'具體情境',keywords:['情況','問題','錯誤','背景']},{label:'自己的行動',keywords:['我負責','我檢查','我提出','我協助']},{label:'結果與反思',keywords:['結果','學到','改進','反思']}],
  },
];

const RETAINED_DISCUSSION_IDS = new Set([
  'algo-complexity-choice','stack-heap-lifetime','process-thread-difference','race-condition',
  'interrupt-handler','peripheral-bus-choice','tcp-udp-choice','database-index-tradeoff',
  'test-plan-boundaries','team-bug-ownership',
]);
export const RETIRED_QUESTION_IDS = DISCUSSION_QUESTION_CANDIDATES.filter(question=>!RETAINED_DISCUSSION_IDS.has(question.id)).map(question=>question.id);

const CODE_REVIEW_QUESTIONS = [
  {
    id:'review-null-pointer',kind:'code-review',title:'讀取陣列前有確認指標嗎',category:'C 基礎',level:'基礎',
    prompt:'這段函式想回傳第一個數值。請說明可能的問題、你會如何修改，以及會用哪些輸入測試。',
    code:'int firstValue(const int* values, int count) {\n    if (count == 0) return 0;\n    return values[0];\n}',
    followup:'如果呼叫端傳入負數 count 或空指標，你會如何定義這個函式的行為？',
    hint:'檢查 count 與指標是否都符合使用條件，再說明錯誤回報方式和測試案例。',
    checks:[{label:'指標有效性',keywords:['空指標','null','nullptr','有效']},{label:'輸入範圍',keywords:['負數','count','範圍']},{label:'測試案例',keywords:['測試','空','邊界']}],
  },
  {
    id:'review-buffer-copy',kind:'code-review',title:'複製字串時目的空間夠嗎',category:'C 字串與安全',level:'基礎',
    prompt:'這段程式會把使用者提供的名稱複製到固定大小的緩衝區。請找出風險、提出修改方式，並說明如何測試。',
    code:'void setName(const char* input) {\n    char name[8];\n    strcpy(name, input);\n    printf("%s\\n", name);\n}',
    followup:'若輸入可能是空指標或長度不固定，你會如何設計函式介面？',
    hint:'先比較輸入長度與目的緩衝區容量，再考慮終止字元、截斷或回報錯誤。',
    checks:[{label:'緩衝區容量',keywords:['緩衝區','長度','容量','越界']},{label:'終止字元',keywords:['\\0','終止字元','null terminator']},{label:'安全處理',keywords:['檢查','截斷','回傳錯誤','容量參數']}],
  },
  {
    id:'review-average-zero',kind:'code-review',title:'平均值函式的邊界情況',category:'C／C++ 基礎',level:'基礎',
    prompt:'這段函式計算整數陣列的平均值。請指出邊界或結果上的問題，提出修改方向，並列出測試案例。',
    code:'int average(const int* values, int count) {\n    int total = 0;\n    for (int i = 0; i < count; ++i) {\n        total += values[i];\n    }\n    return total / count;\n}',
    followup:'如果陣列元素總和可能超過 int 範圍，你會怎麼處理？',
    hint:'考慮 count 為零、指標有效性、整數除法和累加溢位。',
    checks:[{label:'零筆資料',keywords:['零','count == 0','除以零','空陣列']},{label:'整數除法',keywords:['整數除法','小數','精度','double']},{label:'累加範圍',keywords:['溢位','long long','範圍']}],
  },
  {
    id:'review-sizeof-pointer',kind:'code-review',title:'用 sizeof 計算指標指向的元素數',category:'C／C++ 指標',level:'進階',
    prompt:'這段函式想複製來源陣列的所有元素。請說明迴圈次數可能為何不正確，以及你會如何修改介面。',
    code:'void copyValues(int* destination, const int* source) {\n    size_t count = sizeof(source) / sizeof(source[0]);\n    for (size_t i = 0; i < count; ++i) {\n        destination[i] = source[i];\n    }\n}',
    followup:'若要讓介面同時支援固定陣列與動態配置的資料，你會怎麼傳遞長度？',
    hint:'函式參數中的陣列會退化為指標，sizeof(source) 取得的是指標大小，不是原陣列大小。',
    checks:[{label:'陣列參數退化',keywords:['指標','退化','pointer']},{label:'sizeof 的結果',keywords:['指標大小','sizeof','元素數']},{label:'明確傳入長度',keywords:['長度參數','count','size']}],
  },
  {
    id:'review-use-after-free',kind:'code-review',title:'釋放後還在使用指標',category:'C／C++ 記憶體',level:'進階',
    prompt:'請閱讀這段 C++ 程式，說明可能出現的錯誤，以及如何改變資源管理方式避免它。',
    code:'int readValue() {\n    int* value = new int(42);\n    delete value;\n    return *value;\n}',
    followup:'若函式需要回傳多筆動態資料，你會如何表達所有權？',
    hint:'追蹤配置、釋放與讀取的先後順序，再考慮值回傳或標準容器／智慧指標。',
    checks:[{label:'釋放後使用',keywords:['釋放後','use-after-free','懸空']},{label:'所有權管理',keywords:['所有權','RAII','unique_ptr','容器']},{label:'替代回傳方式',keywords:['值回傳','vector','智慧指標']}],
  },
  {
    id:'review-shared-counter',kind:'code-review',title:'多個執行緒同時更新計數器',category:'並行程式',level:'進階',
    prompt:'多個執行緒會呼叫這段函式統計完成數量。請說明可能的錯誤，提出修正方式，並指出如何測試。',
    code:'int completed = 0;\n\nvoid markCompleted() {\n    ++completed;\n}',
    followup:'如果改用 mutex 或 atomic，你會如何選擇？還需要注意哪些共享狀態？',
    hint:'遞增不是保證不可分割的操作；討論同步、臨界區和高併發測試。',
    checks:[{label:'競爭條件',keywords:['競爭條件','race condition','遺失更新']},{label:'同步方式',keywords:['atomic','mutex','鎖']},{label:'併發測試',keywords:['併發','多執行緒','壓力測試']}],
  },
  {
    id:'review-signed-overflow',kind:'code-review',title:'累加總和可能超過整數範圍',category:'C／C++ 效能與正確性',level:'進階',
    prompt:'這段函式計算大量感測值的總和。請指出可能的數值錯誤，說明在 C++ 中的影響，並提出修正與測試方向。',
    code:'int sumValues(const int* values, int count) {\n    int total = 0;\n    for (int i = 0; i < count; ++i) {\n        total += values[i];\n    }\n    return total;\n}',
    followup:'如果輸入值本身也可能超出預期範圍，你會在哪一層做檢查？',
    hint:'估算最大累加值並檢查型別範圍；有號整數溢位在 C++ 中不是可依賴的環繞行為。',
    checks:[{label:'數值範圍估算',keywords:['範圍','最大值','上限']},{label:'較寬整數型別',keywords:['long long','int64','寬型別']},{label:'極端測試',keywords:['極端','最大','溢位','測試']}],
  },
];

export const ADDITIONAL_QUESTIONS = [
  ...DISCUSSION_QUESTION_CANDIDATES.filter(question=>RETAINED_DISCUSSION_IDS.has(question.id)),
  ...CODE_REVIEW_QUESTIONS,
];

export const MEDIATEK_QUESTION_IDS = new Set([
  'system-buffer',
  'interrupt-handler',
  'peripheral-bus-choice',
  'coding-ring-buffer',
  'coding-max-consecutive-ones',
]);
export const QUESTION_BANK = [...DEFAULT_QUESTIONS, ...ADDITIONAL_QUESTIONS, ...ADVANCED_CODING_CHALLENGES].map((q) => ({
  ...q,
  companyId: q.companyId || (MEDIATEK_QUESTION_IDS.has(q.id) ? 'mediatek' : 'common'),
}));

const asText = (value) => typeof value === 'string' ? value : '';
const nonBlank = (value) => asText(value).trim().length > 0;
// Counts non-whitespace Unicode code points, not words or API tokens.
const textLength = (value) => Array.from(asText(value).replace(/\s/gu, '')).length;

export function ensureDraft(drafts, key, code = '') {
  if (!drafts || typeof drafts !== 'object' || Array.isArray(drafts)) {
    throw new TypeError('Draft storage must be an object');
  }
  if (!Object.hasOwn(drafts, key) || !drafts[key] || typeof drafts[key] !== 'object' || Array.isArray(drafts[key])) {
    Object.defineProperty(drafts, key, {
      value: { text: '', code: asText(code), followupText: '', followupShown: false, followupPrompt: '' },
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  const value = drafts[key];
  for (const [field, fallback] of Object.entries({text:'', code:asText(code), followupText:'', followupShown:false, followupPrompt:''})) {
    if (value[field] === undefined) value[field] = fallback;
  }
  return value;
}

export function buildQueue(questions = DEFAULT_QUESTIONS, count = 3) {
  const available = Array.isArray(questions) ? questions : [];
  const number = Number(count);
  const take = Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 3;
  return available.slice(0, take).map((question) => ({
    ...question,
    checks: Array.isArray(question.checks)
      ? question.checks.map((check) => ({ ...check, keywords: [...(check.keywords ?? [])] }))
      : [],
  }));
}

export function analyzeAnswer(answer, question = {}) {
  const text = asText(answer);
  const searchable = text.normalize('NFKC').toLocaleLowerCase('zh-TW');
  const checks = (Array.isArray(question?.checks) ? question.checks : []).map((check) => ({
    label: asText(check.label),
    matched: (Array.isArray(check.keywords) ? check.keywords : []).some((keyword) => {
      const normalized = asText(keyword).trim().normalize('NFKC').toLocaleLowerCase('zh-TW');
      return normalized.length > 0 && searchable.includes(normalized);
    }),
  }));
  const missing = checks.find((check) => !check.matched);
  let suggestion;
  if (!nonBlank(text)) {
    suggestion = '尚未輸入文字回答。此處是非 AI 的規則式示範，請先補上你的說明；錄音內容不會自動轉成文字。';
  } else if (missing) {
    suggestion = `示範檢核：尚未找到「${missing.label}」的設定關鍵詞。可以檢查是否需要補充相關說明；這不代表你沒有回答，也不是技術正確性的判定。`;
  } else {
    suggestion = '示範檢核：已找到各項設定關鍵詞。關鍵詞出現不代表內容正確或完整，仍需人工或後續 AI 評估。';
  }
  return {
    wordCount: textLength(text),
    checks,
    suggestion,
    followup: asText(question?.followup) || '請補充一個具體例子，以及你會如何確認結果。',
  };
}

export function compareAnswers(before, after, question = {}) {
  const first = analyzeAnswer(before, question);
  const second = analyzeAnswer(after, question);
  return {
    before: first,
    after: second,
    newlyMentioned: second.checks
      .filter((check, index) => check.matched && !first.checks[index]?.matched)
      .map((check) => check.label),
  };
}

export function summarizeSession(session = {}) {
  const questions = Array.isArray(session?.questions) ? session.questions : [];
  const validIds = new Set(questions.map((question) => question.id));
  const answers = Array.isArray(session?.answers) ? session.answers : [];
  const latestAnswers = new Map();
  for (const answer of answers) {
    if (answer && validIds.has(answer.questionId)) latestAnswers.set(answer.questionId, answer);
  }
  const records = [...latestAnswers.values()];
  return {
    answered: records.filter((answer) => nonBlank(answer.text) || nonBlank(answer.code)).length,
    total: questions.length,
    retakes: records.filter((answer) => nonBlank(answer.retakeText) || nonBlank(answer.retakeCode)).length,
    totalChars: records.reduce((total, answer) => total + textLength(answer.text) + textLength(answer.followupText) + textLength(answer.retakeText), 0),
  };
}

export function collectImprovementDigest(session = {}) {
  const questions = Array.isArray(session?.questions) ? session.questions : [];
  const answers = Array.isArray(session?.answers) ? session.answers : [];
  const answerById = new Map();
  for (const answer of answers) {
    if (answer && typeof answer.questionId === 'string') answerById.set(answer.questionId, answer);
  }
  let totalAnswered = 0;
  let feedbackCount = 0;
  const items = [];
  questions.forEach((question, index) => {
    const answer = answerById.get(question?.id);
    if (!answer) return;
    totalAnswered += 1;
    const improvements = answer.aiFeedback?.data?.improvements;
    if (!answer.aiFeedback?.data) return;
    feedbackCount += 1;
    for (const item of Array.isArray(improvements) ? improvements : []) {
      const point = asText(item?.point).trim();
      const suggestion = asText(item?.suggestion).trim();
      if (!point && !suggestion) continue;
      items.push({
        questionIndex: index + 1,
        questionId: asText(question?.id),
        title: asText(question?.title),
        point,
        suggestion,
      });
    }
  });
  return { totalAnswered, feedbackCount, items };
}

export function buildFocusPrompt(session = {}, maxLength = 2000) {
  const { items } = collectImprovementDigest(session);
  if (!items.length || maxLength <= 0) return '';
  const header = '上次練習待加強重點（請優先針對這些面向出題與追問）：';
  const seen = new Set();
  const lines = [header];
  for (const item of items) {
    const key = `${item.point}\0${item.suggestion}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const titlePart = item.title ? `《${item.title}》` : '';
    const detail = item.suggestion ? `：${item.suggestion}` : '';
    const line = `- ${titlePart}${item.point}${detail}`;
    const candidate = [...lines, line].join('\n');
    if (candidate.length > maxLength) {
      if (lines.length === 1) return candidate.slice(0, maxLength);
      break;
    }
    lines.push(line);
  }
  return lines.length > 1 ? lines.join('\n') : '';
}

export function computeCrossSessionStats(history = []) {
  const sessions = Array.isArray(history) ? history : [];
  let totalAnswered = 0;
  let totalQuestions = 0;
  let totalRetakes = 0;
  let totalCodingCases = 0;
  let passedCodingCases = 0;
  let feedbackCount = 0;
  const topicCounts = new Map();

  for (const session of sessions) {
    const summary = summarizeSession(session);
    totalAnswered += summary.answered;
    totalQuestions += summary.total;
    totalRetakes += summary.retakes;

    const answers = Array.isArray(session?.answers) ? session.answers : [];
    for (const a of answers) {
      if (!a || typeof a !== 'object') continue;
      if (Array.isArray(a.executionHistory)) {
        for (const run of a.executionHistory) {
          for (const item of Array.isArray(run?.results) ? run.results : []) {
            if (item?.passed === true) { passedCodingCases++; totalCodingCases++; }
            else if (item?.passed === false) { totalCodingCases++; }
          }
        }
      }
      const imps = a.aiFeedback?.data?.improvements;
      if (a.aiFeedback?.data) {
        feedbackCount++;
        for (const imp of Array.isArray(imps) ? imps : []) {
          const point = asText(imp?.point).trim();
          if (!point) continue;
          const prev = topicCounts.get(point);
          if (prev) prev.count++;
          else topicCounts.set(point, { point, count: 1, suggestion: asText(imp?.suggestion).trim() });
        }
      }
    }
  }

  const topWeaknesses = [...topicCounts.values()]
    .sort((a, b) => b.count - a.count || a.point.localeCompare(b.point, 'zh-Hant'))
    .slice(0, 6);

  return {
    sessions: sessions.length,
    totalAnswered,
    totalQuestions,
    totalRetakes,
    codingCasesPassed: passedCodingCases,
    codingCasesTotal: totalCodingCases,
    codingPassRate: totalCodingCases > 0 ? Math.round((passedCodingCases / totalCodingCases) * 100) : null,
    feedbackCount,
    topWeaknesses,
  };
}

export function buildCrossSessionFocusPrompt(stats, maxLength = 2000) {
  const list = Array.isArray(stats?.topWeaknesses) ? stats.topWeaknesses : [];
  if (!list.length) return '';
  const lines = ['跨場次高頻待加強重點（請優先在出題與追問中檢驗）：'];
  for (const item of list) {
    const line = `- ${item.point}（出現 ${item.count} 次）${item.suggestion ? `：${item.suggestion}` : ''}`;
    if ([...lines, line].join('\n').length > maxLength) break;
    lines.push(line);
  }
  return lines.length > 1 ? lines.join('\n') : '';
}

export const MAX_PINNED_QUESTIONS = 5;

export function sanitizePinnedIds(ids = [], questions = []) {
  const valid = new Set((Array.isArray(questions) ? questions : []).map((q) => q?.id).filter(Boolean));
  const out = [];
  for (const id of Array.isArray(ids) ? ids : []) {
    if (typeof id !== 'string' || !id || out.includes(id)) continue;
    if (valid.size > 0 && !valid.has(id)) continue;
    out.push(id);
    if (out.length >= MAX_PINNED_QUESTIONS) break;
  }
  return out;
}

export function movePinnedId(ids = [], id, direction = 0) {
  const list = [...(Array.isArray(ids) ? ids : [])];
  const idx = list.indexOf(id);
  const nextIdx = idx + (direction < 0 ? -1 : 1);
  if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return list;
  [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
  return list;
}

export function computeDaysUntil(targetDateStr, now = new Date()) {
  if (typeof targetDateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(targetDateStr)) return null;
  const [y, m, d] = targetDateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  if (!Number.isFinite(target.getTime()) || target.getFullYear() !== y || target.getMonth() !== m - 1 || target.getDate() !== d) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function computePrepJourney(state = {}, company = {}, now = new Date()) {
  const allHistory = Array.isArray(state?.history) ? state.history : [];
  const companyId = company?.id || state?.selectedCompany || 'mediatek';
  // Isolate session progress to the active company (legacy sessions without companyId belong to 'mediatek').
  const companyHistory = allHistory.filter((s) => (s?.companyId || 'mediatek') === companyId);
  const bucket = state?.companyData?.[companyId] || {};
  const cycleStartRaw = typeof bucket.prepCycleStartedAt === 'string' && Number.isFinite(Date.parse(bucket.prepCycleStartedAt))
    ? bucket.prepCycleStartedAt
    : null;
  const cycleStartMs = cycleStartRaw ? Date.parse(cycleStartRaw) : 0;
  // Stage 2-4 count sessions completed in the current prep cycle without deleting historical records.
  const history = cycleStartMs
    ? companyHistory.filter((s) => {
        const ts = Date.parse(s?.finishedAt || '');
        return Number.isFinite(ts) && ts >= cycleStartMs;
      })
    : companyHistory;
  const checklist = (Array.isArray(bucket.customChecklist) && bucket.customChecklist.length)
    ? bucket.customChecklist
    : (Array.isArray(company?.checklist) ? company.checklist : []);
  const checkedMap = (bucket.checklist && Object.keys(bucket.checklist).length)
    ? bucket.checklist
    : (state?.guideChecklist?.[companyId] || {});
  const checkDone = checklist.filter((item) => Boolean(checkedMap[item.id])).length;
  const checkTotal = checklist.length;
  const hasGuideResearch = Boolean(bucket.guideResearch?.data?.summary || state?.guideResearch?.[companyId]?.data?.summary);
  const hasEnglishResearch = Boolean(bucket.englishResearch?.data?.summary || state?.englishResearch?.[companyId]?.data?.summary);
  const rawPinned = Array.isArray(bucket.pinnedQuestionIds) ? bucket.pinnedQuestionIds : state?.pinnedQuestionIds;
  const pinnedIds = sanitizePinnedIds(rawPinned, state?.questions);
  const targetDateStr = bucket.interviewTargetDate || state?.interviewTargetDate || '';
  const daysLeft = computeDaysUntil(targetDateStr, now);
  const stats = computeCrossSessionStats(history);
  const allStats = computeCrossSessionStats(companyHistory);

  const hasPassedCoding = stats.codingCasesPassed > 0;
  const hasEnglishSession = history.some((s) => ['bilingual', 'en'].includes(s?.profile?.interviewLanguage));
  const latestSession = history[0] || companyHistory[0] || null;
  const latestPendingFeedback = latestSession
    ? (latestSession.answers || []).filter((a) => !a?.aiFeedback).length
    : 0;

  const stage1Status = checkTotal > 0 && checkDone === checkTotal
    ? 'done'
    : (checkDone > 0 || hasGuideResearch) ? 'active' : 'pending';
  const stage2Status = history.length >= 1
    ? 'done'
    : state?.active ? 'active' : 'pending';
  const stage3Status = (hasPassedCoding && (hasEnglishSession || hasEnglishResearch))
    ? 'done'
    : (hasPassedCoding || hasEnglishSession || hasEnglishResearch) ? 'active' : 'pending';
  const stage4Status = (history.length >= 2 && stats.totalRetakes >= 1 && latestPendingFeedback === 0)
    ? 'done'
    : history.length >= 1 ? 'active' : 'pending';

  const stages = [
    {
      step: 1,
      id: 'guide',
      title: '確認公司與行前清單',
      status: stage1Status,
      tasks: [
        { label: `行前清單 ${checkDone} / ${checkTotal}`, done: checkTotal > 0 && checkDone === checkTotal },
        { label: hasGuideResearch ? '已整理公開面經' : '整理公開面經（可選）', done: hasGuideResearch },
      ],
      ctaLabel: checkDone < checkTotal ? '前往行前清單' : '檢視行前清單',
      ctaHref: '#company/checklist',
      ctaAction: null,
    },
    {
      step: 2,
      id: 'simulate',
      title: '跑完本輪模擬面試',
      status: stage2Status,
      tasks: [
        { label: state?.active ? '有一場進行中的練習' : `本輪已完成 ${history.length} 場`, done: history.length >= 1 },
        { label: pinnedIds.length ? `已自選 ${pinnedIds.length} 題待練` : '可於題庫自選指定題目', done: pinnedIds.length > 0 || history.length >= 1 },
      ],
      ctaLabel: state?.active ? '繼續練習' : (pinnedIds.length ? `用自選 ${pinnedIds.length} 題開練` : '開始面試'),
      ctaHref: state?.active ? null : (pinnedIds.length ? null : '#setup'),
      ctaAction: state?.active ? 'resume' : (pinnedIds.length ? 'start-pinned-setup' : null),
    },
    {
      step: 3,
      id: 'skills',
      title: '補齊程式實戰與英文',
      status: stage3Status,
      tasks: [
        { label: hasPassedCoding ? `測資通過 ${stats.codingCasesPassed} / ${stats.codingCasesTotal}` : '本輪尚未有程式題測資通過紀錄', done: hasPassedCoding },
        { label: (hasEnglishSession || hasEnglishResearch) ? '已做英文查詢或雙語模擬' : '尚未練英文口說或查詢要求', done: hasEnglishSession || hasEnglishResearch },
      ],
      ctaLabel: !hasPassedCoding ? '去練程式挑戰' : '前往英文練習',
      ctaHref: !hasPassedCoding ? null : '#english',
      ctaAction: !hasPassedCoding ? 'guide-start-coding' : null,
    },
    {
      step: 4,
      id: 'iterate',
      title: '針對弱點重答與收斂',
      status: stage4Status,
      tasks: [
        { label: allStats.topWeaknesses.length ? `已彙整 ${allStats.topWeaknesses.length} 項高頻弱點` : (latestPendingFeedback > 0 ? `最新一場有 ${latestPendingFeedback} 題待生成 AI 回饋` : '完成 AI 回饋後自動統計'), done: allStats.topWeaknesses.length > 0 },
        { label: `本輪已完成重答 ${stats.totalRetakes} 次`, done: stats.totalRetakes >= 1 },
      ],
      ctaLabel: allStats.topWeaknesses.length ? '針對弱點再練一場' : (latestSession ? '前往最新回顧' : '先完成第一場'),
      ctaHref: null,
      ctaAction: allStats.topWeaknesses.length ? 'practice-top-weaknesses' : (latestSession ? 'report' : null),
      ctaId: !allStats.topWeaknesses.length && latestSession ? latestSession.id : null,
    },
  ];

  const completedCount = stages.filter((st) => st.status === 'done').length;
  const allDone = completedCount === stages.length;
  let nextStage = stages.find((st) => st.status !== 'done') || stages[stages.length - 1];
  if (state?.active) nextStage = stages[1];
  let urgentNote = '';
  if (daysLeft !== null) {
    if (daysLeft < 0) urgentNote = `目標日期已過（${targetDateStr}），可更新或清除。`;
    else if (daysLeft === 0) urgentNote = '就是今天：建議快速確認行前清單、反問主管問題與設備。';
    else if (daysLeft <= 2) urgentNote = `倒數 ${daysLeft} 天：建議優先用「自選題目」複習最擔心的 3–5 題，並完成行前清單。`;
    else urgentNote = `距離目標面試還有 ${daysLeft} 天。`;
  }

  return {
    daysLeft,
    urgentNote,
    targetDateStr,
    cycleStartedAt: cycleStartRaw,
    cycleSessionCount: history.length,
    pinnedCount: pinnedIds.length,
    completedCount,
    totalStages: stages.length,
    allDone,
    stages,
    recommended: allDone
      ? {
          step: 4,
          title: '本輪 4 階段已完成',
          reason: '歷史紀錄已完整保留。可以開啟新一輪衝刺，或繼續針對跨場次弱點加強。',
          ctaLabel: '開啟新一輪衝刺',
          ctaHref: null,
          ctaAction: 'open-reset-cycle',
          ctaId: null,
        }
      : {
          step: nextStage.step,
          title: nextStage.title,
          reason: nextStage.tasks.filter((t) => !t.done).map((t) => t.label).join('、') || '各階段均已達成，可持續用弱點重練維持手感。',
          ctaLabel: nextStage.ctaLabel,
          ctaHref: nextStage.ctaHref,
          ctaAction: nextStage.ctaAction,
          ctaId: nextStage.ctaId || null,
        },
  };
}

export function latestExecutionForLanguage(executionHistory, language = 'python') {
  if (!Array.isArray(executionHistory) || !executionHistory.length) return null;
  for (let i = executionHistory.length - 1; i >= 0; i--) {
    const run = executionHistory[i];
    if (run && typeof run === 'object' && (run.language || 'python') === language) return run;
  }
  return null;
}

export function feedbackExecutionNote(question, answer) {
  if (question?.kind === 'coding') {
    return Array.isArray(answer?.executionHistory) && answer.executionHistory.length > 0
      ? '依程式、思路與瀏覽器測資紀錄分析（未經隱藏測資）'
      : '尚未執行範例測資，僅依程式與思路分析';
  }
  if (question?.kind === 'code-review' || Boolean(question?.code)) {
    return '程式閱讀題，未實際編譯執行';
  }
  return '';
}

export function formatAiErrorMessage(rawMessage) {
  const msg = asText(rawMessage).trim() || 'AI 請求失敗，已保留你的回答，請重試。';
  if (/金鑰|OPENAI_API_KEY|GEMINI_API_KEY|尚未設定/.test(msg)) {
    return /示範|供應商/.test(msg) ? msg : `${msg}（可切換另一家已設定供應商，或先改用示範練習）`;
  }
  if (/存取碼/.test(msg)) {
    return /資料與連線設定/.test(msg) ? msg : `${msg}（請點右上角齒輪「資料與連線設定」輸入網站存取碼）`;
  }
  if (/額度|速率|限制|429/.test(msg)) {
    return /示範|供應商/.test(msg) ? msg : `${msg}（可稍後重試、切換另一家供應商，或改用示範練習）`;
  }
  if (/無法連到後端|網路|取消|過久|失敗|異常/.test(msg)) {
    return /保留/.test(msg) ? msg : `${msg}（你的作答已保留在本機，可重試或切換供應商）`;
  }
  return msg;
}

export function deriveVoiceStage({
  connected = false,
  voiceStatus = 'disconnected',
  recording = false,
  recordingSlot = 'main',
  purpose = null,
  followupShown = false,
  voiceCompleted = false,
  paused = false,
  isLastQuestion = false,
} = {}) {
  if (voiceCompleted) {
    return {
      step: 5,
      phase: 'completed',
      statusText: '本題完成',
      primaryLabel: isLastQuestion ? '完成並查看回顧' : '保存並下一題',
      primaryAction: 'next',
      primaryDisabled: Boolean(paused),
      isRecording: false,
      showDisconnect: Boolean(connected),
      hint: '本題兩輪口頭面試已完成，可在下方核對或微調文字稿後繼續。',
    };
  }
  if (voiceStatus === 'connecting') {
    return {
      step: 1,
      phase: 'connecting',
      statusText: '連線中',
      primaryLabel: '正在連線並準備題目…',
      primaryAction: null,
      primaryDisabled: true,
      isRecording: false,
      showDisconnect: true,
      hint: '正在建立麥克風與語音通道，請稍候。',
    };
  }
  if (!connected) {
    if (followupShown) {
      return {
        step: 4,
        phase: 'idle_followup',
        statusText: '尚未連線',
        primaryLabel: '重新連線以語音回答追問',
        primaryAction: 'voice-connect',
        primaryDisabled: Boolean(paused),
        isRecording: false,
        showDisconnect: false,
        hint: '你已完成主回答，可重新連線並口頭回答面試官的追問。',
      };
    }
    return {
      step: 1,
      phase: 'idle',
      statusText: '尚未連線',
      primaryLabel: '開啟語音面試',
      primaryAction: 'voice-connect',
      primaryDisabled: Boolean(paused),
      isRecording: false,
      showDisconnect: false,
      hint: '點擊後才會請求麥克風權限並連接 OpenAI 即時語音。',
    };
  }
  if (recording) {
    if (recordingSlot === 'followup' || followupShown) {
      return {
        step: 4,
        phase: 'recording_followup',
        statusText: '正在收音（追問）',
        primaryLabel: '結束追問回答',
        primaryAction: 'voice-record',
        primaryDisabled: false,
        isRecording: true,
        showDisconnect: true,
        hint: '說完後點擊按鈕送出追問回答。',
      };
    }
    return {
      step: 2,
      phase: 'recording_main',
      statusText: '正在收音（主回答）',
      primaryLabel: '結束主回答並送出',
      primaryAction: 'voice-record',
      primaryDisabled: false,
      isRecording: true,
      showDisconnect: true,
      hint: '說完後點擊按鈕送出主回答，AI 將提出一次追問。',
    };
  }
  if (voiceStatus === 'speaking') {
    if (purpose === 'question') {
      return {
        step: 1,
        phase: 'speaking_question',
        statusText: '面試官唸題中',
        primaryLabel: '面試官正在唸題目…',
        primaryAction: null,
        primaryDisabled: true,
        isRecording: false,
        showDisconnect: true,
        hint: '請先聆聽題目，唸完即可開始口頭回答。',
      };
    }
    if (purpose === 'followup') {
      return {
        step: 3,
        phase: 'speaking_followup',
        statusText: '面試官追問中',
        primaryLabel: '面試官正在提出追問…',
        primaryAction: null,
        primaryDisabled: true,
        isRecording: false,
        showDisconnect: true,
        hint: '請先聆聽追問內容，結束後即可回答追問。',
      };
    }
    return {
      step: 4,
      phase: 'speaking_ack',
      statusText: '面試官結尾中',
      primaryLabel: '正在整理本題結尾與逐字稿…',
      primaryAction: null,
      primaryDisabled: true,
      isRecording: false,
      showDisconnect: true,
      hint: '請等候逐字稿與結尾回應完成。',
    };
  }
  if (voiceStatus === 'processing') {
    if (purpose === 'acknowledge') {
      return {
        step: 4,
        phase: 'waiting_ack',
        statusText: '整理追問中',
        primaryLabel: '正在轉寫追問回答並等待結尾…',
        primaryAction: null,
        primaryDisabled: true,
        isRecording: false,
        showDisconnect: true,
        hint: '正在同步逐字稿與面試官回應，請稍候。',
      };
    }
    return {
      step: 3,
      phase: 'waiting_followup',
      statusText: '生成追問中',
      primaryLabel: '正在轉寫並生成 AI 追問…',
      primaryAction: null,
      primaryDisabled: true,
      isRecording: false,
      showDisconnect: true,
      hint: '正在辨識你的回答並準備一次面試追問。',
    };
  }
  if (followupShown) {
    return {
      step: 4,
      phase: 'ready_followup',
      statusText: '等待回答追問',
      primaryLabel: '開始回答追問',
      primaryAction: 'voice-record',
      primaryDisabled: Boolean(paused),
      isRecording: false,
      showDisconnect: true,
      hint: '點擊開始口頭回答上方追問（本題最後一輪語音互動）。',
    };
  }
  return {
    step: 2,
    phase: 'ready_main',
    statusText: '等待主回答',
    primaryLabel: '開始口頭回答（主回答）',
    primaryAction: 'voice-record',
    primaryDisabled: Boolean(paused),
    isRecording: false,
    showDisconnect: true,
    hint: '準備好後點擊開始說明你的想法與作法。',
  };
}

export const LIVE_EXPORT_TRIGGER_TEXT = '結束面試，請立刻依照約定的 === Q1 === 分段格式輸出本場完整紀錄包（忠實保留我的回答原話，不要潤飾、美化或補充我沒說過的技術名詞）。';

export function buildLiveInterviewPrompt({ profile = {}, questions = [] } = {}) {
  const role = asText(profile?.role).trim() || DEFAULT_PROFILE.role;
  const difficulty = asText(profile?.difficulty).trim() || DEFAULT_PROFILE.difficulty;
  const name = asText(profile?.name).trim();
  const jd = asText(profile?.jd).trim();
  const resume = asText(profile?.resume).trim();
  const focus = asText(profile?.focus).trim();
  const lang = ['zh', 'bilingual', 'en'].includes(profile?.interviewLanguage) ? profile.interviewLanguage : 'bilingual';
  const list = Array.isArray(questions) ? questions : [];
  const langRule = lang === 'en'
    ? 'Please conduct the entire interview in natural, concise engineering English (questions, follow-ups, and closing).'
    : lang === 'bilingual'
      ? '請以繁體中文為主進行對話，專有名詞維持英文；若我以英文回答或句子卡頓，請維持角色自然追問（不打斷糾正），只在紀錄包中忠實保留我的中英文原話。'
      : '請全程使用繁體中文口語自然與我對話，像真人通話一樣有節奏。';

  const profileLines = [
    profile?.companyName ? `- 目標公司：${asText(profile.companyName).trim()}` : '',
    name ? `- 應試者稱呼：${name}` : '',
    `- 目標職務：${role}`,
    `- 難度偏好：${difficulty}`,
    jd ? `- 職缺能力要求：\n${jd}` : '',
    resume ? `- 應試者履歷與專案重點：\n${resume}` : '',
    focus ? `- 本次優先加強方向（請優先在追問中檢驗）：\n${focus}` : '',
  ].filter(Boolean).join('\n');

  const questionBlocks = list.map((q, i) => {
    const idx = i + 1;
    const typeLabel = q?.kind === 'coding' ? '線上程式題（口頭說明思路、資料結構、複雜度與邊界條件即可）'
      : q?.kind === 'code-review' ? '程式閱讀／分析題' : '技術與專案問答題';
    const parts = [
      `Q${idx}. 【${asText(q?.title).trim()}】（${asText(q?.category).trim()} · ${asText(q?.level).trim()} · ${typeLabel}）`,
      `題幹：${asText(q?.prompt).trim()}`,
      q?.code && q?.kind !== 'coding' ? `程式碼：\n\`\`\`\n${asText(q.code).trim()}\n\`\`\`` : '',
      q?.followup ? `參考追問方向（勿直接照唸給應試者，請依回答臨場追問）：${asText(q.followup).trim()}` : '',
    ].filter(Boolean);
    return parts.join('\n');
  }).join('\n\n');

  const templateBlocks = list.map((_, i) => (
    `=== Q${i + 1} ===\n【主回答】\n（忠實記錄應試者 Q${i + 1} 主回答原話或重點；若未作答請寫：（未作答））\n【AI追問】\n（記錄你對 Q${i + 1} 提出的追問；若無追問請寫：（無））\n【追問回答】\n（忠實記錄應試者對追問的回答；若無請寫：（未作答））`
  )).join('\n\n');

  return [
    '你現在是一位專業、嚴謹但友善的台灣軟體／韌體技術面試官，正在進行一場模擬技術面試（本情境僅供練習，不代表任何公司官方立場或真實題庫）。',
    langRule,
    '',
    '【應試者背景與本場情境】',
    profileLines,
    '',
    `【本場指定題目（共 ${list.length} 題，請嚴格依序進行）】`,
    questionBlocks || '（尚無題目）',
    '',
    '【面試進行規則】',
    '1. 一次只問一題：請先簡短打招呼並直接提出 Q1，不要一開始就把所有題目一次列出來。',
    '2. 每題等我回答完後，針對我沒講清楚的邊界條件、時間／空間複雜度、記憶體／並行安全或驗證方法，提出「最多 1 次」具體追問；我回答追問後簡短收尾並進入下一題。',
    '3. 過程中禁止替我補充答案、禁止直接講出標準解法、禁止打分數，也不要空泛誇獎。',
    '4. 請在心裡記下我每一題的實際口頭回答重點（包含我答錯、不確定或漏掉的地方），不要替我腦補修正。',
    '',
    '【結束與輸出紀錄包格式（極重要）】',
    '當全部題目完成，或當我說「結束面試，請輸出紀錄包」時，請立刻停止角色扮演，只輸出下列單一純文字紀錄包，方便我貼回 PrepLab 進行獨立引文分析：',
    '- 嚴格禁止潤飾、美化、擴寫或補充我沒講過的技術名詞；忠實還原我的回答原話與實際覆蓋程度。',
    '- 請務必保留 === Q1 === 等分段標記與三個小標：',
    '',
    templateBlocks || '=== Q1 ===\n【主回答】\n（未作答）\n【AI追問】\n（無）\n【追問回答】\n（未作答）',
    '',
    '如果你已理解規則，請直接用面試官身分簡短開場，並提出 Q1。',
  ].join('\n');
}

function cleanLiveField(raw) {
  const s = asText(raw).trim();
  if (!s) return '';
  if (/^[（(]?(?:未作答|無|略|無補充|無追問|N\/A|none)[）)]?$/i.test(s) || s === '-') return '';
  return s;
}

export function parseLiveTranscriptPack(rawText, questions = []) {
  const list = Array.isArray(questions) ? questions : [];
  const text = asText(rawText)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*```[^\n]*\s*$/.test(line))
    .join('\n')
    .trim();

  const headerRe = /^\s*(?:={2,}\s*|#{1,4}\s*|\*\*\s*)?(?:Q\s*(\d+)|第\s*(\d+)\s*題)(?:\s*[:：\-—=\s.*].*|\s*\**\s*)$/i;
  const sections = new Map();
  let currentIndex = null;
  let buffer = [];

  const flush = () => {
    if (currentIndex !== null && currentIndex >= 1 && currentIndex <= list.length) {
      const prev = sections.get(currentIndex);
      const chunk = buffer.join('\n').trim();
      sections.set(currentIndex, prev ? `${prev}\n${chunk}`.trim() : chunk);
    }
    buffer = [];
  };

  for (const line of text.split('\n')) {
    const match = line.match(headerRe);
    if (match) {
      const num = Number(match[1] || match[2]);
      if (Number.isInteger(num) && num >= 1 && num <= list.length) {
        flush();
        currentIndex = num;
        continue;
      }
    }
    if (currentIndex !== null) buffer.push(line);
  }
  flush();

  const markerRe = /^\s*(?:[【\[]\s*(主回答|AI\s*追問|追問|追問回答|追問補充)\s*[】\]]|(主回答|AI\s*追問|追問|追問回答|追問補充)\s*[:：])\s*(.*)$/i;
  const entries = list.map((q, i) => {
    const idx = i + 1;
    const rawSection = sections.get(idx) || '';
    let activeField = 'text';
    const buckets = { text: [], followupPrompt: [], followupText: [] };

    for (const line of rawSection.split('\n')) {
      const m = line.match(markerRe);
      if (m) {
        const tag = (m[1] || m[2] || '').replace(/\s+/g, '').toLowerCase();
        const rest = m[3] || '';
        if (tag === '主回答') activeField = 'text';
        else if (tag === 'ai追問' || tag === '追問') activeField = 'followupPrompt';
        else activeField = 'followupText';
        if (rest.trim()) buckets[activeField].push(rest);
        continue;
      }
      buckets[activeField].push(line);
    }

    const mainText = cleanLiveField(buckets.text.join('\n'));
    const followupPrompt = cleanLiveField(buckets.followupPrompt.join('\n'));
    const followupText = cleanLiveField(buckets.followupText.join('\n'));
    return {
      index: idx,
      questionId: asText(q?.id),
      title: asText(q?.title),
      text: mainText,
      followupPrompt,
      followupText,
      hasContent: Boolean(mainText || followupText),
    };
  });

  return {
    parsedCount: entries.filter((e) => e.hasContent).length,
    matchedSections: sections.size,
    total: list.length,
    entries,
  };
}

export function shouldUseExactQuestions({ mode, questionSource, demoExactQuestions } = {}) {
  return mode === 'ai' && questionSource === 'custom' && Boolean(demoExactQuestions);
}
