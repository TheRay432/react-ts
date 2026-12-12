# 介面契約：商品列表頁（題 2）

**功能**：[spec.md](../spec.md) | **資料模型**：[data-model.md](../data-model.md)

## 1. 外部 API（題目規格，以模擬實作）

| 動作 | 方法與路徑 | 請求 | 成功回應 | 失敗回應 |
|------|------------|------|----------|----------|
| 商品列表 | `GET /api/products?q=&category=&page=&pageSize=` | 查詢參數，空值可省略 | `200 { "items": Product[], "total": number }` | `500`；其他非 2xx 一律視為載入失敗 |
| 加入購物車 | `POST /api/cart` | 標頭 `Content-Type: application/json`；內容 `{ "productId": string, "qty": number }` | `200 { "cartCount": number }` | `409 { "message": "庫存不足" }`；`500` 等其他非 2xx 視為一般失敗 |

每次呼叫延遲 300–1500ms，約 10% 機率回 `500 { "message": "伺服器錯誤" }`。

## 2. 模擬 API（`src/mocks/productMockFetch.ts`）

| 匯出 | 簽章 | 行為 |
|------|------|------|
| `productMockFetch` | `(url: string, init?: RequestInit) => Promise<Response>` | 依第 1 節回應；以 `URL` 解析路徑與查詢參數；支援 `init.signal` 取消（以 `AbortError` 拒絕）；未知路徑回 `404` |
| `resetMockCart` | `() => void` | 清空模擬購物車 |

規則細節見 [research R2、R8、R9](../research.md)。

## 3. API 呼叫層（`src/api/productApi.ts`）

| 匯出 | 簽章 | 行為 |
|------|------|------|
| `PRODUCT_CATEGORIES` | `readonly string[]` | `['3C', '家電', '服飾', '食品', '文具']` |
| `PAGE_SIZE` | `number` | `12` |
| `Product`、`ProductListResult`、`ProductQuery`、`AddToCartResult` | 型別 | 見 [data-model.md](../data-model.md) |
| `fetchProducts` | `(query: ProductQuery, signal: AbortSignal) => Promise<ProductListResult>` | 非 `ok` 時丟出 `Error`（不驗證回應格式，依 API 規格以型別斷言取得）；取消時丟出 `AbortError` |
| `addToCart` | `(productId: string, qty: number) => Promise<AddToCartResult>` | 不丟出例外（網路錯誤也轉為 `{ ok: false, kind: 'error' }`） |

## 4. 元件

### `ProductListPage`（`src/pages/ProductListPage.tsx`）

| 項目 | 內容 |
|------|------|
| Props | 無 |
| 內容 | 標題「商品列表」、「返回首頁」`<Link to="/">`、購物車數量（`aria-live="polite"`）、`ProductSearchInput`、分類 `<select>`（`<label>`「分類」）、列表區、`Pagination` |
| 掛載時 | 呼叫 `resetMockCart()`，`cartCount` 為 0 |

### `useDebounced`（`src/hooks/useDebounced.ts`）

| 項目 | 內容 |
|------|------|
| 匯出 | `export default useDebounced` |
| 簽章 | `useDebounced<A extends unknown[]>(callback: (...args: A) => void, delayMs: number) => { run: (...args: A) => void; cancel: () => void }` |
| 行為 | `run` 重新計時，最後一次呼叫後停頓 `delayMs` 才執行最新的 `callback`；`cancel` 取消待執行的呼叫；卸載時自動取消；回傳物件在元件生命週期內不變 |

### `ProductSearchInput`（`src/components/ProductSearchInput.tsx`）

| Props | 型別 | 說明 |
|-------|------|------|
| `q` | `string` | 目前網址的關鍵字；外部改變時回寫輸入框 |
| `onSearch` | `(q: string) => void` | 停止輸入 300ms 後、且不在組字中時呼叫，參數為 trim 後文字；與 `q` 相同時不呼叫 |

輸入框有 `<label>`「搜尋商品名稱」、`type="search"`。

### `ProductCard`（`src/components/ProductCard.tsx`）

| Props | 型別 | 說明 |
|-------|------|------|
| `product` | `Product` | 顯示名稱、分類、`NT$` 價格、庫存（`庫存 N` 或「缺貨」） |
| `onAdded` | `(cartCount: number) => void` | 加入成功時呼叫 |

數量 `<select>`（`<label>`「數量」）選項 1～`stock`；按鈕「加入購物車」／「加入中…」；缺貨時按鈕停用、文字「缺貨」。

### `Pagination`（`src/components/Pagination.tsx`）

| Props | 型別 | 說明 |
|-------|------|------|
| `page` | `number` | 目前頁碼 |
| `totalPages` | `number` | 總頁數（≥ 1） |
| `onChange` | `(page: number) => void` | 點擊上一頁、下一頁或頁碼時呼叫 |

以 `<nav aria-label="分頁">` 包住；目前頁碼按鈕 `aria-current="page"` 且停用；第一頁停用「上一頁」，最後一頁停用「下一頁」。

## 5. 路由與網址

| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/` 或其他 | 首頁（`App.tsx`） | 既有「會員資料編輯測試」按鈕旁新增「商品列表」`<Link to="/products">` |
| `/profile-test` | `ProfileFormTestPage` | 不變 |
| `/products` | `ProductListPage` | 查詢參數 `q`、`category`、`page`，規則見 [data-model.md「ProductQuery」](../data-model.md) |

**網址範例**：

| 情境 | 網址 |
|------|------|
| 預設 | `/products` |
| 搜尋「滑鼠」、3C、第 2 頁 | `/products?q=%E6%BB%91%E9%BC%A0&category=3C&page=2` |
| 無效頁碼 | `/products?page=abc` → 視為第 1 頁 |
