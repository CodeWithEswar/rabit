import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { BoundedCircularDeque } from "../../../structures/queue/circular-deque"
import { slidingWindowAlgorithm } from "./definition"
import { SLIDING_WINDOW_PRESET_SPECS } from "./presets"

function runSW(input: Record<string, unknown>, variant?: string) {
  const outcome = generateExecutionTrace(slidingWindowAlgorithm, input, {
    variant,
  })
  if (!outcome.ok) {
    throw new Error(`Expected valid trace for ${JSON.stringify(input)}: ${outcome.message}`)
  }
  const finalState = outcome.trace.finalState.slidingWindowState
  if (!finalState) {
    throw new Error("Expected final slidingWindowState")
  }
  return { outcome, finalState }
}

function bruteFixedSum(a: readonly number[], k: number, isMin = false): number {
  let best = isMin ? Infinity : -Infinity
  for (let i = 0; i <= a.length - k; i++) {
    let sum = 0
    for (let j = i; j < i + k; j++) sum += a[j]!
    best = isMin ? Math.min(best, sum) : Math.max(best, sum)
  }
  return best
}

function bruteSlidingExtremum(
  a: readonly number[],
  k: number,
  isMin: boolean,
): number[] {
  const out: number[] = []
  for (let i = 0; i <= a.length - k; i++) {
    let val = a[i]!
    for (let j = i + 1; j < i + k; j++) {
      val = isMin ? Math.min(val, a[j]!) : Math.max(val, a[j]!)
    }
    out.push(val)
  }
  return out
}

function bruteMinSubarrayLen(a: readonly number[], target: number): number | null {
  let best = Infinity
  for (let i = 0; i < a.length; i++) {
    let sum = 0
    for (let j = i; j < a.length; j++) {
      sum += a[j]!
      if (sum >= target) {
        best = Math.min(best, j - i + 1)
        break
      }
    }
  }
  return best === Infinity ? null : best
}

function bruteCharReplacement(text: string, k: number): number {
  const chars = Array.from(text)
  let best = 0
  for (let i = 0; i < chars.length; i++) {
    const map = new Map<string, number>()
    let maxF = 0
    for (let j = i; j < chars.length; j++) {
      const c = chars[j]!
      const cnt = (map.get(c) ?? 0) + 1
      map.set(c, cnt)
      maxF = Math.max(maxF, cnt)
      if (j - i + 1 - maxF <= k) {
        best = Math.max(best, j - i + 1)
      }
    }
  }
  return best
}

describe("Phase 20.3.10 — Sliding Window engine", () => {
  it("registers sliding-window in production registry and BoundedCircularDeque enforces capacity O(1)", () => {
    const registry = createDefaultAlgorithmRegistry()
    const entry = registry.getProduction("sliding-window")
    expect(entry).toBeDefined()
    expect(entry?.name).toBe("Sliding Window")
    expect(entry?.rendererId).toBe("sliding-window")

    const dq = new BoundedCircularDeque<number>(3)
    expect(dq.allocatedCapacity).toBe(3)
    dq.pushBack(10)
    dq.pushBack(20)
    dq.pushBack(30)
    expect(() => dq.pushBack(40)).toThrow(/capacity/i)
    expect(dq.popFront()).toBe(10)
    dq.pushBack(40)
    expect(dq.toArray()).toEqual([20, 30, 40])
  })

  it("Fixtures A-D: Fixed sum (max, negative, min, max average) and exact rolling-sum metrics", () => {
    // Fixture A: [2,1,5,1,3,2], K=3 (n=6, k=3 -> reads=9, adds=6, subs=3, slides=3, evaluated=4, bestComps=3)
    const resA = runSW({ mode: "maximum-fixed-sum", values: [2, 1, 5, 1, 3, 2], windowSize: 3 })
    expect(resA.finalState.result?.bestNumericValue).toBe(9)
    expect(resA.finalState.result?.bestRange).toEqual({ start: 2, endExclusive: 5 })
    expect(resA.finalState.windowSums).toEqual([8, 7, 9, 6])
    expect(resA.finalState.metrics.elementReads).toBe(9)
    expect(resA.finalState.metrics.additions).toBe(6)
    expect(resA.finalState.metrics.subtractions).toBe(3)
    expect(resA.finalState.metrics.completeSlides).toBe(3)
    expect(resA.finalState.metrics.evaluatedWindows).toBe(4)
    expect(resA.finalState.metrics.bestComparisons).toBe(3)

    // Fixture B: Negative array [-8,-3,-6,-2,-5], K=2
    const resB = runSW({ mode: "maximum-fixed-sum", values: [-8, -3, -6, -2, -5], windowSize: 2 })
    expect(resB.finalState.result?.bestNumericValue).toBe(-7)
    expect(resB.finalState.result?.bestRange).toEqual({ start: 3, endExclusive: 5 })

    // Fixture C: Min fixed sum
    const resC = runSW({ mode: "minimum-fixed-sum", values: [2, 1, 5, 1, 3, 2], windowSize: 3 })
    expect(resC.finalState.result?.bestNumericValue).toBe(6)
    expect(resC.finalState.result?.bestRange).toEqual({ start: 3, endExclusive: 6 })

    // Fixture D: Max average
    const resD = runSW({ mode: "maximum-average", values: [1, 12, -5, -6, 50, 3], windowSize: 4 })
    expect(resD.finalState.result?.bestNumericValue).toBe(12.75)
    expect(resD.finalState.result?.bestRange).toEqual({ start: 1, endExclusive: 5 })
    expect(resD.finalState.metrics.divisions).toBe(1)

    // Invalid K rejected without silent clamp
    expect(
      generateExecutionTrace(slidingWindowAlgorithm, {
        mode: "maximum-fixed-sum",
        values: [1, 2, 3],
        windowSize: 0,
      }).ok,
    ).toBe(false)
    expect(
      generateExecutionTrace(slidingWindowAlgorithm, {
        mode: "maximum-fixed-sum",
        values: [1, 2, 3],
        windowSize: 4,
      }).ok,
    ).toBe(false)
  })

  it("Fixtures E-G: First negative queue, distinct count frequency map, and max consecutive ones", () => {
    const resE = runSW({
      mode: "first-negative",
      values: [12, -1, -7, 8, -15, 30, 16, 28],
      windowSize: 3,
    })
    expect(resE.finalState.result?.outputValues).toEqual([-1, -1, -7, -15, -15, null])

    const resF = runSW({
      mode: "distinct-count",
      values: [1, 2, 1, 3, 4, 2, 3],
      windowSize: 4,
    })
    expect(resF.finalState.result?.outputValues).toEqual([3, 4, 4, 3])
    expect(resF.finalState.metrics.mapDeletions).toBeGreaterThan(0)

    const resG = runSW({
      mode: "maximum-consecutive-ones",
      values: [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0],
      budgetK: 2,
    })
    expect(resG.finalState.result?.bestNumericValue).toBe(6)
    expect(resG.finalState.result?.bestRange).toEqual({ start: 4, endExclusive: 10 })

    // Non-binary rejection
    expect(
      generateExecutionTrace(slidingWindowAlgorithm, {
        mode: "maximum-consecutive-ones",
        values: [1, 2, 0],
        budgetK: 1,
      }).ok,
    ).toBe(false)
  })

  it("Fixtures H-K & Z: Unique substring (contraction + last-seen + Unicode code points) & K distinct", () => {
    const resH1 = runSW(
      { mode: "longest-unique-substring", textInput: "abcabcbb" },
      "frequency-contraction",
    )
    const resH2 = runSW(
      { mode: "longest-unique-substring", textInput: "abcabcbb" },
      "last-seen-jump",
    )
    expect(resH1.finalState.result?.bestNumericValue).toBe(3)
    expect(resH1.finalState.result?.bestRange).toEqual({ start: 0, endExclusive: 3 })
    expect(resH2.finalState.result?.bestNumericValue).toBe(3)
    expect(resH2.finalState.result?.bestSubstring).toBe("abc")

    const resI = runSW(
      { mode: "longest-unique-substring", textInput: "abba" },
      "last-seen-jump",
    )
    expect(resI.finalState.result?.bestNumericValue).toBe(2)
    expect(resI.finalState.result?.bestSubstring).toBe("ab")

    const resZ = runSW({ mode: "longest-unique-substring", textInput: "a😀b😀c" })
    expect(resZ.finalState.result?.bestNumericValue).toBe(3)
    expect(resZ.finalState.result?.bestRange).toEqual({ start: 0, endExclusive: 3 })
    expect(resZ.finalState.result?.bestSubstring).toBe("a😀b")

    const resJ = runSW({ mode: "at-most-k-distinct", textInput: "eceba", distinctLimit: 2 })
    expect(resJ.finalState.result?.bestNumericValue).toBe(3)
    expect(resJ.finalState.result?.bestSubstring).toBe("ece")

    const resK = runSW({ mode: "exactly-k-distinct", textInput: "aabacbebebe", distinctLimit: 3 })
    expect(resK.finalState.result?.bestNumericValue).toBe(7)
    expect(resK.finalState.result?.bestSubstring).toBe("cbebebe")
  })

  it("Fixtures L-O: Minimum-size subarray sum and negative-value rejection", () => {
    const resL = runSW({ mode: "minimum-subarray-sum", values: [2, 3, 1, 2, 4, 3], targetSum: 7 })
    expect(resL.finalState.result?.bestNumericValue).toBe(2)
    expect(resL.finalState.result?.bestRange).toEqual({ start: 4, endExclusive: 6 })

    const resM = runSW({ mode: "minimum-subarray-sum", values: [0, 0, 5, 0], targetSum: 5 })
    expect(resM.finalState.result?.bestNumericValue).toBe(1)
    expect(resM.finalState.result?.bestRange).toEqual({ start: 2, endExclusive: 3 })

    const resN = runSW({ mode: "minimum-subarray-sum", values: [1, 1, 1], targetSum: 10 })
    expect(resN.finalState.result?.found).toBe(false)
    expect(resN.finalState.result?.bestNumericValue).toBeNull()

    const badNeg = generateExecutionTrace(slidingWindowAlgorithm, {
      mode: "minimum-subarray-sum",
      values: [1, -1, 5],
      targetSum: 5,
    })
    expect(badNeg.ok).toBe(false)
  })

  it("Fixtures P-V: Permutation, anagrams, minimum window substring, and character replacement", () => {
    const resP = runSW({ mode: "permutation-in-string", textInput: "eidbaooo", patternInput: "ab" })
    expect(resP.finalState.result?.found).toBe(true)
    expect(resP.finalState.result?.bestRange).toEqual({ start: 3, endExclusive: 5 })

    const resQ = runSW({ mode: "find-anagrams", textInput: "cbaebabacd", patternInput: "abc" })
    expect(resQ.finalState.result?.anagramIndices).toEqual([0, 6])

    const resR = runSW({ mode: "find-anagrams", textInput: "abab", patternInput: "ab" })
    expect(resR.finalState.result?.anagramIndices).toEqual([0, 1, 2])

    const resS = runSW({ mode: "minimum-window-substring", textInput: "ADOBECODEBANC", patternInput: "ABC" })
    expect(resS.finalState.result?.bestSubstring).toBe("BANC")
    expect(resS.finalState.result?.bestRange).toEqual({ start: 9, endExclusive: 13 })

    const resT = runSW({ mode: "minimum-window-substring", textInput: "AAABBC", patternInput: "AABC" })
    expect(resT.finalState.result?.bestSubstring).toBe("AABBC")
    expect(resT.finalState.result?.bestNumericValue).toBe(5)

    const resU = runSW({ mode: "minimum-window-substring", textInput: "a", patternInput: "aa" })
    expect(resU.finalState.result?.found).toBe(false)
    expect(resU.finalState.result?.bestSubstring).toBeNull()

    const resV1 = runSW(
      { mode: "character-replacement", textInput: "AABABBA", budgetK: 1 },
      "historical-max",
    )
    const resV2 = runSW(
      { mode: "character-replacement", textInput: "AABABBA", budgetK: 1 },
      "exact-frequency",
    )
    expect(resV1.finalState.result?.bestNumericValue).toBe(4)
    expect(resV1.finalState.result?.bestRange).toEqual({ start: 0, endExclusive: 4 })
    expect(resV2.finalState.result?.bestNumericValue).toBe(4)
  })

  it("Fixtures W-Y: Monotonic deque sliding maximum, minimum, equal-value tie policy & exact deque counts", () => {
    const resW = runSW({ mode: "sliding-maximum", values: [1, 3, -1, -3, 5, 3, 6, 7], windowSize: 3 })
    expect(resW.finalState.result?.outputValues).toEqual([3, 3, 5, 5, 6, 7])
    expect(resW.finalState.metrics.dequePushes).toBe(8)
    expect(resW.finalState.metrics.dequeFrontPops).toBe(1)
    expect(resW.finalState.metrics.dequeBackPops).toBe(6)
    expect(resW.finalState.metrics.outputWrites).toBe(6)

    const resX = runSW({ mode: "sliding-minimum", values: [1, 3, -1, -3, 5, 3, 6, 7], windowSize: 3 })
    expect(resX.finalState.result?.outputValues).toEqual([-1, -3, -3, -3, 3, 3])

    const resY = runSW({ mode: "sliding-maximum", values: [4, 4, 4, 4], windowSize: 2 })
    expect(resY.finalState.result?.outputValues).toEqual([4, 4, 4])
    expect(resY.finalState.metrics.dequePushes).toBe(4)
    expect(resY.finalState.metrics.dequeBackPops).toBe(3)
    expect(resY.finalState.metrics.dequeFrontPops).toBe(0)
    // Latest equal index policy: last deque entry retained is index 3
    expect(resY.finalState.dequeEntries.map((d) => d.index)).toEqual([3])
  })

  it("all 18 presets generate valid deterministic traces with exact checkpoint/seek reversibility", () => {
    for (const preset of SLIDING_WINDOW_PRESET_SPECS) {
      const { outcome } = runSW(preset.input)
      const trace = outcome.trace
      const mid = Math.floor(trace.events.length / 2)
      const fwd = reconstructStateAtStep(trace, applyUniversalEvent, mid)
      const end = reconstructStateAtStep(trace, applyUniversalEvent, trace.events.length - 1)
      const back = reconstructStateAtStep(trace, applyUniversalEvent, mid)
      expect(fwd.state.slidingWindowState).toEqual(back.state.slidingWindowState)
      expect(end.state.slidingWindowState?.phase).toBe("COMPLETED")
    }
  })

  it("randomized property oracle verification across fixed sum, deque max/min, min subarray, and replacement", () => {
    let seed = 445566
    const nextInt = (min: number, max: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return min + (seed % (max - min + 1))
    }

    const alphabet = ["A", "B", "C", "D"]
    for (let trial = 0; trial < 20; trial++) {
      const n = nextInt(2, 14)
      const k = nextInt(1, n)
      const signedArr = Array.from({ length: n }, () => nextInt(-15, 15))
      const posArr = Array.from({ length: n }, () => nextInt(0, 10))
      const text = Array.from({ length: n }, () => alphabet[nextInt(0, 3)]!).join("")
      const budget = nextInt(0, 3)

      const maxFixed = runSW({ mode: "maximum-fixed-sum", values: signedArr, windowSize: k })
      expect(maxFixed.finalState.result?.bestNumericValue).toBe(bruteFixedSum(signedArr, k, false))

      const minFixed = runSW({ mode: "minimum-fixed-sum", values: signedArr, windowSize: k })
      expect(minFixed.finalState.result?.bestNumericValue).toBe(bruteFixedSum(signedArr, k, true))

      const swMax = runSW({ mode: "sliding-maximum", values: signedArr, windowSize: k })
      expect(swMax.finalState.result?.outputValues).toEqual(bruteSlidingExtremum(signedArr, k, false))
      expect(swMax.finalState.metrics.peakDequeLength).toBeLessThanOrEqual(k)

      const swMin = runSW({ mode: "sliding-minimum", values: signedArr, windowSize: k })
      expect(swMin.finalState.result?.outputValues).toEqual(bruteSlidingExtremum(signedArr, k, true))

      const minSub = runSW({ mode: "minimum-subarray-sum", values: posArr, targetSum: 9 })
      expect(minSub.finalState.result?.bestNumericValue).toBe(bruteMinSubarrayLen(posArr, 9))

      const repHist = runSW(
        { mode: "character-replacement", textInput: text, budgetK: budget },
        "historical-max",
      )
      expect(repHist.finalState.result?.bestNumericValue).toBe(bruteCharReplacement(text, budget))
    }
  })
})
