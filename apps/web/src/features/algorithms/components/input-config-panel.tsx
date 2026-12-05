"use client"

import {
  DEFAULT_EXECUTION_LIMITS,
  findFirstUnsortedViolation,
  generatePresetArray,
  INPUT_PRESET_DEFINITIONS,
  isSupportedBinarySearchCombination,
  normalizeBinarySearchMode,
  normalizeRotationParameters,
  parseNumericArrayText,
  PREFIX_SUM_REPRESENTATION_OPTIONS,
  PREFIX_SUBARRAY_STRATEGY_OPTIONS,
  resolveJumpSize,
  ROTATION_DIRECTION_OPTIONS,
  sortValuesAscending,
  SUFFIX_EQUILIBRIUM_STRATEGY_OPTIONS,
  SUFFIX_PRODUCT_STRATEGY_OPTIONS,
  SUFFIX_REPRESENTATION_OPTIONS,
  validateCountingRange,
  type AlgorithmVariantOption,
  type BinarySearchImplementation,
  type EquilibriumStrategy,
  type EquilibriumTarget,
  type InputPresetId,
  type JumpStrategy,
  type PrefixRepresentation,
  type PrefixSubarrayStrategy,
  type PrefixSumMode,
  type ProductStrategy,
  type RangeQuerySpec,
  type RotationDirection,
  type RotationStrategy,
  type SuffixRepresentation,
  type SuffixSumMode,
  DIFFERENCE_ENDPOINT_OPTIONS,
  DIFFERENCE_REPRESENTATION_OPTIONS,
  isMatrixDifferenceMode,
  resolveRangeEndpoints,
  validateRectangleSpec,
  type DifferenceArrayMode,
  type DifferenceRepresentation,
  type EndpointConvention,
  type RangeUpdateSpec,
  type RectangleUpdateSpec,
  isSortedAscending,
  TWO_POINTERS_INPUT_LIMITS,
  TWO_POINTERS_SORTED_MODES,
  type TwoPointerMode,
  isSlidingWindowTextMode,
  SLIDING_WINDOW_FIXED_MODES,
  SLIDING_WINDOW_INPUT_LIMITS,
  type SlidingWindowMode,
  type SlidingWindowVariant,
  getAllowedPoliciesForMode,
  getAllowedVariantsForMode,
  KADANE_POLICY_OPTIONS,
  KADANE_VARIANT_OPTIONS,
  type KadaneMode,
  type KadaneVariant,
  type SubarrayPolicy,
  DNF_INPUT_LIMITS,
  DNF_MODE_OPTIONS,
  type DNFMode,
  type DNFVariant,
  LINKED_LIST_KINDS,
  LINKED_LIST_TRAVERSAL_LIMITS,
  FIND_MIDDLE_NODE_POLICIES,
  CYCLE_DETECTION_ANALYSIS_MODES,
  MERGE_SORTED_LIMITS,
  REMOVE_NTH_LIMITS,
  INTERSECTION_LIMITS,
  linkedListSupportsPrev,
  type LinkedListKind,
  type FindMiddleNodePolicy,
  type CycleDetectionAnalysisMode,
} from "@rabit/algorithm-engine"
import { Badge, Button, DropdownMenu, IconButton, InlineMessage, Input, SelectField } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useState } from "react"

export function parsePrefixMatrixText(
  raw: string,
): { ok: true; matrix: number[][] } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true, matrix: [] }
  const rowStrings = trimmed
    .split(/[;\n]+/)
    .map((r) => r.trim())
    .filter(Boolean)
  if (rowStrings.length > 32) {
    return { ok: false, error: "Matrix cannot exceed 32 rows." }
  }
  const matrix: number[][] = []
  let expectedCols = -1
  for (let r = 0; r < rowStrings.length; r++) {
    const tokens = rowStrings[r]!.split(/[\s,]+/).filter(Boolean)
    if (tokens.length === 0) continue
    if (tokens.length > 32) {
      return { ok: false, error: "Matrix cannot exceed 32 columns." }
    }
    if (expectedCols === -1) expectedCols = tokens.length
    if (tokens.length !== expectedCols) {
      return {
        ok: false,
        error: `Ragged matrix at row ${r + 1}: expected ${expectedCols} columns, got ${tokens.length}.`,
      }
    }
    const row: number[] = []
    for (const tok of tokens) {
      if (!/^[+-]?\d+$/.test(tok)) {
        return { ok: false, error: `Invalid matrix integer "${tok}" in row ${r + 1}.` }
      }
      const num = Number(tok)
      if (!Number.isSafeInteger(num) || num < -999_999 || num > 999_999) {
        return {
          ok: false,
          error: `Matrix element "${tok}" out of range [-999999, 999999].`,
        }
      }
      row.push(num)
    }
    matrix.push(row)
  }
  return { ok: true, matrix }
}

function RangeQueryBatchEditor({
  testId,
  queries,
  maxIndex,
  onChangeQueries,
}: {
  testId: string
  queries: readonly RangeQuerySpec[]
  maxIndex: number
  onChangeQueries: (next: RangeQuerySpec[]) => void
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: "0.45rem",
        padding: "0.65rem",
        borderRadius: "8px",
        border: "1px solid var(--border)",
        background: "var(--surface-recessed)",
      }}
      data-testid={testId}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.4rem",
        }}
      >
        <span className="rabit-algo-kicker">
          Batch range queries ({queries.length})
        </span>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            const nextQ: RangeQuerySpec = {
              id: `q-${Date.now().toString(36)}`,
              left: 0,
              right: Math.max(0, maxIndex),
            }
            onChangeQueries([...queries, nextQ])
          }}
        >
          + Add query
        </Button>
      </div>
      <div style={{ display: "grid", gap: "0.35rem" }}>
        {queries.map((qItem, idx) => (
          <div
            key={qItem.id}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.4rem",
              alignItems: "center",
            }}
          >
            <Badge tone="note">#{idx + 1}</Badge>
            <Input
              type="number"
              aria-label={`Batch query ${idx + 1} left`}
              style={{ width: "68px" }}
              value={String(qItem.left)}
              min={0}
              max={Math.max(0, maxIndex)}
              onChange={(e) => {
                const l = Math.max(0, Math.trunc(Number(e.target.value) || 0))
                onChangeQueries(
                  queries.map((it, i) =>
                    i === idx ? { ...it, left: l } : { ...it },
                  ),
                )
              }}
            />
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              to
            </span>
            <Input
              type="number"
              aria-label={`Batch query ${idx + 1} right`}
              style={{ width: "68px" }}
              value={String(qItem.right)}
              min={0}
              max={Math.max(0, maxIndex)}
              onChange={(e) => {
                const r = Math.max(0, Math.trunc(Number(e.target.value) || 0))
                onChangeQueries(
                  queries.map((it, i) =>
                    i === idx ? { ...it, right: r } : { ...it },
                  ),
                )
              }}
            />
            <Button
              size="xs"
              variant="ghost"
              disabled={idx === 0}
              aria-label={`Move query ${idx + 1} up`}
              onClick={() => {
                const nextQs = [...queries]
                const tmp = nextQs[idx - 1]!
                nextQs[idx - 1] = nextQs[idx]!
                nextQs[idx] = tmp
                onChangeQueries(nextQs)
              }}
            >
              ↑
            </Button>
            <Button
              size="xs"
              variant="ghost"
              disabled={queries.length <= 1}
              aria-label={`Remove query ${idx + 1}`}
              onClick={() => {
                onChangeQueries(queries.filter((_, i) => i !== idx))
              }}
            >
              ×
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}

function RangeUpdateBatchEditor({
  testId,
  updates,
  maxRight,
  convention,
  onChangeUpdates,
}: {
  testId: string
  updates: readonly RangeUpdateSpec[]
  maxRight: number
  convention: EndpointConvention
  onChangeUpdates: (next: RangeUpdateSpec[]) => void
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: "0.45rem",
        padding: "0.65rem",
        borderRadius: "8px",
        border: "1px solid var(--border)",
        background: "var(--surface-recessed)",
      }}
      data-testid={testId}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.4rem",
        }}
      >
        <span className="rabit-algo-kicker">
          Range update operations ({updates.length})
        </span>
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              const nextU: RangeUpdateSpec = {
                id: `du-${Date.now().toString(36)}`,
                left: 0,
                right: Math.max(0, maxRight),
                delta: 1,
                enabled: true,
              }
              onChangeUpdates([...updates, nextU])
            }}
          >
            + Add update
          </Button>
          {updates.length > 0 && (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => onChangeUpdates([])}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gap: "0.35rem" }}>
        {updates.map((u, idx) => (
          <div
            key={u.id}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.35rem",
              alignItems: "center",
            }}
          >
            <Button
              size="xs"
              variant={u.enabled === false ? "ghost" : "outline"}
              aria-label={`Toggle update ${idx + 1}`}
              onClick={() =>
                onChangeUpdates(
                  updates.map((it, i) =>
                    i === idx ? { ...it, enabled: it.enabled === false } : { ...it },
                  ),
                )
              }
            >
              {u.enabled === false ? "Off" : `#${idx + 1}`}
            </Button>
            <Input
              type="number"
              aria-label={`Batch update ${idx + 1} left`}
              style={{ width: "62px" }}
              value={String(u.left)}
              onChange={(e) => {
                const l = Math.trunc(Number(e.target.value) || 0)
                onChangeUpdates(
                  updates.map((it, i) => (i === idx ? { ...it, left: l } : { ...it })),
                )
              }}
            />
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              {convention === "half-open" ? "to)" : "to]"}
            </span>
            <Input
              type="number"
              aria-label={`Batch update ${idx + 1} right`}
              style={{ width: "62px" }}
              value={String(u.right)}
              onChange={(e) => {
                const r = Math.trunc(Number(e.target.value) || 0)
                onChangeUpdates(
                  updates.map((it, i) => (i === idx ? { ...it, right: r } : { ...it })),
                )
              }}
            />
            <Input
              type="number"
              aria-label={`Batch update ${idx + 1} delta`}
              style={{ width: "74px" }}
              value={String(u.delta)}
              onChange={(e) => {
                const d = Math.trunc(Number(e.target.value) || 0)
                onChangeUpdates(
                  updates.map((it, i) => (i === idx ? { ...it, delta: d } : { ...it })),
                )
              }}
            />
            <Button
              size="xs"
              variant="ghost"
              disabled={idx === 0}
              aria-label={`Move update ${idx + 1} up`}
              onClick={() => {
                const copy = [...updates]
                const tmp = copy[idx - 1]!
                copy[idx - 1] = copy[idx]!
                copy[idx] = tmp
                onChangeUpdates(copy)
              }}
            >
              ↑
            </Button>
            <Button
              size="xs"
              variant="ghost"
              aria-label={`Remove update ${idx + 1}`}
              onClick={() => onChangeUpdates(updates.filter((_, i) => i !== idx))}
            >
              ×
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function InputConfigPanel({
  values,
  defaultValues,
  seed,
  variants,
  selectedVariant,
  variantLabel = "Algorithm variant",
  targetValue,
  defaultTargetValue,
  targetLabel = "Target value",
  supportedPresets,
  maxLength = DEFAULT_EXECUTION_LIMITS.maxArrayLength,
  minLength = DEFAULT_EXECUTION_LIMITS.minArrayLength,
  minValue = -999,
  maxValue = 999,
  maxRange,
  integerOnly = false,
  requireSorted = false,
  linearSearchHref,
  implementation,
  implementationOptions,
  direction,
  directionOptions,
  strideValue,
  minStride = 1,
  maxStride = 128,
  insertionConfig,
  deletionConfig,
  reversalConfig,
  rotationConfig,
  prefixConfig,
  suffixConfig,
  differenceConfig,
  jumpStrategy,
  jumpSizeValue,
  secondaryActions,
  embedded = false,
  generating,
  onChangeVariant,
  onChangeImplementation,
  onChangeDirection,
  onChangeStride,
  onChangeInsertionConfig,
  onChangeDeletionConfig,
  onChangeReversalConfig,
  onChangeRotationConfig,
  onChangePrefixConfig,
  onExecutePrefixQueryOnly,
  onChangeSuffixConfig,
  onExecuteSuffixQueryOnly,
  onChangeDifferenceConfig,
  onDifferenceAction,
  twoPointersConfig,
  onChangeTwoPointersConfig,
  slidingWindowConfig,
  onChangeSlidingWindowConfig,
  kadaneConfig,
  onChangeKadaneConfig,
  dnfConfig,
  onChangeDnfConfig,
  linkedListConfig,
  onChangeLinkedListConfig,
  linkedListMutationConfig,
  onChangeLinkedListMutationConfig,
  linkedListPointerConfig,
  onChangeLinkedListPointerConfig,
  linkedListMultiConfig,
  onChangeLinkedListMultiConfig,
  onChangeJumpSize,
  onDraftChange,
  onTargetDraftChange,
  onSortInput,
  onPresetGenerated,
  onGenerateTrace,
  onCancelGeneration,
}: {
  values: readonly number[]
  defaultValues: readonly number[]
  seed: number
  variants?: readonly AlgorithmVariantOption[]
  selectedVariant?: string
  variantLabel?: string
  targetValue?: number
  defaultTargetValue?: number
  targetLabel?: string
  supportedPresets: readonly InputPresetId[]
  maxLength?: number
  minLength?: number
  minValue?: number
  maxValue?: number
  maxRange?: number
  integerOnly?: boolean
  requireSorted?: boolean
  linearSearchHref?: string
  implementation?: BinarySearchImplementation
  implementationOptions?: readonly { value: string; label: string }[]
  direction?: string
  directionOptions?: readonly { value: string; label: string }[]
  strideValue?: number
  minStride?: number
  maxStride?: number
  insertionConfig?: {
    capacity: number
    insertionIndex: number
    insertionValue: number
    maxCapacity: number
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }
  deletionConfig?: {
    capacity: number
    maxCapacity: number
    deletionMode: "index" | "first-occurrence" | "all-occurrences"
    deletionIndex: number
    targetValue: number
    shrinkPolicy: "disabled" | "quarter-full"
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }
  reversalConfig?: {
    capacity: number
    maxCapacity: number
    strategy: "iterative" | "recursive" | "out-of-place"
    rangeKind: "full" | "partial"
    rangeStart: number
    rangeEnd: number
  }
  rotationConfig?: {
    capacity: number
    maxCapacity: number
    distance: number
    minDistance: number
    maxDistance: number
    direction: RotationDirection
    strategy: RotationStrategy
  }
  prefixConfig?: {
    mode: PrefixSumMode
    representation: PrefixRepresentation
    capacity: number
    maxCapacity: number
    queryLeft: number
    queryRight: number
    queries: readonly RangeQuerySpec[]
    frequencyTarget: number
    targetK: number
    subarrayStrategy: PrefixSubarrayStrategy
    matrixText: string
    rectTop: number
    rectLeft: number
    rectBottom: number
    rectRight: number
    hasBuiltSnapshot?: boolean
  }
  suffixConfig?: {
    mode: SuffixSumMode
    representation: SuffixRepresentation
    equilibriumStrategy: EquilibriumStrategy
    equilibriumTarget: EquilibriumTarget
    productStrategy: ProductStrategy
    capacity: number
    maxCapacity: number
    queryLeft: number
    queryRight: number
    queries: readonly RangeQuerySpec[]
    frequencyTarget: number
    splitBoundary: number
    hasBuiltSnapshot?: boolean
  }
  differenceConfig?: {
    mode: DifferenceArrayMode
    representation: DifferenceRepresentation
    endpointConvention: EndpointConvention
    capacity: number
    maxCapacity: number
    updates: readonly RangeUpdateSpec[]
    deferredReconstruction: boolean
    reconstructAtEnd: boolean
    matrixText: string
    rectangles: readonly RectangleUpdateSpec[]
    canUndo: boolean
    canRedo: boolean
  }
  twoPointersConfig?: {
    mode: TwoPointerMode
    target: number
    removeTargetValue: number
    arrayBText: string
    textInput: string
    palindromeNormalize: boolean
    sortAndSearch: boolean
    findAllMatches: boolean
    uniqueTriplets: boolean
    reversalStrategy: "iterative" | "recursive"
    mergeDirection: "forward" | "backward"
    intersectionMode: "unique" | "multiset"
    nextIndicesText: string
    cycleStartIndex: number
  }
  slidingWindowConfig?: {
    mode: SlidingWindowMode
    variant: SlidingWindowVariant
    windowSize: number
    targetSum: number
    distinctLimit: number
    budgetK: number
    textInput: string
    patternInput: string
    normalizeCase: boolean
    nullDisplayAsZero: boolean
  }
  onChangeSlidingWindowConfig?: (config: {
    mode: SlidingWindowMode
    variant: SlidingWindowVariant
    windowSize: number
    targetSum: number
    distinctLimit: number
    budgetK: number
    textInput: string
    patternInput: string
    normalizeCase: boolean
    nullDisplayAsZero: boolean
  }) => void
  kadaneConfig?: {
    mode: KadaneMode
    variant: KadaneVariant
    subarrayPolicy: SubarrayPolicy
  }
  onChangeKadaneConfig?: (config: {
    mode: KadaneMode
    variant: KadaneVariant
    subarrayPolicy: SubarrayPolicy
  }) => void
  dnfConfig?: {
    mode: DNFMode
    variant: DNFVariant
    pivot: number
  }
  onChangeDnfConfig?: (config: {
    mode: DNFMode
    variant: DNFVariant
    pivot: number
  }) => void
  linkedListConfig?: {
    kind: LinkedListKind
    direction: "forward" | "backward"
    visitLimit: number
    operation: string
  }
  onChangeLinkedListConfig?: (config: {
    kind: LinkedListKind
    direction: "forward" | "backward"
    visitLimit: number
  }) => void
  linkedListMutationConfig?: {
    algorithmKind: "insertion" | "deletion" | "reversal"
    kind: LinkedListKind
    operation: string
    insertValue?: number
    insertIndex?: number
    deleteIndex?: number
    target?: number
    selectedNodeId?: string | null
    sublistStart?: number
    sublistEnd?: number
  }
  onChangeLinkedListMutationConfig?: (config: {
    kind: LinkedListKind
    insertValue?: number
    insertIndex?: number
    deleteIndex?: number
    target?: number
    selectedNodeId?: string | null
    sublistStart?: number
    sublistEnd?: number
  }) => void
  linkedListPointerConfig?: {
    algorithmKind: "find-middle-node" | "cycle-detection" | "cycle-removal"
    kind: LinkedListKind
    policy: FindMiddleNodePolicy
    analysisMode: CycleDetectionAnalysisMode
    cycleEnabled: boolean
    cycleEntryIndex: number | null
  }
  onChangeLinkedListPointerConfig?: (config: {
    kind: LinkedListKind
    policy: FindMiddleNodePolicy
    analysisMode: CycleDetectionAnalysisMode
    cycleEnabled: boolean
    cycleEntryIndex: number | null
  }) => void
  linkedListMultiConfig?: {
    algorithmKind:
      | "merge-sorted-linked-lists"
      | "remove-nth-node-from-end"
      | "intersection-of-linked-lists"
    kind: LinkedListKind
    valuesA: number[]
    valuesB: number[]
    sharedSuffix: number[]
    requestedN: number
  }
  onChangeLinkedListMultiConfig?: (config: {
    kind: LinkedListKind
    valuesA: number[]
    valuesB: number[]
    sharedSuffix: number[]
    requestedN: number
  }) => void
  jumpStrategy?: JumpStrategy
  jumpSizeValue?: number
  secondaryActions?: readonly {
    id: string
    label: string
    onSelect: () => void
  }[]
  embedded?: boolean
  generating: boolean
  onChangeVariant?: (variantId: string) => void
  onChangeImplementation?: (next: BinarySearchImplementation) => void
  onChangeDirection?: (next: string) => void
  onChangeStride?: (nextStride: number) => void
  onChangeInsertionConfig?: (next: {
    capacity: number
    insertionIndex: number
    insertionValue: number
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }) => void
  onChangeDeletionConfig?: (next: {
    capacity: number
    deletionMode: "index" | "first-occurrence" | "all-occurrences"
    deletionIndex: number
    targetValue: number
    shrinkPolicy: "disabled" | "quarter-full"
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }) => void
  onChangeReversalConfig?: (next: {
    capacity: number
    strategy: "iterative" | "recursive" | "out-of-place"
    rangeKind: "full" | "partial"
    rangeStart: number
    rangeEnd: number
  }) => void
  onChangeRotationConfig?: (next: {
    capacity: number
    distance: number
    direction: RotationDirection
    strategy: RotationStrategy
  }) => void
  onChangePrefixConfig?: (next: {
    mode: PrefixSumMode
    representation: PrefixRepresentation
    capacity: number
    queryLeft: number
    queryRight: number
    queries: RangeQuerySpec[]
    frequencyTarget: number
    targetK: number
    subarrayStrategy: PrefixSubarrayStrategy
    matrixText: string
    rectTop: number
    rectLeft: number
    rectBottom: number
    rectRight: number
  }) => void
  onExecutePrefixQueryOnly?: () => void
  onChangeSuffixConfig?: (next: {
    mode: SuffixSumMode
    representation: SuffixRepresentation
    equilibriumStrategy: EquilibriumStrategy
    equilibriumTarget: EquilibriumTarget
    productStrategy: ProductStrategy
    capacity: number
    queryLeft: number
    queryRight: number
    queries: RangeQuerySpec[]
    frequencyTarget: number
    splitBoundary: number
  }) => void
  onExecuteSuffixQueryOnly?: () => void
  onChangeDifferenceConfig?: (next: {
    mode: DifferenceArrayMode
    representation: DifferenceRepresentation
    endpointConvention: EndpointConvention
    capacity: number
    updates: RangeUpdateSpec[]
    deferredReconstruction: boolean
    reconstructAtEnd: boolean
    matrixText: string
    rectangles: RectangleUpdateSpec[]
  }) => void
  onDifferenceAction?: (
    action: "apply-update" | "reconstruct" | "undo" | "redo" | "reset-updates",
  ) => void
  onChangeTwoPointersConfig?: (next: {
    mode: TwoPointerMode
    target: number
    removeTargetValue: number
    arrayBText: string
    textInput: string
    palindromeNormalize: boolean
    sortAndSearch: boolean
    findAllMatches: boolean
    uniqueTriplets: boolean
    reversalStrategy: "iterative" | "recursive"
    mergeDirection: "forward" | "backward"
    intersectionMode: "unique" | "multiset"
    nextIndicesText: string
    cycleStartIndex: number
  }) => void
  onChangeJumpSize?: (nextJumpSize: number) => void
  onDraftChange: (nextValues: number[], nextSeed: number) => void
  onTargetDraftChange?: (nextTarget: number) => void
  onSortInput?: (sortedValues: number[]) => void
  onPresetGenerated?: (presetId: InputPresetId, generated: number[]) => void
  onGenerateTrace: (
    validatedValues: number[],
    nextSeed: number,
    validatedTarget?: number,
    validatedJumpSize?: number,
  ) => void
  onCancelGeneration: () => void
}) {
  const [rawText, setRawText] = useState(values.join(", "))
  const [targetText, setTargetText] = useState(
    targetValue !== undefined ? String(targetValue) : "",
  )
  const [prevTargetProp, setPrevTargetProp] = useState(targetValue)
  if (targetValue !== undefined && targetValue !== prevTargetProp) {
    setPrevTargetProp(targetValue)
    if (Number(targetText.trim()) !== targetValue || targetText.trim() === "") {
      setTargetText(String(targetValue))
    }
  }
  const derivedJumpSize =
    values.length > 0 ? Math.max(1, Math.floor(Math.sqrt(values.length))) : null
  const [jumpText, setJumpText] = useState(
    jumpSizeValue !== undefined
      ? String(jumpSizeValue)
      : derivedJumpSize !== null
        ? String(derivedJumpSize)
        : "",
  )
  const [prevJumpProp, setPrevJumpProp] = useState(jumpSizeValue)
  if (jumpSizeValue !== undefined && jumpSizeValue !== prevJumpProp) {
    setPrevJumpProp(jumpSizeValue)
    setJumpText(String(jumpSizeValue))
  }
  const [strideText, setStrideText] = useState(
    strideValue !== undefined ? String(strideValue) : "1",
  )
  const [prevStrideProp, setPrevStrideProp] = useState(strideValue)
  if (strideValue !== undefined && strideValue !== prevStrideProp) {
    setPrevStrideProp(strideValue)
    setStrideText(String(strideValue))
  }
  const [insCapacityText, setInsCapacityText] = useState(
    insertionConfig ? String(insertionConfig.capacity) : "8",
  )
  const [insIndexText, setInsIndexText] = useState(
    insertionConfig ? String(insertionConfig.insertionIndex) : "2",
  )
  const [insValueText, setInsValueText] = useState(
    insertionConfig ? String(insertionConfig.insertionValue) : "35",
  )
  const [prevInsConfig, setPrevInsConfig] = useState(insertionConfig)
  if (
    insertionConfig &&
    (insertionConfig.capacity !== prevInsConfig?.capacity ||
      insertionConfig.insertionIndex !== prevInsConfig?.insertionIndex ||
      insertionConfig.insertionValue !== prevInsConfig?.insertionValue ||
      insertionConfig.positionPreset !== prevInsConfig?.positionPreset)
  ) {
    setPrevInsConfig(insertionConfig)
    setInsCapacityText(String(insertionConfig.capacity))
    setInsIndexText(String(insertionConfig.insertionIndex))
    setInsValueText(String(insertionConfig.insertionValue))
  }
  const [delCapacityText, setDelCapacityText] = useState(
    deletionConfig ? String(deletionConfig.capacity) : "8",
  )
  const [delIndexText, setDelIndexText] = useState(
    deletionConfig ? String(deletionConfig.deletionIndex) : "2",
  )
  const [delTargetText, setDelTargetText] = useState(
    deletionConfig ? String(deletionConfig.targetValue) : "30",
  )
  const [prevDelConfig, setPrevDelConfig] = useState(deletionConfig)
  if (
    deletionConfig &&
    (deletionConfig.capacity !== prevDelConfig?.capacity ||
      deletionConfig.deletionMode !== prevDelConfig?.deletionMode ||
      deletionConfig.deletionIndex !== prevDelConfig?.deletionIndex ||
      deletionConfig.targetValue !== prevDelConfig?.targetValue ||
      deletionConfig.shrinkPolicy !== prevDelConfig?.shrinkPolicy ||
      deletionConfig.positionPreset !== prevDelConfig?.positionPreset)
  ) {
    setPrevDelConfig(deletionConfig)
    setDelCapacityText(String(deletionConfig.capacity))
    setDelIndexText(String(deletionConfig.deletionIndex))
    setDelTargetText(String(deletionConfig.targetValue))
  }
  const [revCapacityText, setRevCapacityText] = useState(
    reversalConfig ? String(reversalConfig.capacity) : "8",
  )
  const [revStartText, setRevStartText] = useState(
    reversalConfig ? String(reversalConfig.rangeStart) : "0",
  )
  const [revEndText, setRevEndText] = useState(
    reversalConfig ? String(reversalConfig.rangeEnd) : "0",
  )
  const [prevRevConfig, setPrevRevConfig] = useState(reversalConfig)
  if (
    reversalConfig &&
    (reversalConfig.capacity !== prevRevConfig?.capacity ||
      reversalConfig.strategy !== prevRevConfig?.strategy ||
      reversalConfig.rangeKind !== prevRevConfig?.rangeKind ||
      reversalConfig.rangeStart !== prevRevConfig?.rangeStart ||
      reversalConfig.rangeEnd !== prevRevConfig?.rangeEnd)
  ) {
    setPrevRevConfig(reversalConfig)
    setRevCapacityText(String(reversalConfig.capacity))
    setRevStartText(String(reversalConfig.rangeStart))
    setRevEndText(String(reversalConfig.rangeEnd))
  }
  const [rotDistanceText, setRotDistanceText] = useState(
    rotationConfig ? String(rotationConfig.distance) : "3",
  )
  const [rotCapacityText, setRotCapacityText] = useState(
    rotationConfig ? String(rotationConfig.capacity) : "8",
  )
  const [prevRotConfig, setPrevRotConfig] = useState(rotationConfig)
  if (
    rotationConfig &&
    (rotationConfig.capacity !== prevRotConfig?.capacity ||
      rotationConfig.distance !== prevRotConfig?.distance ||
      rotationConfig.direction !== prevRotConfig?.direction ||
      rotationConfig.strategy !== prevRotConfig?.strategy)
  ) {
    setPrevRotConfig(rotationConfig)
    setRotDistanceText(String(rotationConfig.distance))
    setRotCapacityText(String(rotationConfig.capacity))
  }
  const [pfxLeftText, setPfxLeftText] = useState(
    prefixConfig ? String(prefixConfig.queryLeft) : "2",
  )
  const [pfxRightText, setPfxRightText] = useState(
    prefixConfig ? String(prefixConfig.queryRight) : "5",
  )
  const [pfxCapText, setPfxCapText] = useState(
    prefixConfig ? String(prefixConfig.capacity) : "8",
  )
  const [pfxFreqText, setPfxFreqText] = useState(
    prefixConfig ? String(prefixConfig.frequencyTarget) : "2",
  )
  const [pfxKText, setPfxKText] = useState(
    prefixConfig ? String(prefixConfig.targetK) : "3",
  )
  const [pfxMatrixText, setPfxMatrixText] = useState(
    prefixConfig ? prefixConfig.matrixText : "1 2 3; 4 5 6; 7 8 9",
  )
  const [prevPfxConfig, setPrevPfxConfig] = useState(prefixConfig)
  if (
    prefixConfig &&
    (prefixConfig.capacity !== prevPfxConfig?.capacity ||
      prefixConfig.queryLeft !== prevPfxConfig?.queryLeft ||
      prefixConfig.queryRight !== prevPfxConfig?.queryRight ||
      prefixConfig.frequencyTarget !== prevPfxConfig?.frequencyTarget ||
      prefixConfig.targetK !== prevPfxConfig?.targetK ||
      prefixConfig.matrixText !== prevPfxConfig?.matrixText ||
      prefixConfig.mode !== prevPfxConfig?.mode ||
      prefixConfig.representation !== prevPfxConfig?.representation)
  ) {
    setPrevPfxConfig(prefixConfig)
    setPfxLeftText(String(prefixConfig.queryLeft))
    setPfxRightText(String(prefixConfig.queryRight))
    setPfxCapText(String(prefixConfig.capacity))
    setPfxFreqText(String(prefixConfig.frequencyTarget))
    setPfxKText(String(prefixConfig.targetK))
    setPfxMatrixText(prefixConfig.matrixText)
  }
  const [sfxLeftText, setSfxLeftText] = useState(
    suffixConfig ? String(suffixConfig.queryLeft) : "2",
  )
  const [sfxRightText, setSfxRightText] = useState(
    suffixConfig ? String(suffixConfig.queryRight) : "5",
  )
  const [sfxCapText, setSfxCapText] = useState(
    suffixConfig ? String(suffixConfig.capacity) : "8",
  )
  const [sfxFreqText, setSfxFreqText] = useState(
    suffixConfig ? String(suffixConfig.frequencyTarget) : "2",
  )
  const [prevSfxConfig, setPrevSfxConfig] = useState(suffixConfig)
  if (
    suffixConfig &&
    (suffixConfig.capacity !== prevSfxConfig?.capacity ||
      suffixConfig.queryLeft !== prevSfxConfig?.queryLeft ||
      suffixConfig.queryRight !== prevSfxConfig?.queryRight ||
      suffixConfig.frequencyTarget !== prevSfxConfig?.frequencyTarget ||
      suffixConfig.mode !== prevSfxConfig?.mode ||
      suffixConfig.representation !== prevSfxConfig?.representation ||
      suffixConfig.equilibriumStrategy !== prevSfxConfig?.equilibriumStrategy ||
      suffixConfig.equilibriumTarget !== prevSfxConfig?.equilibriumTarget ||
      suffixConfig.productStrategy !== prevSfxConfig?.productStrategy)
  ) {
    setPrevSfxConfig(suffixConfig)
    setSfxLeftText(String(suffixConfig.queryLeft))
    setSfxRightText(String(suffixConfig.queryRight))
    setSfxCapText(String(suffixConfig.capacity))
    setSfxFreqText(String(suffixConfig.frequencyTarget))
  }
  const [diffMatrixText, setDiffMatrixText] = useState(
    differenceConfig ? differenceConfig.matrixText : "1 2 3; 4 5 6; 7 8 9",
  )
  const [prevDiffConfig, setPrevDiffConfig] = useState(differenceConfig)
  if (
    differenceConfig &&
    differenceConfig.matrixText !== prevDiffConfig?.matrixText
  ) {
    setPrevDiffConfig(differenceConfig)
    setDiffMatrixText(differenceConfig.matrixText)
  }
  const [preset, setPreset] = useState<InputPresetId>(
    supportedPresets[0] ?? "random",
  )
  const [arraySize, setArraySize] = useState(
    String(Math.max(2, values.length || 8)),
  )
  const [minVal, setMinVal] = useState("5")
  const [maxVal, setMaxVal] = useState("95")
  const [seedInput, setSeedInput] = useState(String(seed))
  const [validationError, setValidationError] = useState<string | null>(null)
  const [showCellsEditor, setShowCellsEditor] = useState(false)
  const [llVisitLimitText, setLlVisitLimitText] = useState(
    String(linkedListConfig?.visitLimit ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultVisitLimit),
  )
  const [prevLlVisitLimit, setPrevLlVisitLimit] = useState(
    linkedListConfig?.visitLimit,
  )
  if (
    linkedListConfig &&
    linkedListConfig.visitLimit !== prevLlVisitLimit
  ) {
    setPrevLlVisitLimit(linkedListConfig.visitLimit)
    setLlVisitLimitText(String(linkedListConfig.visitLimit))
  }
  const [llMultiAText, setLlMultiAText] = useState(
    linkedListMultiConfig ? linkedListMultiConfig.valuesA.join(", ") : "",
  )
  const [llMultiBText, setLlMultiBText] = useState(
    linkedListMultiConfig ? linkedListMultiConfig.valuesB.join(", ") : "",
  )
  const [llMultiSharedText, setLlMultiSharedText] = useState(
    linkedListMultiConfig ? linkedListMultiConfig.sharedSuffix.join(", ") : "",
  )
  const [llMultiNthText, setLlMultiNthText] = useState(
    linkedListMultiConfig ? String(linkedListMultiConfig.requestedN) : "2",
  )
  const [prevLlMultiKey, setPrevLlMultiKey] = useState(() =>
    linkedListMultiConfig
      ? `${linkedListMultiConfig.valuesA.join(",")}|${linkedListMultiConfig.valuesB.join(",")}|${linkedListMultiConfig.sharedSuffix.join(",")}|${linkedListMultiConfig.requestedN}`
      : "",
  )
  if (linkedListMultiConfig) {
    const nextMultiKey = `${linkedListMultiConfig.valuesA.join(",")}|${linkedListMultiConfig.valuesB.join(",")}|${linkedListMultiConfig.sharedSuffix.join(",")}|${linkedListMultiConfig.requestedN}`
    if (nextMultiKey !== prevLlMultiKey) {
      setPrevLlMultiKey(nextMultiKey)
      setLlMultiAText(linkedListMultiConfig.valuesA.join(", "))
      setLlMultiBText(linkedListMultiConfig.valuesB.join(", "))
      setLlMultiSharedText(linkedListMultiConfig.sharedSuffix.join(", "))
      setLlMultiNthText(String(linkedListMultiConfig.requestedN))
    }
  }

  const parseTargetInput = (raw: string): { ok: true; value: number } | { ok: false; error: string } => {
    const trimmed = raw.trim()
    if (!trimmed) {
      return { ok: false, error: `${targetLabel} cannot be empty.` }
    }
    const num = Number(trimmed)
    if (!Number.isFinite(num) || (integerOnly && !Number.isInteger(num))) {
      return {
        ok: false,
        error: `${targetLabel} must be ${integerOnly ? "an integer" : "a finite number"}.`,
      }
    }
    if (num < minValue || num > maxValue) {
      return {
        ok: false,
        error: `${targetLabel} must be between ${minValue} and ${maxValue}.`,
      }
    }
    return { ok: true, value: num }
  }

  const handleTargetChange = (nextRaw: string) => {
    setTargetText(nextRaw)
    const parsedTarget = parseTargetInput(nextRaw)
    if (!parsedTarget.ok) {
      setValidationError(parsedTarget.error)
      return
    }
    setValidationError(null)
    onTargetDraftChange?.(parsedTarget.value)
  }

  const handleTextChange = (nextText: string) => {
    setRawText(nextText)
    const parsed = parseNumericArrayText(nextText, {
      minLength,
      maxLength,
      minValue,
      maxValue,
      integerOnly,
    })
    if (!parsed.ok) {
      setValidationError(parsed.error)
      return
    }
    if (maxRange !== undefined) {
      const rc = validateCountingRange(parsed.values, maxRange)
      if (!rc.ok) {
        setValidationError(rc.message)
        return
      }
    }
    setValidationError(null)
    onDraftChange(parsed.values, Number(seedInput) || seed)
  }

  const applyPreset = (targetPreset: InputPresetId, nextSeedValue?: number) => {
    const safeSeed = Number.isInteger(nextSeedValue)
      ? (nextSeedValue as number)
      : Number(seedInput) || 1337
    const safeLen = Math.max(
      minLength,
      Math.min(maxLength, Number(arraySize) || values.length || 8),
    )
    const minN = Math.max(-999, Math.min(998, Number(minVal) || 5))
    const maxN = Math.max(minN + 1, Math.min(999, Number(maxVal) || 95))

    const generated = generatePresetArray({
      preset: targetPreset,
      length: safeLen,
      minValue: minN,
      maxValue: maxN,
      seed: safeSeed,
    })

    setValidationError(null)
    setSeedInput(String(safeSeed))
    setRawText(generated.join(", "))
    onDraftChange(generated, safeSeed)
    onPresetGenerated?.(targetPreset, generated)
  }

  const handleRestoreDefault = () => {
    setValidationError(null)
    setRawText(defaultValues.join(", "))
    onDraftChange([...defaultValues], seed)
    if (defaultTargetValue !== undefined) {
      setTargetText(String(defaultTargetValue))
      onTargetDraftChange?.(defaultTargetValue)
    }
    if (linkedListMultiConfig && onChangeLinkedListMultiConfig) {
      if (linkedListMultiConfig.algorithmKind === "merge-sorted-linked-lists") {
        setLlMultiAText("1, 3, 5")
        setLlMultiBText("2, 4, 6")
        onChangeLinkedListMultiConfig({
          kind: "singly",
          valuesA: [1, 3, 5],
          valuesB: [2, 4, 6],
          sharedSuffix: [],
          requestedN: 1,
        })
      } else if (linkedListMultiConfig.algorithmKind === "remove-nth-node-from-end") {
        setLlMultiNthText("2")
        onChangeLinkedListMultiConfig({
          ...linkedListMultiConfig,
          kind: "singly",
          requestedN: 2,
        })
      } else {
        setLlMultiAText("4, 1")
        setLlMultiBText("5, 6, 1")
        setLlMultiSharedText("8, 9")
        onChangeLinkedListMultiConfig({
          kind: "singly",
          valuesA: [4, 1],
          valuesB: [5, 6, 1],
          sharedSuffix: [8, 9],
          requestedN: 1,
        })
      }
    }
  }

  const handleClear = () => {
    setRawText("")
    if (linkedListMultiConfig && onChangeLinkedListMultiConfig) {
      setValidationError(null)
      setLlMultiAText("")
      setLlMultiBText("")
      setLlMultiSharedText("")
      onChangeLinkedListMultiConfig({
        ...linkedListMultiConfig,
        valuesA: [],
        valuesB: [],
        sharedSuffix: [],
      })
    }
    if (minLength === 0) {
      setValidationError(null)
      onDraftChange([], Number(seedInput) || seed)
    } else {
      setValidationError(`Enter between ${minLength} and ${maxLength} numbers.`)
    }
  }

  const handleAddElement = () => {
    if (values.length >= maxLength) return
    const next = [
      ...values,
      Math.round((Number(minVal) + Number(maxVal)) / 2) || 40,
    ]
    setValidationError(null)
    setRawText(next.join(", "))
    onDraftChange(next, Number(seedInput) || seed)
  }

  const handleRemoveElement = (idx: number) => {
    if (values.length <= minLength) {
      setValidationError(`At least ${minLength} elements are required.`)
      return
    }
    const next = values.filter((_, i) => i !== idx)
    setValidationError(null)
    setRawText(next.join(", "))
    onDraftChange(next, Number(seedInput) || seed)
  }

  const handleMoveElement = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta
    if (targetIdx < 0 || targetIdx >= values.length) return
    const next = [...values]
    const tmp = next[idx]!
    next[idx] = next[targetIdx]!
    next[targetIdx] = tmp
    setValidationError(null)
    setRawText(next.join(", "))
    onDraftChange(next, Number(seedInput) || seed)
  }

  const handleEditCell = (idx: number, rawCell: string) => {
    const trimmed = rawCell.trim()
    if (!trimmed) return
    const n = Number(trimmed)
    if (
      !Number.isFinite(n) ||
      n < minValue ||
      n > maxValue ||
      (integerOnly && !Number.isInteger(n))
    ) {
      setValidationError(
        `Cell [${idx}] must be ${integerOnly ? "an integer" : "a finite number"} in [${minValue}, ${maxValue}].`,
      )
      return
    }
    const next = [...values]
    next[idx] = n
    if (maxRange !== undefined) {
      const rc = validateCountingRange(next, maxRange)
      if (!rc.ok) {
        setValidationError(rc.message)
        return
      }
    }
    setValidationError(null)
    setRawText(next.join(", "))
    onDraftChange(next, Number(seedInput) || seed)
  }

  const handleSubmit = () => {
    const parsed = parseNumericArrayText(rawText, {
      minLength,
      maxLength,
      minValue,
      maxValue,
      integerOnly,
    })
    if (!parsed.ok) {
      setValidationError(parsed.error)
      return
    }
    if (maxRange !== undefined) {
      const rc = validateCountingRange(parsed.values, maxRange)
      if (!rc.ok) {
        setValidationError(rc.message)
        return
      }
    }
    let resolvedTarget: number | undefined
    if (targetValue !== undefined) {
      const parsedTarget = parseTargetInput(targetText)
      if (!parsedTarget.ok) {
        setValidationError(parsedTarget.error)
        return
      }
      resolvedTarget = parsedTarget.value
    }
    if (strideValue !== undefined) {
      const sNum = Number(strideText.trim())
      if (
        !strideText.trim() ||
        !Number.isFinite(sNum) ||
        !Number.isInteger(sNum) ||
        sNum < minStride ||
        sNum > maxStride
      ) {
        setValidationError(
          `Stride must be an integer between ${minStride} and ${maxStride}.`,
        )
        return
      }
    }
    if (insertionConfig !== undefined) {
      const capNum = Number(insCapacityText.trim())
      const idxNum = Number(insIndexText.trim())
      const valNum = Number(insValueText.trim())
      if (
        !insCapacityText.trim() ||
        !Number.isFinite(capNum) ||
        !Number.isInteger(capNum) ||
        capNum < parsed.values.length ||
        capNum > insertionConfig.maxCapacity
      ) {
        setValidationError(
          `Capacity must be an integer between ${parsed.values.length} and ${insertionConfig.maxCapacity}.`,
        )
        return
      }
      if (
        !insIndexText.trim() ||
        !Number.isFinite(idxNum) ||
        !Number.isInteger(idxNum) ||
        idxNum < 0 ||
        idxNum > parsed.values.length
      ) {
        setValidationError(
          `Insertion index must be an integer between 0 and ${parsed.values.length}.`,
        )
        return
      }
      if (
        !insValueText.trim() ||
        !Number.isFinite(valNum) ||
        !Number.isInteger(valNum) ||
        valNum < minValue ||
        valNum > maxValue
      ) {
        setValidationError(
          `Insert value must be an integer between ${minValue} and ${maxValue}.`,
        )
        return
      }
    }
    if (deletionConfig !== undefined) {
      const capNum = Number(delCapacityText.trim())
      if (
        !delCapacityText.trim() ||
        !Number.isFinite(capNum) ||
        !Number.isInteger(capNum) ||
        capNum < parsed.values.length ||
        capNum > deletionConfig.maxCapacity
      ) {
        setValidationError(
          `Capacity must be an integer between ${parsed.values.length} and ${deletionConfig.maxCapacity}.`,
        )
        return
      }
      if (deletionConfig.deletionMode === "index") {
        if (parsed.values.length === 0) {
          setValidationError(
            "Indexed deletion requires a non-empty array; switch to First occurrence or All occurrences.",
          )
          return
        }
        const idxNum = Number(delIndexText.trim())
        if (
          !delIndexText.trim() ||
          !Number.isFinite(idxNum) ||
          !Number.isInteger(idxNum) ||
          idxNum < 0 ||
          idxNum >= parsed.values.length
        ) {
          setValidationError(
            `Deletion index must be an integer between 0 and ${parsed.values.length - 1}.`,
          )
          return
        }
      } else {
        const tNum = Number(delTargetText.trim())
        if (
          !delTargetText.trim() ||
          !Number.isFinite(tNum) ||
          !Number.isInteger(tNum) ||
          tNum < minValue ||
          tNum > maxValue
        ) {
          setValidationError(
            `Target value must be an integer between ${minValue} and ${maxValue}.`,
          )
          return
        }
      }
    }
    if (rotationConfig !== undefined) {
      const capNum = Number(rotCapacityText.trim())
      if (
        !rotCapacityText.trim() ||
        !Number.isFinite(capNum) ||
        !Number.isInteger(capNum) ||
        capNum < parsed.values.length ||
        capNum > rotationConfig.maxCapacity
      ) {
        setValidationError(
          `Capacity must be an integer between ${parsed.values.length} and ${rotationConfig.maxCapacity}.`,
        )
        return
      }
      const distNum = Number(rotDistanceText.trim())
      if (
        !rotDistanceText.trim() ||
        !Number.isFinite(distNum) ||
        !Number.isInteger(distNum) ||
        distNum < rotationConfig.minDistance ||
        distNum > rotationConfig.maxDistance
      ) {
        setValidationError(
          `Rotation distance must be an integer between ${rotationConfig.minDistance} and ${rotationConfig.maxDistance}.`,
        )
        return
      }
    }
    if (prefixConfig !== undefined) {
      const capNum = Number(pfxCapText.trim())
      if (
        !pfxCapText.trim() ||
        !Number.isInteger(capNum) ||
        capNum < parsed.values.length ||
        capNum > prefixConfig.maxCapacity
      ) {
        setValidationError(
          `Capacity must be an integer between ${parsed.values.length} and ${prefixConfig.maxCapacity}.`,
        )
        return
      }
      if (
        prefixConfig.mode === "range-query" ||
        prefixConfig.mode === "range-average" ||
        prefixConfig.mode === "frequency-prefix"
      ) {
        if (parsed.values.length === 0) {
          setValidationError("Empty array cannot execute a nonempty range query.")
          return
        }
        const lNum = Number(pfxLeftText.trim())
        const rNum = Number(pfxRightText.trim())
        if (
          !pfxLeftText.trim() ||
          !pfxRightText.trim() ||
          !Number.isInteger(lNum) ||
          !Number.isInteger(rNum) ||
          lNum < 0 ||
          rNum >= parsed.values.length ||
          lNum > rNum
        ) {
          setValidationError(
            `Query range [L, R] must satisfy 0 <= L <= R < ${parsed.values.length}.`,
          )
          return
        }
      }
      if (prefixConfig.mode === "matrix-prefix") {
        const matRes = parsePrefixMatrixText(pfxMatrixText)
        if (!matRes.ok) {
          setValidationError(matRes.error)
          return
        }
        if (matRes.matrix.length > 0 && matRes.matrix[0]!.length > 0) {
          const rows = matRes.matrix.length
          const cols = matRes.matrix[0]!.length
          if (
            prefixConfig.rectTop < 0 ||
            prefixConfig.rectBottom >= rows ||
            prefixConfig.rectTop > prefixConfig.rectBottom ||
            prefixConfig.rectLeft < 0 ||
            prefixConfig.rectRight >= cols ||
            prefixConfig.rectLeft > prefixConfig.rectRight
          ) {
            setValidationError(
              `Rectangle coordinates must satisfy 0 <= top <= bottom < ${rows} and 0 <= left <= right < ${cols}.`,
            )
            return
          }
        }
      }
    }
    if (suffixConfig !== undefined) {
      const capNum = Number(sfxCapText.trim())
      if (
        !sfxCapText.trim() ||
        !Number.isInteger(capNum) ||
        capNum < parsed.values.length ||
        capNum > suffixConfig.maxCapacity
      ) {
        setValidationError(
          `Capacity must be an integer between ${parsed.values.length} and ${suffixConfig.maxCapacity}.`,
        )
        return
      }
      if (
        suffixConfig.mode === "range-query" ||
        suffixConfig.mode === "suffix-average" ||
        suffixConfig.mode === "frequency-suffix"
      ) {
        if (parsed.values.length === 0) {
          setValidationError("Empty array cannot execute a nonempty range query.")
          return
        }
        const lNum = Number(sfxLeftText.trim())
        const rNum = Number(sfxRightText.trim())
        if (
          !sfxLeftText.trim() ||
          !sfxRightText.trim() ||
          !Number.isInteger(lNum) ||
          !Number.isInteger(rNum) ||
          lNum < 0 ||
          rNum >= parsed.values.length ||
          lNum > rNum
        ) {
          setValidationError(
            `Query range [L, R] must satisfy 0 <= L <= R < ${parsed.values.length}.`,
          )
          return
        }
      }
    }
    let resolvedJumpSize: number | undefined
    if (jumpStrategy === "custom") {
      const rawStep = jumpText.trim()
      const nStep = Number(rawStep)
      const check = resolveJumpSize(
        parsed.values.length,
        "custom",
        rawStep === "" ? undefined : nStep,
      )
      if (!check.ok) {
        setValidationError(check.error ?? "Invalid custom jump size.")
        return
      }
      resolvedJumpSize = check.jumpSize ?? undefined
    }
    setValidationError(null)
    onGenerateTrace(
      parsed.values,
      Number(seedInput) || seed,
      resolvedTarget,
      resolvedJumpSize,
    )
  }

  const presetOptions = INPUT_PRESET_DEFINITIONS.filter((item) =>
    supportedPresets.includes(item.id),
  )

  const selectedVariantLabel =
    variants?.find((v) => v.id === selectedVariant)?.label ?? selectedVariant
  const selectedPresetLabel =
    presetOptions.find((p) => p.id === preset)?.label ?? preset
  const selectedImplLabel =
    implementationOptions?.find((opt) => opt.value === implementation)?.label ??
    implementation
  const unsortedViolation = requireSorted
    ? findFirstUnsortedViolation(values)
    : null
  const customJumpCheck =
    jumpStrategy === "custom"
      ? resolveJumpSize(
          values.length,
          "custom",
          jumpText.trim() === "" ? undefined : Number(jumpText.trim()),
        )
      : { ok: true, jumpSize: derivedJumpSize }
  const unsupportedRecursiveCombo = Boolean(
    requireSorted &&
      implementation === "recursive" &&
      !isSupportedBinarySearchCombination(
        normalizeBinarySearchMode(selectedVariant),
        implementation,
      ),
  )
  const emptyIndexedDeletion = Boolean(
    deletionConfig &&
      deletionConfig.deletionMode === "index" &&
      values.length === 0,
  )
  const emptyPartialReversal = Boolean(
    reversalConfig &&
      reversalConfig.rangeKind === "partial" &&
      values.length === 0,
  )
  const invalidPartialReversal = Boolean(
    reversalConfig &&
      reversalConfig.rangeKind === "partial" &&
      values.length > 0 &&
      (reversalConfig.rangeStart < 0 ||
        reversalConfig.rangeEnd < 0 ||
        reversalConfig.rangeStart >= values.length ||
        reversalConfig.rangeEnd >= values.length ||
        reversalConfig.rangeStart > reversalConfig.rangeEnd),
  )
  const rotationPreview =
    rotationConfig !== undefined
      ? normalizeRotationParameters({
          length: values.length,
          distance: rotationConfig.distance,
          direction: rotationConfig.direction,
        })
      : null
  const invalidRotationConfig = Boolean(
    rotationConfig &&
      (!rotDistanceText.trim() ||
        !Number.isInteger(Number(rotDistanceText.trim())) ||
        Number(rotDistanceText.trim()) < rotationConfig.minDistance ||
        Number(rotDistanceText.trim()) > rotationConfig.maxDistance ||
        !rotCapacityText.trim() ||
        !Number.isInteger(Number(rotCapacityText.trim())) ||
        Number(rotCapacityText.trim()) < values.length ||
        Number(rotCapacityText.trim()) > rotationConfig.maxCapacity),
  )
  const invalidPrefixConfig = Boolean(
    prefixConfig &&
      (!pfxCapText.trim() ||
        !Number.isInteger(Number(pfxCapText.trim())) ||
        Number(pfxCapText.trim()) < values.length ||
        Number(pfxCapText.trim()) > prefixConfig.maxCapacity ||
        ((prefixConfig.mode === "range-query" ||
          prefixConfig.mode === "range-average" ||
          prefixConfig.mode === "frequency-prefix") &&
          (values.length === 0 ||
            !pfxLeftText.trim() ||
            !pfxRightText.trim() ||
            !Number.isInteger(Number(pfxLeftText.trim())) ||
            !Number.isInteger(Number(pfxRightText.trim())) ||
            Number(pfxLeftText.trim()) < 0 ||
            Number(pfxRightText.trim()) >= values.length ||
            Number(pfxLeftText.trim()) > Number(pfxRightText.trim()))) ||
        (prefixConfig.mode === "matrix-prefix" &&
          !parsePrefixMatrixText(pfxMatrixText).ok)),
  )
  const invalidSuffixConfig = Boolean(
    suffixConfig &&
      (!sfxCapText.trim() ||
        !Number.isInteger(Number(sfxCapText.trim())) ||
        Number(sfxCapText.trim()) < values.length ||
        Number(sfxCapText.trim()) > suffixConfig.maxCapacity ||
        ((suffixConfig.mode === "range-query" ||
          suffixConfig.mode === "suffix-average" ||
          suffixConfig.mode === "frequency-suffix") &&
          (values.length === 0 ||
            !sfxLeftText.trim() ||
            !sfxRightText.trim() ||
            !Number.isInteger(Number(sfxLeftText.trim())) ||
            !Number.isInteger(Number(sfxRightText.trim())) ||
            Number(sfxLeftText.trim()) < 0 ||
            Number(sfxRightText.trim()) >= values.length ||
            Number(sfxLeftText.trim()) > Number(sfxRightText.trim())))),
  )

  const handleSortAscendingClick = () => {
    const sorted = sortValuesAscending(values)
    setValidationError(null)
    setRawText(sorted.join(", "))
    if (onSortInput) {
      onSortInput(sorted)
    } else {
      onDraftChange(sorted, Number(seedInput) || seed)
    }
  }

  const content = (
    <div
      className={embedded ? undefined : "rabit-algo-surface"}
      style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}
    >
      <div className="rabit-algo-header-bar">
        {!embedded && (
          <div>
            <span className="rabit-algo-kicker">Input configuration</span>
            <p
              style={{
                margin: "0.15rem 0 0",
                fontSize: "0.82rem",
                color: "var(--text-secondary)",
              }}
            >
              Editing input or switching variants pauses playback and generates a fresh deterministic trace.
            </p>
          </div>
        )}
        <div className="rabit-algo-row rabit-algo-input-tools">
          <Button
            size="sm"
            variant={showCellsEditor ? "outline" : "ghost"}
            onClick={() => setShowCellsEditor((v) => !v)}
          >
            {showCellsEditor ? "Hide cells" : "Edit cells"}
          </Button>
          <Button size="sm" variant="ghost" onClick={handleRestoreDefault}>
            Restore default
          </Button>
          <Button size="sm" variant="ghost" onClick={handleClear}>
            Clear
          </Button>
          {secondaryActions && secondaryActions.length > 0 && (
            <DropdownMenu
              align="end"
              header="Actions"
              actions={[...secondaryActions]}
              trigger={
                <IconButton label="Additional actions" tooltip="More actions">
                  <Icon name="more-vertical" size={16} />
                </IconButton>
              }
            />
          )}
        </div>
      </div>

      <div className="rabit-algo-input-top">
        {!(
          linkedListMultiConfig &&
          (linkedListMultiConfig.algorithmKind === "merge-sorted-linked-lists" ||
            linkedListMultiConfig.algorithmKind === "intersection-of-linked-lists")
        ) && (
          <div className="rabit-algo-input-field rabit-algo-input-field--grow">
            <span className="rabit-algo-input-field-label" aria-hidden="true">
              {linkedListMultiConfig?.algorithmKind === "remove-nth-node-from-end"
                ? "Node values"
                : "Array values"}
            </span>
            <Input
              aria-label="Array values input"
              value={rawText}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="5, 1, 4, 2, 8"
            />
          </div>
        )}

        {variants && variants.length > 0 && selectedVariant && onChangeVariant && (
          <div className="rabit-algo-input-field">
            <span className="rabit-algo-input-field-label" aria-hidden="true">
              {variantLabel}
            </span>
            <SelectField
              label={variantLabel}
              value={selectedVariant}
              valueLabel={selectedVariantLabel}
              onValueChange={onChangeVariant}
              options={variants.map((v) => ({
                value: v.id,
                label: v.label,
              }))}
            />
          </div>
        )}

        {implementationOptions &&
          implementation &&
          onChangeImplementation && (
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Implementation
              </span>
              <SelectField
                label="Implementation"
                value={implementation}
                valueLabel={selectedImplLabel}
                onValueChange={(next) =>
                  onChangeImplementation(next as BinarySearchImplementation)
                }
                options={[...implementationOptions]}
              />
            </div>
          )}

        {directionOptions &&
          direction &&
          onChangeDirection && (
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Direction
              </span>
              <SelectField
                label="Traversal direction"
                value={direction}
                valueLabel={
                  directionOptions.find((d) => d.value === direction)?.label ??
                  direction
                }
                onValueChange={onChangeDirection}
                options={[...directionOptions]}
              />
            </div>
          )}

        {strideValue !== undefined && onChangeStride && (
          <label className="rabit-algo-input-field rabit-algo-input-field--target">
            <span className="rabit-algo-input-field-label">Stride</span>
            <Input
              type="number"
              aria-label="Traversal stride"
              min={minStride}
              max={maxStride}
              step={1}
              value={strideText}
              onChange={(e) => {
                const raw = e.target.value
                setStrideText(raw)
                const trimmed = raw.trim()
                const parsed = Number(trimmed)
                if (
                  !trimmed ||
                  !Number.isFinite(parsed) ||
                  !Number.isInteger(parsed) ||
                  parsed < minStride ||
                  parsed > maxStride
                ) {
                  setValidationError(
                    `Stride must be an integer between ${minStride} and ${maxStride}.`,
                  )
                } else {
                  setValidationError(null)
                  onChangeStride(parsed)
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSubmit()
              }}
              placeholder="1"
            />
          </label>
        )}

        {linkedListConfig && onChangeLinkedListConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                List type
              </span>
              <SelectField
                label="Linked list type"
                value={linkedListConfig.kind}
                valueLabel={
                  LINKED_LIST_KINDS.find((k) => k.id === linkedListConfig.kind)
                    ?.label ?? linkedListConfig.kind
                }
                onValueChange={(nextKindRaw) => {
                  const nextKind = nextKindRaw as LinkedListKind
                  const nextDir = linkedListSupportsPrev(nextKind)
                    ? linkedListConfig.direction
                    : "forward"
                  setValidationError(null)
                  onChangeLinkedListConfig({
                    kind: nextKind,
                    direction: nextDir,
                    visitLimit: linkedListConfig.visitLimit,
                  })
                }}
                options={LINKED_LIST_KINDS.map((k) => ({
                  value: k.id,
                  label: k.label,
                }))}
              />
            </div>

            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Direction
              </span>
              <SelectField
                label="Linked list traversal direction"
                value={linkedListConfig.direction}
                valueLabel={
                  linkedListConfig.direction === "backward"
                    ? "Backward (tail → prev)"
                    : "Forward (head → next)"
                }
                onValueChange={(nextDirRaw) => {
                  const nextDir = nextDirRaw === "backward" ? "backward" : "forward"
                  if (
                    nextDir === "backward" &&
                    !linkedListSupportsPrev(linkedListConfig.kind)
                  ) {
                    setValidationError(
                      `Backward traversal requires prev pointers and is unsupported on "${linkedListConfig.kind}" lists.`,
                    )
                    return
                  }
                  setValidationError(null)
                  onChangeLinkedListConfig({
                    kind: linkedListConfig.kind,
                    direction: nextDir,
                    visitLimit: linkedListConfig.visitLimit,
                  })
                }}
                options={[
                  { value: "forward", label: "Forward (head → next)" },
                  {
                    value: "backward",
                    label: linkedListSupportsPrev(linkedListConfig.kind)
                      ? "Backward (tail → prev)"
                      : "Backward (requires doubly)",
                  },
                ]}
              />
            </div>

            {linkedListConfig.operation === "bounded" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">
                  Visit limit (k)
                </span>
                <Input
                  type="number"
                  aria-label="Bounded visit limit k"
                  min={LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit}
                  max={LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit}
                  step={1}
                  value={llVisitLimitText}
                  onChange={(e) => {
                    const raw = e.target.value
                    setLlVisitLimitText(raw)
                    const parsed = Number(raw.trim())
                    if (
                      !raw.trim() ||
                      !Number.isFinite(parsed) ||
                      !Number.isInteger(parsed) ||
                      parsed < LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit ||
                      parsed > LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit
                    ) {
                      setValidationError(
                        `Visit limit k must be an integer between ${LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit} and ${LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit}.`,
                      )
                    } else {
                      setValidationError(null)
                      onChangeLinkedListConfig({
                        kind: linkedListConfig.kind,
                        direction: linkedListConfig.direction,
                        visitLimit: parsed,
                      })
                    }
                  }}
                />
              </label>
            )}
          </>
        )}

        {linkedListMutationConfig && onChangeLinkedListMutationConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                List type
              </span>
              <SelectField
                label="Linked list type"
                value={linkedListMutationConfig.kind}
                valueLabel={
                  LINKED_LIST_KINDS.find((k) => k.id === linkedListMutationConfig.kind)
                    ?.label ?? linkedListMutationConfig.kind
                }
                onValueChange={(nextKindRaw) => {
                  const nextKind = nextKindRaw as LinkedListKind
                  setValidationError(null)
                  onChangeLinkedListMutationConfig({
                    kind: nextKind,
                    insertValue: linkedListMutationConfig.insertValue,
                    insertIndex: linkedListMutationConfig.insertIndex,
                    deleteIndex: linkedListMutationConfig.deleteIndex,
                    target: linkedListMutationConfig.target,
                    selectedNodeId: linkedListMutationConfig.selectedNodeId,
                    sublistStart: linkedListMutationConfig.sublistStart,
                    sublistEnd: linkedListMutationConfig.sublistEnd,
                  })
                }}
                options={LINKED_LIST_KINDS.map((k) => ({
                  value: k.id,
                  label: k.label,
                }))}
              />
            </div>

            {linkedListMutationConfig.algorithmKind === "insertion" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">
                  New node value
                </span>
                <Input
                  type="number"
                  aria-label="New node value"
                  min={LINKED_LIST_TRAVERSAL_LIMITS.minValue}
                  max={LINKED_LIST_TRAVERSAL_LIMITS.maxValue}
                  step={1}
                  value={String(linkedListMutationConfig.insertValue ?? 25)}
                  onChange={(e) => {
                    const parsed = Number(e.target.value.trim())
                    if (
                      e.target.value.trim() &&
                      Number.isFinite(parsed) &&
                      Number.isInteger(parsed)
                    ) {
                      setValidationError(null)
                      onChangeLinkedListMutationConfig({
                        kind: linkedListMutationConfig.kind,
                        insertValue: parsed,
                        insertIndex: linkedListMutationConfig.insertIndex,
                        selectedNodeId: linkedListMutationConfig.selectedNodeId,
                        target: linkedListMutationConfig.target,
                      })
                    }
                  }}
                />
              </label>
            )}

            {((linkedListMutationConfig.algorithmKind === "insertion" &&
              linkedListMutationConfig.operation === "index") ||
              (linkedListMutationConfig.algorithmKind === "deletion" &&
                linkedListMutationConfig.operation === "index")) && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">
                  {linkedListMutationConfig.algorithmKind === "insertion"
                    ? "Insertion index (0..n)"
                    : "Deletion index (0..n-1)"}
                </span>
                <Input
                  type="number"
                  aria-label="Operation index"
                  min={0}
                  max={
                    linkedListMutationConfig.algorithmKind === "insertion"
                      ? values.length
                      : Math.max(0, values.length - 1)
                  }
                  step={1}
                  value={String(
                    linkedListMutationConfig.algorithmKind === "insertion"
                      ? (linkedListMutationConfig.insertIndex ?? 0)
                      : (linkedListMutationConfig.deleteIndex ?? 0),
                  )}
                  onChange={(e) => {
                    const parsed = Number(e.target.value.trim())
                    if (e.target.value.trim() && Number.isInteger(parsed)) {
                      setValidationError(null)
                      onChangeLinkedListMutationConfig({
                        kind: linkedListMutationConfig.kind,
                        insertValue: linkedListMutationConfig.insertValue,
                        insertIndex:
                          linkedListMutationConfig.algorithmKind === "insertion"
                            ? parsed
                            : linkedListMutationConfig.insertIndex,
                        deleteIndex:
                          linkedListMutationConfig.algorithmKind === "deletion"
                            ? parsed
                            : linkedListMutationConfig.deleteIndex,
                        selectedNodeId: linkedListMutationConfig.selectedNodeId,
                        target: linkedListMutationConfig.target,
                      })
                    }
                  }}
                />
              </label>
            )}

            {((linkedListMutationConfig.algorithmKind === "insertion" &&
              (linkedListMutationConfig.operation === "before-node" ||
                linkedListMutationConfig.operation === "after-node")) ||
              (linkedListMutationConfig.algorithmKind === "deletion" &&
                linkedListMutationConfig.operation === "selected-node")) && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Target node
                </span>
                <SelectField
                  label="Target node identity"
                  value={linkedListMutationConfig.selectedNodeId ?? (values.length > 0 ? "N1" : "")}
                  valueLabel={
                    linkedListMutationConfig.selectedNodeId ?? (values.length > 0 ? "N1" : "None")
                  }
                  onValueChange={(nextNodeId) => {
                    onChangeLinkedListMutationConfig({
                      kind: linkedListMutationConfig.kind,
                      insertValue: linkedListMutationConfig.insertValue,
                      insertIndex: linkedListMutationConfig.insertIndex,
                      deleteIndex: linkedListMutationConfig.deleteIndex,
                      selectedNodeId: nextNodeId,
                      target: linkedListMutationConfig.target,
                    })
                  }}
                  options={values.map((v, idx) => ({
                    value: `N${idx + 1}`,
                    label: `N${idx + 1} (${v})`,
                  }))}
                />
              </div>
            )}

            {linkedListMutationConfig.algorithmKind === "reversal" &&
              linkedListMutationConfig.operation === "sublist" && (
                <>
                  <label className="rabit-algo-input-field rabit-algo-input-field--target">
                    <span className="rabit-algo-input-field-label">
                      Sublist start [start, end)
                    </span>
                    <Input
                      type="number"
                      aria-label="Sublist start"
                      min={0}
                      max={values.length}
                      step={1}
                      value={String(linkedListMutationConfig.sublistStart ?? 0)}
                      onChange={(e) => {
                        const parsed = Number(e.target.value.trim())
                        if (e.target.value.trim() && Number.isInteger(parsed)) {
                          onChangeLinkedListMutationConfig({
                            kind: linkedListMutationConfig.kind,
                            sublistStart: parsed,
                            sublistEnd: linkedListMutationConfig.sublistEnd ?? values.length,
                          })
                        }
                      }}
                    />
                  </label>
                  <label className="rabit-algo-input-field rabit-algo-input-field--target">
                    <span className="rabit-algo-input-field-label">
                      Sublist end [start, end)
                    </span>
                    <Input
                      type="number"
                      aria-label="Sublist end"
                      min={0}
                      max={values.length}
                      step={1}
                      value={String(linkedListMutationConfig.sublistEnd ?? values.length)}
                      onChange={(e) => {
                        const parsed = Number(e.target.value.trim())
                        if (e.target.value.trim() && Number.isInteger(parsed)) {
                          onChangeLinkedListMutationConfig({
                            kind: linkedListMutationConfig.kind,
                            sublistStart: linkedListMutationConfig.sublistStart ?? 0,
                            sublistEnd: parsed,
                          })
                        }
                      }}
                    />
                  </label>
                </>
              )}
          </>
        )}

        {linkedListPointerConfig && onChangeLinkedListPointerConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                List type
              </span>
              <SelectField
                label="Linked list topology"
                value={linkedListPointerConfig.kind}
                valueLabel={
                  LINKED_LIST_KINDS.find((k) => k.id === linkedListPointerConfig.kind)
                    ?.label ?? linkedListPointerConfig.kind
                }
                onValueChange={(nextKindRaw) => {
                  const nextKind = nextKindRaw as LinkedListKind
                  const isCirc =
                    nextKind === "circular-singly" ||
                    nextKind === "circular-doubly"
                  setValidationError(null)
                  onChangeLinkedListPointerConfig({
                    kind: nextKind,
                    policy: linkedListPointerConfig.policy,
                    analysisMode: linkedListPointerConfig.analysisMode,
                    cycleEnabled:
                      isCirc
                        ? true
                        : linkedListPointerConfig.algorithmKind === "find-middle-node"
                          ? false
                          : linkedListPointerConfig.cycleEnabled,
                    cycleEntryIndex: isCirc
                      ? 0
                      : linkedListPointerConfig.cycleEntryIndex,
                  })
                }}
                options={LINKED_LIST_KINDS.map((k) => ({
                  value: k.id,
                  label: k.label,
                }))}
              />
            </div>

            {linkedListPointerConfig.algorithmKind === "find-middle-node" && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Even-length policy
                </span>
                <SelectField
                  label="Even-length middle policy"
                  value={linkedListPointerConfig.policy}
                  valueLabel={
                    FIND_MIDDLE_NODE_POLICIES.find(
                      (p) => p.id === linkedListPointerConfig.policy,
                    )?.label ?? linkedListPointerConfig.policy
                  }
                  onValueChange={(nextPolRaw) => {
                    setValidationError(null)
                    onChangeLinkedListPointerConfig({
                      ...linkedListPointerConfig,
                      policy: nextPolRaw as FindMiddleNodePolicy,
                    })
                  }}
                  options={FIND_MIDDLE_NODE_POLICIES.map((p) => ({
                    value: p.id,
                    label: p.label,
                  }))}
                />
              </div>
            )}

            {linkedListPointerConfig.algorithmKind === "cycle-detection" && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Analysis mode
                </span>
                <SelectField
                  label="Cycle analysis depth"
                  value={linkedListPointerConfig.analysisMode}
                  valueLabel={
                    CYCLE_DETECTION_ANALYSIS_MODES.find(
                      (m) => m.id === linkedListPointerConfig.analysisMode,
                    )?.label ?? linkedListPointerConfig.analysisMode
                  }
                  onValueChange={(nextModeRaw) => {
                    setValidationError(null)
                    onChangeLinkedListPointerConfig({
                      ...linkedListPointerConfig,
                      analysisMode: nextModeRaw as CycleDetectionAnalysisMode,
                    })
                  }}
                  options={CYCLE_DETECTION_ANALYSIS_MODES.map((m) => ({
                    value: m.id,
                    label: m.label,
                  }))}
                />
              </div>
            )}

            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Cycle closing edge
              </span>
              <div className="rabit-algo-row">
                <Button
                  size="xs"
                  variant={linkedListPointerConfig.cycleEnabled ? "primary" : "outline"}
                  disabled={values.length === 0}
                  data-testid="ll-cycle-toggle-btn"
                  onClick={() => {
                    if (values.length === 0) return
                    const nextEnabled = !linkedListPointerConfig.cycleEnabled
                    const nextKind =
                      !nextEnabled &&
                      (linkedListPointerConfig.kind === "circular-singly" ||
                        linkedListPointerConfig.kind === "circular-doubly")
                        ? linkedListPointerConfig.kind === "circular-doubly"
                          ? "doubly"
                          : "singly"
                        : linkedListPointerConfig.kind
                    setValidationError(null)
                    onChangeLinkedListPointerConfig({
                      ...linkedListPointerConfig,
                      kind: nextKind,
                      cycleEnabled: nextEnabled,
                      cycleEntryIndex: nextEnabled
                        ? Math.min(
                            values.length - 1,
                            Math.max(0, linkedListPointerConfig.cycleEntryIndex ?? 0),
                          )
                        : null,
                    })
                  }}
                >
                  {values.length === 0
                    ? "Unavailable (n = 0)"
                    : linkedListPointerConfig.cycleEnabled
                      ? "Clear cycle"
                      : "Enable cycle"}
                </Button>
              </div>
            </div>

            {linkedListPointerConfig.cycleEnabled && values.length > 0 && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Cycle entry node
                </span>
                <SelectField
                  label="Cycle entry index"
                  value={String(
                    Math.min(
                      values.length - 1,
                      Math.max(0, linkedListPointerConfig.cycleEntryIndex ?? 0),
                    ),
                  )}
                  valueLabel={`N${Math.min(values.length - 1, Math.max(0, linkedListPointerConfig.cycleEntryIndex ?? 0)) + 1} (index ${Math.min(values.length - 1, Math.max(0, linkedListPointerConfig.cycleEntryIndex ?? 0))})`}
                  onValueChange={(nextIdxRaw) => {
                    const idx = Math.min(
                      values.length - 1,
                      Math.max(0, Math.trunc(Number(nextIdxRaw) || 0)),
                    )
                    setValidationError(null)
                    onChangeLinkedListPointerConfig({
                      ...linkedListPointerConfig,
                      cycleEnabled: true,
                      cycleEntryIndex: idx,
                    })
                  }}
                  options={values.map((val, idx) => ({
                    value: String(idx),
                    label:
                      idx === values.length - 1
                        ? `N${idx + 1} (${val}) — self-loop`
                        : idx === 0
                          ? `N1 (${val}) — head cycle`
                          : `N${idx + 1} (${val}) — lasso μ=${idx}`,
                  }))}
                />
              </div>
            )}
          </>
        )}

        {linkedListMultiConfig && onChangeLinkedListMultiConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                List type
              </span>
              <SelectField
                label="Linked list type"
                value={linkedListMultiConfig.kind}
                valueLabel={
                  LINKED_LIST_KINDS.find((k) => k.id === linkedListMultiConfig.kind)
                    ?.label ?? linkedListMultiConfig.kind
                }
                onValueChange={(nextKindRaw) => {
                  const nextKind = nextKindRaw as LinkedListKind
                  setValidationError(null)
                  onChangeLinkedListMultiConfig({
                    ...linkedListMultiConfig,
                    kind: nextKind,
                  })
                }}
                options={LINKED_LIST_KINDS.map((k) => ({
                  value: k.id,
                  label:
                    k.id === "singly"
                      ? `${k.label} (supported)`
                      : `${k.label} (rejected clearly)`,
                }))}
              />
            </div>

            {linkedListMultiConfig.algorithmKind === "merge-sorted-linked-lists" && (
              <div className="rabit-ll-multi-grid">
                <div className="rabit-algo-input-field rabit-algo-input-field--grow">
                  <span className="rabit-algo-input-field-label" aria-hidden="true">
                    List A (sorted, 0..128)
                  </span>
                  <Input
                    aria-label="Sorted List A values"
                    data-testid="ll-merge-values-a-input"
                    value={llMultiAText}
                    onChange={(e) => {
                      const nextRaw = e.target.value
                      setLlMultiAText(nextRaw)
                      const parsed = parseNumericArrayText(nextRaw, {
                        minLength: 0,
                        maxLength: MERGE_SORTED_LIMITS.maxNodes,
                        minValue: MERGE_SORTED_LIMITS.minValue,
                        maxValue: MERGE_SORTED_LIMITS.maxValue,
                      })
                      if (!parsed.ok) {
                        setValidationError(parsed.error)
                        return
                      }
                      if (
                        parsed.values.length + linkedListMultiConfig.valuesB.length >
                        MERGE_SORTED_LIMITS.maxNodes
                      ) {
                        setValidationError(
                          `Combined nodes (${parsed.values.length + linkedListMultiConfig.valuesB.length}) exceed ${MERGE_SORTED_LIMITS.maxNodes}.`,
                        )
                        return
                      }
                      setValidationError(null)
                      onChangeLinkedListMultiConfig({
                        ...linkedListMultiConfig,
                        valuesA: parsed.values,
                      })
                    }}
                    placeholder="1, 3, 5"
                  />
                </div>
                <div className="rabit-algo-input-field rabit-algo-input-field--grow">
                  <span className="rabit-algo-input-field-label" aria-hidden="true">
                    List B (sorted, 0..128)
                  </span>
                  <Input
                    aria-label="Sorted List B values"
                    data-testid="ll-merge-values-b-input"
                    value={llMultiBText}
                    onChange={(e) => {
                      const nextRaw = e.target.value
                      setLlMultiBText(nextRaw)
                      const parsed = parseNumericArrayText(nextRaw, {
                        minLength: 0,
                        maxLength: MERGE_SORTED_LIMITS.maxNodes,
                        minValue: MERGE_SORTED_LIMITS.minValue,
                        maxValue: MERGE_SORTED_LIMITS.maxValue,
                      })
                      if (!parsed.ok) {
                        setValidationError(parsed.error)
                        return
                      }
                      if (
                        linkedListMultiConfig.valuesA.length + parsed.values.length >
                        MERGE_SORTED_LIMITS.maxNodes
                      ) {
                        setValidationError(
                          `Combined nodes (${linkedListMultiConfig.valuesA.length + parsed.values.length}) exceed ${MERGE_SORTED_LIMITS.maxNodes}.`,
                        )
                        return
                      }
                      setValidationError(null)
                      onChangeLinkedListMultiConfig({
                        ...linkedListMultiConfig,
                        valuesB: parsed.values,
                      })
                    }}
                    placeholder="2, 4, 6"
                  />
                </div>
              </div>
            )}

            {linkedListMultiConfig.algorithmKind === "remove-nth-node-from-end" && (
              <>
                <div className="rabit-algo-input-field rabit-algo-input-field--num">
                  <span className="rabit-algo-input-field-label" aria-hidden="true">
                    N from end
                  </span>
                  <Input
                    type="number"
                    aria-label="Requested N from end"
                    data-testid="ll-remove-nth-n-input"
                    min={0}
                    max={REMOVE_NTH_LIMITS.maxNodes}
                    value={llMultiNthText}
                    onChange={(e) => {
                      const nextRaw = e.target.value
                      setLlMultiNthText(nextRaw)
                      const n = Number(nextRaw.trim())
                      if (!nextRaw.trim() || !Number.isInteger(n)) {
                        setValidationError("N must be an integer.")
                        return
                      }
                      setValidationError(null)
                      onChangeLinkedListMultiConfig({
                        ...linkedListMultiConfig,
                        requestedN: n,
                      })
                    }}
                  />
                </div>
                {values.length > 0 && (
                  <div className="rabit-algo-row">
                    <Button
                      size="xs"
                      variant={linkedListMultiConfig.requestedN === 1 ? "primary" : "outline"}
                      onClick={() => {
                        setValidationError(null)
                        setLlMultiNthText("1")
                        onChangeLinkedListMultiConfig({
                          ...linkedListMultiConfig,
                          requestedN: 1,
                        })
                      }}
                    >
                      N = 1 (Tail)
                    </Button>
                    <Button
                      size="xs"
                      variant={
                        linkedListMultiConfig.requestedN === values.length
                          ? "primary"
                          : "outline"
                      }
                      onClick={() => {
                        setValidationError(null)
                        setLlMultiNthText(String(values.length))
                        onChangeLinkedListMultiConfig({
                          ...linkedListMultiConfig,
                          requestedN: values.length,
                        })
                      }}
                    >
                      N = {values.length} (Head)
                    </Button>
                  </div>
                )}
              </>
            )}

            {linkedListMultiConfig.algorithmKind === "intersection-of-linked-lists" && (
              <div className="rabit-ll-multi-grid">
                <div className="rabit-algo-input-field rabit-algo-input-field--grow">
                  <span className="rabit-algo-input-field-label" aria-hidden="true">
                    Exclusive Prefix A
                  </span>
                  <Input
                    aria-label="Exclusive Prefix A values"
                    data-testid="ll-intersection-prefix-a-input"
                    value={llMultiAText}
                    onChange={(e) => {
                      const nextRaw = e.target.value
                      setLlMultiAText(nextRaw)
                      const parsed = parseNumericArrayText(nextRaw, {
                        minLength: 0,
                        maxLength: INTERSECTION_LIMITS.maxNodes,
                        minValue: INTERSECTION_LIMITS.minValue,
                        maxValue: INTERSECTION_LIMITS.maxValue,
                      })
                      if (!parsed.ok) {
                        setValidationError(parsed.error)
                        return
                      }
                      const total =
                        parsed.values.length +
                        linkedListMultiConfig.valuesB.length +
                        linkedListMultiConfig.sharedSuffix.length
                      if (total > INTERSECTION_LIMITS.maxNodes) {
                        setValidationError(
                          `Distinct node budget (${total}) exceeds ${INTERSECTION_LIMITS.maxNodes}.`,
                        )
                        return
                      }
                      setValidationError(null)
                      onChangeLinkedListMultiConfig({
                        ...linkedListMultiConfig,
                        valuesA: parsed.values,
                      })
                    }}
                    placeholder="4, 1"
                  />
                </div>
                <div className="rabit-algo-input-field rabit-algo-input-field--grow">
                  <span className="rabit-algo-input-field-label" aria-hidden="true">
                    Exclusive Prefix B
                  </span>
                  <Input
                    aria-label="Exclusive Prefix B values"
                    data-testid="ll-intersection-prefix-b-input"
                    value={llMultiBText}
                    onChange={(e) => {
                      const nextRaw = e.target.value
                      setLlMultiBText(nextRaw)
                      const parsed = parseNumericArrayText(nextRaw, {
                        minLength: 0,
                        maxLength: INTERSECTION_LIMITS.maxNodes,
                        minValue: INTERSECTION_LIMITS.minValue,
                        maxValue: INTERSECTION_LIMITS.maxValue,
                      })
                      if (!parsed.ok) {
                        setValidationError(parsed.error)
                        return
                      }
                      const total =
                        linkedListMultiConfig.valuesA.length +
                        parsed.values.length +
                        linkedListMultiConfig.sharedSuffix.length
                      if (total > INTERSECTION_LIMITS.maxNodes) {
                        setValidationError(
                          `Distinct node budget (${total}) exceeds ${INTERSECTION_LIMITS.maxNodes}.`,
                        )
                        return
                      }
                      setValidationError(null)
                      onChangeLinkedListMultiConfig({
                        ...linkedListMultiConfig,
                        valuesB: parsed.values,
                      })
                    }}
                    placeholder="5, 6, 1"
                  />
                </div>
                <div className="rabit-algo-input-field rabit-algo-input-field--grow">
                  <span className="rabit-algo-input-field-label" aria-hidden="true">
                    Shared Suffix C ({linkedListMultiConfig.valuesA.length + linkedListMultiConfig.valuesB.length + linkedListMultiConfig.sharedSuffix.length}/128 nodes)
                  </span>
                  <Input
                    aria-label="Shared Suffix values"
                    data-testid="ll-intersection-shared-input"
                    value={llMultiSharedText}
                    onChange={(e) => {
                      const nextRaw = e.target.value
                      setLlMultiSharedText(nextRaw)
                      const parsed = parseNumericArrayText(nextRaw, {
                        minLength: 0,
                        maxLength: INTERSECTION_LIMITS.maxNodes,
                        minValue: INTERSECTION_LIMITS.minValue,
                        maxValue: INTERSECTION_LIMITS.maxValue,
                      })
                      if (!parsed.ok) {
                        setValidationError(parsed.error)
                        return
                      }
                      const total =
                        linkedListMultiConfig.valuesA.length +
                        linkedListMultiConfig.valuesB.length +
                        parsed.values.length
                      if (total > INTERSECTION_LIMITS.maxNodes) {
                        setValidationError(
                          `Distinct node budget (${total}) exceeds ${INTERSECTION_LIMITS.maxNodes}.`,
                        )
                        return
                      }
                      setValidationError(null)
                      onChangeLinkedListMultiConfig({
                        ...linkedListMultiConfig,
                        sharedSuffix: parsed.values,
                      })
                    }}
                    placeholder="8, 9 (empty = disjoint)"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {insertionConfig && onChangeInsertionConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Position preset
              </span>
              <SelectField
                label="Insertion position"
                value={insertionConfig.positionPreset}
                valueLabel={
                  insertionConfig.positionPreset === "beginning"
                    ? "Beginning (0)"
                    : insertionConfig.positionPreset === "middle"
                      ? `Middle (${Math.floor(values.length / 2)})`
                      : insertionConfig.positionPreset === "end"
                        ? `End (${values.length})`
                        : "Custom index"
                }
                onValueChange={(nextPresetRaw) => {
                  const nextPreset = nextPresetRaw as
                    | "beginning"
                    | "middle"
                    | "end"
                    | "custom"
                  const nextIdx =
                    nextPreset === "beginning"
                      ? 0
                      : nextPreset === "middle"
                        ? Math.floor(values.length / 2)
                        : nextPreset === "end"
                          ? values.length
                          : insertionConfig.insertionIndex
                  setValidationError(null)
                  setInsIndexText(String(nextIdx))
                  onChangeInsertionConfig({
                    capacity: insertionConfig.capacity,
                    insertionIndex: nextIdx,
                    insertionValue: insertionConfig.insertionValue,
                    positionPreset: nextPreset,
                  })
                }}
                options={[
                  { value: "beginning", label: "Beginning (0)" },
                  {
                    value: "middle",
                    label: `Middle (${Math.floor(values.length / 2)})`,
                  },
                  { value: "end", label: `End (${values.length})` },
                  { value: "custom", label: "Custom index" },
                ]}
              />
            </div>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Insert index</span>
              <Input
                type="number"
                aria-label="Insertion index"
                min={0}
                max={values.length}
                step={1}
                value={insIndexText}
                onChange={(e) => {
                  const raw = e.target.value
                  setInsIndexText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < 0 ||
                    parsed > values.length
                  ) {
                    setValidationError(
                      `Insertion index must be an integer between 0 and ${values.length}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeInsertionConfig({
                      capacity: insertionConfig.capacity,
                      insertionIndex: parsed,
                      insertionValue: insertionConfig.insertionValue,
                      positionPreset: "custom",
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="2"
              />
            </label>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Insert value</span>
              <Input
                type="number"
                aria-label="Insert value"
                min={minValue}
                max={maxValue}
                step={1}
                value={insValueText}
                onChange={(e) => {
                  const raw = e.target.value
                  setInsValueText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < minValue ||
                    parsed > maxValue
                  ) {
                    setValidationError(
                      `Insert value must be an integer between ${minValue} and ${maxValue}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeInsertionConfig({
                      capacity: insertionConfig.capacity,
                      insertionIndex: insertionConfig.insertionIndex,
                      insertionValue: parsed,
                      positionPreset: insertionConfig.positionPreset,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="35"
              />
            </label>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Capacity</span>
              <Input
                type="number"
                aria-label="Array capacity"
                min={values.length}
                max={insertionConfig.maxCapacity}
                step={1}
                value={insCapacityText}
                onChange={(e) => {
                  const raw = e.target.value
                  setInsCapacityText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < values.length ||
                    parsed > insertionConfig.maxCapacity
                  ) {
                    setValidationError(
                      `Capacity must be an integer between ${values.length} and ${insertionConfig.maxCapacity}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeInsertionConfig({
                      capacity: parsed,
                      insertionIndex: insertionConfig.insertionIndex,
                      insertionValue: insertionConfig.insertionValue,
                      positionPreset: insertionConfig.positionPreset,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="8"
              />
            </label>
          </>
        )}

        {deletionConfig && onChangeDeletionConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Deletion mode
              </span>
              <SelectField
                label="Deletion mode"
                value={deletionConfig.deletionMode}
                valueLabel={
                  deletionConfig.deletionMode === "index"
                    ? "By index (left shift)"
                    : deletionConfig.deletionMode === "first-occurrence"
                      ? "First occurrence of value"
                      : "All occurrences (compaction)"
                }
                onValueChange={(nextModeRaw) => {
                  const nextMode = nextModeRaw as
                    | "index"
                    | "first-occurrence"
                    | "all-occurrences"
                  const nextIdx =
                    values.length === 0
                      ? 0
                      : Math.max(
                          0,
                          Math.min(values.length - 1, deletionConfig.deletionIndex),
                        )
                  setValidationError(null)
                  setDelIndexText(String(nextIdx))
                  onChangeDeletionConfig({
                    capacity: deletionConfig.capacity,
                    deletionMode: nextMode,
                    deletionIndex: nextIdx,
                    targetValue: deletionConfig.targetValue,
                    shrinkPolicy: deletionConfig.shrinkPolicy,
                    positionPreset: deletionConfig.positionPreset,
                  })
                }}
                options={[
                  { value: "index", label: "By index (left shift)" },
                  { value: "first-occurrence", label: "First occurrence of value" },
                  { value: "all-occurrences", label: "All occurrences (compaction)" },
                ]}
              />
            </div>

            {deletionConfig.deletionMode === "index" && values.length > 0 && (
              <>
                <div className="rabit-algo-input-field">
                  <span
                    className="rabit-algo-input-field-label"
                    aria-hidden="true"
                  >
                    Position preset
                  </span>
                  <SelectField
                    label="Deletion position"
                    value={deletionConfig.positionPreset}
                    valueLabel={
                      deletionConfig.positionPreset === "beginning"
                        ? "Beginning (0)"
                        : deletionConfig.positionPreset === "middle"
                          ? `Middle (${Math.floor(values.length / 2)})`
                          : deletionConfig.positionPreset === "end"
                            ? `End (${values.length - 1})`
                            : "Custom index"
                    }
                    onValueChange={(nextPresetRaw) => {
                      const nextPreset = nextPresetRaw as
                        | "beginning"
                        | "middle"
                        | "end"
                        | "custom"
                      const nextIdx =
                        nextPreset === "beginning"
                          ? 0
                          : nextPreset === "middle"
                            ? Math.floor(values.length / 2)
                            : nextPreset === "end"
                              ? values.length - 1
                              : deletionConfig.deletionIndex
                      setValidationError(null)
                      setDelIndexText(String(nextIdx))
                      onChangeDeletionConfig({
                        capacity: deletionConfig.capacity,
                        deletionMode: deletionConfig.deletionMode,
                        deletionIndex: nextIdx,
                        targetValue: deletionConfig.targetValue,
                        shrinkPolicy: deletionConfig.shrinkPolicy,
                        positionPreset: nextPreset,
                      })
                    }}
                    options={[
                      { value: "beginning", label: "Beginning (0)" },
                      {
                        value: "middle",
                        label: `Middle (${Math.floor(values.length / 2)})`,
                      },
                      { value: "end", label: `End (${values.length - 1})` },
                      { value: "custom", label: "Custom index" },
                    ]}
                  />
                </div>

                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">
                    Delete index
                  </span>
                  <Input
                    type="number"
                    aria-label="Deletion index"
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    step={1}
                    value={delIndexText}
                    onChange={(e) => {
                      const raw = e.target.value
                      setDelIndexText(raw)
                      const parsed = Number(raw.trim())
                      if (
                        !raw.trim() ||
                        !Number.isFinite(parsed) ||
                        !Number.isInteger(parsed) ||
                        parsed < 0 ||
                        parsed >= values.length
                      ) {
                        setValidationError(
                          `Deletion index must be an integer between 0 and ${values.length - 1}.`,
                        )
                      } else {
                        setValidationError(null)
                        onChangeDeletionConfig({
                          capacity: deletionConfig.capacity,
                          deletionMode: deletionConfig.deletionMode,
                          deletionIndex: parsed,
                          targetValue: deletionConfig.targetValue,
                          shrinkPolicy: deletionConfig.shrinkPolicy,
                          positionPreset: "custom",
                        })
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmit()
                    }}
                    placeholder="2"
                  />
                </label>
              </>
            )}

            {deletionConfig.deletionMode !== "index" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">Target value</span>
                <Input
                  type="number"
                  aria-label="Target value"
                  min={minValue}
                  max={maxValue}
                  step={1}
                  value={delTargetText}
                  onChange={(e) => {
                    const raw = e.target.value
                    setDelTargetText(raw)
                    const parsed = Number(raw.trim())
                    if (
                      !raw.trim() ||
                      !Number.isFinite(parsed) ||
                      !Number.isInteger(parsed) ||
                      parsed < minValue ||
                      parsed > maxValue
                    ) {
                      setValidationError(
                        `Target value must be an integer between ${minValue} and ${maxValue}.`,
                      )
                    } else {
                      setValidationError(null)
                      onChangeDeletionConfig({
                        capacity: deletionConfig.capacity,
                        deletionMode: deletionConfig.deletionMode,
                        deletionIndex: deletionConfig.deletionIndex,
                        targetValue: parsed,
                        shrinkPolicy: deletionConfig.shrinkPolicy,
                        positionPreset: deletionConfig.positionPreset,
                      })
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSubmit()
                  }}
                  placeholder="30"
                />
              </label>
            )}

            {selectedVariant === "dynamic" && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Shrink policy
                </span>
                <SelectField
                  label="Shrink policy"
                  value={deletionConfig.shrinkPolicy}
                  valueLabel={
                    deletionConfig.shrinkPolicy === "quarter-full"
                      ? "Quarter-full (4n <= C)"
                      : "Shrink disabled"
                  }
                  onValueChange={(nextPolicy) => {
                    const policy =
                      nextPolicy === "quarter-full"
                        ? "quarter-full"
                        : "disabled"
                    setValidationError(null)
                    onChangeDeletionConfig({
                      capacity: deletionConfig.capacity,
                      deletionMode: deletionConfig.deletionMode,
                      deletionIndex: deletionConfig.deletionIndex,
                      targetValue: deletionConfig.targetValue,
                      shrinkPolicy: policy,
                      positionPreset: deletionConfig.positionPreset,
                    })
                  }}
                  options={[
                    { value: "disabled", label: "Shrink disabled" },
                    { value: "quarter-full", label: "Quarter-full (4n <= C)" },
                  ]}
                />
              </div>
            )}

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Capacity</span>
              <Input
                type="number"
                aria-label="Array capacity"
                min={values.length}
                max={deletionConfig.maxCapacity}
                step={1}
                value={delCapacityText}
                onChange={(e) => {
                  const raw = e.target.value
                  setDelCapacityText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < values.length ||
                    parsed > deletionConfig.maxCapacity
                  ) {
                    setValidationError(
                      `Capacity must be an integer between ${values.length} and ${deletionConfig.maxCapacity}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeDeletionConfig({
                      capacity: parsed,
                      deletionMode: deletionConfig.deletionMode,
                      deletionIndex: deletionConfig.deletionIndex,
                      targetValue: deletionConfig.targetValue,
                      shrinkPolicy: deletionConfig.shrinkPolicy,
                      positionPreset: deletionConfig.positionPreset,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="8"
              />
            </label>
          </>
        )}

        {reversalConfig && onChangeReversalConfig && (
          <>
            <div className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Range</span>
              <SelectField
                label="Reversal range mode"
                value={reversalConfig.rangeKind}
                valueLabel={
                  reversalConfig.rangeKind === "full"
                    ? values.length === 0
                      ? "Full (empty)"
                      : `Full [0..${values.length - 1}]`
                    : `Partial [${reversalConfig.rangeStart}..${reversalConfig.rangeEnd}]`
                }
                options={[
                  {
                    value: "full",
                    label:
                      values.length === 0
                        ? "Full array (empty)"
                        : `Full array [0..${values.length - 1}]`,
                  },
                  {
                    value: "partial",
                    label: "Partial range [start..end]",
                  },
                ]}
                onValueChange={(nextKind) => {
                  const rangeKind =
                    nextKind === "partial" && values.length > 0
                      ? "partial"
                      : "full"
                  const nextStart =
                    values.length >= 6
                      ? 2
                      : values.length >= 3
                        ? 1
                        : 0
                  const nextEnd =
                    values.length >= 6
                      ? Math.min(5, values.length - 1)
                      : values.length >= 3
                        ? values.length - 2
                        : Math.max(0, values.length - 1)
                  const keepExistingPartial =
                    reversalConfig.rangeKind === "partial" &&
                    reversalConfig.rangeStart < values.length &&
                    reversalConfig.rangeStart <= reversalConfig.rangeEnd &&
                    reversalConfig.rangeEnd < values.length &&
                    !(
                      reversalConfig.rangeStart === 0 &&
                      reversalConfig.rangeEnd === values.length - 1
                    )
                  setValidationError(null)
                  onChangeReversalConfig({
                    capacity: reversalConfig.capacity,
                    strategy: reversalConfig.strategy,
                    rangeKind,
                    rangeStart:
                      rangeKind === "partial"
                        ? keepExistingPartial
                          ? reversalConfig.rangeStart
                          : nextStart
                        : 0,
                    rangeEnd:
                      rangeKind === "partial"
                        ? keepExistingPartial
                          ? reversalConfig.rangeEnd
                          : nextEnd
                        : Math.max(0, values.length - 1),
                  })
                }}
              />
            </div>

            {reversalConfig.rangeKind === "partial" && (
              <>
                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">Start index</span>
                  <Input
                    type="number"
                    aria-label="Reversal range start"
                    value={revStartText}
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    onChange={(e) => {
                      const raw = e.target.value
                      setRevStartText(raw)
                      const parsed = Number(raw)
                      if (
                        raw.trim() === "" ||
                        !Number.isInteger(parsed) ||
                        parsed < 0 ||
                        parsed >= values.length
                      ) {
                        setValidationError(
                          values.length === 0
                            ? "Partial range requires non-empty array."
                            : `Range start must satisfy 0 <= start < ${values.length}.`,
                        )
                      } else if (parsed > reversalConfig.rangeEnd) {
                        setValidationError(
                          `Range start (${parsed}) cannot exceed range end (${reversalConfig.rangeEnd}).`,
                        )
                      } else {
                        setValidationError(null)
                        onChangeReversalConfig({
                          ...reversalConfig,
                          rangeStart: parsed,
                        })
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmit()
                    }}
                    placeholder="0"
                  />
                </label>
                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">End index</span>
                  <Input
                    type="number"
                    aria-label="Reversal range end"
                    value={revEndText}
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    onChange={(e) => {
                      const raw = e.target.value
                      setRevEndText(raw)
                      const parsed = Number(raw)
                      if (
                        raw.trim() === "" ||
                        !Number.isInteger(parsed) ||
                        parsed < 0 ||
                        parsed >= values.length
                      ) {
                        setValidationError(
                          values.length === 0
                            ? "Partial range requires non-empty array."
                            : `Range end must satisfy 0 <= end < ${values.length}.`,
                        )
                      } else if (reversalConfig.rangeStart > parsed) {
                        setValidationError(
                          `Range start (${reversalConfig.rangeStart}) cannot exceed range end (${parsed}).`,
                        )
                      } else {
                        setValidationError(null)
                        onChangeReversalConfig({
                          ...reversalConfig,
                          rangeEnd: parsed,
                        })
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmit()
                    }}
                    placeholder={String(Math.max(0, values.length - 1))}
                  />
                </label>
              </>
            )}

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Capacity</span>
              <Input
                type="number"
                aria-label="Reversal array capacity"
                value={revCapacityText}
                min={values.length}
                max={reversalConfig.maxCapacity}
                onChange={(e) => {
                  const raw = e.target.value
                  setRevCapacityText(raw)
                  const parsed = Number(raw)
                  if (
                    raw.trim() === "" ||
                    !Number.isInteger(parsed) ||
                    parsed < values.length ||
                    parsed > reversalConfig.maxCapacity
                  ) {
                    setValidationError(
                      `Capacity must be an integer between ${values.length} and ${reversalConfig.maxCapacity}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeReversalConfig({
                      ...reversalConfig,
                      capacity: parsed,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="8"
              />
            </label>
          </>
        )}

        {rotationConfig && onChangeRotationConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Direction
              </span>
              <SelectField
                label="Rotation direction"
                value={rotationConfig.direction}
                valueLabel={
                  ROTATION_DIRECTION_OPTIONS.find(
                    (opt) => opt.id === rotationConfig.direction,
                  )?.label ?? rotationConfig.direction
                }
                options={ROTATION_DIRECTION_OPTIONS.map((opt) => ({
                  value: opt.id,
                  label: opt.label,
                }))}
                onValueChange={(nextDir) => {
                  setValidationError(null)
                  onChangeRotationConfig({
                    capacity: rotationConfig.capacity,
                    distance: rotationConfig.distance,
                    direction: nextDir === "right" ? "right" : "left",
                    strategy: rotationConfig.strategy,
                  })
                }}
              />
            </div>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Distance</span>
              <Input
                type="number"
                aria-label="Rotation distance"
                value={rotDistanceText}
                min={rotationConfig.minDistance}
                max={rotationConfig.maxDistance}
                onChange={(e) => {
                  const raw = e.target.value
                  setRotDistanceText(raw)
                  const trimmed = raw.trim()
                  const parsed = Number(trimmed)
                  if (
                    !trimmed ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < rotationConfig.minDistance ||
                    parsed > rotationConfig.maxDistance
                  ) {
                    setValidationError(
                      `Rotation distance must be an integer between ${rotationConfig.minDistance} and ${rotationConfig.maxDistance}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeRotationConfig({
                      capacity: rotationConfig.capacity,
                      distance: parsed,
                      direction: rotationConfig.direction,
                      strategy: rotationConfig.strategy,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="3"
              />
            </label>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Capacity</span>
              <Input
                type="number"
                aria-label="Rotation array capacity"
                value={rotCapacityText}
                min={values.length}
                max={rotationConfig.maxCapacity}
                onChange={(e) => {
                  const raw = e.target.value
                  setRotCapacityText(raw)
                  const trimmed = raw.trim()
                  const parsed = Number(trimmed)
                  if (
                    !trimmed ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < values.length ||
                    parsed > rotationConfig.maxCapacity
                  ) {
                    setValidationError(
                      `Capacity must be an integer between ${values.length} and ${rotationConfig.maxCapacity}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeRotationConfig({
                      capacity: parsed,
                      distance: rotationConfig.distance,
                      direction: rotationConfig.direction,
                      strategy: rotationConfig.strategy,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="8"
              />
            </label>
          </>
        )}

        {prefixConfig && onChangePrefixConfig && (
          <>
            {(prefixConfig.mode === "construction" ||
              prefixConfig.mode === "range-query" ||
              prefixConfig.mode === "multiple-queries" ||
              prefixConfig.mode === "range-average") && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Representation
                </span>
                <SelectField
                  label="Prefix representation"
                  value={prefixConfig.representation}
                  valueLabel={
                    PREFIX_SUM_REPRESENTATION_OPTIONS.find(
                      (opt) => opt.id === prefixConfig.representation,
                    )?.label ?? prefixConfig.representation
                  }
                  options={PREFIX_SUM_REPRESENTATION_OPTIONS.map((opt) => ({
                    value: opt.id,
                    label: opt.label,
                  }))}
                  onValueChange={(nextRep) => {
                    setValidationError(null)
                    onChangePrefixConfig({
                      mode: prefixConfig.mode,
                      representation:
                        nextRep === "inclusive" ? "inclusive" : "exclusive",
                      capacity: prefixConfig.capacity,
                      queryLeft: prefixConfig.queryLeft,
                      queryRight: prefixConfig.queryRight,
                      queries: [...prefixConfig.queries],
                      frequencyTarget: prefixConfig.frequencyTarget,
                      targetK: prefixConfig.targetK,
                      subarrayStrategy: prefixConfig.subarrayStrategy,
                      matrixText: prefixConfig.matrixText,
                      rectTop: prefixConfig.rectTop,
                      rectLeft: prefixConfig.rectLeft,
                      rectBottom: prefixConfig.rectBottom,
                      rectRight: prefixConfig.rectRight,
                    })
                  }}
                />
              </div>
            )}

            {(prefixConfig.mode === "range-query" ||
              prefixConfig.mode === "range-average" ||
              prefixConfig.mode === "frequency-prefix") && (
              <>
                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">Left L</span>
                  <Input
                    type="number"
                    aria-label="Query left endpoint"
                    value={pfxLeftText}
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    onChange={(e) => {
                      const raw = e.target.value
                      setPfxLeftText(raw)
                      const lNum = Number(raw.trim())
                      if (
                        !raw.trim() ||
                        !Number.isInteger(lNum) ||
                        lNum < 0 ||
                        lNum >= values.length ||
                        lNum > prefixConfig.queryRight
                      ) {
                        setValidationError(
                          `Left L must satisfy 0 <= L <= ${prefixConfig.queryRight} (< ${values.length}).`,
                        )
                      } else {
                        setValidationError(null)
                        onChangePrefixConfig({
                          ...prefixConfig,
                          queries: [...prefixConfig.queries],
                          queryLeft: lNum,
                        })
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmit()
                    }}
                  />
                </label>

                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">Right R</span>
                  <Input
                    type="number"
                    aria-label="Query right endpoint"
                    value={pfxRightText}
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    onChange={(e) => {
                      const raw = e.target.value
                      setPfxRightText(raw)
                      const rNum = Number(raw.trim())
                      if (
                        !raw.trim() ||
                        !Number.isInteger(rNum) ||
                        rNum < prefixConfig.queryLeft ||
                        rNum >= values.length
                      ) {
                        setValidationError(
                          `Right R must satisfy ${prefixConfig.queryLeft} <= R < ${values.length}.`,
                        )
                      } else {
                        setValidationError(null)
                        onChangePrefixConfig({
                          ...prefixConfig,
                          queries: [...prefixConfig.queries],
                          queryRight: rNum,
                        })
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmit()
                    }}
                  />
                </label>
              </>
            )}

            {prefixConfig.mode === "frequency-prefix" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">Target value</span>
                <Input
                  type="number"
                  aria-label="Frequency target value"
                  value={pfxFreqText}
                  onChange={(e) => {
                    const raw = e.target.value
                    setPfxFreqText(raw)
                    const num = Number(raw.trim())
                    if (!raw.trim() || !Number.isInteger(num)) {
                      setValidationError("Frequency target must be an integer.")
                    } else {
                      setValidationError(null)
                      onChangePrefixConfig({
                        ...prefixConfig,
                        queries: [...prefixConfig.queries],
                        frequencyTarget: num,
                      })
                    }
                  }}
                />
              </label>
            )}

            {prefixConfig.mode === "subarray-sum" && (
              <>
                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">Target K</span>
                  <Input
                    type="number"
                    aria-label="Target subarray sum K"
                    value={pfxKText}
                    onChange={(e) => {
                      const raw = e.target.value
                      setPfxKText(raw)
                      const num = Number(raw.trim())
                      if (!raw.trim() || !Number.isInteger(num)) {
                        setValidationError("Target K must be a finite integer.")
                      } else {
                        setValidationError(null)
                        onChangePrefixConfig({
                          ...prefixConfig,
                          queries: [...prefixConfig.queries],
                          targetK: num,
                        })
                      }
                    }}
                  />
                </label>

                <div className="rabit-algo-input-field">
                  <span className="rabit-algo-input-field-label" aria-hidden="true">
                    Strategy
                  </span>
                  <SelectField
                    label="Subarray counting strategy"
                    value={prefixConfig.subarrayStrategy}
                    valueLabel={
                      PREFIX_SUBARRAY_STRATEGY_OPTIONS.find(
                        (s) => s.id === prefixConfig.subarrayStrategy,
                      )?.label ?? prefixConfig.subarrayStrategy
                    }
                    options={PREFIX_SUBARRAY_STRATEGY_OPTIONS.map((s) => ({
                      value: s.id,
                      label: s.label,
                    }))}
                    onValueChange={(nextStrat) => {
                      onChangePrefixConfig({
                        ...prefixConfig,
                        queries: [...prefixConfig.queries],
                        subarrayStrategy:
                          nextStrat === "quadratic-prefix"
                            ? "quadratic-prefix"
                            : "optimized-map",
                      })
                    }}
                  />
                </div>
              </>
            )}

            {prefixConfig.mode === "matrix-prefix" && (
              <>
                <label className="rabit-algo-input-field rabit-algo-input-field--grow">
                  <span className="rabit-algo-input-field-label">
                    Matrix rows (; separated)
                  </span>
                  <Input
                    aria-label="Matrix rows"
                    value={pfxMatrixText}
                    onChange={(e) => {
                      const raw = e.target.value
                      setPfxMatrixText(raw)
                      const check = parsePrefixMatrixText(raw)
                      if (!check.ok) {
                        setValidationError(check.error)
                      } else {
                        setValidationError(null)
                        onChangePrefixConfig({
                          ...prefixConfig,
                          queries: [...prefixConfig.queries],
                          matrixText: raw,
                        })
                      }
                    }}
                    placeholder="1 2 3; 4 5 6; 7 8 9"
                  />
                </label>
                <label className="rabit-algo-input-field rabit-algo-input-field--num">
                  <span className="rabit-algo-input-field-label">Top</span>
                  <Input
                    type="number"
                    aria-label="Rectangle top row"
                    value={String(prefixConfig.rectTop)}
                    onChange={(e) => {
                      const val = Math.trunc(Number(e.target.value) || 0)
                      onChangePrefixConfig({
                        ...prefixConfig,
                        queries: [...prefixConfig.queries],
                        rectTop: val,
                      })
                    }}
                  />
                </label>
                <label className="rabit-algo-input-field rabit-algo-input-field--num">
                  <span className="rabit-algo-input-field-label">Left</span>
                  <Input
                    type="number"
                    aria-label="Rectangle left col"
                    value={String(prefixConfig.rectLeft)}
                    onChange={(e) => {
                      const val = Math.trunc(Number(e.target.value) || 0)
                      onChangePrefixConfig({
                        ...prefixConfig,
                        queries: [...prefixConfig.queries],
                        rectLeft: val,
                      })
                    }}
                  />
                </label>
                <label className="rabit-algo-input-field rabit-algo-input-field--num">
                  <span className="rabit-algo-input-field-label">Bottom</span>
                  <Input
                    type="number"
                    aria-label="Rectangle bottom row"
                    value={String(prefixConfig.rectBottom)}
                    onChange={(e) => {
                      const val = Math.trunc(Number(e.target.value) || 0)
                      onChangePrefixConfig({
                        ...prefixConfig,
                        queries: [...prefixConfig.queries],
                        rectBottom: val,
                      })
                    }}
                  />
                </label>
                <label className="rabit-algo-input-field rabit-algo-input-field--num">
                  <span className="rabit-algo-input-field-label">Right</span>
                  <Input
                    type="number"
                    aria-label="Rectangle right col"
                    value={String(prefixConfig.rectRight)}
                    onChange={(e) => {
                      const val = Math.trunc(Number(e.target.value) || 0)
                      onChangePrefixConfig({
                        ...prefixConfig,
                        queries: [...prefixConfig.queries],
                        rectRight: val,
                      })
                    }}
                  />
                </label>
              </>
            )}

            {prefixConfig.mode !== "matrix-prefix" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">Capacity</span>
                <Input
                  type="number"
                  aria-label="Prefix array capacity"
                  value={pfxCapText}
                  min={values.length}
                  max={prefixConfig.maxCapacity}
                  onChange={(e) => {
                    const raw = e.target.value
                    setPfxCapText(raw)
                    const cap = Number(raw.trim())
                    if (
                      !raw.trim() ||
                      !Number.isInteger(cap) ||
                      cap < values.length ||
                      cap > prefixConfig.maxCapacity
                    ) {
                      setValidationError(
                        `Capacity must be an integer between ${values.length} and ${prefixConfig.maxCapacity}.`,
                      )
                    } else {
                      setValidationError(null)
                      onChangePrefixConfig({
                        ...prefixConfig,
                        queries: [...prefixConfig.queries],
                        capacity: cap,
                      })
                    }
                  }}
                />
              </label>
            )}
          </>
        )}

        {suffixConfig && onChangeSuffixConfig && (
          <>
            {(suffixConfig.mode === "construction" ||
              suffixConfig.mode === "range-query" ||
              suffixConfig.mode === "multiple-queries" ||
              suffixConfig.mode === "suffix-average") && (
              <div className="rabit-algo-input-field rabit-algo-input-field--variant">
                <span className="rabit-algo-input-field-label">
                  Representation
                </span>
                <SelectField
                  label="Suffix representation"
                  value={suffixConfig.representation}
                  options={SUFFIX_REPRESENTATION_OPTIONS.map((opt) => ({
                    value: opt.id,
                    label: opt.label,
                  }))}
                  onValueChange={(nextRep) => {
                    onChangeSuffixConfig({
                      ...suffixConfig,
                      queries: [...suffixConfig.queries],
                      representation:
                        nextRep === "inclusive"
                          ? "inclusive"
                          : nextRep === "exclusive"
                            ? "exclusive"
                            : "padded-inclusive",
                    })
                  }}
                />
              </div>
            )}

            {(suffixConfig.mode === "range-query" ||
              suffixConfig.mode === "suffix-average" ||
              suffixConfig.mode === "frequency-suffix") && (
              <>
                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">Left (L)</span>
                  <Input
                    type="number"
                    aria-label="Suffix query left L"
                    value={sfxLeftText}
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    onChange={(e) => {
                      const raw = e.target.value
                      setSfxLeftText(raw)
                      const lNum = Number(raw.trim())
                      if (
                        raw.trim() &&
                        Number.isInteger(lNum) &&
                        lNum >= 0 &&
                        lNum <= suffixConfig.queryRight &&
                        lNum < values.length
                      ) {
                        setValidationError(null)
                        onChangeSuffixConfig({
                          ...suffixConfig,
                          queries: [...suffixConfig.queries],
                          queryLeft: lNum,
                        })
                      } else {
                        setValidationError(
                          `Left L must satisfy 0 <= L <= ${suffixConfig.queryRight} (< ${values.length}).`,
                        )
                      }
                    }}
                  />
                </label>

                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">Right (R)</span>
                  <Input
                    type="number"
                    aria-label="Suffix query right R"
                    value={sfxRightText}
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    onChange={(e) => {
                      const raw = e.target.value
                      setSfxRightText(raw)
                      const rNum = Number(raw.trim())
                      if (
                        raw.trim() &&
                        Number.isInteger(rNum) &&
                        rNum >= suffixConfig.queryLeft &&
                        rNum < values.length
                      ) {
                        setValidationError(null)
                        onChangeSuffixConfig({
                          ...suffixConfig,
                          queries: [...suffixConfig.queries],
                          queryRight: rNum,
                        })
                      } else {
                        setValidationError(
                          `Right R must satisfy ${suffixConfig.queryLeft} <= R < ${values.length}.`,
                        )
                      }
                    }}
                  />
                </label>
              </>
            )}

            {suffixConfig.mode === "frequency-suffix" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">Target value t</span>
                <Input
                  type="number"
                  aria-label="Suffix frequency target"
                  value={sfxFreqText}
                  onChange={(e) => {
                    const raw = e.target.value
                    setSfxFreqText(raw)
                    const v = Number(raw.trim())
                    if (raw.trim() && Number.isSafeInteger(v)) {
                      setValidationError(null)
                      onChangeSuffixConfig({
                        ...suffixConfig,
                        queries: [...suffixConfig.queries],
                        frequencyTarget: v,
                      })
                    }
                  }}
                />
              </label>
            )}

            {suffixConfig.mode === "equilibrium-index" && (
              <>
                <div className="rabit-algo-input-field rabit-algo-input-field--variant">
                  <span className="rabit-algo-input-field-label">Equilibrium strategy</span>
                  <SelectField
                    label="Equilibrium strategy"
                    value={suffixConfig.equilibriumStrategy}
                    options={SUFFIX_EQUILIBRIUM_STRATEGY_OPTIONS.map((o) => ({
                      value: o.id,
                      label: o.label,
                    }))}
                    onValueChange={(next) =>
                      onChangeSuffixConfig({
                        ...suffixConfig,
                        queries: [...suffixConfig.queries],
                        equilibriumStrategy:
                          next === "precomputed" ? "precomputed" : "optimized",
                      })
                    }
                  />
                </div>
                <div className="rabit-algo-input-field rabit-algo-input-field--variant">
                  <span className="rabit-algo-input-field-label">Find target</span>
                  <SelectField
                    label="Equilibrium target"
                    value={suffixConfig.equilibriumTarget}
                    options={[
                      { value: "all", label: "All equilibrium indices" },
                      { value: "first", label: "First equilibrium index" },
                    ]}
                    onValueChange={(next) =>
                      onChangeSuffixConfig({
                        ...suffixConfig,
                        queries: [...suffixConfig.queries],
                        equilibriumTarget: next === "first" ? "first" : "all",
                      })
                    }
                  />
                </div>
              </>
            )}

            {suffixConfig.mode === "product-except-self" && (
              <div className="rabit-algo-input-field rabit-algo-input-field--variant">
                <span className="rabit-algo-input-field-label">Product strategy</span>
                <SelectField
                  label="Product strategy"
                  value={suffixConfig.productStrategy}
                  options={SUFFIX_PRODUCT_STRATEGY_OPTIONS.map((o) => ({
                    value: o.id,
                    label: o.label,
                  }))}
                  onValueChange={(next) =>
                    onChangeSuffixConfig({
                      ...suffixConfig,
                      queries: [...suffixConfig.queries],
                      productStrategy:
                        next === "two-buffer" ? "two-buffer" : "optimized",
                    })
                  }
                />
              </div>
            )}

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Capacity</span>
              <Input
                type="number"
                aria-label="Suffix capacity"
                value={sfxCapText}
                min={values.length}
                max={suffixConfig.maxCapacity}
                onChange={(e) => {
                  const raw = e.target.value
                  setSfxCapText(raw)
                  const cap = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isInteger(cap) ||
                    cap < values.length ||
                    cap > suffixConfig.maxCapacity
                  ) {
                    setValidationError(
                      `Capacity must be an integer between ${values.length} and ${suffixConfig.maxCapacity}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeSuffixConfig({
                      ...suffixConfig,
                      queries: [...suffixConfig.queries],
                      capacity: cap,
                    })
                  }
                }}
              />
            </label>
          </>
        )}

      {differenceConfig && onChangeDifferenceConfig && (
          <>
            {!isMatrixDifferenceMode(differenceConfig.mode) &&
              differenceConfig.mode !== "range-coverage" &&
              differenceConfig.mode !== "maximum-overlap" && (
                <div className="rabit-algo-input-field rabit-algo-input-field--variant">
                  <span className="rabit-algo-input-field-label">
                    Representation
                  </span>
                  <SelectField
                    label="Representation"
                    aria-label="Difference array representation"
                    value={differenceConfig.representation}
                    onValueChange={(nextRep) => {
                      setValidationError(null)
                      onChangeDifferenceConfig({
                        ...differenceConfig,
                        updates: differenceConfig.updates.map((u) => ({ ...u })),
                        rectangles: differenceConfig.rectangles.map((r) => ({ ...r })),
                        representation:
                          nextRep === "standard" ? "standard" : "padded",
                      })
                    }}
                    options={DIFFERENCE_REPRESENTATION_OPTIONS.map((opt) => ({
                      value: opt.id,
                      label: opt.label,
                    }))}
                  />
                </div>
              )}

            {!isMatrixDifferenceMode(differenceConfig.mode) &&
              differenceConfig.mode !== "construction" &&
              differenceConfig.mode !== "reconstruction" && (
                <div className="rabit-algo-input-field rabit-algo-input-field--variant">
                  <span className="rabit-algo-input-field-label">
                    Endpoints
                  </span>
                  <SelectField
                    label="Endpoints"
                    aria-label="Difference array endpoint convention"
                    value={differenceConfig.endpointConvention}
                    onValueChange={(nextConv) => {
                      setValidationError(null)
                      onChangeDifferenceConfig({
                        ...differenceConfig,
                        updates: differenceConfig.updates.map((u) => ({ ...u })),
                        rectangles: differenceConfig.rectangles.map((r) => ({ ...r })),
                        endpointConvention:
                          nextConv === "half-open" ? "half-open" : "inclusive",
                      })
                    }}
                    options={DIFFERENCE_ENDPOINT_OPTIONS.map((opt) => ({
                      value: opt.id,
                      label: opt.label,
                    }))}
                  />
                </div>
              )}

            {(differenceConfig.mode === "single-update" ||
              differenceConfig.mode === "boundary-cancellation") &&
              differenceConfig.updates[0] && (
                <>
                  <label className="rabit-algo-input-field rabit-algo-input-field--target">
                    <span className="rabit-algo-input-field-label">Left (L)</span>
                    <Input
                      type="number"
                      aria-label="Difference update left L"
                      value={String(differenceConfig.updates[0].left)}
                      onChange={(e) => {
                        const l = Math.trunc(Number(e.target.value) || 0)
                        const cur = differenceConfig.updates[0]!
                        const check = resolveRangeEndpoints({
                          left: l,
                          right: cur.right,
                          logicalLength: values.length,
                          convention: differenceConfig.endpointConvention,
                        })
                        if (!check.valid) {
                          setValidationError(check.reason)
                        } else {
                          setValidationError(null)
                        }
                        onChangeDifferenceConfig({
                          ...differenceConfig,
                          rectangles: differenceConfig.rectangles.map((r) => ({ ...r })),
                          updates: differenceConfig.updates.map((u, i) =>
                            i === 0 ? { ...u, left: l } : { ...u },
                          ),
                        })
                      }}
                    />
                  </label>
                  <label className="rabit-algo-input-field rabit-algo-input-field--target">
                    <span className="rabit-algo-input-field-label">Right (R)</span>
                    <Input
                      type="number"
                      aria-label="Difference update right R"
                      value={String(differenceConfig.updates[0].right)}
                      onChange={(e) => {
                        const r = Math.trunc(Number(e.target.value) || 0)
                        const cur = differenceConfig.updates[0]!
                        const check = resolveRangeEndpoints({
                          left: cur.left,
                          right: r,
                          logicalLength: values.length,
                          convention: differenceConfig.endpointConvention,
                        })
                        if (!check.valid) {
                          setValidationError(check.reason)
                        } else {
                          setValidationError(null)
                        }
                        onChangeDifferenceConfig({
                          ...differenceConfig,
                          rectangles: differenceConfig.rectangles.map((it) => ({ ...it })),
                          updates: differenceConfig.updates.map((u, i) =>
                            i === 0 ? { ...u, right: r } : { ...u },
                          ),
                        })
                      }}
                    />
                  </label>
                  <label className="rabit-algo-input-field rabit-algo-input-field--target">
                    <span className="rabit-algo-input-field-label">Delta (v)</span>
                    <Input
                      type="number"
                      aria-label="Difference update delta v"
                      value={String(differenceConfig.updates[0].delta)}
                      onChange={(e) => {
                        const delta = Math.trunc(Number(e.target.value) || 0)
                        if (delta < -999_999 || delta > 999_999) {
                          setValidationError("Update delta must be within [-999999, 999999].")
                        } else {
                          setValidationError(null)
                        }
                        onChangeDifferenceConfig({
                          ...differenceConfig,
                          rectangles: differenceConfig.rectangles.map((r) => ({ ...r })),
                          updates: differenceConfig.updates.map((u, i) =>
                            i === 0 ? { ...u, delta } : { ...u },
                          ),
                        })
                      }}
                    />
                  </label>
                </>
              )}

            {isMatrixDifferenceMode(differenceConfig.mode) && (
              <>
                <label className="rabit-algo-input-field" style={{ minWidth: "220px" }}>
                  <span className="rabit-algo-input-field-label">
                    Matrix A (rows by ;)
                  </span>
                  <Input
                    type="text"
                    aria-label="Difference matrix input"
                    value={diffMatrixText}
                    onChange={(e) => {
                      const nextText = e.target.value
                      setDiffMatrixText(nextText)
                      const parsed = parsePrefixMatrixText(nextText)
                      if (!parsed.ok) {
                        setValidationError(parsed.error)
                        return
                      }
                      if (parsed.matrix.length === 0 || (parsed.matrix[0]?.length ?? 0) === 0) {
                        setValidationError("Matrix cannot be empty in 2D mode.")
                        return
                      }
                      setValidationError(null)
                      onChangeDifferenceConfig({
                        ...differenceConfig,
                        updates: differenceConfig.updates.map((u) => ({ ...u })),
                        rectangles: differenceConfig.rectangles.map((r) => ({ ...r })),
                        matrixText: nextText,
                      })
                    }}
                  />
                </label>

                {(differenceConfig.mode === "matrix-update" ||
                  differenceConfig.mode === "matrix-reconstruction") &&
                  differenceConfig.rectangles[0] && (
                    <>
                      {(["r1", "c1", "r2", "c2", "delta"] as const).map((fieldKey) => {
                        const rect = differenceConfig.rectangles[0]!
                        const labelMap = {
                          r1: "Top r1",
                          c1: "Left c1",
                          r2: "Bot r2",
                          c2: "Right c2",
                          delta: "Delta v",
                        }
                        return (
                          <label
                            key={fieldKey}
                            className="rabit-algo-input-field rabit-algo-input-field--target"
                          >
                            <span className="rabit-algo-input-field-label">
                              {labelMap[fieldKey]}
                            </span>
                            <Input
                              type="number"
                              aria-label={`Rectangle ${labelMap[fieldKey]}`}
                              value={String(rect[fieldKey])}
                              onChange={(e) => {
                                const val = Math.trunc(Number(e.target.value) || 0)
                                const nextRect: RectangleUpdateSpec = {
                                  ...rect,
                                  [fieldKey]: val,
                                }
                                const matParsed = parsePrefixMatrixText(diffMatrixText)
                                if (matParsed.ok && matParsed.matrix.length > 0) {
                                  const check = validateRectangleSpec({
                                    rectangle: nextRect,
                                    rows: matParsed.matrix.length,
                                    cols: matParsed.matrix[0]?.length ?? 0,
                                  })
                                  setValidationError(check.valid ? null : check.reason)
                                }
                                onChangeDifferenceConfig({
                                  ...differenceConfig,
                                  updates: differenceConfig.updates.map((u) => ({ ...u })),
                                  rectangles: differenceConfig.rectangles.map((r, i) =>
                                    i === 0 ? nextRect : { ...r },
                                  ),
                                })
                              }}
                            />
                          </label>
                        )
                      })}
                    </>
                  )}
              </>
            )}
          </>
        )}

        {targetValue !== undefined && (
          <label className="rabit-algo-input-field rabit-algo-input-field--target">
            <span className="rabit-algo-input-field-label">{targetLabel}</span>
            <Input
              type="number"
              aria-label={targetLabel}
              value={targetText}
              onChange={(e) => handleTargetChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSubmit()
                }
              }}
              placeholder="23"
            />
          </label>
        )}

        {jumpStrategy !== undefined && (
          <label className="rabit-algo-input-field rabit-algo-input-field--target">
            <span className="rabit-algo-input-field-label">
              {jumpStrategy === "automatic" ? "Jump size (√n)" : "Jump size"}
            </span>
            <Input
              type={jumpStrategy === "automatic" ? "text" : "number"}
              aria-label="Jump size"
              readOnly={jumpStrategy === "automatic"}
              value={
                jumpStrategy === "automatic"
                  ? derivedJumpSize !== null
                    ? String(derivedJumpSize)
                    : "—"
                  : jumpText
              }
              onChange={(e) => {
                const raw = e.target.value
                setJumpText(raw)
                const check = resolveJumpSize(
                  values.length,
                  "custom",
                  raw.trim() === "" ? undefined : Number(raw.trim()),
                )
                if (!check.ok) {
                  setValidationError(check.error ?? "Invalid custom jump size.")
                } else {
                  setValidationError(null)
                  if (check.jumpSize !== null) {
                    onChangeJumpSize?.(check.jumpSize)
                  }
                }
              }}
              placeholder={derivedJumpSize !== null ? String(derivedJumpSize) : "4"}
            />
          </label>
        )}

        {generating ? (
          <Button
            variant="outline"
            leading={<Icon name="stop" size={16} />}
            onClick={onCancelGeneration}
          >
            Cancel generation
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={
              Boolean(validationError) ||
              Boolean(unsortedViolation) ||
              !customJumpCheck.ok ||
              unsupportedRecursiveCombo ||
              emptyIndexedDeletion ||
              emptyPartialReversal ||
              invalidPartialReversal ||
              invalidRotationConfig ||
              invalidPrefixConfig ||
              invalidSuffixConfig
            }
            leading={<Icon name="play" size={16} />}
            onClick={handleSubmit}
          >
            Run trace
          </Button>
        )}
      </div>

      {rotationConfig && rotationPreview && (
        <div
          className="rabit-algo-row"
          data-testid="rotation-normalization-readout"
          style={{ gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}
        >
          <Badge tone="note">
            Requested: {rotationConfig.direction} {rotationConfig.distance}
          </Badge>
          <Badge tone="information">
            Normalized k = {rotationPreview.normalizedDistance}
          </Badge>
          <Badge tone="information">
            Effective left d = {rotationPreview.effectiveLeftDistance}
          </Badge>
          <Badge tone={rotationPreview.isNoOp ? "warning" : "success"}>
            {rotationPreview.isNoOp
              ? `No-op (${rotationPreview.noOpReason})`
              : `Active rotation · n = ${values.length}`}
          </Badge>
        </div>
      )}

      {prefixConfig && onChangePrefixConfig && (
        <div
          style={{ display: "grid", gap: "0.55rem" }}
          data-testid="prefix-mode-controls-footer"
        >
          {prefixConfig.mode === "multiple-queries" && (
            <RangeQueryBatchEditor
              testId="prefix-multiple-queries-editor"
              queries={prefixConfig.queries}
              maxIndex={Math.max(0, values.length - 1)}
              onChangeQueries={(nextQueries) =>
                onChangePrefixConfig({
                  ...prefixConfig,
                  queries: nextQueries,
                })
              }
            />
          )}

          {prefixConfig.hasBuiltSnapshot &&
            onExecutePrefixQueryOnly &&
            (prefixConfig.mode === "range-query" ||
              prefixConfig.mode === "range-average" ||
              prefixConfig.mode === "multiple-queries") && (
              <div className="rabit-algo-row" style={{ gap: "0.45rem", flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onExecutePrefixQueryOnly}
                >
                  Execute query on cached prefix O(1)
                </Button>
                <Badge tone="success">
                  Snapshot built · query-only avoids rebuild
                </Badge>
              </div>
            )}
        </div>
      )}

      {suffixConfig && onChangeSuffixConfig && (
        <div
          style={{ display: "grid", gap: "0.55rem" }}
          data-testid="suffix-mode-controls-footer"
        >
          {suffixConfig.mode === "multiple-queries" && (
            <RangeQueryBatchEditor
              testId="suffix-multiple-queries-editor"
              queries={suffixConfig.queries}
              maxIndex={Math.max(0, values.length - 1)}
              onChangeQueries={(nextQueries) =>
                onChangeSuffixConfig({
                  ...suffixConfig,
                  queries: nextQueries,
                })
              }
            />
          )}

          {suffixConfig.hasBuiltSnapshot &&
            onExecuteSuffixQueryOnly &&
            (suffixConfig.mode === "range-query" ||
              suffixConfig.mode === "suffix-average" ||
              suffixConfig.mode === "multiple-queries") && (
              <div className="rabit-algo-row" style={{ gap: "0.45rem", flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onExecuteSuffixQueryOnly}
                >
                  Execute query on cached suffix O(1)
                </Button>
                <Badge tone="success">
                  Snapshot built · query-only avoids rebuild
                </Badge>
              </div>
            )}
        </div>
      )}

      {twoPointersConfig && onChangeTwoPointersConfig && (
        <div
          style={{ display: "grid", gap: "0.55rem" }}
          data-testid="two-pointers-mode-controls"
        >
          <div className="rabit-algo-row" style={{ gap: "0.55rem", flexWrap: "wrap" }}>
            {(twoPointersConfig.mode === "pair-sum" ||
              twoPointersConfig.mode === "triplet-sum") && (
              <>
                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">Target sum</span>
                  <Input
                    type="number"
                    aria-label="Two pointers target sum"
                    value={String(twoPointersConfig.target)}
                    onChange={(e) => {
                      const nextTarget = Math.trunc(Number(e.target.value) || 0)
                      onChangeTwoPointersConfig({
                        ...twoPointersConfig,
                        target: Math.max(
                          TWO_POINTERS_INPUT_LIMITS.minTarget,
                          Math.min(TWO_POINTERS_INPUT_LIMITS.maxTarget, nextTarget),
                        ),
                      })
                    }}
                  />
                </label>

                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    fontSize: "0.8rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={twoPointersConfig.sortAndSearch}
                    onChange={(e) =>
                      onChangeTwoPointersConfig({
                        ...twoPointersConfig,
                        sortAndSearch: e.target.checked,
                      })
                    }
                  />
                  Sort ascending & preserve indices
                </label>

                {twoPointersConfig.mode === "pair-sum" && (
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      fontSize: "0.8rem",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={twoPointersConfig.findAllMatches}
                      onChange={(e) =>
                        onChangeTwoPointersConfig({
                          ...twoPointersConfig,
                          findAllMatches: e.target.checked,
                        })
                      }
                    />
                    Find all matches
                  </label>
                )}

                {twoPointersConfig.mode === "triplet-sum" && (
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      fontSize: "0.8rem",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={twoPointersConfig.uniqueTriplets}
                      onChange={(e) =>
                        onChangeTwoPointersConfig({
                          ...twoPointersConfig,
                          uniqueTriplets: e.target.checked,
                        })
                      }
                    />
                    Unique triplets only
                  </label>
                )}
              </>
            )}

            {twoPointersConfig.mode === "remove-element" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">Remove value</span>
                <Input
                  type="number"
                  aria-label="Removal target value"
                  value={String(twoPointersConfig.removeTargetValue)}
                  onChange={(e) => {
                    onChangeTwoPointersConfig({
                      ...twoPointersConfig,
                      removeTargetValue: Math.trunc(Number(e.target.value) || 0),
                    })
                  }}
                />
              </label>
            )}

            {twoPointersConfig.mode === "palindrome" && (
              <>
                <label className="rabit-algo-input-field" style={{ minWidth: "240px" }}>
                  <span className="rabit-algo-input-field-label">Input string</span>
                  <Input
                    type="text"
                    aria-label="Palindrome text input"
                    value={twoPointersConfig.textInput}
                    onChange={(e) =>
                      onChangeTwoPointersConfig({
                        ...twoPointersConfig,
                        textInput: e.target.value,
                      })
                    }
                  />
                </label>
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    fontSize: "0.8rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={twoPointersConfig.palindromeNormalize}
                    onChange={(e) =>
                      onChangeTwoPointersConfig({
                        ...twoPointersConfig,
                        palindromeNormalize: e.target.checked,
                      })
                    }
                  />
                  Alphanumeric NFKC normalize
                </label>
              </>
            )}

            {twoPointersConfig.mode === "array-reversal" && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Reversal strategy
                </span>
                <SelectField
                  label="Reversal strategy"
                  value={twoPointersConfig.reversalStrategy}
                  valueLabel={
                    twoPointersConfig.reversalStrategy === "recursive"
                      ? "Recursive"
                      : "Iterative O(1)"
                  }
                  options={[
                    { value: "iterative", label: "Iterative O(1)" },
                    { value: "recursive", label: "Recursive call stack" },
                  ]}
                  onValueChange={(nextVal) =>
                    onChangeTwoPointersConfig({
                      ...twoPointersConfig,
                      reversalStrategy:
                        nextVal === "recursive" ? "recursive" : "iterative",
                    })
                  }
                />
              </div>
            )}

            {(twoPointersConfig.mode === "merge-sorted" ||
              twoPointersConfig.mode === "sorted-intersection") && (
              <>
                <label className="rabit-algo-input-field" style={{ minWidth: "180px" }}>
                  <span className="rabit-algo-input-field-label">Sorted Array B</span>
                  <Input
                    type="text"
                    aria-label="Sorted array B input"
                    value={twoPointersConfig.arrayBText}
                    onChange={(e) =>
                      onChangeTwoPointersConfig({
                        ...twoPointersConfig,
                        arrayBText: e.target.value,
                      })
                    }
                  />
                </label>

                {twoPointersConfig.mode === "merge-sorted" ? (
                  <div className="rabit-algo-input-field">
                    <span className="rabit-algo-input-field-label" aria-hidden="true">
                      Merge direction
                    </span>
                    <SelectField
                      label="Merge direction"
                      value={twoPointersConfig.mergeDirection}
                      valueLabel={
                        twoPointersConfig.mergeDirection === "backward"
                          ? "Backward in-place"
                          : "Forward buffer"
                      }
                      options={[
                        { value: "forward", label: "Forward buffer O(m+n)" },
                        { value: "backward", label: "Backward in-place O(1)" },
                      ]}
                      onValueChange={(nextVal) =>
                        onChangeTwoPointersConfig({
                          ...twoPointersConfig,
                          mergeDirection:
                            nextVal === "backward" ? "backward" : "forward",
                        })
                      }
                    />
                  </div>
                ) : (
                  <div className="rabit-algo-input-field">
                    <span className="rabit-algo-input-field-label" aria-hidden="true">
                      Intersection mode
                    </span>
                    <SelectField
                      label="Intersection mode"
                      value={twoPointersConfig.intersectionMode}
                      valueLabel={
                        twoPointersConfig.intersectionMode === "multiset"
                          ? "Multiset"
                          : "Unique"
                      }
                      options={[
                        { value: "unique", label: "Unique values" },
                        { value: "multiset", label: "Multiset multiplicity" },
                      ]}
                      onValueChange={(nextVal) =>
                        onChangeTwoPointersConfig({
                          ...twoPointersConfig,
                          intersectionMode:
                            nextVal === "multiset" ? "multiset" : "unique",
                        })
                      }
                    />
                  </div>
                )}
              </>
            )}

            {twoPointersConfig.mode === "cycle-detection" && (
              <>
                <label className="rabit-algo-input-field" style={{ minWidth: "200px" }}>
                  <span className="rabit-algo-input-field-label">
                    Successor next[] (-1 = null)
                  </span>
                  <Input
                    type="text"
                    aria-label="Successor next indices"
                    value={twoPointersConfig.nextIndicesText}
                    onChange={(e) =>
                      onChangeTwoPointersConfig({
                        ...twoPointersConfig,
                        nextIndicesText: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="rabit-algo-input-field rabit-algo-input-field--num">
                  <span className="rabit-algo-input-field-label">Start node</span>
                  <Input
                    type="number"
                    min={0}
                    max={63}
                    aria-label="Cycle detection start index"
                    value={String(twoPointersConfig.cycleStartIndex)}
                    onChange={(e) =>
                      onChangeTwoPointersConfig({
                        ...twoPointersConfig,
                        cycleStartIndex: Math.max(0, Math.trunc(Number(e.target.value) || 0)),
                      })
                    }
                  />
                </label>
              </>
            )}
          </div>

          {(TWO_POINTERS_SORTED_MODES as readonly string[]).includes(
            twoPointersConfig.mode,
          ) &&
            !twoPointersConfig.sortAndSearch &&
            !isSortedAscending(values).sorted && (
              <InlineMessage variant="warning" title="Ascending sort required">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "0.55rem",
                  }}
                >
                  <span>
                    Mode <strong>{twoPointersConfig.mode}</strong> requires ascending
                    order unless Sort & Search preprocessing is enabled.
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const sorted = [...values].sort((a, b) => a - b)
                      onSortInput?.(sorted)
                    }}
                  >
                    Sort input ascending
                  </Button>
                </div>
              </InlineMessage>
            )}
        </div>
      )}

      {slidingWindowConfig && onChangeSlidingWindowConfig && (
        <div
          style={{ display: "grid", gap: "0.55rem" }}
          data-testid="sliding-window-mode-controls"
        >
          <div className="rabit-algo-row" style={{ gap: "0.55rem", flexWrap: "wrap" }}>
            {(SLIDING_WINDOW_FIXED_MODES as readonly string[]).includes(
              slidingWindowConfig.mode,
            ) && (
              <label className="rabit-algo-input-field rabit-algo-input-field--num">
                <span className="rabit-algo-input-field-label">Window K</span>
                <Input
                  type="number"
                  aria-label="Sliding window size K"
                  min={1}
                  max={Math.max(1, values.length)}
                  value={String(slidingWindowConfig.windowSize)}
                  onChange={(e) => {
                    const kVal = Math.trunc(Number(e.target.value) || 0)
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      windowSize: kVal,
                    })
                  }}
                />
              </label>
            )}

            {slidingWindowConfig.mode === "minimum-subarray-sum" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">Target sum (&ge;)</span>
                <Input
                  type="number"
                  aria-label="Minimum subarray target sum"
                  min={1}
                  max={SLIDING_WINDOW_INPUT_LIMITS.maxTargetSum}
                  value={String(slidingWindowConfig.targetSum)}
                  onChange={(e) => {
                    const nextT = Math.max(1, Math.trunc(Number(e.target.value) || 1))
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      targetSum: nextT,
                    })
                  }}
                />
              </label>
            )}

            {(slidingWindowConfig.mode === "maximum-consecutive-ones" ||
              slidingWindowConfig.mode === "character-replacement") && (
              <label className="rabit-algo-input-field rabit-algo-input-field--num">
                <span className="rabit-algo-input-field-label">
                  {slidingWindowConfig.mode === "maximum-consecutive-ones"
                    ? "Flip budget K"
                    : "Replacement K"}
                </span>
                <Input
                  type="number"
                  aria-label="Sliding window budget K"
                  min={0}
                  max={256}
                  value={String(slidingWindowConfig.budgetK)}
                  onChange={(e) => {
                    const bVal = Math.max(0, Math.trunc(Number(e.target.value) || 0))
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      budgetK: bVal,
                    })
                  }}
                />
              </label>
            )}

            {(slidingWindowConfig.mode === "at-most-k-distinct" ||
              slidingWindowConfig.mode === "exactly-k-distinct") && (
              <label className="rabit-algo-input-field rabit-algo-input-field--num">
                <span className="rabit-algo-input-field-label">Distinct K</span>
                <Input
                  type="number"
                  aria-label="Distinct character limit K"
                  min={0}
                  max={256}
                  value={String(slidingWindowConfig.distinctLimit)}
                  onChange={(e) => {
                    const dVal = Math.max(0, Math.trunc(Number(e.target.value) || 0))
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      distinctLimit: dVal,
                    })
                  }}
                />
              </label>
            )}

            {isSlidingWindowTextMode(slidingWindowConfig.mode) && (
              <label className="rabit-algo-input-field" style={{ minWidth: "220px" }}>
                <span className="rabit-algo-input-field-label">Text (Unicode)</span>
                <Input
                  type="text"
                  aria-label="Sliding window text input"
                  value={slidingWindowConfig.textInput}
                  onChange={(e) =>
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      textInput: e.target.value,
                    })
                  }
                />
              </label>
            )}

            {(slidingWindowConfig.mode === "permutation-in-string" ||
              slidingWindowConfig.mode === "find-anagrams" ||
              slidingWindowConfig.mode === "minimum-window-substring") && (
              <label className="rabit-algo-input-field" style={{ minWidth: "150px" }}>
                <span className="rabit-algo-input-field-label">Pattern</span>
                <Input
                  type="text"
                  aria-label="Sliding window pattern input"
                  value={slidingWindowConfig.patternInput}
                  onChange={(e) =>
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      patternInput: e.target.value,
                    })
                  }
                />
              </label>
            )}

            {slidingWindowConfig.mode === "longest-unique-substring" && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Variant
                </span>
                <SelectField
                  label="Unique substring strategy"
                  value={
                    slidingWindowConfig.variant === "last-seen-jump"
                      ? "last-seen-jump"
                      : "frequency-contraction"
                  }
                  valueLabel={
                    slidingWindowConfig.variant === "last-seen-jump"
                      ? "Last-seen O(1) jump"
                      : "Frequency contraction"
                  }
                  options={[
                    { value: "frequency-contraction", label: "Frequency contraction" },
                    { value: "last-seen-jump", label: "Last-seen O(1) jump" },
                  ]}
                  onValueChange={(nextVal) =>
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      variant:
                        nextVal === "last-seen-jump"
                          ? "last-seen-jump"
                          : "frequency-contraction",
                    })
                  }
                />
              </div>
            )}

            {slidingWindowConfig.mode === "character-replacement" && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Variant
                </span>
                <SelectField
                  label="Replacement max strategy"
                  value={
                    slidingWindowConfig.variant === "exact-frequency"
                      ? "exact-frequency"
                      : "historical-max"
                  }
                  valueLabel={
                    slidingWindowConfig.variant === "exact-frequency"
                      ? "Exact current max"
                      : "Historical max O(n)"
                  }
                  options={[
                    { value: "historical-max", label: "Historical max O(n)" },
                    { value: "exact-frequency", label: "Exact current max" },
                  ]}
                  onValueChange={(nextVal) =>
                    onChangeSlidingWindowConfig({
                      ...slidingWindowConfig,
                      variant:
                        nextVal === "exact-frequency"
                          ? "exact-frequency"
                          : "historical-max",
                    })
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {kadaneConfig && onChangeKadaneConfig && (
        <div
          style={{ display: "grid", gap: "0.55rem" }}
          data-testid="kadane-mode-controls"
        >
          <div className="rabit-algo-row" style={{ gap: "0.55rem", flexWrap: "wrap" }}>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Implementation
              </span>
              <SelectField
                label="Kadane implementation variant"
                value={kadaneConfig.variant}
                valueLabel={
                  KADANE_VARIANT_OPTIONS.find((v) => v.id === kadaneConfig.variant)?.label ??
                  kadaneConfig.variant
                }
                options={KADANE_VARIANT_OPTIONS.filter((v) =>
                  getAllowedVariantsForMode(kadaneConfig.mode).includes(v.id),
                ).map((v) => ({
                  value: v.id,
                  label: `${v.label} (${v.complexityTag})`,
                }))}
                onValueChange={(nextVar) =>
                  onChangeKadaneConfig({
                    ...kadaneConfig,
                    variant: nextVar as KadaneVariant,
                  })
                }
              />
            </div>

            {getAllowedPoliciesForMode(kadaneConfig.mode).length > 1 && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Subarray policy
                </span>
                <SelectField
                  label="Kadane subarray policy"
                  value={kadaneConfig.subarrayPolicy}
                  valueLabel={
                    KADANE_POLICY_OPTIONS.find((p) => p.id === kadaneConfig.subarrayPolicy)
                      ?.label ?? kadaneConfig.subarrayPolicy
                  }
                  options={KADANE_POLICY_OPTIONS.filter((p) =>
                    getAllowedPoliciesForMode(kadaneConfig.mode).includes(p.id),
                  ).map((p) => ({
                    value: p.id,
                    label: p.label,
                  }))}
                  onValueChange={(nextPolicy) =>
                    onChangeKadaneConfig({
                      ...kadaneConfig,
                      subarrayPolicy: nextPolicy as SubarrayPolicy,
                    })
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {dnfConfig && onChangeDnfConfig && (
        <div
          style={{ display: "grid", gap: "0.55rem" }}
          data-testid="dnf-mode-controls"
        >
          <div className="rabit-algo-row" style={{ gap: "0.55rem", flexWrap: "wrap" }}>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Partition Mode
              </span>
              <SelectField
                label="Dutch National Flag mode"
                value={dnfConfig.mode}
                valueLabel={
                  DNF_MODE_OPTIONS.find((m) => m.id === dnfConfig.mode)?.label ??
                  dnfConfig.mode
                }
                options={DNF_MODE_OPTIONS.map((m) => ({
                  value: m.id,
                  label: m.label,
                }))}
                onValueChange={(nextMode) =>
                  onChangeDnfConfig({
                    ...dnfConfig,
                    mode: nextMode as DNFMode,
                    variant:
                      nextMode === "partition-around-pivot" &&
                      dnfConfig.variant === "counting-overwrite"
                        ? "canonical"
                        : dnfConfig.variant,
                    pivot: nextMode === "sort-three-values" ? 1 : dnfConfig.pivot,
                  })
                }
              />
            </div>

            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Pivot
              </span>
              {dnfConfig.mode === "sort-three-values" ? (
                <Input
                  aria-label="Dutch National Flag pivot"
                  type="number"
                  value={1}
                  readOnly
                  disabled
                  style={{ width: "5.5rem" }}
                />
              ) : (
                <Input
                  aria-label="Dutch National Flag pivot"
                  type="number"
                  min={DNF_INPUT_LIMITS.minPivot}
                  max={DNF_INPUT_LIMITS.maxPivot}
                  value={dnfConfig.pivot}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10)
                    if (!Number.isFinite(parsed)) return
                    const clamped = Math.max(
                      DNF_INPUT_LIMITS.minPivot,
                      Math.min(DNF_INPUT_LIMITS.maxPivot, parsed),
                    )
                    onChangeDnfConfig({
                      ...dnfConfig,
                      pivot: clamped,
                    })
                  }}
                  style={{ width: "6.5rem" }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {differenceConfig && onChangeDifferenceConfig && (
        <div
          style={{ display: "grid", gap: "0.55rem" }}
          data-testid="difference-mode-controls-footer"
        >
          {(differenceConfig.mode === "multiple-updates" ||
            differenceConfig.mode === "direct-comparison" ||
            differenceConfig.mode === "boundary-cancellation" ||
            differenceConfig.mode === "range-coverage" ||
            differenceConfig.mode === "maximum-overlap") && (
            <RangeUpdateBatchEditor
              testId="difference-batch-updates-editor"
              updates={differenceConfig.updates}
              maxRight={
                differenceConfig.endpointConvention === "half-open"
                  ? values.length
                  : Math.max(0, values.length - 1)
              }
              convention={differenceConfig.endpointConvention}
              onChangeUpdates={(nextUpdates) =>
                onChangeDifferenceConfig({
                  ...differenceConfig,
                  rectangles: differenceConfig.rectangles.map((r) => ({ ...r })),
                  updates: nextUpdates,
                })
              }
            />
          )}

          {!isMatrixDifferenceMode(differenceConfig.mode) &&
            differenceConfig.mode !== "construction" &&
            onDifferenceAction && (
              <div className="rabit-algo-row" style={{ gap: "0.45rem", flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDifferenceAction("apply-update")}
                >
                  Record boundaries only (defer reconstruction)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDifferenceAction("reconstruct")}
                >
                  Reconstruct output now Θ(n)
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!differenceConfig.canUndo}
                  onClick={() => onDifferenceAction("undo")}
                >
                  Undo
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!differenceConfig.canRedo}
                  onClick={() => onDifferenceAction("redo")}
                >
                  Redo
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={differenceConfig.updates.length === 0}
                  onClick={() => onDifferenceAction("reset-updates")}
                >
                  Reset updates
                </Button>
              </div>
            )}
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          style={{
            padding: "0.5rem 0.75rem",
            borderRadius: "8px",
            border: "1px solid var(--destructive)",
            color: "var(--destructive)",
            fontSize: "0.8125rem",
          }}
        >
          {validationError}
        </div>
      )}

      {emptyPartialReversal && (
        <InlineMessage variant="warning" title="Partial range disabled for empty array">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span>
              An empty array has no valid range [start..end]. Switch to{" "}
              <strong>Full array</strong> to trace reversal on [].
            </span>
            {onChangeReversalConfig && reversalConfig && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setValidationError(null)
                  onChangeReversalConfig({
                    capacity: reversalConfig.capacity,
                    strategy: reversalConfig.strategy,
                    rangeKind: "full",
                    rangeStart: 0,
                    rangeEnd: 0,
                  })
                }}
              >
                Switch to Full array
              </Button>
            )}
          </div>
        </InlineMessage>
      )}

      {emptyIndexedDeletion && (
        <InlineMessage variant="warning" title="Indexed deletion disabled for empty array">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span>
              An empty array has no valid index in [0, n - 1]. Switch to{" "}
              <strong>First occurrence</strong> or <strong>All occurrences</strong> to trace deletion by value on [].
            </span>
            {onChangeDeletionConfig && deletionConfig && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setValidationError(null)
                  onChangeDeletionConfig({
                    capacity: deletionConfig.capacity,
                    deletionMode: "first-occurrence",
                    deletionIndex: 0,
                    targetValue: deletionConfig.targetValue,
                    shrinkPolicy: deletionConfig.shrinkPolicy,
                    positionPreset: deletionConfig.positionPreset,
                  })
                }}
              >
                Switch to value deletion
              </Button>
            )}
          </div>
        </InlineMessage>
      )}

      {unsortedViolation && (
        <InlineMessage variant="warning" title="Sorted input required">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span>
              Index {unsortedViolation.previousIndex} ({unsortedViolation.previousValue}) &gt;
              Index {unsortedViolation.index} ({unsortedViolation.value}). Non-decreasing sorted
              order is required before block or interval elimination.
            </span>
            <Button size="sm" variant="outline" onClick={handleSortAscendingClick}>
              Sort input ascending
            </Button>
            {linearSearchHref && (
              <Link href={linearSearchHref} style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                Use Linear Search instead
              </Link>
            )}
          </div>
        </InlineMessage>
      )}

      {unsupportedRecursiveCombo && (
        <InlineMessage variant="warning" title="Unsupported recursive boundary combination">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span>
              Recursive implementation currently supports <strong>Standard search</strong> only.
              Boundary and insertion-bound modes require Iterative execution.
            </span>
            {onChangeImplementation && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onChangeImplementation("iterative")}
              >
                Switch to Iterative
              </Button>
            )}
            {onChangeVariant && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onChangeVariant("standard")}
              >
                Switch to Standard search
              </Button>
            )}
          </div>
        </InlineMessage>
      )}

      {presetOptions.length > 0 && (
        <div className="rabit-algo-preset-grid">
          <div className="rabit-algo-input-field">
            <span className="rabit-algo-input-field-label">Preset</span>
            <SelectField
              label="Input preset"
              value={preset}
              valueLabel={selectedPresetLabel}
              onValueChange={(value) => {
                const p = value as InputPresetId
                setPreset(p)
                applyPreset(p)
              }}
              options={presetOptions.map((item) => ({
                value: item.id,
                label: item.label,
              }))}
            />
          </div>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Length</span>
            <Input
              type="number"
              aria-label="Generated array size"
              min={minLength}
              max={maxLength}
              value={arraySize}
              onChange={(e) => setArraySize(e.target.value)}
              title="Array length"
            />
          </label>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Min</span>
            <Input
              type="number"
              aria-label="Minimum generated value"
              value={minVal}
              onChange={(e) => setMinVal(e.target.value)}
              title="Min value"
            />
          </label>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Max</span>
            <Input
              type="number"
              aria-label="Maximum generated value"
              value={maxVal}
              onChange={(e) => setMaxVal(e.target.value)}
              title="Max value"
            />
          </label>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Seed</span>
            <Input
              type="number"
              aria-label="Random generator seed"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              title="Reproducible RNG seed"
            />
          </label>

          <Button
            variant="outline"
            onClick={() =>
              applyPreset(preset, (Number(seedInput) || 1337) + 1)
            }
          >
            Generate input
          </Button>
        </div>
      )}

      {showCellsEditor && (
        <div
          className="rabit-algo-row"
          style={{
            paddingTop: "0.45rem",
            borderTop: "1px solid var(--border)",
          }}
        >
          {values.map((val, idx) => (
            <div
              key={`cell-edit-${idx}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              <Input
                type="number"
                aria-label={`Element ${idx}`}
                style={{ width: "74px" }}
                value={String(val)}
                onChange={(e) => handleEditCell(idx, e.target.value)}
              />
              {(linkedListConfig || linkedListMutationConfig) && (
                <>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={`Move node ${idx + 1} left`}
                    disabled={idx === 0}
                    onClick={() => handleMoveElement(idx, -1)}
                  >
                    ←
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={`Move node ${idx + 1} right`}
                    disabled={idx === values.length - 1}
                    onClick={() => handleMoveElement(idx, 1)}
                  >
                    →
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove element ${idx}`}
                onClick={() => handleRemoveElement(idx)}
              >
                ×
              </Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={handleAddElement}>
            + Element
          </Button>
        </div>
      )}
    </div>
  )

  if (embedded) {
    return content
  }

  return <div className="rabit-algo-frame">{content}</div>
}
