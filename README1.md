# 題 1｜程式碼審查：會員資料編輯元件

## 原始程式碼

```jsx
import { useState, useEffect } from "react";

export default function ProfileForm({ userId }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/users/" + userId)
      .then((res) => res.json())
      .then((data) => setForm(data));
  }, []);

  useEffect(() => {
    setInterval(() => {
      localStorage.setItem("profile-draft", JSON.stringify(form));
    }, 5000);
  }, []);

  const handleChange = (e) => {
    form[e.target.name] = e.target.value;
    setForm(form);
  };

  const handleSubmit = () => {
    setSaving(true);
    fetch("/api/users/" + userId, {
      method: "POST",
      body: JSON.stringify(form),
    }).then(() => {
      alert("儲存成功");
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" value={form.name} onChange={handleChange} />
      <input name="phone" value={form.phone} onChange={handleChange} />
      <input name="email" value={form.email} onChange={handleChange} />
      <button disabled={saving}>儲存</button>
    </form>
  );
}
```

## 審查意見

### 不修不能合併

#### 1. 取得資料時沒有取出 `data`

- **原始程式**：`.then((data) => setForm(data))`
- **問題**：API 回應格式為 `{ "data": { name, phone, email } }`，這裡把整個回應物件放進表單。
- **影響**：`form.name`、`form.phone`、`form.email` 都是 `undefined`，畫面空白，React 會出現「受控元件變成非受控元件」的警告。
- **修正方向**：取 `json.data` 再填入表單。

#### 2. 沒有處理 `phone` 為 `null`

- **原始程式**：`<input name="phone" value={form.phone} ... />`、`body: JSON.stringify(form)`
- **問題**：規格中 `phone` 未填時為 `null`，直接放進輸入框 `value`。React 不建議 `value` 為 `null`：會把它當成非受控輸入框，TypeScript 型別也不接受 `null`。送出時也沒有把空白的手機轉回 `null`。
- **影響**：React 出現 `value` 為 `null` 的警告，之後有值時再出現「非受控變受控」警告，且畫面不一定跟著 state 更新；清空手機後送出的是 `""` 而不是規格要求的 `null`，可能被伺服器以格式錯誤拒絕。
- **修正方向**：載入時 `null` → `''`，送出時 `''` → `null`。

#### 3. 直接修改 state

- **原始程式**：`form[e.target.name] = e.target.value; setForm(form);`
- **問題**：修改原物件後以同一個參考呼叫 `setForm`。
- **影響**：React 比對參考相同，不會重新渲染，使用者輸入沒有反應。
- **修正方向**：建立新物件，例如 `{ ...form, [name]: value }`。

#### 4. 沒有阻止表單預設送出

- **原始程式**：`const handleSubmit = () => { ... }`
- **問題**：沒有呼叫 `e.preventDefault()`。
- **影響**：按下儲存會觸發瀏覽器原生送出、重新載入頁面，`fetch` 被中斷，資料可能沒有存到。
- **修正方向**：`handleSubmit` 開頭呼叫 `e.preventDefault()`。

#### 5. HTTP 方法與標頭不符合 API 規格

- **原始程式**：`method: "POST"`，沒有 `headers`
- **問題**：規格為 `PATCH`，且需帶 `Content-Type: application/json`。
- **影響**：伺服器可能回 404／405，或無法解析請求內容。
- **修正方向**：改用 `PATCH` 並加上 `Content-Type: application/json`。

#### 6. 沒有處理回應狀態與錯誤

- **原始程式**：`.then(() => { alert("儲存成功"); })`
- **問題**：不檢查 `res.ok`、不處理 `422`、沒有 `catch`。
- **影響**：`422`、`500` 或網路錯誤時也顯示「儲存成功」，使用者以為已儲存；`422` 的欄位錯誤訊息（例如「手機格式錯誤」）不會顯示。
- **修正方向**：依 `res.ok`、`res.status` 分別處理；`422` 時把 `errors` 顯示在對應欄位；其他錯誤顯示儲存失敗訊息。

#### 7. `saving` 永遠不會恢復

- **原始程式**：`setSaving(true)` 之後沒有任何 `setSaving(false)`
- **影響**：儲存一次後按鈕永久停用，不論成功或失敗都無法再次儲存。
- **修正方向**：請求結束（成功或失敗）後 `setSaving(false)`。

#### 8. 草稿機制無法滿足「離開後回來接續」的產品需求

- **原始程式**：`useEffect(() => { setInterval(() => { localStorage.setItem("profile-draft", JSON.stringify(form)); }, 5000); }, []);`
- **問題**：
  - `setInterval` 的閉包抓到第一次渲染的 `form`，永遠寫入初始值。
  - 沒有 `clearInterval`，元件卸載後計時器繼續執行；React 18 `StrictMode` 下還會建立兩個。
  - 每 5 秒才寫一次，離開前最後幾秒的輸入會遺失。
  - 從來沒有讀回草稿，回來時無法接續。
  - 鍵名固定為 `profile-draft`，不同會員共用；儲存成功後也沒有清除。
- **影響**：產品需求完全沒有達成，還造成計時器洩漏。
- **修正方向**：每次修改欄位時立即寫入；鍵名加上 `userId`；載入時若有草稿就以草稿接續；儲存成功後清除；不使用計時器。

#### 9. 沒有載入中與載入失敗的狀態

- **原始程式**：初始 `form` 為空字串，直接顯示表單
- **影響**：載入完成前使用者看到可編輯的空白表單，此時按儲存會以空值覆蓋會員資料；載入失敗時沒有任何提示。
- **修正方向**：載入中顯示載入狀態、不顯示表單；載入失敗顯示錯誤與重試。

### 建議修改

#### 1. 以頁面內訊息取代 `alert`

- **原始程式**：`alert("儲存成功")`
- **問題**：`alert` 會阻斷操作，也無法調整樣式。
- **修正方向**：在表單下方顯示成功或失敗訊息。

#### 2. 欄位缺少標籤與適當的輸入類型

- **原始程式**：`<input name="name" ... />` 等三個欄位
- **問題**：沒有 `<label>`，使用者與螢幕閱讀器都不知道欄位用途；沒有設定 `type` 與 `autocomplete`。
- **修正方向**：每個欄位加上 `<label>`；手機用 `type="tel"`、Email 用 `type="email"`，並設定 `autocomplete`；錯誤訊息以 `aria-describedby` 關聯欄位。

#### 3. 按鈕沒有明確指定 `type`

- **原始程式**：`<button disabled={saving}>儲存</button>`
- **修正方向**：明確寫 `type="submit"`，避免日後在表單中新增其他按鈕時誤觸送出。

#### 4. URL 以字串串接

- **原始程式**：`"/api/users/" + userId`
- **修正方向**：使用樣板字串，並以 `encodeURIComponent(userId)` 處理特殊字元。

#### 5. 草稿鍵名抽成常數

- **原始程式**：`"profile-draft"` 寫死在呼叫處
- **修正方向**：抽成常數，避免讀、寫、刪三處拼字不一致。

#### 6. `useEffect` 依賴缺少 `userId`，且沒有取消請求

- **原始程式**：`useEffect(() => { fetch("/api/users/" + userId) ... }, []);`
- **問題**：effect 用到 `userId` 卻沒有列入依賴；也沒有在清除函式中取消請求。
- **影響**：會員修改頁本身只載入一次、`userId` 不會變時，功能上沒有問題。但 `userId` 是 props，元件無法保證它不變；
  若在元件存活期間改變（例如路由 `/users/:userId/edit` 切換會員時沿用同一個元件），畫面會停在上一位會員的資料，此時儲存會寫到另一位會員，舊請求較晚回來時也可能覆蓋新資料。
- **修正方向**：依賴加入 `userId`，以 `AbortController` 在清除函式中取消請求；成本很低，也符合 React Hooks 的依賴規則。

## 改寫版本

- 可上線版本：[`src/components/ProfileForm.tsx`](src/components/ProfileForm.tsx)
- 測試版本：[`src/components/ProfileFormTest.tsx`](src/components/ProfileFormTest.tsx)，與可上線版本邏輯相同，只差在 `fetch` 換成模擬的 `mockFetch`（[`src/mocks/mockFetch.ts`](src/mocks/mockFetch.ts)），以及測試頁用的樣式
- 可上線版本與原始元件一樣不加樣式，方便比對兩者差異

重點：

- 依 API 規格以 `PATCH` 送出 JSON，處理 `data` 包裝與 `phone: null`。
- 前端不做欄位格式驗證，一律送出，以伺服器 `422` 回應為準，錯誤顯示在對應欄位下方。
- 草稿以 `profile-draft:{userId}` 存在 `localStorage`，每次修改立即寫入；回來時直接接續，不另外顯示提示；儲存成功後清除。
- 載入與儲存請求在元件卸載時取消；儲存中按鈕停用，結束後恢復。

## 如何驗證

1. `npm install`
2. `npm run dev`，開啟顯示的網址
3. 在首頁點「會員資料編輯測試」進入測試頁
4. 測試頁的「測試 422」按鈕會讓下一次儲存回傳 `422`
5. 完整的手動驗證步驟見 [`specs/001-profile-edit-form/quickstart.md`](specs/001-profile-edit-form/quickstart.md)

## AI 使用說明

### 1. 哪些部分有使用 AI、用的是什麼工具

全部使用 AI，工具為 Claude（Claude Code）。

### 2. AI 給的建議中，哪些採用、哪些修改或捨棄，以及原因

| 處理方式 | AI 的建議 | 我的決定 | 原因 |
|----------|-----------|----------|------|
| 捨棄 | 有草稿時顯示「已恢復上次未送出的內容」提示，並提供「捨棄草稿」按鈕 | 回來時直接接續草稿，不顯示提示與按鈕 | 需求只要「編輯到一半離開、回來能接續未送出內容」，提示與捨棄按鈕超出需求 |
| 捨棄 | 前端在送出前驗證欄位（手機 `09` 開頭共 10 碼、姓名與 Email 必填及格式） | 前端不擋，一律送出，以伺服器 `422` 回應為準 | 後端 API 會驗證 |
| 修改 | 模擬 API 以「特定手機號碼」觸發 `422` | 改為在測試頁放「測試 422」按鈕，按下後下一次儲存回傳 `422` | 方便測試 |
| 修改 | 以 URL hash（`#/profile-test`）切換首頁與測試頁 | 改為網址路徑 `/profile-test` | 路徑比較直觀 |
| 修改 | 在可上線版本 `ProfileForm` 加上 Tailwind 樣式 | 可上線版本與原始元件一樣不加樣式；測試版本 `ProfileFormTest` 保留樣式 | 方便比對原本的 ProfileForm 與新版 |
| 捨棄 | 建議修改「儲存成功後以伺服器回傳資料更新表單」 | 從審查意見中移除；改寫版本儲存成功後保留使用者輸入的內容 | 保持使用者輸入時的內容就可以 |
| 捨棄 | 審查意見將「缺少 TypeScript 型別」列為「不修不能合併」 | 從審查意見中移除；改寫版本因本專案使用 TypeScript 而加上型別 | 原始元件所在的專案可能不是 TypeScript，只是本專案使用 TypeScript |
| 修改 | 審查意見將「`useEffect` 依賴缺少 `userId`、沒有取消請求」列為「不修不能合併」 | 移到「建議修改」，並寫明 `userId` 可能改變時的風險；改寫版本仍保留依賴與取消請求 | 會員修改頁只載入一次，`userId` 不會變 |
| 捨棄 | 不新增套件，以 `<a>` + `onClick` + `history.pushState` 手寫頁面跳轉 | 加入 react-router-dom，使用 `<BrowserRouter>`、`<Routes>`、`<Link>` | 應該用 React 生態提供的方式，而不是手寫 `<a>` |

### 3. 有沒有 AI 給錯、被我發現並修正的地方

| AI 的說法 | 問題 | 修正 |
|-----------|------|------|
| 審查意見中寫「輸入框 `value` 不可為 `null`」 | 說得太絕對：React 允許 `value={null}`，不會報錯，只是會警告並把輸入框當成非受控（TypeScript 型別則不接受 `null`） | 改為「React 不建議 `value` 為 `null`」，並寫清楚實際影響；以 `''` 代表未填、送出時轉回 `null` 的做法不變 |
