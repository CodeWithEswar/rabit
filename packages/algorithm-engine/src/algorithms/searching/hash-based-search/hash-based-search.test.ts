import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { generateExecutionTrace } from "../../../core/trace-builder"
import {
  HASH_SEARCH_SCENARIO_PRESETS,
  hashBasedSearchAlgorithm,
  hashSearchCanonical,
} from "./index"

describe("hashBasedSearchAlgorithm", () => {
  it("registers cleanly in default AlgorithmRegistry", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const registered = registry.getProduction("hash-based-search")
    expect(registered).toBeDefined()
    expect(registered?.category).toBe("searching")
    expect(registered?.rendererId).toBe("hash-search-pipeline")
  })

  it("matches canonical first-match index across unsorted, duplicate, collision, and negative inputs", () => {
    for (const preset of HASH_SEARCH_SCENARIO_PRESETS) {
      for (const strategy of ["separate-chaining", "linear-probing"] as const) {
        const cap =
          strategy === "linear-probing" && preset.capacity && preset.capacity < preset.values.length
            ? Math.max(preset.capacity, preset.values.length)
            : preset.capacity
        const expected = hashSearchCanonical(preset.values, preset.target, strategy, cap)
        const trace = generateExecutionTrace(hashBasedSearchAlgorithm, {
          values: preset.values,
          target: preset.target,
          mode: strategy,
          capacity: cap,
        })
        if (!trace.ok) throw new Error(trace.message)
        const lastState = trace.trace.finalState.hashSearchState
        expect(lastState?.result?.index).toBe(expected)
        if (preset.values.includes(preset.target)) {
          expect(expected).toBe(preset.values.indexOf(preset.target))
          expect(lastState?.result?.found).toBe(true)
        } else {
          expect(expected).toBe(-1)
          expect(lastState?.result?.found).toBe(false)
        }
      }
    }
  })

  it("separates build hash evaluations from lookup hash evaluation & collision probes", () => {
    const values = [7, 14, 21, 28, 10, 17, 3]
    const trace = generateExecutionTrace(hashBasedSearchAlgorithm, {
      values,
      target: 28,
      mode: "separate-chaining",
      capacity: 7,
    })
    if (!trace.ok) throw new Error(trace.message)
    const state = trace.trace.finalState.hashSearchState!
    expect(state.buildStats.insertions).toBe(7)
    expect(state.buildStats.hashEvaluations).toBe(7)
    expect(state.buildStats.collisions).toBe(5) // 14->0(1), 21->0(2), 28->0(3), 17->3(4), 3->3(5)
    expect(state.lookupStats.hashEvaluations).toBe(1)
    expect(state.lookupStats.comparisons).toBe(4) // 7, 14, 21, 28 in bucket 0
    expect(state.result?.index).toBe(3)
    expect(trace.trace.finalState.metrics.tableInsertions).toBe(7)
    expect(trace.trace.finalState.metrics.hashEvaluations).toBe(8)
  })
})
