import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Pagination from '../components/Pagination.tsx'
import ProductCard from '../components/ProductCard.tsx'
import ProductSearchInput from '../components/ProductSearchInput.tsx'
import { PAGE_SIZE, PRODUCT_CATEGORIES, fetchProducts } from '../api/productApi.ts'
import type { ProductListResult, ProductQuery } from '../api/productApi.ts'
import { resetMockCart } from '../mocks/productMockFetch.ts'

type ListStatus = 'loading' | 'error' | 'ready'

// data 保留上一次成功的結果，載入中與失敗時仍可淡化顯示
type ListState = {
  status: ListStatus
  data: ProductListResult | null
}

const KNOWN_CATEGORIES: readonly string[] = PRODUCT_CATEGORIES

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

// 網址是列表條件的唯一來源；無效頁碼視為第 1 頁
function parseQuery(params: URLSearchParams): ProductQuery {
  const rawPage = params.get('page') ?? ''
  return {
    q: (params.get('q') ?? '').trim(),
    category: params.get('category') ?? '',
    page: /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1,
  }
}

function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { q, category, page } = parseQuery(searchParams)
  const [listState, setListState] = useState<ListState>({ status: 'loading', data: null })
  const [reloadKey, setReloadKey] = useState(0)
  const [cartCount, setCartCount] = useState(0)
  const listTopRef = useRef<HTMLDivElement>(null)

  const { status, data } = listState

  // 模擬專用：每次進入頁面清空模擬購物車，與 cartCount 從 0 開始一致（題目沒有查詢購物車的 API）
  useEffect(() => {
    resetMockCart()
  }, [])

  // 條件改變或重試時重新載入；取消前一個請求，確保畫面只顯示最新條件的結果
  useEffect(() => {
    const controller = new AbortController()
    setListState((prev) => ({ status: 'loading', data: prev.data }))

    // useEffect 的回呼不能是 async，因此在內部定義 async 函式再呼叫
    const loadProducts = async () => {
      try {
        const result = await fetchProducts({ q, category, page }, controller.signal)
        setListState({ status: 'ready', data: result })
      } catch (error) {
        if (isAbortError(error)) return
        // 失敗時保留上一次成功的資料，只標記錯誤
        setListState((prev) => ({ status: 'error', data: prev.data }))
      }
    }

    loadProducts()

    return () => controller.abort()
  }, [q, category, page, reloadKey])

  // 預設值一律從網址移除；每次更新都新增一筆瀏覽紀錄，可用上一頁返回
  const updateParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || (key === 'page' && value === '1')) {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setSearchParams(next)
  }

  const handleSearch = (nextQ: string) => {
    updateParams({ q: nextQ, page: '' })
  }

  const handleCategoryChange = (e: ChangeEvent<HTMLSelectElement>) => {
    updateParams({ category: e.target.value, page: '' })
  }

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: String(nextPage) })
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const isUnknownCategory = category !== '' && !KNOWN_CATEGORIES.includes(category)
  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0

  const renderList = () => {
    if (status === 'error') {
      return (
        <div className="flex flex-col items-center gap-3 py-12">
          <p className="text-red-600">商品載入失敗</p>
          <button
            type="button"
            className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            重試
          </button>
        </div>
      )
    }

    if (!data) {
      return <p className="py-12 text-center text-slate-500">載入中…</p>
    }

    const isLoading = status === 'loading'

    return (
      <div className="flex flex-col gap-6">
        {isLoading && <p className="text-center text-sm text-slate-500">載入中…</p>}
        <div className={isLoading ? 'opacity-50 transition-opacity' : 'transition-opacity'} aria-busy={isLoading}>
          {data.total === 0 ? (
            <p className="py-12 text-center text-slate-500">找不到符合條件的商品</p>
          ) : data.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12">
              <p className="text-slate-500">此頁沒有商品</p>
              <button
                type="button"
                className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
                onClick={() => updateParams({ page: '' })}
              >
                回到第 1 頁
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.items.map((product) => (
                <ProductCard key={product.id} product={product} onAdded={setCartCount} />
              ))}
            </div>
          )}
        </div>
        {data.total > 0 && data.items.length > 0 && (
          <Pagination page={page} totalPages={totalPages} onChange={handlePageChange} />
        )}
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold">商品列表</h1>
            <Link to="/" className="font-medium text-indigo-600 hover:text-indigo-500">
              返回首頁
            </Link>
          </div>
          <p className="rounded-lg bg-white px-4 py-2 font-medium shadow-sm" aria-live="polite">
            購物車：{cartCount} 件
          </p>
        </header>
        <div ref={listTopRef} className="flex scroll-mt-4 flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <ProductSearchInput q={q} onSearch={handleSearch} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="product-category" className="text-sm font-medium text-slate-600">
              分類
            </label>
            <select
              id="product-category"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              value={category}
              onChange={handleCategoryChange}
            >
              <option value="">全部</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              {isUnknownCategory && (
                <option value={category} disabled>
                  未知分類：{category}
                </option>
              )}
            </select>
          </div>
        </div>
        {renderList()}
      </div>
    </main>
  )
}

export default ProductListPage
