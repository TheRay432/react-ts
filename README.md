# react18-ts-tailwind

## 如何啟動

### 環境需求

- Node.js：`^20.19.0` 或 `>=22.12.0`（Vite 8 的要求；開發時使用 v24.22.1）
- npm：隨 Node.js 安裝即可（開發時使用 11.19.1）

### 安裝

```bash
npm install
```

### 啟動開發伺服器

```bash
npm run dev
```

開啟終端機顯示的網址（預設 `http://localhost:5173/`），在首頁點：

- 「會員資料編輯測試」進入題 1 測試頁（`/profile-test`），說明見 [README1.md](./README1.md)
- 「商品列表」進入題 2 商品列表頁（`/products`），說明見 [README2.md](./README2.md)
- 「限時搶購」進入題 3 限時搶購頁（`/flash-sale`），說明見 [README3.md](./README3.md)

### 其他指令

| 指令 | 用途 |
|------|------|
| `npm run build` | 型別檢查並建置正式版本到 `dist/` |
| `npm run preview` | 在本機預覽建置結果 |
| `npm run lint` | 執行 oxlint 程式碼檢查 |
