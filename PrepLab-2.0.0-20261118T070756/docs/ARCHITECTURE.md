# 架構與維護位置

## 資料流

文字：瀏覽器 → 同來源 `/api/interview`（依 `provider` 與後端設定選擇 OpenAI Responses 或 Google Gemini `generateContent`）→ 結構化結果與引用驗證 → 瀏覽器保存。

語音：瀏覽器 → `/api/realtime-token` 短效憑證 → WebRTC 直連 OpenAI → 音訊／逐字稿事件。正式金鑰只在後端，即時語音僅支援 OpenAI Realtime（未設定 `OPENAI_API_KEY` 時誠實提示不啟用）。手動結束主回答後產生一次追問；追問回答結束後不再出題。

備份：localStorage 狀態 + IndexedDB 錄音 → 版本化 JSON／base64 + SHA-256 → 新裝置驗證還原。沒有 RAG、向量資料庫或伺服器使用者資料庫。

共用題庫 `QUESTION_BANK` 包含一般問答、程式閱讀、基礎與進階程式挑戰。篩選新增題目後，舊版 localStorage 會移除淘汰的候選題 ID，補入新題且不覆蓋同 ID 自訂內容；既有場次仍使用原題目快照。面試開始時依難度偏好洗牌，再按練習題數取題；可選擇必定抽到一題程式挑戰。Python、C、C++ 草稿按語言分開保存，程式差異及執行紀錄沿用一般場次保存在瀏覽器 localStorage。Python 由 Pyodide 在 sandboxed iframe／Web Worker 執行；C/C++ 由 Clang/LLD WebAssembly 在 Worker 編譯，編出的 WASI 程式在同一 Worker 執行。執行程式碼不會送到網站後端，5 秒後停止；C/C++ 編譯器約 29 MB gzip 靜態資源由本機 Node 伺服器提供並由瀏覽器快取，不需 Judge0。此為瀏覽器隔離，不等同伺服器級安全邊界。GPT 題目 schema 和回饋輸入支援三語言起始程式、程式版本及執行紀錄；本次未呼叫或驗證 GPT API。現有 `scripts/build-worker.mjs` Sites 打包器未包含大型 gzip 編譯器資源，C/C++ 需以 `npm start` 啟動驗收。

## 模組

| 檔案 | 責任 |
|---|---|
| dist/app.js | 導覽、題庫、場次、報告、表單 |
| dist/domain.js | 預設內容、純函式、規則式示範回饋 |
| dist/coding.js | 程式差異紀錄、程式靜態規則分析；範例題加入 `dist/domain.js` 共用題庫 |
| dist/coding-runner.js、dist/cpp-runtime/ | 瀏覽器端 C/C++ 編譯 Worker、WASI 執行器與上游授權 |
| dist/features.js | GPT、語音與備份介面整合 |
| dist/ai-client.js | 請求編號、錯誤、記憶體存取碼 |
| dist/realtime.js | RTC、手動回合、取消與資源釋放 |
| dist/audio-store.js | IndexedDB 錄音與交易 |
| dist/portability.js | 備份格式、驗證、雜湊與解析 |
| server/api.mjs | 共用後端、提示詞、schemas、驗證 |
| server.mjs | Node 原生 HTTP 與靜態服務 |
| scripts/build-worker.mjs | 前後端封裝成 Sites Worker |
| scripts/package-handoff.mjs | 白名單打包，不含金鑰、個資或平台身分 |

## API

`GET /api/health`：configured、defaultProvider、textModel、realtimeModel、realtimeConfigured、providers（含 openai／gemini 各自設定狀態與模型）、authRequired、version。configured 只表示至少有一組金鑰，沒有連線驗證。

`POST /api/interview`：`{action,provider?,requestId,profile,questions?,question?,answer?,previousAnswer?}`。`provider` 可為 `auto`、`openai`、`gemini`（預設 `auto`，由後端 `AI_PROVIDER` 與可用金鑰決定）。回答為 text／code／followupText。回傳 `{data,meta}`，meta 含 provider、model、promptVersion、usage、generatedAt。

- plan：data.questions，同題庫格式，最多 5 題。
- followup：data.followup。
- feedback：summary、strengths[{point,evidence}]、improvements[{point,evidence,suggestion}]、unassessed[]。
- compare：summary、changes[{point,before,after}]、remaining[]。

`POST /api/realtime-token`：`{requestId,profile,question}` → `{value,expiresAt,model}`；value 只供當次 WebRTC。

錯誤為 `{error:{code,message}}` 及適當 HTTP 狀態。OpenAI Responses 使用 store:false + 嚴格 JSON schema，Gemini 使用 `generateContent` + `responseJsonSchema`；兩者皆驗證欄位及引用證據須來自提供的回答，否則拒絕展示。引用檢查不保證技術正確性。

## 狀態與錯誤邊界

localStorage key 為 `preplab.v1`，保留舊 key 以相容使用者。狀態含 profile、questions、active、history；場次保存題目快照、drafts、answers、metadata。程式挑戰沿用相同的場次、歷史與備份路徑，作答可包含 `codeChanges` 差異紀錄，回顧時由題目起始程式重播。題庫更新不改舊紀錄。錄音以 sessionId、questionId、slot（main／followup）關聯。

備份 formatVersion=1，appVersion=2.0.0。破壞性變更需增加遷移與測試。保留未知延伸欄位，驗證已知欄位型別與上限。不要把示範關鍵詞檢查說成 AI 成績。

後端限制請求大小、輸入長度、同來源與遠端存取碼。Python runtime 由 jsDelivr 載入，在 sandboxed iframe／Worker 執行；C/C++ 編譯器資源由本機 Node 靜態伺服器下載，在 Worker 中用 WebAssembly 編譯，使用者程式轉為 WASI 模組執行，5 秒看門狗會終止執行 Worker。程式碼只留在瀏覽器。這是練習用瀏覽器隔離，並非伺服器級安全邊界。Sites Worker 建置目前不打包 C/C++ gzip 二進位資源。相同編號同內容的 AI 請求共用處理結果，成功短暫快取，失敗可重試。去重與限流只在同一程序／Worker 實例有效，不是全域費用上限。公開使用需增加持久化配額、使用者身分與監控。
