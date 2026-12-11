import { useState } from 'react'

function App() {
  const [count, setCount] = useState(0)

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 text-slate-800">
      <h1 className="text-4xl font-bold">React 18 + TypeScript + Tailwind CSS</h1>
      <button
        type="button"
        className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-500"
        onClick={() => setCount((c) => c + 1)}
      >
        count is {count}
      </button>
    </main>
  )
}

export default App
