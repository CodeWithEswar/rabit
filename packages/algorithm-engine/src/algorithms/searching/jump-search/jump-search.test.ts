import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import {
  buildJumpBlocks,
  computeBlockCount,
  computeJumpTheoreticalBounds,
} from "./block-partition"
import { jumpSearchAlgorithm } from "./definition"
import { jumpSearchCanonical } from "./execute"
import { verifyJumpSearchInvariants } from "./invariants"
import { computeAutomaticJumpSize, resolveJumpSize } from "./jump-size"
import { JUMP_SEARCH_CLASSIC_VALUES } from "./presets"

function collectJumpTrace(input: {
  values: number[]
  target: number
  strategy: "automatic" | "custom"
  customJumpSize?: number
}) {
  const res = generateExecutionTrace(jumpSearchAlgorithm, input)
  expect(res.ok).toBe(true)
  if (!res.ok) throw new Error(res.message)
  let cursor = res.trace.initialState
  const states = [cursor]
  for (const evt of res.trace.events) {
    cursor = applyUniversalEvent(cursor, evt)
    states.push(cursor)
  }
  return { trace: res.trace, states, finalState: cursor }
}

function mulberry32(seed: number) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), t | 1)
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

describe("jump-search algorithm engine", () => {
  it("Fixture A (Classic): locates 31 at index 6 with exact metrics", () => {
    const { trace, finalState } = collectJumpTrace({
      values: [...JUMP_SEARCH_CLASSIC_VALUES],
      target: 31,
      strategy: "automatic",
    })

    const js = finalState.jumpSearchState!
    expect(js.jumpSize).toBe(4)
    expect(js.candidateBlock).toEqual({ start: 4, end: 8 })
    expect(js.result?.found).toBe(true)
    expect(js.result?.index).toBe(6)
    expect(trace.finalMetrics.endpointProbes).toBe(2)
    expect(trace.finalMetrics.scanProbes).toBe(3)
    expect(trace.finalMetrics.probes).toBe(5)
    expect(trace.finalMetrics.equalityComparisons).toBe(3)
    expect(trace.finalMetrics.orderingComparisons).toBe(4)
    expect(trace.finalMetrics.comparisons).toBe(7)
    expect(trace.finalMetrics.blockAdvances).toBe(1)
    expect(trace.finalMetrics.eliminatedBlocks).toBe(1)

    const inv = verifyJumpSearchInvariants(JUMP_SEARCH_CLASSIC_VALUES, js)
    expect(inv.every((c) => c.ok)).toBe(true)
  })

  it("Fixture B (Target at beginning): index 0 with 2 probes and 2 comparisons", () => {
    const { trace, finalState } = collectJumpTrace({
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      target: 1,
      strategy: "custom",
      customJumpSize: 3,
    })
    expect(finalState.jumpSearchState?.result?.index).toBe(0)
    expect(trace.finalMetrics.endpointProbes).toBe(1)
    expect(trace.finalMetrics.scanProbes).toBe(1)
    expect(trace.finalMetrics.probes).toBe(2)
    expect(trace.finalMetrics.comparisons).toBe(2)
  })

  it("Fixture C (Target at final index): index 8 with 3 endpoint + 3 scan probes", () => {
    const { trace, finalState } = collectJumpTrace({
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      target: 9,
      strategy: "custom",
      customJumpSize: 3,
    })
    expect(finalState.jumpSearchState?.result?.index).toBe(8)
    expect(trace.finalMetrics.endpointProbes).toBe(3)
    expect(trace.finalMetrics.scanProbes).toBe(3)
    expect(trace.finalMetrics.probes).toBe(6)
    expect(trace.finalMetrics.comparisons).toBe(8)
  })

  it("Fixture D (Target above max): eliminates all 3 blocks without scanning or advancing out of range", () => {
    const { trace, finalState } = collectJumpTrace({
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      target: 10,
      strategy: "custom",
      customJumpSize: 3,
    })
    expect(finalState.jumpSearchState?.result?.index).toBe(-1)
    expect(trace.finalMetrics.endpointProbes).toBe(3)
    expect(trace.finalMetrics.scanProbes).toBe(0)
    expect(trace.finalMetrics.comparisons).toBe(3)
    expect(trace.finalMetrics.eliminatedBlocks).toBe(3)
    expect(trace.finalMetrics.blockAdvances).toBe(2)
  })

  it("Fixture E (Target below minimum): stops immediately at a[0] > target", () => {
    const { trace, finalState } = collectJumpTrace({
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      target: 0,
      strategy: "custom",
      customJumpSize: 3,
    })
    expect(finalState.jumpSearchState?.result?.index).toBe(-1)
    expect(trace.finalMetrics.endpointProbes).toBe(1)
    expect(trace.finalMetrics.scanProbes).toBe(1)
    expect(trace.finalMetrics.comparisons).toBe(3)
  })

  it("Fixture F (Duplicate values): returns earliest occurrence at index 2", () => {
    const { trace, finalState } = collectJumpTrace({
      values: [1, 2, 4, 4, 4, 4, 7, 9],
      target: 4,
      strategy: "custom",
      customJumpSize: 3,
    })
    expect(finalState.jumpSearchState?.result?.index).toBe(2)
    expect(trace.finalMetrics.endpointProbes).toBe(1)
    expect(trace.finalMetrics.scanProbes).toBe(3)
    expect(trace.finalMetrics.comparisons).toBe(6)
  })

  it("Fixture G (Partial final block [9, 10)): handles truncated tail safely", () => {
    const { trace, finalState } = collectJumpTrace({
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      target: 10,
      strategy: "custom",
      customJumpSize: 3,
    })
    const js = finalState.jumpSearchState!
    expect(js.result?.index).toBe(9)
    expect(js.candidateBlock).toEqual({ start: 9, end: 10 })
    expect(trace.finalMetrics.endpointProbes).toBe(4)
    expect(trace.finalMetrics.scanProbes).toBe(1)
    expect(trace.finalMetrics.comparisons).toBe(5)
  })

  it("Fixture H & I (Empty array & missing inside candidate block)", () => {
    const emptyRes = collectJumpTrace({
      values: [],
      target: 10,
      strategy: "automatic",
    })
    expect(emptyRes.finalState.jumpSearchState?.result).toEqual({
      found: false,
      index: -1,
      jumpSize: null,
      candidateBlock: null,
    })
    expect(emptyRes.trace.finalMetrics.probes).toBe(0)
    expect(emptyRes.trace.finalMetrics.comparisons).toBe(0)

    const missRes = collectJumpTrace({
      values: [2, 4, 6, 8, 10, 12, 14, 16, 18],
      target: 9,
      strategy: "custom",
      customJumpSize: 3,
    })
    expect(missRes.finalState.jumpSearchState?.result?.index).toBe(-1)
    expect(missRes.trace.finalMetrics.endpointProbes).toBe(2)
    expect(missRes.trace.finalMetrics.scanProbes).toBe(2)
    expect(missRes.trace.finalMetrics.comparisons).toBe(6)
  })

  it("Fixture J & jump-size validation: rejects unsorted arrays and invalid jump sizes", () => {
    const unsorted = generateExecutionTrace(jumpSearchAlgorithm, {
      values: [5, 2, 8],
      target: 2,
      strategy: "automatic",
    })
    expect(unsorted.ok).toBe(false)

    expect(resolveJumpSize(10, "custom", 0).ok).toBe(false)
    expect(resolveJumpSize(10, "custom", -2).ok).toBe(false)
    expect(resolveJumpSize(10, "custom", 11).ok).toBe(false)
    expect(resolveJumpSize(10, "custom", 2.5).ok).toBe(false)
    expect(computeAutomaticJumpSize(0)).toBeNull()
    expect(computeAutomaticJumpSize(16)).toBe(4)
    expect(computeBlockCount(10, 3)).toBe(4)
    expect(buildJumpBlocks(10, 3)[3]).toEqual({
      index: 3,
      start: 9,
      end: 10,
      endpoint: 9,
      length: 1,
      status: "unvisited",
    })
    expect(computeJumpTheoreticalBounds(100, 10).combinedBound).toBe(20)
  })

  it("handles extreme jump sizes (m=1 and m=n) and seeded random oracle property checks", () => {
    const arr = [-9, -3, 0, 2, 5, 5, 5, 11, 24]
    expect(jumpSearchCanonical(arr, 5, 1)).toBe(4)
    expect(jumpSearchCanonical(arr, 5, arr.length)).toBe(4)
    expect(jumpSearchCanonical(arr, 99, 1)).toBe(-1)
    expect(() => jumpSearchCanonical(arr, 5, 0)).toThrow(RangeError)

    const rng = mulberry32(202612)
    for (let trial = 0; trial < 25; trial++) {
      const len = Math.floor(rng() * 30)
      const values = Array.from(
        { length: len },
        () => Math.floor(rng() * 40) - 10,
      ).sort((a, b) => a - b)
      const target =
        len > 0 && rng() < 0.7
          ? values[Math.floor(rng() * len)]!
          : Math.floor(rng() * 45) - 12
      const jumpSize =
        len === 0 ? undefined : 1 + Math.floor(rng() * Math.max(1, len))
      const expected = values.findIndex((v) => v === target)
      const actual = jumpSearchCanonical(values, target, jumpSize)
      expect(actual).toBe(expected)

      const { finalState } = collectJumpTrace({
        values,
        target,
        strategy: jumpSize ? "custom" : "automatic",
        customJumpSize: jumpSize,
      })
      expect(finalState.jumpSearchState?.result?.index).toBe(expected)
      expect(finalState.items.map((i) => i.value)).toEqual(values)
    }
  })

  it("supports deterministic checkpoint reverse reconstruction", () => {
    const res = generateExecutionTrace(jumpSearchAlgorithm, {
      values: [...JUMP_SEARCH_CLASSIC_VALUES],
      target: 31,
      strategy: "automatic",
    })
    expect(res.ok).toBe(true)
    if (!res.ok) return

    const midIdx = Math.floor(res.trace.events.length / 2)
    const reconstructed = reconstructStateAtStep(
      res.trace,
      applyUniversalEvent,
      midIdx,
    )
    expect(reconstructed.state.jumpSearchState?.jumpSize).toBe(4)
    expect(reconstructed.clampedStep).toBe(midIdx)
  })
})
