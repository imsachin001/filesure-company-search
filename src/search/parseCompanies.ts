import Papa from 'papaparse'
import { compactName, normalizeCompanyNumber, normalizeName } from './normalize'

const columns = [
  'company_number', 'name', 'old_name', 'state',
  'incorporated', 'status', 'paid_up_capital_inr',
] as const

type CompanyRow = Readonly<Record<(typeof columns)[number], string>>

type PreparedName = {
  readonly literal: string
  readonly normalized: string
  readonly compact: string
  readonly tokens: readonly string[]
}

export interface Company {
  readonly original: CompanyRow
  readonly companyNumber: string
  readonly name: PreparedName
  readonly oldName: PreparedName | null
}

function prepareName(value: string): PreparedName | null {
  const normalized = normalizeName(value)
  if (!normalized) return null
  return {
    literal: value.trim().toLowerCase(),
    normalized,
    compact: compactName(normalized),
    tokens: normalized.split(' '),
  }
}

export function parseCompanies(csv: string): readonly Company[] {
  const { data, errors, meta } = Papa.parse<CompanyRow>(csv, {
    header: true,
    skipEmptyLines: 'greedy',
  })

  if (errors.length) {
    throw new Error(`Invalid company CSV: ${errors[0]?.message}`)
  }
  for (const column of columns) {
    if (!meta.fields?.includes(column)) {
      throw new Error(`Missing CSV column: ${column}`)
    }
  }

  const seen = new Set<string>()
  return data.map((original, index) => {
    const companyNumber = normalizeCompanyNumber(original.company_number)
    if (!/^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(companyNumber)) {
      throw new Error(`Invalid company number in record ${index + 1}: ${original.company_number}`)
    }
    if (seen.has(companyNumber)) {
      throw new Error(`Duplicate company number: ${companyNumber}`)
    }
    seen.add(companyNumber)

    const name = prepareName(original.name)
    if (!name) throw new Error(`Missing company name for ${companyNumber}`)

    return { original, companyNumber, name, oldName: prepareName(original.old_name) }
  })
}
