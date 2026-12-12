# 實作計畫：會員資料編輯元件（題 1 程式碼審查與改寫）

**分支**：`main` | **日期**：2026-12-12 | **規格**：[spec.md](./spec.md)

**輸入**：功能規格 `/specs/001-profile-edit-form/spec.md`

**注意**：本文件由 `/spec-plan` 填寫。

## 摘要

審查題目提供的 `ProfileForm` 元件，將審查意見分為「不修不能合併」與「建議修改」寫入 `README1.md`，
並改寫成可上線的版本：依 API 規格以 `PATCH` 送出 JSON、處理 `data` 包裝與 `phone: null`、處理 `422` 欄位錯誤與其他錯誤、
修正 state 直接修改與 `saving` 不會恢復等問題。前端不做欄位驗證（使用者決定）。

「離開後回來接續」以 `localStorage` 依 `userId` 保存草稿，每次修改立即寫入、儲存成功後刪除，回來時直接套用、不顯示提示。

驗證方面，建立與可上線版本程式碼相同、只把 `fetch` 換成同介面 `mockFetch` 的測試元件；以 react-router-dom 的路徑路由（`/profile-test`）切換首頁與測試頁，
測試頁提供「返回首頁」與「測試 422」按鈕。詳細決策見 [research.md](./research.md)。

## 技術背景

**語言／版本**：TypeScript ~7.0（`tsconfig.app.json` 既有設定）、React 18.3

**主要相依套件**：React、React DOM、Tailwind CSS v3（既有）；react-router-dom（新增，經人工核准，見「複雜度追蹤」）

**儲存**：瀏覽器 `localStorage`（草稿）；模擬伺服器資料保存在記憶體模組變數

**測試**：不撰寫自動化測試；以 [quickstart.md](./quickstart.md) 手動驗證

**目標平台**：現代桌面瀏覽器（支援 `fetch`、`Response`、`AbortController`、`localStorage`）

**專案類型**：前端單頁應用程式（Vite）

**效能目標**：輸入即時反應；每次按鍵寫入草稿不造成可察覺的延遲

**限制**：除已核准的 react-router-dom 外不新增套件；API 規格固定；測試元件與可上線版本只有資料來源不同

**規模／範圍**：1 個表單元件（含測試版本）、1 個測試頁、1 個模擬 API 模組、1 份審查文件

## 原則檢查

*關卡：必須在第 0 階段研究前通過。第 1 階段設計後再檢查一次。*

| 原則 | 檢查結果 | 說明 |
|------|----------|------|
| 一、沿用既有架構 | 通過（有例外，見「複雜度追蹤」） | 元件沿用 `App.tsx` 寫法：`function` 宣告、檔尾 `export default`、PascalCase `.tsx`、匯入保留副檔名。專案目前只有 `src/` 一層，需新增 `src/components/`、`src/pages/`、`src/mocks/` 三個目錄，用途見「專案結構」。測試元件與 `ProfileForm` 功能重複，屬例外 |
| 二、程式碼品質 | 通過 | 全部以 TypeScript 撰寫，不使用 `any`；型別匯入使用 `import type`；`npm run build` 與 `npm run lint` 列為驗證步驟 V001、V002 |
| 三、使用者體驗一致性 | 通過（`ProfileForm` 依使用者要求不加樣式，見 FR-027） | 只用 Tailwind 類別；按鈕沿用 `rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500`；背景與文字沿用 `slate`；所有 `<button>` 指定 `type`；欄位使用 `<label>`；以 react-router-dom 的 `<Link>` 做頁面連結。成功與錯誤訊息使用 Tailwind 預設的 `green`／`red` 文字色，未使用任意值 |
| 四、效能要求 | 通過 | 狀態放在表單元件內；不使用 `useMemo`／`useCallback`（無昂貴計算）；`useEffect` 中的請求以 `AbortController` 清除；頁面切換交由 react-router-dom 處理 |
| 五、不新增套件 | 通過（有核准的例外，見「複雜度追蹤」） | 新增 react-router-dom 處理頁面路由，理由已列於「複雜度追蹤」並經使用者於 2026-12-12 核准；模擬仍以內建 `Response` 實作，不引入 MSW 等套件 |
| 六、語言規範 | 通過 | 本計畫與所有設計文件使用正體中文；程式註解使用正體中文 |
| 七、手動驗證 | 通過 | 不產生測試檔案；[quickstart.md](./quickstart.md) 以表格加勾選欄呈現 |

**設計後重新檢查**：完成 research、data-model、contracts、quickstart 後再次檢查，結果同上，沒有新增違反項目。

## 專案結構

### 文件（本功能）

```text
specs/001-profile-edit-form/
├── plan.md              # 本文件
├── research.md          # 第 0 階段：設計決策與審查意見要點
├── data-model.md        # 第 1 階段：資料模型與畫面狀態
├── quickstart.md        # 第 1 階段：手動驗證表格
├── contracts/
│   └── ui-contract.md   # 第 1 階段：API、元件、模擬 API、路由契約
├── checklists/
│   └── requirements.md  # 規格品質檢查清單
└── tasks.md             # 第 2 階段（由 /spec-tasks 產生）
```

### 原始碼（儲存庫根目錄）

```text
README1.md                          # 新增：題 1 審查意見（兩類）與改寫說明
src/
├── App.tsx                         # 修改：以 BrowserRouter／Routes 切換首頁與測試頁；首頁新增「會員資料編輯測試」按鈕
├── main.tsx                        # 不變
├── index.css                       # 不變
├── components/                     # 新增目錄：可重用的 UI 元件
│   ├── ProfileForm.tsx             # 新增：可上線版本（使用 fetch）
│   └── ProfileFormTest.tsx         # 新增：測試版本（使用 mockFetch，其餘與 ProfileForm 相同）
├── pages/                          # 新增目錄：以路由切換的頁面元件
│   └── ProfileFormTestPage.tsx     # 新增：測試頁（返回首頁、測試 422 按鈕、ProfileFormTest）
└── mocks/                          # 新增目錄：模擬 API
    └── mockFetch.ts                # 新增：mockFetch、failNextSaveWith422
```

**結構決策**：維持單一前端專案。目錄名稱採小寫複數英文（`components`、`pages`、`mocks`），檔名沿用既有 PascalCase 元件命名；
非元件模組（`mockFetch.ts`）使用 camelCase。首頁沿用 `App.tsx` 既有內容，只加入按鈕，不移除既有計數按鈕。

## 複雜度追蹤

| 違反項目 | 為什麼需要 | 為何不採用更簡單的替代方案 |
|-----------|------------|-------------------------------------|
| `ProfileFormTest` 與 `ProfileForm` 功能重複（原則一：不得另寫功能重複的元件） | 使用者明確要求建立「只把 API 改成 mock data、其餘程式碼一樣」的獨立測試元件；兩者並排可讓審查者直接比對 | 以 props 注入 API 函式、只保留一個元件較符合重用原則，但不符合使用者要求；以 `mockFetch` 與 `fetch` 同介面，把邏輯差異壓到最少（見 research R1）；樣式差異為使用者要求（FR-027） |
| 新增套件 react-router-dom（原則五：不得引入新的第三方套件） | 需求：首頁跳轉測試頁以 React 生態的方式撰寫（`<Link>`／`<Routes>`），取代手寫的 `<a>` + `onClick` + `history.pushState` + `popstate` 監聽。無法以既有工具達成的原因：React 本身沒有內建路由與 `<Link>` 元件。對打包大小的影響：實測 gzip 後主程式由 47.97KB 增為 61.27KB，約增加 13KB（v7.18.7）。使用者已於 2026-12-12 核准加入 | 替代方案：手寫 History API（原本的實作，可行但需自行處理連結攔截與上一頁事件）；以 `<button>` 搭配 `navigate`（語意上不是連結，不能在新分頁開啟）。使用者選擇引入套件 |
| 新增 `src/components/`、`src/pages/`、`src/mocks/` 三個目錄 | 專案目前只有 `src/` 一層，新元件、頁面與模擬模組需有明確位置 | 全部放在 `src/` 根目錄會混雜進入點、頁面與模擬程式，不利後續題 2、題 3 擴充 |
