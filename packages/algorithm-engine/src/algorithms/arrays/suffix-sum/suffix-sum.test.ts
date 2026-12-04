import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { computeEquilibriumBruteForce } from "./equilibrium"
import { suffixSumAlgorithm } from "./definition"
import { computePartitionBruteForce } from "./partition"
import { computeProductExceptSelfOracle } from "./product-except-self"
import { buildInclusivePrefixWithTrace } from "../prefix-sum/inclusive"
import { computeDirectRangeSum } from "../prefix-sum/range-query"
import { createSeededRng } from "../../../validation/input-validation"

describe("Phase 20.3.07 — Suffix Sum Engine & Bidirectional Aggregation", () => {
  it("verifies Fixture A (Inclusive suffix [3,1,4,2,5]) and exact metrics", () => {
    const out = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5],
      mode: "construction",
      representation: "inclusive",
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const ss = out.trace.finalState.suffixSumState!
    const m = out.trace.finalState.metrics
    expect(ss.suffix).toEqual([15, 12, 11, 7, 5])
    expect(m.inputReads).toBe(5)
    expect(m.suffixReads).toBe(4)
    expect(m.additions).toBe(4)
    expect(m.suffixWrites).toBe(5)
    expect(ss.constructionMetrics.allocatedSlots).toBe(5)
  })

  it("verifies Fixture B (Exclusive suffix [3,1,4,2,5]) without reading A[0]", () => {
    const out = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5],
      mode: "construction",
      representation: "exclusive",
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const ss = out.trace.finalState.suffixSumState!
    const m = out.trace.finalState.metrics
    expect(ss.suffix).toEqual([12, 11, 7, 5, 0])
    expect(m.inputReads).toBe(4)
    expect(m.suffixReads).toBe(4)
    expect(m.additions).toBe(4)
    expect(m.suffixWrites).toBe(5)
    expect(m.sentinelWrites).toBe(1)
  })

  it("verifies Fixture C (Padded suffix [3,1,4,2,5]) and exact metrics", () => {
    const out = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5],
      mode: "construction",
      representation: "padded-inclusive",
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const ss = out.trace.finalState.suffixSumState!
    const m = out.trace.finalState.metrics
    expect(ss.suffix).toEqual([15, 12, 11, 7, 5, 0])
    expect(m.inputReads).toBe(5)
    expect(m.suffixReads).toBe(5)
    expect(m.additions).toBe(5)
    expect(m.suffixWrites).toBe(6)
    expect(m.sentinelWrites).toBe(1)
  })

  it("verifies Fixture D, E, F, R (Range query [2,5], signed input, empty input, reserved capacity)", () => {
    const fd = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5, 6, 2],
      mode: "range-query",
      representation: "padded-inclusive",
      query: { id: "q-d", left: 2, right: 5 },
    })
    expect(fd.ok).toBe(true)
    if (!fd.ok) return
    const ssd = fd.trace.finalState.suffixSumState!
    expect(ssd.suffix).toEqual([23, 20, 19, 15, 13, 8, 2, 0])
    expect(ssd.activeQueryResult?.sum).toBe(17)
    expect(ssd.queryMetrics.suffixReads).toBe(2)
    expect(ssd.queryMetrics.subtractions).toBe(1)

    // Inclusive R = n-1 skips subtraction (1 read, 0 subtractions)
    const inclRightEnd = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5, 6, 2],
      mode: "range-query",
      representation: "inclusive",
      query: { id: "q-end", left: 2, right: 6 },
    })
    expect(inclRightEnd.ok).toBe(true)
    if (inclRightEnd.ok) {
      const ssi = inclRightEnd.trace.finalState.suffixSumState!
      expect(ssi.activeQueryResult?.sum).toBe(19)
      expect(ssi.queryMetrics.suffixReads).toBe(1)
      expect(ssi.queryMetrics.subtractions).toBe(0)
    }

    // Exclusive L = 0 adds A[0] + E[0] - E[R]
    const exclLeft0 = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5, 6, 2],
      mode: "range-query",
      representation: "exclusive",
      query: { id: "q-l0", left: 0, right: 5 },
    })
    expect(exclLeft0.ok).toBe(true)
    if (exclLeft0.ok) {
      const sse = exclLeft0.trace.finalState.suffixSumState!
      expect(sse.activeQueryResult?.sum).toBe(21)
      expect(sse.queryMetrics.inputReads).toBe(1)
      expect(sse.queryMetrics.additions).toBe(1)
    }

    const fe = generateExecutionTrace(suffixSumAlgorithm, {
      values: [4, -2, 3, -5, 6],
      mode: "range-query",
      representation: "padded-inclusive",
      query: { id: "q-e", left: 1, right: 3 },
    })
    expect(fe.ok).toBe(true)
    if (fe.ok) {
      expect(fe.trace.finalState.suffixSumState?.suffix).toEqual([6, 2, 4, 1, 6, 0])
      expect(fe.trace.finalState.suffixSumState?.activeQueryResult?.sum).toBe(-4)
    }

    const fPadEmpty = generateExecutionTrace(suffixSumAlgorithm, {
      values: [],
      mode: "construction",
      representation: "padded-inclusive",
    })
    const fInclEmpty = generateExecutionTrace(suffixSumAlgorithm, {
      values: [],
      mode: "construction",
      representation: "inclusive",
    })
    const fExclEmpty = generateExecutionTrace(suffixSumAlgorithm, {
      values: [],
      mode: "construction",
      representation: "exclusive",
    })
    expect(fPadEmpty.ok && fPadEmpty.trace.finalState.suffixSumState?.suffix).toEqual([0])
    expect(fInclEmpty.ok && fInclEmpty.trace.finalState.suffixSumState?.suffix).toEqual([])
    expect(fExclEmpty.ok && fExclEmpty.trace.finalState.suffixSumState?.suffix).toEqual([])

    const fr = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 2, 3],
      capacity: 8,
      mode: "construction",
      representation: "padded-inclusive",
    })
    expect(fr.ok && fr.trace.finalState.suffixSumState?.suffix).toEqual([6, 5, 3, 0])
  })

  it("verifies Fixture G (Frequency [2,1,2,3,2,2], target=2, query [1,4])", () => {
    const out = generateExecutionTrace(suffixSumAlgorithm, {
      values: [2, 1, 2, 3, 2, 2],
      mode: "frequency-suffix",
      frequencyTarget: 2,
      query: { id: "q-g", left: 1, right: 4 },
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const ss = out.trace.finalState.suffixSumState!
    expect(ss.suffix).toEqual([4, 3, 3, 2, 2, 1, 0])
    expect(ss.activeQueryResult?.sum).toBe(2)
    expect(ss.constructionMetrics.inputReads).toBe(6)
    expect(ss.constructionMetrics.equalityComparisons).toBe(6)
    expect(ss.constructionMetrics.suffixReads).toBe(6)
    expect(ss.constructionMetrics.additions).toBe(6)
    expect(ss.constructionMetrics.suffixWrites).toBe(7)
  })

  it("verifies Fixtures H, I, J, K, L, M (Equilibrium & Partitioning)", () => {
    // H: [1, 7, 3, 6, 5, 6]
    const hOpt = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 7, 3, 6, 5, 6],
      mode: "equilibrium-index",
      equilibriumStrategy: "optimized",
      equilibriumTarget: "all",
    })
    expect(hOpt.ok).toBe(true)
    if (hOpt.ok) {
      const s = hOpt.trace.finalState.suffixSumState!
      expect(s.equilibriumIndices).toEqual([3])
      expect(s.equilibriumMetrics.totalPassInputReads).toBe(6)
      expect(s.equilibriumMetrics.totalPassAdditions).toBe(6)
      expect(s.equilibriumMetrics.scanInputReads).toBe(6)
      expect(s.equilibriumMetrics.rightSumSubtractions).toBe(12)
      expect(s.equilibriumMetrics.equalityComparisons).toBe(6)
      expect(s.equilibriumMetrics.leftSumAdditions).toBe(6)
    }

    const hPre = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 7, 3, 6, 5, 6],
      mode: "equilibrium-index",
      equilibriumStrategy: "precomputed",
    })
    expect(hPre.ok && hPre.trace.finalState.suffixSumState?.equilibriumIndices).toEqual([3])

    const fi = generateExecutionTrace(suffixSumAlgorithm, {
      values: [0, 0, 0],
      mode: "equilibrium-index",
    })
    expect(fi.ok && fi.trace.finalState.suffixSumState?.equilibriumIndices).toEqual([0, 1, 2])

    const fj = generateExecutionTrace(suffixSumAlgorithm, {
      values: [42],
      mode: "equilibrium-index",
    })
    expect(fj.ok && fj.trace.finalState.suffixSumState?.equilibriumIndices).toEqual([0])

    const fk = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 2, 3, 3, 3],
      mode: "equal-partition",
    })
    expect(fk.ok && fk.trace.finalState.suffixSumState?.equalPartitionBoundaries).toEqual([3])

    const fl = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5],
      mode: "minimum-partition-difference",
    })
    expect(fl.ok).toBe(true)
    if (fl.ok) {
      expect(fl.trace.finalState.suffixSumState?.bestPartitionDifference).toBe(1)
      expect(fl.trace.finalState.suffixSumState?.bestPartitionBoundaries).toEqual([3])
    }

    const fm = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 1, 1],
      mode: "minimum-partition-difference",
    })
    expect(fm.ok).toBe(true)
    if (fm.ok) {
      expect(fm.trace.finalState.suffixSumState?.bestPartitionDifference).toBe(1)
      expect(fm.trace.finalState.suffixSumState?.bestPartitionBoundaries).toEqual([1, 2])
    }
  })

  it("verifies Fixtures N, O, P, Q (Product Except Self & exact Section 52 metrics)", () => {
    const fnOpt = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 2, 3, 4],
      mode: "product-except-self",
      productStrategy: "optimized",
    })
    expect(fnOpt.ok).toBe(true)
    if (fnOpt.ok) {
      const s = fnOpt.trace.finalState.suffixSumState!
      expect(s.productOutput).toEqual(["24", "12", "8", "6"])
      expect(s.productMetrics.inputReads).toBe(8)
      expect(s.productMetrics.outputReads).toBe(4)
      expect(s.productMetrics.outputWrites).toBe(8)
      expect(s.productMetrics.prefixMultiplications).toBe(4)
      expect(s.productMetrics.suffixMultiplications).toBe(4)
      expect(s.productMetrics.combinationMultiplications).toBe(4)
      expect(s.productMetrics.totalMultiplications).toBe(12)
    }

    const fnBuf = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 2, 3, 4],
      mode: "product-except-self",
      productStrategy: "two-buffer",
    })
    expect(fnBuf.ok).toBe(true)
    if (fnBuf.ok) {
      const s = fnBuf.trace.finalState.suffixSumState!
      expect(s.productOutput).toEqual(["24", "12", "8", "6"])
      expect(s.productMetrics.inputReads).toBe(8)
      expect(s.productMetrics.prefixBufferWrites).toBe(4)
      expect(s.productMetrics.suffixBufferWrites).toBe(4)
      expect(s.productMetrics.bufferReads).toBe(8)
      expect(s.productMetrics.outputWrites).toBe(4)
      expect(s.productMetrics.totalMultiplications).toBe(12)
    }

    const fo = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 2, 0, 4],
      mode: "product-except-self",
    })
    const fp = generateExecutionTrace(suffixSumAlgorithm, {
      values: [0, 2, 0, 4],
      mode: "product-except-self",
    })
    const fq = generateExecutionTrace(suffixSumAlgorithm, {
      values: [-1, 2, -3, 4],
      mode: "product-except-self",
    })
    expect(fo.ok && fo.trace.finalState.suffixSumState?.productOutput).toEqual(["0", "0", "8", "0"])
    expect(fp.ok && fp.trace.finalState.suffixSumState?.productOutput).toEqual(["0", "0", "0", "0"])
    expect(fq.ok && fq.trace.finalState.suffixSumState?.productOutput).toEqual(["-24", "12", "-8", "6"])
  })

  it("reuses immutable snapshots cleanly and rejects stale snapshots or invalid inputs", () => {
    const initial = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5, 6, 2],
      mode: "range-query",
      representation: "padded-inclusive",
      query: { id: "q1", left: 0, right: 2 },
    })
    expect(initial.ok).toBe(true)
    if (!initial.ok) return
    const snap = initial.trace.finalState.suffixSumState!.builtSnapshot!

    const reused = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5, 6, 2],
      mode: "range-query",
      representation: "padded-inclusive",
      query: { id: "q2", left: 2, right: 5 },
      reusableSnapshot: snap,
    })
    expect(reused.ok).toBe(true)
    if (reused.ok) {
      expect(reused.trace.finalState.suffixSumState?.reusedSnapshot).toBe(true)
      expect(reused.trace.finalState.suffixSumState?.constructionMetrics.additions).toBe(0)
      expect(reused.trace.finalState.suffixSumState?.activeQueryResult?.sum).toBe(17)
    }

    const stale = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5, 6, 99],
      mode: "range-query",
      representation: "padded-inclusive",
      query: { id: "q3", left: 2, right: 5 },
      reusableSnapshot: snap,
    })
    expect(stale.ok).toBe(false)

    const reversed = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2],
      mode: "range-query",
      query: { id: "bad", left: 3, right: 1 },
    })
    expect(reversed.ok).toBe(false)

    // Verify deterministic seeking forward and backward across product passes
    const prod = generateExecutionTrace(suffixSumAlgorithm, {
      values: [2, -3, 4, 5],
      mode: "product-except-self",
      productStrategy: "optimized",
    })
    expect(prod.ok).toBe(true)
    if (prod.ok) {
      const mid = Math.floor(prod.trace.events.length / 2)
      const sMid = reconstructStateAtStep(prod.trace, applyUniversalEvent, mid).state.suffixSumState!
      expect(sMid.productPass).not.toBe("completed")
      const sEnd = reconstructStateAtStep(prod.trace, applyUniversalEvent, prod.trace.events.length - 1).state.suffixSumState!
      expect(sEnd.productOutput).toEqual(["-60", "40", "-30", "-24"])
      const sStart = reconstructStateAtStep(prod.trace, applyUniversalEvent, 0).state.suffixSumState!
      expect(sStart.productOutput.every((v: string | null) => v === null)).toBe(true)
    }
  })

  it("satisfies 50 randomized property trials against independent oracles and bidirectional identities", () => {
    const rng = createSeededRng(20307)
    for (let trial = 0; trial < 50; trial++) {
      const n = trial === 0 ? 1 : 2 + Math.floor(rng() * 14)
      const values = Array.from({ length: n }, () => Math.floor(rng() * 21) - 10)
      const l = Math.floor(rng() * n)
      const r = l + Math.floor(rng() * (n - l))

      // Range queries across all 3 representations match brute force
      for (const rep of ["padded-inclusive", "inclusive", "exclusive"] as const) {
        const qOut = generateExecutionTrace(suffixSumAlgorithm, {
          values,
          mode: "range-query",
          representation: rep,
          query: { id: "rand", left: l, right: r },
        })
        expect(qOut.ok).toBe(true)
        if (qOut.ok) {
          expect(qOut.trace.finalState.suffixSumState?.activeQueryResult?.sum).toBe(
            computeDirectRangeSum(values, l, r),
          )
        }
      }

      // Prefix-Suffix identity P[k] + S[k] == TotalSum and S[k] == P[n] - P[k]
      const biOut = generateExecutionTrace(suffixSumAlgorithm, {
        values,
        mode: "prefix-suffix",
      })
      expect(biOut.ok).toBe(true)
      if (biOut.ok) {
        const s = biOut.trace.finalState.suffixSumState!
        const P = s.prefixCompare as number[]
        const S = s.suffix as number[]
        const total = P[n]!
        for (let k = 0; k <= n; k++) {
          expect(P[k]! + S[k]!).toBe(total)
          expect(S[k]!).toBe(total - P[k]!)
        }
      }

      // Equilibrium oracle agreement
      const expectedEq = computeEquilibriumBruteForce(values)
      const eqOpt = generateExecutionTrace(suffixSumAlgorithm, {
        values,
        mode: "equilibrium-index",
        equilibriumStrategy: "optimized",
      })
      const eqPre = generateExecutionTrace(suffixSumAlgorithm, {
        values,
        mode: "equilibrium-index",
        equilibriumStrategy: "precomputed",
      })
      expect(eqOpt.ok && eqOpt.trace.finalState.suffixSumState?.equilibriumIndices).toEqual(expectedEq)
      expect(eqPre.ok && eqPre.trace.finalState.suffixSumState?.equilibriumIndices).toEqual(expectedEq)

      // Equal partition & min diff oracle agreement
      const partOracle = computePartitionBruteForce(values)
      const eqPart = generateExecutionTrace(suffixSumAlgorithm, {
        values,
        mode: "equal-partition",
      })
      const minPart = generateExecutionTrace(suffixSumAlgorithm, {
        values,
        mode: "minimum-partition-difference",
      })
      expect(eqPart.ok && eqPart.trace.finalState.suffixSumState?.equalPartitionBoundaries).toEqual(partOracle.equalBoundaries)
      if (minPart.ok && partOracle.minDiff) {
        expect(minPart.trace.finalState.suffixSumState?.bestPartitionDifference).toBe(partOracle.minDiff.difference)
        expect(minPart.trace.finalState.suffixSumState?.bestPartitionBoundaries).toEqual(partOracle.minDiff.boundaries)
      }

      // Product oracle agreement
      const expectedProd = computeProductExceptSelfOracle(values)
      const pOpt = generateExecutionTrace(suffixSumAlgorithm, {
        values,
        mode: "product-except-self",
        productStrategy: "optimized",
      })
      const pBuf = generateExecutionTrace(suffixSumAlgorithm, {
        values,
        mode: "product-except-self",
        productStrategy: "two-buffer",
      })
      expect(pOpt.ok && pOpt.trace.finalState.suffixSumState?.productOutput).toEqual(expectedProd)
      expect(pBuf.ok && pBuf.trace.finalState.suffixSumState?.productOutput).toEqual(expectedProd)
    }

    // Keep unused import guard clean
    expect(typeof buildInclusivePrefixWithTrace).toBe("function")
  })
})
