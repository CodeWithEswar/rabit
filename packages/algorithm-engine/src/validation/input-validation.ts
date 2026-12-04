import { z } from "zod"
import type { InputPresetId } from "../core/contracts"
import { generateInterpolationDistribution } from "../algorithms/searching/interpolation-search/distributions"
import { buildValidHeapArray } from "../structures/heap/heap-state"
import { DEFAULT_EXECUTION_LIMITS } from "./execution-limits"

export const INPUT_PRESET_DEFINITIONS: readonly {
  id: InputPresetId
  label: string
  description: string
}[] = [
  { id: "random", label: "Random", description: "Seeded pseudo-random values." },
  {
    id: "ascending",
    label: "Ascending",
    description: "Monotonically increasing sequence.",
  },
  {
    id: "descending",
    label: "Descending",
    description: "Strictly decreasing sequence.",
  },
  {
    id: "nearly-sorted",
    label: "Nearly sorted",
    description: "Sorted baseline with deterministic local inversions.",
  },
  {
    id: "almost-sorted",
    label: "Almost sorted",
    description: "Sorted sequence with a single local adjacent inversion.",
  },
  {
    id: "single-misplaced",
    label: "Single misplaced element",
    description: "Sorted prefix followed by a smaller element requiring deep insertion.",
  },
  {
    id: "stability-demo",
    label: "Stability demonstration",
    description: "Repeated duplicate keys preserving original relative order.",
  },
  {
    id: "balanced-8",
    label: "Balanced split — 8 elements",
    description: "Classic 8-element guided divide-and-conquer split [38, 27, 43, 3, 9, 82, 10, 15].",
  },
  {
    id: "uneven-7",
    label: "Uneven split — 7 elements",
    description: "Odd-length 7-element input splitting asymmetrically into lengths 3 and 4.",
  },
  {
    id: "duplicate-stability",
    label: "Duplicate stability",
    description: "Duplicate values [4, 2, 4, 2] demonstrating left-first tie selection.",
  },
  {
    id: "interleaved-halves",
    label: "Interleaved sorted halves",
    description: "Alternating odd/even halves forcing every buffer comparison.",
  },
  {
    id: "ordered-halves",
    label: "Already ordered halves",
    description: "Sorted halves illustrating buffer exhaustion without adaptive merge skipping.",
  },
  {
    id: "all-equal",
    label: "All equal",
    description: "Repeated identical values checking stable element keys.",
  },
  {
    id: "few-unique",
    label: "Few unique",
    description: "Bounded set of duplicate values across the array.",
  },
  {
    id: "alternating",
    label: "Alternating high & low",
    description: "Interleaved maximum and minimum extremes stressing boundary swaps.",
  },
  {
    id: "balanced-partition",
    label: "Balanced partition example",
    description: "Classic 8-element array [42, 17, 68, 9, 35, 81, 23, 56] with median-friendly pivot.",
  },
  {
    id: "unbalanced-partition",
    label: "Highly unbalanced example",
    description: "Strictly increasing sequence causing degenerate pivots under last-element selection.",
  },
  {
    id: "valid-max-heap",
    label: "Already valid max heap",
    description: "Deterministic Floyd-verified max heap where every parent is >= its children.",
  },
  {
    id: "valid-min-heap",
    label: "Already valid min heap",
    description: "Deterministic Floyd-verified min heap where every parent is <= its children.",
  },
  {
    id: "incomplete-level",
    label: "Incomplete final level",
    description: "Odd-sized non-power-of-two array leaving a partial last tree level and one-child node.",
  },
  {
    id: "small-range",
    label: "Small range [4,2,2,8,3,3,1]",
    description: "Canonical compact-range integer keys with duplicates.",
  },
  {
    id: "high-duplicates",
    label: "High duplicate frequency",
    description: "Narrow value alphabet repeating keys heavily to highlight histogram peaks.",
  },
  {
    id: "sparse-range",
    label: "Sparse numeric range",
    description: "Wide gaps between keys showing zero-frequency slots inside count[0..k-1].",
  },
  {
    id: "mixed-signed",
    label: "Mixed signed integers",
    description: "Negative, zero, and positive integers testing offset mapping value - min.",
  },
  {
    id: "negative",
    label: "Negative values",
    description: "All negative integers testing zero-baseline scaling.",
  },
  {
    id: "mixed",
    label: "Mixed +/-",
    description: "Balanced negative, zero, and positive elements.",
  },
  {
    id: "classic-radix",
    label: "Classic Radix [170, 45, 75, 90, 802, 24, 2, 66]",
    description: "Canonical CLRS 8-element multi-digit dataset demonstrating 3 LSD passes in Base 10.",
  },
  {
    id: "mixed-digits",
    label: "Mixed digit lengths",
    description: "1-digit through 4-digit keys illustrating zero-padding alignment.",
  },
  {
    id: "all-zeros",
    label: "All zeros [0, 0, 0, 0]",
    description: "Degenerate zero-key input verifying d = 0 pass early termination.",
  },
  {
    id: "power-of-base",
    label: "Powers of base",
    description: "Exact powers 1, 10, 100, 1000, 16, 256 testing digit boundary thresholds.",
  },
  {
    id: "binary-demo",
    label: "Binary bit-width demo",
    description: "Compact 0..63 integers ideal for inspecting Base-2 6-bit LSD passes.",
  },
  {
    id: "hex-demo",
    label: "Hexadecimal byte/word demo",
    description: "Values spanning hex nibbles (0..65535) showcasing 0-F base-16 buckets.",
  },
  {
    id: "classic-bucket",
    label: "Classic Bucket [42, 12, 78, 35, 91, 24, 63, 17]",
    description: "Guided 8-element integer walkthrough partitioning cleanly across 5 buckets.",
  },
  {
    id: "uniform",
    label: "Uniform distribution",
    description: "Evenly spread values filling buckets near average occupancy n / k.",
  },
  {
    id: "clustered",
    label: "Clustered distribution",
    description: "Majority of integers concentrated inside a narrow band, stressing one dense bucket.",
  },
  {
    id: "skewed",
    label: "Highly skewed",
    description: "Right-skewed cluster near the lower bound with distant upper outliers.",
  },
  {
    id: "bimodal",
    label: "Bimodal distribution",
    description: "Two separated integer clusters at lower and upper extremes leaving empty middle buckets.",
  },
  {
    id: "single-bucket",
    label: "Single-bucket worst case",
    description: "Reverse-ordered run demonstrating Theta(n^2) local work when k = 1.",
  },
  {
    id: "shell-guided",
    label: "Guided Shell [8, 3, 7, 1, 5, 6, 4, 2]",
    description: "Guided 8-element walkthrough showcasing gap passes [4, 2, 1] and diminishing shift strides.",
  },
  {
    id: "single-inversion",
    label: "Single inversion",
    description: "Sorted sequence with one swapped pair showing adaptive near-linear behavior.",
  },
  {
    id: "cocktail-guided",
    label: "Guided Cocktail [5, 1, 4, 2, 8]",
    description: "Guided 5-element array demonstrating forward sweep, backward sweep, and early termination.",
  },
  {
    id: "smallest-last",
    label: "Smallest-last turtle [2..8, 1]",
    description: "Minimum item stranded at end showing single-backward-sweep jump vs repeated Bubble passes.",
  },
  {
    id: "largest-first",
    label: "Largest-first rabbit [8, 1..7]",
    description: "Maximum item at index 0 carried directly to the right boundary in one forward sweep.",
  },
  {
    id: "comb-guided",
    label: "Guided Comb [8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10]",
    description: "12-element Comb Sort showcase tracing gap reductions 9 -> 6 -> 4 -> 3 -> 2 -> 1.",
  },
  {
    id: "comb-instability",
    label: "Comb instability [2, 2, 1]",
    description: "Counterexample [2A, 2B, 1] showing nonadjacent exchange inverting equal keys.",
  },
  {
    id: "classic-sorted",
    label: "Classic sorted array",
    description: "Sorted collection [3, 8, 12, 19, 24, 31, 37, 42, 56, 68] with target 37.",
  },
  {
    id: "classic-jump",
    label: "Classic sorted array (16)",
    description: "16-element sorted collection [2..90] with automatic jump size 4 and target 31.",
  },
  {
    id: "uniform-arithmetic",
    label: "Uniform arithmetic progression",
    description: "Evenly spaced progression a[i] = start + i * step solving in 1 interpolation probe.",
  },
  {
    id: "seeded-uniform",
    label: "Seeded approximately uniform",
    description: "Seeded near-linear sorted array illustrating 2–3 adaptive probes.",
  },
  {
    id: "skewed-tail",
    label: "Strongly skewed (O(n) tail)",
    description: "Extreme trailing outlier [1..9, 1000] degrading interpolation toward linear steps.",
  },
  {
    id: "quadratic-growth",
    label: "Quadratic growth",
    description: "Non-linear spacing a[i] = start + scale * i^2.",
  },
  {
    id: "exponential-growth",
    label: "Exponential growth",
    description: "Bounded geometric spacing a[i] = start + scale * (2^i - 1).",
  },
  {
    id: "clustered-values",
    label: "Clustered values",
    description: "Seeded value clusters separated by wide empty gaps.",
  },
  {
    id: "large-gaps",
    label: "Large gaps",
    description: "Widely separated numeric steps testing over/under-estimation jumps.",
  },
  {
    id: "duplicate-heavy",
    label: "Duplicate-heavy array",
    description: "Sorted sequence with repeated target runs verifying first-occurrence narrowing.",
  },
  {
    id: "target-at-endpoint",
    label: "Target at block endpoint",
    description: "Sorted sequence where target sits directly at a block endpoint to test strict < condition.",
  },
  {
    id: "duplicates-across-blocks",
    label: "Duplicates across blocks",
    description: "Sorted array [1, 2, 4, 4, 4, 4, 7, 9] with target 4 returning earliest block match index 2.",
  },
  {
    id: "partial-final-block",
    label: "Partial final block",
    description: "10-element sorted array [1..10] partitioned with jump size 3 creating final block [9, 10).",
  },
  {
    id: "target-absent-between",
    label: "Absent (between elements)",
    description: "Target falls strictly between sorted elements to test insertion points and miss termination.",
  },
  {
    id: "target-below-min",
    label: "Target below minimum",
    description: "Target smaller than array[0] yielding insertion position 0 and right-half eliminations.",
  },
  {
    id: "target-above-max",
    label: "Target above maximum",
    description: "Target larger than array[n - 1] yielding insertion position n.",
  },
  {
    id: "sorted-random",
    label: "Seeded sorted random",
    description: "Reproducible PRNG array sorted non-decreasingly for Binary Search exploration.",
  },
  {
    id: "classic-unsorted",
    label: "Classic unsorted",
    description: "Unsorted collection [18, 7, 42, 23, 9, 31, 16] searching for target 23.",
  },
  {
    id: "target-beginning",
    label: "Target at beginning",
    description: "Target placed at index 0 verifying O(1) best-case first-occurrence scan.",
  },
  {
    id: "target-near-beginning",
    label: "Target near beginning",
    description: "Sorted progression with target at index 2 illustrating position-sensitive speedup.",
  },
  {
    id: "target-at-bound",
    label: "Target at expansion bound",
    description: "Target positioned at power-of-two index 4 so expansion stops exactly on a matching value.",
  },
  {
    id: "target-between-bounds",
    label: "Target between expansion bounds",
    description: "Target inside candidate interval [5, 8] between bounds 4 and 8.",
  },
  {
    id: "target-middle",
    label: "Target in middle",
    description: "Target positioned near the midpoint of the collection.",
  },
  {
    id: "target-end",
    label: "Target at end",
    description: "Target positioned at index n - 1 requiring n comparisons.",
  },
  {
    id: "target-absent",
    label: "Target absent",
    description: "Target missing from the array, exhausting all n elements and returning -1.",
  },
  {
    id: "multiple-occurrences",
    label: "Multiple occurrences",
    description: "Collection [12, 5, 8, 5, 21, 5, 9] with target 5 demonstrating first, last, and all modes.",
  },
  {
    id: "negative-values",
    label: "Negative values",
    description: "Signed negative and zero integers [-4, 0, -7, 12, -19, 3] with target -7.",
  },
  {
    id: "already-sorted",
    label: "Already sorted",
    description: "Ascending sequence demonstrating that Linear Search ignores sort order.",
  },
  {
    id: "reverse-sorted",
    label: "Reverse sorted",
    description: "Descending sequence verifying sequential left-to-right scanning.",
  },
  {
    id: "empty-array",
    label: "Empty array []",
    description: "Empty input executing zero comparisons and immediately returning -1 or [].",
  },
  {
    id: "single-element",
    label: "Single element",
    description: "Singleton [42] verifying trivial range size 1 and zero local comparisons.",
  },
  {
    id: "empty-input",
    label: "Empty array []",
    description: "Zero-element input verifying immediate exit before bucket allocation.",
  },
  {
    id: "classic-hash",
    label: "Classic hash keys",
    description: "Unsorted keys [24, 15, 7, 31, 42, 18, 9] mapped into modulo buckets.",
  },
  {
    id: "collision-cluster",
    label: "Collision cluster",
    description: "Keys [7, 14, 21, 28, 10, 17, 3] colliding onto bucket 0 to demonstrate resolution.",
  },
  {
    id: "high-load-factor",
    label: "High load factor (α ≥ 1)",
    description: "Dense unsorted collection forcing multi-entry chains / linear probing offsets.",
  },
  {
    id: "duplicate-keys",
    label: "Duplicate keys",
    description: "Repeated keys [12, 7, 19, 7, 25, 12] verifying earliest original index preservation.",
  },
  {
    id: "traversal-basic",
    label: "Basic [12, 7, 25, 9, 18, 4]",
    description: "Six-element classic sequence [12, 7, 25, 9, 18, 4] for forward, reverse, and strided traversal.",
  },
  {
    id: "duplicates-array",
    label: "Duplicates [4, 2, 4, 7, 4, 9]",
    description: "Six-element sequence with repeated value 4 at indices 0, 2, 4.",
  },
  {
    id: "insertion-basic",
    label: "Basic [10, 20, 30, 40, 50] (Cap 8)",
    description: "Five logical elements inside capacity 8 ready for middle insertion of 35 at index 2.",
  },
  {
    id: "fixed-full",
    label: "Full [10, 20, 30, 40] (Cap 4)",
    description: "Full backing array demonstrating fixed-capacity overflow vs. dynamic doubling.",
  },
  {
    id: "dynamic-full",
    label: "Dynamic Full [10, 20, 30, 40] (Cap 4)",
    description: "Full dynamic array triggering 4 -> 8 allocation, relocation, and insertion.",
  },
  {
    id: "empty-zero-cap",
    label: "Zero capacity [] (Cap 0)",
    description: "Zero-capacity empty array expanding to 1 slot in dynamic mode or failing in fixed mode.",
  },
  {
    id: "deletion-basic",
    label: "Basic [10, 20, 30, 40, 50] (Cap 8)",
    description: "Five logical elements inside capacity 8 for indexed left-shift deletion.",
  },
  {
    id: "deletion-duplicates",
    label: "Duplicates [4, 7, 4, 9, 4, 2] (Cap 8)",
    description: "Duplicate values demonstrating first-occurrence vs. all-occurrences compaction.",
  },
  {
    id: "deletion-all-matching",
    label: "All matching [5, 5, 5, 5] (Cap 8)",
    description: "Uniform sequence testing full compaction clearing down to length 0.",
  },
  {
    id: "deletion-no-matching",
    label: "No matching [10, 20, 30, 40] (Target 99)",
    description: "Absent target verifying non-mutating linear scan and zero shrinking.",
  },
  {
    id: "deletion-shrink-threshold",
    label: "Shrink threshold [10..50] (Cap 16)",
    description: "Five elements in capacity 16 where removing one crosses 4n <= C (4/16 = 25%).",
  },
]

export function createSeededRng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 0x6d2b79f5
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface ArrayInputValidationOptions {
  minLength?: number
  maxLength?: number
  minValue?: number
  maxValue?: number
  integerOnly?: boolean
}

export type ParseArrayInputResult =
  | { ok: true; values: number[] }
  | { ok: false; error: string }

/**
 * Parses comma- or whitespace-separated numbers strictly without silently
 * truncating malformed tokens, NaN, Infinity, or out-of-range inputs.
 */
export function parseNumericArrayText(
  rawText: string,
  options: ArrayInputValidationOptions = {},
): ParseArrayInputResult {
  const minLength = options.minLength ?? DEFAULT_EXECUTION_LIMITS.minArrayLength
  const maxLength = options.maxLength ?? DEFAULT_EXECUTION_LIMITS.maxArrayLength
  const minValue = options.minValue ?? -999
  const maxValue = options.maxValue ?? 999
  const integerOnly = options.integerOnly ?? false

  const trimmed = rawText.trim()
  if (!trimmed) {
    if (minLength === 0) {
      return { ok: true, values: [] }
    }
    return {
      ok: false,
      error: `Enter between ${minLength} and ${maxLength} numbers.`,
    }
  }

  const tokens = trimmed
    .split(/[\s,]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0)

  if (tokens.length < minLength) {
    return {
      ok: false,
      error: `Provide at least ${minLength} elements (received ${tokens.length}).`,
    }
  }
  if (tokens.length > maxLength) {
    return {
      ok: false,
      error: `Input exceeds maximum capacity of ${maxLength} elements (received ${tokens.length}).`,
    }
  }

  const parsed: number[] = []
  const numberPattern = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

  for (let idx = 0; idx < tokens.length; idx++) {
    const token = tokens[idx]!
    if (!numberPattern.test(token)) {
      return {
        ok: false,
        error: `Invalid number "${token}" at position ${idx + 1}.`,
      }
    }
    const value = Number(token)
    if (!Number.isFinite(value) || Number.isNaN(value)) {
      return {
        ok: false,
        error: `Unsupported non-finite value "${token}" at position ${idx + 1}.`,
      }
    }
    if (integerOnly && !Number.isInteger(value)) {
      return {
        ok: false,
        error: `Value "${token}" at position ${idx + 1} must be an integer.`,
      }
    }
    if (value < minValue || value > maxValue) {
      return {
        ok: false,
        error: `Value ${value} at position ${idx + 1} must stay within [${minValue}, ${maxValue}].`,
      }
    }
    parsed.push(Object.is(value, -0) ? 0 : value)
  }

  return { ok: true, values: parsed }
}

export function createNumericArraySchema(
  options: ArrayInputValidationOptions = {},
) {
  const minLength = options.minLength ?? DEFAULT_EXECUTION_LIMITS.minArrayLength
  const maxLength = options.maxLength ?? DEFAULT_EXECUTION_LIMITS.maxArrayLength
  const minValue = options.minValue ?? -999
  const maxValue = options.maxValue ?? 999
  const integerOnly = options.integerOnly ?? false

  return z.object({
    values: z
      .array(
        z
          .number()
          .refine((val) => Number.isFinite(val), "Values must be finite.")
          .refine(
            (val) => !integerOnly || Number.isInteger(val),
            "Values must be integers.",
          )
          .min(minValue, `Values must be >= ${minValue}.`)
          .max(maxValue, `Values must be <= ${maxValue}.`),
      )
      .min(minLength, `Array must contain at least ${minLength} elements.`)
      .max(maxLength, `Array must contain at most ${maxLength} elements.`),
  })
}

export function generatePresetArray(params: {
  preset: InputPresetId
  length: number
  minValue: number
  maxValue: number
  seed: number
}): number[] {
  const safeLength = Math.max(
    DEFAULT_EXECUTION_LIMITS.minArrayLength,
    Math.min(DEFAULT_EXECUTION_LIMITS.maxArrayLength, Math.floor(params.length)),
  )
  const low = Math.floor(Math.min(params.minValue, params.maxValue))
  const high = Math.floor(Math.max(params.minValue, params.maxValue))
  const rng = createSeededRng(params.seed)
  const randInt = (a: number, b: number) =>
    a + Math.floor(rng() * Math.max(1, b - a + 1))

  switch (params.preset) {
    case "ascending": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "descending": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(high - (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "nearly-sorted": {
      const span = Math.max(1, high - low)
      const arr = Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
      const swaps = Math.max(1, Math.floor(safeLength / 5))
      for (let s = 0; s < swaps; s++) {
        const i = randInt(0, safeLength - 2)
        const tmp = arr[i]!
        arr[i] = arr[i + 1]!
        arr[i + 1] = tmp
      }
      return arr
    }
    case "almost-sorted": {
      const span = Math.max(1, high - low)
      const arr = Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
      if (safeLength >= 2) {
        const idx = Math.floor(safeLength / 2) - 1
        const safeIdx = Math.max(0, Math.min(safeLength - 2, idx))
        const tmp = arr[safeIdx]!
        arr[safeIdx] = arr[safeIdx + 1]!
        arr[safeIdx + 1] = tmp
      }
      return arr
    }
    case "single-misplaced": {
      const span = Math.max(2, high - low)
      const arr = Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
      if (safeLength >= 3) {
        const smallest = arr[0]!
        arr[safeLength - 1] = Math.max(low, smallest - 1)
      }
      return arr
    }
    case "stability-demo": {
      const pairCount = Math.max(1, Math.floor(safeLength / 2))
      const base = [4, 2, 6, 3, 5, 1]
      return Array.from({ length: safeLength }, (_, idx) => {
        const val = base[idx % Math.min(pairCount, 2) === 0 ? 0 : 1]!
        if (idx < 4) return [4, 2, 4, 2][idx]!
        return low + (val % Math.max(2, high - low + 1))
      })
    }
    case "balanced-8":
      return [38, 27, 43, 3, 9, 82, 10, 15].slice(0, safeLength === 0 ? 0 : Math.min(8, Math.max(8, safeLength))).length >= safeLength
        ? [38, 27, 43, 3, 9, 82, 10, 15].slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => [38, 27, 43, 3, 9, 82, 10, 15][i % 8]!)
    case "uneven-7": {
      const base7 = [7, 3, 9, 1, 5, 2, 8]
      return safeLength <= 7
        ? base7.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base7[i % 7]!)
    }
    case "duplicate-stability": {
      const dup4 = [4, 2, 4, 2]
      return Array.from({ length: safeLength }, (_, i) => dup4[i % 4]!)
    }
    case "interleaved-halves": {
      const len = safeLength
      const half = Math.floor(len / 2)
      const out: number[] = []
      for (let i = 0; i < half; i++) out.push(low + i * 2)
      for (let j = 0; j < len - half; j++) out.push(low + j * 2 + 1)
      return out
    }
    case "ordered-halves": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "all-equal": {
      const mid = Math.round((low + high) / 2)
      return Array.from({ length: safeLength }, () => mid)
    }
    case "few-unique": {
      const palette = [
        low,
        Math.round(low + (high - low) * 0.33),
        Math.round(low + (high - low) * 0.66),
        high,
      ]
      return Array.from(
        { length: safeLength },
        () => palette[randInt(0, palette.length - 1)]!,
      )
    }
    case "alternating": {
      const out: number[] = []
      let loVal = low
      let hiVal = high
      const step = Math.max(1, Math.floor((high - low) / Math.max(1, safeLength)))
      for (let i = 0; i < safeLength; i++) {
        if (i % 2 === 0) {
          out.push(hiVal)
          hiVal = Math.max(low, hiVal - step)
        } else {
          out.push(loVal)
          loVal = Math.min(high, loVal + step)
        }
      }
      return out
    }
    case "balanced-partition": {
      const guided = [42, 17, 68, 9, 35, 81, 23, 56]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "unbalanced-partition": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "valid-max-heap": {
      const raw = Array.from({ length: safeLength }, () => randInt(low, high))
      return buildValidHeapArray(raw, "max")
    }
    case "valid-min-heap": {
      const raw = Array.from({ length: safeLength }, () => randInt(low, high))
      return buildValidHeapArray(raw, "min")
    }
    case "incomplete-level": {
      const base = [42, 17, 68, 9, 35, 81, 23, 5, 19, 54, 12, 73]
      const targetLen = safeLength % 2 === 0 && safeLength >= 4 ? safeLength : Math.max(0, safeLength)
      return targetLen <= base.length
        ? base.slice(0, targetLen)
        : Array.from({ length: targetLen }, (_, i) => base[i % base.length]!)
    }
    case "small-range": {
      const base = [4, 2, 2, 8, 3, 3, 1, 5, 2, 7, 4, 6]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "high-duplicates": {
      const palette = [1, 2, 3, 4]
      return Array.from({ length: safeLength }, () => palette[randInt(0, palette.length - 1)]!)
    }
    case "sparse-range": {
      const sparse = [2, 24, 5, 41, 2, 18, 41, 9]
      return safeLength <= sparse.length
        ? sparse.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => sparse[i % sparse.length]!)
    }
    case "mixed-signed": {
      const sample = [-3, 2, -1, 0, -3, 4, -2, 1, 0, -4, 3, -1]
      return safeLength <= sample.length
        ? sample.slice(0, safeLength)
        : Array.from({ length: safeLength }, () => randInt(-6, 6))
    }
    case "negative": {
      const negHigh = Math.min(-1, high < 0 ? high : -5)
      const negLow = Math.min(negHigh - 10, low < 0 ? low : -95)
      return Array.from({ length: safeLength }, () => randInt(negLow, negHigh))
    }
    case "mixed": {
      const absBound = Math.max(10, Math.min(99, Math.max(Math.abs(low), Math.abs(high))))
      return Array.from({ length: safeLength }, (_, idx) => {
        if (idx === Math.floor(safeLength / 2)) return 0
        return idx % 2 === 0
          ? -randInt(5, absBound)
          : randInt(5, absBound)
      })
    }
    case "classic-radix": {
      const base = [170, 45, 75, 90, 802, 24, 2, 66, 315, 7, 940, 128]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "mixed-digits": {
      const base = [4, 2089, 53, 910, 7, 1405, 88, 302, 19, 6420]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "all-zeros":
      return Array.from({ length: safeLength }, () => 0)
    case "power-of-base": {
      const base = [1000, 1, 100, 10, 256, 16, 64, 4, 8, 512]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "binary-demo": {
      const base = [42, 7, 19, 0, 63, 28, 11, 35, 50, 4]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "hex-demo": {
      const base = [43981, 255, 4096, 2748, 15, 65261, 51966, 170]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "classic-bucket": {
      const base = [42, 12, 78, 35, 91, 24, 63, 17, 54, 8, 69, 31]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "uniform": {
      const span = Math.max(1, high - low + 1)
      return Array.from({ length: safeLength }, (_, idx) => {
        const baseVal = low + Math.floor(((idx + 0.5) * span) / Math.max(1, safeLength))
        return Math.min(high, Math.max(low, baseVal))
      }).sort(() => rng() - 0.5)
    }
    case "clustered": {
      const mid = Math.floor((low + high) / 2)
      const clusterRadius = Math.max(2, Math.floor((high - low) / 10))
      return Array.from({ length: safeLength }, (_, idx) => {
        if (idx === 0) return low
        if (idx === safeLength - 1) return high
        return randInt(Math.max(low, mid - clusterRadius), Math.min(high, mid + clusterRadius))
      })
    }
    case "skewed": {
      const lowerEnd = Math.min(high, low + Math.max(4, Math.floor((high - low) * 0.18)))
      return Array.from({ length: safeLength }, (_, idx) =>
        idx === safeLength - 1 ? high : randInt(low, lowerEnd),
      )
    }
    case "bimodal": {
      const q1 = Math.min(high, low + Math.max(2, Math.floor((high - low) * 0.15)))
      const q3 = Math.max(low, high - Math.max(2, Math.floor((high - low) * 0.15)))
      return Array.from({ length: safeLength }, (_, idx) =>
        idx % 2 === 0 ? randInt(low, q1) : randInt(q3, high),
      )
    }
    case "single-bucket":
      return Array.from({ length: safeLength }, (_, idx) => high - idx)
    case "shell-guided": {
      const guided = [8, 3, 7, 1, 5, 6, 4, 2, 11, 9, 12, 10]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "single-inversion": {
      const arr = Array.from({ length: safeLength }, (_, i) => i + 1)
      if (safeLength >= 4) {
        const idx = Math.floor(safeLength / 2) - 1
        const tmp = arr[idx]!
        arr[idx] = arr[idx + 1]!
        arr[idx + 1] = tmp
      } else if (safeLength === 2) {
        return [2, 1]
      }
      return arr
    }
    case "cocktail-guided": {
      const guided = [5, 1, 4, 2, 8, 6, 3, 7]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "smallest-last": {
      const out = Array.from({ length: safeLength }, (_, i) => i + 2)
      if (safeLength > 0) out[safeLength - 1] = 1
      return out
    }
    case "largest-first": {
      const out = Array.from({ length: safeLength }, (_, i) => i)
      if (safeLength > 0) out[0] = safeLength
      return out
    }
    case "comb-guided": {
      const guided = [8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "comb-instability":
      return [2, 2, 1]
    case "classic-sorted":
      return [3, 8, 12, 19, 24, 31, 37, 42, 56, 68]
    case "classic-jump":
      return [2, 5, 8, 12, 19, 24, 31, 37, 42, 48, 53, 59, 64, 72, 81, 90]
    case "uniform-arithmetic":
      return generateInterpolationDistribution("uniform-arithmetic", { size: safeLength })
    case "seeded-uniform":
      return generateInterpolationDistribution("seeded-uniform", { size: safeLength, seed: params.seed })
    case "skewed-tail":
      return generateInterpolationDistribution("skewed-tail", { size: safeLength })
    case "quadratic-growth":
      return generateInterpolationDistribution("quadratic-growth", { size: safeLength })
    case "exponential-growth":
      return generateInterpolationDistribution("exponential-growth", { size: safeLength })
    case "clustered-values":
      return generateInterpolationDistribution("clustered-values", { size: safeLength, seed: params.seed })
    case "large-gaps":
      return generateInterpolationDistribution("large-gaps", { size: safeLength })
    case "duplicate-heavy":
      return generateInterpolationDistribution("duplicate-heavy", { size: safeLength })
    case "target-at-endpoint":
      return [2, 5, 8, 12, 19, 24, 31, 37, 42, 48, 53, 59, 64, 72, 81, 90]
    case "duplicates-across-blocks":
      return [1, 2, 4, 4, 4, 4, 7, 9]
    case "partial-final-block":
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    case "target-absent-between":
      return [2, 4, 4, 4, 7, 9, 12]
    case "target-below-min":
      return [3, 8, 12, 19, 24, 31, 37]
    case "target-above-max":
      return [3, 7, 12]
    case "sorted-random":
      return Array.from({ length: safeLength }, () => randInt(low, high)).sort(
        (a, b) => a - b,
      )
    case "classic-unsorted":
      return [18, 7, 42, 23, 9, 31, 16]
    case "target-beginning":
      return [23, 18, 7, 42, 9, 31, 16]
    case "target-near-beginning":
      return Array.from({ length: safeLength }, (_, i) => (i + 1) * 10)
    case "target-at-bound":
      return Array.from({ length: Math.max(5, safeLength) }, (_, i) => (i + 1) * 10)
    case "target-between-bounds":
      return Array.from({ length: Math.max(9, safeLength) }, (_, i) => (i + 1) * 10)
    case "target-middle":
      return [14, 9, 31, 23, 8, 42, 5]
    case "target-end":
      return [18, 7, 42, 9, 31, 16, 23]
    case "target-absent":
      return [4, 8, 12, 16, 20, 24]
    case "multiple-occurrences":
      return [12, 5, 8, 5, 21, 5, 9]
    case "negative-values":
      return [-4, 0, -7, 12, -19, 3]
    case "already-sorted":
      return [3, 7, 11, 15, 19, 23, 27]
    case "reverse-sorted":
      return [27, 23, 19, 15, 11, 7, 3]
    case "empty-array":
      return []
    case "single-element":
      return [Math.min(high, Math.max(low, 42))]
    case "empty-input":
      return []
    case "classic-hash":
      return [24, 15, 7, 31, 42, 18, 9]
    case "collision-cluster":
      return [7, 14, 21, 28, 10, 17, 3]
    case "high-load-factor":
      return [11, 22, 33, 4, 15, 26, 37, 8, 19, 30]
    case "duplicate-keys":
      return [12, 7, 19, 7, 25, 12]
    case "traversal-basic":
      return [12, 7, 25, 9, 18, 4]
    case "duplicates-array":
      return [4, 2, 4, 7, 4, 9]
    case "insertion-basic":
      return [10, 20, 30, 40, 50]
    case "fixed-full":
    case "dynamic-full":
      return [10, 20, 30, 40]
    case "empty-zero-cap":
      return []
    case "deletion-basic":
    case "deletion-shrink-threshold":
      return [10, 20, 30, 40, 50]
    case "deletion-duplicates":
      return [4, 7, 4, 9, 4, 2]
    case "deletion-all-matching":
      return [5, 5, 5, 5]
    case "deletion-no-matching":
      return [10, 20, 30, 40]
    case "random":
    default:
      return Array.from({ length: safeLength }, () => randInt(low, high))
  }
}
