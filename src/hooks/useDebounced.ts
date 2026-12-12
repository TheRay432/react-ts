import { useEffect, useRef, useState } from 'react'

type Debounced<A extends unknown[]> = {
  run: (...args: A) => void
  cancel: () => void
}

// 回傳 debounce 後的函式：連續呼叫時只在最後一次呼叫後停頓 delayMs 才執行（trailing）。
// cancel 可取消尚未執行的呼叫；元件卸載時自動取消。
// 回傳的物件在元件生命週期內不變，可放心列在 useEffect 的依賴中
function useDebounced<A extends unknown[]>(callback: (...args: A) => void, delayMs: number): Debounced<A> {
  // 永遠使用最新的 callback 與 delayMs，避免計時器觸發時用到舊的 props 或 state
  const callbackRef = useRef(callback)
  const delayRef = useRef(delayMs)

  useEffect(() => {
    callbackRef.current = callback
    delayRef.current = delayMs
  })

  const [debounced] = useState<Debounced<A>>(() => {
    let timer: ReturnType<typeof setTimeout> | null = null

    const cancel = () => {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    }

    const run = (...args: A) => {
      cancel()
      timer = setTimeout(() => {
        timer = null
        callbackRef.current(...args)
      }, delayRef.current)
    }

    return { run, cancel }
  })

  useEffect(() => debounced.cancel, [debounced])

  return debounced
}

export default useDebounced
