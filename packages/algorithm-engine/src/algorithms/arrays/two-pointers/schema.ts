import { z } from "zod"
import type { TwoPointerMode } from "../../../structures/arrays/two-pointers-state"

export const TWO_POINTERS_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
  minTarget: -3_000_000,
  maxTarget: 3_000_000,
  maxTextLength: 128,
  maxCycleNodes: 64,
} as const

export const TWO_POINTER_MODE_OPTIONS: readonly {
  id: TwoPointerMode
  label: string
  categoryLabel: string
  description: string
}[] = [
  {
    id: "pair-sum",
    label: "Sorted Pair Sum",
    categoryLabel: "Opposite Direction",
    description:
      "Converge left and right pointers from sorted boundaries to find two elements summing to target in O(n) time and O(1) space.",
  },
  {
    id: "triplet-sum",
    label: "Three Sum (3Sum)",
    categoryLabel: "Opposite Direction",
    description:
      "Fix a sorted anchor i and run an opposite-direction two-pointer search on [i+1..n-1] while skipping duplicate triplets.",
  },
  {
    id: "opposite-direction",
    label: "Opposite-Direction Traversal",
    categoryLabel: "Pattern",
    description:
      "Symmetric two-pointer convergence from outer bounds [0..n-1] toward the midpoint with O(1) auxiliary state.",
  },
  {
    id: "same-direction",
    label: "Same-Direction Traversal",
    categoryLabel: "Pattern",
    description:
      "Decoupled slow and fast pointers scanning forward monotonically to compare adjacent states or track partition boundaries.",
  },
  {
    id: "array-reversal",
    label: "Array Reversal",
    categoryLabel: "In-Place Mutation",
    description:
      "Reuse the shared bidirectional reversal kernel to mirror elements in-place iteratively or recursively.",
  },
  {
    id: "palindrome",
    label: "Palindrome Verification",
    categoryLabel: "Opposite Direction",
    description:
      "Compare Unicode codepoints (exact or NFKC alphanumeric-normalized) from both ends and halt on the first mismatch.",
  },
  {
    id: "remove-duplicates",
    label: "Deduplicate Sorted Array",
    categoryLabel: "Same Direction",
    description:
      "Maintain the sorted unique prefix [0..write] while the fast read pointer advances across duplicate runs.",
  },
  {
    id: "remove-element",
    label: "Remove Element In-Place",
    categoryLabel: "Same Direction",
    description:
      "Compact non-target elements sequentially into [0..write-1] with a single monotonic O(n) scan.",
  },
  {
    id: "move-zeroes",
    label: "Move Zeroes to End",
    categoryLabel: "Same Direction",
    description:
      "Preserve the relative order of non-zero elements at the front while filling or swapping trailing zeroes.",
  },
  {
    id: "merge-sorted",
    label: "Merge Two Sorted Arrays",
    categoryLabel: "Two Arrays",
    description:
      "Merge sorted A and B either forward into an auxiliary buffer or backward in-place from the trailing capacity.",
  },
  {
    id: "sorted-intersection",
    label: "Sorted Array Intersection",
    categoryLabel: "Two Arrays",
    description:
      "Advance the smaller pointer across two sorted arrays to emit unique or multiset common elements without hashing.",
  },
  {
    id: "sorted-squares",
    label: "Squares of Sorted Array",
    categoryLabel: "Opposite Direction",
    description:
      "Compare outer magnitudes |A[L]| vs |A[R]| and write the largest square from right to left in O(n) time.",
  },
  {
    id: "container-water",
    label: "Container With Most Water",
    categoryLabel: "Opposite Direction",
    description:
      "Track width × min(h[L], h[R]) and always advance the shorter wall to prune strictly smaller containers safely.",
  },
  {
    id: "trapping-rain-water",
    label: "Trapping Rain Water",
    categoryLabel: "Opposite Direction",
    description:
      "Accumulate trapped water in O(1) space using leftMax and rightMax running bounds by advancing the lower boundary.",
  },
  {
    id: "cycle-detection",
    label: "Floyd Cycle Detection",
    categoryLabel: "Fast & Slow",
    description:
      "Advance tortoise (+1) and hare (+2) across a successor graph to detect cycles, locate entry, and measure cycle length.",
  },
] as const

export const TWO_POINTERS_SORTED_MODES: readonly TwoPointerMode[] = [
  "pair-sum",
  "triplet-sum",
  "remove-duplicates",
  "merge-sorted",
  "sorted-intersection",
  "sorted-squares",
]

export const TWO_POINTERS_NON_NEGATIVE_MODES: readonly TwoPointerMode[] = [
  "container-water",
  "trapping-rain-water",
]

export function isSortedAscending(values: readonly number[]): {
  sorted: boolean
  violationIndex: number | null
} {
  for (let i = 0; i + 1 < values.length; i++) {
    if (values[i]! > values[i + 1]!) {
      return { sorted: false, violationIndex: i }
    }
  }
  return { sorted: true, violationIndex: null }
}

const VALID_MODES = new Set<string>(TWO_POINTER_MODE_OPTIONS.map((m) => m.id))

export function normalizeTwoPointerMode(value?: string): TwoPointerMode {
  if (value && VALID_MODES.has(value)) {
    return value as TwoPointerMode
  }
  return "pair-sum"
}

const finiteInt = z
  .number()
  .int()
  .min(TWO_POINTERS_INPUT_LIMITS.minValue)
  .max(TWO_POINTERS_INPUT_LIMITS.maxValue)

export const twoPointersInputSchema = z
  .object({
    mode: z
      .enum([
        "opposite-direction",
        "same-direction",
        "pair-sum",
        "triplet-sum",
        "array-reversal",
        "palindrome",
        "remove-duplicates",
        "remove-element",
        "move-zeroes",
        "merge-sorted",
        "sorted-intersection",
        "sorted-squares",
        "container-water",
        "trapping-rain-water",
        "cycle-detection",
      ])
      .default("pair-sum"),
    values: z
      .array(finiteInt)
      .min(TWO_POINTERS_INPUT_LIMITS.minArrayLength)
      .max(TWO_POINTERS_INPUT_LIMITS.maxArrayLength)
      .default([1, 2, 4, 6, 9, 11, 14]),
    arrayB: z
      .array(finiteInt)
      .min(TWO_POINTERS_INPUT_LIMITS.minArrayLength)
      .max(TWO_POINTERS_INPUT_LIMITS.maxArrayLength)
      .default([2, 4, 6, 8]),
    target: z
      .number()
      .int()
      .min(TWO_POINTERS_INPUT_LIMITS.minTarget)
      .max(TWO_POINTERS_INPUT_LIMITS.maxTarget)
      .default(13),
    removeTargetValue: finiteInt.default(3),
    textInput: z
      .string()
      .max(TWO_POINTERS_INPUT_LIMITS.maxTextLength)
      .default("A man, a plan, a canal: Panama"),
    palindromeNormalize: z.boolean().default(true),
    sortAndSearch: z.boolean().default(false),
    findAllMatches: z.boolean().default(false),
    uniqueTriplets: z.boolean().default(true),
    allowSelfPair: z.boolean().default(false),
    reversalStrategy: z.enum(["iterative", "recursive"]).default("iterative"),
    mergeDirection: z.enum(["forward", "backward"]).default("forward"),
    intersectionMode: z.enum(["unique", "multiset"]).default("unique"),
    nextIndices: z
      .array(z.number().int().min(-1).max(TWO_POINTERS_INPUT_LIMITS.maxCycleNodes - 1))
      .max(TWO_POINTERS_INPUT_LIMITS.maxCycleNodes)
      .default([1, 2, 3, 4, 5, 2]),
    cycleStartIndex: z
      .number()
      .int()
      .min(0)
      .max(TWO_POINTERS_INPUT_LIMITS.maxCycleNodes - 1)
      .default(0),
  })
  .superRefine((data, ctx) => {
    const requiresSorted = (TWO_POINTERS_SORTED_MODES as readonly string[]).includes(
      data.mode,
    )
    if (requiresSorted && !data.sortAndSearch) {
      const checkA = isSortedAscending(data.values)
      if (!checkA.sorted && checkA.violationIndex !== null) {
        const idx = checkA.violationIndex
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["values"],
          message: `Mode "${data.mode}" requires ascending sorted input (${data.values[idx]} > ${data.values[idx + 1]} at index ${idx}). Sort the input or enable explicit sortAndSearch preprocessing.`,
        })
      }
      if (data.mode === "merge-sorted" || data.mode === "sorted-intersection") {
        const checkB = isSortedAscending(data.arrayB)
        if (!checkB.sorted && checkB.violationIndex !== null) {
          const idx = checkB.violationIndex
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["arrayB"],
            message: `Mode "${data.mode}" requires ascending sorted Array B (${data.arrayB[idx]} > ${data.arrayB[idx + 1]} at index ${idx}). Sort Array B or enable sortAndSearch.`,
          })
        }
      }
    }

    if ((TWO_POINTERS_NON_NEGATIVE_MODES as readonly string[]).includes(data.mode)) {
      for (let i = 0; i < data.values.length; i++) {
        if (data.values[i]! < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["values"],
            message: `Mode "${data.mode}" requires non-negative elevation heights (found ${data.values[i]} at index ${i}).`,
          })
          break
        }
      }
    }

    if (data.mode === "cycle-detection") {
      const n = data.nextIndices.length
      if (n > TWO_POINTERS_INPUT_LIMITS.maxCycleNodes) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["nextIndices"],
          message: `Successor graph cannot exceed ${TWO_POINTERS_INPUT_LIMITS.maxCycleNodes} nodes.`,
        })
      }
      for (let i = 0; i < n; i++) {
        const succ = data.nextIndices[i]!
        if (succ !== -1 && (succ < 0 || succ >= n)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["nextIndices"],
            message: `Successor pointer next[${i}] = ${succ} is out of bounds [0..${n - 1}] or -1.`,
          })
          break
        }
      }
      if (n > 0 && (data.cycleStartIndex < 0 || data.cycleStartIndex >= n)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cycleStartIndex"],
          message: `cycleStartIndex ${data.cycleStartIndex} must be inside [0..${n - 1}].`,
        })
      }
    }
  })

export type TwoPointersInput = z.infer<typeof twoPointersInputSchema>
