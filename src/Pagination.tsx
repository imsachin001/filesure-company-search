import { ChevronLeft, ChevronRight } from 'lucide-react'

type Props = { page: number; pageSize: number; total: number; onChange: (page: number) => void }

export function Pagination({ page, pageSize, total, onChange }: Props) {
  const last = Math.ceil(total / pageSize)
  if (last <= 1) return null
  const pages = Array.from({ length: last }, (_, i) => i + 1)
    .filter(n => n === 1 || n === last || Math.abs(n - page) <= 1)
  return (
    <nav aria-label="Results pages" className="pagination">
      <span>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} companies</span>
      <div>
        <button disabled={page === 1} aria-label="Previous page" onClick={() => onChange(page - 1)}>
          <ChevronLeft size={18} />
        </button>
        {pages.map((n, i) => (
          <span key={n} className="number">
            {n - (pages[i - 1] ?? 0) > 1 && <span aria-hidden>…</span>}
            <button aria-label={`Page ${n}`} aria-current={page === n ? 'page' : undefined}
              onClick={() => onChange(n)}>{n}</button>
          </span>
        ))}
        <span className="mobile-page">Page {page} of {last}</span>
        <button disabled={page === last} aria-label="Next page" onClick={() => onChange(page + 1)}>
          <ChevronRight size={18} />
        </button>
      </div>
    </nav>
  )
}
