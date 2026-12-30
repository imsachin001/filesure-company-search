export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
}

export function normalizeCompanyNumber(value: string): string {
  return value.toUpperCase().replace(/\s+/g, '')
}
