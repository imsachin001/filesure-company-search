// Damerau-Levenshtein with a sentinel row and column for unseen characters.
function distance(a: string, b: string, limit: number): number {
  if (a === b) return 0
  if (!limit || Math.abs(a.length - b.length) > limit) return Infinity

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
  const edits = d[a.length + 1]![b.length + 1]!
  return edits <= limit ? edits : Infinity
}

export function isApproximateCin(query: string, cin: string): boolean {
  return query.length >= 20 && query.length <= 22 && distance(query, cin, 1) === 1
}

export function createFuzzyScorer(query: readonly string[]) {
  // Reuse comparisons for repeated words across both fields and all records.
  const matchers = query.map(word => {
    const limit = word.length <= 3 ? 0 : word.length <= 7 ? 1 : 2
    const cache = new Map<string, number>()
    return (token: string) => {
      const cached = cache.get(token)
      if (cached !== undefined) return cached
      const edits = distance(word, token, limit)
      cache.set(token, edits)
      return edits
    }
  })

  return (tokens: readonly string[]): number => {
    if (matchers.length > tokens.length) return Infinity
    const used = new Set<number>()
    let best = Infinity
    // Names are short. Only explore assignments that can improve the total.
    function assign(word: number, total: number) {
      const score = matchers[word]
      if (!score) {
        best = total
        return
      }
      tokens.forEach((token, index) => {
        if (used.has(index)) return
        const next = total + score(token)
        if (next >= best) return
        used.add(index)
        assign(word + 1, next)
        used.delete(index)
      })
    }
    assign(0, 0)
    return best
  }
}
