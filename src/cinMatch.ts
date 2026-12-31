import type { SearchResult } from './search/searchCompanies'

const descriptions = {
  exact: 'Exact CIN match',
  prefix: 'Partial CIN match — starts with the characters entered',
  registration: 'Partial CIN match — last six digits match the registration number',
  approximate: 'Approximate CIN match. Verify the CIN before use.',
}

export function cinMatchDescription(result: SearchResult) {
  return result.matchedField === 'company_number' ? descriptions[result.matchType] : undefined
}
