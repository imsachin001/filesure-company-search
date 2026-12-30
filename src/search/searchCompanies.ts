import { createFuzzyMatcher, isApproximateCin } from './fuzzy'
import { normalizeCompanyNumber, normalizeName } from './normalize'
import type { Company } from './parseCompanies'

const tiers = {
  company_number: { exact: 0, prefix: 5, registration: 5, approximate: 12 },
  name: { exact: 1, normalized: 2, prefix: 6, substring: 7, tokens: 8, fuzzy: 13 },
  old_name: { exact: 3, normalized: 4, prefix: 9, substring: 10, tokens: 11, fuzzy: 14 },
} as const

type NameMatch = keyof typeof tiers.name
type Match =
  | { matchedField: 'company_number'; matchType: keyof typeof tiers.company_number }
  | { matchedField: 'name' | 'old_name'; matchType: NameMatch }

export type SearchResult = Match & { company: Company }

function rank(match: Match): number {
  if (match.matchedField === 'company_number') return tiers.company_number[match.matchType]
  return tiers[match.matchedField][match.matchType]
}

function matchesTokens(tokens: readonly string[], prefixes: string[]): boolean {
  if (prefixes.length > tokens.length) return false
  const remaining = [...tokens]
  // Longest prefixes go first so a shorter prefix can't consume their only match.
  return prefixes.every(prefix => {
    const index = remaining.findIndex(token => token.startsWith(prefix))
    if (index < 0) return false
    remaining.splice(index, 1)
    return true
  })
}

const collator = new Intl.Collator('en')

function compare(a: SearchResult, b: SearchResult): number {
  const left = a.company.original
  const right = b.company.original
  return rank(a) - rank(b)
    || collator.compare(left.name, right.name)
    || collator.compare(left.state, right.state)
    || collator.compare(a.company.companyNumber, b.company.companyNumber)
}

export function searchCompanies(companies: readonly Company[], query: string): SearchResult[] {
  const normalized = normalizeName(query)
  // Even two insertions per token cannot exceed this bound for the loaded names.
  if (!normalized || normalized.length > 256) return []

  const literal = query.trim().toLowerCase()
  const number = normalizeCompanyNumber(query)
  const registration = /^\d{6}$/.test(number)
  const exactCin = companies.find(company => company.companyNumber === number)
  if (exactCin) return [{ company: exactCin, matchedField: 'company_number', matchType: 'exact' }]

  const prefixes = normalized.split(' ').sort((a, b) => b.length - a.length)
  const fuzzy = createFuzzyMatcher(prefixes)

  function matchName(name: Company['oldName']): NameMatch | undefined {
    if (!name) return
    if (name.literal === literal) return 'exact'
    if (name.normalized === normalized) return 'normalized'
    if (name.normalized.startsWith(normalized)) return 'prefix'
    if (name.normalized.includes(normalized)) return 'substring'
    if (matchesTokens(name.tokens, prefixes)) return 'tokens'
  }

  const results: SearchResult[] = []
  for (const company of companies) {
    const candidates: Match[] = []
    const cin = company.companyNumber
    if (cin.startsWith(number)) {
      candidates.push({ matchedField: 'company_number', matchType: 'prefix' })
    } else if (registration && cin.endsWith(number)) {
      candidates.push({ matchedField: 'company_number', matchType: 'registration' })
    } else if (isApproximateCin(number, cin)) {
      candidates.push({ matchedField: 'company_number', matchType: 'approximate' })
    }

    const current = matchName(company.name)
    const previous = matchName(company.oldName)
    if (current) candidates.push({ matchedField: 'name', matchType: current })
    if (previous) candidates.push({ matchedField: 'old_name', matchType: previous })
    if (!candidates.length) {
      if (fuzzy(company.name.tokens)) candidates.push({ matchedField: 'name', matchType: 'fuzzy' })
      else if (company.oldName && fuzzy(company.oldName.tokens)) {
        candidates.push({ matchedField: 'old_name', matchType: 'fuzzy' })
      }
    }

    const best = candidates.sort((a, b) => rank(a) - rank(b))[0]
    if (best) results.push({ company, ...best })
  }
  return results.sort(compare)
}
