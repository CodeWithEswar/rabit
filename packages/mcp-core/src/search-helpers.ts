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
  linearsearch: ["linear search", "sequential search", "linear scan"],
  binarysearch: ["binary search", "half-interval search", "lower bound", "upper bound"],
  jumpsearch: ["jump search", "block search", "square root search"],
  interpolationsearch: ["interpolation search", "value estimation", "uniform probe"],
  exponentialsearch: ["exponential search", "doubling search", "galloping search"],
  fibonaccisearch: ["fibonacci search", "golden ratio search", "offset search"],
  ternarysearch: ["ternary search", "three-way search", "dual midpoint search"],
  hashsearch: ["hash-based search", "hash table", "separate chaining", "linear probing"],
  hashing: ["hash-based search", "hash bucket", "load factor", "collision resolution"],
  arraytraversal: ["array traversal", "forward traversal", "reverse traversal", "strided scan", "arrays"],
  strided: ["array traversal", "stride", "strided traversal", "skip elements"],
  memoryaddress: ["array traversal", "contiguous memory", "simulated address", "byte offset"],
  arrayinsertion: ["array insertion", "array insert", "right shift", "array capacity", "logical length"],
  dynamicarray: ["array insertion", "dynamic capacity", "geometric doubling", "memory relocation", "amortized"],
  amortized: ["array insertion", "amortized complexity", "array append", "dynamic array"],
  arraydeletion: ["array deletion", "left shift", "stable compaction", "array remove"],
  arrayreversal: ["array reversal", "two-pointer swap", "reverse subarray", "involution"],
  arrayrotation: ["array rotation", "cyclic shift", "juggling algorithm", "three-reversal"],
  prefixsum: ["prefix sum", "cumulative sum", "range query", "exclusive prefix"],
  cumulativesum: ["prefix sum", "suffix sum", "cumulative computation", "range query"],
  suffixsum: ["suffix sum", "reverse cumulative", "equilibrium index", "partition split"],
  equilibrium: ["suffix sum", "equilibrium index", "pivot index", "prefix suffix"],
  differencearray: ["difference array", "range update", "boundary cancellation", "deferred reconstruction"],
  twopointers: ["two pointers", "pair sum", "sorted pair search", "opposite pointers"],
  slidingwindow: ["sliding window", "fixed window", "rolling sum", "variable window"],
  kadane: ["kadane", "maximum subarray", "contiguous sum", "dynamic programming"],
  dutchnationalflag: ["dutch national flag", "sort colors", "three-way partition", "dnf"],
  dnf: ["dutch national flag", "sort colors", "three-way partition"],
  sortcolors: ["dutch national flag", "three-way partition", "sort 0s 1s 2s"],
  linkedlist: ["linked list", "linked lists", "linked list traversal", "singly linked list", "doubly linked list", "circular linked list"],
  linkedlists: ["linked list", "linked lists", "nodes and references", "linked list traversal"],
  singlylinked: ["singly linked list", "linked list traversal", "next pointer"],
  doublylinked: ["doubly linked list", "linked list traversal", "prev pointer", "bidirectional traversal"],
  circularlinked: ["circular linked list", "linked list traversal", "ring buffer", "tail next head"],
  linkedlistinsertion: ["linked list insertion", "insert at head", "insert at tail", "insert at index", "sorted linked list insertion", "node allocation", "pointer rewiring"],
  linkedlistdeletion: ["linked list deletion", "delete head", "delete tail", "delete node", "delete all occurrences", "node release", "pointer rewiring"],
  linkedlistreversal: ["linked list reversal", "reverse linked list", "iterative reversal", "recursive reversal", "reverse doubly linked list", "reverse circular linked list", "reverse sublist"],
  pointerrewiring: ["pointer rewiring", "linked list insertion", "linked list deletion", "linked list reversal"],
  findmiddlenode: ["find middle node", "middle of linked list", "fast and slow pointers", "tortoise and hare"],
  cycledetection: ["cycle detection", "floyd cycle detection", "detect loop in linked list", "tortoise and hare", "cycle entry"],
  cycleremoval: ["cycle removal", "remove cycle", "break cycle", "remove loop in linked list"],
  floyd: ["floyd cycle detection", "tortoise and hare", "cycle removal", "entry detection"],
  mergesortedlists: ["merge sorted linked lists", "merge two sorted lists", "stable linked list merge"],
  removenthnode: ["remove nth node from end", "nth from end", "fixed gap two pointer"],
  linkedlistintersection: ["intersection of linked lists", "y intersection", "shared node identity", "pointer switching"],
  memorymodel: ["linked list memory model", "noncontiguous heap", "pointer overhead", "alignment padding", "cache locality"],
  dummysentinel: ["dummy sentinel", "pre-head sentinel", "linked list fundamentals", "remove nth node from end"],
  choosinglinkedlist: ["choosing a linked list", "singly vs doubly", "array vs linked list", "lru cache"],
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
