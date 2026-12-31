import { useEffect, useMemo, useRef, useState, type Ref } from 'react'
import {
  ArrowDownAZ, ArrowDownWideNarrow, Building2, ChevronDown, CircleAlert, Database, Info,
  Search, SearchX, X,
} from 'lucide-react'
import { companies } from './search/companies'
import { MAX_QUERY_LENGTH, normalizeSearchQuery } from './search/normalize'
import { searchCompanies } from './search/searchCompanies'
import { cinMatchDescription } from './cinMatch'
import { CompanyCard } from './CompanyCard'
import { Pagination } from './Pagination'

const states = [...new Set(companies.map(c => c.original.state))].sort()
const statuses = [...new Set(companies.map(c => c.original.status))].sort()
const pageSize = 10
const exampleQueries = ['Manthan Logistics', 'Girnar Foods Pvt Ltd', 'U63241UP2023PTC100000']

type FilterProps = {
  ref?: Ref<HTMLSelectElement>
  label: string
  placeholder: string
  options: string[]
  value: string
  onChange: (value: string) => void
}

function Filter({ ref, label, placeholder, options, value, onChange }: FilterProps) {
  return (
    <label className="filter">
      <span className="sr-only">{label}</span>
      <select ref={ref} value={value} onChange={event => onChange(event.target.value)}>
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
  const stateFilter = useRef<HTMLSelectElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const searching = Boolean(query.trim())
  const tooLong = normalizeSearchQuery(query) === null
  const results = useMemo(() => tooLong ? [] : searchCompanies(companies, query, filters),
    [query, filters, tooLong])
  const start = (page - 1) * pageSize
  const visible = results.slice(start, start + pageSize)
  const filtered = filters.state || filters.status
  const first = results[0]?.company
  const examples = filtered && first ? [first.original.name, first.companyNumber] : exampleQueries
  const hasSimilarNames = visible.some(result => result.matchType === 'fuzzy')
  const cinDescriptions = [...new Set(visible.map(cinMatchDescription).filter(Boolean))]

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

  function fillSearch(value: string) {
    updateQuery(value)
    input.current?.focus()
  }

  function clearFilters() {
    updateFilters({ state: '', status: '' })
    stateFilter.current?.focus()
  }

  function changePage(next: number) {
    setPage(next)
    // Focus after React has rendered the new page number.
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'start' })
    })
  }

  const SortIcon = searching ? ArrowDownWideNarrow : ArrowDownAZ
  return (
    <>
      <header>
        <div className="container-width header-inner">
          <div className="brand"><span><Building2 size={23} aria-hidden /></span>FileSure</div>
          <span className="demo-label"><Database size={15} aria-hidden />Demo dataset</span>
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
              placeholder="Name or CIN" aria-invalid={tooLong}
              onChange={event => updateQuery(event.target.value)} />
            {query
              ? <button onClick={() => fillSearch('')} aria-label="Clear search"><X size={20} /></button>
              : <kbd aria-hidden>/</kbd>}
          </div>
          <div className="search-tools">
            <div className="filters">
              <Filter ref={stateFilter} label="State" placeholder="All states" options={states} value={filters.state}
                onChange={state => updateFilters({ state })} />
              <Filter label="Status" placeholder="All statuses" options={statuses} value={filters.status}
                onChange={status => updateFilters({ status })} />
              {filtered && <button className="text-button" onClick={clearFilters}>Clear filters</button>}
            </div>
            {!searching && first && (
              <div className="examples" role="group" aria-label="Example searches">
                <span>Try</span>
                {examples.map(example => (
                  <button key={example} onClick={() => fillSearch(example)}>{example}</button>
                ))}
              </div>
            )}
          </div>
        </search>

        <section aria-labelledby="results-title">
          <div className="results-bar">
            <h2 id="results-title" ref={heading} tabIndex={-1} aria-live="polite" aria-atomic="true">
              {tooLong ? 'Search too long' : <>
                {results.length} {searching && 'matching '}{results.length === 1 ? 'company' : 'companies'}
                {results.length > pageSize && <span className="sr-only">, page {page} of {Math.ceil(results.length / pageSize)}</span>}
                {cinDescriptions.length > 0 && <span className="sr-only">. {cinDescriptions.join('. ')}</span>}
              </>}
            </h2>
            {results.length > 1 && <span className="sort-label">
              <SortIcon size={17} aria-hidden /> Sorted by {searching ? 'relevance' : 'name'}
            </span>}
          </div>
          {hasSimilarNames && (
            <p className="match-note">
              <Info size={16} aria-hidden />
              Results include similar spellings. Check the CIN to confirm the company.
            </p>
          )}
          {visible.length ? (
            <ul className="results">
              {visible.map(result => <li key={result.company.companyNumber}><CompanyCard result={result} /></li>)}
            </ul>
          ) : (
            <div className="empty">
              {tooLong ? <CircleAlert aria-hidden /> : <SearchX aria-hidden />}
              <h3 id={tooLong ? 'length-error' : undefined}>{tooLong ? `Use ${MAX_QUERY_LENGTH} characters or fewer` : 'No companies found'}</h3>
              <p>{tooLong ? 'Shorten your search. Abbreviations count at their expanded length.' :
                filtered ? 'Try a different state or status, or clear your filters.' :
                'Check the spelling or try a shorter company name.'}</p>
              <button className="text-button" onClick={() => {
                updateFilters({ state: '', status: '' })
                fillSearch('')
              }}>Reset search</button>
            </div>
          )}
          <Pagination page={page} total={results.length} pageSize={pageSize} onChange={changePage} />
        </section>
      </main>
    </>
  )
}
