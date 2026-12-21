# PrepLab 2.0 — Agent 工作基準

MediaTek 軟體／韌體面試情境課程專案（版本 `2.0.0`），目前示範模式可獨立啟動與操作，真實 GPT／語音仍待金鑰實測驗收。

## 0. 必讀專案文件
修改架構、面試流程、AI 契約或準備 Demo 前，先閱讀對應文件：
- `docs/HANDOFF.md`（交接與移轉細節、環境變數與三人分工）
- `docs/ARCHITECTURE.md`（系統架構、API 契約、模組責任與狀態邊界）
- `docs/DEMO.md`（無金鑰／真金鑰 Demo 步驟與驗收清單）

## 1. Living Status（即時進度看板）
- **最後更新**：`2026-12-21`
- **環境與測試基線**：
  - Node.js `v24.15.0`（需求 `>=22`）。目前離線測試基線 `npm test` 為 `95/95` 通過（含 `validateCompanyInput`/`findDuplicateCompany` 公司輸入防呆、`POST /api/company-generate` 零成本拒絕亂碼與 `validity` 誠實判定、`popover="manual"` 頂層錯誤提示、`POST /api/company-generate` 雙供應商兩段式查證生成、`profile.companyName` 動態指令注入、`customCompanies` 自訂公司註冊表與外部 LLM 整包／逐模組提示詞解析、`getEffectiveCompany` 覆寫、`computePrepJourney` 公司場次隔離、`customCompanies` 備份相容與安全性驗證、`migrateCompanyState`/`ensureCompanyBucket`/`getSelectedCompanyOrNull` 公司狀態隔離與遷移、`prepCycleStartedAt` 階段輪次重設、`companyData` 備份相容驗證、`sanitizePinnedIds`/`movePinnedId`/`computeDaysUntil` 自選待練清單與日期倒數、`companyId` 公司分池與 `questionMatchesCompany`、`POST /api/research` 雙供應商搜尋引註與 URL 安全過濾、`speech-coach.js` 語速 WPM／贅詞高亮／IPA 詞庫、`coding-ring-buffer` 與 `coding-max-consecutive-ones` 三語言韌體題、`computeLineDiff` 回放差異、`computeCrossSessionStats` 跨場次統計、`languagePolish` 原文引文驗證、`interviewLanguage` 雙語與 Realtime 轉寫語言路由、`live` 外部語音指令包與紀錄包解析、5 階段語音狀態機、備份相容等）；Python、C、C++ 程式題已完成示範模式瀏覽器手動驗收，且已完成 Gemini 與 OpenAI 真實文字端對端實測。
  - 備註：Windows Git checkout 換行符轉換會使舊版 `HANDOFF-MANIFEST.json` 的 `verify:handoff` 報雜湊不符（如 `dist/ai-client.js`），此屬預期；交付打包前重新執行 `npm run handoff` 即可。
- **接手後四步驟進度（未經同意不可跳步）**：
  - [x] **1｜設定服務**：本機 `.env` 已設定 `OPENAI_API_KEY` 與 `GEMINI_API_KEY`，`/api/health` 驗證兩者皆 `configured: true`（請確認 `.env` 中 `GEMINI_TEXT_MODEL` 為 `gemini-3.5-flash-lite`）。
  - [ ] **2｜實測文字面試**：已在 Gemini `gemini-3.5-flash-lite` 與 OpenAI `gpt-4.1-mini` 兩家皆跑通「出題 → 作答／程式執行 → 追問 → 一鍵全場回饋 → 重答比較」（引文與技術內容皆核對正確）；待補測斷線／額度不足邊界與最終 `gpt-4.1` 確認。
  - [ ] **3｜實測語音**：使用真實麥克風驗證收音、播音、逐字稿、一次追問、換題與錄音保存；檢查拒絕權限、斷線與重連（尚未實測真實麥克風，僅確認 `realtimeConfigured: true` 時介面處於就緒狀態）。
  - [ ] **4｜調整並完成 Demo**：依教授要求調整職務題目、難度與回饋標準；以真實帳戶完整跑一次 Demo，整理限制與三位組員實際貢獻。
- **實測數據與已知問題**：
  - **`2026-12-18` OpenAI 真實文字實測（`gpt-4.1-mini`，資料分享免費每日額度，虛構資料，3 題含程式挑戰）**：
    - 用量與延遲：`plan`（4,371 tokens，31.0s）、程式題 `followup`（2,861 tokens，4.2s，針對大量重複元素追問）、`feedback` 一鍵生成 3 題（Q1 8.3s / Q2 9.9s / Q3 12.5s，合計 30.6s）、程式題 `compare`（3,829 tokens，7.9s）。引文與程式片段皆 100% 對應原文，且上方「本場待加強重點清單」成功彙整 3 題共 11 條建議（不額外耗 API）。
    - 發現與修復：(1) `gpt-4.1-mini` 原先因引文把逗號改成句號及 `improvements` 缺原文時填寫說明字句，連 6 次遭 `validateEvidence` 擋回 `502`——已強化 `feedback`/`compare` 引文規則並於 `validateEvidence` 新增 `cleanQuote`（僅去外層引號與結尾標點、統一 `\r\n`，仍嚴格拒絕改寫與捏造引文）；(2) `plan` 曾將完整解法寫入 `coding-two-sum` 的 `question.code`——已於 `repairPlannedCodingStarters` 強制同步 `q.code = q.starterCode.python`；(3) 修正深色程式面板內白底按鈕文字色對比（`.coding-editor-panel .btn:not(.primary):not(.soft){color:var(--ink)}`）。
  - **`2026-12-17` Gemini 真實文字實測（`gemini-3.5-flash-lite`，免費層，虛構資料）**：
    - 用量與延遲：`plan`（3,165 tokens，約 3–5s）、`followup`（837／724 tokens，約 2–4s）、`feedback`（1,288 tokens，約 2–4s）、`compare`（1,405 tokens，約 2–5s）。費用為 \$0（Google AI Studio 免費層）。`feedback` 與 `compare` 引文 100% 逐字對應回答原文；程式題 Python 3 組範例測資通過，語音面板誠實顯示僅支援 OpenAI 並停用。
    - 修復的問題：(1) Google AI Studio 對新用戶停用 `gemini-2.5-flash`（404 `PROVIDER_ACCESS`），預設改為 `gemini-3.5-flash-lite`；(2) `schemas.plan` 含 `maxLength`／`maxItems` 觸發 Gemini `responseJsonSchema` 400 狀態機上限，改以 `geminiSchema()` 移除上限欄位後送出（後端 `validateOutput` 仍嚴格檢查）。
    - 已知與後續修復：(1) 7 次呼叫中有 2 次偶發 `502 PROVIDER_ERROR`（Q2 `feedback` 與 Q3 首次 `compare`，相同 payload 重試 `compare` 即成功）——已於 `server/api.mjs` 補上 Gemini 5xx 自動重試 1 次與 `GEMINI_FALLBACK_MODELS` 備援模型支援，並區分上游 400／5xx 錯誤提示；(2) Gemini `plan` 生成的 C++ 起始碼將 `#include <iostream>` 誤寫為 `#iostream` 導致 `clang22` 編譯失敗，且 C 起始碼僅為空 `main()` 缺讀寫框架——已補齊 3 題程式挑戰的 C／C++ 完整起始碼、強化 `plan` 起始碼保護（`repairPlannedCodingStarters`），並修正 Markdown 匯出語言標籤。
  - **近期工作狀態**：
  - `2026-11-27`：程式挑戰整合為共同題庫題型，提供 Python/C/C++ 編輯、執行與範例測資介面，透過後端連接管理者設定的私有 Judge0 runner；版本和執行紀錄可回顧。當時未設定或實測 runner，未呼叫 GPT API。
  - `2026-12-08`：重跑離線測試發現空白回答欄位判斷與 C++ runner 語言名稱比對問題，已修正；擴充題庫及三語言 runner mock 驗證後 `46/46` 通過。真實 Judge0 runner 和 GPT API 均未連線驗證；本機伺服器啟動成功，但 HTTP 健康檢查受限於執行環境。
  - `2026-12-08`：依 Microsoft、Amazon、MediaTek 公開資料篩選題庫，新增 7 道程式閱讀題及 1 道進階程式挑戰，另保留 10 道直接面試討論題；淘汰的候選題會從舊版本機題庫移除，自訂題與歷史快照保留。來源見 `docs/INTERVIEW-QUESTION-RESEARCH.md`。
  - `2026-12-08`：程式挑戰改為只提供 Python，使用 Pyodide 在瀏覽器 sandboxed iframe／Web Worker 執行，逾時 5 秒停止；移除 C/C++ 挑戰範本及 Judge0 後端執行端點。練習設定新增「必定包含一題程式題」，示範與 GPT 抽題皆保留程式挑戰。當日尚未執行測試或瀏覽器驗收；首次執行需要網路下載 Pyodide，未呼叫 GPT API。
  - `2026-12-09`：完成程式挑戰瀏覽器手動驗收。修正 `dist/coding.js` 換行字元語法、`dist/app.js` 缺少的 `scheduleCodeChange()`，以及 Worker 內正規表示式跳脫問題。已勾選「必含程式題」時抽題有程式題；取消時本次 3 題為兩道文字題加一道 Python 題（取消代表不強制，仍可能隨機抽中）。挑戰介面只顯示 Python 3，未見 C/C++ 或其他語言選項。括號題與 Two Sum 各 3 組範例測資全數通過；Two Sum 自訂輸入輸出 `1 2`。語法錯誤會顯示 Python 錯誤訊息；無限迴圈會在 5 秒後停止，重新載入環境後可再執行。編輯版本自動記錄，完成後成功進入 3/3 題回顧，保留程式碼、5 個版本、4 次成功執行紀錄、解題備註，並顯示完成度／效率／精簡度規則線索。GPT 回饋未生成、未呼叫 GPT API。`npm test` 為 `43/44` 通過；唯一失敗為 backend 測試的安全題目 ID 正向案例（`q_1-abc` 預期 200，實際 502），與程式題瀏覽器流程不同。
  - `2026-12-09`：修正程式題錯誤與逾時結果未存入回顧執行紀錄的問題。Python Worker 的語法錯誤、5 秒逾時及執行環境錯誤現在都會以結果物件返回並保存。瀏覽器手動驗收完成：提交包含語法錯誤與無限迴圈的練習後，回顧頁顯示兩筆執行紀錄；分別展開可查看 `SyntaxError: invalid syntax` traceback 與「程式執行超過 5 秒，已停止。」訊息。`node --check dist/app.js` 通過；`npm test` 仍為 `43/44`，唯一失敗仍是上述無關的 backend 安全 ID 測試。此驗收未生成 GPT 回饋，也未呼叫 GPT API。
  - `2026-12-09`：修正 backend 測試的唯一失敗。測試 fixture 沿用已淘汰的 C/C++ 起始程式欄位，但目前 Responses API schema 僅接受 `starterCode.python`，導致合法 ID `q_1-abc` 的 mock 輸出先在 schema 驗證被拒。將 `tests/backend.test.mjs` fixture 更新為目前的 Python-only schema 後，該案例通過，`npm test` 全數 `44/44` 通過；未呼叫 GPT API。
  - `2026-12-09`：恢復 C、C++ 程式挑戰語言選擇；Python 使用 Pyodide，C/C++ 由 Clang/LLD WebAssembly 在瀏覽器 Worker 編譯並用 WASI 執行，不連 Judge0、不傳程式碼到後端，5 秒逾時。C 和 C++ 各 3 組範例測資、Python 3 組範例測資在本機網站實測全數通過。C/C++ 編譯器初次下載約 29 MB；未呼叫 GPT API。
  - `2026-12-09`：改善程式編輯器操作：輸入 `(`、`[`、`{`、單／雙引號會補上結尾符號並保留游標位置；輸入配對結尾符號時游標跳過既有符號；Backspace 可成對刪除空括號；Enter 在 `{}` 中建立縮排區塊並延續一般縮排；Tab 插入兩格空白，也支援為選取的多行縮排。未涉及執行環境或 GPT API。
  - `2026-12-09`：題目管理新增預覽、題目類型／難度／是否含程式情境／是否為編寫程式題的多條件篩選，以及依難度或程式情境排序；預覽可查看題名、題幹、程式碼及程式題範例測資。已在目前開啟的本機網站手動驗收：25 題正常顯示，程式挑戰篩選為 3 題、進階程式挑戰為 1 題，無程式情境交集正確顯示 0 筆及空狀態；難度與程式情境兩種排序均確認有效，清除篩選可還原原始順序。程式題預覽包含題名、題幹、Python 起始碼和範例測資。`node --check dist/app.js`、`git diff --check` 通過；未呼叫 GPT API。
  - `2026-12-09`：題目管理篩選改成「題型」與「難度」兩組按鈕（各含全部選項），點選後即時列出符合條件的題目；排列方式下拉與清除條件維持原控制。題庫卡片和題目預覽文字各放大一號。已在目前開啟的網站驗收：程式挑戰顯示 3 題，合併進階條件後顯示 1 題，清除條件恢復 25 題；程式題預覽內容正常。`node --check dist/app.js`、`git diff --check` 通過；未呼叫 GPT API。
  - `2026-12-09`：調整題目預覽資訊順序，題名移到標籤上方並再放大一號；題目卡片整行可點擊或以鍵盤 Enter／空白鍵開啟預覽，移除冗餘的預覽按鈕，編輯／刪除仍各自操作。已在目前開啟的網站驗收：點擊卡片題幹區開啟正確題目預覽，題名在標籤上方且字級較大；編輯按鈕開啟編輯表單後取消，未保存或修改題庫。`node --check dist/app.js`、`git diff --check` 通過。
  - `2026-12-15`：文字面試擴充支援雙供應商（OpenAI Responses + Google AI Studio Gemini `generateContent`），`.env.example` 新增 `GEMINI_API_KEY`、`GEMINI_TEXT_MODEL=gemini-2.5-flash`、`AI_PROVIDER=auto`；網頁「練習設定」可手動切換 `auto`／`gemini`／`openai`。採方案 A：即時語音維持 OpenAI Realtime（未設 `OPENAI_API_KEY` 時誠實提示不啟用）。離線測試擴充至 `49/49` 通過；本次皆為離線 mock 測試，尚未以真實金鑰呼叫 OpenAI 或 Gemini API。
  - `2026-12-17`：補齊 3 題程式挑戰的 C／C++ 起始碼並修正報告 Markdown 匯出語言標籤；`server/api.mjs` 與 `.env.example` 新增 Gemini 5xx 自動重試 1 次、預設內建自動備援模型切換（可用 `GEMINI_FALLBACK_MODELS=none` 關閉）與前端明確切換提示、以及 `plan` C／C++ 起始碼保護；練習設定新增依供應商區分的白名單模型選單（如 `gemini-3.1-flash-lite`、`gpt-4.1-mini` 等），離線測試擴充至 `55/55` 通過。
  - `2026-12-18`：完成 3 項核心體驗升級並通過示範與真實 OpenAI（`gpt-4.1-mini`）瀏覽器端對端驗收：(1) 程式挑戰題補上示範與 AI 追問（針對程式碼與測資執行紀錄）並於回顧顯示追問補充；(2) 修復 `codingReview` 未渲染重答對照與 `editRetake` 未帶入 C/C++ 程式的 Bug，統一文案為「AI」；(3) 回顧頁新增「一鍵生成剩餘 N 題 AI 回饋」與純前端「本場待加強重點清單」彙整（`collectImprovementDigest`）；並修復 `validateEvidence` 外層引號／結尾標點誤殺、`plan` `q.code` 防洩漏同步與深色面板按鈕對比。另接續完成弱點導向再練一場閉環（`profile.focus`／`buildFocusPrompt`）、修復題庫編輯程式題會覆寫清空 C／C++ 起始碼的 Bug 並加上題型條件欄位與三語言預覽、Markdown 匯出補上 `executionHistory` 與隱藏空引文框，以及 4 項體驗修補（AI 按鈕計時等待提示、程式題測資結果於重繪後保留顯示、AI 回饋頁尾依題型誠實顯示執行說明、AI 錯誤提示延長 10 秒並附可手動關閉鈕與下一步建議），離線測試擴充至 `66/66` 通過。
  - `2026-12-19`：依真實麥克風體驗回饋重構即時語音面試流程：(1) 非程式題於 OpenAI 語音可用時改成「AI 即時語音面試／純文字＋本機錄音」互斥二選一分頁（預設語音分頁但不自動連線），徹底分離兩套錄音；(2) 新增 5 步驟進度條與單一情境主按鈕（`deriveVoiceStage`），連線後隱藏「連接語音」改於右上角「結束語音」，主回答與追問階段自動切換文案並於第 2 輪完成後鎖定、高亮「保存並下一題」；(3) 修正 `dist/realtime.js` 僅收追問逐字稿的缺漏，完整顯示 AI 開場、追問與第 2 輪收尾逐字稿（含 `response.done` 保底提取）並保留可展開微調文字欄；(4) 移除無效常駐「播放語音」鈕（改為自動播放被擋時才跳出解鎖條），並以本地 `MediaRecorder` 錄下遠端 WebRTC 音軌提供免額度單句「重播這句」，離線測試擴充至 `70/70` 通過（真實麥克風待重測驗證）。另新增零語音 API 額度的 **`Live 外部語音`** 模式（`mode: 'live'`，保留既有 OpenAI WebRTC 站內語音）：PrepLab 作為 Context & Prompt Offerer 打包職務、履歷、上次弱點與本場題目成嚴格面試官指令包（`buildLiveInterviewPrompt`）供使用者於官方 Gemini / ChatGPT 語音對談，結束後貼回 `=== Qn ===` 分段紀錄包（`parseLiveTranscriptPack`）填入各題草稿並無縫進入回顧頁進行獨立文字 AI 引文檢視與弱點追蹤，離線測試擴充至 `73/73` 通過。
  - `2026-12-19`：完成 Stitch 探索並實作 **Option B — 對話流面試工作台** 於非程式面試練習室（`#room`）：進入非程式非 Live 面試時以 `body.is-room-focus` 隱藏側邊欄、頂欄與頁尾，改為極簡頂欄、單欄置中（`840px`）題目卡（含折疊提示與閱讀題程式框）、統一語音＋文字對話流（`#room-feed`，無分頁與左右硬切），以及底部統一輸入／語音 Dock（`#room-dock`，支援 `改用文字輸入`／`收合文字輸入`、`微調文字稿` 即時同步氣泡且不失焦，保留 `deriveVoiceStage` 狀態機與單句重播）。`npm test` 維持 `73/73` 通過，並以示範模式完成瀏覽器互動與視覺驗收（零 console 錯誤，切換至程式題／總覽頁時正常恢復完整導覽列；尚未重測真實麥克風）。
  - `2026-12-20`：**Phase 1–3 一次到位 + 全站 UI 去 AI 感大改**：
    - **Phase 1**：側欄新增「面試須知（`#guide`）」＋ 可擴充目標公司架構（`dist/company-guide.js`）＋ `POST /api/research` 雙供應商連網搜尋引註端點（僅取搜尋引擎中繼資料網址）；瀏覽器實測時已見真實 OpenAI Web Search 快取結果，並修補 inline markdown `[label](url)` 連結渲染與 `utm_*`／percent-encoded URL 顯示清理（`formatCleanDisplayUrl`）。
    - **Phase 2（預設 `中英混合`）**：`profile.interviewLanguage`（`bilingual` 預設／`zh`／`en`）貫穿 `#setup`、`server/api.mjs` 文字指令、OpenAI Realtime 轉寫語言與 `Live` 指令包；新增 `dist/speech-coach.js`（純前端誠實 WPM 語速＋中英文贅詞高亮統計、16 詞韌體／CS 高頻詞 IPA 發音卡＋`0.75x`/`1.0x` 瀏覽器 TTS 跟讀）；AI `feedback` 新增 `languagePolish` 英文表達改寫（嚴格經 `validateEvidence` 驗證原文，絕不評斷口音）。
    - **Phase 3（差異化護城河）**：`dist/coding.js` 新增 2 題 MediaTek 韌體向三語言可執行程式挑戰（`coding-ring-buffer`、`coding-max-consecutive-ones`，程式題共 5 題）與 `computeLineDiff`；回顧頁 `#report` 新增 **Edit Replay 時間軸播放器**（滑桿＋播放／暫停＋執行節點標記＋行差異高亮）、**引文核對定位**（點擊 `✓ 已核對原文 · 定位` 反白原文＋AI 稽核條）；歷史頁 `#history` 新增 **跨場次弱點追蹤與測資通過率**（`computeCrossSessionStats`）。
    - **UI 去 AI 感大改與自我審查修正**：移除全站無意義英文大標（`YOUR NEXT CHAPTER` 等）、側欄勵志金句框與說教式副標；改成扁平高對比工程工作台風格（移除傾斜假終端窗）；依瀏覽器自審修正 `<main>` 黑框 focus outline、IPA 網格改 4×4 對齊底部按鈕、`#questions` 啟用篩選鈕改統一森林綠、hero 副標斷行與空狀態間距。離線測試提升至 **`83/83`** 通過。
- **近期變更紀錄**：
  - `2026-12-21`：補齊**AI 公司生成進度／廠牌選單與防亂輸入 3 道防線**：(1) 修復 `#add-company-ai-form` 固定底部鈕無 loading 回饋問題，新增轉圈進度卡＋分階段讀秒與供應商／模型聯動選單；(2) 新增前後端 `validateCompanyInput`／`isPlausibleLabel`（零成本攔截純數字／符號／重複字元／網址）與 `findDuplicateCompany`（擋重複公司）；(3) `POST /api/company-generate` 補抗注入指令與 `validity` 判定（亂碼回 `422 INVALID_COMPANY_INPUT` 絕不硬掰，低來源預覽顯示警示條），`followup`／`feedback` 同步補無意義亂碼誠實處理；(4) `#toast` 升級 `popover="manual"` 頂層顯示，修正彈窗開啟時錯誤提示被遮蔽的問題。`npm test` 提升至 `95/95`，瀏覽器實測 0 API 浪費、0 console errors。
  - `2026-12-21`：完成**可擴充自訂公司模組（AI 查證生成 + 免金鑰外部 LLM 提示詞 + 全站去聯發科硬編碼）**：(1) 新增 `POST /api/company-generate`（複用後端 `.env` 的 OpenAI／Gemini，兩段式「真連網搜尋 → 嚴格 JSON 組裝」生成 4 步流程、行前清單、英文要求與問答／程式閱讀專屬題，`sources` 僅取搜尋中繼資料網址且禁生易壞的三語言 `coding` 題）；(2) 新增免金鑰備案：整包公司生成指令＋JSON 預覽匯入、手動建立空白公司，以及 5 個獨立模組（`process`／`research`／`checklist`／`english`／`questions`）各自的 `外部 LLM 輔助` 指令與解析套用（`外部 LLM 整理` 誠實標記不混充站內驗證）；(3) 全面清理全站 8 處寫死耦合：`getAllCompanies`/`getEffectiveCompany` 動態註冊表、後端 AI 文字與 Realtime 指令動態帶入 `profile.companyName`、`Live` 指令包帶入公司名、`computePrepJourney`／`#dashboard` KPI／`#history` 依公司隔離、題庫「恢復範例」保留自訂公司題目、頁尾與搜尋框去硬編碼、`customCompanies`（上限 12 家）與 `session.companyId`/`companyName` 完整備份驗證；(4) 瀏覽器實機完整驗證（含匯入、跨頁隔離、外部研究標記、刪除清理、彈窗底部按鈕固定，**0 console errors**），`npm test` 提升至 `93/93`。
  - `2026-12-20`：完成**公司模組化與統一入口重構**：側欄品牌下方新增單一公司切換按鈕並支援未選公司狀態（`selectedCompany: null` 時隱藏公司專屬項目、未選狀態訪問 `#company/*`/`#setup`/`#english`/`#questions` 自動導向 `#companies`）；新增可搜尋的 `#companies` 公司 Portfolio 頁並移除 `#company/*`、`#english`、`#questions` 重複公司切換條；將 `#guide` 拆分為 4 個獨立模組子分頁（`#company/process` 流程須知、`#company/research` 面經搜尋、`#company/checklist` 行前清單、`#company/sources` 公開來源，舊 `#guide` 自動轉址）；建立 `state.companyData[companyId]` 每家公司獨立資料與相容遷移（`migrateCompanyState`／`ensureCompanyBucket`）；總覽頁 `#dashboard` 新增「重設階段進度」彈窗與 `prepCycleStartedAt` 輪次歸零（完整保留歷史紀錄與跨場次弱點統計）。修復 `window.history.replaceState` 遮蔽錯誤並完成瀏覽器雙狀態與視覺複驗（0 console errors），`npm test` 提升至 `88/88`。
  - `2026-12-20`：新增「**動態準備引導（`#dashboard`）**」與「**自選指定題目待練清單（`#questions` ↔ `#setup`）**」：總覽頁依真實本機進度計算 4 階段狀態與目前唯一推薦動作（`computePrepJourney`）並支援選填目標面試日倒數（`state.interviewTargetDate`）；題庫每列新增 `＋ 待練`／`✓ 已選待練`（最多 5 題，存 `state.pinnedQuestionIds` 與備份相容），`#setup` 新增 `自動抽題 | 自選指定題目` 切換、即時搜尋加入、`↑`／`↓` 調整 Q1–Q5 順序與直接依序開練；同步修正 `#setup` 右側摘要欄 `data-detail` 對應與 `#dashboard` 兩欄對齊。瀏覽器完整驗證通過（0 console errors），`npm test` 提升至 `85/85`。
  - `2026-12-20`：依 Stitch 設計稿完成非程式練習室 `#room` V2 改版：新增 `語音對談 | 文字回答` 切換滑桿、真實麥克風聲紋模組（`dist/waveform.js` Web Audio API `AnalyserNode`）、草稿送出流（打字不鏡像到氣泡，送出自動追問、移除冗餘 `查看追問` 鈕）、3 階段單一主按鈕與切換防衝突保護（收音中確認對話框、轉寫中鎖定滑桿、未送出文字草稿保留提示）；同時將側欄 `英文練習` 移至 `開始面試` 下方，並為 `#questions` 題庫與抽題加入目標公司分池（`聯發科 專屬`／`通用題庫`、`適用範圍` 篩選與編輯選單）。瀏覽器完整流程實測通過（零 console 錯誤），`npm test` 提升至 `84/84`。
  - `2026-12-20`：新增獨立側欄頁「英文練習（`#english`）」，將 16 詞 IPA 發音卡自 `#guide` 移出，加入公司／職缺英文要求說明與獨立連網查詢（`state.englishResearch`）、IPA 關鍵字篩選、6 句工程面試短句跟讀（TTS `0.75x`/`1.0x`），以及一鍵開啟中英混合／全英文模擬；`npm test` 維持 `83/83` 通過。
  - `2026-12-20`：完成 Phase 1–3 全功能升級（面試須知＋`POST /api/research`、中英混合模式＋誠實口說教練、韌體程式題＋Edit Replay＋引文核對定位＋跨場次弱點追蹤）與全站 UI 去 AI 感重構，離線測試 `83/83` 通過。
  - `2026-12-20`：完成 Phase 1「面試須知 `#guide`」＋ 目標公司切換架構 ＋ `POST /api/research` 雙供應商搜尋引註端點，離線測試 `77/77` 通過並完成瀏覽器功能驗證。
  - `2026-12-19`：依 Stitch Option B 改版非程式面試練習室為全專注單欄對話流（統一語音＋文字輸入 Dock、即時氣泡同步與 `微調文字稿`），示範模式瀏覽器驗收通過且 `npm test` `73/73`。
  - `2026-12-19`：新增 `Live 外部語音` 模式（指令包打包＋外部紀錄包解析回流至獨立引文回顧，保留站內 OpenAI WebRTC 語音），並重構站內即時語音面試 UI 與狀態機，離線測試提升至 `73/73`。
  - `2026-12-18`：補齊 4 項體驗修補（AI 等待讀秒提示、程式測資結果重繪保留、依題型區分回饋頁尾、可關閉 10 秒 AI 錯誤指引）、新增弱點導向再練一場閉環、修復題庫編輯 C／C++ 起始碼遺失與三語言預覽、補上 Markdown 程式執行紀錄匯出與空引文框隱藏，並完成程式題追問、一鍵全場 AI 回饋、待加強清單彙整與 OpenAI `gpt-4.1-mini` 真實實測。
  - `2026-12-17`：新增按供應商區分的白名單模型選單與預設內建 Gemini 自動備援（含前端切換提示），並完成首次真實 Gemini 端對端實測、5xx 重試、3 題 C／C++ 起始碼、`plan` 起始碼保護與匯出語言修正。
  - `2026-12-15`：新增 Gemini 文字面試雙供應商支援與前端切換介面，維持零依賴與 OpenAI-only 語音邊界。
  - `2026-11-22`：建立雙層 `AGENTS.md` 工作基準與 `update-agents-md` / `handoff-acceptance` Skills。

## 2. 技術架構與關鍵不變量（不可破壞）
- **零依賴架構**：純 Node.js 22+ 原生 ESM，**不需要 `npm install`**，未經同意不得引入第三方 npm 套件或前端打包工具。
- **預設模型與存取碼**：文字支援雙供應商（OpenAI `gpt-4.1`、Gemini `gemini-3.5-flash-lite`，預設由 `AI_PROVIDER=auto` 與可用金鑰決定，並可於網頁設定頁手動切換），語音 `gpt-realtime`、逐字稿 `gpt-4o-mini-transcribe`（即時語音僅支援 OpenAI，皆可透過 `.env` 覆蓋）。對外監聽需設 `APP_ACCESS_TOKEN`；**網頁存取碼是 `APP_ACCESS_TOKEN`，不是 OpenAI 或 Gemini 金鑰**。
- **AI 契約與誠實原則**：OpenAI Responses 採 `store: false` + 嚴格 JSON schema，Gemini 採 `generateContent` + `responseJsonSchema`，兩者皆驗證欄位及引文出自使用者回答原文；**API 失敗、斷線、缺金鑰或額度不足時，絕不可偷偷降級、切換未設定供應商或偽裝成假 AI 結果**。示範模式的關鍵詞檢查不可宣稱為 AI 評分。
- **語音模式邊界**：正式金鑰只留在後端，透過 `POST /api/realtime-token` 發短效憑證供瀏覽器 WebRTC 直連；每題手動結束主回答後最多產生一次追問。
- **資料與備份相容性**：`localStorage` key 為 `preplab.v1`（保留舊 key 相容），備份 `formatVersion=1`、`appVersion=2.0.0`。修改題庫（`dist/domain.js` 或題庫管理）**不得修改歷史場次**。
- **三人分工對照**：

| 成員 | 主要檔案 | 可驗收成果 |
| :--- | :--- | :--- |
| A 介面與流程 | `dist/app.js`、`dist/style.css`、`dist/features.js` | 設定、作答、暫停、回顧、重答 |
| B AI 與語音 | `server/api.mjs`、`dist/ai-client.js`、`dist/realtime.js` | 模型契約、錯誤處理、逐字稿與追問 |
| C 資料與驗證 | `dist/portability.js`、`dist/audio-store.js`、`tests/`、`scripts/` | 備份還原、測試、打包、Demo |

## 3. 範圍與紅線（嚴格遵守，禁止擅自擴充）
- **不做 RAG**，無向量資料庫。
- **資料留在瀏覽器端**（`localStorage` + `IndexedDB`），不做雲端同步或後端使用者資料庫。
- **程式題支援 Python、C、C++**：Python 在 sandboxed iframe／Web Worker 使用 Pyodide；C/C++ 在瀏覽器 Web Worker 以 WebAssembly 版 Clang/LLD 編譯，再透過 WASI 執行。執行超過 5 秒會停止。禁止由網站應用伺服器執行使用者程式；程式碼不得送往後端或 OpenAI。C/C++ 執行環境首次使用需從本機 Node 靜態伺服器下載約 29 MB。
- **不做登入、多人帳戶、全域費用配額**（屬未來擴充）。
- **Docker** 僅附配置、未驗證，非當前主線任務不要花時間大改。
- **機密保護**：絕不將 `.env`、真實 `OPENAI_API_KEY`（`sk-...`）或個人敏感資料寫入程式碼、文件、commit 或交接壓縮包。

## 4. 驗證與交付規則（Definition of Done）
- **測試基線**：目前離線測試 `npm test` 為 `95/95` 通過。Python、C、C++ 瀏覽器範例測資驗收結果見 Living Status；Python 的語法錯誤與逾時紀錄也可在回顧中查看。執行時機遵循當次工作指示與使用者要求。
- **人工／瀏覽器驗證**：執行 `npm start` 開啟 `http://127.0.0.1:4173`（Windows 亦可雙擊 `start-windows.cmd`）。
- **交付下一位前**：執行 `npm run handoff` 產生新版 ZIP 與 `HANDOFF-MANIFEST.json`，並對新產出的 `releases/` 內容執行 `npm run verify:handoff` 確認雜湊一致。

## 5. AGENTS.md 維護協議（保持文件「活著」）
- 每當完成任一交接步驟、修完重要 Bug、變更模型／架構／紅線、或取得真實 API 延遲／費用數據時，**Agent 必須在任務結束前同步更新本檔 `## 1. Living Status`**（更新日期、勾選進度、補充實測數據與近期變更），或使用 `update-agents-md` skill 執行。
- 更新時維持簡潔、單檔不超過 `24 KB`，且絕不寫入任何金鑰或個人隱私。
