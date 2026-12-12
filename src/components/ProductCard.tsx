import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { addToCart } from '../api/productApi.ts'
import type { Product } from '../api/productApi.ts'

type ProductCardProps = {
  product: Product
  onAdded: (cartCount: number) => void
}

type Message = { type: 'success' | 'error'; text: string } | null

function ProductCard({ product, onAdded }: ProductCardProps) {
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  // 以 ref 擋住同一瞬間的連續點擊；state 要到下次渲染才更新
  const addingRef = useRef(false)

  const soldOut = product.stock <= 0
  // 重新載入後庫存可能變少，已選數量不得超過最新庫存
  const selectedQty = Math.min(qty, Math.max(product.stock, 1))
  const qtyId = `qty-${product.id}`

  const handleQtyChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setQty(Number(e.target.value))
    setMessage(null)
  }

  // 請求不隨卡片卸載取消：換頁後成功回應仍需更新購物車數量
  const handleAdd = async () => {
    if (addingRef.current || soldOut) return
    addingRef.current = true
    setAdding(true)
    setMessage(null)

    const result = await addToCart(product.id, selectedQty)
    if (result.ok) {
      onAdded(result.cartCount)
      setMessage({ type: 'success', text: '已加入購物車' })
    } else if (result.kind === 'stock') {
      setMessage({ type: 'error', text: result.message })
    } else {
      setMessage({ type: 'error', text: '加入失敗，請稍後再試' })
    }

    addingRef.current = false
    setAdding(false)
  }

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{product.name}</h2>
        <p className="text-sm text-slate-500">{product.category}</p>
      </div>
      <div className="flex items-baseline justify-between">
        <p className="text-lg font-bold">NT${product.price.toLocaleString('zh-TW')}</p>
        <p className={soldOut ? 'text-sm font-medium text-red-600' : 'text-sm text-slate-600'}>
          {soldOut ? '缺貨' : `庫存 ${product.stock}`}
        </p>
      </div>
      <div className="mt-auto flex items-center gap-2">
        {!soldOut && (
          <>
            <label htmlFor={qtyId} className="text-sm text-slate-600">
              數量
            </label>
            <select
              id={qtyId}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
              value={selectedQty}
              onChange={handleQtyChange}
            >
              {Array.from({ length: product.stock }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </>
        )}
        <button
          type="button"
          className="ml-auto rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:hover:bg-slate-300"
          disabled={soldOut || adding}
          onClick={handleAdd}
        >
          {soldOut ? '缺貨' : adding ? '加入中…' : '加入購物車'}
        </button>
      </div>
      {message && (
        <p className={message.type === 'success' ? 'text-sm text-green-600' : 'text-sm text-red-600'}>{message.text}</p>
      )}
    </article>
  )
}

export default ProductCard
