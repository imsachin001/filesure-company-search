import { writeFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { companies } from '../src/search/companies'
import { searchCompanies } from '../src/search/searchCompanies'

const fields = ['name', 'old_name', 'company_number'] as const
type Field = typeof fields[number]
type Edit = 'deletion' | 'substitution' | 'transposition' | 'space deletion'
type Trial = { field: Field; source: string; edit: Edit; query: string }

// Stable sampling independent of row order. Never swap identical characters.
const seed = 42
let state = seed
function pick(size: number) {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return Math.floor(state / 2 ** 32 * size)
}

function mutate(source: string, edit: Edit) {
  const valid = [...source].map((_, i) => i).filter(i => {
    if (edit === 'space deletion') return source[i] === ' '
    if (!/[a-z0-9]/i.test(source[i]!)) return false
    if (edit !== 'transposition') return true
    return i + 1 < source.length && /[a-z0-9]/i.test(source[i + 1]!)
      && source[i]!.toLowerCase() !== source[i + 1]!.toLowerCase()
  })
  if (!valid.length) throw new Error(`No ${edit} possible for ${source}`)
  const i = valid[pick(valid.length)]!
  const c = source[i]!
  if (edit === 'transposition') return source.slice(0, i) + source[i + 1] + c + source.slice(i + 2)
  let replacement = ''
  if (edit === 'substitution') {
    const alphabet = /\d/.test(c) ? '0123456789' : 'abcdefghijklmnopqrstuvwxyz'
    const alternatives = alphabet.replace(c.toLowerCase(), '')
    replacement = alternatives[pick(alternatives.length)]!
    if (c === c.toUpperCase()) replacement = replacement.toUpperCase()
  }
  return source.slice(0, i) + replacement + source.slice(i + 1)
}

function generateTrials() {
  state = seed
  const trials: Trial[] = []
  for (const field of fields) {
    const sources = new Set(companies.map(c => c.original[field]).filter(Boolean))
    const edits: Edit[] = ['deletion', 'substitution', 'transposition']
    if (field !== 'company_number') edits.push('space deletion')
    for (const source of [...sources].sort()) {
      for (const edit of edits) trials.push({ field, source, edit, query: mutate(source, edit) })
    }
  }
  // Interleave fields so warm-up and CPU load don't favor one query type.
  for (let i = trials.length - 1; i > 0; i--) {
    const j = pick(i + 1)
    ;[trials[i], trials[j]] = [trials[j]!, trials[i]!]
  }
  return trials
}

function measure(trial: Trial) {
  const { query, source, field } = trial
  const start = performance.now()
  const results = searchCompanies(companies, query)
  const ms = performance.now() - start
  // Score against the original CSV, independently of the engine's match labels.
  const rank = results.findIndex(r => r.company.original[field] === source) + 1
  const first = results[0]
  return {
    ...trial, ms, rank: rank || null, count: results.length,
    first: first && {
      cin: first.company.companyNumber, name: first.company.original.name,
      oldName: first.company.original.old_name, field: first.matchedField, type: first.matchType,
    },
  }
}

function summarize(rows: { ms: number; rank: number | null; count: number }[]) {
  const times = rows.map(r => r.ms).sort((a, b) => a - b)
  const percentile = (p: number) => times[Math.ceil(p * times.length) - 1]!
  return {
    n: rows.length,
    top1: rows.filter(r => r.rank === 1).length,
    top5: rows.filter(r => r.rank !== null && r.rank <= 5).length,
    absent: rows.filter(r => r.rank === null).length,
    empty: rows.filter(r => !r.count).length,
    mean: times.reduce((a, b) => a + b, 0) / times.length,
    p50: percentile(.5), p95: percentile(.95), p99: percentile(.99),
  }
}

// Keep these separate so the seeded full-name benchmark is unchanged.
function partialTrials() {
  const pairs = new Set(companies.map(c => c.name.tokens.slice(0, 2).join(' ')))
  return [...pairs].sort().flatMap(source => {
    const [first, second] = source.split(' ') as [string, string]
    const typo = first.slice(0, 2) + first.slice(3)
    return [
      { source, kind: 'joined prefix', query: first + second },
      { source, kind: 'typo and prefix', query: typo + ' ' + second.slice(0, 3) },
    ]
  })
}

function measurePartial(trial: ReturnType<typeof partialTrials>[number]) {
  const start = performance.now()
  const results = searchCompanies(companies, trial.query)
  const ms = performance.now() - start
  const pair = (tokens: readonly string[]) => tokens.slice(0, 2).join(' ')
  const rank = results.findIndex(r => pair(r.company.name.tokens) === trial.source) + 1
  const otherPairs = results.filter(({ company }) =>
    pair(company.name.tokens) !== trial.source &&
    (!company.oldName || pair(company.oldName.tokens) !== trial.source))
  return { ...trial, ms, rank: rank || null, count: results.length,
    otherPairs: otherPairs.map(r => r.company.companyNumber) }
}

test('measure duplicate-aware retrieval and warm search latency', () => {
  const trials = generateTrials()
  expect(trials.every(t => t.source !== t.query)).toBe(true)
  for (const { query } of trials.slice(0, 100)) searchCompanies(companies, query)
  const rows = trials.map(measure)
  const main = rows.filter(r => r.edit !== 'space deletion')
  const groups: Record<string, typeof rows> = {
    main,
    names: main.filter(r => r.field !== 'company_number'),
  }
  for (const field of fields) groups[field] = main.filter(r => r.field === field)
  for (const edit of new Set(rows.map(r => r.edit))) {
    const edited = rows.filter(r => r.edit === edit)
    groups[edit] = edited
    for (const field of fields) {
      const subset = edited.filter(r => r.field === field)
      if (subset.length) groups[`${field} ${edit}`] = subset
    }
  }
  const summary: Record<string, ReturnType<typeof summarize>> = {}
  for (const [label, group] of Object.entries(groups)) summary[label] = summarize(group)
  const partial = partialTrials().map(measurePartial)
  for (const kind of new Set(partial.map(r => r.kind))) {
    summary[kind] = summarize(partial.filter(r => r.kind === kind))
  }
  console.table(Object.entries(summary).map(([group, s]) => ({
    group, n: s.n,
    'top-1 %': (100 * s.top1 / s.n).toFixed(2),
    'top-5 %': (100 * s.top5 / s.n).toFixed(2),
    'p50 ms': s.p50.toFixed(2), 'p95 ms': s.p95.toFixed(2),
  })))
  writeFileSync('benchmarks/results.json', JSON.stringify({ seed, summary, rows, partial }, null, 2))
})
