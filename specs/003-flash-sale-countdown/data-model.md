# 資料模型：限時搶購倒數（題 3）

**功能**：[spec.md](./spec.md) | **計畫**：[plan.md](./plan.md) | **研究**：[research.md](./research.md)

## 搶購資料（API 回應）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `endTime` | `number \| null` | 搶購結束時間，Unix timestamp（秒）；沒有搶購活動時為 `null` |
| `serverTime` | `number` | 伺服器回應當下的時間，Unix timestamp（秒） |

- 欄位放在回應最外層；實際放在哪支 API、哪一層，依使用者假設暫不考慮（[research.md](./research.md) R4）。
- 前端不驗證回應格式，依上表以型別斷言取得。

## 模擬情境（測試切換）

| 值 | 按鈕文字 | 回應 |
|----|----------|------|
| `40d` | 40 天後 | `200`，`endTime = serverTime + 3_501_296`（40 天 12 時 34 分 56 秒） |
| `10s` | 10 秒後 | `200`，`endTime = serverTime + 10` |
| `ended` | 已結束 | `200`，`endTime = serverTime − 60` |
| `none` | 沒有活動 | `200`，`endTime = null` |
| `error` | 載入失敗 | `500`，`{ "message": "伺服器錯誤" }` |

- 預設為 `40d`；保存在模擬 API 模組的記憶體變數，重新整理頁面後回到預設。

## 畫面狀態

| 狀態 | 條件 | 頂部區塊 | 按鈕 |
|------|------|----------|------|
| `loading` | 資料尚未回來 | 不顯示 | 灰色不能點擊 |
| `error` | 請求失敗（非 `ok` 或網路錯誤） | 不顯示 | 灰色不能點擊 |
| `none` | `endTime` 為 `null` | 不顯示 | 不呈現 |
| `active` | 剩餘秒數 > 0 | 「限時搶購倒數 D 天 HH 時 mm 分 ss 秒」 | 「立即搶購」可點擊 |
| `ended` | 剩餘秒數 ≤ 0 | 「搶購活動已結束」 | 灰色「立即搶購」不能點擊 |

`active` 另外保存：`endTime`、`serverTime`、載入時的 `performance.now()`（`loadedAt`）與目前剩餘秒數（每秒更新）。

另有「搶購成功」訊息（布林）：在 `active` 按下按鈕且判定仍在時間內時顯示；切換情境、重新載入或進入 `ended` 時清除。

### 狀態轉換

```text
（進入頁面／切換情境）→ loading
loading → error      請求失敗
loading → none       endTime 為 null
loading → ended      剩餘秒數 ≤ 0
loading → active     剩餘秒數 > 0
active  → ended      每秒計算時剩餘 ≤ 0，或按下按鈕時判定剩餘 ≤ 0
任何狀態 → loading    切換測試情境
```

## 計算規則

- 目前伺服器時間（秒）= `serverTime + (performance.now() − loadedAt) / 1000`
- 剩餘秒數 = `endTime − 目前伺服器時間`
- 顯示：`s = Math.floor(剩餘秒數)`；天 = `Math.floor(s / 86400)`；時 = `Math.floor(s % 86400 / 3600)`；分 = `Math.floor(s % 3600 / 60)`；秒 = `s % 60`；
  時分秒補兩位，格式 `{天} 天 {時} 時 {分} 分 {秒} 秒`。
