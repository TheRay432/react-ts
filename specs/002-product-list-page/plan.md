# 實作計畫：商品列表頁（題 2）

**分支**：`main` | **日期**：2026-12-12 | **規格**：[spec.md](./spec.md)

**輸入**：功能規格 `/specs/002-product-list-page/spec.md`

**注意**：本文件由 `/spec-plan` 填寫。

## 摘要

新增商品列表頁（`/products`）：依名稱搜尋（停止輸入 300ms 後查詢，中文輸入法組字期間不查詢）、依分類篩選、每頁 12 筆翻頁、
加入購物車（單次數量 1～庫存、缺貨不可加入、`409`／`500` 錯誤回饋），並以網址查詢參數 `q`、`category`、`page` 保存條件。

網址是列表條件的唯一來源：以既有的 react-router-dom `useSearchParams` 讀寫，載入列表的 effect 只依網址參數觸發，
每次條件改變以 `AbortController` 取消前一個請求，確保畫面只顯示最新結果。搜尋、分類與頁碼寫網址一律 push（新增瀏覽紀錄）。

模擬 API 沿用題 1 的做法：與 `fetch` 同介面、回傳內建 `Response` 的 `productMockFetch`，加入 300–1500ms 隨機延遲與約 10% 的 `500`；
購物車以累計數量判斷庫存（Q1:A），每次進入頁面清空（Q2:A）。元件透過 `src/api/productApi.ts` 的型別化函式呼叫，
未來改接真實 API 只需把 `productMockFetch` 換成 `fetch`。詳細決策見 [research.md](./research.md)。

## 技術背景

**語言／版本**：TypeScript ~7.0（`tsconfig.app.json` 既有設定）、React 18.3

**主要相依套件**：React、React DOM、Tailwind CSS v3、react-router-dom v7（皆為既有，不新增套件）

**儲存**：網址查詢參數（列表條件）；模擬伺服器的商品與購物車保存在記憶體模組變數

**測試**：不撰寫自動化測試；以 [quickstart.md](./quickstart.md) 手動驗證

**目標平台**：現代桌面瀏覽器（支援 `fetch`、`Response`、`AbortController`、`URLSearchParams`、`CompositionEvent`）

**專案類型**：前端單頁應用程式（Vite）

**效能目標**：搜尋停止輸入 300ms 內發出查詢；換頁、篩選時舊內容保留並淡化，不出現整頁空白跳動

**限制**：不新增套件；API 規格固定（含隨機延遲與 10% 錯誤）；每頁固定 12 筆

**規模／範圍**：1 個頁面、3 個元件、1 個 hook（`useDebounced`）、1 個 API 呼叫模組、1 個模擬 API 模組、57 筆模擬商品、1 份 README

## 原則檢查

*關卡：必須在第 0 階段研究前通過。第 1 階段設計後再檢查一次。*

| 原則 | 檢查結果 | 說明 |
|------|----------|------|
| 一、沿用既有架構 | 通過（新增 `src/api/`、`src/hooks/` 目錄，見「複雜度追蹤」） | 頁面放 `src/pages/`、元件放 `src/components/`、模擬放 `src/mocks/`，沿用題 1 目錄；路由沿用 `App.tsx` 的 `<Routes>`；模擬 API 沿用 `mockFetch` 的「與 `fetch` 同介面、回傳 `Response`、支援 `signal`」寫法。不擴充既有 `mockFetch.ts`（延遲與錯誤率規則不同，修改會影響題 1），理由見 research R2 |
| 二、程式碼品質 | 通過 | TypeScript 不使用 `any`；回應依 API 規格以型別斷言（`as`）取得，不另外驗證格式；`import type`；`npm run build`、`npm run lint` 列為 V001、V002 |
| 三、使用者體驗一致性 | 通過 | 只用 Tailwind 類別；按鈕沿用 `rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500`，停用狀態用 `disabled:` 變體；背景與文字沿用 `slate`；成功／錯誤用 Tailwind 預設 `green`／`red`；欄位有 `<label>`；所有 `<button>` 指定 `type`；頁面連結用 `<Link>` |
| 四、效能要求 | 通過 | 列表條件只存在網址；商品數量狀態放在各 `ProductCard`；購物車數量放在頁面；每頁 12 筆不需 `useMemo`／`React.memo`；清單 `key` 用商品 `id`；計時器與請求都在 effect 清除函式釋放 |
| 五、不新增套件 | 通過 | `useSearchParams` 來自已核准的 react-router-dom；debounce 以自寫的 `useDebounced` hook（`setTimeout`）實作，不引入 lodash 等套件，模擬以內建 `Response` 實作 |
| 六、語言規範 | 通過 | 文件與程式註解使用正體中文 |
| 七、手動驗證 | 通過 | 不產生測試檔；[quickstart.md](./quickstart.md) 以表格加勾選欄呈現；請求次數以 DevTools 記錄點（logpoint）觀察，不在程式中加 `console.log` |

**設計後重新檢查**：完成 research、data-model、contracts、quickstart 後再次檢查，結果同上，沒有新增違反項目。

## 專案結構

### 文件（本功能）

```text
specs/002-product-list-page/
├── plan.md              # 本文件
├── research.md          # 第 0 階段：設計決策
├── data-model.md        # 第 1 階段：資料模型、網址狀態與畫面狀態
├── quickstart.md        # 第 1 階段：手動驗證表格
├── contracts/
│   └── ui-contract.md   # 第 1 階段：API、模擬 API、元件、路由與網址契約
├── checklists/
│   └── requirements.md  # 規格品質檢查清單
└── tasks.md             # 第 2 階段（由 /spec-tasks 產生）
```

### 原始碼（儲存庫根目錄）

```text
README.md                             # 修改：啟動說明補上「商品列表」入口
README2.md                            # 新增：題 2 啟動方式、取捨與未做項目
src/
├── App.tsx                           # 修改：新增 /products 路由；首頁新增「商品列表」按鈕
├── api/                              # 新增目錄：前端呼叫 API 的型別化函式
│   └── productApi.ts                 # 新增：PRODUCT_CATEGORIES、fetchProducts、addToCart
├── hooks/                            # 新增目錄：可重用的自訂 hook
│   └── useDebounced.ts               # 新增：debounce hook（run／cancel，卸載自動取消）
├── components/
│   ├── ProductSearchInput.tsx        # 新增：搜尋框（以 useDebounced 延遲 300ms、組字期間不送出）
│   ├── ProductCard.tsx               # 新增：單一商品（數量選擇、加入購物車、各自的處理中與訊息）
│   └── Pagination.tsx                # 新增：上一頁／頁碼／下一頁
├── pages/
│   └── ProductListPage.tsx           # 新增：網址條件、載入列表、購物車數量、版面
└── mocks/
    └── productMockFetch.ts           # 新增：模擬 /api/products 與 /api/cart、57 筆資料、resetMockCart
```

**結構決策**：維持單一前端專案，沿用題 1 的 `components`／`pages`／`mocks`。新增 `src/api/` 放「前端如何呼叫 API」的程式，
與「模擬伺服器」（`src/mocks/`）分開，元件只認得 `productApi.ts`，換成真實 API 時只改一處。
題 1 的 `ProfileForm` 直接呼叫 `fetch` 是題目原始寫法的延續，本題不回頭修改。

## 複雜度追蹤

| 違反項目 | 為什麼需要 | 為何不採用更簡單的替代方案 |
|-----------|------------|-------------------------------------|
| 新增 `src/api/` 目錄（原則一：新增目錄須說明） | 列表與購物車兩支 API 都需要組網址、判斷狀態碼、解析回應；集中在一處，元件只處理畫面，且改接真實 API 時只需替換一個函式呼叫 | 在元件內直接呼叫 `productMockFetch`：三個元件都要重複解析回應，且模擬與畫面耦合；放進 `src/mocks/`：會把「正式程式」與「模擬程式」混在一起 |
| 新增 `src/hooks/` 目錄與 `useDebounced`（原則一：新增目錄須說明） | 搜尋的 300ms 延遲是標準的 debounce；抽成 hook 後元件只表達「何時 run、何時 cancel」，計時器管理與卸載清除集中在一處，之後其他功能也能共用（使用者要求，2026-12-12） | 直接寫在 `ProductSearchInput` 內（原本的做法）：可行，但計時器細節與組字邏輯混在一起；引入 `lodash.debounce`：違反原則五 |
| 新增 `productMockFetch.ts`，未擴充既有 `mockFetch.ts`（原則一：能重用就重用） | 題 2 要求隨機延遲與 10% 錯誤，題 1 的 `mockFetch` 是固定 600ms 且不隨機失敗 | 擴充既有檔案需加入路由分派並改變題 1 的延遲行為，會破壞題 1 已完成的驗證結果 |
