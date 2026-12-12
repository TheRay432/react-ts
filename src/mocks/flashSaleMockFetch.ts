// 模擬限時搶購資料 API，呼叫方式與瀏覽器內建 fetch 相同，供 flashSaleApi 使用
// 路徑 /api/flash-sale 與欄位放在最外層，都是模擬用的暫定值（新增到哪支 API、欄位階層暫不考慮）

export type FlashSaleScenario = '40d' | '10s' | 'ended' | 'none' | 'error'

// 各情境的結束時間相對模擬伺服器時間的秒數；40 天 12:34:56 讓時分秒都有非零值
const END_OFFSET_SECONDS: Record<Exclude<FlashSaleScenario, 'none' | 'error'>, number> = {
  '40d': 40 * 86400 + 12 * 3600 + 34 * 60 + 56,
  '10s': 10,
  ended: -60,
}

// 頁面上的測試切換設定的情境；保存在記憶體中，重新整理頁面後回到預設
let scenario: FlashSaleScenario = '40d'

export function setFlashSaleScenario(next: FlashSaleScenario) {
  scenario = next
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function handleRequest(url: string, init?: RequestInit) {
  const method = (init?.method ?? 'GET').toUpperCase()
  if (url !== '/api/flash-sale' || method !== 'GET') {
    return jsonResponse(404, { message: 'Not Found' })
  }

  if (scenario === 'error') {
    return jsonResponse(500, { message: '伺服器錯誤' })
  }

  // 模擬伺服器的目前時間（Unix 秒）；模擬在瀏覽器內執行，只能取這台電腦的時間
  const serverTime = Math.floor(Date.now() / 1000)
  const endTime = scenario === 'none' ? null : serverTime + END_OFFSET_SECONDS[scenario]
  return jsonResponse(200, { endTime, serverTime })
}

// 不加延遲與隨機錯誤，但仍以非同步回傳，並支援 signal 取消
export function flashSaleMockFetch(url: string, init?: RequestInit): Promise<Response> {
  if (init?.signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'))
  }
  return Promise.resolve(handleRequest(url, init))
}
