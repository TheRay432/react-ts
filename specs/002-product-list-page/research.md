# 研究紀錄：商品列表頁（題 2）

**功能**：[spec.md](./spec.md) | **計畫**：[plan.md](./plan.md) | **日期**：2026-12-12

技術背景中沒有 NEEDS CLARIFICATION；規格中的 2 個釐清已由使用者回覆（Q1:A、Q2:A）。以下記錄各項設計決策。

## R1. 列表條件的狀態來源：網址

- **決策**：搜尋關鍵字、分類、頁碼只存在網址查詢參數（`q`、`category`、`page`），以 react-router-dom 的 `useSearchParams` 讀寫，
  不另外放一份 React state。載入列表的 effect 只依「從網址解析出的條件」觸發。
  - 搜尋框自己的輸入文字是唯一的例外：它是「尚未送出」的輸入，存在 `ProductSearchInput` 內（見 R4）。
  - 預設值不寫進網址：`q` 為空、`category` 為空（全部）、`page` 為 1 時刪除該參數（FR-011）。
  - 頁碼解析：`Number.parseInt` 後須為正整數且字串完全相符（排除 `1abc`），否則視為 1。
  - 每頁筆數固定 12，不放在網址；請求時固定帶 `pageSize=12`。
- **理由**：網址就是真相，重新整理、分享、上一頁／下一頁都自然一致（FR-009、SC-002），不會出現 state 與網址不同步的問題。
- **考慮過的替代方案**：
  - React state 為主、再用 effect 同步到網址：兩份資料要互相同步，上一頁時容易出現循環更新或不一致。
  - 手寫 `history.pushState` + `popstate`：專案已有 react-router-dom，不需要重造。

## R2. 模擬 API 的形式

- **決策**：新增 `src/mocks/productMockFetch.ts`，匯出 `productMockFetch(url, init)`，與 `fetch` 同介面、回傳內建 `Response`、
  支援 `init.signal` 取消，沿用題 1 `mockFetch` 的寫法。
  - 依路徑分派：`GET /api/products`、`POST /api/cart`，其他回 `404`。
  - 延遲：每次呼叫 `300 + Math.random() * 1200` ms（FR-019）。
  - 錯誤：延遲結束後 `Math.random() < 0.1` 回 `500 { "message": "伺服器錯誤" }`，在任何商業邏輯之前判斷，因此 `500` 不會改動購物車。
  - 另外匯出 `resetMockCart()` 清空購物車（Q2:A，見 R8）。
- **理由**：與 `fetch` 同介面，`productApi.ts` 的回應處理與真實 API 完全相同；`Response` 讓狀態碼與 JSON 解析走真實路徑。
- **考慮過的替代方案**：
  - 擴充題 1 的 `mockFetch.ts`：延遲與錯誤率規則不同，會改變題 1 行為，不採用。
  - 直接回傳資料物件的假函式：跳過狀態碼與 JSON 解析，`409`／`500` 的處理就無法以真實路徑驗證，不採用。
  - MSW、json-server 等套件：違反「不新增套件」原則。

## R3. API 呼叫層 `src/api/productApi.ts`

- **決策**：匯出
  - `PRODUCT_CATEGORIES`：分類清單常數（題目沒有分類 API，模擬資料也引用它，確保兩邊一致）。
  - `fetchProducts(query, signal)`：組 `/api/products?...`（以 `URLSearchParams` 編碼，FR 邊界：特殊字元），非 `ok` 丟出錯誤，成功回傳 `{ items, total }`。
  - `addToCart(productId, qty)`：送出 `POST /api/cart`，回傳判別聯集 `{ ok: true, cartCount } | { ok: false, kind: 'stock', message } | { ok: false, kind: 'error' }`。
  - 內部呼叫 `productMockFetch`；改接真實 API 時把它換成 `fetch` 即可。
- **理由**：元件只處理畫面狀態；`409` 與其他錯誤的區分集中在一處；回應 JSON 依 API 規格以型別斷言（`as ProductListResult` 等）取得，不另外驗證格式。
- **演變**：AI 原本以型別檢查函式（`isRecord`、`isProduct`）逐欄確認回應格式，格式不符視為失敗；使用者決定不須驗證 API 回傳資料格式，改為型別斷言。
- **考慮過的替代方案**：在元件中直接呼叫並解析——三個地方重複且耦合模擬，不採用。

## R4. 搜尋：300ms 延遲 + 中文組字（FR-005、FR-005a）

- **決策**：`ProductSearchInput` 為受控輸入框，自己保存輸入文字 `value`，送出時呼叫 `onSearch(trimmed)`（由頁面寫入網址）。
  - `onCompositionStart` → `composingRef.current = true`；`onCompositionEnd` → 設為 `false`，並以 `e.currentTarget.value` 排程查詢。
  - `onChange` → 一律更新 `value`（輸入框要顯示注音）；只有 `composingRef.current` 為 `false` 且 `e.nativeEvent.isComposing` 也為 `false` 時才排程查詢。
  - 排程查詢以 debounce 實作（使用者修改）：抽成 `src/hooks/useDebounced.ts`，`useDebounced(callback, delayMs)` 回傳在元件生命週期內不變的 `{ run, cancel }`；
    `run` 清除前一個計時器後重新計時（trailing），`cancel` 取消待執行的呼叫，卸載時自動取消；計時器觸發時呼叫最新的 `callback`。
    搜尋框以 `run` 排程、組字開始與網址外部變更時 `cancel`；送出前若 trim 後與目前網址的 `q` 相同則不呼叫（避免多餘的歷史更新與請求）。
  - **演變**：AI 原本把計時器直接寫在 `ProductSearchInput` 內，使用者要求抽成名為 `useDebounced` 的 hook。
    回傳物件以 `useState` 初始化保持不變，才能如實列在 `useEffect` 依賴中（oxlint `exhaustive-deps`）。
- **瀏覽器差異**：Chrome／Edge 在最後一個 `input` 事件之後才觸發 `compositionend`，最後一次 `onChange` 仍在組字中而被略過，由 `compositionend` 排程；
  Safari 先觸發 `compositionend` 再觸發 `input`，兩者都會排程，但排程會清掉前一個計時器，最終只查詢一次。兩種順序結果相同。
- **理由**：組字期間 `onChange` 會收到「ㄏㄨㄚ」這類中間文字，若照常查詢會發出無意義請求並寫入網址；英文、數字不觸發組字事件，不受影響（SC-003a）。
- **考慮過的替代方案**：
  - `lodash.debounce`：功能相同，但違反「不新增套件」原則。
  - 只看 `e.nativeEvent.isComposing`：Safari 在 `compositionend` 後的 `input` 事件 `isComposing` 為 `false`，可以運作；但 Chrome 最後一個 `input` 仍為 `true`，若不監聽 `compositionend` 會漏掉選字結果，因此兩者都用。
  - 非受控輸入框只在 `compositionend` 讀值：無法讓網址變化（上一頁）回寫輸入框，不採用。

## R5. 網址 → 搜尋框的回寫（上一頁／下一頁）

- **決策**：`ProductSearchInput` 接收網址的 `q` 作為 prop。以 `lastQRef` 記住上次看到的 `q`；當 prop `q` 改變且與 `lastQRef` 不同時
  （例如使用者按上一頁），清除待送出的計時器，並把輸入框設為新的 `q`。使用者自己輸入造成的網址更新，`q` 會等於 trim 後的輸入，不覆蓋輸入框（保留尾端空白等打字中的狀態）。
- **理由**：FR-009／使用情境 3 驗收情境 3 要求上一頁後搜尋框與網址一致；同時不能在使用者打字時被網址回寫打斷。
- **考慮過的替代方案**：以 `key={q}` 重新掛載輸入框——每次送出搜尋都會重新掛載，游標與焦點會遺失，不採用。

## R6. 歷史紀錄：搜尋、分類與頁碼一律 push（FR-010）

- **決策**：`updateParams(changes)` 一律以 `setSearchParams(next)` 新增瀏覽紀錄。
  - 搜尋送出：`setSearchParams(next)`（push），同時刪除 `page`（回到第 1 頁，FR-007）。
  - 分類切換：`setSearchParams(next)`（push），同時刪除 `page`。
  - 翻頁：`setSearchParams(next)`（push）；翻頁後捲動到列表頂端。
- **理由**：搜尋只在 debounce 停頓後送出，中文更要選完字才送出（組字開始還會取消待送出的搜尋），實際留下半成品關鍵字的機會不高；一律 push 讓 `updateParams` 不需要 `replace` 參數，寫法更單純。
- **代價**：英文輸入或逐字選字時停頓超過 300ms，會留下打到一半的關鍵字紀錄，上一頁要多按幾次。
- **演變**：AI 原本讓搜尋用 replace（避免半成品關鍵字留在紀錄），分類與頁碼用 push；使用者指出選完字才會觸發搜尋，決定不需要 replace。

## R7. 載入與競態（FR-003、FR-008）

- **決策**：`ProductListPage` 的 effect 依 `q`、`category`、`page`、`reloadKey` 觸發；每次建立新的 `AbortController`，清除函式中 `abort()`。
  被取消的請求以 `AbortError` 結束並忽略，因此較晚回來的舊結果不會覆蓋新結果。
  - 狀態：`{ status: 'loading' | 'error' | 'ready', data: 上一次成功的結果 | null }`。
  - 載入中但已有舊資料：保留舊列表並降低不透明度、顯示「載入中…」，不清空（避免跳動）；第一次載入沒有資料時顯示載入中區塊。
  - 失敗：顯示「商品載入失敗」與「重試」按鈕，重試＝`reloadKey + 1`，以相同條件重新請求。
  - 載入 effect 一開始直接 `setListState` 設為 `loading`（使用者決定採直白寫法）。
  - **演變**：AI 原本沿用題 1 的寫法，以 `requestKey`（`q`、`category`、`page`、`reloadKey` 組成）比對推導載入狀態，好處是條件改變的同一次渲染就是載入中、不需在 effect 中同步 setState；
    使用者認為不夠直白，改為在 effect 開頭設 `loading`。代價：條件改變後的第一次渲染仍是舊狀態、多一次渲染，oxlint 回報 `react(set-state-in-effect)` 警告（非錯誤），使用者決定保留、不加註解。
- **理由**：`AbortController` 同時解決競態與卸載後更新（邊界情況：離開頁面時請求進行中）。
- **考慮過的替代方案**：以遞增序號忽略舊回應——可行，但請求不會真的停止；模擬 API 已支援 `signal`，用取消更直接。

## R8. 購物車（Q1:A、Q2:A）

- **決策**：
  - 模擬伺服器以 `Map<productId, qty>` 保存購物車；`POST /api/cart` 先檢查 `500`，再檢查商品存在、`qty` 為正整數，
    再檢查 `已加入數量 + qty > stock` → `409 { "message": "庫存不足" }`；否則累加並回 `200 { "cartCount": 所有數量總和 }`。
    請求格式依 API 規格，不另外驗證；找不到的商品視為庫存 0，回 `409`。
    **演變**：AI 原本對不合法的請求（JSON 錯誤、商品不存在、`qty` 非正整數）回 `400`；題目規格沒有 `400`，畫面也觸發不了，使用者決定拿掉。
  - 庫存不因加入購物車而減少（購物車不是下單），列表顯示的庫存為商品本身庫存。
  - `ProductListPage` 掛載時呼叫 `resetMockCart()`，並以 `cartCount = 0` 開始（Q2:A：每次進入頁面清空）。這是模擬專用的呼叫，與題 1 測試頁呼叫 `failNextSaveWith422` 同性質，寫在頁面並加註解。
  - 前端數量選擇用 `<select>`，選項 1～`stock`，因此無法選到 0、負數或超過庫存（SC-005）；`stock` 為 0 時不渲染選擇器，按鈕停用並顯示「缺貨」。
  - 重新載入後若已選數量大於新庫存，顯示時以 `Math.min(qty, stock)` 修正（邊界情況）。
  - 加入購物車請求不隨 `ProductCard` 卸載而取消：換頁時卡片卸載，但成功回應仍透過頁面傳入的 `onAdded(cartCount)` 更新購物車數量（邊界情況）。
  - 同一卡片以 `addingRef` 擋住同一瞬間的連續點擊（沿用題 1 以 ref 擋重複送出的做法），`adding` state 控制按鈕停用與「加入中…」。
- **理由**：Q1:A 要求累計判斷但前端不記錄每項已加入數量；`<select>` 天然限制範圍，比數字輸入框加夾值更不易出錯。
- **考慮過的替代方案**：數字輸入框（`type="number"` + `min`／`max`）——仍可手動輸入超出範圍的值，需要額外夾值與錯誤提示，不採用。

## R9. 模擬資料（FR-018）

- **決策**：手寫 57 筆商品（與題目範例 `total: 57` 一致），id `p001`～`p057`；分類 5 個：`3C`、`家電`、`服飾`、`食品`、`文具`，每類 11～12 筆。
  - 名稱為有意義的中文（例如「無線滑鼠」「藍牙耳機」「USB 隨身碟」），包含共用字以便測試搜尋（如多個名稱含「無線」「滑鼠」），並有含英文的名稱（如「USB」）以驗證不分大小寫。
  - 庫存：6 筆為 0（缺貨）、9 筆為 1～3（測庫存上限與 `409`），其餘 5～30。
  - 價格：新台幣整數 49～32900。
  - `p001` 為題目範例「無線滑鼠」，分類 `3C`、價格 590、庫存 3。
- **搜尋規則**：`name.toLowerCase().includes(q.trim().toLowerCase())`；`category` 為空時不篩選，非空時必須完全相同（不存在的分類自然得到空結果）。
- **分頁**：先篩選再依 id 排序，取 `(page - 1) * pageSize` 起 `pageSize` 筆；`total` 為篩選後總數。`page` 超出範圍時 `items` 為空但 `total` 照實回傳。

## R10. 空結果與超出範圍（FR-004）

- **決策**：`total === 0` → 「找不到符合條件的商品」，隱藏翻頁；`total > 0` 但 `items` 為空（頁碼超過）→ 「此頁沒有商品」與「回到第 1 頁」按鈕（push，刪除 `page`）。
- 網址中不存在的分類：分類下拉選單額外顯示一個停用的選項呈現該值（例如「未知分類：xyz」），使選單與網址一致，結果依 API 為空。

## R11. 顯示細節

- **價格**：`price.toLocaleString('zh-TW')` 前綴 `NT$`（例如 `NT$1,290`）。
- **加入回饋**：成功在卡片顯示「已加入購物車」綠字；`409` 顯示伺服器訊息紅字；其他錯誤顯示「加入失敗，請稍後再試」紅字。訊息在下一次操作（改數量或再次加入）時清除，不自動消失（避免使用者沒看到）。
- **購物車數量**：頁首右側顯示「購物車：N 件」，以 `aria-live="polite"` 讓輔助科技朗讀更新。
- **翻頁控制**：上一頁、所有頁碼按鈕（57 筆最多 5 頁，全部列出，不做省略號）、下一頁；目前頁碼以 `aria-current="page"` 標示並停用。
