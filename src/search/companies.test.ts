import Papa from 'papaparse'
import { expect, test } from 'vitest'
import csv from '../../data/companies.csv?raw'

test('the company CSV has the fields needed for search', () => {
  const { data, errors, meta } = Papa.parse(csv, {
    header: true,
    skipEmptyLines: true,
  })

  expect(errors).toEqual([])
  expect(data.length).toBeGreaterThan(0)
  expect(meta.fields).toEqual(expect.arrayContaining(['company_number', 'name', 'old_name']))
})
