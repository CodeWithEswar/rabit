import type { InputPresetId } from "../../../core/contracts"
import type { FibonacciSearchMode } from "../../../structures/search/fibonacci-search-state"

export const FIBONACCI_SEARCH_CLASSIC_VALUES = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
] as const

export const FIBONACCI_SEARCH_CLASSIC_TARGET = 70

export interface FibonacciSearchScenarioPreset {
  id: string
  presetId: InputPresetId
  label: string
  description: string
  values: number[]
  target: number
  mode: FibonacciSearchMode
}

export const FIBONACCI_SEARCH_SCENARIO_PRESETS: readonly FibonacciSearchScenarioPreset[] =
  [
    {
      id: "ascending",
      presetId: "ascending",
      label: "Ascending [10..100] (target 70)",
      description:
        "Fixture A: covering window 13 (5, 8, 13), probes [4, 7, 5, 6] -> index 6.",
      values: [...FIBONACCI_SEARCH_CLASSIC_VALUES],
      target: 70,
      mode: "any-match",
    },
    {
      id: "target-at-probe",
      presetId: "target-at-endpoint",
      label: "Target at initial Fibonacci probe (50)",
      description:
        "Fixture B: [10..100], target 50 hits immediately on first probe i = 4 (1 read).",
      values: [...FIBONACCI_SEARCH_CLASSIC_VALUES],
      target: 50,
      mode: "any-match",
    },
    {
      id: "final-candidate",
      presetId: "target-between-bounds",
      label: "Final candidate match ([10, 20], target 20)",
      description:
        "Fixture C: main loop probes i = 0 (10 < 20), final candidate offset + 1 = 1 matches 20.",
      values: [10, 20],
      target: 20,
      mode: "any-match",
    },
    {
      id: "first-occurrence",
      presetId: "duplicate-heavy",
      label: "Duplicate narrowing (first-occurrence)",
      description:
        "Fixture D: [1, 2, 4, 4, 4, 4, 7, 9] with target 4 resolves earliest index 2.",
      values: [1, 2, 4, 4, 4, 4, 7, 9],
      target: 4,
      mode: "first-occurrence",
    },
    {
      id: "all-equal",
      presetId: "all-equal",
      label: "All-equal array [7,7,7,7,7,7]",
      description:
        "Fixture E: reduces strictly leftward to return earliest index 0.",
      values: [7, 7, 7, 7, 7, 7],
      target: 7,
      mode: "first-occurrence",
    },
    {
      id: "target-beginning",
      presetId: "target-beginning",
      label: "Target at index 0",
      description: "Repeated left reductions converge cleanly onto index 0.",
      values: [...FIBONACCI_SEARCH_CLASSIC_VALUES],
      target: 10,
      mode: "any-match",
    },
    {
      id: "target-near-beginning",
      presetId: "target-near-beginning",
      label: "Target near beginning (13 elements)",
      description:
        "Exact Fibonacci-sized array of 13 elements locating early value 20.",
      values: Array.from({ length: 13 }, (_, i) => (i + 1) * 10),
      target: 20,
      mode: "any-match",
    },
    {
      id: "target-middle",
      presetId: "target-middle",
      label: "Target near middle",
      description: "Sorted 12-element progression locating 70.",
      values: Array.from({ length: 12 }, (_, i) => (i + 1) * 10),
      target: 70,
      mode: "any-match",
    },
    {
      id: "target-end",
      presetId: "target-end",
      label: "Target at last index (100)",
      description:
        "Stepping right with offset updates locates trailing element 100.",
      values: [...FIBONACCI_SEARCH_CLASSIC_VALUES],
      target: 100,
      mode: "any-match",
    },
    {
      id: "target-below-min",
      presetId: "target-below-min",
      label: "Target below minimum (target 5)",
      description:
        "Value 5 falls below [10..100]; left reductions terminate cleanly with -1.",
      values: [...FIBONACCI_SEARCH_CLASSIC_VALUES],
      target: 5,
      mode: "any-match",
    },
    {
      id: "target-above-max",
      presetId: "target-above-max",
      label: "Clamped probe miss ([10..60], target 100)",
      description:
        "Fixture J: raw probe offset + F(m-2) exceeds n - 1 and clamps before returning -1.",
      values: [10, 20, 30, 40, 50, 60],
      target: 100,
      mode: "any-match",
    },
    {
      id: "target-absent-between",
      presetId: "target-absent-between",
      label: "Missing target between keys",
      description:
        "Fixture F: [10, 20, 30, 40, 50] with target 35 exhausts window and returns -1.",
      values: [10, 20, 30, 40, 50],
      target: 35,
      mode: "any-match",
    },
    {
      id: "negative-values",
      presetId: "negative-values",
      label: "Negative integers [-30..20]",
      description:
        "Fixture G: [-30, -20, -10, 0, 10, 20] locating signed target -10 at index 2.",
      values: [-30, -20, -10, 0, 10, 20],
      target: -10,
      mode: "any-match",
    },
    {
      id: "single-element",
      presetId: "single-element",
      label: "Singleton [42]",
      description:
        "Fixture H: 0 loop additions, final candidate index 0 inspects 42.",
      values: [42],
      target: 42,
      mode: "any-match",
    },
    {
      id: "empty-array",
      presetId: "empty-array",
      label: "Empty array []",
      description:
        "Fixture I: n = 0 returns -1 immediately with 0 additions and 0 reads.",
      values: [],
      target: 42,
      mode: "any-match",
    },
    {
      id: "classic-fibonacci-size",
      presetId: "already-sorted",
      label: "Exact Fibonacci length (13)",
      description:
        "13-element sorted sequence where conceptual window 13 equals actual array length.",
      values: Array.from({ length: 13 }, (_, i) => (i + 1) * 5),
      target: 45,
      mode: "any-match",
    },
    {
      id: "sorted-random",
      presetId: "sorted-random",
      label: "Seeded sorted random",
      description:
        "Reproducible non-decreasing random integer dataset for exploration.",
      values: [4, 11, 17, 23, 29, 36, 44, 52, 68, 77],
      target: 44,
      mode: "any-match",
    },
  ]

export function getFibonacciSearchPresetScenario(
  presetId: InputPresetId,
  length = 10,
  seed = 1337,
): { values: number[]; target: number; mode: FibonacciSearchMode } {
  const safeLen = Math.max(0, Math.min(128, Math.floor(length)))
  if (presetId === "empty-array" || presetId === "empty-input") {
    return { values: [], target: 42, mode: "any-match" }
  }
  if (presetId === "single-element") {
    return { values: [42], target: 42, mode: "any-match" }
  }
  if (presetId === "sorted-random") {
    const count = Math.max(1, safeLen || 10)
    let state = seed >>> 0 || 1
    const nextRand = () => {
      state = (state * 1664525 + 1013904223) >>> 0
      return state / 4294967296
    }
    const vals = Array.from(
      { length: count },
      () => Math.floor(nextRand() * 99) + 1,
    ).sort((a, b) => a - b)
    const target = vals[Math.min(count - 1, Math.floor(count * 0.65))] ?? 42
    return { values: vals, target, mode: "any-match" }
  }

  const matched = FIBONACCI_SEARCH_SCENARIO_PRESETS.find(
    (item) => item.presetId === presetId || item.id === presetId,
  )
  if (matched) {
    return {
      values: [...matched.values],
      target: matched.target,
      mode: matched.mode,
    }
  }

  const fallbackCount = Math.max(1, safeLen || 10)
  const vals = Array.from({ length: fallbackCount }, (_, i) => (i + 1) * 10)
  return {
    values: vals,
    target:
      vals[Math.min(fallbackCount - 1, Math.floor(fallbackCount * 0.65))] ?? 70,
    mode: "any-match",
  }
}
