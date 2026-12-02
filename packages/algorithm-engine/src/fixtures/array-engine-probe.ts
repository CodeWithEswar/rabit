import type {
  AlgorithmDefinition,
  SourceCodeDefinition,
  UniversalVisualizationState,
} from "../core/contracts"
import type { ExecutionEvent } from "../core/events"
import { applyUniversalEvent, createInitialArrayState } from "../core/state-reducer"
import { createNumericArraySchema } from "../validation/input-validation"

export interface ArrayFixtureInput {
  values: number[]
}

const PROBE_SOURCES: readonly SourceCodeDefinition[] = [
  {
    language: "typescript",
    version: 1,
    executionSupport: "canonical",
    source: `export function* engineProbe(values: number[]): Generator<void> {
  const work = [...values]
  let i = 0
  let j = 1
  const a = work[i]!
  const b = work[j]!
  if (a > b) {
    work[i] = b
    work[j] = a
  }
  const adjusted = work[work.length - 1]!
  work[work.length - 1] = adjusted
}`,
    locations: {
      "probe.enter": { startLine: 1, endLine: 2, label: "initialize(input)" },
      "probe.allocate": { startLine: 2, endLine: 2, label: "allocate(buffer)" },
      "probe.pointers": { startLine: 3, endLine: 4, label: "setPointers(i, j)" },
      "probe.read": { startLine: 5, endLine: 6, label: "read(a, b)" },
      "probe.compare": { startLine: 7, endLine: 7, label: "compare(a, b)" },
      "probe.swap": { startLine: 8, endLine: 9, label: "swap(i, j)" },
      "probe.write": { startLine: 11, endLine: 12, label: "update(state)" },
      "probe.complete": { startLine: 13, endLine: 13, label: "complete()" },
    },
  },
  {
    language: "pseudocode",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `PROCEDURE EngineProbe(values)
  ALLOCATE logical_snapshot(values)
  SET i ← 0, j ← 1
  READ a ← values[i], b ← values[j]
  COMPARE a AND b
  IF a > b OR probeSwapRequired THEN
    SWAP values[i] ↔ values[j]
  UPDATE values[n - 1]
  COMPLETE
END PROCEDURE`,
    locations: {
      "probe.enter": { startLine: 1, endLine: 1, label: "initialize(input)" },
      "probe.allocate": { startLine: 2, endLine: 2, label: "allocate(buffer)" },
      "probe.pointers": { startLine: 3, endLine: 3, label: "setPointers(i, j)" },
      "probe.read": { startLine: 4, endLine: 4, label: "read(a, b)" },
      "probe.compare": { startLine: 5, endLine: 6, label: "compare(a, b)" },
      "probe.swap": { startLine: 7, endLine: 7, label: "swap(i, j)" },
      "probe.write": { startLine: 8, endLine: 8, label: "update(state)" },
      "probe.complete": { startLine: 9, endLine: 9, label: "complete()" },
    },
  },
  {
    language: "python",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `def engine_probe(values: list[int]) -> list[int]:
    work = list(values)
    i, j = 0, 1
    a, b = work[i], work[j]
    if a > b:
        work[i], work[j] = b, a
    adjusted = work[-1]
    work[-1] = adjusted
    return work`,
    locations: {
      "probe.enter": { startLine: 1, endLine: 1 },
      "probe.allocate": { startLine: 2, endLine: 2 },
      "probe.pointers": { startLine: 3, endLine: 3 },
      "probe.read": { startLine: 4, endLine: 4 },
      "probe.compare": { startLine: 5, endLine: 5 },
      "probe.swap": { startLine: 6, endLine: 6 },
      "probe.write": { startLine: 7, endLine: 8 },
      "probe.complete": { startLine: 9, endLine: 9 },
    },
  },
  {
    language: "javascript",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `export function engineProbe(values) {
  const work = [...values]
  let i = 0, j = 1
  const a = work[i], b = work[j]
  if (a > b) {
    [work[i], work[j]] = [work[j], work[i]]
  }
  work[work.length - 1] = work[work.length - 1]
  return work
}`,
    locations: {
      "probe.enter": { startLine: 1, endLine: 1 },
      "probe.allocate": { startLine: 2, endLine: 2 },
      "probe.pointers": { startLine: 3, endLine: 3 },
      "probe.read": { startLine: 4, endLine: 4 },
      "probe.compare": { startLine: 5, endLine: 5 },
      "probe.swap": { startLine: 6, endLine: 6 },
      "probe.write": { startLine: 8, endLine: 8 },
      "probe.complete": { startLine: 9, endLine: 9 },
    },
  },
  {
    language: "c",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `void engine_probe(int values[], int n) {
  int i = 0, j = 1;
  int a = values[i], b = values[j];
  if (a > b) {
    values[i] = b;
    values[j] = a;
  }
  values[n - 1] = values[n - 1];
}`,
    locations: {
      "probe.enter": { startLine: 1, endLine: 1 },
      "probe.allocate": { startLine: 1, endLine: 1 },
      "probe.pointers": { startLine: 2, endLine: 2 },
      "probe.read": { startLine: 3, endLine: 3 },
      "probe.compare": { startLine: 4, endLine: 4 },
      "probe.swap": { startLine: 5, endLine: 6 },
      "probe.write": { startLine: 8, endLine: 8 },
      "probe.complete": { startLine: 9, endLine: 9 },
    },
  },
  {
    language: "cpp",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `void engine_probe(std::vector<int>& values) {
  size_t i = 0, j = 1;
  int a = values[i], b = values[j];
  if (a > b) {
    std::swap(values[i], values[j]);
  }
  values.back() = values.back();
}`,
    locations: {
      "probe.enter": { startLine: 1, endLine: 1 },
      "probe.allocate": { startLine: 1, endLine: 1 },
      "probe.pointers": { startLine: 2, endLine: 2 },
      "probe.read": { startLine: 3, endLine: 3 },
      "probe.compare": { startLine: 4, endLine: 4 },
      "probe.swap": { startLine: 5, endLine: 5 },
      "probe.write": { startLine: 7, endLine: 7 },
      "probe.complete": { startLine: 8, endLine: 8 },
    },
  },
  {
    language: "java",
    version: 1,
    executionSupport: "synchronized-reference",
    source: `static void engineProbe(int[] values) {
  int i = 0, j = 1;
  int a = values[i], b = values[j];
  if (a > b) {
    int tmp = values[i];
    values[i] = values[j];
    values[j] = tmp;
  }
  values[values.length - 1] = values[values.length - 1];
}`,
    locations: {
      "probe.enter": { startLine: 1, endLine: 1 },
      "probe.allocate": { startLine: 1, endLine: 1 },
      "probe.pointers": { startLine: 2, endLine: 2 },
      "probe.read": { startLine: 3, endLine: 3 },
      "probe.compare": { startLine: 4, endLine: 4 },
      "probe.swap": { startLine: 5, endLine: 7 },
      "probe.write": { startLine: 9, endLine: 9 },
      "probe.complete": { startLine: 10, endLine: 10 },
    },
  },
]

/**
 * Deterministic development verification fixture exercising every array/inspector/metric/
 * memory/call-stack primitive. Explicitly marked `isFixture: true` — not a sorting algorithm.
 */
export const arrayEngineProbeFixture: AlgorithmDefinition<
  ArrayFixtureInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "fixture-array-engine-probe",
  version: 1,
  isFixture: true,
  name: "Engine Verification Fixture (Array Probe)",
  category: "arrays",
  description:
    "Development fixture verifying array rendering, reads, comparisons, swaps, writes, pointers, call stack, variables, metrics, and reversible checkpoints. Not a sorting algorithm.",
  difficulty: "beginner",
  inputSchema: createNumericArraySchema({
    minLength: 2,
    maxLength: 128,
    minValue: -999,
    maxValue: 999,
  }),
  defaultInput: { values: [42, 78, 26, 65, 35] },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Probe array values",
      description:
        "Comma-separated finite numbers (-999 to 999, 2 to 128 items).",
      minLength: 2,
      maxLength: 128,
      minValue: -999,
      maxValue: 999,
    },
  ],
  supportedPresets: [
    "random",
    "ascending",
    "descending",
    "nearly-sorted",
    "all-equal",
    "few-unique",
    "negative",
    "mixed",
  ],
  rendererId: "array-bars",
  supportedRenderers: ["array-bars", "array-cells"],
  metricKeys: [
    "comparisons",
    "reads",
    "writes",
    "swaps",
    "iterations",
    "auxiliaryStorageUnits",
  ],
  complexity: {
    bestTime: "O(1) fixture",
    averageTime: "O(n) probe sweep",
    worstTime: "O(n) probe sweep",
    auxiliarySpace: "O(1) logical marker",
    stable: true,
    inPlace: true,
    adaptive: false,
    recursive: false,
    assumptions: ["Development fixture for Phase 20.0 universal engine verification."],
    explanation:
      "Inspects pairs deterministically to test playback, checkpoints, and UI inspectors.",
  },
  sourceCode: PROBE_SOURCES,
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: false,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: true,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  learning: {
    docArticleKeys: ["docs.data-structures.arrays.introduction"],
    learningObjectives: [
      "Verify deterministic forward and reverse execution seeking.",
      "Inspect pointer, swap, write, variable, and metric state transitions.",
    ],
    relatedAlgorithmIds: [],
    roadmapNodeIds: [],
    practiceExerciseIds: [],
    passiveReplayAwardsXp: false,
  },
  createInitialState(input) {
    return createInitialArrayState(
      input.values,
      "Fixture ready — press Play or Step forward to verify the engine.",
    )
  },
  reduce: applyUniversalEvent,
  *execute(input, ctx) {
    const arr = [...input.values]
    const n = arr.length

    yield ctx.record({
      type: "execution.started",
      payload: {
        inputSummary: `${n} numeric items`,
        elementCount: n,
      },
      locationKey: "probe.enter",
    })

    const frameId = ctx.nextId("frame")
    yield ctx.record({
      type: "function.enter",
      payload: {
        frameId,
        functionName: "engineProbe",
        args: { length: n, preview: arr.slice(0, 6) },
      },
      locationKey: "probe.enter",
    })

    yield ctx.record({
      type: "memory.allocate",
      payload: {
        blockId: "probe-aux-window",
        label: "Pair inspection window",
        units: 2,
        category: "logical-auxiliary",
        description: "Two-slot conceptual comparison register (a, b).",
      },
      locationKey: "probe.allocate",
    })

    // Highlight active inspection window
    const windowEnd = Math.min(n - 1, 2)
    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "active-window",
        start: 0,
        end: windowEnd,
        label: "Inspection window",
        tone: "active",
      },
      locationKey: "probe.pointers",
    })

    // Locate first adjacent inversion if one exists, otherwise inspect indices 0 and 1
    let leftIdx = 0
    let rightIdx = 1
    for (let idx = 0; idx < n - 1; idx++) {
      if (arr[idx]! > arr[idx + 1]!) {
        leftIdx = idx
        rightIdx = idx + 1
        break
      }
    }

    yield ctx.record({
      type: "pointer.move",
      payload: { name: "i", index: leftIdx, role: "primary" },
      locationKey: "probe.pointers",
    })
    yield ctx.record({
      type: "pointer.move",
      payload: { name: "j", index: rightIdx, role: "secondary" },
      locationKey: "probe.pointers",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: leftIdx, scope: "engineProbe" },
      locationKey: "probe.pointers",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "j", value: rightIdx, scope: "engineProbe" },
      locationKey: "probe.pointers",
    })

    const a = arr[leftIdx]!
    const b = arr[rightIdx]!

    yield ctx.record({
      type: "element.read",
      payload: { index: leftIdx, value: a },
      locationKey: "probe.read",
      metricDeltas: { reads: 1 },
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "a", value: a, scope: "engineProbe" },
      locationKey: "probe.read",
    })

    yield ctx.record({
      type: "element.read",
      payload: { index: rightIdx, value: b },
      locationKey: "probe.read",
      metricDeltas: { reads: 1 },
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "b", value: b, scope: "engineProbe" },
      locationKey: "probe.read",
    })

    const outcome = a > b ? "gt" : a < b ? "lt" : "eq"
    yield ctx.record({
      type: "element.compare",
      payload: {
        leftIndex: leftIdx,
        rightIndex: rightIdx,
        leftValue: a,
        rightValue: b,
        outcome,
      },
      locationKey: "probe.compare",
      metricDeltas: { comparisons: 1, iterations: 1 },
    })

    // Perform an element swap so swap animation & reverse identity restoration can be inspected.
    const tmp = arr[leftIdx]!
    arr[leftIdx] = arr[rightIdx]!
    arr[rightIdx] = tmp
    yield ctx.record({
      type: "element.swap",
      payload: {
        leftIndex: leftIdx,
        rightIndex: rightIdx,
        leftValue: a,
        rightValue: b,
      },
      locationKey: "probe.swap",
      metricDeltas: { swaps: 1, writes: 2 },
      isCheckpointHint: true,
    })

    // Deterministic element write on tail element (+0 when positive to demonstrate non-destructive state change or +1/-1 check)
    const lastIdx = n - 1
    const prevTail = arr[lastIdx]!
    const nextTail = prevTail
    arr[lastIdx] = nextTail
    yield ctx.record({
      type: "element.write",
      payload: {
        index: lastIdx,
        previousValue: prevTail,
        nextValue: nextTail,
      },
      locationKey: "probe.write",
      metricDeltas: { writes: 1 },
    })

    yield ctx.record({
      type: "range.clear",
      payload: { id: "active-window" },
      locationKey: "probe.complete",
    })
    yield ctx.record({
      type: "memory.release",
      payload: { blockId: "probe-aux-window" },
      locationKey: "probe.complete",
    })
    yield ctx.record({
      type: "function.exit",
      payload: {
        frameId,
        functionName: "engineProbe",
        returnValue: arr,
      },
      locationKey: "probe.complete",
    })
    yield ctx.record({
      type: "execution.completed",
      payload: {
        summary: `Fixture verification completed (${n} elements).`,
        completedIndices: Array.from({ length: n }, (_, idx) => idx),
      },
      locationKey: "probe.complete",
    })
  },
}

/**
 * Large-trace stress fixture (`~600–2,000+` deterministic operations) used to verify
 * checkpoint interval reconstruction, virtualized event history, and cancellation.
 */
export const largeTraceStressFixture: AlgorithmDefinition<
  ArrayFixtureInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  ...arrayEngineProbeFixture,
  id: "fixture-large-trace-probe",
  name: "Engine Stress Fixture (Large Trace & Checkpoints)",
  description:
    "Development stress fixture emitting multi-pass deterministic reads and pointer sweeps to exercise checkpoint seeking and virtualized event history.",
  supportedRenderers: ["array-bars", "array-cells"],
  metricKeys: ["comparisons", "reads", "swaps", "iterations"],
  *execute(input, ctx) {
    const arr = [...input.values]
    const n = arr.length
    const rounds = Math.max(40, Math.min(220, Math.ceil(400 / n)))

    yield ctx.record({
      type: "execution.started",
      payload: { inputSummary: `${n} items × ${rounds} sweeps`, elementCount: n },
      locationKey: "probe.enter",
    })

    let stepCounter = 0
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n - 1; i++) {
        stepCounter += 1
        const j = i + 1
        const a = arr[i]!
        const b = arr[j]!
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "i", index: i, role: "primary" },
          locationKey: "probe.pointers",
        })
        yield ctx.record({
          type: "element.read",
          payload: { index: i, value: a },
          locationKey: "probe.read",
          metricDeltas: { reads: 1 },
        })
        yield ctx.record({
          type: "element.compare",
          payload: {
            leftIndex: i,
            rightIndex: j,
            leftValue: a,
            rightValue: b,
            outcome: a > b ? "gt" : a < b ? "lt" : "eq",
          },
          locationKey: "probe.compare",
          metricDeltas: { comparisons: 1, iterations: 1 },
        })
        if (stepCounter % 7 === 0) {
          const tmp = arr[i]!
          arr[i] = arr[j]!
          arr[j] = tmp
          yield ctx.record({
            type: "element.swap",
            payload: { leftIndex: i, rightIndex: j, leftValue: a, rightValue: b },
            locationKey: "probe.swap",
            metricDeltas: { swaps: 1, writes: 2 },
          })
        }
      }
      if (r % 15 === 14) {
        yield ctx.record({
          type: "checkpoint.created",
          payload: { reason: `Sweep ${r + 1} boundary` },
          locationKey: "probe.write",
        })
      }
    }

    yield ctx.record({
      type: "execution.completed",
      payload: {
        summary: `Large-trace fixture finished (${ctx.stepCount + 1} total events).`,
        completedIndices: Array.from({ length: n }, (_, idx) => idx),
      },
      locationKey: "probe.complete",
    })
  },
}
