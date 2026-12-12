# 資料模型：商品列表頁（題 2）

**功能**：[spec.md](./spec.md) | **研究**：[research.md](./research.md)

## Product（商品，API 格式）

由題目 API 規格固定。

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | `string` | 商品識別碼，`p001`～`p057` |
| `name` | `string` | 商品名稱，搜尋比對對象 |
| `category` | `string` | 分類，值為 `PRODUCT_CATEGORIES` 之一 |
| `price` | `number` | 新台幣整數 |
| `stock` | `number` | 庫存，非負整數；`0` 為缺貨 |

## ProductListResult（列表回應）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `items` | `Product[]` | 當頁商品，最多 12 筆；頁碼超出範圍時為空陣列 |
| `total` | `number` | 符合條件的總筆數（不受頁碼影響） |

## ProductQuery（列表條件）

由網址解析而來，是列表條件的唯一來源（[research R1](./research.md)）。

| 欄位 | 型別 | 網址參數 | 預設值（不寫進網址） | 解析規則 |
|------|------|----------|----------------------|----------|
| `q` | `string` | `q` | `''` | 取原值後 trim |
| `category` | `string` | `category` | `''`（全部） | 取原值；不存在的分類照樣傳給 API |
| `page` | `number` | `page` | `1` | 必須是完整的正整數字串（`/^[1-9]\d*$/`），否則為 `1` |

`pageSize` 固定為 `12`，只在請求中出現，不在網址中。

**衍生值**：`totalPages = Math.ceil(total / 12)`。

**條件變更規則**（[research R6](./research.md)）：

| 動作 | 改變 | 刪除 | 歷史紀錄 |
|------|------|------|----------|
| 送出搜尋 | `q`（空則刪除） | `page` | push |
| 切換分類 | `category`（全部則刪除） | `page` | push |
| 翻頁 | `page`（1 則刪除） | — | push |
| 回到第 1 頁 | — | `page` | push |

## AddToCartRequest／AddToCartResult

| 項目 | 格式 |
|------|------|
| 請求 | `{ "productId": string, "qty": number }`，`qty` 為 1～`stock` 的正整數 |
| 成功 | `200 { "cartCount": number }`：購物車所有商品數量總和 |
| 庫存不足 | `409 { "message": "庫存不足" }`：購物車中該商品已加入數量 + `qty` > `stock` |
| 其他 | `500 { "message": "伺服器錯誤" }`（隨機約 10%） |

`addToCart` 回傳給元件的判別聯集：

| `ok` | `kind` | 其他欄位 | 畫面 |
|------|--------|----------|------|
| `true` | — | `cartCount` | 更新購物車數量；卡片顯示「已加入購物車」 |
| `false` | `'stock'` | `message` | 卡片顯示 `message`（紅字） |
| `false` | `'error'` | — | 卡片顯示「加入失敗，請稍後再試」（紅字） |

## MockCart（模擬伺服器的購物車）

| 項目 | 說明 |
|------|------|
| 結構 | `Map<productId, qty>`，保存在 `productMockFetch.ts` 模組變數 |
| 加入 | 通過檢查後累加 |
| 清空 | `resetMockCart()`；`ProductListPage` 每次掛載時呼叫（Q2:A）；重新整理也會因模組重新載入而清空 |
| 庫存 | 加入購物車不扣庫存 |

## 畫面狀態

### ProductListPage

| 狀態 | 型別 | 說明 |
|------|------|------|
| 網址條件 | `ProductQuery` | 由 `useSearchParams` 解析，非 state |
| `listState` | `{ status: 'loading' \| 'error' \| 'ready'; data: ProductListResult \| null }` | 載入 effect（依 `q`、`category`、`page`、`reloadKey` 觸發）一開始設為 `loading`；`data` 保留上一次成功的結果供載入中淡化顯示 |
| `reloadKey` | `number` | 重試時 +1 |
| `cartCount` | `number` | 初始 `0`，加入成功時設為回應的 `cartCount` |

**列表顯示狀態轉換**：

```text
（條件改變或重試）→ loading
loading →（成功）→ ready：total = 0 → 「找不到符合條件的商品」
                          total > 0 且 items 為空 → 「此頁沒有商品」+ 回到第 1 頁
                          其他 → 商品格 + 翻頁
loading →（失敗）→ error：「商品載入失敗」+ 重試
loading →（被新條件取消）→ 忽略，等待新請求
```

### ProductSearchInput

| 狀態 | 型別 | 說明 |
|------|------|------|
| `value` | `string` | 輸入框目前文字（含組字中的注音） |
| `composingRef` | `boolean`（ref） | 是否在組字中 |
| `debouncedSearch` | `useDebounced` 回傳的 `{ run, cancel }` | 300ms debounce 的查詢；組字開始與網址外部變更時 `cancel` |
| `lastQRef` | `string`（ref） | 上次看到的網址 `q`，判斷是否為外部變更（上一頁）而需回寫 |

### ProductCard

| 狀態 | 型別 | 說明 |
|------|------|------|
| `qty` | `number` | 選擇的數量，初始 1；顯示與送出時取 `Math.min(qty, stock)` |
| `adding` | `boolean` | 加入中，按鈕停用並顯示「加入中…」 |
| `addingRef` | `boolean`（ref） | 擋住同一瞬間的連續點擊 |
| `message` | `{ type: 'success' \| 'error'; text: string } \| null` | 加入結果訊息；改數量或再次加入時清除 |

**卡片狀態轉換**：

```text
stock = 0 → 缺貨（無數量選擇、按鈕停用）
idle →（加入）→ adding →（200）→ idle + 成功訊息 + onAdded(cartCount)
                       →（409）→ idle + 伺服器訊息
                       →（其他）→ idle + 一般失敗訊息
```
