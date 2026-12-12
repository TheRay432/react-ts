import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import FlashSalePage from "./pages/FlashSalePage.tsx";
import ProductListPage from "./pages/ProductListPage.tsx";
import ProfileFormTestPage from "./pages/ProfileFormTestPage.tsx";

function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 text-slate-800">
      <div className="flex flex-wrap justify-center gap-4">
        <Link
          to="/profile-test"
          className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
        >
          會員資料編輯測試
        </Link>
        <Link
          to="/products"
          className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
        >
          商品列表
        </Link>
        <Link
          to="/flash-sale"
          className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
        >
          限時搶購
        </Link>
      </div>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/profile-test" element={<ProfileFormTestPage />} />
        <Route path="/products" element={<ProductListPage />} />
        <Route path="/flash-sale" element={<FlashSalePage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
