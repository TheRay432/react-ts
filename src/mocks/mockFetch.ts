// 模擬會員資料 API，呼叫方式與瀏覽器內建 fetch 相同，供 ProfileFormTest 使用

type UserProfile = {
  name: string
  phone: string | null
  email: string
}

const MOCK_DELAY_MS = 600
const USER_PATH_PATTERN = /^\/api\/users\/([^/]+)$/

// 模擬伺服器上的會員資料；保存在記憶體中，重新整理頁面後會回到初始值
let mockProfile: UserProfile = {
  name: '王小明',
  phone: null,
  email: 'ming@example.com',
}

// 設為 true 時，下一次 PATCH 回傳 422
let shouldFailNextSave = false

export function failNextSaveWith422() {
  shouldFailNextSave = true
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function handleRequest(url: string, init?: RequestInit) {
  if (!USER_PATH_PATTERN.test(url)) {
    return jsonResponse(404, { message: 'Not Found' })
  }

  const method = (init?.method ?? 'GET').toUpperCase()

  if (method === 'GET') {
    return jsonResponse(200, { data: mockProfile })
  }

  if (method === 'PATCH') {
    if (shouldFailNextSave) {
      shouldFailNextSave = false
      return jsonResponse(422, { errors: { phone: '手機格式錯誤' } })
    }
    // 模擬伺服器不驗證欄位格式，直接以請求內容更新資料
    mockProfile = JSON.parse(String(init?.body)) as UserProfile
    return jsonResponse(200, { data: mockProfile })
  }

  return jsonResponse(404, { message: 'Not Found' })
}

export function mockFetch(url: string, init?: RequestInit): Promise<Response> {
  return new Promise((resolve, reject) => {
    const signal = init?.signal
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort)
      resolve(handleRequest(url, init))
    }, MOCK_DELAY_MS)

    function handleAbort() {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }

    signal?.addEventListener('abort', handleAbort)
  })
}
