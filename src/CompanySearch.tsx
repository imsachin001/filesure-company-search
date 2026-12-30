import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownAZ, ArrowDownWideNarrow, Building2, ChevronDown, CircleAlert,
  Search, SearchX, X,
} from 'lucide-react'
import { companies } from './search/companies'
import { searchCompanies } from './search/searchCompanies'
import { CompanyCard } from './CompanyCard'
import { Pagination } from './Pagination'

const states = [...new Set(companies.map(c => c.original.state))].sort()
const statuses = [...new Set(companies.map(c => c.original.status))].sort()
const pageSize = 10

type FilterProps = {
  label: string
  placeholder: string
  options: string[]
  value: string
  onChange: (value: string) => void
}

function Filter({ label, placeholder, options, value, onChange }: FilterProps) {
  return (
    <label className="filter">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={event => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
      <ChevronDown size={16} aria-hidden />
    </label>
  )
}

export function CompanySearch() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({ state: '', status: '' })
  const [page, setPage] = useState(1)
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const searching = Boolean(query.trim())
  const tooLong = query.trim().length > 256
  const results = useMemo(() => tooLong ? [] : searchCompanies(companies, query, filters),
    [query, filters, tooLong])
  const start = (page - 1) * pageSize
  const visible = results.slice(start, start + pageSize)
  const filtered = filters.state || filters.status

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey
        || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
      event.preventDefault()
      input.current?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function updateQuery(value: string) {
    setQuery(value)
    setPage(1)
  }

  function updateFilters(change: Partial<typeof filters>) {
    setFilters({ ...filters, ...change })
    setPage(1)
  }

  function clearQuery() {
    updateQuery('')
    input.current?.focus()
  }

  function changePage(next: number) {
    setPage(next)
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }

  const SortIcon = searching ? ArrowDownWideNarrow : ArrowDownAZ
  return (
    <>
      <header>
        <div className="container-width header-inner">
          <div className="brand"><span><Building2 size={23} aria-hidden /></span>FileSure</div>
          <span className="section-name">Company search</span>
        </div>
      </header>
      <main className="container-width">
        <search aria-label="Company search">
          <h1>Find a company</h1>
          <p id="search-help">Search by company name, previous name or CIN.</p>
          <div className="query-box">
            <Search size={22} aria-hidden />
            <input type="search" ref={input} value={query} spellCheck={false} autoCorrect="off"
              aria-label="Search companies" aria-describedby={tooLong ? 'length-error' : 'search-help'} aria-keyshortcuts="/"
              placeholder="Enter a company name or CIN" aria-invalid={tooLong}
              onChange={event => updateQuery(event.target.value)} />
            {query
              ? <button onClick={clearQuery} aria-label="Clear search"><X size={20} /></button>
              : <kbd aria-hidden>/</kbd>}
          </div>
          <div className="filters">
            <Filter label="State" placeholder="All states" options={states} value={filters.state}
              onChange={state => updateFilters({ state })} />
            <Filter label="Status" placeholder="All statuses" options={statuses} value={filters.status}
              onChange={status => updateFilters({ status })} />
            {filtered && (
              <button className="text-button" onClick={() => updateFilters({ state: '', status: '' })}>
                Clear filters
              </button>
            )}
          </div>
        </search>

        <section aria-labelledby="results-title">
          <div className="results-bar">
            <h2 id="results-title" ref={heading} tabIndex={-1} aria-live="polite" aria-atomic="true">
              {tooLong ? 'Search too long' : <>
                {results.length} {searching && 'matching '}{results.length === 1 ? 'company' : 'companies'}
                {results.length > pageSize && <span className="sr-only">, page {page} of {Math.ceil(results.length / pageSize)}</span>}
              </>}
            </h2>
            {results.length > 1 && <span className="sort-label">
              <SortIcon size={17} aria-hidden /> Sorted by {searching ? 'relevance' : 'name'}
            </span>}
          </div>
          {visible.length ? (
            <ul className="results">
              {visible.map(result => <li key={result.company.companyNumber}><CompanyCard result={result} /></li>)}
            </ul>
          ) : (
            <div className="empty">
              {tooLong ? <CircleAlert aria-hidden /> : <SearchX aria-hidden />}
              <h3 id={tooLong ? 'length-error' : undefined}>{tooLong ? 'Use 256 characters or fewer' : 'No companies found'}</h3>
              <p>{tooLong ? 'Shorten your search to see results.' :
                filtered ? 'Try a different state or status, or clear your filters.' :
                'Check the spelling or try a shorter company name.'}</p>
              <button className="text-button" onClick={() => {
                updateFilters({ state: '', status: '' })
                clearQuery()
              }}>Reset search</button>
            </div>
          )}
          <Pagination page={page} total={results.length} pageSize={pageSize} onChange={changePage} />
        </section>
      </main>
    </>
  )
}
