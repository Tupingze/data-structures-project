# PrepLab 2.0 完整 Demo 腳本與測試資料包

> **用途**：現場 Demo（約 5–8 分鐘）完整展示 PrepLab 2.0 **所有核心功能**與普通 LLM 的差異。所有候選人資料皆為虛構。
> **核心設定**：開啟「**設定 → Demo 展示模式（自選題目時原題直出）**」後，**只有出題階段跳過 AI 改寫**（確保題目與本稿 100% 對應、按進入面試室 0 秒開考）；**追問、即時語音／視訊、逐字引文回饋、英文改寫與重答比較全部由真實 AI 執行**。

---

## 一、Demo 前準備（2 分鐘）

1. **確認環境**
   - 啟動伺服器：`cd prepLab; npm start`，瀏覽器開啟 `http://127.0.0.1:4173`。
   - 右上角徽章顯示 `AI 已設定（OpenAI + Gemini）` 或 `OpenAI／Gemini 已設定`。
   - *(選配)* 若要展示擬真視訊人像，於 `prepLab/.env` 填入 `SIMLI_API_KEY` 後重啟伺服器；未填時會誠實顯示純語音＋AI 聲紋待機卡。
2. **開啟「Demo 鎖定出題」**
   - 點擊左下角（或右上角）**齒輪「設定」** → 勾選 **「自選題目時原題直出（不經 AI 改寫）」** → 看到提示「已開啟 Demo 鎖定出題」後關閉視窗。
3. **選擇目標公司**
   - 側欄左上角選擇 **MediaTek 聯發科技**。
4. **先挑選本場 3 題（依序點擊 `＋ 待練`）**
   前往「題目管理（`#questions`）」，依序加入以下 3 題（剛好涵蓋 **討論問答／程式閱讀／三語言程式挑戰**）：
   1. `資料來不及處理時怎麼辦`（`system-buffer`，MediaTek 專屬 · 一般問答 · 進階）
   2. `多個執行緒同時更新計數器`（`review-shared-counter`，通用題庫 · 程式閱讀／分析 · 進階）
   3. `固定容量環形緩衝區（Ring Buffer）`（`coding-ring-buffer`，MediaTek 專屬 · 線上程式挑戰 · 進階）

---

## 二、開始面試頁（`#setup`）設定與虛構背景資料

- **練習模式**：`AI 面試（站內 WebRTC 語音／API 額度）`
- **AI 模型供應商**：`OpenAI`（推薦 `gpt-4.1` 或 `gpt-4.1-mini`）或 `Google Gemini`（`gemini-3.5-flash-lite`）
  - *備註：若要展示即時語音與 `視訊視窗`（Simli），請選 OpenAI。*
- **出題方式**：`自選指定題目`（確認出現綠色提示條：**「Demo 鎖定出題已開啟：AI 模式下自選題目將原題直出（不改寫題幹），追問／語音／回饋仍為真實 AI。」**）
- **面試語言**：`中英混合（預設）` *(關鍵！才能觸發 AI `languagePolish` 英文表達改寫)*
- **目標職務**：

```text
系統軟體／韌體工程師
```

- **職缺重點（JD）**：

```text
以聯發科公開系統軟體／韌體職缺為情境參考：熟悉 C／C++ 程式設計、資料結構、作業系統與多執行緒並行控制、嵌入式緩衝區／中斷處理觀念，具備問題拆解與系統驗證能力。
```

- **本次加強方向（Focus）**：

```text
加強固定容量緩衝區邊界處理、多執行緒原子操作與 ISR 同步安全說明。
```

- **稱呼**：

```text
林同學（Demo）
```

- **履歷與專案重點**：

```text
資工系大四學生，熟悉 C／C++ 與 Python，修過作業系統、計算機組織與資料結構。
課程專案：實作嵌入式感測資料採集與緩衝模組（C++），以固定陣列處理每秒數百筆模擬 UART 封包，並撰寫邊界測試腳本驗證空／滿狀態與錯誤輸入。
目前希望強化多執行緒同步（mutex／atomic）與在面試中用精簡英文解釋設計取捨。
```

點擊 **「進入面試室 →」**（0 秒直接開啟 `Q1`，不等待出題改寫）。

---

## 三、三題完整作答稿與程式碼

### Q1｜`資料來不及處理時怎麼辦`（`system-buffer` · 一般問答）

> **展示重點**：非程式專注模式、`視訊視窗` 分欄（公司標誌／AI 聲紋／可選本機鏡像鏡頭）、`語音對談｜文字回答` 滑桿、中英混合贅詞檢測（`speech-coach`）、AI 英文改寫（`languagePolish`）、**故意離題的追問反面教材**、以及回顧頁 **AI 重答比較**。

#### Step 1 — 複製貼上主回答（故意保留口語贅詞與中英夾雜瑕疵）

```text
Um, 其實這個問題我覺得就是, uh, basically 要先看我們系統到底能不能掉資料，像是 sensor data 如果偶爾 drop 掉一筆其實還好，like, we can use a queue or buffer to smooth the burst traffic. 我個人會先放一個 ring buffer，然後如果 producer is way faster than consumer，maybe we just drop the oldest item 或是通知上游慢一點。不過老實說我還沒想很細如果記憶體完全爆掉要怎麼處理，大概就是先這樣做，you know，邊做邊測。
```

- **預期效果**：
  1. 觸發 `speech-coach` 標記多個英文贅詞（`Um`、`uh`、`basically`、`like`、`you know`）與中文口語詞。
  2. 送出後，**真實 AI 會提出恰好一次具體追問**（通常聚焦在「有限記憶體／緩衝區滿載策略」、「背壓」或「如何量測驗證」）。
  3. 回顧頁 **AI `languagePolish`** 會摘錄原句並提供道地工程英文改寫＋`0.75x / 1.0x` 跟讀！

#### Step 2 — 追問回答（**故意離題，示範反面教材！**）

> 等 AI 追問出現後，貼上這段**明顯答非所問、只扯前端 UI 與無關話題**的回答，展現真實 AI 會誠實指出離題並引用原文，不會像普通聊天機器人瞎吹捧：

```text
我平常寫作業的時候比較喜歡用淺色主題，字體大小通常調成 16px，因為我覺得這樣看起來比較舒服。另外我們的專題簡報總共做了 18 頁，配色是綠色跟白色，最後老師覺得排版蠻乾淨的。對了，我覺得如果把資料庫改成雲端版應該會比較潮，雖然這次題目好像沒問這個。
```

- **Demo 講解詞**：「大家注意看，如果只是一個討好的 LLM，有時候還會硬擠一句『你重視使用者體驗很棒』；待會到回顧頁，PrepLab 的後端結構化契約會誠實指出這段追問回答完全離題，並附上逐字引文核對定位。」

#### Step 3 — 回顧頁「再回答一次」升級稿（用於展示 AI `compare`）

> 在回顧頁 `#report` 的 Q1 點擊 **「再回答一次」**，貼上這段結構化專業回答，再點 **「AI 比較前後差異」**：

```text
我會先釐清三個關鍵條件：1) 資料是否允許遺失（如即時顯示資料 vs. 計費／控制指令）、2) 端到端延遲上限（latency SLA）、3) 可用 RAM 上限。

架構上我會採用固定容量的 Ring Buffer（SPSC 環形緩衝區）解耦 producer 與 consumer，避免動態記憶體配置造成碎片與不確定延遲：
- 若允許遺失且重視即時性（如感測串流）：滿載時採用 drop-oldest 覆寫最舊資料，並累加 overflow counter 供監控。
- 若不可遺失：對上游實施 backpressure（暫停讀取或透過流量控制降速），並設定 high/low watermark 防止震盪。
- 若偶發突發流量：依峰值速率 × 突發時間 × 單筆大小估算緩衝深度（例如 peak burst 500 msg/s × 2s × 64B ≈ 64KB），並保留安全餘裕。

驗證方式：撰寫壓測腳本模擬 10 倍突發流量、長時間持續滿載與消費端阻塞，量測 p99 延遲、drop rate 與記憶體是否維持恆定。
```

---

### Q2｜`多個執行緒同時更新計數器`（`review-shared-counter` · 程式閱讀／分析）

> **展示重點**：`code-review` 程式片段編輯 + 競態條件（Race Condition）+ `atomic` vs `mutex` 選型分析。

#### Step 1 — 將右側參考程式編輯成修正版

```cpp
#include <atomic>

std::atomic<int> completed{0};

void markCompleted() {
    completed.fetch_add(1, std::memory_order_relaxed);
}
```

#### Step 2 — 複製貼上主回答

```text
原本的 ++completed 不是原子操作（atomic operation），它其實包含 read、modify、write 三個步驟。當兩個執行緒同時讀取到同一個舊值時，會發生 race condition（競爭條件）導致 lost update，最終計數小於實際完成次數。

在這個只有單一計數器的情境下，我改用 std::atomic<int> 的 fetch_add(1, std::memory_order_relaxed)：
- 相比 mutex，atomic 通常免去阻塞與 context switch 的開銷。
- 因為這裡只要求單一計數器本身的原子遞增，不保護其他關聯狀態，relaxed memory order 已足夠；若後續需要以這個計數作為「資料已準備完成」的同步信號，則要改成 release／acquire。

驗證方式：用 ThreadSanitizer（-fsanitize=thread）搭配多執行緒壓力測試（例如 8 個執行緒各執行 100,000 次 markCompleted），確認結果精確等於 800,000 且無 data race 警告。
```

#### Step 3 — 追問備用回答（依 AI 追問方向彈性貼上）

```text
如果未來需要同時更新 completed 與另一組關聯欄位（例如 lastItemId 或統計總和），單純把每個變數個別設成 atomic 就不夠了，因為兩個原子操作之間仍可能被其他執行緒穿插，造成狀態不一致。這時我會改用 std::mutex（搭配 std::lock_guard）把多個欄位的更新包在同一個臨界區（critical section）內，並盡量縮短持鎖時間、避免在鎖內做 I/O 或呼叫外部回呼以降低死鎖與效能瓶頸風險。
```

---

### Q3｜`固定容量環形緩衝區（Ring Buffer）`（`coding-ring-buffer` · 線上程式挑戰）

> **展示重點**：**三語言瀏覽器沙盒執行（Python Pyodide / C / C++ WASI，不送後端、5 秒逾時）** + **製造 2 段式版本演進（先錯後對）**，讓回顧頁 **Edit Replay 時間軸播放器** 有超明顯的紅／綠差異與測資狀態節點！

#### Step 1 — 先貼「故意忘記 `% cap` 環繞」的 Bug 版本 → 按「執行全部範例測資」

> 使用 **Python 3** 執行：Case 1 會通過，但 **Case 2 會觸發 `IndexError`（紅字未通過）**！停留約 2 秒讓系統記錄第 1 個版本。

```python
import sys

def solve(cap, ops):
    buf = [0] * cap
    head = tail = count = 0
    out = []
    for op, val in ops:
        if op == 'PUSH':
            if count == cap:
                out.append('FULL')
            else:
                buf[tail] = val
                tail += 1  # 故意忘記 % cap，環繞時會 IndexError
                count += 1
        else:
            if count == 0:
                out.append('EMPTY')
            else:
                out.append(str(buf[head]))
                head += 1  # 故意忘記 % cap
                count -= 1
    return out

tokens = sys.stdin.read().split()
if tokens:
    cap, q = int(tokens[0]), int(tokens[1])
    i, ops = 2, []
    for _ in range(q):
        if tokens[i] == 'PUSH':
            ops.append(('PUSH', int(tokens[i + 1])))
            i += 2
        else:
            ops.append(('POP', None))
            i += 1
    ans = solve(cap, ops)
    if ans:
        print("\n".join(map(str, ans)))
```

#### Step 2 — 貼上「完整 O(1) 環繞正解」 → 再按「執行全部範例測資」（**3/3 全綠燈通過！**）

**Python 3 正解：**

```python
import sys

def solve(cap, ops):
    buf = [0] * cap
    head = tail = count = 0
    out = []
    for op, val in ops:
        if op == 'PUSH':
            if count == cap:
                out.append('FULL')
            else:
                buf[tail] = val
                tail = (tail + 1) % cap
                count += 1
        else:
            if count == 0:
                out.append('EMPTY')
            else:
                out.append(str(buf[head]))
                head = (head + 1) % cap
                count -= 1
    return out

tokens = sys.stdin.read().split()
if tokens:
    cap, q = int(tokens[0]), int(tokens[1])
    i, ops = 2, []
    for _ in range(q):
        if tokens[i] == 'PUSH':
            ops.append(('PUSH', int(tokens[i + 1])))
            i += 2
        else:
            ops.append(('POP', None))
            i += 1
    ans = solve(cap, ops)
    if ans:
        print("\n".join(map(str, ans)))
```

*(選配：若想加碼展示瀏覽器端 Clang/LLD/WASI C++ 編譯，可直接切換語言為 `C++` 並貼上以下正解 — 首次載入約 29 MB：)*

```cpp
#include <iostream>
#include <string>
#include <vector>
using namespace std;

class RingBuffer {
    vector<int> buf;
    int cap, head = 0, tail = 0, count = 0;
public:
    explicit RingBuffer(int c) : buf(c, 0), cap(c) {}
    bool push(int val) {
        if (count == cap) return false;
        buf[tail] = val;
        tail = (tail + 1) % cap;
        ++count;
        return true;
    }
    bool pop(int& out) {
        if (count == 0) return false;
        out = buf[head];
        head = (head + 1) % cap;
        --count;
        return true;
    }
};

int main() {
    int cap, q;
    if (!(cin >> cap >> q) || cap <= 0) return 0;
    RingBuffer rb(cap);
    string cmd;
    for (int i = 0; i < q; ++i) {
        if (!(cin >> cmd)) break;
        if (cmd == "PUSH") {
            int x; cin >> x;
            if (!rb.push(x)) cout << "FULL\n";
        } else {
            int v = 0;
            if (rb.pop(v)) cout << v << "\n";
            else cout << "EMPTY\n";
        }
    }
    return 0;
}
```

#### Step 3 — 解題思路與複雜度說明

```text
我使用固定大小陣列搭配 head（讀索引）、tail（寫索引）與 count（目前元素數）實作 Ring Buffer：
- PUSH 時先檢查 count == cap（滿載輸出 FULL），否則寫入 buf[tail]、tail = (tail + 1) % cap、count += 1。
- POP 時先檢查 count == 0（空緩衝輸出 EMPTY），否則取出 buf[head]、head = (head + 1) % cap、count -= 1。
- 用 count 可以直接區分「空」與「滿」，避免浪費一個陣列槽位。
- 時間複雜度：每次 PUSH／POP 皆為 O(1)；空間複雜度：O(cap)。
- 第一版我故意漏掉 % cap 環繞，在 Case 2 觸發 IndexError，補上取模後三組範例測資（滿載、空讀環繞、單槽進出）全數通過。
```

#### Step 4 — 追問備用回答（ISR／SPSC 並行安全）

```text
若這個 Ring Buffer 用於單一中斷服務程式（ISR 寫入）與單一主執行緒（讀取）的 SPSC 情境：
1. ISR 中絕對不能阻塞或使用會 sleep 的鎖，通常改用 lock-free SPSC 設計：ISR 只更新 tail，主執行緒只更新 head，避免共寫 count 造成 race condition（可保留一格區分空／滿，或用 power-of-two 容量搭配單調遞增索引與位元遮罩）。
2. 在多核心或編譯器重排環境下，需配合 memory barrier／atomic acquire-release 語意，確保資料寫入 buf[tail] 在更新 tail 之前對讀取端可見；單純加 volatile 無法保證原子性與跨執行緒記憶體順序。
```

點擊 **「完成並查看回顧 →」**。

---

## 四、現場 Demo 展示路線（完整覆蓋全站功能）

| 順序 | 頁面 | 必秀亮點（一句話對教授講的重點） |
| :--- | :--- | :--- |
| 1 | `#companies` / `#company/*` | 公司模組化工作區、公開來源查證、AI 生成／免金鑰外部 LLM 提示詞備案 |
| 2 | `#english` | 獨立英文面試準備頁：16 詞韌體 IPA 發音卡 + `0.75x / 1.0x` TTS 跟讀 |
| 3 | 設定齒輪 → `#setup` | 開啟 **Demo 鎖定出題**（不改寫題幹、零等待開考），展示 `AI` / `Live` / `示範` 模式分流 |
| 4 | `#room`（Q1） | 專注對話流 + **視訊視窗**分欄（Simli 介面與本機鏡頭預覽）+ 滑桿切換 + **故意離題追問** |
| 5 | `#room`（Q2–Q3） | 程式閱讀修改 + **瀏覽器端 Python Pyodide（與 C/C++ WASI）沙盒執行**：先紅字再綠燈 |
| 6 | `#report` | **一鍵生成全場 AI 回饋** → **點擊「✓ 已核對原文 · 定位」反白原文**（抓出 Q1 追問離題！）→ **Edit Replay 播放版本差異** → **`languagePolish` TTS 跟讀** → **Q1 重答升級稿與 AI 前後比較** → 匯出 Markdown |
| 7 | `#history` | 跨場次測資通過率、高頻弱點條狀圖、`針對高頻弱點再練一場` 閉環 |
| 8 | 設定齒輪 | 完整 JSON＋錄音備份匯出／完整性驗證，Demo 結束後取消勾選 `Demo 鎖定出題` |

---

## 五、Demo 後收尾

1. 若只是試跑彩排，前往 `#history` 刪除彩排場次即可。
2. 正式 Demo 結束後，回到 **設定 → 取消勾選「自選題目時原題直出（不經 AI 改寫）」**，恢復一般 AI 客製出題模式。
