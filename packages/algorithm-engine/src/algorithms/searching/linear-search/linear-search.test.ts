import { describe, expect, it } from "vitest"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { PlaybackController } from "../../../playback/playback-controller"
import { applyUniversalEvent } from "../../../core/state-reducer"
import type { UniversalVisualizationState } from "../../../core/contracts"
import {
  computeLinearSearchComplexityEstimate,
  getLinearSearchPreset,
  getLinearSearchSourceCode,
  LINEAR_SEARCH_PRESETS,
  linearSearchAlgorithm,
  linearSearchAll,
  linearSearchFirst,
  linearSearchInputSchema,
  linearSearchLast,
  linearSearchReference,
  validateLinearSearchTarget,
  verifyLinearSearchTraceInvariants,
  type LinearSearchInput,
} from "./index"

describe("Phase 20.2.01 — Linear Search Algorithm Engine", () => {
  it("executes deterministic Fixture A [18, 7, 42, 23, 9, 31, 16] target=23 first mode accurately", () => {
    const input = { values: [18, 7, 42, 23, 9, 31, 16], target: 23, mode: "first" as const }
    const out = generateExecutionTrace(linearSearchAlgorithm, input, { variant: "first" })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const final = out.trace.finalState
    expect(final.searchState?.result).toEqual({ mode: "first", found: true, index: 3 })
    expect(final.metrics.comparisons).toBe(4)
    expect(final.metrics.visitedElements).toBe(4)
    expect(final.metrics.matchesFound).toBe(1)
    expect(final.metrics.earlyExit).toBe(1)
    expect(final.items.map((x) => x.value)).toEqual([18, 7, 42, 23, 9, 31, 16])

    const inv = verifyLinearSearchTraceInvariants(input.values, input.target, "first", out.trace.events)
    expect(inv).toEqual({ ok: true, violations: [] })
  })

  it("handles Fixture B, C, and D duplicate input [12, 5, 8, 5, 21, 5, 9] target=5 across first, last, and all modes", () => {
    const values = [12, 5, 8, 5, 21, 5, 9]
    const target = 5

    // Fixture B: first
    const firstTrace = generateExecutionTrace(linearSearchAlgorithm, { values, target, mode: "first" }, { variant: "first" })
    expect(firstTrace.ok).toBe(true)
    if (firstTrace.ok) {
      expect(firstTrace.trace.finalState.searchState?.result).toEqual({ mode: "first", found: true, index: 1 })
      expect(firstTrace.trace.finalMetrics.comparisons).toBe(2)
      expect(firstTrace.trace.finalMetrics.matchesFound).toBe(1)
    }

    // Fixture C: last (canonical forward traversal)
    const lastTrace = generateExecutionTrace(linearSearchAlgorithm, { values, target, mode: "last" }, { variant: "last" })
    expect(lastTrace.ok).toBe(true)
    if (lastTrace.ok) {
      expect(lastTrace.trace.finalState.searchState?.result).toEqual({ mode: "last", found: true, index: 5 })
      expect(lastTrace.trace.finalMetrics.comparisons).toBe(7)
      expect(lastTrace.trace.finalMetrics.matchesFound).toBe(3)
      expect(lastTrace.trace.finalMetrics.earlyExit).toBe(0)
      const inv = verifyLinearSearchTraceInvariants(values, target, "last", lastTrace.trace.events)
      expect(inv).toEqual({ ok: true, violations: [] })
    }

    // Fixture D: all
    const allTrace = generateExecutionTrace(linearSearchAlgorithm, { values, target, mode: "all" }, { variant: "all" })
    expect(allTrace.ok).toBe(true)
    if (allTrace.ok) {
      expect(allTrace.trace.finalState.searchState?.result).toEqual({
        mode: "all",
        found: true,
        indices: [1, 3, 5],
      })
      expect(allTrace.trace.finalMetrics.comparisons).toBe(7)
      expect(allTrace.trace.finalMetrics.matchesFound).toBe(3)
      const inv = verifyLinearSearchTraceInvariants(values, target, "all", allTrace.trace.events)
      expect(inv).toEqual({ ok: true, violations: [] })
    }
  })

  it("handles Fixture E (absent), Fixture F (empty), Fixture G (negatives & zero), singleton, and all-equal edge cases", () => {
    // Fixture E: [4, 8, 12], target = 7
    for (const mode of ["first", "last", "all"] as const) {
      const absent = generateExecutionTrace(linearSearchAlgorithm, { values: [4, 8, 12], target: 7, mode }, { variant: mode })
      expect(absent.ok).toBe(true)
      if (!absent.ok) continue
      expect(absent.trace.finalMetrics.comparisons).toBe(3)
      if (mode === "all") {
        expect(absent.trace.finalState.searchState?.result).toEqual({ mode: "all", found: false, indices: [] })
      } else {
        expect(absent.trace.finalState.searchState?.result).toEqual({ mode, found: false, index: -1 })
      }
    }

    // Fixture F: []
    for (const mode of ["first", "last", "all"] as const) {
      const empty = generateExecutionTrace(linearSearchAlgorithm, { values: [], target: 5, mode }, { variant: mode })
      expect(empty.ok).toBe(true)
      if (!empty.ok) continue
      expect(empty.trace.finalMetrics.comparisons).toBe(0)
      if (mode === "all") {
        expect(empty.trace.finalState.searchState?.result).toEqual({ mode: "all", found: false, indices: [] })
      } else {
        expect(empty.trace.finalState.searchState?.result).toEqual({ mode, found: false, index: -1 })
      }
    }

    // Fixture G: [-4, 0, -7, 12], target = -7
    const neg = generateExecutionTrace(
      linearSearchAlgorithm,
      { values: [-4, 0, -7, 12], target: -7, mode: "first" },
      { variant: "first" },
    )
    expect(neg.ok).toBe(true)
    if (neg.ok) {
      expect(neg.trace.finalState.searchState?.result).toEqual({ mode: "first", found: true, index: 2 })
      expect(neg.trace.finalMetrics.comparisons).toBe(3)
    }

    // Zero target matching 0
    const zeroHit = generateExecutionTrace(
      linearSearchAlgorithm,
      { values: [-4, 0, -7, 12], target: 0, mode: "first" },
      { variant: "first" },
    )
    expect(zeroHit.ok && zeroHit.trace.finalState.searchState?.result).toEqual({
      mode: "first",
      found: true,
      index: 1,
    })

    // Singleton match & miss
    const singleHit = generateExecutionTrace(linearSearchAlgorithm, { values: [42], target: 42, mode: "first" })
    expect(singleHit.ok && singleHit.trace.finalState.searchState?.result).toEqual({ mode: "first", found: true, index: 0 })
    const singleMiss = generateExecutionTrace(linearSearchAlgorithm, { values: [42], target: 9, mode: "first" })
    expect(singleMiss.ok && singleMiss.trace.finalState.searchState?.result).toEqual({ mode: "first", found: false, index: -1 })

    // All equal
    const eq = generateExecutionTrace(linearSearchAlgorithm, { values: [5, 5, 5, 5], target: 5, mode: "all" }, { variant: "all" })
    expect(eq.ok && eq.trace.finalState.searchState?.result).toEqual({ mode: "all", found: true, indices: [0, 1, 2, 3] })
  })

  it("matches reference implementations across presets & supports deterministic reverse-seek reconstruction", () => {
    for (const spec of LINEAR_SEARCH_PRESETS) {
      const p = getLinearSearchPreset(spec.id)
      for (const mode of ["first", "last", "all"] as const) {
        const expected = linearSearchReference(p.values, p.target, mode)
        const out = generateExecutionTrace(
          linearSearchAlgorithm,
          { values: p.values, target: p.target, mode },
          { variant: mode },
        )
        expect(out.ok).toBe(true)
        if (!out.ok) continue
        expect(out.trace.finalState.searchState?.result).toEqual(expected)
        const inv = verifyLinearSearchTraceInvariants(p.values, p.target, mode, out.trace.events)
        expect(inv).toEqual({ ok: true, violations: [] })
      }
    }

    // Reverse seek and checkpoint reconstruction
    const traceOut = generateExecutionTrace(
      linearSearchAlgorithm,
      { values: [18, 7, 42, 23, 9, 31, 16], target: 23, mode: "first" },
      { variant: "first" },
    )
    expect(traceOut.ok).toBe(true)
    if (!traceOut.ok) return

    const controller = new PlaybackController<LinearSearchInput, UniversalVisualizationState>()
    controller.loadTrace(traceOut.trace, applyUniversalEvent)
    controller.seek(traceOut.trace.events.length - 1)
    expect(controller.getSnapshot().state?.searchState?.result).toEqual({
      mode: "first",
      found: true,
      index: 3,
    })
    controller.seek(2)
    expect(controller.getSnapshot().state?.searchState?.result).toBeNull()
    controller.seek(traceOut.trace.events.length - 1)
    expect(controller.getSnapshot().state?.searchState?.result).toEqual({
      mode: "first",
      found: true,
      index: 3,
    })
    controller.destroy()
  })

  it("rejects NaN, Infinity, unsafe integers, out-of-range values, and maps source locations for all 7 languages & 3 modes", () => {
    expect(linearSearchInputSchema.safeParse({ values: [1, Number.NaN], target: 1 }).success).toBe(false)
    expect(linearSearchInputSchema.safeParse({ values: [1, Number.POSITIVE_INFINITY], target: 1 }).success).toBe(false)
    expect(linearSearchInputSchema.safeParse({ values: [1, 2], target: Number.MAX_SAFE_INTEGER + 1 }).success).toBe(false)
    expect(linearSearchInputSchema.safeParse({ values: [1000000], target: 1 }).success).toBe(false)
    expect(linearSearchInputSchema.safeParse({ values: Array.from({ length: 129 }, () => 1), target: 1 }).success).toBe(false)
    expect(validateLinearSearchTarget("abc").ok).toBe(false)
    expect(validateLinearSearchTarget("12.5").ok).toBe(false)
    expect(validateLinearSearchTarget("-42")).toEqual({ ok: true, value: -42 })

    for (const mode of ["first", "last", "all"] as const) {
      const defs = getLinearSearchSourceCode(mode)
      expect(defs).toHaveLength(7)
      for (const def of defs) {
        expect(def.locations.signature).toBeTruthy()
        expect(def.locations.loop_start).toBeTruthy()
        expect(def.locations.compare_target).toBeTruthy()
        expect(def.locations.return_not_found).toBeTruthy()
      }
    }

    expect(linearSearchFirst([5, 5], 5)).toBe(0)
    expect(linearSearchLast([5, 5], 5)).toBe(1)
    expect(linearSearchAll([5, 5], 5)).toEqual([0, 1])

    const est = computeLinearSearchComplexityEstimate({ n: 16, mode: "first", firstMatchIndex: 5 })
    expect(est.comparisons).toBe(6)
    expect(est.unvisitedElements).toBe(10)
    expect(est.expectedSuccessfulFirstComparisons).toBe(8.5)
  })
})
