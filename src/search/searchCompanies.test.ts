import { expect, test } from 'vitest'
import { companies } from './companies'
import { createFuzzyScorer, resemblesCin } from './fuzzy'
import { parseCompanies } from './parseCompanies'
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

test('a lone U searches names, while U followed by a digit searches CIN prefixes', () => {
  const results = searchCompanies(companies, 'u')
  expect(results[0]?.company.original.name).toMatch(/^Udayan/)
  expect(results.every(r => r.matchedField !== 'company_number')).toBe(true)
  expect(results.length).toBeLessThan(companies.length)
  expect(matches('U6')).toContainEqual(['U63241UP2023PTC100000', 'company_number', 'prefix'])
  expect(resemblesCin('CHANDIKATEXTILESINDIA')).toBe(false)
  expect(resemblesCin('123456789012345678901')).toBe(false)
})

test('the CIN format check tolerates one edit at every position, including class changes', () => {
  const cin = 'U63241UP2023PTC100000'
  const variants = new Set([cin + 'X'])
  for (let i = 0; i < cin.length; i++) {
    const left = cin.slice(0, i)
    const right = cin.slice(i + 1)
    const other = /\d/.test(cin[i]!) ? 'X' : '8'
    variants.add(left + right)
    variants.add(left + other + right)
    variants.add(left + other + cin.slice(i))
    if (right && right[0] !== cin[i]) variants.add(left + right[0] + cin[i] + right.slice(1))
  }
  for (const variant of variants) {
    const type = cin.startsWith(variant) ? 'prefix' : 'approximate'
    expect(matches(variant), variant).toEqual([[cin, 'company_number', type]])
  }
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

test.each(['Manthan Logistics', 'ManthanLogistics', 'ManthanLog', 'Log Manthan', 'Manthn Log'])(
  'ranks all matching variants by extra tokens for %s', query => {
    const results = searchCompanies(companies, query)
    expect(results).toHaveLength(7)
    expect(results[0]?.company.original.name).toBe('Manthan Logistics Limited')
    expect(results[6]?.company.original.name).toBe('Manthan Logistics India Private Limited')
    expect(results).toEqual(searchCompanies([...companies].reverse(), query))
  },
)

test('joined prefixes and mixed typo searches work on previous names too', () => {
  expect(matches('HarbourlyElect')).toContainEqual(['U16488TG1997PTC100685', 'old_name', 'compactPrefix'])
  expect(matches('Harburly Ele')).toContainEqual(['U16488TG1997PTC100685', 'old_name', 'fuzzy'])
  expect(matches('Manthn Ele').map(row => row[0])).not.toContain('U16488TG1997PTC100685')
})

test('only the final token can be incomplete when a different token needs correction', () => {
  for (const query of ['Manthn L', 'Manthn Lo', 'Manthn Logist', 'Logistcs Man']) {
    expect(matches(query)).toContainEqual(['U16488TG1997PTC100685', 'name', 'fuzzy'])
  }
  expect(matches('Log Manthn')).toEqual([])
})

test.each(['Manthn Man', 'Manthn Log Log', 'Manthn Zzz', 'ManthanLogisticsXYZ', 'm a n t', 'a a r o'])(
  'partial matching rejects unrelated, repeated or fragmented terms in %s',
  query => expect(matches(query)).toEqual([]),
)

test('partial searches cannot discard unknown endings or reuse the first word', () => {
  const negatives = new Set<string>()
  for (const { name } of companies) {
    const [first, second] = name.tokens
    if (!first || !second) continue
    negatives.add(first + second + 'zzz')
    negatives.add(first.slice(0, 2) + first.slice(3) + ' ' + first.slice(0, -1))
  }
  expect([...negatives].filter(query => searchCompanies(companies, query).length)).toEqual([])
})

test.each(['...!', 'xyzqwerty', 'Manthan Manthn', 'Manthn Logistics Banana',
  'Mnthn Logistics', 'Manthan Lxgxsxics', 'U63241UP2023PTC100099', '100001'])(
  'rejects empty, unrelated or over-budget query "%s"',
  query => expect(matches(query)).toEqual([]),
)

test.each(['Manthn Logistcs', 'Logistics Manthna', 'Manthan Lxgistxcs'])(
  'matches all seven Manthan Logistics variants for "%s"',
  query => {
    const results = matches(query)
    expect(results).toHaveLength(7)
    expect(results[0]).toEqual(['U10105KL2018PLC137675', 'name', 'fuzzy'])
    expect(results[6]).toEqual(['U42931RJ2008PTC175761', 'name', 'fuzzy'])
    expect(results).toEqual(expect.arrayContaining(matches('Manthan Logistics').map(([cin]) => [cin, 'name', 'fuzzy'])))
  },
)

test('prefers fewer extra tokens across fields and current names on a tie', () => {
  const results = matches('Harbourly Electrcals')
  expect(results.slice(0, 2)).toEqual([
    ['U51316GJ2005PLC151786', 'name', 'fuzzy'],
    ['U24342WB1990PLC180556', 'old_name', 'fuzzy'],
  ])
  expect(results).toContainEqual(['U16488TG1997PTC100685', 'old_name', 'fuzzy'])
  expect(matches('Manthn Electrcals').map(row => row[0])).not.toContain('U16488TG1997PTC100685')
})

test('handles competing token assignments and short-token edit limits', () => {
  expect(createFuzzyScorer(['cats', 'cuts'])(['cats', 'cars'])).toBe(2)
  expect(createFuzzyScorer(['cats', 'cuts'])(['cuts', 'cats'])).toBe(0)
  expect(createFuzzyScorer(['cats', 'cuts'])(['cats', 'dogs'])).toBe(Infinity)
  expect(createFuzzyScorer(['cat'])(['cut'])).toBe(Infinity)
  expect(createFuzzyScorer(['cats'])(['cuts'])).toBe(1)
  expect(createFuzzyScorer(['abcdefgh'])(['xbcdefgy'])).toBe(2)
})

test('compact fallback handles lost boundaries in current and historical names', () => {
  expect(searchCompanies(companies, 'Lotusfield HealthcarePrivate Limited')[0]).toMatchObject({
    company: { original: { name: 'Lotusfield Healthcare Private Limited' } },
    matchedField: 'name', matchType: 'compact',
  })
  expect(matches('Girnar Foods PvtLtd')[0]).toEqual(['U17177GJ1985PTC173980', 'old_name', 'compact'])
  expect(matches('ManthanLogisticsPrivateLimited')).toHaveLength(5)
  // Exclude Manthan Logistics, whose old name contains Harbourly Electricals.
  expect(matches('ManthanElectricalsPrivateLimited')).toEqual([
    ['U64626RJ1994PTC147539', 'name', 'compact'],
    ['U44070UP2023PTC172199', 'old_name', 'compact'],
  ])
})

test('full-name context can recover a short deletion or a damaged suffix', () => {
  expect(searchCompanies(companies, 'Parvatiya Ago Private Limited')[0]).toMatchObject({
    company: { original: { name: 'Parvatiya Agro Private Limited' } },
    matchType: 'fuzzy', editDistance: 1,
  })
  for (const query of ['Girnar Foods vPt Ltd', 'Girnar Foods Pvt Ldt', 'Girnar Foods Pv Ltd']) {
    expect(matches(query)[0]).toEqual(['U17177GJ1985PTC173980', 'old_name', 'fuzzy'])
  }
})

test.each([
  'vPt', 'Ldt', 'Girnar Foods vPt', 'Girnar Foods vPt Ldt', 'Girnar Foods Pvt zzz',
  'Parvatiya Ago', 'Parvatiya Axe Private Limited', 'Parvtiya Ago Private Limited',
  'ManthanLogisticsPrivateLimitedExtra',
])('does not relax short or compact matching for "%s"', query => {
  expect(matches(query)).toEqual([])
})

test('fewer unmatched words break fuzzy ties before alphabetical order', () => {
  const results = searchCompanies(companies, 'Girnar Tradng Limited')
  expect(results[0]).toMatchObject({
    company: { original: { name: 'Girnar Trading Limited' } },
    matchType: 'fuzzy', editDistance: 1, unmatchedTokens: 0,
  })
})

test('the better old name can win within one record without returning it twice', () => {
  const data = parseCompanies(`company_number,name,old_name,state,incorporated,status,paid_up_capital_inr
U63241UP2023PTC100000,Logistacs,Logistics,Uttar Pradesh,2023-07-22,Active,100`)
  const results = searchCompanies(data, 'Logxstics')
  expect(results).toHaveLength(1)
  expect(results[0]).toMatchObject({ matchedField: 'old_name', matchType: 'fuzzy', editDistance: 1 })
})

test.each(['U63241UP2023PTC100001', 'U63241UP2032PTC100000',
  'U63241UP2023PC100000', 'U63241UP2023PTC1000000'])(
  'labels one-edit CIN "%s" as approximate',
  query => expect(matches(query)).toEqual([['U63241UP2023PTC100000', 'company_number', 'approximate']]),
)

test('literal CIN prefixes retain priority and exact CINs suppress nearby alternatives', () => {
  expect(matches('U63241UP2023PTC10000')).toEqual([['U63241UP2023PTC100000', 'company_number', 'prefix']])
  const company = companies.find(c => c.companyNumber === 'U63241UP2023PTC100000')!
  const nearby = { ...company, companyNumber: 'U63241UP2023PTC100001' }
  expect(searchCompanies([nearby, company], company.companyNumber)).toEqual([
    { company, matchedField: 'company_number', matchType: 'exact' },
  ])
})

test('rejects very long words and token lists before expensive matching', () => {
  expect(matches('a'.repeat(100_000))).toEqual([])
  expect(matches('Manthan '.repeat(50_000))).toEqual([])
})

test('empty queries browse alphabetically and support independent and combined filters', () => {
  const all = searchCompanies(companies, '')
  expect(all).toHaveLength(600)
  expect(all.every(r => r.matchType === 'browse' && r.matchedField === null)).toBe(true)
  expect(searchCompanies([...companies].reverse(), '   ')).toEqual(all)
  const state = 'Telangana'
  const status = 'Active'
  const inState = all.filter(r => r.company.original.state === state)
  expect(searchCompanies(companies, '', { state })).toEqual(inState)
  expect(searchCompanies(companies, '', { status })).toHaveLength(339)
  expect(searchCompanies(companies, ' ', { state, status })).toEqual(
    inState.filter(r => r.company.original.status === status),
  )
})

test.each(['Manthan Logistics', 'Manthn Logistcs', 'Manthan Logistics Private Limited'])(
  'combined filters preserve relevance and match metadata for %s',
  query => {
    const filters = { state: 'Telangana', status: 'Active' }
    const results = searchCompanies(companies, query, filters)
    expect(results).toHaveLength(2)
    expect(results).toEqual(searchCompanies(companies, query).filter(({ company }) =>
      company.original.state === filters.state && company.original.status === filters.status))
    expect(searchCompanies(companies, query, { ...filters, status: 'Strike Off' })).toEqual([])
  },
)

const fixture = parseCompanies(`company_number,name,old_name,state,incorporated,status,paid_up_capital_inr
U63241UP2023PTC100000,Logistacs,,Uttar Pradesh,2023-07-22,Strike Off,100
U63241AP2023PTC100000,Logistics,,Andhra Pradesh,2023-07-22,Active,100
U63241UP2023PTC100001,Alpha,Logistacs,Uttar Pradesh,2023-07-22,Active,100
U63241UP2023PTC100002,Beta,Logistics,Uttar Pradesh,2023-07-22,Active,100`)

test('filtering out an exact identifier never exposes approximate alternatives', () => {
  const cin = 'u63241up2023ptc100000'
  expect(searchCompanies(fixture, cin, { status: 'Active' })).toEqual([])
  const filters = { state: 'Andhra Pradesh', status: 'Active' }
  expect(searchCompanies(fixture.slice(1), cin, filters)[0]?.matchType).toBe('approximate')
  expect(searchCompanies(fixture, cin, { state: filters.state })).toEqual([])
  expect(searchCompanies(fixture, cin, filters)).toEqual([])
  expect(searchCompanies(fixture, cin, { status: 'Strike Off' })[0]?.matchType).toBe('exact')
  expect(searchCompanies(fixture, 'U63241UP2023PTC100009', { status: 'Active' })).toHaveLength(2)
})

test('fewer edits beat field priority and alphabetical order', () => {
  const results = searchCompanies(fixture, 'Logxstics')
  expect(results.map(r => [r.company.original.name, r.matchType === 'fuzzy' && r.editDistance]))
    .toEqual([['Logistics', 1], ['Beta', 1], ['Logistacs', 2], ['Alpha', 2]])
  expect(searchCompanies(fixture, 'Logxstics', { status: 'Active' }))
    .toEqual(results.filter(r => r.company.original.status === 'Active'))
})
