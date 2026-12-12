# 介面契約：限時搶購倒數（題 3）

**功能**：[spec.md](../spec.md) | **資料模型**：[data-model.md](../data-model.md)

## 模擬 API：`src/mocks/flashSaleMockFetch.ts`

```ts
export type FlashSaleScenario = '40d' | '10s' | 'ended' | 'none' | 'error'
export function setFlashSaleScenario(scenario: FlashSaleScenario): void
export function flashSaleMockFetch(url: string, init?: RequestInit): Promise<Response>
```

| 請求 | 回應 |
|------|------|
| `GET /api/flash-sale` | `200` `{ "endTime": number \| null, "serverTime": number }`；情境為 `error` 時 `500` `{ "message": "伺服器錯誤" }` |
| 其他 | `404` `{ "message": "Not Found" }` |

- 不加延遲與隨機錯誤；`init.signal` 已取消時以 `AbortError` 拒絕。
- 路徑與欄位階層為模擬用暫定值（使用者假設：暫不考慮）。

## API 呼叫：`src/api/flashSaleApi.ts`

```ts
export type FlashSale = { endTime: number | null; serverTime: number }
export function fetchFlashSale(signal: AbortSignal): Promise<FlashSale>
```

- 回應非 `ok` 時丟出錯誤；請求被取消時丟出 `AbortError`（呼叫端忽略）。
- 內部呼叫 `flashSaleMockFetch`；改接真實 API 時換成 `fetch`。

## 路由與首頁

| 路徑 | 畫面 |
|------|------|
| `/flash-sale` | `FlashSalePage` |
| 其他（首頁） | 新增「限時搶購」按鈕（`<Link to="/flash-sale">`），與既有兩個入口並列 |

## 頁面：`src/pages/FlashSalePage.tsx`

由上到下：

1. **頂部固定區塊**（`fixed`，只在 `active`／`ended` 顯示）
   - `active`：`限時搶購倒數 {D} 天 {HH} 時 {mm} 分 {ss} 秒`，每秒更新
   - `ended`：`搶購活動已結束`
2. **返回首頁**連結
3. **測試切換**：五顆按鈕「40 天後」「10 秒後」「已結束」「沒有活動」「載入失敗」，外框樣式，與搶購按鈕明確區分；目前情境標示為選取
4. **搶購按鈕**（同一時間只呈現一顆）
   - 倒數中按鈕：`立即搶購`，可點擊
   - 結束後按鈕：`立即搶購`，灰色 `disabled`（`ended`、`loading`、`error` 時呈現）
   - `none` 時兩顆都不呈現
5. **搶購成功訊息**：按下倒數中按鈕且判定仍在時間內時，顯示 `搶購成功`
