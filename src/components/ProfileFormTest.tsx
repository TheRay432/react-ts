import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { mockFetch } from '../mocks/mockFetch.ts'

// API 格式的會員資料；phone 未填為 null
type UserProfile = {
  name: string
  phone: string | null
  email: string
}

// 表單內容與草稿格式；phone 以空字串代表未填
type ProfileFormValues = {
  name: string
  phone: string
  email: string
}

type FieldName = keyof ProfileFormValues

type FieldErrors = Partial<Record<FieldName, string>>

type LoadStatus = 'loading' | 'error' | 'ready'

type Message = { type: 'success' | 'error'; text: string } | null

const DRAFT_KEY_PREFIX = 'profile-draft:'

const EMPTY_FORM: ProfileFormValues = { name: '', phone: '', email: '' }

const FIELDS: { name: FieldName; label: string; type: string; autoComplete: string }[] = [
  { name: 'name', label: '姓名', type: 'text', autoComplete: 'name' },
  { name: 'phone', label: '手機', type: 'tel', autoComplete: 'tel' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
]

function isFieldName(key: string): key is FieldName {
  return FIELDS.some((field) => field.name === key)
}

function toFormValues(profile: UserProfile): ProfileFormValues {
  return { name: profile.name, phone: profile.phone ?? '', email: profile.email }
}

function toUserProfile(values: ProfileFormValues): UserProfile {
  return { name: values.name, phone: values.phone === '' ? null : values.phone, email: values.email }
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

// 讀取草稿；不存在、格式不符或無法讀取時回傳 null
function readDraft(userId: string): ProfileFormValues | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY_PREFIX + userId)
    if (raw === null) return null
    const draft: unknown = JSON.parse(raw)
    if (typeof draft !== 'object' || draft === null) return null
    const values = draft as Record<string, unknown>
    if (typeof values.name !== 'string' || typeof values.phone !== 'string' || typeof values.email !== 'string') {
      return null
    }
    return { name: values.name, phone: values.phone, email: values.email }
  } catch {
    return null
  }
}

function writeDraft(userId: string, values: ProfileFormValues) {
  try {
    localStorage.setItem(DRAFT_KEY_PREFIX + userId, JSON.stringify(values))
  } catch {
    // 無法寫入（例如儲存空間被停用）時忽略，不影響編輯與儲存
  }
}

function clearDraft(userId: string) {
  try {
    localStorage.removeItem(DRAFT_KEY_PREFIX + userId)
  } catch {
    // 無法刪除時忽略，不影響編輯與儲存
  }
}

function ProfileFormTest({ userId }: { userId: string }) {
  const [form, setForm] = useState<ProfileFormValues>(EMPTY_FORM)
  // 記錄哪一次請求（userId + 重試次數）已完成；與目前請求不符時即為載入中
  const [loadResult, setLoadResult] = useState<{ requestKey: string; status: LoadStatus } | null>(null)
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<Message>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const saveControllerRef = useRef<AbortController | null>(null)
  const requestKey = `${userId}#${reloadKey}`
  const status: LoadStatus = loadResult?.requestKey === requestKey ? loadResult.status : 'loading'

  // 載入會員資料；userId 改變或重試時重新載入，卸載時取消請求
  useEffect(() => {
    const controller = new AbortController()

    mockFetch(`/api/users/${encodeURIComponent(userId)}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`載入失敗：${res.status}`)
        const json = (await res.json()) as { data: UserProfile }
        if (controller.signal.aborted) return
        // 有未送出的草稿時，直接以草稿接續編輯
        setForm(readDraft(userId) ?? toFormValues(json.data))
        setFieldErrors({})
        setMessage(null)
        setLoadResult({ requestKey, status: 'ready' })
      })
      .catch((error: unknown) => {
        if (!isAbortError(error)) setLoadResult({ requestKey, status: 'error' })
      })

    return () => controller.abort()
  }, [userId, requestKey])

  // 卸載時取消進行中的儲存請求；草稿仍保留，回來後可再次儲存
  useEffect(() => {
    return () => saveControllerRef.current?.abort()
  }, [])

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    if (!isFieldName(name)) return
    const next = { ...form, [name]: value }
    setForm(next)
    // 每次修改立即記錄草稿，避免離開前的最後輸入遺失
    writeDraft(userId, next)
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
    setMessage(null)
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    // 以 ref 判斷是否已有儲存進行中；state 要到下次渲染才更新，同一瞬間的連續點擊會漏擋
    if (saveControllerRef.current) return

    const controller = new AbortController()
    saveControllerRef.current = controller
    setSaving(true)
    setFieldErrors({})
    setMessage(null)

    try {
      const res = await mockFetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toUserProfile(form)),
        signal: controller.signal,
      })

      if (res.ok) {
        // 儲存成功後保留使用者輸入的內容，不以回傳資料覆蓋表單
        clearDraft(userId)
        setMessage({ type: 'success', text: '儲存成功' })
      } else if (res.status === 422) {
        const json = (await res.json()) as { errors?: Record<string, string> }
        const nextErrors: FieldErrors = {}
        let hasOtherError = false
        for (const [key, text] of Object.entries(json.errors ?? {})) {
          if (isFieldName(key)) {
            nextErrors[key] = text
          } else {
            hasOtherError = true
          }
        }
        setFieldErrors(nextErrors)
        if (hasOtherError || Object.keys(nextErrors).length === 0) {
          setMessage({ type: 'error', text: '儲存失敗，請確認輸入內容' })
        }
      } else {
        setMessage({ type: 'error', text: '儲存失敗，請稍後再試' })
      }
    } catch (error) {
      if (!isAbortError(error)) {
        setMessage({ type: 'error', text: '儲存失敗，請稍後再試' })
      }
    } finally {
      if (!controller.signal.aborted) {
        saveControllerRef.current = null
        setSaving(false)
      }
    }
  }

  if (status === 'loading') {
    return <p className="text-slate-600">載入中…</p>
  }

  if (status === 'error') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-red-600">載入會員資料失敗</p>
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

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit}>
      {FIELDS.map((field) => {
        const inputId = `profile-${field.name}`
        const errorId = `${inputId}-error`
        const error = fieldErrors[field.name]
        return (
          <div key={field.name} className="flex flex-col gap-1">
            <label htmlFor={inputId} className="font-medium">
              {field.label}
            </label>
            <input
              id={inputId}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              value={form[field.name]}
              onChange={handleChange}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className={`rounded-lg border bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                error ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {error && (
              <p id={errorId} className="text-sm text-red-600">
                {error}
              </p>
            )}
          </div>
        )
      })}
      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? '儲存中…' : '儲存'}
      </button>
      {message && (
        <p className={message.type === 'success' ? 'text-green-600' : 'text-red-600'}>{message.text}</p>
      )}
    </form>
  )
}

export default ProfileFormTest
