# 實作計畫：限時搶購倒數（題 3）

**分支**：`main` | **日期**：2026-12-13 | **規格**：[spec.md](./spec.md)

**輸入**：功能規格 `/specs/003-flash-sale-countdown/spec.md`

**注意**：本文件由 `/spec-plan` 填寫。

## 摘要

新增限時搶購商品頁（`/flash-sale`）：頁面頂部固定顯示「限時搶購倒數 D 天 HH 時 mm 分 ss 秒」，倒數中呈現可點擊的「立即搶購」按鈕，
倒數結束後頂部改為「搶購活動已結束」，並改為呈現灰色不能點擊的按鈕。按下「立即搶購」時再判定一次時間，仍在時間內顯示「搶購成功」，
已超過則切換為結束狀態。取得資料失敗時隱藏頂部區塊、按鈕變灰。

時間以伺服器為準：進頁面取得 `{ endTime, serverTime }`（Unix 秒），同時記下瀏覽器的單調時鐘 `performance.now()`；
之後的「目前伺服器時間」= `serverTime + 經過的單調時間`，完全不讀使用者電腦的日期時間，因此電腦時間不準或中途被改都不影響倒數。
每秒以這個公式重新計算剩餘時間（不是每秒減 1），分頁在背景被節流後回來也會立即回到正確值。

模擬 API 沿用題 2 的做法：與 `fetch` 同介面、回傳 `Response` 的 `flashSaleMockFetch`，不加延遲與隨機錯誤；
頁面上的測試切換（40 天後／10 秒後／已結束／沒有活動／載入失敗）設定模擬情境後重新載入資料。詳細決策見 [research.md](./research.md)。

## 技術背景

**語言／版本**：TypeScript ~7.0（`tsconfig.app.json` 既有設定）、React 18.3

**主要相依套件**：React、React DOM、Tailwind CSS v3、react-router-dom v7（皆為既有，不新增套件）

**儲存**：無；模擬情境保存在模擬 API 模組的記憶體變數

**測試**：不撰寫自動化測試；以 [quickstart.md](./quickstart.md) 手動驗證

**目標平台**：現代桌面瀏覽器（支援 `fetch`、`Response`、`AbortController`、`performance.now()`）

**專案類型**：前端單頁應用程式（Vite）

**效能目標**：倒數每秒更新一次；倒數歸零後 1 秒內切換為結束狀態（SC-003）

**限制**：不新增套件；倒數不得以使用者電腦的日期時間為基準；模擬資料不加延遲與隨機錯誤

**規模／範圍**：1 個頁面、1 個 API 呼叫模組、1 個模擬 API 模組、首頁 1 個入口、README 更新

## 原則檢查

*關卡：必須在第 0 階段研究前通過。第 1 階段設計後再檢查一次。*

| 原則 | 檢查結果 | 說明 |
|------|----------|------|
| 一、沿用既有架構 | 通過 | 頁面放 `src/pages/`、API 呼叫放 `src/api/`、模擬放 `src/mocks/`，沿用題 2 的分層；路由沿用 `App.tsx` 的 `<Routes>`；模擬 API 沿用「與 `fetch` 同介面、回傳 `Response`、支援 `signal`」寫法；測試切換沿用題 1「測試 422」放在頁面上的做法。不新增目錄 |
| 二、程式碼品質 | 通過 | 不使用 `any`；回應依假設的格式以型別斷言取得，不另外驗證（沿用題 2 使用者決定）；`import type`；`npm run build`、`npm run lint` 列為 V001、V002 |
| 三、使用者體驗一致性 | 通過 | 只用 Tailwind 類別；「立即搶購」沿用 `rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500`；灰色按鈕用 `bg-slate-300 text-slate-500` 並 `disabled`；頂部固定區塊用 `fixed inset-x-0 top-0`；測試切換用外框樣式與搶購按鈕區分（FR-011a）；所有 `<button>` 指定 `type`；返回首頁用 `<Link>` |
| 四、效能要求 | 通過 | 狀態都在頁面元件；每秒只更新一個數字，不需 `useMemo`／`React.memo`；`setInterval` 與請求都在 effect 清除函式釋放；離開頁面時停止更新 |
| 五、不新增套件 | 通過 | 時間格式以自寫函式處理，不引入 dayjs 等套件；模擬以內建 `Response` 實作 |
| 六、語言規範 | 通過 | 文件與程式註解使用正體中文 |
| 七、手動驗證 | 通過 | 不產生測試檔；[quickstart.md](./quickstart.md) 以表格加勾選欄呈現，每個使用情境都有對應步驟 |

**設計後重新檢查**：完成 research、data-model、contracts、quickstart 後再次檢查，結果同上，沒有新增違反項目。

## 專案結構

### 文件（本功能）

```text
specs/003-flash-sale-countdown/
├── plan.md              # 本文件
├── research.md          # 第 0 階段：設計決策
├── data-model.md        # 第 1 階段：資料模型與畫面狀態
├── quickstart.md        # 第 1 階段：手動驗證表格
├── contracts/
│   └── ui-contract.md   # 第 1 階段：模擬 API、API 函式、頁面與路由契約
├── checklists/
│   └── requirements.md  # 規格品質檢查清單
└── tasks.md             # 第 2 階段（由 /spec-tasks 產生）
```

### 原始碼（儲存庫根目錄）

```text
README.md                             # 修改：啟動說明補上「限時搶購」入口
README3.md                            # 修改：補上如何啟動與檔案說明
src/
├── App.tsx                           # 修改：新增 /flash-sale 路由；首頁新增「限時搶購」按鈕
├── api/
│   └── flashSaleApi.ts               # 新增：FlashSale 型別、fetchFlashSale
├── pages/
│   └── FlashSalePage.tsx             # 新增：載入資料、倒數計算與顯示、兩顆按鈕、測試切換
└── mocks/
    └── flashSaleMockFetch.ts         # 新增：模擬搶購資料 API 與情境切換
```

**結構決策**：維持單一前端專案，沿用題 2 的 `api`／`mocks`／`pages` 分層。頁面只有倒數文案與兩顆按鈕，
不另外拆元件；倒數計算與時間格式是只在此頁使用的小函式，放在頁面檔案內（不匯出），不新增 hook。

## 複雜度追蹤

原則檢查沒有需要說明理由的違反項目。
