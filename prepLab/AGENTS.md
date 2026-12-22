# PrepLab 2.0 — Agent 工作基準

MediaTek 軟體／韌體面試情境課程專案（版本 `2.0.0`），目前示範模式可獨立啟動與操作，真實 GPT／語音仍待金鑰實測驗收。

## 0. 必讀專案文件
修改架構、面試流程、AI 契約或準備 Demo 前，先閱讀對應文件：
- `docs/HANDOFF.md`（交接與移轉細節、環境變數與三人分工）
- `docs/ARCHITECTURE.md`（系統架構、API 契約、模組責任與狀態邊界）
- `docs/DEMO.md`（無金鑰／真金鑰 Demo 步驟與驗收清單）

## 1. Living Status（即時進度看板）
- **最後更新**：`2026-12-22`
- **環境與測試基線**：
  - Node.js `v24.15.0`（需求 `>=22`）。目前離線測試基線 `npm test` 為 `102/102` 通過（含 `shouldUseExactQuestions` 與 `demoExactQuestions` 備份相容驗證、`dist/avatar.js` `downsampleToPcm16`/`AvatarBridge` 擬真視訊橋接與自動回退、`POST /api/avatar-token` Simli compose token 安全核發與 `simliApiKey` 備份防護、`validateCompanyInput`/`findDuplicateCompany` 公司輸入防呆、`POST /api/company-generate` 零成本拒絕亂碼與 `validity` 誠實判定、`popover="manual"` 頂層錯誤提示、`POST /api/company-generate` 雙供應商兩段式查證生成、`profile.companyName` 動態指令注入、`customCompanies` 自訂公司註冊表與外部 LLM 整包／逐模組提示詞解析、`getEffectiveCompany` 覆寫、`computePrepJourney` 公司場次隔離、`customCompanies` 備份相容與安全性驗證、`migrateCompanyState`/`ensureCompanyBucket`/`getSelectedCompanyOrNull` 公司狀態隔離與遷移、`prepCycleStartedAt` 階段輪次重設、`companyData` 備份相容驗證、`sanitizePinnedIds`/`movePinnedId`/`computeDaysUntil` 自選待練清單與日期倒數、`companyId` 公司分池與 `questionMatchesCompany`、`POST /api/research` 雙供應商搜尋引註與 URL 安全過濾、`speech-coach.js` 語速 WPM／贅詞高亮／IPA 詞庫、`coding-ring-buffer` 與 `coding-max-consecutive-ones` 三語言韌體題、`computeLineDiff` 回放差異、`computeCrossSessionStats` 跨場次統計、`languagePolish` 原文引文驗證、`interviewLanguage` 雙語與 Realtime 轉寫語言路由、`live` 外部語音指令包與紀錄包解析、5 階段語音狀態機、備份相容等）；Python、C、C++ 程式題已完成示範模式瀏覽器手動驗收，且已完成 Gemini 與 OpenAI 真實文字端對端實測。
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
  - **近期工作狀態**：早期（`2026-11-27`–`2026-12-19`）已完成三語言瀏覽器程式執行（Pyodide Python + Clang/LLD/WASI C/C++，5 秒逾時、不連 Judge0）、題庫篩選與預覽、Gemini/OpenAI 雙供應商＋自動備援、程式題追問、一鍵全場回饋、待加強清單彙整、弱點導向再練、`Live 外部語音` 模式，以及 Stitch Option B 專注對話流工作台。
- **近期變更紀錄**：
  - `2026-12-22`：開放**跨公司瀏覽與自選題目**（保持自動抽題隔離）：(1) `company-guide.js` `questionMatchesCompany` 新增 `every`（全題庫）與 `other`（僅其他公司專屬題），保留 `all`（本公司＋通用）供 `pickQuestions()` 自動抽題維持不變；(2) `#questions` 與 `#setup` 自選題目選擇器預設改為 `全部題庫`，新增 `其他公司` 篩選鈕，並以暖琥珀色 `.tag.other-company` 區別他社專屬題、翠綠 `.tag.matched` 區別目前公司專屬題；(3) `npm test` `102/102` 通過，瀏覽器實測確認選取聯發科時可正確顯示／篩選 5 題 TSMC 專屬題且不影響 `練習模式` 與既有待練清單（0 console errors、0 paid AI calls）。
  - `2026-12-22`：修復 **Pyodide 多行輸出換行 Bug** 並依 Stitch **Exec Results A — 狀態色條卡片流** 改版程式題 `執行結果` 面板：(1) `dist/app.js` `executeDraftCode` 的 Pyodide `setStdout`／`setStderr` `batched` 回呼補回 `String.fromCharCode(10)`，解決 `FULL\n10\n20` 被黏成 `FULL1020` 導致多行測資誤判失敗的問題；(2) `app.js`、`coding-runner.js` 保留測資 `expected`，重構 `executionResults()` 為頂部結論橫幅（`✓ N / N 全部通過`／`✕ M / N 通過 · K 組未通過`）＋ 翠綠／玫瑰紅左色條狀態卡 ＋ 失敗題並排 `實際輸出` vs `預期輸出` 白底對照卡與完整錯誤訊息框（`max-height: 420px` 避免截斷 Python traceback 末行）；(3) `npm test` `102/102` 通過，真實 Pyodide 瀏覽器實測 `coding-ring-buffer` 先錯（`✕ 1 / 3 通過 · 2 組未通過`）後對（`✓ 3 / 3 全部通過`：`FULL\n10\n20`、`EMPTY\n1\n2`、`7\n9`）皆通過（0 console errors、0 paid AI calls）。
  - `2026-12-22`：新增**設定 → Demo 展示模式（`demoExactQuestions`）與完整 Demo 測試資料包**（`docs/DEMO-SCRIPT.md`）：開啟後僅在「AI 面試 + 自選指定題目」跳過 `plan` 改寫（原題 0 秒直出，追問／語音／視訊／引文回饋／重答比較仍全由真實 AI 執行）；同步修復 `[hidden]` 被 `.field{display:block}` 覆蓋的 CSS 問題（`4d98176`）、`#setup` 切換出題方式／加入題目時會重置 `練習模式` 的問題，以及補上 `demoExactQuestions` 備份型別驗證。`npm test` 提升至 `102/102`，瀏覽器實測確認開啟後 `POST /api/interview` 為 `0` 次且直接以原題開啟 AI 面試室（0 console errors）。本機伺服器啟動日誌已偵測到 `simli-avatar` 設定（尚未實測真實 WebRTC 唇形同步）。
  - `2026-12-21`：新增**選配分欄視訊面試室 + 可插拔 Face-Only WebRTC Avatar 層（Simli）**（零 npm 依賴、零衝突、未設金鑰自動回退純語音）：(1) 後端新增 `POST /api/avatar-token`（`POST https://api.simli.ai/compose/token`，header `x-simli-api-key` 不外洩金鑰）與 `/api/health` 的 `avatarConfigured`/`avatarProvider`，`.env.example` 新增 `SIMLI_API_KEY`/`SIMLI_FACE_ID`，`portability.js` 阻擋 `simliApiKey` 混入備份；(2) `dist/realtime.js` 新增無破壞性 `onRemoteStream` 與 `setRemoteMuted` 掛鉤；(3) 新增 `dist/avatar.js`（`downsampleToPcm16` 48k→16k PCM16 降採樣、`AvatarBridge` 按需載入 `simli-client@3` ESM、零增益 `AudioContext` 送音防止回音、失敗／逾時／關閉自動解除靜音並回退純語音）；(4) `#room` 非程式非 Live 專注模式新增 `視訊視窗`／`收合視訊` 分欄切換（左側 16:9 面試官舞台、公司標誌／AI 聲紋待機卡、可選僅本機鏡像鏡頭預覽、誠實顯示 `SIMLI_API_KEY` 未設定說明；`<=1040px` 自動收成單欄）。`npm test` 提升至 `100/100`，瀏覽器實測 desktop 與 tablet 響應式、滑桿切換、示範送出追問與收合皆通過（0 paid AI calls、0 console errors；真實 Simli WebRTC 待填入 `SIMLI_API_KEY` 後實測）。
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
- **測試基線**：目前離線測試 `npm test` 為 `102/102` 通過。Python、C、C++ 瀏覽器範例測資驗收結果見 Living Status；Python 的語法錯誤與逾時紀錄也可在回顧中查看。執行時機遵循當次工作指示與使用者要求。
- **人工／瀏覽器驗證**：執行 `npm start` 開啟 `http://127.0.0.1:4173`（Windows 亦可雙擊 `start-windows.cmd`）。
- **交付下一位前**：執行 `npm run handoff` 產生新版 ZIP 與 `HANDOFF-MANIFEST.json`，並對新產出的 `releases/` 內容執行 `npm run verify:handoff` 確認雜湊一致。

## 5. AGENTS.md 維護協議（保持文件「活著」）
- 每當完成任一交接步驟、修完重要 Bug、變更模型／架構／紅線、或取得真實 API 延遲／費用數據時，**Agent 必須在任務結束前同步更新本檔 `## 1. Living Status`**（更新日期、勾選進度、補充實測數據與近期變更），或使用 `update-agents-md` skill 執行。
- 更新時維持簡潔、單檔不超過 `24 KB`，且絕不寫入任何金鑰或個人隱私。
