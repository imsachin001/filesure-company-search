import { expect, test } from 'vitest'
import { companies } from './search/companies'
import { searchCompanies } from './search/searchCompanies'
import { cinMatchDescription } from './cinMatch'

test.each([
  ['U63241UP2023PTC100000', 'Exact CIN match'],
  ['U63241UP2023PTC10000', 'Partial CIN match — starts with'],
  ['100000', 'Partial CIN match — last six digits'],
  ['U63241UP2023PTC100001', 'Approximate CIN match'],
])('distinguishes CIN searches that return the same company for %s', (query, label) => {
  const [result] = searchCompanies(companies, query)
  expect.assert(result)
  expect(result.company.companyNumber).toBe('U63241UP2023PTC100000')
  expect(cinMatchDescription(result)).toContain(label)
})

test('name matches never imply a CIN match', () => {
  const results = searchCompanies(companies, 'Chandika Textiles')
  expect(results.length).toBeGreaterThan(0)
  for (const result of results) expect(cinMatchDescription(result)).toBeUndefined()
})
