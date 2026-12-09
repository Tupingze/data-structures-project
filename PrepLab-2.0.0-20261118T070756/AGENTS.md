# PrepLab 2.0 — Agent 工作基準

MediaTek 軟體／韌體面試情境課程專案（版本 `2.0.0`），目前示範模式可獨立啟動與操作，真實 GPT／語音仍待金鑰實測驗收。

## 0. 必讀專案文件
修改架構、面試流程、AI 契約或準備 Demo 前，先閱讀對應文件：
- `docs/HANDOFF.md`（交接與移轉細節、環境變數與三人分工）
- `docs/ARCHITECTURE.md`（系統架構、API 契約、模組責任與狀態邊界）
- `docs/DEMO.md`（無金鑰／真金鑰 Demo 步驟與驗收清單）

## 1. Living Status（即時進度看板）
- **最後更新**：`2026-12-09`
- **環境與測試基線**：
  - Node.js `v24.15.0`（需求 `>=22`）。目前離線測試基線 `npm test` 為 `44/44` 通過；Python、C、C++ 程式題已完成示範模式瀏覽器手動驗收（各 3 組範例全通過）。
  - 備註：Windows Git checkout 換行符轉換會使舊版 `HANDOFF-MANIFEST.json` 的 `verify:handoff` 報雜湊不符（如 `dist/ai-client.js`），此屬預期；交付打包前重新執行 `npm run handoff` 即可。
- **接手後四步驟進度（未經同意不可跳步）**：
  - [ ] **1｜設定服務**：由 `.env.example` 複製 `.env`，填入 `OPENAI_API_KEY` 並重啟；確認額度與模型權限。
  - [ ] **2｜實測文字面試**：完成「出題 → 回答 → 追問 → 回饋 → 重答比較」，核對引文與技術內容，測試斷線／額度不足，記錄延遲與費用。
  - [ ] **3｜實測語音**：使用真實麥克風驗證收音、播音、逐字稿、一次追問、換題與錄音保存；檢查拒絕權限、斷線與重連。
  - [ ] **4｜調整並完成 Demo**：依教授要求調整職務題目、難度與回饋標準；以真實帳戶完整跑一次 Demo，整理限制與三位組員實際貢獻。
- **實測數據與已知問題**：
  - 尚未進行真金鑰實測（待步驟 2–3 填入延遲、費用、誤字與 Bug 紀錄）。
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
- **近期變更紀錄**：
  - `2026-11-22`：建立雙層 `AGENTS.md` 工作基準與 `update-agents-md` / `handoff-acceptance` Skills。

## 2. 技術架構與關鍵不變量（不可破壞）
- **零依賴架構**：純 Node.js 22+ 原生 ESM，**不需要 `npm install`**，未經同意不得引入第三方 npm 套件或前端打包工具。
- **預設模型與存取碼**：文字 `gpt-4.1`、語音 `gpt-realtime`、逐字稿 `gpt-4o-mini-transcribe`（皆可透過 `.env` 覆蓋）。對外監聽需設 `APP_ACCESS_TOKEN`；**網頁存取碼是 `APP_ACCESS_TOKEN`，不是 OpenAI 金鑰**。
- **AI 契約與誠實原則**：Responses API 採 `store: false` + 嚴格 JSON schema，引文必須出自使用者回答原文；**API 失敗、斷線或額度不足時，絕不可偷偷降級或偽裝成假 AI 結果**。示範模式的關鍵詞檢查不可宣稱為 AI 評分。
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
- **測試基線**：目前離線測試 `npm test` 為 `44/44` 通過。Python、C、C++ 瀏覽器範例測資驗收結果見 Living Status；Python 的語法錯誤與逾時紀錄也可在回顧中查看。執行時機遵循當次工作指示與使用者要求。
- **人工／瀏覽器驗證**：執行 `npm start` 開啟 `http://127.0.0.1:4173`（Windows 亦可雙擊 `start-windows.cmd`）。
- **交付下一位前**：執行 `npm run handoff` 產生新版 ZIP 與 `HANDOFF-MANIFEST.json`，並對新產出的 `releases/` 內容執行 `npm run verify:handoff` 確認雜湊一致。

## 5. AGENTS.md 維護協議（保持文件「活著」）
- 每當完成任一交接步驟、修完重要 Bug、變更模型／架構／紅線、或取得真實 API 延遲／費用數據時，**Agent 必須在任務結束前同步更新本檔 `## 1. Living Status`**（更新日期、勾選進度、補充實測數據與近期變更），或使用 `update-agents-md` skill 執行。
- 更新時維持簡潔、單檔不超過 `24 KB`，且絕不寫入任何金鑰或個人隱私。
