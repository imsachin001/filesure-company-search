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
