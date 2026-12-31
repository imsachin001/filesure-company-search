import { useEffect, useState } from 'react'
import { Banknote, CalendarDays, Check, Copy, History, MapPin, TriangleAlert } from 'lucide-react'
import type { SearchResult } from './search/searchCompanies'
import { cinMatchDescription } from './cinMatch'

const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})
const capital = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
})

function CopyCin({ cin, descriptionId }: { cin: string; descriptionId?: string }) {
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(''), 3000)
    return () => clearTimeout(timer)
  }, [feedback])

  async function copy() {
    try {
      await navigator.clipboard.writeText(cin)
      setFeedback('Copied')
    } catch {
      setFeedback('Select the CIN and copy manually')
    }
  }

  return (
    <div className="cin">
      <span>CIN</span> <code>{cin}</code>
      <button type="button" title="Copy CIN" aria-label={`Copy CIN ${cin}`}
        aria-describedby={descriptionId} onClick={copy}>
        {feedback === 'Copied' ? <Check size={16} /> : <Copy size={16} />}
      </button>
      <span role="status">{feedback}</span>
    </div>
  )
}

function MatchReason({ result }: { result: SearchResult }) {
  if (result.matchedField === 'old_name') return (
    <p className="reason"><History size={16} aria-hidden />
      {result.matchType === 'fuzzy' ? 'Similar previous name' : 'Matched previous name'} — {result.company.original.old_name}
    </p>
  )
  return null
}

export function CompanyCard({ result }: { result: SearchResult }) {
  const { name, company_number, state, status, incorporated, paid_up_capital_inr } = result.company.original
  const description = cinMatchDescription(result)
  const descriptionId = description ? `match-${company_number}` : undefined
  return (
    <article className="company">
      <div className="company-heading">
        <h3>{name}</h3>
        <span className="badge" data-status={status}>{status}</span>
      </div>
      <div className="identity">
        <CopyCin cin={company_number} descriptionId={descriptionId} />
        {description && result.matchType !== 'approximate' &&
          <span id={descriptionId} className="cin-match">{description}</span>}
        {result.matchType === 'fuzzy' && result.matchedField === 'name' &&
          <span className="similar">Similar name</span>}
      </div>
      <div className="facts">
        <span><MapPin aria-hidden /><span className="sr-only">State</span>{state}</span>
        <span><CalendarDays aria-hidden />Incorporated <time dateTime={incorporated}>{date.format(new Date(incorporated))}</time></span>
        <span><Banknote aria-hidden />Paid-up capital <strong>{capital.format(Number(paid_up_capital_inr))}</strong></span>
      </div>
      <MatchReason result={result} />
      {result.matchType === 'approximate' && (
        <p id={descriptionId} className="reason warning">
          <TriangleAlert size={16} aria-hidden />{description}
        </p>
      )}
    </article>
  )
}
