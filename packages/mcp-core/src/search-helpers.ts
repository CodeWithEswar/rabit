export const SEARCH_SYNONYM_MAP: Readonly<Record<string, readonly string[]>> = {
  dsa: ["data structures", "algorithms", "complexity"],
  bst: ["binary search tree", "binary tree", "search tree"],
  bfs: ["breadth first search", "breadth-first search", "graph traversal"],
  dfs: ["depth first search", "depth-first search", "graph traversal"],
  dp: ["dynamic programming", "memoization", "tabulation"],
  os: ["operating systems", "processes", "threads", "scheduling"],
  dbms: ["database management", "sql", "transactions", "normalization"],
  mdx: ["markdown", "documentation", "frontmatter", "authoring"],
  mcp: ["model context protocol", "oauth", "tools", "resources", "prompts"],
  ui: ["design system", "components", "interface", "tokens"],
  theme: ["appearance", "dark", "light", "palette", "studio"],
  a11y: ["accessibility", "keyboard", "aria", "contrast"],
  quicksort: ["quick sort", "partition", "lomuto"],
  mergesort: ["merge sort", "divide and conquer", "stable merge"],
  heapsort: ["heap sort", "binary heap", "sift down"],
  bucketsort: ["bucket sort", "distribution sort", "scatter gather"],
  radixsort: ["radix sort", "lsd", "counting sort"],
  shellsort: ["shell sort", "gap sequence", "knuth", "hibbard"],
  combsort: ["comb sort", "shrink factor", "gap reduction"],
  "cocktail": ["cocktail shaker sort", "bidirectional bubble sort", "shaker sort"],
  "count": ["counting sort", "prefix sum", "histogram"],
}

/**
 * Escapes arbitrary strings before constructing regular expressions.
 */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Normalizes and tokenizes search text while preserving technical symbols
 * such as `c++`, `c#`, `o(n)`, `http/2`, and dotted API identifiers.
 */
export function tokenizeTechnicalSearch(value: string): string[] {
  const lowered = value.trim().toLowerCase()
  if (!lowered) return []

  const rawChunks = lowered.split(/\s+/).filter(Boolean)
  const tokens: string[] = []
  const seen = new Set<string>()

  const push = (token: string) => {
    let clean = token.replace(/^[([{'"`,:;!?]+|[\]}'"`,:;!?]+$/g, "")
    if (clean.endsWith(")") && !clean.includes("(")) {
      clean = clean.slice(0, -1)
    }
    if (!clean) return
    // Keep 2+ char terms plus meaningful single-char technical tokens (`c`, `o`).
    if (clean.length < 2 && clean !== "c" && clean !== "o") return
    if (!seen.has(clean)) {
      seen.add(clean)
      tokens.push(clean)
    }
  }

  for (const chunk of rawChunks) {
    push(chunk)

    // Preserve technical notations explicitly alongside split subtokens.
    if (/[+#/.()]/.test(chunk)) {
      const subParts = chunk.split(/[^a-z0-9+#.-]+/).filter(Boolean)
      for (const part of subParts) {
        push(part)
      }
      const alphaParts = chunk.split(/[^a-z0-9]+/).filter(Boolean)
      for (const part of alphaParts) {
        push(part)
      }
    }
  }

  return tokens
}

/**
 * Expands recognized computer-science abbreviations into lower-weight synonym
 * phrases and subtokens while keeping user input tokens distinct.
 */
export function expandTechnicalSynonyms(queryTokens: readonly string[]): {
  phrases: string[]
  tokens: string[]
} {
  const phrases: string[] = []
  const phraseSet = new Set<string>()
  const tokens: string[] = []
  const tokenSet = new Set<string>(queryTokens)

  for (const token of queryTokens) {
    const synonyms = SEARCH_SYNONYM_MAP[token]
    if (!synonyms) continue
    for (const phrase of synonyms) {
      if (!phraseSet.has(phrase)) {
        phraseSet.add(phrase)
        phrases.push(phrase)
      }
      for (const sub of tokenizeTechnicalSearch(phrase)) {
        if (!tokenSet.has(sub)) {
          tokenSet.add(sub)
          tokens.push(sub)
        }
      }
    }
  }

  return { phrases, tokens }
}
