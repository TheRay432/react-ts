// 模擬商品列表與購物車 API，呼叫方式與瀏覽器內建 fetch 相同，供 productApi 使用
import type { PRODUCT_CATEGORIES, Product } from '../api/productApi.ts'

type MockProduct = Product & { category: (typeof PRODUCT_CATEGORIES)[number] }

const MIN_DELAY_MS = 300
const MAX_DELAY_MS = 1500
const ERROR_RATE = 0.1
const DEFAULT_PAGE_SIZE = 12

// 57 筆模擬商品；庫存 0 共 6 筆、1～3 共 9 筆，用來驗證缺貨與庫存上限
const PRODUCTS: MockProduct[] = [
  { id: 'p001', name: '無線滑鼠', category: '3C', price: 590, stock: 3 },
  { id: 'p002', name: '電競有線滑鼠', category: '3C', price: 1290, stock: 12 },
  { id: 'p003', name: '無線鍵盤', category: '3C', price: 1490, stock: 8 },
  { id: 'p004', name: '機械式鍵盤', category: '3C', price: 3290, stock: 0 },
  { id: 'p005', name: '藍牙耳機', category: '3C', price: 2490, stock: 15 },
  { id: 'p006', name: '無線充電板', category: '3C', price: 890, stock: 2 },
  { id: 'p007', name: 'USB 隨身碟 64GB', category: '3C', price: 399, stock: 30 },
  { id: 'p008', name: 'USB-C 充電線', category: '3C', price: 290, stock: 25 },
  { id: 'p009', name: '行動電源', category: '3C', price: 990, stock: 10 },
  { id: 'p010', name: '27 吋螢幕', category: '3C', price: 7990, stock: 5 },
  { id: 'p011', name: '網路攝影機', category: '3C', price: 1690, stock: 1 },
  { id: 'p012', name: '滑鼠墊', category: '3C', price: 199, stock: 20 },
  { id: 'p013', name: '無線吸塵器', category: '家電', price: 8990, stock: 6 },
  { id: 'p014', name: '空氣清淨機', category: '家電', price: 6490, stock: 0 },
  { id: 'p015', name: '電風扇', category: '家電', price: 1290, stock: 18 },
  { id: 'p016', name: '除濕機', category: '家電', price: 7290, stock: 3 },
  { id: 'p017', name: '電熱水壺', category: '家電', price: 890, stock: 14 },
  { id: 'p018', name: '氣炸鍋', category: '家電', price: 2990, stock: 9 },
  { id: 'p019', name: '咖啡機', category: '家電', price: 5990, stock: 2 },
  { id: 'p020', name: '吹風機', category: '家電', price: 1590, stock: 11 },
  { id: 'p021', name: '電子鍋', category: '家電', price: 3490, stock: 7 },
  { id: 'p022', name: '掃地機器人', category: '家電', price: 12900, stock: 0 },
  { id: 'p023', name: '微波爐', category: '家電', price: 3290, stock: 5 },
  { id: 'p024', name: '冰箱', category: '家電', price: 32900, stock: 1 },
  { id: 'p025', name: '純棉 T 恤', category: '服飾', price: 390, stock: 30 },
  { id: 'p026', name: '牛仔褲', category: '服飾', price: 1290, stock: 16 },
  { id: 'p027', name: '連帽外套', category: '服飾', price: 1590, stock: 0 },
  { id: 'p028', name: '運動短褲', category: '服飾', price: 490, stock: 22 },
  { id: 'p029', name: '羊毛圍巾', category: '服飾', price: 690, stock: 6 },
  { id: 'p030', name: '棒球帽', category: '服飾', price: 450, stock: 13 },
  { id: 'p031', name: '休閒襯衫', category: '服飾', price: 890, stock: 9 },
  { id: 'p032', name: '羽絨外套', category: '服飾', price: 2990, stock: 4 },
  { id: 'p033', name: '運動襪三入', category: '服飾', price: 199, stock: 28 },
  { id: 'p034', name: '帆布鞋', category: '服飾', price: 1190, stock: 2 },
  { id: 'p035', name: '針織毛衣', category: '服飾', price: 990, stock: 8 },
  { id: 'p036', name: '高山烏龍茶', category: '食品', price: 450, stock: 20 },
  { id: 'p037', name: '綜合堅果', category: '食品', price: 350, stock: 17 },
  { id: 'p038', name: '黑巧克力', category: '食品', price: 120, stock: 0 },
  { id: 'p039', name: '鳳梨酥禮盒', category: '食品', price: 580, stock: 12 },
  { id: 'p040', name: '咖啡豆', category: '食品', price: 420, stock: 9 },
  { id: 'p041', name: '燕麥片', category: '食品', price: 180, stock: 25 },
  { id: 'p042', name: '蜂蜜', category: '食品', price: 380, stock: 1 },
  { id: 'p043', name: '牛肉乾', category: '食品', price: 260, stock: 14 },
  { id: 'p044', name: '手工餅乾', category: '食品', price: 220, stock: 6 },
  { id: 'p045', name: '氣泡水 24 入', category: '食品', price: 399, stock: 10 },
  { id: 'p046', name: '泡麵 5 入', category: '食品', price: 149, stock: 30 },
  { id: 'p047', name: '原子筆 10 入', category: '文具', price: 99, stock: 30 },
  { id: 'p048', name: '筆記本', category: '文具', price: 79, stock: 24 },
  { id: 'p049', name: '螢光筆組', category: '文具', price: 129, stock: 15 },
  { id: 'p050', name: '便利貼', category: '文具', price: 49, stock: 27 },
  { id: 'p051', name: '釘書機', category: '文具', price: 159, stock: 0 },
  { id: 'p052', name: '剪刀', category: '文具', price: 89, stock: 11 },
  { id: 'p053', name: '修正帶', category: '文具', price: 69, stock: 19 },
  { id: 'p054', name: '資料夾 5 入', category: '文具', price: 119, stock: 8 },
  { id: 'p055', name: '鋼筆', category: '文具', price: 1290, stock: 2 },
  { id: 'p056', name: '計算機', category: '文具', price: 399, stock: 7 },
  { id: 'p057', name: '桌上型筆筒', category: '文具', price: 259, stock: 5 },
]

// 模擬伺服器上的購物車：商品 id → 已加入數量；保存在記憶體中
const cart = new Map<string, number>()

export function resetMockCart() {
  cart.clear()
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function toPositiveInt(value: string | null, fallback: number) {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : fallback
}

function handleProducts(params: URLSearchParams) {
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const category = params.get('category') ?? ''
  const page = toPositiveInt(params.get('page'), 1)
  const pageSize = toPositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE)

  const matched = PRODUCTS.filter(
    (p) => (q === '' || p.name.toLowerCase().includes(q)) && (category === '' || p.category === category),
  ).sort((a, b) => a.id.localeCompare(b.id))

  const start = (page - 1) * pageSize
  return jsonResponse(200, { items: matched.slice(start, start + pageSize), total: matched.length })
}

function handleAddToCart(body: unknown) {
  // 請求格式依 API 規格，不另外驗證
  const { productId, qty } = JSON.parse(String(body)) as { productId: string; qty: number }
  // 找不到的商品視為庫存 0，一律回應庫存不足
  const stock = PRODUCTS.find((p) => p.id === productId)?.stock ?? 0

  // 以購物車中該商品的累計數量判斷庫存；加入購物車不扣庫存
  const inCart = cart.get(productId) ?? 0
  if (inCart + qty > stock) {
    return jsonResponse(409, { message: '庫存不足' })
  }
  cart.set(productId, inCart + qty)

  let cartCount = 0
  for (const n of cart.values()) cartCount += n
  return jsonResponse(200, { cartCount })
}

function handleRequest(url: string, init?: RequestInit) {
  // 約 10% 機率回傳 500；在任何商業邏輯之前判斷，因此不會改動購物車
  if (Math.random() < ERROR_RATE) {
    return jsonResponse(500, { message: '伺服器錯誤' })
  }

  const { pathname, searchParams } = new URL(url, 'http://mock')
  const method = (init?.method ?? 'GET').toUpperCase()

  if (pathname === '/api/products' && method === 'GET') {
    return handleProducts(searchParams)
  }
  if (pathname === '/api/cart' && method === 'POST') {
    return handleAddToCart(init?.body)
  }
  return jsonResponse(404, { message: 'Not Found' })
}

export function productMockFetch(url: string, init?: RequestInit): Promise<Response> {
  return new Promise((resolve, reject) => {
    const signal = init?.signal
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }

    const delay = MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS)
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort)
      resolve(handleRequest(url, init))
    }, delay)

    function handleAbort() {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }

    signal?.addEventListener('abort', handleAbort)
  })
}
