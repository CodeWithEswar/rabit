import type { ComplexityDefinition } from "../../../core/contracts"

export const ARRAY_DELETION_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) end deletion (p = n - 1, no resize)",
  averageTime: "Θ(n) · E[S] = (n - 1) / 2 shifts",
  worstTime: "Θ(n) · S = n - 1 at index 0 (Θ(C' + k) with shrink)",
  auxiliarySpace: "Θ(1) kernel (Θ(r) removed output, Θ(C') optional shrink)",
  stable: true,
  inPlace: true,
  adaptive: true,
  recursive: false,
  strategy: "left-shift-compaction-shrinking",
  comparisonModel: "non-comparison",
  assumptions: [
    "Valid indexed deletion satisfies 0 <= p <= n - 1 inside allocated capacity C >= n.",
    "Left-shift copying executes A[i] <- A[i + 1] for i = p..n - 2, then clears A[n - 1] = EMPTY and updates logical length to n - 1.",
    "First-occurrence value deletion runs Linear Search (reads = p + 1, comparisons = p + 1) followed by indexed deletion (removed read 1, shifts = n - p - 1), yielding total reads n + 1 when present.",
    "All-occurrences value deletion runs single-pass Θ(n) read/write compaction preserving original relative order and element identities.",
    "Optional quarter-full shrinking runs at most once per deletion when C > 1 and 4 * n <= C, resizing to newCapacity = max(1, n, floor(C / 2)) in Θ(C' + k) time.",
  ],
  explanation:
    "Deleting from the end (p = n - 1) avoids shifting cleanly in Θ(1) without resizing. Arbitrary indexed deletion shifts n - p - 1 suffix elements left (average (n - 1) / 2 shifts). Deleting all occurrences uses two pointers (read and write) to compact surviving elements in a single Θ(n) pass rather than O(n^2) repeated shifting.",
}

export interface IndexedDeletionCostSummary {
  n: number
  p: number
  shifts: number
  readsWithoutShrink: number
  writesWithoutShrink: number
  clearsWithoutShrink: number
  finalLength: number
  occupancyPercentAfter: number
  shouldShrink: boolean
  targetCapacity: number
  relocationCopies: number
}

export function computeIndexedDeletionCost(params: {
  n: number
  p: number
  capacity: number
  storageMode: "fixed" | "dynamic"
  shrinkPolicy: "disabled" | "quarter-full"
}): IndexedDeletionCostSummary {
  const n = Math.max(1, Math.trunc(params.n))
  const p = Math.max(0, Math.min(n - 1, Math.trunc(params.p)))
  const capacity = Math.max(n, Math.trunc(params.capacity))
  const shifts = n - p - 1
  const finalLength = n - 1

  const canShrink =
    params.storageMode === "dynamic" &&
    params.shrinkPolicy === "quarter-full" &&
    capacity > 1 &&
    4 * finalLength <= capacity
  const candidateCap = canShrink
    ? Math.max(1, finalLength, Math.floor(capacity / 2))
    : capacity
  const shouldShrink = canShrink && candidateCap < capacity
  const targetCapacity = shouldShrink ? candidateCap : capacity
  const relocationCopies = shouldShrink ? finalLength : 0

  return {
    n,
    p,
    shifts,
    readsWithoutShrink: shifts + 1,
    writesWithoutShrink: shifts,
    clearsWithoutShrink: 1,
    finalLength,
    occupancyPercentAfter:
      capacity === 0 ? 100 : Math.round((finalLength / capacity) * 100),
    shouldShrink,
    targetCapacity,
    relocationCopies,
  }
}
