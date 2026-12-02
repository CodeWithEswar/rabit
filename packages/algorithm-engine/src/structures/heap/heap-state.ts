export type HeapMode = "max" | "min"

export type HeapSortPhase =
  | "ready"
  | "building-heap"
  | "heap-built"
  | "extracting-root"
  | "restoring-heap"
  | "completed"

export type HeapInvariantStatus =
  | "idle"
  | "construction-in-progress"
  | "subtree-restored"
  | "complete-heap-valid"
  | "restoration-in-progress"
  | "complete-heap-restored"
  | "execution-complete"

export interface HeapViolation {
  parentIndex: number
  childIndex: number
  parentValue: number
  childValue: number
  childSide: "left" | "right"
}

export interface HeapInvariantReport {
  status: HeapInvariantStatus
  mode: HeapMode
  heapSize: number
  checkedEdges: number
  validEdges: number
  violations: HeapViolation[]
  valid: boolean
  note: string
}

export interface HeapState {
  mode: HeapMode
  phase: HeapSortPhase
  heapSize: number
  buildIndex: number | null
  rootIndex: number | null
  leftChildIndex: number | null
  rightChildIndex: number | null
  candidateIndex: number | null
  extractionIndex: number | null
  siftPath: number[]
  siftOrigin: "construction" | "extraction" | null
  restoredSubtreeRoots: number[]
  totalInternalNodes: number
  processedInternalNodes: number
  completedExtractions: number
  maxSiftDepth: number
  constructionComparisons: number
  constructionSwaps: number
  extractionComparisons: number
  extractionSwaps: number
  rootExtractionSwaps: number
  restorationSwaps: number
  lastComparisonNote: string | null
  lastTerminationReason: string | null
  lastInvariant: HeapInvariantReport | null
}

/** Returns parent index `floor((i - 1) / 2)` for 0-based heap indexing, or `null` at root 0. */
export function heapParentIndex(index: number): number | null {
  if (index <= 0) return null
  return Math.floor((index - 1) / 2)
}

/** Returns left child index `2i + 1`, or `null` when out of `heapSize` bounds if provided. */
export function heapLeftChildIndex(index: number, heapSize?: number): number | null {
  if (index < 0) return null
  const left = 2 * index + 1
  if (heapSize !== undefined && left >= heapSize) return null
  return left
}

/** Returns right child index `2i + 2`, or `null` when out of `heapSize` bounds if provided. */
export function heapRightChildIndex(index: number, heapSize?: number): number | null {
  if (index < 0) return null
  const right = 2 * index + 2
  if (heapSize !== undefined && right >= heapSize) return null
  return right
}

/** Returns 0-based depth of index `i` in a complete binary tree. */
export function heapNodeDepth(index: number): number {
  if (index <= 0) return 0
  return Math.floor(Math.log2(index + 1))
}

/** Returns 0-based horizontal slot within the node's level. */
export function heapNodeLevelPosition(index: number): number {
  const depth = heapNodeDepth(index)
  const levelStart = 2 ** depth - 1
  return index - levelStart
}

/** Returns `floor(n / 2) - 1`, the highest internal node index for bottom-up construction. */
export function heapLastInternalIndex(length: number): number {
  return Math.floor(length / 2) - 1
}

/** Height (edges on longest root-to-leaf path): `floor(log2(n))` for `n > 0`, `null` for `0`. */
export function heapHeight(length: number): number | null {
  if (length <= 0) return null
  return Math.floor(Math.log2(length))
}

/** Strict priority comparison for canonical heap modes; equal values do not trigger swaps. */
export function hasHigherHeapPriority(
  mode: HeapMode,
  candidateValue: number,
  incumbentValue: number,
): boolean {
  return mode === "max"
    ? candidateValue > incumbentValue
    : candidateValue < incumbentValue
}

export function heapModeOperator(mode: HeapMode): ">" | "<" {
  return mode === "max" ? ">" : "<"
}

export function heapInvariantOperator(mode: HeapMode): ">=" | "<=" {
  return mode === "max" ? ">=" : "<="
}

/**
 * Pure diagnostic checker verifying `a[parent(i)] >= a[i]` (max-heap) or `<=` (min-heap)
 * across active indices `[0, heapSize)` without touching canonical execution metrics.
 */
export function verifyHeapProperty(
  values: readonly number[],
  heapSize: number,
  mode: HeapMode,
  status: HeapInvariantStatus = "complete-heap-valid",
  note?: string,
): HeapInvariantReport {
  const safeSize = Math.max(0, Math.min(values.length, heapSize))
  const violations: HeapViolation[] = []
  let checkedEdges = 0

  for (let i = 1; i < safeSize; i++) {
    const p = Math.floor((i - 1) / 2)
    checkedEdges += 1
    const pv = values[p]!
    const cv = values[i]!
    const violates = mode === "max" ? pv < cv : pv > cv
    if (violates) {
      violations.push({
        parentIndex: p,
        childIndex: i,
        parentValue: pv,
        childValue: cv,
        childSide: i === 2 * p + 1 ? "left" : "right",
      })
    }
  }

  const validEdges = checkedEdges - violations.length
  const valid = violations.length === 0
  return {
    status,
    mode,
    heapSize: safeSize,
    checkedEdges,
    validEdges,
    violations,
    valid,
    note:
      note ??
      (safeSize <= 1
        ? `Heap of size ${safeSize} satisfies the ${mode}-heap invariant trivially.`
        : valid
          ? `All ${checkedEdges} active parent-child edge(s) satisfy ${mode}-heap order (${heapInvariantOperator(mode)}).`
          : `${violations.length} of ${checkedEdges} active edge(s) currently violate ${mode}-heap order.`),
  }
}

export function classifyArrayHeapModes(values: readonly number[]): {
  isValidMaxHeap: boolean
  isValidMinHeap: boolean
  maxViolations: HeapViolation[]
  minViolations: HeapViolation[]
} {
  const maxReport = verifyHeapProperty(values, values.length, "max")
  const minReport = verifyHeapProperty(values, values.length, "min")
  return {
    isValidMaxHeap: maxReport.valid,
    isValidMinHeap: minReport.valid,
    maxViolations: maxReport.violations,
    minViolations: minReport.violations,
  }
}

/** Deterministic in-place helper used by presets and invariant checks to heapify an array. */
export function buildValidHeapArray(values: readonly number[], mode: HeapMode): number[] {
  const a = [...values]
  const n = a.length
  for (let start = heapLastInternalIndex(n); start >= 0; start--) {
    let root = start
    while (2 * root + 1 < n) {
      let best = root
      const left = 2 * root + 1
      const right = left + 1
      if (hasHigherHeapPriority(mode, a[left]!, a[best]!)) {
        best = left
      }
      if (right < n && hasHigherHeapPriority(mode, a[right]!, a[best]!)) {
        best = right
      }
      if (best === root) break
      const tmp = a[root]!
      a[root] = a[best]!
      a[best] = tmp
      root = best
    }
  }
  return a
}

export function createInitialHeapState(
  elementCount: number,
  mode: HeapMode = "max",
): HeapState {
  const totalInternalNodes = Math.max(0, Math.floor(elementCount / 2))
  return {
    mode,
    phase: elementCount <= 1 ? "completed" : "ready",
    heapSize: elementCount,
    buildIndex: null,
    rootIndex: null,
    leftChildIndex: null,
    rightChildIndex: null,
    candidateIndex: null,
    extractionIndex: null,
    siftPath: [],
    siftOrigin: null,
    restoredSubtreeRoots: [],
    totalInternalNodes,
    processedInternalNodes: 0,
    completedExtractions: 0,
    maxSiftDepth: 0,
    constructionComparisons: 0,
    constructionSwaps: 0,
    extractionComparisons: 0,
    extractionSwaps: 0,
    rootExtractionSwaps: 0,
    restorationSwaps: 0,
    lastComparisonNote: null,
    lastTerminationReason: null,
    lastInvariant:
      elementCount > 0
        ? verifyHeapProperty([], 0, mode, "idle", "Ready for bottom-up Floyd construction.")
        : null,
  }
}
