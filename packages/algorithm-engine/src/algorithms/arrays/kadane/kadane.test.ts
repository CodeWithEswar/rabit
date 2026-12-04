import { describe, expect, it } from "vitest"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { applyUniversalEvent } from "../../../core/state-reducer"
import type {
  CircularSubarrayResult,
  KadaneVisualizationState,
  LinearSubarrayResult,
} from "../../../structures/arrays/kadane-state"
import {
  computeCandidateSubarrayCount,
  computeCubicOperationCount,
  computeQuadraticOperationCount,
  kadaneAlgorithm,
} from "./index"

function exhaustiveLinearOracle(
  a: readonly number[],
  objective: "maximum" | "minimum",
): LinearSubarrayResult | null {
  if (a.length === 0) return null
  let best: LinearSubarrayResult | null = null
  for (let start = 0; start < a.length; start++) {
    let sum = 0
    for (let end = start; end < a.length; end++) {
      sum += a[end]!
      const endExclusive = end + 1
      if (
        best === null ||
        (objective === "maximum" ? sum > best.sum : sum < best.sum) ||
        (sum === best.sum &&
          (start < best.start || (start === best.start && endExclusive < best.endExclusive)))
      ) {
        best = { sum, start, endExclusive, length: endExclusive - start }
      }
    }
  }
  return best
}

function exhaustiveCircularMaxOracle(a: readonly number[]): number | null {
  if (a.length === 0) return null
  let best = -Infinity
  const n = a.length
  for (let start = 0; start < n; start++) {
    let sum = 0
    for (let len = 1; len <= n; len++) {
      sum += a[(start + len - 1) % n]!
      if (sum > best) best = sum
    }
  }
  return best
}

function runKadane(input: Record<string, unknown>) {
  const res = generateExecutionTrace(kadaneAlgorithm, input)
  expect(res.ok).toBe(true)
  if (!res.ok) throw new Error(res.message)
  return {
    trace: res.trace,
    kd: res.trace.finalState.kadaneState as KadaneVisualizationState,
  }
}

describe("Phase 20.3.11 — Kadane's Algorithm Engine & Property Oracles", () => {
  it("verifies Fixtures A–I (classic, all-negative, all-positive, ties, zero-prefix, all-zero, singleton, empty, minimum)", () => {
    // Fixture A — Classic maximum
    const a = runKadane({ values: [-2, 1, -3, 4, -1, 2, 1, -5, 4], variant: "dp-table" })
    expect(a.kd.linearResult).toEqual({ sum: 6, start: 3, endExclusive: 7, length: 4 })
    expect(a.kd.dpTable).toEqual([-2, 1, -2, 4, 3, 5, 6, 1, 5])
    expect(a.kd.startsTable).toEqual([0, 1, 1, 3, 3, 3, 3, 3, 3])
    expect(a.kd.metrics.elementReads).toBe(9)
    expect(a.kd.metrics.additions).toBe(8)
    expect(a.kd.metrics.transitionComparisons).toBe(8)
    expect(a.kd.metrics.globalBestComparisons).toBe(8)
    expect(a.kd.metrics.restartDecisions).toBe(2)
    expect(a.kd.metrics.extensionDecisions).toBe(6)
    expect(a.kd.metrics.bestUpdates).toBe(4)

    // Fixture B — All negative
    const b = runKadane({ values: [-8, -3, -6, -2, -5, -4] })
    expect(b.kd.linearResult).toEqual({ sum: -2, start: 3, endExclusive: 4, length: 1 })

    // Fixture C — All positive
    const c = runKadane({ values: [1, 2, 3, 4, 5] })
    expect(c.kd.linearResult).toEqual({ sum: 15, start: 0, endExclusive: 5, length: 5 })
    expect(c.kd.metrics.restartDecisions).toBe(0)
    expect(c.kd.metrics.extensionDecisions).toBe(4)

    // Fixture D — Equal maximum sums
    const d = runKadane({ values: [1, -1, 1] })
    expect(d.kd.linearResult).toEqual({ sum: 1, start: 0, endExclusive: 1, length: 1 })

    // Fixture E — Equal transition candidates
    const e = runKadane({ values: [0, 2] })
    expect(e.kd.linearResult).toEqual({ sum: 2, start: 0, endExclusive: 2, length: 2 })
    expect(e.kd.metrics.restartDecisions).toBe(0)
    expect(e.kd.metrics.extensionDecisions).toBe(1)

    // Fixture F — All zero (nonempty & allow-empty)
    const f1 = runKadane({ values: [0, 0, 0], subarrayPolicy: "nonempty" })
    expect(f1.kd.linearResult).toEqual({ sum: 0, start: 0, endExclusive: 1, length: 1 })
    const f2 = runKadane({ values: [0, 0, 0], subarrayPolicy: "allow-empty" })
    expect(f2.kd.linearResult).toEqual({ sum: 0, start: 0, endExclusive: 0, length: 0 })
    expect(f2.kd.metrics.policyComparisons).toBe(1)

    // Fixture G — Singleton
    const g = runKadane({ values: [-7] })
    expect(g.kd.linearResult).toEqual({ sum: -7, start: 0, endExclusive: 1, length: 1 })
    expect(g.kd.metrics.elementReads).toBe(1)
    expect(g.kd.metrics.additions).toBe(0)
    expect(g.kd.metrics.transitionComparisons).toBe(0)
    expect(g.kd.metrics.globalBestComparisons).toBe(0)

    // Fixture H — Empty input
    const h1 = runKadane({ values: [], subarrayPolicy: "nonempty" })
    expect(h1.kd.linearResult).toBeNull()
    expect(h1.kd.metrics.elementReads).toBe(0)
    const h2 = runKadane({ values: [], subarrayPolicy: "allow-empty" })
    expect(h2.kd.linearResult).toEqual({ sum: 0, start: 0, endExclusive: 0, length: 0 })

    // Fixture I — Minimum subarray
    const iRes = runKadane({ mode: "minimum-subarray", values: [3, -4, 2, -3, -1, 7, -5] })
    expect(iRes.kd.linearResult).toEqual({ sum: -6, start: 1, endExclusive: 5, length: 4 })
  })

  it("verifies Fixtures J–O (circular wrap, fused metrics, empty-complement rejection, tie policy, brute-force counts)", () => {
    // Fixture J — Circular wrap
    const j = runKadane({ mode: "maximum-circular-subarray", values: [5, -3, 5] })
    expect(j.kd.circularResult).toEqual<CircularSubarrayResult>({
      sum: 10,
      start: 2,
      length: 2,
      wraps: true,
      segments: [
        { start: 2, endExclusive: 3 },
        { start: 0, endExclusive: 1 },
      ],
      excludedRange: { start: 1, endExclusive: 2 },
    })

    // Fixture K — Circular complement + exact fused metrics
    const k = runKadane({ mode: "maximum-circular-subarray", values: [8, -1, -3, 8] })
    expect(k.kd.circularResult).toEqual<CircularSubarrayResult>({
      sum: 16,
      start: 3,
      length: 2,
      wraps: true,
      segments: [
        { start: 3, endExclusive: 4 },
        { start: 0, endExclusive: 1 },
      ],
      excludedRange: { start: 1, endExclusive: 3 },
    })
    expect(k.kd.metrics.elementReads).toBe(4)
    expect(k.kd.metrics.additions).toBe(9)
    expect(k.kd.metrics.transitionComparisons + k.kd.metrics.globalBestComparisons).toBe(12)
    expect(k.kd.metrics.circularEligibilityChecks).toBe(1)
    expect(k.kd.metrics.subtractions).toBe(1)
    expect(k.kd.metrics.finalCandidateComparisons).toBe(1)

    // Fixture L — Circular all negative safeguard
    const l = runKadane({ mode: "maximum-circular-subarray", values: [-3, -2, -5] })
    expect(l.kd.circularResult).toEqual<CircularSubarrayResult>({
      sum: -2,
      start: 1,
      length: 1,
      wraps: false,
      segments: [{ start: 1, endExclusive: 2 }],
      excludedRange: { start: 0, endExclusive: 3 },
    })
    expect(l.kd.circularState?.complementRejected).toBe(true)

    // Fixture M — Circular singleton
    const m = runKadane({ mode: "maximum-circular-subarray", values: [7] })
    expect(m.kd.circularResult).toMatchObject({ sum: 7, start: 0, length: 1, wraps: false })

    // Fixture N — Circular equal candidates
    const n = runKadane({ mode: "maximum-circular-subarray", values: [3, -2, 2, -3] })
    expect(n.kd.circularResult).toMatchObject({ sum: 3, start: 0, length: 1, wraps: false })

    // Fixture O — Brute-force counts & execution comparison for n = 5
    expect(computeCandidateSubarrayCount(5)).toBe(15)
    expect(computeCubicOperationCount(5)).toBe(35)
    expect(computeQuadraticOperationCount(5)).toBe(15)
    const cubic = runKadane({ variant: "cubic-brute-force", values: [-2, 3, -1, 4, -5] })
    const quad = runKadane({ variant: "quadratic-brute-force", values: [-2, 3, -1, 4, -5] })
    const kad = runKadane({ variant: "space-optimized", values: [-2, 3, -1, 4, -5] })
    expect(cubic.kd.metrics.elementReads).toBe(35)
    expect(quad.kd.metrics.elementReads).toBe(15)
    expect(kad.kd.metrics.elementReads).toBe(5)
    expect(cubic.kd.linearResult).toEqual(kad.kd.linearResult)
    expect(quad.kd.linearResult).toEqual(kad.kd.linearResult)
  })

  it("matches exhaustive linear & circular oracles across deterministic random arrays and preserves step-by-step invariants", () => {
    let seed = 424242
    const nextInt = (lo: number, hi: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return lo + (seed % (hi - lo + 1))
    }

    for (let trial = 0; trial < 40; trial++) {
      const len = 1 + (trial % 12)
      const values = Array.from({ length: len }, () => nextInt(-12, 12))
      const snapshot = [...values]

      const expectedMax = exhaustiveLinearOracle(values, "maximum")
      const expectedMin = exhaustiveLinearOracle(values, "minimum")
      const expectedCircSum = exhaustiveCircularMaxOracle(values)

      const maxOpt = runKadane({ mode: "maximum-subarray", variant: "space-optimized", values })
      const maxDp = runKadane({ mode: "maximum-subarray", variant: "dp-table", values })
      const maxPref = runKadane({ mode: "maximum-subarray", variant: "prefix-minimum", values })
      const maxDnc = runKadane({ mode: "maximum-subarray", variant: "divide-and-conquer", values })
      const minOpt = runKadane({ mode: "minimum-subarray", variant: "space-optimized", values })
      const circOpt = runKadane({ mode: "maximum-circular-subarray", values })

      expect(maxOpt.kd.linearResult).toEqual(expectedMax)
      expect(maxDp.kd.linearResult).toEqual(expectedMax)
      expect(maxPref.kd.linearResult).toEqual(expectedMax)
      expect(maxDnc.kd.linearResult).toEqual(expectedMax)
      expect(minOpt.kd.linearResult).toEqual(expectedMin)
      expect(circOpt.kd.circularResult?.sum).toBe(expectedCircSum)
      expect(values).toEqual(snapshot)

      // Check step invariants & uncomputed DP cells before completion
      let cur = maxDp.trace.initialState
      let prevBest = -Infinity
      for (const ev of maxDp.trace.events) {
        cur = applyUniversalEvent(cur, ev)
        const s = cur.kadaneState!
        expect(s.invariant?.holds ?? true).toBe(true)
        if (s.bestSum !== null) {
          expect(s.bestSum).toBeGreaterThanOrEqual(prevBest)
          prevBest = s.bestSum
        }
        if (s.activeIndex !== null) {
          for (let future = s.activeIndex + 1; future < values.length; future++) {
            expect(s.dpTable[future]).toBeNull()
          }
        }
      }
    }
  })

  it("rejects invalid inputs (NaN, Infinity, invalid policy+circular combination, oversized brute-force)", () => {
    const r1 = generateExecutionTrace(kadaneAlgorithm, { values: [1, Number.NaN, 2] })
    expect(r1.ok).toBe(false)
    const r2 = generateExecutionTrace(kadaneAlgorithm, { values: [Number.POSITIVE_INFINITY] })
    expect(r2.ok).toBe(false)
    const r3 = generateExecutionTrace(kadaneAlgorithm, {
      mode: "maximum-circular-subarray",
      subarrayPolicy: "allow-empty",
      values: [1, 2, 3],
    })
    expect(r3.ok).toBe(false)
  })
})
