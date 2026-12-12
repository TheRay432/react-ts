# 介面契約：會員資料編輯元件（題 1）

**功能**：[spec.md](../spec.md) | **資料模型**：[data-model.md](../data-model.md)

## 1. 外部 API（題目規格，固定不變）

| 動作 | 方法與路徑 | 請求 | 成功回應 | 失敗回應 |
|------|------------|------|----------|----------|
| 取得會員資料 | `GET /api/users/{userId}` | 無 | `200 { "data": UserProfile }` | 非 2xx 視為載入失敗 |
| 更新會員資料 | `PATCH /api/users/{userId}` | 標頭 `Content-Type: application/json`；內容 `UserProfile` | `200 { "data": UserProfile }` | `422 { "errors": { 欄位: 訊息 } }`；其他非 2xx 視為儲存失敗 |

## 2. 元件

### `ProfileForm`（`src/components/ProfileForm.tsx`，可上線版本）

| 項目 | 內容 |
|------|------|
| 匯出 | `export default ProfileForm` |
| Props | `{ userId: string }` |
| 資料來源 | 瀏覽器內建 `fetch` |

### `ProfileFormTest`（`src/components/ProfileFormTest.tsx`，測試版本）

| 項目 | 內容 |
|------|------|
| 匯出 | `export default ProfileFormTest` |
| Props | `{ userId: string }` |
| 資料來源 | `mockFetch`（`src/mocks/mockFetch.ts`） |
| 與 `ProfileForm` 的差異 | 只有：匯入 `mockFetch` 一行、元件名稱、`fetch(` → `mockFetch(`，以及樣式（`ProfileFormTest` 有 Tailwind 類別，`ProfileForm` 沒有） |

## 3. 模擬 API（`src/mocks/mockFetch.ts`）

| 匯出 | 簽章 | 行為 |
|------|------|------|
| `mockFetch` | `(url: string, init?: RequestInit) => Promise<Response>` | 延遲約 600ms；依第 1 節規格回應；支援 `init.signal` 取消（以 `AbortError` 拒絕） |
| `failNextSaveWith422` | `() => void` | 下一次 `PATCH` 回傳 `422 { "errors": { "phone": "手機格式錯誤" } }`，之後自動恢復 |

模擬資料初始值：`{ "name": "王小明", "phone": null, "email": "ming@example.com" }`；保存在模組變數，重新整理後重置。

## 4. 頁面路由（react-router-dom）

| 路徑 | 頁面 | 內容 |
|------|------|------|
| `/` 或其他 | 首頁（`App.tsx`） | 「會員資料編輯測試」`<Link to="/profile-test">` |
| `/profile-test` | `ProfileFormTestPage`（`src/pages/ProfileFormTestPage.tsx`），無 props | 「返回首頁」`<Link to="/">`、「測試 422」按鈕、`<ProfileFormTest userId="u001" />` |
