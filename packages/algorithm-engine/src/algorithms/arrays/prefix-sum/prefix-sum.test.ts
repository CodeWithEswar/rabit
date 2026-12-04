import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  computePrefixInputVersion,
  createSeededRng,
  generateExecutionTrace,
  prefixSumAlgorithm,
  prefixSumInputSchema,
  reconstructStateAtStep,
} from "../../../index"

function bruteRangeSum(arr: readonly number[], left: number, right: number): number {
  let sum = 0
  for (let i = left; i <= right; i++) sum += arr[i]!
  return sum
}

function bruteCountSubarrays(arr: readonly number[], k: number): number {
  let total = 0
  for (let i = 0; i < arr.length; i++) {
    let sum = 0
    for (let j = i; j < arr.length; j++) {
      sum += arr[j]!
      if (sum === k) total += 1
    }
  }
  return total
}

function bruteRectSum(
  mat: readonly (readonly number[])[],
  t: number,
  l: number,
  b: number,
  r: number,
): number {
  let sum = 0
  for (let row = t; row <= b; row++) {
    for (let col = l; col <= r; col++) {
      sum += mat[row]![col]!
    }
  }
  return sum
}

describe("Phase 20.3.06 — Prefix Sum Engine & Fixtures A-N", () => {
  it("verifies Fixture A (Exclusive construction) and Fixture B (Inclusive construction)", () => {
    const outEx = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "construction",
      representation: "exclusive",
      values: [3, 1, 4, 2, 5],
    })
    expect(outEx.ok).toBe(true)
    if (outEx.ok) {
      const ps = outEx.trace.finalState.prefixSumState!
      expect(ps.builtSnapshot?.prefix).toEqual([0, 3, 4, 8, 10, 15])
      expect(ps.constructionMetrics.inputReads).toBe(5)
      expect(ps.constructionMetrics.prefixReads).toBe(5)
      expect(ps.constructionMetrics.additions).toBe(5)
      expect(ps.constructionMetrics.prefixWrites).toBe(6)
      expect(ps.constructionMetrics.allocatedSlots).toBe(6)
    }

    const outInc = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "construction",
      representation: "inclusive",
      values: [3, 1, 4, 2, 5],
    })
    expect(outInc.ok).toBe(true)
    if (outInc.ok) {
      const ps = outInc.trace.finalState.prefixSumState!
      expect(ps.builtSnapshot?.prefix).toEqual([3, 4, 8, 10, 15])
      expect(ps.constructionMetrics.inputReads).toBe(5)
      expect(ps.constructionMetrics.prefixReads).toBe(4)
      expect(ps.constructionMetrics.additions).toBe(4)
      expect(ps.constructionMetrics.prefixWrites).toBe(5)
    }
  })

  it("verifies Fixture C (Exclusive query), Fixture D (Inclusive L=0), Fixture E (Signed), Fixture M (Range average), Fixture N (Capacity)", () => {
    // Fixture C
    const c = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "range-query",
      representation: "exclusive",
      values: [3, 1, 4, 2, 5, 6, 2],
      query: { id: "c", left: 2, right: 5 },
    })
    expect(c.ok).toBe(true)
    if (c.ok) {
      const ps = c.trace.finalState.prefixSumState!
      expect(ps.activeQueryResult?.sum).toBe(17)
      expect(ps.queryMetrics.prefixReads).toBe(2)
      expect(ps.queryMetrics.subtractions).toBe(1)
      expect(ps.queryMetrics.inputReads).toBe(0)
    }

    // Fixture D
    const d = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "range-query",
      representation: "inclusive",
      values: [3, 1, 4, 2, 5],
      query: { id: "d", left: 0, right: 2 },
    })
    expect(d.ok).toBe(true)
    if (d.ok) {
      const ps = d.trace.finalState.prefixSumState!
      expect(ps.activeQueryResult?.sum).toBe(8)
      expect(ps.queryMetrics.prefixReads).toBe(1)
      expect(ps.queryMetrics.subtractions).toBe(0)
    }

    // Fixture E
    const e = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "range-query",
      representation: "exclusive",
      values: [4, -2, 3, -5, 6],
      query: { id: "e", left: 1, right: 3 },
    })
    expect(e.ok).toBe(true)
    if (e.ok) {
      const ps = e.trace.finalState.prefixSumState!
      expect(ps.builtSnapshot?.prefix).toEqual([0, 4, 2, 5, 0, 6])
      expect(ps.activeQueryResult?.sum).toBe(-4)
    }

    // Fixture M
    const m = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "range-average",
      representation: "exclusive",
      values: [3, 1, 4, 2, 5, 6, 2],
      query: { id: "m", left: 2, right: 5 },
    })
    expect(m.ok).toBe(true)
    if (m.ok) {
      const res = m.trace.finalState.prefixSumState!.activeQueryResult!
      expect(res.sum).toBe(17)
      expect(res.length).toBe(4)
      expect(res.average).toBe(4.25)
      expect(m.trace.finalState.metrics.divisions).toBe(1)
    }

    // Fixture N
    const n = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "construction",
      representation: "exclusive",
      values: [1, 2, 3],
      capacity: 8,
    })
    expect(n.ok).toBe(true)
    if (n.ok) {
      const ps = n.trace.finalState.prefixSumState!
      expect(ps.builtSnapshot?.prefix).toEqual([0, 1, 3, 6])
      expect(ps.builtSnapshot?.prefix.length).toBe(4)
      expect(ps.capacity).toBe(8)
    }
  })

  it("verifies Fixture F (Empty array) and rejects invalid queries, NaN, Infinity, and ragged matrices", () => {
    const incEmpty = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "construction",
      representation: "inclusive",
      values: [],
    })
    expect(incEmpty.ok).toBe(true)
    if (incEmpty.ok) {
      expect(incEmpty.trace.finalState.prefixSumState?.builtSnapshot?.prefix).toEqual([])
      expect(incEmpty.trace.finalMetrics.inputReads).toBe(0)
      expect(incEmpty.trace.finalMetrics.prefixWrites).toBe(0)
    }

    const excEmpty = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "construction",
      representation: "exclusive",
      values: [],
    })
    expect(excEmpty.ok).toBe(true)
    if (excEmpty.ok) {
      expect(excEmpty.trace.finalState.prefixSumState?.builtSnapshot?.prefix).toEqual([0])
    }

    // Reject nonempty query on empty array
    expect(
      prefixSumInputSchema.safeParse({
        mode: "range-query",
        representation: "exclusive",
        values: [],
        query: { id: "bad", left: 0, right: 0 },
      }).success,
    ).toBe(false)

    // Reject reversed bounds, out-of-bounds, NaN, Infinity, and ragged matrix
    expect(
      prefixSumInputSchema.safeParse({
        mode: "range-query",
        values: [1, 2, 3],
        query: { id: "rev", left: 2, right: 1 },
      }).success,
    ).toBe(false)
    expect(
      prefixSumInputSchema.safeParse({
        mode: "range-query",
        values: [1, 2, 3],
        query: { id: "oob", left: 0, right: 3 },
      }).success,
    ).toBe(false)
    expect(
      prefixSumInputSchema.safeParse({
        mode: "construction",
        values: [Number.NaN, 2],
      }).success,
    ).toBe(false)
    expect(
      prefixSumInputSchema.safeParse({
        mode: "construction",
        values: [Number.POSITIVE_INFINITY, 2],
      }).success,
    ).toBe(false)
    expect(
      prefixSumInputSchema.safeParse({
        mode: "matrix-prefix",
        values: [],
        matrix: [
          [1, 2],
          [3],
        ],
      }).success,
    ).toBe(false)
  })

  it("verifies Fixture G (Frequency prefix) and Fixtures H, I, J (Subarray sum equals K)", () => {
    const g = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "frequency-prefix",
      representation: "exclusive",
      values: [2, 1, 2, 3, 2, 2],
      frequencyTarget: 2,
      query: { id: "g", left: 1, right: 4 },
    })
    expect(g.ok).toBe(true)
    if (g.ok) {
      const ps = g.trace.finalState.prefixSumState!
      expect(ps.builtSnapshot?.prefix).toEqual([0, 1, 1, 2, 2, 3, 4])
      expect(ps.activeQueryResult?.sum).toBe(2)
    }

    // Fixture H (both quadratic and optimized)
    const hOpt = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "subarray-sum",
      values: [1, 2, 1, 2, 1],
      targetK: 3,
      subarrayStrategy: "optimized-map",
    })
    const hQuad = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "subarray-sum",
      values: [1, 2, 1, 2, 1],
      targetK: 3,
      subarrayStrategy: "quadratic-prefix",
    })
    expect(hOpt.ok && hQuad.ok).toBe(true)
    if (hOpt.ok && hQuad.ok) {
      expect(hOpt.trace.finalState.prefixSumState?.totalMatches).toBe(4)
      expect(hQuad.trace.finalState.prefixSumState?.totalMatches).toBe(4)
      expect(hQuad.trace.finalState.prefixSumState?.subarrayMetrics.quadraticCandidates).toBe(15)
      expect(hOpt.trace.finalState.prefixSumState?.subarrayMetrics.matchLookups).toBe(5)
      expect(hOpt.trace.finalState.prefixSumState?.subarrayMetrics.updateLookups).toBe(5)
      expect(hOpt.trace.finalState.prefixSumState?.subarrayMetrics.frequencyWrites).toBe(6)
    }

    // Fixture I
    const iOut = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "subarray-sum",
      values: [1, -1, 1, -1],
      targetK: 0,
      subarrayStrategy: "optimized-map",
    })
    expect(iOut.ok).toBe(true)
    if (iOut.ok) {
      expect(iOut.trace.finalState.prefixSumState?.totalMatches).toBe(4)
      expect(iOut.trace.finalState.prefixSumState?.subarrayMetrics.distinctPrefixKeys).toBe(2)
    }

    // Fixture J
    const jOut = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "subarray-sum",
      values: [0, 0, 0, 0],
      targetK: 0,
      subarrayStrategy: "optimized-map",
    })
    expect(jOut.ok).toBe(true)
    if (jOut.ok) {
      const ps = jOut.trace.finalState.prefixSumState!
      expect(ps.totalMatches).toBe(10)
      expect(ps.frequencyEntries).toEqual([[0, 5]])
    }
  })

  it("verifies Fixture K (Matrix construction), Fixture L (Rectangle query), snapshot reuse, and multiple queries", () => {
    const matOut = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "matrix-prefix",
      values: [],
      matrix: [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      rectangle: { id: "rect", top: 1, left: 1, bottom: 2, right: 2 },
    })
    expect(matOut.ok).toBe(true)
    if (matOut.ok) {
      const ps = matOut.trace.finalState.prefixSumState!
      expect(ps.matrixSnapshot?.prefix).toEqual([
        [0, 0, 0, 0],
        [0, 1, 3, 6],
        [0, 5, 12, 21],
        [0, 12, 27, 45],
      ])
      expect(ps.constructionMetrics.inputReads).toBe(9)
      expect(ps.constructionMetrics.prefixReads).toBe(27)
      expect(ps.constructionMetrics.additions).toBe(18)
      expect(ps.constructionMetrics.subtractions).toBe(9)
      expect(ps.constructionMetrics.prefixWrites).toBe(9)
      expect(ps.constructionMetrics.allocatedSlots).toBe(16)
      expect(ps.constructionMetrics.initializationWrites).toBe(16)

      expect(ps.rectangleResult?.sum).toBe(28)
      expect(ps.queryMetrics.prefixReads).toBe(4)
      expect(ps.queryMetrics.subtractions).toBe(2)
      expect(ps.queryMetrics.additions).toBe(1)
    }

    // Multiple queries & immutable snapshot reuse
    const values = [3, 1, 4, 2, 5, 6, 2]
    const buildFirst = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "multiple-queries",
      representation: "exclusive",
      values,
      queries: [
        { id: "q1", left: 0, right: 2 },
        { id: "q2", left: 2, right: 5 },
      ],
    })
    expect(buildFirst.ok).toBe(true)
    if (!buildFirst.ok) return

    const snap = buildFirst.trace.finalState.prefixSumState!.builtSnapshot!
    expect(snap.inputVersion).toBe(
      computePrefixInputVersion({
        mode: "range-query",
        representation: "exclusive",
        values,
      }),
    )

    // Reusing snapshot executes query with zero rebuild ops
    const reused = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "range-query",
      representation: "exclusive",
      values,
      query: { id: "q3", left: 4, right: 6 },
      reusableSnapshot: snap,
    })
    expect(reused.ok).toBe(true)
    if (reused.ok) {
      const ps = reused.trace.finalState.prefixSumState!
      expect(ps.reusedSnapshot).toBe(true)
      expect(ps.activeQueryResult?.sum).toBe(13)
      expect(ps.constructionMetrics.additions).toBe(0)
      expect(reused.trace.finalMetrics.inputReads).toBe(0)
      expect(reused.trace.finalMetrics.prefixReads).toBe(2)
      expect(reused.trace.finalMetrics.subtractions).toBe(1)
    }

    // Stale snapshot (different input array) is NOT reused
    const staleAttempt = generateExecutionTrace(prefixSumAlgorithm, {
      mode: "range-query",
      representation: "exclusive",
      values: [3, 1, 4, 2, 5, 6, 99],
      query: { id: "q4", left: 4, right: 6 },
      reusableSnapshot: snap,
    })
    expect(staleAttempt.ok).toBe(true)
    if (staleAttempt.ok) {
      expect(staleAttempt.trace.finalState.prefixSumState?.reusedSnapshot).toBe(false)
      expect(staleAttempt.trace.finalState.prefixSumState?.activeQueryResult?.sum).toBe(110)
    }
  })

  it("matches brute-force oracles and deterministic seek across 50 randomized seeds", () => {
    const rng = createSeededRng(20306)
    for (let trial = 0; trial < 50; trial++) {
      const n = Math.floor(rng() * 11) + 1
      const values = Array.from(
        { length: n },
        () => Math.floor(rng() * 21) - 10,
      )
      const a = Math.floor(rng() * n)
      const b = Math.floor(rng() * n)
      const left = Math.min(a, b)
      const right = Math.max(a, b)
      const rep = trial % 2 === 0 ? "exclusive" : "inclusive"

      const rOut = generateExecutionTrace(prefixSumAlgorithm, {
        mode: "range-query",
        representation: rep,
        values,
        query: { id: `t-${trial}`, left, right },
      })
      expect(rOut.ok).toBe(true)
      if (rOut.ok) {
        expect(rOut.trace.finalState.prefixSumState?.activeQueryResult?.sum).toBe(
          bruteRangeSum(values, left, right),
        )
        const mid = Math.floor(rOut.trace.events.length / 2)
        const seekA = reconstructStateAtStep(rOut.trace, applyUniversalEvent, mid)
        const seekB = reconstructStateAtStep(rOut.trace, applyUniversalEvent, mid)
        expect(seekA.state.prefixSumState).toEqual(seekB.state.prefixSumState)
      }

      const targetK = Math.floor(rng() * 11) - 5
      const sOpt = generateExecutionTrace(prefixSumAlgorithm, {
        mode: "subarray-sum",
        values,
        targetK,
        subarrayStrategy: "optimized-map",
      })
      const sQuad = generateExecutionTrace(prefixSumAlgorithm, {
        mode: "subarray-sum",
        values,
        targetK,
        subarrayStrategy: "quadratic-prefix",
      })
      expect(sOpt.ok && sQuad.ok).toBe(true)
      if (sOpt.ok && sQuad.ok) {
        const expectedCount = bruteCountSubarrays(values, targetK)
        expect(sOpt.trace.finalState.prefixSumState?.totalMatches).toBe(expectedCount)
        expect(sQuad.trace.finalState.prefixSumState?.totalMatches).toBe(expectedCount)
      }
    }

    // 2D randomized matrix rectangle oracle (10 trials)
    for (let trial = 0; trial < 10; trial++) {
      const rows = Math.floor(rng() * 4) + 1
      const cols = Math.floor(rng() * 4) + 1
      const matrix = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => Math.floor(rng() * 21) - 10),
      )
      const r1 = Math.floor(rng() * rows)
      const r2 = Math.floor(rng() * rows)
      const c1 = Math.floor(rng() * cols)
      const c2 = Math.floor(rng() * cols)
      const rect = {
        id: `m-${trial}`,
        top: Math.min(r1, r2),
        bottom: Math.max(r1, r2),
        left: Math.min(c1, c2),
        right: Math.max(c1, c2),
      }
      const mOut = generateExecutionTrace(prefixSumAlgorithm, {
        mode: "matrix-prefix",
        values: [],
        matrix,
        rectangle: rect,
      })
      expect(mOut.ok).toBe(true)
      if (mOut.ok) {
        expect(mOut.trace.finalState.prefixSumState?.rectangleResult?.sum).toBe(
          bruteRectSum(matrix, rect.top, rect.left, rect.bottom, rect.right),
        )
      }
    }
  })
})
