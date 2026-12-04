import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialDifferenceArrayState } from "../../../structures/arrays/difference-array-reducer"
import { differenceArrayComplexity } from "./complexity"
import { executeDifferenceArray } from "./execute"
import { differenceArrayLearning } from "./learning"
import {
  DIFFERENCE_CLASSIC_CAPACITY,
  DIFFERENCE_CLASSIC_MATRIX,
  DIFFERENCE_CLASSIC_RECTANGLE,
  DIFFERENCE_CLASSIC_SINGLE_UPDATE,
  DIFFERENCE_CLASSIC_VALUES,
} from "./presets"
import {
  differenceArrayInputSchema,
  normalizeDifferenceEndpointConvention,
  normalizeDifferenceMode,
  normalizeDifferenceRepresentation,
  type DifferenceArrayInput,
} from "./schema"
import { differenceArraySourceCode } from "./source-code"

export const differenceArrayAlgorithm: AlgorithmDefinition<
  DifferenceArrayInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "difference-array",
  version: 1,
  name: "Difference Array",
  category: "arrays",
  description:
    "Discrete difference buffer storing adjacent changes D[0]=A[0], D[i]=A[i]-A[i-1] (plus sentinel D[n]=-A[n-1]) for Θ(1) boundary range updates, deferred Θ(n) prefix reconstruction, interval coverage, and 2D four-corner rectangle updates.",
  difficulty: "intermediate",
  inputSchema: differenceArrayInputSchema,
  defaultInput: {
    mode: "single-update",
    representation: "padded",
    endpointConvention: "inclusive",
    values: [...DIFFERENCE_CLASSIC_VALUES],
    capacity: DIFFERENCE_CLASSIC_CAPACITY,
    updates: [{ ...DIFFERENCE_CLASSIC_SINGLE_UPDATE }],
    deferredReconstruction: true,
    reconstructAtEnd: true,
    rejectInvalidNonMutating: false,
    verifySentinelAfterReconstruction: false,
    undoLastApplied: false,
    redoLastUndone: false,
    matrix: DIFFERENCE_CLASSIC_MATRIX.map((row) => [...row]),
    rectangles: [{ ...DIFFERENCE_CLASSIC_RECTANGLE }],
  },
  inputFields: [
    {
      kind: "enum",
      key: "mode",
      label: "Mode",
      options: [
        { value: "single-update", label: "Single range update" },
        { value: "construction", label: "Difference construction" },
        { value: "reconstruction", label: "Prefix reconstruction" },
        { value: "multiple-updates", label: "Multiple overlapping updates" },
        { value: "direct-comparison", label: "Direct vs Difference" },
        { value: "boundary-cancellation", label: "Boundary cancellation" },
        { value: "range-coverage", label: "Interval coverage" },
        { value: "maximum-overlap", label: "Maximum overlap" },
        { value: "matrix-construction", label: "2D Matrix difference" },
        { value: "matrix-update", label: "2D Rectangle update" },
        { value: "matrix-reconstruction", label: "2D Matrix reconstruction" },
      ],
    },
    {
      kind: "enum",
      key: "representation",
      label: "Difference representation",
      options: [
        { value: "padded", label: "Sentinel-padded (n + 1, sum D = 0)" },
        { value: "standard", label: "Standard (n length)" },
      ],
    },
    {
      kind: "enum",
      key: "endpointConvention",
      label: "Endpoint convention",
      options: [
        { value: "inclusive", label: "Inclusive [L, R]" },
        { value: "half-open", label: "Half-open [L, R)" },
      ],
    },
    {
      kind: "array",
      key: "values",
      label: "Original array A",
      minLength: 0,
      maxLength: 128,
      minValue: -999_999,
      maxValue: 999_999,
    },
  ],
  supportedPresets: [
    "diff-basic",
    "diff-constant",
    "diff-signed",
    "diff-decreasing",
    "diff-zero",
    "diff-overlapping",
    "diff-cancellation",
    "diff-point",
    "diff-full-range",
    "diff-coverage",
    "diff-singleton",
    "diff-empty",
    "diff-matrix-classic",
    "diff-matrix-zero",
    "diff-matrix-signed",
    "diff-matrix-row",
    "diff-matrix-col",
    "diff-matrix-singleton",
    "random",
  ],
  rendererId: "difference-array",
  supportedRenderers: ["difference-array", "matrix-grid", "array-memory"],
  metricKeys: [
    "inputReads",
    "differenceReads",
    "differenceWrites",
    "boundaryReads",
    "boundaryWrites",
    "additions",
    "subtractions",
    "negations",
    "outputWrites",
    "sentinelWrites",
    "allocatedSlotCount",
  ],
  defaultVariant: "single-update",
  variants: [
    {
      id: "single-update",
      label: "Single update",
      description:
        "Construct D, record one range update via boundary cancellation, and reconstruct.",
    },
    {
      id: "construction",
      label: "Construction",
      description:
        "Construct standard (n) or closed sentinel-padded (n + 1) difference buffer.",
    },
    {
      id: "reconstruction",
      label: "Reconstruction",
      description:
        "Recover logical output from cumulative prefix sum of difference buffer D.",
    },
    {
      id: "multiple-updates",
      label: "Multiple updates",
      description:
        "Accumulate multiple overlapping boundary updates in Θ(q) before single Θ(n) reconstruction.",
    },
    {
      id: "direct-comparison",
      label: "Direct comparison",
      description:
        "Compare Θ(sum k_i) direct updates with Θ(n + q) difference batching using identical inputs.",
    },
    {
      id: "boundary-cancellation",
      label: "Boundary cancellation",
      description:
        "Inspect positive start boundaries, inverse cancellation, and closed-signal zero sum.",
    },
    {
      id: "range-coverage",
      label: "Range coverage",
      description:
        "Count interval coverage at each index via +1 / -1 boundary additions.",
    },
    {
      id: "maximum-overlap",
      label: "Maximum overlap",
      description:
        "Identify peak interval overlap, all maximizing indices, and contiguous segments.",
    },
    {
      id: "matrix-construction",
      label: "2D Construction",
      description:
        "Build (m+1)×(n+1) padded matrix difference with row and column zero-sum closing.",
    },
    {
      id: "matrix-update",
      label: "2D Rectangle update",
      description:
        "Apply 4-corner inclusion-exclusion rectangle additions in Θ(1).",
    },
    {
      id: "matrix-reconstruction",
      label: "2D Reconstruction",
      description:
        "Recover logical matrix cells via 2D inverse inclusion-exclusion prefix sums.",
    },
  ],
  limits: {
    maxArrayLength: 128,
    maxMatrixRows: 32,
    maxMatrixCols: 32,
    maxTraceEvents: 6000,
  },
  createInitialState: (rawInput, _seed, variant) => {
    const parsed = differenceArrayInputSchema.safeParse(rawInput)
    const values = parsed.success
      ? parsed.data.values
      : [...DIFFERENCE_CLASSIC_VALUES]
    const mode =
      variant && variant !== "default"
        ? normalizeDifferenceMode(variant)
        : parsed.success
          ? normalizeDifferenceMode(parsed.data.mode)
          : "single-update"
    const representation = parsed.success
      ? normalizeDifferenceRepresentation(parsed.data.representation)
      : "padded"
    const endpointConvention = parsed.success
      ? normalizeDifferenceEndpointConvention(parsed.data.endpointConvention)
      : "inclusive"
    const capacity = parsed.success
      ? Math.max(values.length, parsed.data.capacity ?? values.length)
      : Math.max(values.length, DIFFERENCE_CLASSIC_CAPACITY)

    const base = createInitialArrayState(values)
    base.differenceArrayState = createInitialDifferenceArrayState({
      mode,
      representation,
      endpointConvention,
      values,
      capacity,
      updates: parsed.success ? parsed.data.updates : [{ ...DIFFERENCE_CLASSIC_SINGLE_UPDATE }],
      matrix: parsed.success ? parsed.data.matrix : DIFFERENCE_CLASSIC_MATRIX.map((r) => [...r]),
      rectangles: parsed.success ? parsed.data.rectangles : [{ ...DIFFERENCE_CLASSIC_RECTANGLE }],
    })
    return base
  },
  execute: (input, context, variant) =>
    executeDifferenceArray(input, context, variant),
  reduce: applyUniversalEvent,
  complexity: differenceArrayComplexity,
  sourceCode: [...differenceArraySourceCode],
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: false,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  learning: differenceArrayLearning,
}
