# 資訊工程面試題目來源與整理原則

## 整理原則

官方職涯頁面主要公開面試評估方向或職缺需求，並未提供可代表整家公司、每個職位都會出現的固定題目清單。因此，本專案保留與新增的題目是依公開能力範圍編寫的練習題，不是公司內部題目、實際考古題或錄取標準。不同職務、年資與面試官會有不同題目；使用者應以實際職缺描述為準。

## 公開資料

- [Microsoft Careers：Technical interviewing](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html)：說明技術面試可能包含解題、設計、程式、測試、演算法、資料結構、系統設計、分散式系統與網路等面向。
- [Amazon Jobs：Software development interview topics](https://www.amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics)：列出程式語言、資料結構、演算法、物件導向設計、資料庫、分散式運算、作業系統和網際網路等準備領域。
- [MediaTek Careers：5G NR Platform Software/Firmware Engineer](https://careers.mediatek.com/en/jobs/MTK120211122002)：公開職缺列出 C/C++、Linux kernel driver、ARM、RTOS、裝置驅動、記憶體管理、例外流程與系統除錯等需求。
- [MediaTek Careers：High-speed transmission interface IP development software/firmware engineer](https://careers.mediatek.com/en/jobs/MTK120200817001?langKey=en-US)：公開職缺提到 C/C++、作業系統／Linux／RTOS、處理器韌體、平台驗證、效能調整、除錯工具及跨團隊溝通。
- [MediaTek Careers：System Software](https://careers.mediatek.com/en/jobs/MUS120250314000?searchKey=Internship)：公開職缺提到平台 bring-up、軟體版本管理、問題分析、嵌入式 OS、周邊匯流排與技術溝通。

## 篩選後新增題目

依照既有預設題目的直接提問風格，從候選題中保留 10 道技術／經驗討論題，並新增 7 道程式碼閱讀判斷題：基礎 3 道、進階 4 道。另加入 1 道進階線上程式挑戰「最長不重複子字串」。連同原有題目，基礎與進階題型都包含程式相關練習。

保留的討論主題為演算法取捨、記憶體生命週期、程序與執行緒、競爭條件、中斷處理、UART/I²C/SPI、TCP/UDP、資料庫索引、測試設計及專案除錯經驗。程式閱讀題聚焦空指標、字串緩衝區、平均值邊界、`sizeof` 指標誤用、釋放後使用、並行計數器及整數溢位。

題庫中的字詞檢查只用於示範自我檢查，不代表技術正確性或正式評分。面試練習會依設定從題庫抽題；已存在的本機題庫只補入缺少的新預設題目，保留同 ID 的自訂修改。這次篩掉的候選題 ID 會從本機題庫移除；歷史場次保存自己的題目快照，不受影響。
