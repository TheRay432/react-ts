---

description: "會員資料編輯元件（題 1）實作任務清單"
---

# 任務：會員資料編輯元件（題 1 程式碼審查與改寫）

**輸入**：設計文件，位於 `/specs/001-profile-edit-form/`

**前置條件**：plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**測試**：依專案原則七，本專案不撰寫自動化測試，不產生測試任務；功能以 [quickstart.md](./quickstart.md) 手動驗證。

**組織方式**：任務依使用情境分組，讓每個情境都能獨立實作與驗證。

## 格式：`[ID] [P?] [Story] 說明`

- **[P]**：可平行執行（不同檔案、無相依）
- **[Story]**：此任務所屬的使用情境（US1～US4）
- 說明中包含確切的檔案路徑

## 路徑慣例

- 單一前端專案：儲存庫根目錄下的 `src/`；題 1 文件為根目錄的 `README1.md`
- 程式註解一律使用正體中文；樣式只用 Tailwind 類別；不新增任何套件

---

## 第 1 階段：環境設定（共用基礎設施）

**目的**：建立 plan.md 列出的新目錄

- [X] T001 建立 `src/components/`、`src/pages/`、`src/mocks/` 三個目錄（plan.md「專案結構」）

---

## 第 2 階段：基礎建設（阻擋性前置條件）

**目的**：建立手動驗證 US2、US3 所需的模擬 API、測試頁與頁面切換

**⚠️ 關鍵**：此階段完成前，US2、US3 無法在瀏覽器中驗證

- [X] T002 [P] 在 `src/mocks/mockFetch.ts` 實作模擬 API（contracts/ui-contract.md 第 3 節、research.md R6）：
  模組變數保存模擬資料，初始值與型別依 `data-model.md` 的 `UserProfile`（`UserProfile.phone` 初始為 `null`）；
  匯出 `mockFetch(url: string, init?: RequestInit): Promise<Response>`，以正規表示式比對 `/api/users/{userId}`，
  延遲 600ms 後回傳內建 `Response`（JSON 內容、`Content-Type: application/json`）：
  `GET` → `200 { data }`；`PATCH` → 解析 `init.body` 更新模擬資料後回傳 `200 { data }`；其他 → `404`；
  支援 `init.signal`：已取消或延遲期間取消時，清除計時器並以 `new DOMException('Aborted', 'AbortError')` 拒絕；
  匯出 `failNextSaveWith422()` 設定旗標，下一次 `PATCH` 回傳 `422 { "errors": { "phone": "手機格式錯誤" } }` 後自動清除旗標；
  模擬 API 不驗證任何欄位格式
- [X] T003 [P] 在 `src/pages/ProfileFormTestPage.tsx` 建立測試頁（contracts/ui-contract.md 第 4 節）：
  `<main>` 沿用 `App.tsx` 的 `bg-slate-50 text-slate-800` 版面；標題「會員資料編輯測試」；
  `<Link to="/">返回首頁</Link>`（react-router-dom）；`type="button"` 的「測試 422」按鈕（沿用 indigo 按鈕類別），點擊時呼叫 `failNextSaveWith422()`
  並以 state 顯示提示「已設定：下一次儲存將回傳 422」；預留放置表單的區塊（T010 放入 `ProfileFormTest`）
- [X] T004 安裝 react-router-dom（已核准，見 plan.md「複雜度追蹤」），修改 `src/App.tsx`（research.md R2）：
  以 `<BrowserRouter>` + `<Routes>` 定義 `/`（首頁）與 `/profile-test`（`<ProfileFormTestPage />`）；
  首頁加入 `<Link to="/profile-test">會員資料編輯測試</Link>`
  （沿用 `rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500`）；既有計數按鈕保留不動（依賴 T003）

**檢查點**：首頁可進入測試頁並返回；「測試 422」按鈕可點擊

---

## 第 3 階段：使用情境 1 - 審查意見分類（優先級：P1）🎯 MVP

**目標**：在 `README1.md` 交付分為兩類的書面審查意見

**獨立測試**：只閱讀 `README1.md`，即可確認兩類意見的分類，且每則意見都能對應到原始元件的程式片段（quickstart.md V050～V052）

- [X] T005 [P] [US1] 在根目錄建立 `README1.md`：
  附上題目提供的原始 `ProfileForm` 程式碼；依 research.md R9 撰寫「不修不能合併」（9 則）與「建議修改」（6 則），
  每則包含「原始程式片段、問題、影響、修正方向」四項（FR-002）；
  說明改寫版本位於 `src/components/ProfileForm.tsx`、測試版本位於 `src/components/ProfileFormTest.tsx`；
  說明前端不驗證欄位、以伺服器 `422` 為準；說明如何從首頁進入測試頁驗證，並連結 `specs/001-profile-edit-form/quickstart.md`

**檢查點**：審查意見可單獨閱讀與審查

---

## 第 4 階段：使用情境 2 - 可上線的會員資料編輯（優先級：P1）

**目標**：完成依 API 規格載入、編輯、儲存的 `ProfileForm`，並建立邏輯相同、只差在資料來源與樣式的 `ProfileFormTest`

**獨立測試**：在測試頁完成「載入 → 修改 → 儲存」，含 422、連點、載入中離開（quickstart.md V020～V030）

- [X] T006 [US2] 在 `src/components/ProfileForm.tsx` 建立元件骨架與載入流程：
  定義（不匯出）型別 `UserProfile`、`ProfileFormValues`、`FieldErrors`，欄位依 `data-model.md` 的同名實體；
  props 為 `{ userId: string }`；state：`form`、`status`（`'loading' | 'error' | 'ready'`）、`saving`、`fieldErrors`、
  `message`（成功或失敗訊息）、`reloadKey`（重試用）；
  載入 `useEffect` 依賴 `[userId, reloadKey]`，以 `AbortController` 呼叫
  `` fetch(`/api/users/${encodeURIComponent(userId)}`, { signal }) ``，清除函式中 `abort()`；
  `!res.ok` 或例外（非 `AbortError`）→ `status = 'error'`；成功時取 `json.data`，
  依 `data-model.md` 的 `UserProfile.phone` → `ProfileFormValues.phone` 轉換規則（`null` → `''`）填入 `form`；
  載入中顯示「載入中…」、失敗顯示「載入會員資料失敗」與 `type="button"` 的「重試」按鈕（遞增 `reloadKey`）
- [X] T007 [US2] 在 `src/components/ProfileForm.tsx` 實作編輯與儲存（research.md R4、R5、R7）：
  `handleChange` 以 `setForm((prev) => ({ ...prev, [name]: value }))` 不可變更新，並清除該欄位的 `fieldErrors` 與 `message`；
  `handleSubmit` 先 `preventDefault()`，`saveControllerRef.current` 存在（已有儲存進行中）時直接返回；不做任何前端欄位驗證（FR-007）；
  以存在 `useRef` 的 `AbortController` 送出 `PATCH`，標頭 `Content-Type: application/json`，
  內容依 `data-model.md` 的 `ProfileFormValues.phone` → `UserProfile.phone` 轉換（`''` → `null`）；
  另以 `useEffect` 清除函式在卸載時 `abort()` 儲存請求；
  `200` → 保留 `form` 不變、顯示「儲存成功」；
  `422` → 將 `errors` 中屬於 `data-model.md` 的 `FieldErrors.name`／`FieldErrors.phone`／`FieldErrors.email` 的訊息放入 `fieldErrors`，
  其餘欄位的錯誤改顯示一般失敗訊息；其他狀態或網路錯誤 → 顯示「儲存失敗，請稍後再試」；
  `AbortError` 一律忽略；非取消的情況在結束時 `setSaving(false)`
- [X] T008 [US2] 在 `src/components/ProfileForm.tsx` 完成表單畫面（research.md R8、原則三）：
  `<form noValidate onSubmit={handleSubmit}>`；三個欄位各有 `<label htmlFor>`，`id` 為 `profile-name`、`profile-phone`、`profile-email`；
  `type` 分別為 `text`、`tel`、`email`，`autoComplete` 分別為 `name`、`tel`、`email`；
  有錯誤時設 `aria-invalid` 與 `aria-describedby`，錯誤文字以 `text-red-600` 顯示在欄位下方；
  `<button type="submit" disabled={saving}>` 沿用 indigo 按鈕類別並加上停用樣式，儲存中顯示「儲存中…」；
  成功訊息 `text-green-600`、失敗訊息 `text-red-600`；不使用 `alert`
- [X] T009 [US2] 複製 `src/components/ProfileForm.tsx` 為 `src/components/ProfileFormTest.tsx`，只改三處（research.md R1）：
  新增 `import { mockFetch } from '../mocks/mockFetch.ts'`、元件名稱改為 `ProfileFormTest`、所有 `fetch(` 改為 `mockFetch(`
- [X] T010 [US2] 在 `src/pages/ProfileFormTestPage.tsx` 的預留區塊放入 `<ProfileFormTest userId="u001" />`

**檢查點**：測試頁可載入、編輯、儲存，422 與其他錯誤都有對應訊息

---

## 第 5 階段：使用情境 3 - 離開後回來接續未送出內容（優先級：P1）

**目標**：依會員保存草稿，回來時直接接續，儲存成功後清除

**獨立測試**：在測試頁修改後不儲存，重新整理或返回首頁再進入，欄位顯示未送出內容（quickstart.md V040～V047）

- [X] T011 [US3] 在 `src/components/ProfileForm.tsx` 加入草稿機制（research.md R3）：
  以常數 `DRAFT_KEY_PREFIX = 'profile-draft:'` 組鍵；在檔案內新增不匯出的 `readDraft(userId)`、`writeDraft(userId, values)`、`clearDraft(userId)`，
  讀寫皆以 `try/catch` 包住，讀取時依 `data-model.md` 的 `Draft` 有效條件（`ProfileFormValues.name`、`ProfileFormValues.phone`、`ProfileFormValues.email` 皆為字串）檢查，
  不符或失敗回傳 `null`；`handleChange` 以更新後的值呼叫 `writeDraft`（只在使用者修改時寫入，FR-019）；
  載入成功後若 `readDraft(userId)` 有值，以草稿取代伺服器資料填入 `form`，不顯示任何提示（FR-017）；
  儲存成功（`200`）時呼叫 `clearDraft(userId)`（FR-018）；移除原始元件的 `setInterval` 寫法，不使用計時器
- [X] T012 [US3] 將 T011 的變更同步到 `src/components/ProfileFormTest.tsx`，維持與 `ProfileForm.tsx` 只有 T009 所列三處差異（T016 之後另加樣式差異）

**檢查點**：重新整理、返回首頁再進入都能接續；儲存成功後草稿清除

---

## 第 6 階段：使用情境 4 - 從首頁進入測試頁驗證（優先級：P2）

**目標**：確認測試頁流程完整，且測試元件與可上線版本只有資料來源不同

**獨立測試**：從首頁進入測試頁、返回、測試 422（quickstart.md V003、V010～V013、V027）

- [X] T013 [US4] 以 `git diff --no-index src/components/ProfileForm.tsx src/components/ProfileFormTest.tsx` 比對兩檔，
  若有 T009 所列三處與樣式以外的差異，修正 `src/components/ProfileFormTest.tsx` 使其一致（FR-023）

**檢查點**：所有使用情境皆可獨立運作

---

## 第 7 階段：收尾與跨領域事項

**目的**：品質關卡與手動驗證

- [X] T014 執行 `npm run build` 與 `npm run lint`，修正 `src/` 中所有錯誤（不得放寬 `tsconfig.app.json` 或 `.oxlintrc.json`）
- [X] T016 [US2] 移除 `src/components/ProfileForm.tsx` 所有 `className`，與原始元件一樣不加樣式（FR-027）；`src/components/ProfileFormTest.tsx` 保留樣式不變
- [X] T015 依 `specs/001-profile-edit-form/quickstart.md` 逐列手動驗證，完成的列將 `[ ]` 改為 `[x]`；未通過的列回到對應任務修正

---

## 相依關係與執行順序

### 階段相依

- **環境設定（第 1 階段）**：無相依
- **基礎建設（第 2 階段）**：依賴 T001；阻擋 US2、US3 的瀏覽器驗證
- **US1（第 3 階段）**：只寫文件，不依賴其他階段，可隨時進行
- **US2（第 4 階段）**：依賴第 2 階段（T010 需要 T003 的測試頁）
- **US3（第 5 階段）**：依賴 US2（修改同一檔案 `ProfileForm.tsx`，並需同步 `ProfileFormTest.tsx`）
- **US4（第 6 階段）**：依賴 US2、US3 完成
- **收尾（第 7 階段）**：依賴所有使用情境完成

### 各使用情境內

- US2：T006 → T007 → T008（同一檔案，依序）→ T009 → T010
- US3：T011 → T012

### 平行機會

- T002、T003 可平行（不同檔案）
- T005（US1）與第 2、4、5 階段任一任務都可平行（只修改 `README1.md`）

---

## 平行範例

```bash
# 第 2 階段：
Task: "在 src/mocks/mockFetch.ts 實作模擬 API"
Task: "在 src/pages/ProfileFormTestPage.tsx 建立測試頁"

# US1 與 US2 同時進行：
Task: "在根目錄建立 README1.md 審查意見"
Task: "在 src/components/ProfileForm.tsx 建立元件骨架與載入流程"
```

US2、US3 皆集中在同一檔案，情境內沒有可平行的任務。

---

## 實作策略

### MVP 優先

1. 完成第 1、2 階段
2. 完成 US1（審查意見）與 US2（可上線版本）——題目第 1、2 小題
3. **停下來驗證**：quickstart.md V001～V030、V050～V052

### 漸進交付

1. 環境設定 + 基礎建設 → 測試頁可進入
2. US1 → 審查意見可閱讀
3. US2 → 載入／儲存可驗證
4. US3 → 草稿接續可驗證（完成產品需求）
5. US4 → 確認測試元件與可上線版本一致
6. 收尾 → 建置、lint、quickstart 全部勾選

---

## 備註

- 每完成一個任務或一組邏輯相關任務就提交一次（題目要求保留完整 commit 歷史）
- `ProfileForm.tsx` 的任何修改，都必須同步到 `ProfileFormTest.tsx`
- 不得使用 `any`、`@ts-ignore`；型別匯入使用 `import type`
