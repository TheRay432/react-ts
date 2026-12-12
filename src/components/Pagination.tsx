type PaginationProps = {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

const BUTTON_CLASS =
  'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white'

const CURRENT_CLASS = 'rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white'

function Pagination({ page, totalPages, onChange }: PaginationProps) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <nav aria-label="分頁" className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" className={BUTTON_CLASS} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        上一頁
      </button>
      {pages.map((n) => (
        <button
          key={n}
          type="button"
          className={n === page ? CURRENT_CLASS : BUTTON_CLASS}
          aria-current={n === page ? 'page' : undefined}
          disabled={n === page}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
      <button type="button" className={BUTTON_CLASS} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        下一頁
      </button>
    </nav>
  )
}

export default Pagination
