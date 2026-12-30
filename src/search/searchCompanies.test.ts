import { expect, test } from 'vitest'
import { companies } from './companies'
import { searchCompanies } from './searchCompanies'

function matches(query: string) {
  return searchCompanies(companies, query).map(({ company, matchedField, matchType }) =>
    [company.companyNumber, matchedField, matchType])
}

test('matches a full CIN, a shared prefix and a six-digit registration suffix', () => {
  expect(matches(' u63241up2023ptc100000 ')).toEqual([
    ['U63241UP2023PTC100000', 'company_number', 'exact'],
  ])
  expect(matches('U632')).toEqual([
    ['U63241UP2023PTC100000', 'company_number', 'prefix'],
    ['U63232DL2013PTC153293', 'company_number', 'prefix'],
  ])
  expect(matches('100000')).toEqual([
    ['U63241UP2023PTC100000', 'company_number', 'registration'],
  ])
  expect(matches('00000')).toEqual([])
})

test('orders identical names by state then CIN, regardless of status or input order', () => {
  const query = 'Manthan Logistics Private Limited'
  const results = searchCompanies(companies, query)
  expect(results.map(r => r.company.companyNumber)).toEqual([
    'U41667KA1994PTC104110',
    'U36240MH2012PTC125756',
    'U10578RJ2006PTC147813',
    'U16488TG1997PTC100685',
    'U98736TG2000PTC157129',
    'U42931RJ2008PTC175761', // Manthan Logistics India Private Limited
  ])
  expect(results.map(r => r.matchType)).toEqual([
    'exact', 'exact', 'exact', 'exact', 'exact', 'tokens',
  ])
  expect(searchCompanies([...companies].reverse(), query)).toEqual(results)
  expect(searchCompanies(companies, 'manthan logistics pvt. ltd.')).toEqual(
    results.map(result => result.matchType === 'exact' ? { ...result, matchType: 'normalized' } : result),
  )
})

test('orders current, literal previous and abbreviated previous names', () => {
  expect(matches('Harbourly Electricals Private Limited')).toEqual([
    ['U78609RJ2019PTC145210', 'name', 'exact'],
    ['U16488TG1997PTC100685', 'old_name', 'exact'],
    ['U80635KL2019PTC169733', 'old_name', 'normalized'],
    ['U35672MH2006PTC114659', 'name', 'tokens'],
  ])
})

test('normalized current names precede both literal old-name collisions', () => {
  expect(matches('Aarohan Foods Pvt Ltd')).toEqual([
    ['U26090DL2003PTC124112', 'name', 'normalized'],
    ['U30439MH2002PTC168500', 'name', 'normalized'],
    ['U96869UP1985PTC178638', 'old_name', 'exact'],
    ['U86370TN2015PTC152471', 'old_name', 'exact'],
  ])
})

test('ranks current prefixes before old prefixes and keeps only the best field', () => {
  expect(matches('Aarohan Foo').map(row => row.slice(1))).toEqual([
    ['name', 'prefix'], ['name', 'prefix'],
    ['old_name', 'prefix'], ['old_name', 'prefix'],
  ])
  expect(matches('Private Limited').filter(row => row[0] === 'U16488TG1997PTC100685'))
    .toEqual([['U16488TG1997PTC100685', 'name', 'substring']])
})

test('supports reordered token prefixes without reusing tokens or mixing fields', () => {
  const results = matches('Log Manthan')
  expect(results).toHaveLength(7)
  expect(results.every(row => row[2] === 'tokens')).toBe(true)
  expect(matches('Manthan Manth')).toEqual([])
  expect(matches('Manthan Electricals').map(row => row[0])).not.toContain('U16488TG1997PTC100685')
})

test.each(['', '   ', '...!', 'Manthn Logistcs', 'U63241UP2023PTC100001'])(
  'returns no results for an empty or misspelled query "%s"',
  query => expect(matches(query)).toEqual([]),
)
