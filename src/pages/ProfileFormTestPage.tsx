import { useState } from 'react'
import { Link } from 'react-router-dom'
import ProfileFormTest from '../components/ProfileFormTest.tsx'
import { failNextSaveWith422 } from '../mocks/mockFetch.ts'

function ProfileFormTestPage() {
  const [is422Armed, setIs422Armed] = useState(false)

  const handleArm422 = () => {
    failNextSaveWith422()
    setIs422Armed(true)
  }

  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-slate-50 px-4 py-12 text-slate-800">
      <h1 className="text-3xl font-bold">會員資料編輯測試</h1>
      <div className="flex items-center gap-4">
        <Link to="/" className="font-medium text-indigo-600 hover:text-indigo-500">
          返回首頁
        </Link>
        <button
          type="button"
          className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
          onClick={handleArm422}
        >
          測試 422
        </button>
      </div>
      {is422Armed && <p className="text-sm text-slate-600">已設定：下一次儲存將回傳 422</p>}
      <section className="w-full max-w-md">
        <ProfileFormTest userId="u001" />
      </section>
    </main>
  )
}

export default ProfileFormTestPage
