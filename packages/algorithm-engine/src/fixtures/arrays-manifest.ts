import type { AlgorithmRegistry } from "../registry/algorithm-registry"
import { generateExecutionTrace } from "../core/trace-builder"

export interface AlgorithmFixture<TInput = unknown, TResult = unknown> {
  algorithmId: string
  fixtureId: string
  algorithmVersion: string
  title: string
  input: TInput
  expectedResult: TResult
  expectedMetrics?: Record<string, number>
}

export const ARRAY_ALGORITHM_FIXTURES: readonly AlgorithmFixture[] = [
  {
    algorithmId: "array-traversal",
    fixtureId: "traversal-classic-sum",
    algorithmVersion: "1.0.0",
    title: "Forward full traversal sum on [12, 7, 25, 9, 18, 4]",
    input: {
      values: [12, 7, 25, 9, 18, 4],
      direction: "forward",
      stride: 1,
      operation: "sum",
    },
    expectedResult: {
      values: [12, 7, 25, 9, 18, 4],
    },
    expectedMetrics: {
      reads: 6,
      visitedElements: 6,
      writes: 0,
    },
  },
  {
    algorithmId: "array-insertion",
    fixtureId: "insertion-middle-fixed",
    algorithmVersion: "1.0.0",
    title: "Indexed middle insertion (index 2 <- 99) on capacity 8",
    input: {
      values: [10, 20, 30, 40, 50],
      capacity: 8,
      insertionIndex: 2,
      insertionValue: 99,
      storageMode: "fixed",
    },
    expectedResult: {
      values: [10, 20, 99, 30, 40, 50],
    },
    expectedMetrics: {
      shifts: 3,
    },
  },
  {
    algorithmId: "array-deletion",
    fixtureId: "deletion-middle-fixed",
    algorithmVersion: "1.0.0",
    title: "Indexed deletion (index 2) with left-shift compaction",
    input: {
      values: [10, 20, 30, 40, 50],
      capacity: 8,
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      operation: { kind: "index", index: 2 },
    },
    expectedResult: {
      values: [10, 20, 40, 50],
    },
    expectedMetrics: {
      shifts: 2,
    },
  },
  {
    algorithmId: "array-reversal",
    fixtureId: "reversal-iterative-full",
    algorithmVersion: "1.0.0",
    title: "Iterative full reversal on [10, 20, 30, 40, 50, 60]",
    input: {
      values: [10, 20, 30, 40, 50, 60],
      capacity: 6,
      strategy: "iterative",
      rangeMode: { kind: "full" },
    },
    expectedResult: {
      values: [60, 50, 40, 30, 20, 10],
    },
    expectedMetrics: {
      swaps: 3,
      writes: 6,
    },
  },
  {
    algorithmId: "array-rotation",
    fixtureId: "rotation-left-reversal",
    algorithmVersion: "1.0.0",
    title: "Left rotation by 3 positions using triple reversal",
    input: {
      values: [10, 20, 30, 40, 50, 60, 70],
      capacity: 7,
      distance: 3,
      direction: "left",
      strategy: "reversal",
    },
    expectedResult: {
      values: [40, 50, 60, 70, 10, 20, 30],
    },
  },
  {
    algorithmId: "prefix-sum",
    fixtureId: "prefix-exclusive-range-query",
    algorithmVersion: "1.0.0",
    title: "Exclusive P[0]=0 prefix sum query [1..3] on [3, 1, 4, 2, 5, 6]",
    input: {
      mode: "range-query",
      representation: "exclusive",
      values: [3, 1, 4, 2, 5, 6],
      capacity: 6,
      query: { id: "q-fx", left: 1, right: 3 },
      matrix: [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      rectangle: { id: "rect-fx", top: 0, left: 0, bottom: 1, right: 1 },
    },
    expectedResult: {
      values: [3, 1, 4, 2, 5, 6],
      queryResult: 7,
    },
  },
  {
    algorithmId: "suffix-sum",
    fixtureId: "suffix-padded-construction",
    algorithmVersion: "1.0.0",
    title: "Reverse cumulative padded S[n]=0 construction on [3, 1, 4, 2, 5]",
    input: {
      mode: "construction",
      representation: "padded-inclusive",
      values: [3, 1, 4, 2, 5],
      capacity: 5,
      query: { left: 1, right: 3 },
    },
    expectedResult: {
      values: [3, 1, 4, 2, 5],
      suffixArray: [15, 12, 11, 7, 5, 0],
    },
  },
  {
    algorithmId: "difference-array",
    fixtureId: "difference-single-update-padded",
    algorithmVersion: "1.0.0",
    title: "Single range update (+5 on [1, 3]) with deferred reconstruction",
    input: {
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [10, 10, 10, 10, 10],
      capacity: 5,
      updates: [{ id: "u-fx", left: 1, right: 3, delta: 5, enabled: true }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
      matrix: [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      rectangles: [{ id: "r-fx", r1: 1, c1: 1, r2: 2, c2: 2, delta: 4, enabled: true }],
    },
    expectedResult: {
      values: [10, 15, 15, 15, 10],
    },
  },
  {
    algorithmId: "two-pointers",
    fixtureId: "two-pointers-pair-sum",
    algorithmVersion: "1.0.0",
    title: "Sorted pair sum finding 4 + 9 = 13 at indices [2, 4]",
    input: {
      mode: "pair-sum",
      values: [1, 2, 4, 6, 9, 11, 14],
      target: 13,
      sortAndSearch: false,
      findAllMatches: false,
    },
    expectedResult: {
      values: [1, 2, 4, 6, 9, 11, 14],
    },
  },
  {
    algorithmId: "sliding-window",
    fixtureId: "sliding-window-fixed-max",
    algorithmVersion: "1.0.0",
    title: "Fixed window k=3 maximum sum 9 on [2, 1, 5, 1, 3, 2]",
    input: {
      mode: "maximum-fixed-sum",
      variant: "canonical",
      values: [2, 1, 5, 1, 3, 2],
      windowSize: 3,
    },
    expectedResult: {
      values: [2, 1, 5, 1, 3, 2],
      bestValue: 9,
    },
  },
  {
    algorithmId: "kadane",
    fixtureId: "kadane-classic-maximum",
    algorithmVersion: "1.0.0",
    title: "Classic Kadane maximum subarray sum = 6 over [3, 7)",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [-2, 1, -3, 4, -1, 2, 1, -5, 4],
    },
    expectedResult: {
      bestSum: 6,
      rangeStart: 3,
      rangeEndExclusive: 7,
    },
    expectedMetrics: {
      reads: 9,
    },
  },
  {
    algorithmId: "dutch-national-flag",
    fixtureId: "dnf-classic-012",
    algorithmVersion: "1.0.0",
    title: "Canonical 3-pointer DNF sort on [2, 0, 2, 1, 1, 0]",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 0, 2, 1, 1, 0],
      pivot: 1,
    },
    expectedResult: {
      values: [0, 0, 1, 1, 2, 2],
    },
    expectedMetrics: {
      iterations: 6,
      physicalSwaps: 2,
      skippedSelfSwaps: 2,
      writes: 4,
    },
  },
] as const

export function validateArrayFixturesManifest(
  registry: AlgorithmRegistry,
): { ok: true; verifiedCount: number } | { ok: false; errors: string[] } {
  const errors: string[] = []
  for (const fixture of ARRAY_ALGORITHM_FIXTURES) {
    const def = registry.getProduction(fixture.algorithmId)
    if (!def) {
      errors.push(`Missing algorithm definition for fixture "${fixture.fixtureId}" (${fixture.algorithmId}).`)
      continue
    }
    const out = generateExecutionTrace(def, fixture.input, {
      limits: { maxTraceEvents: 8000 },
    })
    if (!out.ok) {
      errors.push(`Trace execution failed for "${fixture.fixtureId}": ${out.message}`)
      continue
    }
    const finalItems =
      fixture.algorithmId === "difference-array"
        ? (out.trace.finalState.differenceArrayState?.output ??
          out.trace.finalState.items.map((x) => x.value))
        : out.trace.finalState.items.map((x) => x.value)
    const exp = fixture.expectedResult as Record<string, unknown>
    if (Array.isArray(exp.values)) {
      const expectedStr = JSON.stringify(exp.values)
      const actualStr = JSON.stringify(finalItems)
      if (expectedStr !== actualStr) {
        errors.push(`Fixture "${fixture.fixtureId}" values mismatch: expected ${expectedStr}, got ${actualStr}.`)
      }
    }
    if (fixture.expectedMetrics) {
      const m = out.trace.finalMetrics as Record<string, number>
      for (const [k, v] of Object.entries(fixture.expectedMetrics)) {
        if (m[k] !== v) {
          errors.push(`Fixture "${fixture.fixtureId}" metric "${k}" mismatch: expected ${v}, got ${m[k]}.`)
        }
      }
    }
  }
  return errors.length === 0
    ? { ok: true, verifiedCount: ARRAY_ALGORITHM_FIXTURES.length }
    : { ok: false, errors }
}
