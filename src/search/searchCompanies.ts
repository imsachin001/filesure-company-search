import { createFuzzyScorer, isApproximateCin, matchesShortTypo, resemblesCin } from './fuzzy'
import { compactName, normalizeCompanyNumber, normalizeName } from './normalize'
import type { Company } from './parseCompanies'

const tiers = {
  company_number: { exact: 0, prefix: 5, registration: 5, approximate: 12 },
  name: { exact: 1, normalized: 2, prefix: 6, substring: 7, tokens: 8, compact: 13, compactPrefix: 15, fuzzy: 17 },
  old_name: { exact: 3, normalized: 4, prefix: 9, substring: 10, tokens: 11, compact: 14, compactPrefix: 16, fuzzy: 17 },
} as const

export interface SearchFilters {
  state?: string
  status?: string
}

type PartialName = 'prefix' | 'substring' | 'tokens' | 'compactPrefix'
type NameMatch =
  | { matchType: 'exact' | 'normalized' | 'compact' }
  | { matchType: PartialName; unmatchedTokens: number }
type Match =
  | { matchedField: null; matchType: 'browse' }
  | { matchedField: 'name' | 'old_name'; matchType: 'fuzzy'; editDistance: number; unmatchedTokens: number }
  | { matchedField: 'company_number'; matchType: keyof typeof tiers.company_number }
  | ({ matchedField: 'name' | 'old_name' } & NameMatch)

export type SearchResult = Match & { company: Company }

function rank(match: Match): number {
  if (match.matchType === 'browse') return 0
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

function compareMatches(a: Match, b: Match): number {
  if (a.matchType === 'fuzzy' && b.matchType === 'fuzzy') {
    return a.editDistance - b.editDistance
      || a.unmatchedTokens - b.unmatchedTokens
      || Number(a.matchedField === 'old_name') - Number(b.matchedField === 'old_name')
  }
  return rank(a) - rank(b)
    || ('unmatchedTokens' in a && 'unmatchedTokens' in b ? a.unmatchedTokens - b.unmatchedTokens : 0)
}

function compare(a: SearchResult, b: SearchResult): number {
  const left = a.company.original
  const right = b.company.original
  return compareMatches(a, b)
    || collator.compare(left.name, right.name)
    || collator.compare(left.state, right.state)
    || collator.compare(a.company.companyNumber, b.company.companyNumber)
}

export function searchCompanies(
  companies: readonly Company[],
  query: string,
  filters: SearchFilters = {},
): SearchResult[] {
  function included({ original }: Company) {
    return (!filters.state || original.state === filters.state)
      && (!filters.status || original.status === filters.status)
  }

  if (!query.trim()) {
    return companies.filter(included)
      .map<SearchResult>(company => ({ company, matchedField: null, matchType: 'browse' }))
      .sort(compare)
  }

  const normalized = normalizeName(query)
  // Even two insertions per token cannot exceed this bound for the loaded names.
  if (!normalized || normalized.length > 256) return []

  const literal = query.trim().toLowerCase()
  const number = normalizeCompanyNumber(query)
  const registration = /^\d{6}$/.test(number)
  const cinPrefix = /^[A-Z]\d/.test(number)
  const checkCin = resemblesCin(number)
  const exactCin = checkCin && companies.find(company => company.companyNumber === number)
  // A hidden exact match must still suppress approximate identifiers.
  if (exactCin) {
    if (!included(exactCin)) return []
    return [{ company: exactCin, matchedField: 'company_number', matchType: 'exact' }]
  }

  const compact = compactName(normalized)
  const words = normalized.split(' ')
  const prefixes = [...words].sort((a, b) => b.length - a.length)
  const fuzzyScore = createFuzzyScorer(words)

  function matchName(name: Company['name']): NameMatch | undefined {
    if (name.literal === literal) return { matchType: 'exact' }
    if (name.normalized === normalized) return { matchType: 'normalized' }
    const unmatchedTokens = name.tokens.length - words.length
    if (name.normalized.startsWith(normalized)) return { matchType: 'prefix', unmatchedTokens }
    if (name.normalized.includes(normalized)) return { matchType: 'substring', unmatchedTokens }
    if (matchesTokens(name.tokens, prefixes)) return { matchType: 'tokens', unmatchedTokens }
    if (name.compact === compact) return { matchType: 'compact' }
    if (compact.length < 4 || !name.compact.startsWith(compact)) return

    // Require a missing boundary. Splitting a word into initials must not broaden a prefix.
    let remaining = compact.length
    let covered = 0
    for (const token of name.tokens) {
      remaining -= token.length
      covered++
      if (remaining <= 0) break
    }
    if (covered > words.length) {
      return { matchType: 'compactPrefix', unmatchedTokens: name.tokens.length - covered }
    }
  }

  const results: SearchResult[] = []
  for (const company of companies) {
    if (!included(company)) continue
    const candidates: Match[] = []
    const cin = company.companyNumber
    if (cinPrefix && cin.startsWith(number)) {
      candidates.push({ matchedField: 'company_number', matchType: 'prefix' })
    } else if (registration && cin.endsWith(number)) {
      candidates.push({ matchedField: 'company_number', matchType: 'registration' })
    } else if (checkCin && isApproximateCin(number, cin)) {
      candidates.push({ matchedField: 'company_number', matchType: 'approximate' })
    }

    const current = matchName(company.name)
    const previous = company.oldName && matchName(company.oldName)
    if (current) candidates.push({ matchedField: 'name', ...current })
    if (previous) candidates.push({ matchedField: 'old_name', ...previous })
    if (!candidates.length) {
      for (const matchedField of ['name', 'old_name'] as const) {
        const name = matchedField === 'name' ? company.name : company.oldName
        if (!name) continue
        let editDistance = fuzzyScore(name.tokens)
        if (!Number.isFinite(editDistance) && matchesShortTypo(words, name.tokens)) editDistance = 1
        if (!Number.isFinite(editDistance)) continue
        candidates.push({
          matchedField, matchType: 'fuzzy', editDistance,
          unmatchedTokens: name.tokens.length - words.length,
        })
      }
    }

    const best = candidates.sort(compareMatches)[0]
    if (best) results.push({ company, ...best })
  }
  return results.sort(compare)
}
