import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, CompositionEvent } from 'react'
import useDebounced from '../hooks/useDebounced.ts'

type ProductSearchInputProps = {
  q: string
  onSearch: (q: string) => void
}

const SEARCH_DELAY_MS = 300

function ProductSearchInput({ q, onSearch }: ProductSearchInputProps) {
  const [value, setValue] = useState(q)
  const composingRef = useRef(false)
  const lastQRef = useRef(q)

  // 停止輸入 300ms 後才查詢；與目前網址的 q 相同時不查詢
  const debouncedSearch = useDebounced((text: string) => {
    const next = text.trim()
    if (next === lastQRef.current) return
    lastQRef.current = next
    onSearch(next)
  }, SEARCH_DELAY_MS)

  // 網址的 q 從外部改變（例如按上一頁）時，取消待送出的查詢並回寫輸入框
  useEffect(() => {
    if (q === lastQRef.current) return
    lastQRef.current = q
    debouncedSearch.cancel()
    setValue(q)
  }, [q, debouncedSearch])

  // Chrome 在最後一個 input 事件之後才觸發 compositionend，由 compositionend 排程；
  // Safari 先觸發 compositionend 再觸發 input，兩者都會排程，但 debounce 只讓最後一次生效
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
    // 中文輸入法組字期間（如注音尚未選字）不查詢
    if (composingRef.current || (e.nativeEvent instanceof InputEvent && e.nativeEvent.isComposing)) return
    debouncedSearch.run(e.target.value)
  }

  const handleCompositionStart = () => {
    composingRef.current = true
    debouncedSearch.cancel()
  }

  const handleCompositionEnd = (e: CompositionEvent<HTMLInputElement>) => {
    composingRef.current = false
    debouncedSearch.run(e.currentTarget.value)
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="product-search" className="text-sm font-medium text-slate-600">
        搜尋商品名稱
      </label>
      <input
        id="product-search"
        type="search"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
        placeholder="例如：滑鼠"
        value={value}
        onChange={handleChange}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
      />
    </div>
  )
}

export default ProductSearchInput
