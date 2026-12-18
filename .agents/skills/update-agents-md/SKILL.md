---
name: update-agents-md
description: 同步並維護 prepLab/AGENTS.md 的 Living Status 與專案基準。每當完成交接步驟、修改架構或測試、記錄真實 API 延遲與費用，或使用者要求「更新進度／同步 AGENTS.md」時使用。
---

# 更新 PrepLab 2.0 `AGENTS.md` SOP

使用此 skill 讓 `prepLab/AGENTS.md` 隨專案進度保持「活著」且精準可靠。

## 執行步驟

### 1. 收集現況（唯讀檢查）
1. 在 repo 根目錄（`d:\My_data\projects\data-structures-project`）檢查變更範圍：
   - `git status --short`
   - `git diff --stat`
2. 在專案目錄（`prepLab/`）執行 `npm test`，取得最新的測試通過／失敗數量。

### 2. 精準更新 `prepLab/AGENTS.md`
僅修改有實質變動的項目，保持篇幅精煉：
1. **更新 `最後更新` 日期**：改為當天日期（`YYYY-MM-DD`）。
2. **更新 `環境與測試基線`**：同步最新的 `npm test` 通過數（例如 `44/44`）或環境變更。
3. **更新 `接手後四步驟進度`**：將已完成並驗證的步驟改為 `[x]`；若有部分完成或阻塞原因，在該項後簡短註記。
4. **更新 `實測數據與已知問題`**：記錄真實 API 實測所得的延遲、費用、語音誤字觀察、或新發現／已修復的 Bug。
5. **更新 `近期變更紀錄`**：新增一行簡潔摘要（格式：`- YYYY-MM-DD：變更重點`），並定期修剪過時或已被取代的舊條目。
6. **架構／範圍區塊**：**僅在**使用者明確同意變更架構、模型、紅線或分工時，才修改 `## 2`～`## 4`。

### 3. 安全與容量檢查（更新後必做）
1. 確認 `prepLab/AGENTS.md` 與根目錄 `AGENTS.md` 檔案大小皆小於 `24,000` bytes（Antigravity 單檔規則上限）。
2. 確認內容中**完全沒有** `.env` 設定值、真實 API 金鑰（`sk-...`）、存取碼或個人敏感資訊。
3. 確認 `AGENTS.md` 中提及的所有文件與腳本路徑皆真實存在。
