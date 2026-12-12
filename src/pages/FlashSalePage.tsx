import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchFlashSale } from '../api/flashSaleApi.ts'
import { setFlashSaleScenario } from '../mocks/flashSaleMockFetch.ts'
import type { FlashSaleScenario } from '../mocks/flashSaleMockFetch.ts'

// 計算剩餘時間所需的時間基準；loadedAt 為取得資料當下的 performance.now()（毫秒）
type SaleClock = {
  endTime: number
  serverTime: number
  loadedAt: number
}

type ViewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'none' }
  | { status: 'active'; clock: SaleClock }
  | { status: 'ended' }

const SCENARIOS: { value: FlashSaleScenario; label: string }[] = [
  { value: '40d', label: '40 天後' },
  { value: '10s', label: '10 秒後' },
  { value: 'ended', label: '已結束' },
  { value: 'none', label: '沒有活動' },
  { value: 'error', label: '載入失敗' },
]

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

// 以伺服器時間為準：伺服器時間加上進頁面後經過的時間（performance.now 不受電腦日期時間設定影響）
function getRemainingSeconds(clock: SaleClock) {
  const currentServerTime = clock.serverTime + (performance.now() - clock.loadedAt) / 1000
  return clock.endTime - currentServerTime
}

// 格式為「D 天 HH 時 mm 分 ss 秒」，不足 1 天顯示「0 天」
function formatRemaining(seconds: number) {
  const total = Math.floor(seconds)
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${days} 天 ${pad(hours)} 時 ${pad(minutes)} 分 ${pad(secs)} 秒`
}

function FlashSalePage() {
  const [scenario, setScenario] = useState<FlashSaleScenario>('40d')
  const [reloadKey, setReloadKey] = useState(0)
  const [view, setView] = useState<ViewState>({ status: 'loading' })
  const [remaining, setRemaining] = useState(0)
  const [isSuccess, setIsSuccess] = useState(false)

  const clock = view.status === 'active' ? view.clock : null

  // 切換測試情境時重新載入；取消前一次請求，避免舊情境的結果覆蓋新情境
  useEffect(() => {
    const controller = new AbortController()
    setView({ status: 'loading' })
    setIsSuccess(false)
    setFlashSaleScenario(scenario)

    // useEffect 的回呼不能是 async，因此在內部定義 async 函式再呼叫
    const loadFlashSale = async () => {
      try {
        const data = await fetchFlashSale(controller.signal)
        if (controller.signal.aborted) return
        if (data.endTime === null) {
          setView({ status: 'none' })
          return
        }
        const nextClock = { endTime: data.endTime, serverTime: data.serverTime, loadedAt: performance.now() }
        const seconds = getRemainingSeconds(nextClock)
        if (seconds <= 0) {
          setView({ status: 'ended' })
          return
        }
        setRemaining(seconds)
        setView({ status: 'active', clock: nextClock })
      } catch (error) {
        if (isAbortError(error)) return
        setView({ status: 'error' })
      }
    }

    loadFlashSale()

    return () => controller.abort()
  }, [scenario, reloadKey])

  // 倒數中每秒依時間基準重新計算（不是每秒減 1），背景分頁被節流後回來也會立即正確
  useEffect(() => {
    if (clock === null) return

    const timer = setInterval(() => {
      const seconds = getRemainingSeconds(clock)
      if (seconds <= 0) {
        setView({ status: 'ended' })
        setIsSuccess(false)
        return
      }
      setRemaining(seconds)
    }, 1000)

    return () => clearInterval(timer)
  }, [clock])

  const handleScenarioChange = (next: FlashSaleScenario) => {
    setScenario(next)
    setReloadKey((k) => k + 1)
  }

  // 按下時再判定一次，畫面尚未更新但實際已超過結束時間時不能買
  const handleBuy = () => {
    if (clock === null) return
    if (getRemainingSeconds(clock) <= 0) {
      setView({ status: 'ended' })
      setIsSuccess(false)
      return
    }
    setIsSuccess(true)
  }

  const showBanner = view.status === 'active' || view.status === 'ended'
  const showDisabledButton = view.status === 'ended' || view.status === 'loading' || view.status === 'error'

  return (
    <>
      {showBanner && (
        <div
          role="timer"
          className={`fixed inset-x-0 top-0 py-3 text-center text-lg font-medium text-white ${
            view.status === 'active' ? 'bg-indigo-600' : 'bg-slate-600'
          }`}
        >
          {view.status === 'active' ? `限時搶購倒數 ${formatRemaining(remaining)}` : '搶購活動已結束'}
        </div>
      )}
      <main className="flex min-h-screen flex-col items-center gap-6 bg-slate-50 px-4 pt-24 pb-12 text-slate-800">
        <Link to="/" className="font-medium text-indigo-600 hover:text-indigo-500">
          返回首頁
        </Link>

        <section aria-label="測試情境" className="flex flex-col items-center gap-2">
          <p className="text-sm text-slate-600">測試情境（模擬用）</p>
          <div className="flex flex-wrap justify-center gap-2">
            {SCENARIOS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={scenario === item.value}
                className={`rounded-lg border px-3 py-1 text-sm ${
                  scenario === item.value
                    ? 'border-slate-700 bg-slate-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
                onClick={() => handleScenarioChange(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {view.status === 'active' && (
          <button
            type="button"
            className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
            onClick={handleBuy}
          >
            立即搶購
          </button>
        )}
        {showDisabledButton && (
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg bg-slate-300 px-5 py-2 font-medium text-slate-500"
          >
            立即搶購
          </button>
        )}
        {isSuccess && <p className="font-medium text-green-700">搶購成功</p>}
      </main>
    </>
  )
}

export default FlashSalePage
