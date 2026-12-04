import { z } from "zod"
import type {
  SlidingWindowMode,
  SlidingWindowVariant,
} from "../../../structures/arrays/sliding-window-state"

export const SLIDING_WINDOW_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
  maxTextLength: 256,
  maxDistinctLimit: 256,
  maxReplacementBudget: 256,
  maxFlipBudget: 128,
  minPositiveTarget: 1,
  maxTargetSum: 1_000_000_000,
} as const

export const SLIDING_WINDOW_FIXED_MODES: readonly SlidingWindowMode[] = [
  "maximum-fixed-sum",
  "minimum-fixed-sum",
  "maximum-average",
  "first-negative",
  "distinct-count",
  "sliding-maximum",
  "sliding-minimum",
]

export const SLIDING_WINDOW_MODE_OPTIONS: readonly {
  id: SlidingWindowMode
  label: string
  technique: string
  description: string
}[] = [
  {
    id: "maximum-fixed-sum",
    label: "Maximum Fixed Sum",
    technique: "Fixed Window",
    description:
      "Slide a fixed k-element window [left, left + k) via S(i+1) = S(i) - A[i] + A[i+k] in Θ(n) time and Θ(1) space.",
  },
  {
    id: "minimum-fixed-sum",
    label: "Minimum Fixed Sum",
    technique: "Fixed Window",
    description:
      "Reuse the fixed rolling-sum kernel to find the earliest k-element contiguous subarray with minimum sum.",
  },
  {
    id: "maximum-average",
    label: "Maximum Average Subarray",
    technique: "Fixed Window",
    description:
      "Maximize sum(k) using rolling additions/subtractions and perform a single final sum / k division.",
  },
  {
    id: "first-negative",
    label: "First Negative in Window",
    technique: "Queue",
    description:
      "Track negative indices in a bounded circular queue, expiring indices < left before reading queue front.",
  },
  {
    id: "distinct-count",
    label: "Distinct Elements per Window",
    technique: "Frequency Map",
    description:
      "Maintain exact element frequencies across fixed windows, deleting zero-count keys immediately.",
  },
  {
    id: "maximum-consecutive-ones",
    label: "Maximum Consecutive Ones",
    technique: "Variable Window",
    description:
      "Track zero count inside a binary array window and contract left whenever zeroes > flip budget K.",
  },
  {
    id: "longest-unique-substring",
    label: "Longest Unique Substring",
    technique: "Variable Window",
    description:
      "Find the longest duplicate-free Unicode substring via frequency contraction or O(1) last-seen jumps.",
  },
  {
    id: "at-most-k-distinct",
    label: "At Most K Distinct Chars",
    technique: "Frequency Map",
    description:
      "Expand right and contract left whenever live frequency map size exceeds distinct limit K.",
  },
  {
    id: "exactly-k-distinct",
    label: "Exactly K Distinct Chars",
    technique: "Frequency Map",
    description:
      "Contract left while distinct count > K and record candidates strictly when distinct count equals K.",
  },
  {
    id: "minimum-subarray-sum",
    label: "Minimum-Size Subarray Sum",
    technique: "Variable Window",
    description:
      "Shrink valid non-negative subarrays with sum >= target to find the shortest qualifying contiguous range.",
  },
  {
    id: "permutation-in-string",
    label: "Permutation in String",
    technique: "Frequency Map",
    description:
      "Match pattern character multiplicities across fixed patternLength windows via formed kind counters.",
  },
  {
    id: "find-anagrams",
    label: "Find All Anagrams",
    technique: "Frequency Map",
    description:
      "Emit every starting code-point index whose substring is a permutation of the target pattern.",
  },
  {
    id: "minimum-window-substring",
    label: "Minimum Window Substring",
    technique: "Frequency Map",
    description:
      "Expand right until all pattern multiplicities are satisfied, then contract left to minimize window length.",
  },
  {
    id: "character-replacement",
    label: "Longest Repeating Replacement",
    technique: "Constraint Maintenance",
    description:
      "Maintain max character frequency inside the window (exact scan or historical max optimization) within budget K.",
  },
  {
    id: "sliding-maximum",
    label: "Sliding Window Maximum",
    technique: "Monotonic Deque",
    description:
      "Maintain strictly decreasing candidate values inside a bounded circular deque of indices in Θ(n) time.",
  },
  {
    id: "sliding-minimum",
    label: "Sliding Window Minimum",
    technique: "Monotonic Deque",
    description:
      "Maintain strictly increasing candidate values inside a bounded circular deque of indices in Θ(n) time.",
  },
] as const

const VALID_MODES = new Set<string>(SLIDING_WINDOW_MODE_OPTIONS.map((m) => m.id))

export function normalizeSlidingWindowMode(value?: string): SlidingWindowMode {
  if (value && VALID_MODES.has(value)) {
    return value as SlidingWindowMode
  }
  return "maximum-fixed-sum"
}

export function normalizeSlidingWindowVariant(
  value?: string,
  mode?: SlidingWindowMode,
): SlidingWindowVariant {
  if (
    value === "frequency-contraction" ||
    value === "last-seen-jump"
  ) {
    return mode === "longest-unique-substring" ? value : "canonical"
  }
  if (value === "exact-frequency" || value === "historical-max") {
    return mode === "character-replacement" ? value : "canonical"
  }
  return "canonical"
}

const finiteInt = z
  .number()
  .int()
  .min(SLIDING_WINDOW_INPUT_LIMITS.minValue)
  .max(SLIDING_WINDOW_INPUT_LIMITS.maxValue)

export const slidingWindowInputSchema = z
  .object({
    mode: z
      .enum([
        "maximum-fixed-sum",
        "minimum-fixed-sum",
        "maximum-average",
        "first-negative",
        "distinct-count",
        "maximum-consecutive-ones",
        "longest-unique-substring",
        "at-most-k-distinct",
        "exactly-k-distinct",
        "minimum-subarray-sum",
        "permutation-in-string",
        "find-anagrams",
        "minimum-window-substring",
        "character-replacement",
        "sliding-maximum",
        "sliding-minimum",
      ])
      .default("maximum-fixed-sum"),
    variant: z
      .enum([
        "canonical",
        "frequency-contraction",
        "last-seen-jump",
        "exact-frequency",
        "historical-max",
      ])
      .default("canonical"),
    values: z
      .array(finiteInt)
      .min(SLIDING_WINDOW_INPUT_LIMITS.minArrayLength)
      .max(SLIDING_WINDOW_INPUT_LIMITS.maxArrayLength)
      .default([2, 1, 5, 1, 3, 2]),
    windowSize: z.number().int().default(3),
    targetSum: z
      .number()
      .int()
      .min(SLIDING_WINDOW_INPUT_LIMITS.minPositiveTarget)
      .max(SLIDING_WINDOW_INPUT_LIMITS.maxTargetSum)
      .default(7),
    distinctLimit: z
      .number()
      .int()
      .min(0)
      .max(SLIDING_WINDOW_INPUT_LIMITS.maxDistinctLimit)
      .default(2),
    budgetK: z
      .number()
      .int()
      .min(0)
      .max(SLIDING_WINDOW_INPUT_LIMITS.maxReplacementBudget)
      .default(2),
    textInput: z.string().default("abcabcbb"),
    patternInput: z.string().default("abc"),
    normalizeCase: z.boolean().default(false),
    nullDisplayAsZero: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    const isFixed = (SLIDING_WINDOW_FIXED_MODES as readonly string[]).includes(
      data.mode,
    )
    if (isFixed) {
      if (data.values.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["values"],
          message: `Fixed-window mode "${data.mode}" requires a nonempty array (1 <= k <= n).`,
        })
      } else if (data.windowSize < 1 || data.windowSize > data.values.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["windowSize"],
          message: `Window size k=${data.windowSize} must satisfy 1 <= k <= array length (${data.values.length}).`,
        })
      }
    }

    if (data.mode === "maximum-consecutive-ones") {
      if (data.budgetK > SLIDING_WINDOW_INPUT_LIMITS.maxFlipBudget) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["budgetK"],
          message: `Flip budget K=${data.budgetK} cannot exceed ${SLIDING_WINDOW_INPUT_LIMITS.maxFlipBudget}.`,
        })
      }
      for (let i = 0; i < data.values.length; i++) {
        if (data.values[i] !== 0 && data.values[i] !== 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["values"],
            message: `Mode "maximum-consecutive-ones" requires binary values (0 or 1); found ${data.values[i]} at index ${i}.`,
          })
          break
        }
      }
    }

    if (data.mode === "minimum-subarray-sum") {
      for (let i = 0; i < data.values.length; i++) {
        if (data.values[i]! < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["values"],
            message: `Mode "minimum-subarray-sum" requires non-negative values (found ${data.values[i]} at index ${i}). Standard variable contraction breaks monotonicity on negative values.`,
          })
          break
        }
      }
    }

    const codePointsText = Array.from(data.textInput)
    if (codePointsText.length > SLIDING_WINDOW_INPUT_LIMITS.maxTextLength) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["textInput"],
        message: `Text input exceeds maximum ${SLIDING_WINDOW_INPUT_LIMITS.maxTextLength} Unicode code points.`,
      })
    }

    const codePointsPat = Array.from(data.patternInput)
    if (codePointsPat.length > SLIDING_WINDOW_INPUT_LIMITS.maxTextLength) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["patternInput"],
        message: `Pattern input exceeds maximum ${SLIDING_WINDOW_INPUT_LIMITS.maxTextLength} Unicode code points.`,
      })
    }
  })

export type SlidingWindowInput = z.infer<typeof slidingWindowInputSchema>
