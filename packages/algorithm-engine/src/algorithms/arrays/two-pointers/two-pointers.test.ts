import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { twoPointersAlgorithm } from "./definition"
import { TWO_POINTERS_PRESET_SPECS } from "./presets"

function runTP(input: Record<string, unknown>, variant?: string) {
  const outcome = generateExecutionTrace(twoPointersAlgorithm, input, {
    variant,
  })
  if (!outcome.ok) {
    throw new Error(`Expected valid trace for ${JSON.stringify(input)}: ${outcome.message}`)
  }
  const finalState = outcome.trace.finalState.twoPointersState
  if (!finalState) {
    throw new Error("Expected final twoPointersState")
  }
  return { outcome, finalState }
}

function naiveTwoSumCount(arr: readonly number[], target: number): [number, number] | null {
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i]! + arr[j]! === target) return [i, j]
    }
  }
  return null
}

function naiveContainerWater(heights: readonly number[]): number {
  let best = 0
  for (let i = 0; i < heights.length; i++) {
    for (let j = i + 1; j < heights.length; j++) {
      best = Math.max(best, (j - i) * Math.min(heights[i]!, heights[j]!))
    }
  }
  return best
}

function naiveTrappingRainWater(heights: readonly number[]): number {
  const n = heights.length
  let total = 0
  for (let i = 0; i < n; i++) {
    let lm = 0
    let rm = 0
    for (let l = 0; l <= i; l++) lm = Math.max(lm, heights[l]!)
    for (let r = i; r < n; r++) rm = Math.max(rm, heights[r]!)
    total += Math.max(0, Math.min(lm, rm) - heights[i]!)
  }
  return total
}

describe("Phase 20.3.09 — Two Pointers engine", () => {
  it("registers two-pointers in the default production registry", () => {
    const registry = createDefaultAlgorithmRegistry()
    const entry = registry.getProduction("two-pointers")
    expect(entry).toBeDefined()
    expect(entry?.name).toBe("Two Pointers")
    expect(entry?.rendererId).toBe("two-pointers")
  })

  it("Fixtures A-D: Sorted Pair Sum (exact match, shrink steps, missing target, duplicates, negative values)", () => {
    // Fixture A
    const resA = runTP({ mode: "pair-sum", values: [1, 2, 4, 6, 9, 11, 14], target: 13 })
    expect(resA.finalState.result?.foundMatch).toBe(true)
    expect(resA.finalState.result?.foundPairs[0]).toEqual([1, 5])

    // Fixture B
    const resB = runTP({ mode: "pair-sum", values: [2, 5, 7, 11, 15, 20], target: 18 })
    expect(resB.finalState.result?.foundPairs[0]).toEqual([2, 3])
    expect(resB.finalState.metrics.eliminatedElements).toBeGreaterThan(0)

    // Fixture C
    const resC = runTP({ mode: "pair-sum", values: [2, 5, 7, 11, 15], target: 19 })
    expect(resC.finalState.result?.foundMatch).toBe(false)
    expect(resC.finalState.result?.foundPairs).toEqual([])

    // Fixture D (duplicates + negatives)
    const resD = runTP({
      mode: "pair-sum",
      values: [-5, -2, 0, 2, 2, 4, 4, 8],
      target: 6,
      findAllMatches: true,
    })
    expect(resD.finalState.result?.foundPairs.length).toBeGreaterThanOrEqual(2)
    for (const [i, j] of resD.finalState.result!.foundPairs) {
      expect([-5, -2, 0, 2, 2, 4, 4, 8][i]! + [-5, -2, 0, 2, 2, 4, 4, 8][j]!).toBe(6)
    }
  })

  it("enforces sorted invariant on unsorted inputs unless sortAndSearch preprocessing is enabled", () => {
    const unsorted = [7, 2, 9, 1, 5]
    const rejected = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "pair-sum",
      values: unsorted,
      target: 9,
      sortAndSearch: false,
    })
    expect(rejected.ok).toBe(false)
    if (!rejected.ok) {
      expect(rejected.code).toBe("VALIDATION_ERROR")
      expect(rejected.message).toContain("ascending")
    }

    const withSort = runTP({
      mode: "pair-sum",
      values: unsorted,
      target: 9,
      sortAndSearch: true,
    })
    expect(withSort.finalState.sortedByPreprocessing).toBe(true)
    expect(withSort.finalState.result?.foundMatch).toBe(true)
    const [origI, origJ] = withSort.finalState.result!.originalMappedPairs[0]!
    expect(unsorted[origI]! + unsorted[origJ]!).toBe(9)
  })

  it("Fixtures E-F: Three Sum (3Sum) deduplication and all-zeroes boundary", () => {
    const resE = runTP({
      mode: "triplet-sum",
      values: [-4, -1, -1, 0, 1, 2],
      target: 0,
      uniqueTriplets: true,
    })
    expect(resE.finalState.result?.foundTriplets).toEqual([
      [-1, -1, 2],
      [-1, 0, 1],
    ])

    const resF = runTP({
      mode: "triplet-sum",
      values: [0, 0, 0, 0],
      target: 0,
      uniqueTriplets: true,
    })
    expect(resF.finalState.result?.foundTriplets).toEqual([[0, 0, 0]])
  })

  it("Fixtures G-I: Reversal reuse, Unicode NFKC palindrome, and exact mismatch halt", () => {
    const rev = runTP({
      mode: "array-reversal",
      values: [3, 6, 9, 12, 15],
      reversalStrategy: "iterative",
    })
    expect(rev.finalState.values).toEqual([15, 12, 9, 6, 3])
    expect(rev.finalState.metrics.swaps).toBe(2)

    const palNorm = runTP({
      mode: "palindrome",
      textInput: "A man, a plan, a canal: Panama",
      palindromeNormalize: true,
    })
    expect(palNorm.finalState.isPalindrome).toBe(true)

    // Multi-codepoint surrogate safety
    const palEmoji = runTP({
      mode: "palindrome",
      textInput: "🚀✨🚀",
      palindromeNormalize: false,
    })
    expect(palEmoji.finalState.isPalindrome).toBe(true)

    const palFail = runTP({
      mode: "palindrome",
      textInput: "race a car",
      palindromeNormalize: true,
    })
    expect(palFail.finalState.isPalindrome).toBe(false)
    expect(palFail.finalState.mismatchPair).toEqual([3, 4])
  })

  it("Fixtures J-L: In-place compaction (remove-duplicates, remove-element, move-zeroes)", () => {
    const dedup = runTP({
      mode: "remove-duplicates",
      values: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4],
    })
    expect(dedup.finalState.retainedLength).toBe(5)
    expect(dedup.finalState.values.slice(0, 5)).toEqual([0, 1, 2, 3, 4])

    const removeEl = runTP({
      mode: "remove-element",
      values: [0, 1, 2, 2, 3, 0, 4, 2],
      removeTargetValue: 2,
    })
    expect(removeEl.finalState.retainedLength).toBe(5)
    expect(removeEl.finalState.values.slice(0, 5)).toEqual([0, 1, 3, 0, 4])

    const moveZ = runTP({
      mode: "move-zeroes",
      values: [0, 1, 0, 3, 12],
    })
    expect(moveZ.finalState.retainedLength).toBe(3)
    expect(moveZ.finalState.values).toEqual([1, 3, 12, 0, 0])
  })

  it("Fixtures M-O: Sorted merge (forward & backward), intersection (unique & multiset), sorted squares", () => {
    const fwdMerge = runTP({
      mode: "merge-sorted",
      values: [1, 3, 5, 7],
      arrayB: [2, 4, 6, 8],
      mergeDirection: "forward",
    })
    expect(fwdMerge.finalState.result?.outputValues).toEqual([1, 2, 3, 4, 5, 6, 7, 8])

    const bwdMerge = runTP({
      mode: "merge-sorted",
      values: [1, 3, 5, 7],
      arrayB: [2, 4, 6, 8],
      mergeDirection: "backward",
    })
    expect(bwdMerge.finalState.result?.outputValues).toEqual([1, 2, 3, 4, 5, 6, 7, 8])

    const uniqInt = runTP({
      mode: "sorted-intersection",
      values: [1, 2, 2, 4, 6],
      arrayB: [2, 2, 3, 6],
      intersectionMode: "unique",
    })
    expect(uniqInt.finalState.result?.outputValues).toEqual([2, 6])

    const multiInt = runTP({
      mode: "sorted-intersection",
      values: [1, 2, 2, 4, 6],
      arrayB: [2, 2, 3, 6],
      intersectionMode: "multiset",
    })
    expect(multiInt.finalState.result?.outputValues).toEqual([2, 2, 6])

    const sq = runTP({
      mode: "sorted-squares",
      values: [-7, -3, 2, 3, 11],
    })
    expect(sq.finalState.result?.outputValues).toEqual([4, 9, 9, 49, 121])
  })

  it("Fixtures P-Q: Container With Most Water and Trapping Rain Water match O(n^2) brute-force oracles", () => {
    const container = runTP({
      mode: "container-water",
      values: [1, 8, 6, 2, 5, 4, 8, 3, 7],
    })
    expect(container.finalState.bestArea).toBe(49)
    expect(container.finalState.bestContainer).toEqual([1, 8])

    const rain = runTP({
      mode: "trapping-rain-water",
      values: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
    })
    expect(rain.finalState.totalWater).toBe(6)
    expect(rain.finalState.waterPerPosition).toEqual([0, 0, 1, 0, 1, 2, 1, 0, 0, 1, 0, 0])

    // Negative height rejection
    const badHeight = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "trapping-rain-water",
      values: [3, -1, 2],
    })
    expect(badHeight.ok).toBe(false)
  })

  it("Fixtures R-T: Floyd cycle detection (cycle entry+length, acyclic tail, self-loop, boundaries)", () => {
    const cyclic = runTP({
      mode: "cycle-detection",
      nextIndices: [1, 2, 3, 4, 5, 2],
      cycleStartIndex: 0,
    })
    expect(cyclic.finalState.result?.cycleResult?.hasCycle).toBe(true)
    expect(cyclic.finalState.result?.cycleResult?.entryIndex).toBe(2)
    expect(cyclic.finalState.result?.cycleResult?.cycleLength).toBe(4)

    const acyclic = runTP({
      mode: "cycle-detection",
      nextIndices: [1, 2, 3, -1],
      cycleStartIndex: 0,
    })
    expect(acyclic.finalState.result?.cycleResult?.hasCycle).toBe(false)

    const selfLoop = runTP({
      mode: "cycle-detection",
      nextIndices: [0],
      cycleStartIndex: 0,
    })
    expect(selfLoop.finalState.result?.cycleResult?.hasCycle).toBe(true)
    expect(selfLoop.finalState.result?.cycleResult?.entryIndex).toBe(0)
    expect(selfLoop.finalState.result?.cycleResult?.cycleLength).toBe(1)

    // Invalid successor index rejected
    const badSucc = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "cycle-detection",
      nextIndices: [1, 99],
      cycleStartIndex: 0,
    })
    expect(badSucc.ok).toBe(false)
  })

  it("all 21 preset specs generate clean valid traces and support deterministic backward/forward seek", () => {
    for (const preset of TWO_POINTERS_PRESET_SPECS) {
      const { outcome } = runTP(preset.input)
      const trace = outcome.trace
      expect(trace.events.length).toBeGreaterThan(0)
      const mid = Math.floor(trace.events.length / 2)
      const seekMid = reconstructStateAtStep(trace, applyUniversalEvent, mid)
      const seekEnd = reconstructStateAtStep(
        trace,
        applyUniversalEvent,
        trace.events.length - 1,
      )
      const seekBack = reconstructStateAtStep(trace, applyUniversalEvent, mid)
      expect(seekMid.state.twoPointersState).toEqual(seekBack.state.twoPointersState)
      expect(seekEnd.state.twoPointersState?.phase).toBe("COMPLETED")
    }
  })

  it("randomized oracle differential verification across sorted pair sum, container water, and trapping rain water", () => {
    let seed = 918273
    const nextInt = (min: number, max: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return min + (seed % (max - min + 1))
    }

    for (let trial = 0; trial < 20; trial++) {
      const len = nextInt(0, 14)
      const heights = Array.from({ length: len }, () => nextInt(0, 12))
      const sorted = Array.from({ length: len }, () => nextInt(-20, 20)).sort(
        (a, b) => a - b,
      )
      const target =
        len >= 2 ? sorted[0]! + sorted[len - 1]! - (trial % 2 === 0 ? 0 : 1) : 5

      const tpPair = runTP({ mode: "pair-sum", values: sorted, target })
      const brutePair = naiveTwoSumCount(sorted, target)
      expect(tpPair.finalState.result?.foundMatch).toBe(brutePair !== null)
      if (tpPair.finalState.result?.foundMatch) {
        const [i, j] = tpPair.finalState.result.foundPairs[0]!
        expect(sorted[i]! + sorted[j]!).toBe(target)
      }

      const tpContainer = runTP({ mode: "container-water", values: heights })
      expect(tpContainer.finalState.bestArea).toBe(naiveContainerWater(heights))

      const tpRain = runTP({ mode: "trapping-rain-water", values: heights })
      expect(tpRain.finalState.totalWater).toBe(naiveTrappingRainWater(heights))
    }
  })
})
