import csv from '../../data/companies.csv?raw'
import { parseCompanies } from './parseCompanies'

// Module initialization runs once, so all consumers share the prepared records.
export const companies = parseCompanies(csv)
