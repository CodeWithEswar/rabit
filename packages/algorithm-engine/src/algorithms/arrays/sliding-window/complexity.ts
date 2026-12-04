import type { ComplexityDefinition } from "../../../core/contracts"
import type { SlidingWindowMode } from "../../../structures/arrays/sliding-window-state"

export interface SlidingWindowModeComplexity {
  mode: SlidingWindowMode
  timeComplexity: string
  auxiliarySpace: string
  outputSpace: string
  inPlace: boolean
  notes: string
}

export const SLIDING_WINDOW_MODE_COMPLEXITIES: Record<
  SlidingWindowMode,
  SlidingWindowModeComplexity
> = {
  "maximum-fixed-sum": {
    mode: "maximum-fixed-sum",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputSpace: "Θ(n - k + 1) if window sums retained",
    inPlace: true,
    notes: "2n - k reads, n additions, n - k subtractions, n - k + 1 complete windows.",
  },
  "minimum-fixed-sum": {
    mode: "minimum-fixed-sum",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputSpace: "Θ(n - k + 1) if window sums retained",
    inPlace: true,
    notes: "Identical rolling-sum kernel with strict < minimum tie handling.",
  },
  "maximum-average": {
    mode: "maximum-average",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputSpace: "Θ(1)",
    inPlace: true,
    notes: "Maximizes integer rolling sum and executes one sum / k division.",
  },
  "first-negative": {
    mode: "first-negative",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "O(k)",
    outputSpace: "Θ(n - k + 1)",
    inPlace: false,
    notes: "Bounded circular queue stores only negative indices inside [left, right].",
  },
  "distinct-count": {
    mode: "distinct-count",
    timeComplexity: "Expected O(n)",
    auxiliarySpace: "O(min(k, sigma))",
    outputSpace: "Θ(n - k + 1)",
    inPlace: false,
    notes: "Deletes zero-frequency map keys immediately so frequency.size equals live distinct count.",
  },
  "maximum-consecutive-ones": {
    mode: "maximum-consecutive-ones",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputSpace: "Θ(1)",
    inPlace: true,
    notes: "Maintains a single zero counter on binary values within flip budget K.",
  },
  "longest-unique-substring": {
    mode: "longest-unique-substring",
    timeComplexity: "Expected O(n)",
    auxiliarySpace: "O(sigma)",
    outputSpace: "Θ(1) range / O(n) substring copy",
    inPlace: false,
    notes: "Code-point frequency contraction or direct O(1) last-seen pointer jump (never backward).",
  },
  "at-most-k-distinct": {
    mode: "at-most-k-distinct",
    timeComplexity: "Expected O(n)",
    auxiliarySpace: "O(sigma)",
    outputSpace: "Θ(1) range",
    inPlace: false,
    notes: "Contracts left whenever map.size > K.",
  },
  "exactly-k-distinct": {
    mode: "exactly-k-distinct",
    timeComplexity: "Expected O(n)",
    auxiliarySpace: "O(sigma)",
    outputSpace: "Θ(1) range",
    inPlace: false,
    notes: "Evaluates candidate strictly when distinctCount === K after contraction.",
  },
  "minimum-subarray-sum": {
    mode: "minimum-subarray-sum",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputSpace: "Θ(1)",
    inPlace: true,
    notes: "Requires non-negative values so shrinking left strictly reduces sum.",
  },
  "permutation-in-string": {
    mode: "permutation-in-string",
    timeComplexity: "Expected O(n + m)",
    auxiliarySpace: "O(sigma_p)",
    outputSpace: "Θ(1)",
    inPlace: false,
    notes: "Fixed pattern-length window tracking matchedKinds in O(1) per character.",
  },
  "find-anagrams": {
    mode: "find-anagrams",
    timeComplexity: "Expected O(n + m)",
    auxiliarySpace: "O(sigma_p)",
    outputSpace: "O(n)",
    inPlace: false,
    notes: "Emits every valid anagram start index, including overlaps.",
  },
  "minimum-window-substring": {
    mode: "minimum-window-substring",
    timeComplexity: "Expected O(n + m)",
    auxiliarySpace: "O(sigma_p)",
    outputSpace: "Θ(1) range",
    inPlace: false,
    notes: "Tracks only pattern characters; shrinks while formed === requiredKinds.",
  },
  "character-replacement": {
    mode: "character-replacement",
    timeComplexity: "O(n) optimized · O(n·sigma) exact scan",
    auxiliarySpace: "O(sigma)",
    outputSpace: "Θ(1) range",
    inPlace: false,
    notes: "Historical max avoids rescanning live frequencies; actual current max is shown separately.",
  },
  "sliding-maximum": {
    mode: "sliding-maximum",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "O(k)",
    outputSpace: "Θ(n - k + 1)",
    inPlace: false,
    notes: "Decreasing monotonic circular deque; each index pushed once and popped at most once.",
  },
  "sliding-minimum": {
    mode: "sliding-minimum",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "O(k)",
    outputSpace: "Θ(n - k + 1)",
    inPlace: false,
    notes: "Increasing monotonic circular deque with latest equal tie policy.",
  },
}

export const slidingWindowComplexity: ComplexityDefinition = {
  bestTime: "Θ(n)",
  averageTime: "O(n) (O(n + m) pattern windows)",
  worstTime: "Θ(n) numeric / deque · Expected O(n + m) hash-map windows",
  auxiliarySpace: "Θ(1) fixed-sum/binary/min-sum · O(k) deque · O(σ) frequency map",
  stable: true,
  inPlace: true,
  adaptive: true,
  online: true,
  recursive: false,
  strategy: "Incremental Window Boundaries, Frequency Maps & Monotonic Deques",
  comparisonModel: "non-comparison",
  assumptions: [
    "Fixed-size rolling sum reads k elements initially and 2 elements per slide (2n - k total reads) with Θ(1) workspace.",
    "Variable-size monotonic windows advance left and right each at most n times across the input (amortized O(1) per element).",
    "Minimum-size subarray sum requires non-negative values because subtracting negative elements breaks monotonic contraction.",
    "Monotonic deque uses a strictly bounded O(k) circular buffer rather than Array.shift().",
  ],
  explanation:
    "Sliding Window eliminates repeated inner rescans over contiguous subarrays and substrings by updating only outgoing and incoming boundaries in Θ(1) or amortized O(1) per element.",
}
