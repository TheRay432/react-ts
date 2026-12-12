---

description: "限時搶購倒數（題 3）實作任務清單"
---

# 任務：限時搶購倒數（題 3）

**輸入**：設計文件，位於 `/specs/003-flash-sale-countdown/`

**前置條件**：plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**測試**：依專案原則七，本專案不撰寫自動化測試，不產生測試任務；功能以 [quickstart.md](./quickstart.md) 手動驗證。

**組織方式**：任務依使用情境分組，讓每個情境都能獨立實作與驗證。

## 格式：`[ID] [P?] [Story] 說明`

- **[P]**：可平行執行（不同檔案、無相依）
- **[Story]**：此任務所屬的使用情境（US1～US4，對應 spec.md 使用情境 1～4）
- 說明中包含確切的檔案路徑

## 路徑慣例

- 單一前端專案：儲存庫根目錄下的 `src/`；題 3 文件為根目錄的 `README3.md`
- 程式註解一律使用正體中文；樣式只用 Tailwind 類別；不新增任何套件；不得使用 `any`、`console.log`
- 程式風格沿用題 2 的檔案：單引號、不加分號、兩格縮排、`function` 宣告元件並於檔尾 `export default`、匯入本地檔案保留副檔名
- 時間計算全程不得使用 `Date.now()` 或 `new Date()`（模擬 API 取模擬伺服器時間除外，research.md R1、R4）

---

## 第 1 階段：環境設定（共用基礎設施）

**目的**：本功能不新增目錄與套件（plan.md「專案結構」），沿用既有的 `src/api/`、`src/mocks/`、`src/pages/`；本階段沒有任務。

---

## 第 2 階段：基礎建設（阻擋性前置條件）

**目的**：模擬 API、API 呼叫層、頁面骨架（載入流程與測試切換）與路由；所有使用情境都依賴這些

**⚠️ 關鍵**：此階段完成前，不得開始任何使用情境的工作

- [X] T001 [P] 在 `src/mocks/flashSaleMockFetch.ts` 實作模擬 API（contracts/ui-contract.md「模擬 API」、research.md R4）：
  匯出型別 `FlashSaleScenario`（值依 `data-model.md` 的「模擬情境」：`'40d' | '10s' | 'ended' | 'none' | 'error'`）、
  `setFlashSaleScenario(scenario)`（模組變數，預設 `'40d'`）與 `flashSaleMockFetch(url, init)`；
  沿用 `src/mocks/productMockFetch.ts` 的 `jsonResponse` 寫法與 `signal` 取消處理，但不加延遲（以 `Promise` 非同步回傳）、不加隨機錯誤；
  `GET /api/flash-sale`：`serverTime = Math.floor(Date.now() / 1000)`（`data-model.md` 的 `搶購資料.serverTime`，Unix 秒），
  依情境計算 `data-model.md` 的 `搶購資料.endTime`（`40d` 加 `3_501_296`、`10s` 加 `10`、`ended` 減 `60`、`none` 為 `null`）回 `200 { endTime, serverTime }`；
  `error` 回 `500 { "message": "伺服器錯誤" }`；其他路徑回 `404`；檔頭註解說明路徑與欄位階層為模擬用暫定值
- [X] T002 [P] 在 `src/api/flashSaleApi.ts` 實作 API 呼叫（contracts/ui-contract.md「API 呼叫」、research.md R5）：
  匯出型別 `FlashSale`（欄位依 `data-model.md` 的 `搶購資料.endTime`、`搶購資料.serverTime`）與 `fetchFlashSale(signal)`；
  內部呼叫 `flashSaleMockFetch('/api/flash-sale', { signal })`，以註解說明改接真實 API 時換成 `fetch`；
  非 `ok` 丟出 `Error`；回應以型別斷言取得、不驗證格式；`AbortError` 原樣拋出（型別依賴 T001 的匯出，可與 T001 同時撰寫）
- [X] T003 在 `src/pages/FlashSalePage.tsx` 建立頁面骨架與載入流程（contracts/ui-contract.md「頁面」第 2、3 項、research.md R6）：
  `<main>` 沿用 `min-h-screen bg-slate-50 text-slate-800` 版面並預留頂部固定區塊的上方內距；`<Link to="/">返回首頁</Link>`；
  畫面狀態依 `data-model.md`「畫面狀態」以判別聯集表示（`loading`／`error`／`none`／`active`／`ended`，`active` 保存 `endTime`、`serverTime`、`loadedAt`、剩餘秒數）；
  載入 effect 依「重新載入次數」觸發：建立 `AbortController`、呼叫 `fetchFlashSale`，成功時記下 `performance.now()` 為 `loadedAt`，
  `endTime` 為 `null` → `none`，否則先依 data-model.md「計算規則」算剩餘秒數：≤ 0 → `ended`、> 0 → `active`；
  失敗（非 `AbortError`）→ `error`；清除函式 `abort()`；
  測試切換：五顆 `type="button"` 按鈕「40 天後」「10 秒後」「已結束」「沒有活動」「載入失敗」，外框樣式（如 `border border-slate-300 bg-white`）與搶購按鈕區分（FR-011a），
  目前情境以 `aria-pressed` 與選取樣式標示；點擊時 `setFlashSaleScenario`、設為 `loading`、重新載入次數加 1（依賴 T001、T002）
- [X] T004 在 `src/App.tsx` 新增 `<Route path="/flash-sale" element={<FlashSalePage />} />`（contracts/ui-contract.md「路由與首頁」；依賴 T003）

**檢查點**：進入 `/flash-sale` 可看到返回首頁與測試切換；切換情境不會出錯（畫面內容由各使用情境補上）

---

## 第 3 階段：使用情境 1 - 倒數中看到剩餘時間並可搶購（優先級：P1）🎯 MVP

**目標**：頂部固定顯示「限時搶購倒數 D 天 HH 時 mm 分 ss 秒」並每秒更新，呈現可點擊的「立即搶購」，按下顯示「搶購成功」

**獨立測試**：quickstart.md V020～V025

- [X] T005 [US1] 在 `src/pages/FlashSalePage.tsx` 加入時間計算與格式函式（不匯出，data-model.md「計算規則」、research.md R1、R3）：
  `getRemainingSeconds(endTime, serverTime, loadedAt)` = `endTime − (serverTime + (performance.now() − loadedAt) / 1000)`；
  `formatRemaining(seconds)` 先 `Math.floor`，輸出 `{天} 天 {HH} 時 {mm} 分 {ss} 秒`（時分秒 `padStart(2, '0')`，天數不補零不截斷；例 `18750` → `0 天 05 時 12 分 30 秒`）；
  T003 載入流程改用 `getRemainingSeconds`
- [X] T006 [US1] 在 `src/pages/FlashSalePage.tsx` 加入每秒更新（research.md R2）：狀態為 `active` 時的 effect 以 `setInterval(…, 1000)` 依 `getRemainingSeconds` 重新計算並以函式型更新寫回剩餘秒數；
  清除函式 `clearInterval`（離開頁面、切換情境時停止）（依賴 T005）
- [X] T007 [US1] 在 `src/pages/FlashSalePage.tsx` 加入頂部固定區塊與倒數中按鈕（contracts/ui-contract.md「頁面」第 1、4、5 項）：
  `active` 時渲染 `fixed inset-x-0 top-0` 區塊，文字「限時搶購倒數 {formatRemaining(剩餘秒數)}」；
  渲染倒數中按鈕 `type="button"`「立即搶購」，沿用 `rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500`；
  新增「搶購成功」訊息 state，點擊時顯示（本任務先直接顯示，判定於 US3 的 T010 補上），切換情境時清除（依賴 T005）

**檢查點**：預設「40 天後」與「10 秒後」的倒數顯示、每秒更新、按下顯示「搶購成功」都可驗證

---

## 第 4 階段：使用情境 2 - 倒數結束後不能買（優先級：P1）

**目標**：倒數歸零時頂部改為「搶購活動已結束」，改呈現灰色不能點擊的按鈕；載入中、載入失敗、沒有活動依 data-model.md「畫面狀態」呈現

**獨立測試**：quickstart.md V030～V035

- [X] T008 [US2] 在 `src/pages/FlashSalePage.tsx` 的每秒更新中，剩餘秒數 ≤ 0 時切換為 `ended`（停止計時、清除「搶購成功」訊息）；不得顯示負數（spec.md 邊界情況）（依賴 T006）
- [X] T009 [US2] 在 `src/pages/FlashSalePage.tsx` 加入結束後的畫面（contracts/ui-contract.md「頁面」第 1、4 項、research.md R6）：
  `ended` 時頂部固定區塊顯示「搶購活動已結束」；
  渲染另一顆結束後按鈕 `type="button"` `disabled`「立即搶購」，灰色樣式（如 `bg-slate-300 text-slate-500 cursor-not-allowed`），在 `ended`、`loading`、`error` 時呈現；
  `loading`、`error`、`none` 時不渲染頂部區塊；`none` 時兩顆搶購按鈕都不渲染；同一時間只渲染一顆搶購按鈕（依賴 T007）

**檢查點**：五個測試情境的畫面都符合 data-model.md「畫面狀態」表

---

## 第 5 階段：使用情境 3 - 按下按鈕時再次判定時間（優先級：P2）

**目標**：按下「立即搶購」時再判定一次，已超過則不顯示「搶購成功」並切換為結束狀態

**獨立測試**：quickstart.md V040、V041

- [X] T010 [US3] 在 `src/pages/FlashSalePage.tsx` 的倒數中按鈕點擊處理加入再次判定（FR-008、research.md R1）：
  以 `getRemainingSeconds` 計算；> 0 顯示「搶購成功」，≤ 0 切換為 `ended` 並清除訊息（取代 T007 的直接顯示；依賴 T008）

**檢查點**：停用每秒更新後等待超過結束時間再點擊，會直接切換為結束狀態

---

## 第 6 階段：使用情境 4 - 從首頁進入商品頁（優先級：P3）

**目標**：首頁提供「限時搶購」入口

**獨立測試**：quickstart.md V010～V012

- [X] T011 [P] [US4] 在 `src/App.tsx` 的 `HomePage` 新增 `<Link to="/flash-sale">` 「限時搶購」，樣式與既有兩個入口相同（依賴 T004）

**檢查點**：從首頁可進入三題的頁面

---

## 第 7 階段：收尾與跨領域事項

**目的**：文件與整體驗證

- [X] T012 [P] 修改 `README3.md`：在最上方補上「如何啟動」（指向 `README.md`，進入 `/flash-sale`，說明測試切換的五個情境）與「檔案」表（`src/pages/FlashSalePage.tsx`、`src/api/flashSaleApi.ts`、`src/mocks/flashSaleMockFetch.ts`）；
  不修改既有的問題、假設與 AI 使用說明內容
- [X] T013 [P] 修改 `README.md` 的啟動說明，補上首頁「限時搶購」入口（`/flash-sale`）與 `README3.md` 連結
- [X] T014 執行 `npm run build` 與 `npm run lint` 並修正所有錯誤（quickstart.md V001～V003）
- [ ] T015 依 [quickstart.md](./quickstart.md) 逐列手動驗證並勾選完成欄（V010～V051）

---

## 相依關係與執行順序

### 階段相依

- **第 2 階段**：T001、T002 可同時進行 → T003 → T004 → 所有使用情境
- **US1（第 3 階段）**：T005 → T006、T007；只依賴第 2 階段
- **US2（第 4 階段）**：依賴 US1（T006、T007），同一檔案依序修改
- **US3（第 5 階段）**：依賴 US2（T008）
- **US4（第 6 階段）**：只依賴 T004，可與 US1～US3 平行（不同檔案）
- **收尾**：依賴所有使用情境

### 情境完成順序

```text
第 2 階段 → US1 → US2 → US3
          └→ US4（任何時候）
→ 收尾
```

### 平行執行範例

- **第 2 階段**：T001（`flashSaleMockFetch.ts`）與 T002（`flashSaleApi.ts`）同時進行
- **US1～US3**：都修改 `FlashSalePage.tsx`，依序進行；期間可同時做 US4 的 T011（`App.tsx`）
- **收尾**：T012（`README3.md`）與 T013（`README.md`）同時進行

---

## 實作策略

### MVP 優先

1. 完成第 2 階段
2. 完成 US1（倒數中）
3. **停下驗證**：quickstart.md V020～V025
4. 此時已能看到頂部倒數與可點擊的「立即搶購」

### 漸進交付

1. US1 → 驗證 → commit
2. US2 → 驗證五個測試情境 → commit
3. US3 → 驗證再次判定 → commit
4. US4 + 收尾 → 完整驗證 → commit

每個情境完成都是可展示的增量，不會破壞先前的情境。
