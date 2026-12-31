import { expect, test } from 'vitest'
import csv from '../../data/companies.csv?raw'
import { companies } from './companies'
import { MAX_QUERY_LENGTH, normalizeCompanyNumber, normalizeName, normalizeSearchQuery } from './normalize'
import { parseCompanies } from './parseCompanies'

test('loads all companies with unique identifiers and preserves duplicate names', () => {
  expect(companies).toHaveLength(600)
  expect(new Set(companies.map(c => c.companyNumber)).size).toBe(600)
  expect(companies.filter(c => c.original.name === 'Manthan Logistics Private Limited')).toHaveLength(5)
  expect(companies.filter(c => c.oldName === null)).toHaveLength(510)
})

test('keeps display values intact and represents absent old names as null', () => {
  const company = companies.find(c => c.companyNumber === 'U63241UP2023PTC100000')
  expect(company?.original).toEqual({
    company_number: 'U63241UP2023PTC100000',
    name: 'Chandika Textiles Private Limited',
    old_name: '',
    state: 'Uttar Pradesh',
    incorporated: '2023-07-22',
    status: 'Strike Off',
    paid_up_capital_inr: '14200000',
  })
  expect(company?.oldName).toBeNull()
})

test('prepares current and previous names independently', () => {
  const company = companies.find(c => c.companyNumber === 'U91543WB1991PTC100411')
  expect(company?.original.old_name).toBe('Everline Foods Pvt Ltd')
  expect(company?.oldName).toEqual({
    literal: 'everline foods pvt ltd',
    normalized: 'everline foods private limited',
    compact: 'everlinefoodsprivatelimited',
    tokens: ['everline', 'foods', 'private', 'limited'],
  })
  expect(company?.name.tokens).toEqual(['quillon', 'agro', 'india', 'private', 'limited'])
})

test('preserves India and legal terms across punctuation, casing and whitespace', () => {
  const company = companies.find(c => c.original.name === 'Indrayani Packaging (India) Private Limited')
  const expected = 'indrayani packaging india private limited'
  expect(company?.name.normalized).toBe(expected)
  expect(normalizeName('  INDRAYANI-Packaging,\tIndia  Pvt.Ltd. ')).toBe(expected)
  expect(normalizeName('Pvtco Ltdx')).toBe('pvtco ltdx')
})

test('normalizes identifiers independently of legal abbreviations', () => {
  expect(normalizeCompanyNumber(' u63241 up 2023 pvt 100000 ')).toBe('U63241UP2023PVT100000')
})

test('applies the shared query limit before and after abbreviation expansion', () => {
  const boundary = 'a'.repeat(MAX_QUERY_LENGTH)
  expect(normalizeSearchQuery(` ${boundary} `)).toBe(boundary)
  expect(normalizeSearchQuery(boundary + 'a')).toBeNull()
  expect(normalizeSearchQuery(boundary.slice(4) + ' Pvt')).toBeNull()
  expect(normalizeSearchQuery('   ')).toBe('')
})

test('rejects duplicate identifiers after normalization', () => {
  const duplicate = csv.replace('U26441RJ1988PLC100137', ' u63241up2023ptc100000 ')
  expect(() => parseCompanies(duplicate)).toThrow('Duplicate company number: U63241UP2023PTC100000')
})

test.each(['', 'U63241UP2023PTC10000', 'U63241UP2023PTC10000X'])(
  'rejects invalid company number "%s"',
  value => {
    expect(() => parseCompanies(csv.replace('U63241UP2023PTC100000', value)))
      .toThrow('Invalid company number')
  },
)

test('rejects missing columns', () => {
  expect(() => parseCompanies(csv.replace('old_name', 'previous'))).toThrow('Missing CSV column: old_name')
})
