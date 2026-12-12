---

description: "商品列表頁（題 2）實作任務清單"
---

# 任務：商品列表頁（題 2）

**輸入**：設計文件，位於 `/specs/002-product-list-page/`

**前置條件**：plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**測試**：依專案原則七，本專案不撰寫自動化測試，不產生測試任務；功能以 [quickstart.md](./quickstart.md) 手動驗證。

**組織方式**：任務依使用情境分組，讓每個情境都能獨立實作與驗證。

## 格式：`[ID] [P?] [Story] 說明`

- **[P]**：可平行執行（不同檔案、無相依）
- **[Story]**：此任務所屬的使用情境（US1～US5，對應 spec.md 使用情境 1～5）
- 說明中包含確切的檔案路徑

## 路徑慣例

- 單一前端專案：儲存庫根目錄下的 `src/`；題 2 文件為根目錄的 `README2.md`
- 程式註解一律使用正體中文；樣式只用 Tailwind 類別；不新增任何套件；不得使用 `any`、`console.log`
- 程式風格沿用既有檔案：單引號、不加分號、兩格縮排、`function` 宣告元件並於檔尾 `export default`、匯入本地檔案保留副檔名

---

## 第 1 階段：環境設定（共用基礎設施）

**目的**：建立 plan.md 列出的新目錄

- [X] T001 建立 `src/api/` 目錄（plan.md「專案結構」與「複雜度追蹤」）

---

## 第 2 階段：基礎建設（阻擋性前置條件）

**目的**：模擬 API、API 呼叫層與 `/products` 路由；所有使用情境都依賴這些

**⚠️ 關鍵**：此階段完成前，不得開始任何使用情境的工作

- [X] T002 在 `src/api/productApi.ts` 定義共用常數與型別（contracts/ui-contract.md 第 3 節）：
  匯出 `PRODUCT_CATEGORIES = ['3C', '家電', '服飾', '食品', '文具'] as const`、`PAGE_SIZE = 12`；
  匯出型別 `Product`（欄位依 `data-model.md` 的 `Product.id`、`Product.name`、`Product.category`、`Product.price`、`Product.stock`）、
  `ProductListResult`（`data-model.md` 的 `ProductListResult.items`、`ProductListResult.total`）、
  `ProductQuery`（`data-model.md` 的 `ProductQuery.q`、`ProductQuery.category`、`ProductQuery.page`）、
  `AddToCartResult`（`data-model.md`「AddToCartRequest／AddToCartResult」的判別聯集）
- [X] T003 在 `src/mocks/productMockFetch.ts` 建立 57 筆模擬商品（research.md R9）：
  型別匯入 T002 的 `Product`，分類只用 `PRODUCT_CATEGORIES`；id `p001`～`p057`，`p001` 為「無線滑鼠」／`3C`／590／庫存 3；
  5 個分類各 11～12 筆；中文名稱需有共用字（多筆含「無線」「滑鼠」）與含英文的名稱（如「USB 隨身碟」）；
  依 `data-model.md` 的 `Product.stock`（非負整數）：6 筆為 0、9 筆為 1～3（含 `p001`）、其餘 5～30；
  依 `data-model.md` 的 `Product.price`：新台幣整數 49～32900（依賴 T002）
- [X] T004 在 `src/mocks/productMockFetch.ts` 實作 `productMockFetch(url, init)` 與 `resetMockCart()`（contracts/ui-contract.md 第 1、2 節、research.md R2、R8、R9）：
  沿用 `src/mocks/mockFetch.ts` 的 `jsonResponse` 寫法與 `signal` 取消處理（已取消或延遲中取消 → 清除計時器並以 `new DOMException('Aborted', 'AbortError')` 拒絕）；
  延遲 `300 + Math.random() * 1200` ms；延遲結束後先判斷 `Math.random() < 0.1` → `500 { "message": "伺服器錯誤" }`；
  以 `new URL(url, 'http://mock')` 解析：
  `GET /api/products` → 依 `q`（trim、不分大小寫、名稱包含）、`category`（非空時完全相同）篩選，依 id 排序，以 `page`、`pageSize`（無效時 1、12）切片，回 `200 { items, total }`；
  `POST /api/cart` → 解析 body（不驗證格式；找不到的商品視為庫存 0）；購物車 `Map<productId, qty>` 中已加入數量 + `qty` > `stock` 回 `409 { "message": "庫存不足" }`；
  否則累加並回 `200 { "cartCount": 總數量 }`（`data-model.md`「MockCart」：不扣庫存）；其他路徑回 `404`；
  匯出 `resetMockCart()` 清空 `Map`（依賴 T003）
- [X] T005 在 `src/api/productApi.ts` 實作 `fetchProducts(query, signal)` 與 `addToCart(productId, qty)`（contracts/ui-contract.md 第 3 節、research.md R3）：
  內部呼叫 `productMockFetch`，以註解說明改接真實 API 時換成 `fetch`；
  `fetchProducts` 以 `URLSearchParams` 組 `/api/products`（`q`、`category` 為空不帶；固定 `pageSize=PAGE_SIZE`），非 `ok` 丟出 `Error`，回應依 API 規格以型別斷言取得、不驗證格式（使用者修改，原為以型別檢查函式驗證），`AbortError` 原樣拋出；
  `addToCart` 送 `POST /api/cart`、標頭 `Content-Type: application/json`，依 `data-model.md`「AddToCartRequest／AddToCartResult」對應：`200` → `{ ok: true, cartCount }`、`409` → `{ ok: false, kind: 'stock', message }`、其他狀態或例外 → `{ ok: false, kind: 'error' }`，不丟出例外（依賴 T002、T004）
- [X] T006 在 `src/pages/ProductListPage.tsx` 建立頁面骨架並在 `src/App.tsx` 加入路由（contracts/ui-contract.md 第 4、5 節）：
  `<main>` 沿用 `bg-slate-50 text-slate-800` 版面；`<h1>` 「商品列表」；`<Link to="/">返回首頁</Link>`；
  `cartCount` state 初始 0，頁首右側顯示「購物車：N 件」（`aria-live="polite"`）；
  掛載時的 effect 呼叫 `resetMockCart()`，加註解說明這是模擬專用、對應 Q2:A（research.md R8）；
  預留搜尋／分類、列表、翻頁區塊；`App.tsx` 的 `<Routes>` 新增 `<Route path="/products" element={<ProductListPage />} />`（依賴 T004）

**檢查點**：直接開啟 `/products` 可看到標題、返回首頁與「購物車：0 件」

---

## 第 3 階段：使用情境 1 - 瀏覽與翻頁（優先級：P1）🎯 MVP

**目標**：載入並顯示每頁 12 筆商品，可翻頁，有載入中、失敗重試、空結果狀態

**獨立測試**：開啟 `/products` 翻完所有頁面，確認每頁筆數與載入／錯誤狀態（quickstart.md V020～V024、V060、V061）

- [X] T007 [P] [US1] 在 `src/components/Pagination.tsx` 實作翻頁元件（contracts/ui-contract.md 第 4 節 `Pagination`、research.md R11）：
  Props `{ page, totalPages, onChange }`；`<nav aria-label="分頁">` 內依序為「上一頁」、1～`totalPages` 全部頁碼、「下一頁」，皆為 `type="button"`；
  目前頁碼 `aria-current="page"` 且停用並以 indigo 底色標示；第一頁停用上一頁、最後一頁停用下一頁；停用樣式用 `disabled:` 變體
- [X] T008 [P] [US1] 在 `src/components/ProductCard.tsx` 實作商品顯示部分（contracts/ui-contract.md 第 4 節 `ProductCard`、research.md R11）：
  Props `{ product, onAdded }`（`onAdded` 於 T019 使用）；顯示 `data-model.md` 的 `Product.name`、`Product.category`、
  `Product.price`（`NT$` + `toLocaleString('zh-TW')`）、`Product.stock`（> 0 顯示「庫存 N」、0 顯示「缺貨」）
- [X] T009 [US1] 在 `src/pages/ProductListPage.tsx` 解析網址條件與翻頁（research.md R1、R6）：
  以 `useSearchParams` 讀取 `q`、`category`、`page`，依 `data-model.md` 的 `ProductQuery.q`、`ProductQuery.category`、`ProductQuery.page` 規則解析成 `ProductQuery`
  （`ProductQuery.page` 需符合 `/^[1-9]\d*$/` 否則為 1）；翻頁以 `setSearchParams` push 寫入 `page`（1 時刪除），翻頁後捲動到列表頂端
- [X] T010 [US1] 在 `src/pages/ProductListPage.tsx` 實作列表載入（research.md R7、data-model.md「ProductListPage」）：
  `listState` 與 `reloadKey` state；effect 依 `q`、`category`、`page`、`reloadKey` 觸發，建立 `AbortController` 呼叫 `fetchProducts`，清除函式 `abort()`，忽略 `AbortError`；
  effect 一開始以 `setListState` 設為 `loading`（使用者修改，原為 `requestKey` 推導，見 research.md R7）：第一次載入顯示「載入中…」；已有舊資料時舊列表降低不透明度並顯示「載入中…」；
  失敗顯示「商品載入失敗」與 `type="button"` 的「重試」（`reloadKey + 1`）；
  成功時以 `ProductCard`（`key={product.id}`）排成響應式格狀，下方 `Pagination`（`totalPages = Math.ceil(total / PAGE_SIZE)`）（依賴 T007、T008、T009）
- [X] T011 [US1] 在 `src/pages/ProductListPage.tsx` 處理空結果與超出範圍（research.md R10、FR-004）：
  `total === 0` → 「找不到符合條件的商品」，不顯示翻頁；`total > 0` 且 `items` 為空 → 「此頁沒有商品」與 `type="button"` 的「回到第 1 頁」（push，刪除 `page`）（依賴 T010）

**檢查點**：US1 可獨立驗證——列表、翻頁、載入、失敗重試皆正常

---

## 第 4 階段：使用情境 2 - 依名稱搜尋與依分類篩選（優先級：P1）

**目標**：搜尋停止輸入 300ms 後查詢、組字期間不查詢；可依分類篩選；條件改變回到第 1 頁

**獨立測試**：輸入英文、注音與切換分類，確認結果與請求次數（quickstart.md V030～V039）

- [X] T012 [P] [US2] 在 `src/components/ProductSearchInput.tsx` 實作搜尋框（contracts/ui-contract.md 第 4 節 `ProductSearchInput`、research.md R4、data-model.md「ProductSearchInput」）：
  Props `{ q, onSearch }`；`<label>`「搜尋商品名稱」與 `type="search"` 受控輸入框，`value` 初始為 `q`；
  `onCompositionStart` 設 `composingRef` 為 true；`onCompositionEnd` 設為 false 並以 `e.currentTarget.value` 排程；
  `onChange` 一律更新 `value`，只在 `composingRef.current` 與 `e.nativeEvent.isComposing` 皆為 false 時排程；
  排程以 `useDebounced`（T026）的 `run` 延遲 300ms 呼叫 `onSearch(trim 後文字)`，與 `q` 相同時不呼叫；組字開始時 `cancel`；
  在排程處加註解說明 Chrome／Safari 的 `compositionend` 順序差異
- [X] T013 [US2] 在 `src/pages/ProductListPage.tsx` 接上搜尋（research.md R6、data-model.md「條件變更規則」）：
  放入 `<ProductSearchInput q={query.q} onSearch={...} />`；送出搜尋以 `setSearchParams(next)`（push；使用者修改，原為 replace）寫入 `q`（空則刪除）並刪除 `page`（依賴 T012）
- [X] T014 [US2] 在 `src/pages/ProductListPage.tsx` 加入分類篩選（contracts/ui-contract.md 第 4 節、data-model.md「條件變更規則」）：
  `<label>`「分類」與 `<select>`，選項「全部」（值 `''`）加上 `PRODUCT_CATEGORIES`；值為 `data-model.md` 的 `ProductQuery.category`；
  切換以 `setSearchParams` push 寫入 `category`（全部則刪除）並刪除 `page`

- [X] T026 [US2] 依使用者要求，將搜尋的 debounce 抽成 `src/hooks/useDebounced.ts`（research.md R4、contracts/ui-contract.md 第 4 節 `useDebounced`）：
  回傳在元件生命週期內不變的 `{ run, cancel }`，卸載自動取消，計時器觸發時呼叫最新 `callback`；`src/components/ProductSearchInput.tsx` 改用它，不再自行管理計時器（依賴 T012）

**檢查點**：US1、US2 皆可獨立驗證

---

## 第 5 階段：使用情境 3 - 網址保留搜尋、篩選與頁碼（優先級：P1）

**目標**：重新整理、分享網址、上一頁／下一頁都還原相同條件；無效參數不讓畫面壞掉

**獨立測試**：設定條件後重新整理、開新分頁、按上一頁，以及開啟各種無效網址（quickstart.md V040～V048）

- [X] T015 [US3] 在 `src/components/ProductSearchInput.tsx` 實作網址回寫（research.md R5）：
  `lastQRef` 記住上次的 `q`；`q` prop 改變且與 `lastQRef` 不同時，以 `debouncedSearch.cancel()` 取消待送出的查詢並把 `value` 設為新的 `q`；
  使用者自己送出造成的 `q` 變更不覆蓋輸入框（送出時同步更新 `lastQRef`）（依賴 T012）
- [X] T016 [US3] 在 `src/pages/ProductListPage.tsx` 處理不存在的分類（research.md R10）：
  `data-model.md` 的 `ProductQuery.category` 非空且不在 `PRODUCT_CATEGORIES` 時，`<select>` 額外顯示一個 `disabled` 選項「未知分類：{值}」，使選單與網址一致（依賴 T014）
- [X] T017 [US3] 檢查 `src/pages/ProductListPage.tsx` 的所有 `setSearchParams` 呼叫：預設值（`q` 空、`category` 空、`page` 為 1）一律刪除參數而非寫入空值（FR-011）；
  搜尋、分類、翻頁及「回到第 1 頁」一律 push（data-model.md「條件變更規則」）；修正不符之處（依賴 T011、T013、T014）

**檢查點**：US1～US3 皆可獨立驗證

---

## 第 6 階段：使用情境 4 - 加入購物車（優先級：P1）

**目標**：選擇 1～庫存的數量加入購物車；缺貨不可加入；`409`／其他錯誤有回饋；購物車數量更新

**獨立測試**：對有庫存、缺貨、累計超過庫存的商品操作，確認按鈕、訊息與購物車數量（quickstart.md V050～V058、V062）

- [X] T018 [US4] 在 `src/components/ProductCard.tsx` 加入數量選擇（research.md R8、data-model.md「ProductCard」）：
  依 `data-model.md` 的 `Product.stock`：> 0 時顯示 `<label>`「數量」與 `<select>`，選項 1～`stock`，`qty` state 初始 1，
  顯示與送出時取 `Math.min(qty, product.stock)`；改數量時清除 `message`；`stock` 為 0 時不顯示選擇器（依賴 T008）
- [X] T019 [US4] 在 `src/components/ProductCard.tsx` 實作加入購物車（research.md R8、R11、data-model.md「卡片狀態轉換」）：
  `type="button"` 按鈕沿用 indigo 樣式加 `disabled:` 變體；缺貨時停用並顯示「缺貨」；
  `addingRef` 擋同一瞬間連點，`adding` state 控制停用與「加入中…」；呼叫 `addToCart(product.id, 數量)`，請求不隨卸載取消；
  `ok` → 呼叫 `onAdded(cartCount)` 並顯示綠字「已加入購物車」；`kind: 'stock'` → 紅字顯示 `message`；`kind: 'error'` → 紅字「加入失敗，請稍後再試」（依賴 T005、T018）
- [X] T020 [US4] 在 `src/pages/ProductListPage.tsx` 將 `onAdded={setCartCount}` 傳給每個 `ProductCard`（依賴 T006、T019）

**檢查點**：US1～US4 皆可獨立驗證

---

## 第 7 階段：使用情境 5 - 從首頁進入商品列表頁（優先級：P2）

**目標**：首頁提供「商品列表」入口

**獨立測試**：從首頁點擊按鈕進入列表頁再返回（quickstart.md V010～V012）

- [X] T021 [US5] 在 `src/App.tsx` 的 `HomePage` 於「會員資料編輯測試」旁新增 `<Link to="/products">商品列表</Link>`，沿用相同的 indigo 按鈕類別；兩個按鈕以 flex 排列（contracts/ui-contract.md 第 5 節）

**檢查點**：全部使用情境完成

---

## 第 8 階段：收尾與跨領域事項

**目的**：文件與整體驗證

- [X] T022 [P] 在根目錄建立 `README2.md`（FR-023）：如何啟動（指向 `README.md` 並說明進入 `/products`）；
  做了哪些取捨與原因：網址為條件唯一來源、搜尋／分類／翻頁一律 push、300ms 延遲、中文組字不查詢（使用者額外要求）、
  購物車累計判斷但前端只限制單次數量（Q1:A）、購物車每次進頁面清空（Q2:A）、失敗不自動重試、`<select>` 選數量、
  另建 `productMockFetch` 不改題 1、`src/api/` 換真實 API 的方式；
  哪些沒做與原因：購物車頁面／移除／結帳、每頁筆數切換、頁碼省略號、自動化測試（原則七）
- [X] T023 [P] 修改 `README.md` 的啟動說明，補上首頁「商品列表」入口（`/products`）與 `README2.md` 連結
- [X] T024 執行 `npm run build` 與 `npm run lint` 並修正所有錯誤（quickstart.md V001～V003）
- [X] T025 依 [quickstart.md](./quickstart.md) 逐列手動驗證並勾選完成欄（V010～V072）

---

## 相依關係與執行順序

### 階段相依

- **第 1 階段** → **第 2 階段**（T002 → T003 → T004 → T005；T004 → T006）→ 所有使用情境
- **US1（第 3 階段）**：只依賴第 2 階段
- **US2（第 4 階段）**：T013、T014 修改 `ProductListPage.tsx`，需在 US1 的 T009 之後（共用網址解析）；T012 可與 US1 平行
- **US3（第 5 階段）**：依賴 US1（T011）與 US2（T012～T014）
- **US4（第 6 階段）**：依賴第 2 階段與 T008；可與 US2、US3 平行（不同檔案，T020 除外）
- **US5（第 7 階段）**：只依賴 T006（路由已存在），可隨時進行
- **收尾**：依賴所有使用情境

### 情境完成順序

```text
第 1、2 階段 → US1 → US2 → US3
                 └→ US4（與 US2／US3 平行）
           └→ US5（任何時候）
→ 收尾
```

### 平行執行範例

- **US1**：T007（`Pagination.tsx`）與 T008（`ProductCard.tsx`）同時進行，完成後再做 T009～T011（`ProductListPage.tsx`）
- **US2**：T012（`ProductSearchInput.tsx`）可在 US1 進行中同時撰寫；T013、T014 依序修改 `ProductListPage.tsx`
- **US3**：T015（`ProductSearchInput.tsx`）與 T016（`ProductListPage.tsx`）可同時進行，T017 最後
- **US4**：T018、T019 依序修改 `ProductCard.tsx`，可與 US2／US3 的頁面修改同時進行；T020 最後
- **收尾**：T022（`README2.md`）與 T023（`README.md`）同時進行

---

## 實作策略

### MVP 優先

1. 完成第 1、2 階段
2. 完成 US1（瀏覽與翻頁）
3. **停下驗證**：quickstart.md V020～V024、V060、V061
4. 此時已有可瀏覽的商品列表，且頁碼已保存在網址

### 漸進交付

1. US1 → 驗證 → commit
2. US2 → 驗證（含注音組字）→ commit
3. US3 → 驗證網址各種情況 → commit
4. US4 → 驗證購物車 → commit
5. US5 + 收尾 → 完整驗證 → commit

每個情境完成都是可展示的增量，不會破壞先前的情境。
