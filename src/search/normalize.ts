export const MAX_QUERY_LENGTH = 256

// Check both the entered text and the expanded form used for matching.
export function normalizeSearchQuery(query: string): string | null {
  if (query.trim().length > MAX_QUERY_LENGTH) return null
  const normalized = normalizeName(query)
  return normalized.length > MAX_QUERY_LENGTH ? null : normalized
}

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
}

// Expand legal endings even when a missing space joined them to another word.
export function compactName(normalized: string): string {
  return normalized.replaceAll(' ', '')
    .replace(/ltd$/, 'limited')
    .replace(/pvtlimited$/, 'privatelimited')
}

export function normalizeCompanyNumber(value: string): string {
  return value.toUpperCase().replace(/\s+/g, '')
}
