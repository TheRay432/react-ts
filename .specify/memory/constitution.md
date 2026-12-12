<!--
同步影響報告
- 版本變更：（無）→ 1.0.0（首次制定）
- 修改的原則：無（首次建立）
- 新增的原則：
  一、沿用既有架構
  二、程式碼品質
  三、使用者體驗一致性
  四、效能要求
  五、不新增套件
  六、語言規範
  七、手動驗證（不撰寫自動化測試）
- 新增的段落：技術棧與既有慣例、開發流程與品質關卡、治理
- 移除的段落：無
- 範本對應：範本預設 5 條原則，依使用者要求擴充為 7 條，標題層級維持不變
- 後續 TODO：無
-->

# react18-ts-tailwind 專案原則

## 核心原則

### 一、沿用既有架構

- 新功能必須遵循「技術棧與既有慣例」段落所列的目錄結構、分層方式與命名慣例。
- 實作前必須先檢視既有元件與模組；能重用既有元件時，必須重用，不得另寫功能重複的元件。
- 新程式碼必須參考既有模組的寫法（函式元件宣告方式、匯入方式、Tailwind 類別寫法、程式碼風格）。
- 若既有元件確實無法滿足需求而必須設計新元件，必須在 plan 中說明無法重用的理由；
  新元件仍須遵循既有的目錄結構與命名慣例。
- 需要新增目錄（例如目前尚不存在的元件資料夾）時，必須在 plan 中列出目錄名稱與用途，
  命名風格須與既有慣例一致。

理由：專案規模小、結構單純，維持單一寫法可降低閱讀與維護成本，避免同一功能出現多種實作。

### 二、程式碼品質

- `npm run build`（`tsc -b && vite build`）必須無錯誤通過；`npm run lint`（oxlint）不得有錯誤。
- 必須遵守 `tsconfig.app.json` 既有的檢查設定（`noUnusedLocals`、`noUnusedParameters`、
  `noFallthroughCasesInSwitch`、`erasableSyntaxOnly`、`verbatimModuleSyntax`），不得為了通過檢查而放寬設定。
- 不得使用 `any`、`@ts-ignore`、`@ts-expect-error` 規避型別檢查；非空斷言 `!` 僅限
  確定存在的 DOM 節點（如 `main.tsx` 取得 `#root`）。
- 僅匯入型別時必須使用 `import type`（`verbatimModuleSyntax` 要求）。
- 必須遵守 React Hooks 規則（`react/rules-of-hooks`）；元件檔案只匯出元件（`react/only-export-components`）。
- 不得留下未使用的程式碼、註解掉的程式碼或除錯用 `console.log`。
- 遵循簡單優先：只實作需求要求的功能，不為假想需求預先加入抽象層或設定選項。

理由：以既有工具鏈（TypeScript、oxlint）作為可自動檢查的品質關卡，確保每次變更都可被客觀驗證。

### 三、使用者體驗一致性

- 樣式必須使用 Tailwind CSS 工具類別（寫在 `className`）；不得使用 inline `style`，
  不得新增獨立 CSS 檔案；`src/index.css` 僅保留 Tailwind 指令，除非 plan 說明理由。
- 色彩、間距、圓角、字級必須沿用既有設計語彙：中性色使用 `slate` 系列（背景 `bg-slate-50`、
  文字 `text-slate-800`），主要動作色使用 `indigo`（`bg-indigo-600`，hover 為 `bg-indigo-500`），
  按鈕使用 `rounded-lg`、`px-5 py-2`、`font-medium`。需要新的設計值時，優先在
  `tailwind.config.js` 的 `theme.extend` 中統一定義，不得在各處寫任意值（如 `bg-[#123456]`）。
- 相同用途的介面元素（按鈕、標題、表單欄位等）在各畫面必須外觀與互動一致。
- 互動元素必須有 hover 狀態；`<button>` 必須明確指定 `type`。
- 必須使用語意化 HTML（`main`、`h1`、`button` 等），不得以 `div` 取代可互動元素。

理由：統一的視覺語彙與互動行為讓使用者在各畫面有一致的預期，並減少樣式分歧。

### 四、效能要求

- 首次載入只能包含必要程式碼；非首頁必要的大型畫面建議以 React 內建的 `React.lazy` 與 `Suspense` 延遲載入。
- 狀態必須放在最接近使用處的元件，避免因狀態上提過度而造成大範圍重新渲染。
- `useMemo`、`useCallback`、`React.memo` 僅在確認有效能問題（例如昂貴計算或大型清單）時使用，
  並須在程式註解說明原因；不得無理由全面套用。
- 清單渲染必須提供穩定且唯一的 `key`，不得使用陣列索引作為會重新排序之清單的 `key`。
- `useEffect` 中建立的訂閱、計時器、事件監聽必須在清除函式中釋放。
- 新增圖片等靜態資源時，必須控制檔案大小並優先使用 SVG 或適當壓縮的格式。

理由：React 18 未啟用 React Compiler，渲染效能取決於撰寫方式；以明確規則避免常見效能問題。

### 五、不新增套件

- 不得引入任何新的第三方套件（含 `dependencies` 與 `devDependencies`）。
- 必須優先使用專案既有套件（React、React DOM、Tailwind CSS 等）與語言、瀏覽器內建功能。
- 若確有必要新增套件，必須在 plan 中說明理由（需求、無法以既有工具達成的原因、替代方案比較、
  對打包大小的影響），經人工審核核准後才可加入。

理由：控制相依數量可降低打包大小、安全風險與維護負擔。

### 六、語言規範

- 所有規格文件（spec、plan、tasks、checklist、quickstart、data-model 等）的標題、章節名稱與內文，
  以及程式註解，一律使用正體中文；即使範本為英文也必須翻譯。
- 以下維持原樣不翻譯：程式碼中的變數、函式、類別與檔案命名、檔案路徑、任務編號（如 T001）、
  標記（如 [P]、[US1]）與優先級（如 P1）。

理由：統一文件語言便於團隊閱讀與審查；識別字與編號維持原樣，確保與程式碼及工具相容。

### 七、手動驗證（不撰寫自動化測試）

- 本專案目前不撰寫自動化測試：不得產生測試任務，不得新增測試檔案或測試框架。
- 功能驗證一律以 `quickstart.md` 的手動驗證步驟進行。
- `quickstart.md` 的驗證步驟必須以表格呈現，並搭配勾選欄位，例如：

  | 完成 | 編號 | 驗證步驟 | 預期結果 |
  |------|------|----------|----------|
  | [ ] | V001 | 執行 `npm run dev` 並開啟首頁 | 頁面正常顯示，無主控台錯誤 |

- 每個使用者故事至少要有一列對應的驗證步驟；預期結果必須具體、可觀察。

理由：專案目前規模小，以結構化的手動驗證清單即可確認功能，避免為測試引入額外套件。

## 技術棧與既有慣例

**技術棧**（以 `package.json` 為準）：

- 框架：React 18（`react`、`react-dom` ^18.3.1），以 `StrictMode` 掛載
- 語言：TypeScript（~7.0），`jsx: react-jsx`，`moduleResolution: bundler`
- 建置工具：Vite（^8.4）+ `@vitejs/plugin-react`
- 樣式：Tailwind CSS v3（^3.4）+ PostCSS + Autoprefixer
- 程式碼檢查：oxlint（plugins：react、typescript、oxc）
- 指令：`npm run dev`、`npm run build`、`npm run lint`、`npm run preview`

**目錄結構與分層**：

- `index.html`：HTML 進入點，載入 `/src/main.tsx`
- `src/main.tsx`：應用程式進入點，僅負責匯入全域樣式並以 `createRoot` 掛載 `App`
- `src/App.tsx`：根元件，負責頁面組成
- `src/index.css`：全域樣式，僅含 Tailwind 指令
- `public/`：不經打包的靜態資源
- 設定檔位於專案根目錄（`vite.config.ts`、`tailwind.config.js`、`postcss.config.js`、`tsconfig*.json`、`.oxlintrc.json`）

**命名與寫法慣例**：

- 元件檔案使用 PascalCase 並以 `.tsx` 為副檔名（如 `App.tsx`），檔名與元件名稱相同
- 元件以 `function` 宣告後於檔尾 `export default`
- 變數與函式使用 camelCase；狀態使用 `const [count, setCount] = useState(...)` 形式，
  更新時使用函式型更新（`setCount((c) => c + 1)`）
- 匯入本地 TypeScript 檔案時保留副檔名（如 `import App from './App.tsx'`）
- 程式碼風格：單引號、不加分號、兩格縮排、多行參數保留尾端逗號

## 開發流程與品質關卡

- 每個功能依序經過 spec → plan → tasks → 實作 → 手動驗證。
- plan 必須包含「原則檢查」，逐條確認符合本原則；任何例外（新元件、新目錄、新套件、
  額外 CSS）都必須列出理由。
- 合併前必須確認：`npm run build` 通過、`npm run lint` 無錯誤、`quickstart.md` 驗證表格全部勾選完成。
- 審查變更時，每一行變更都必須能追溯到需求；不得夾帶無關的重構或格式調整。

## 治理

- 本原則優先於其他開發慣例；規格、計畫與實作與本原則衝突時，以本原則為準。
- 修訂程序：修訂必須以書面說明變更內容與理由，經人工審核後更新本檔，並同步檢查
  spec、plan、tasks 等範本與既有文件是否需要調整。
- 版本政策採語意化版本：
  - MAJOR：移除原則或以不相容方式重新定義原則
  - MINOR：新增原則或段落，或大幅擴充指引
  - PATCH：釐清、措辭與錯字修正等非語意變更
- 合規審查：每份 plan 的原則檢查與每次程式碼審查都必須確認符合本原則；
  違反時必須修正，或在 plan 中說明理由並取得人工核准。

**版本**：1.0.0 | **制定日期**：2026-12-12 | **最後修訂**：2026-12-12
