// 限時搶購頁呼叫 API 的型別化函式；頁面只透過這裡取得資料
import { flashSaleMockFetch } from '../mocks/flashSaleMockFetch.ts'

// 時間皆為 Unix timestamp（秒）；沒有搶購活動時 endTime 為 null
export type FlashSale = {
  endTime: number | null
  serverTime: number
}

// 目前以模擬 API 回應；改接真實 API 時把 flashSaleMockFetch 換成 fetch 即可
const request = flashSaleMockFetch

export async function fetchFlashSale(signal: AbortSignal): Promise<FlashSale> {
  const res = await request('/api/flash-sale', { signal })
  if (!res.ok) throw new Error(`搶購資料載入失敗：${res.status}`)

  // 回應格式依假設，不另外驗證
  return (await res.json()) as FlashSale
}
