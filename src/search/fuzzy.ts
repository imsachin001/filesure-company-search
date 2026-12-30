// Damerau-Levenshtein with a sentinel row and column for unseen characters.
function withinDistance(a: string, b: string, limit: number): boolean {
  if (a === b) return true
  if (!limit || Math.abs(a.length - b.length) > limit) return false

  const max = a.length + b.length
  const d = Array.from({ length: a.length + 2 }, () => new Array<number>(b.length + 2).fill(max))
  for (let i = 0; i <= a.length; i++) d[i + 1]![1] = i
  for (let j = 0; j <= b.length; j++) d[1]![j + 1] = j

  const lastRow = new Map<string, number>()
  for (let i = 1; i <= a.length; i++) {
    let lastColumn = 0
    for (let j = 1; j <= b.length; j++) {
      const row = lastRow.get(b[j - 1]!) ?? 0
      const equal = a[i - 1] === b[j - 1]
      d[i + 1]![j + 1] = Math.min(
        d[i]![j]! + (equal ? 0 : 1),
        d[i]![j + 1]! + 1,
        d[i + 1]![j]! + 1,
        d[row]![lastColumn]! + (i - row - 1) + 1 + (j - lastColumn - 1),
      )
      if (equal) lastColumn = j
    }
    lastRow.set(a[i - 1]!, i)
  }
  return d[a.length + 1]![b.length + 1]! <= limit
}

export function isApproximateCin(query: string, cin: string): boolean {
  return query.length >= 20 && query.length <= 22 && withinDistance(query, cin, 1)
}

export function createFuzzyMatcher(query: string[]) {
  // Reuse comparisons for repeated words across both fields and all records.
  const matchers = query.map(word => {
    const limit = word.length <= 3 ? 0 : word.length <= 7 ? 1 : 2
    const cache = new Map<string, boolean>()
    return (token: string) => {
      const cached = cache.get(token)
      if (cached !== undefined) return cached
      const matches = withinDistance(word, token, limit)
      cache.set(token, matches)
      return matches
    }
  })

  return (tokens: readonly string[]): boolean => {
    if (matchers.length > tokens.length) return false
    const owners = new Map<number, number>()
    // Reassign an earlier word if this word needs the same token position.
    function assign(word: number, visited: Set<number>): boolean {
      return tokens.some((token, index) => {
        if (visited.has(index) || !matchers[word]!(token)) return false
        visited.add(index)
        const owner = owners.get(index)
        if (owner !== undefined && !assign(owner, visited)) return false
        owners.set(index, word)
        return true
      })
    }
    return matchers.every((_, index) => assign(index, new Set()))
  }
}
