// 商品列表頁呼叫 API 的型別化函式；元件只透過這裡取得資料
import { productMockFetch } from '../mocks/productMockFetch.ts'

// 題目沒有分類 API，分類清單固定；模擬資料也引用這份清單
export const PRODUCT_CATEGORIES = ['3C', '家電', '服飾', '食品', '文具'] as const

export const PAGE_SIZE = 12

export type Product = {
  id: string
  name: string
  category: string
  price: number
  stock: number
}

export type ProductListResult = {
  items: Product[]
  total: number
}

export type ProductQuery = {
  q: string
  category: string
  page: number
}

export type AddToCartResult =
  | { ok: true; cartCount: number }
  | { ok: false; kind: 'stock'; message: string }
  | { ok: false; kind: 'error' }

// 目前以模擬 API 回應；改接真實 API 時把 productMockFetch 換成 fetch 即可
const request = productMockFetch

export async function fetchProducts(query: ProductQuery, signal: AbortSignal): Promise<ProductListResult> {
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  if (query.category) params.set('category', query.category)
  params.set('page', String(query.page))
  params.set('pageSize', String(PAGE_SIZE))

  const res = await request(`/api/products?${params.toString()}`, { signal })
  if (!res.ok) throw new Error(`商品載入失敗：${res.status}`)

  // 回應格式依 API 規格，不另外驗證
  return (await res.json()) as ProductListResult
}

export async function addToCart(productId: string, qty: number): Promise<AddToCartResult> {
  try {
    const res = await request('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, qty }),
    })
    // 回應格式依 API 規格，不另外驗證
    if (res.ok) {
      const json = (await res.json()) as { cartCount: number }
      return { ok: true, cartCount: json.cartCount }
    }
    if (res.status === 409) {
      const json = (await res.json()) as { message: string }
      return { ok: false, kind: 'stock', message: json.message }
    }
    return { ok: false, kind: 'error' }
  } catch {
    return { ok: false, kind: 'error' }
  }
}
