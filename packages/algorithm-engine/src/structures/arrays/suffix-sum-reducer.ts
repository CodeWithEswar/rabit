import type { ArrayItemState, UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  EquilibriumStrategy,
  EquilibriumTarget,
  ProductStrategy,
  SuffixRepresentation,
  SuffixSumMode,
  SuffixSumVisualizationState,
} from "./suffix-sum-state"

function buildDefaultVersion(
  mode: SuffixSumMode,
  representation: SuffixRepresentation,
  values: readonly number[],
  extra = "",
): string {
  return `suffix:${mode}:${representation}:[${values.join(",")}]:${extra}`
}

export function createInitialSuffixSumState(
  options: {
    mode?: SuffixSumMode
    representation?: SuffixRepresentation
    equilibriumStrategy?: EquilibriumStrategy
    equilibriumTarget?: EquilibriumTarget
    productStrategy?: ProductStrategy
    values?: readonly number[]
    capacity?: number
    frequencyTarget?: number
    inputVersion?: string
  } = {},
): SuffixSumVisualizationState {
  const mode = options.mode ?? "construction"
  const representation = options.representation ?? "padded-inclusive"
  const equilibriumStrategy = options.equilibriumStrategy ?? "optimized"
  const equilibriumTarget = options.equilibriumTarget ?? "all"
  const productStrategy = options.productStrategy ?? "optimized"
  const values = options.values ? [...options.values] : []
  const capacity = Math.max(values.length, options.capacity ?? values.length)
  const items: ArrayItemState[] = values.map((value, idx) => ({
    id: `ss-${idx}`,
    value,
    initialIndex: idx,
  }))

  const needsSuffixArray =
    mode === "construction" ||
    mode === "range-query" ||
    mode === "multiple-queries" ||
    mode === "suffix-average" ||
    mode === "frequency-suffix" ||
    mode === "prefix-suffix" ||
    (mode === "equilibrium-index" && equilibriumStrategy === "precomputed")

  const suffixLen = needsSuffixArray
    ? representation === "padded-inclusive" ||
      mode === "frequency-suffix" ||
      mode === "prefix-suffix" ||
      (mode === "equilibrium-index" && equilibriumStrategy === "precomputed")
      ? values.length + 1
      : values.length
    : 0

  const prefixCompareLen =
    mode === "prefix-suffix" ||
    (mode === "equilibrium-index" && equilibriumStrategy === "precomputed")
      ? values.length + 1
      : 0

  const isProduct = mode === "product-except-self"

  return {
    mode,
    phase: "initial",
    representation,
    equilibriumStrategy,
    equilibriumTarget,
    productStrategy,
    inputVersion:
      options.inputVersion ??
      buildDefaultVersion(
        mode,
        representation,
        values,
        mode === "frequency-suffix" ? String(options.frequencyTarget ?? 0) : "",
      ),
    reusedSnapshot: false,
    direction: isProduct ? "forward" : "reverse",
    input: values,
    items,
    logicalLength: values.length,
    capacity,
    suffix: Array.from({ length: suffixLen }, () => null),
    prefixCompare: Array.from({ length: prefixCompareLen }, () => null),
    builtSnapshot: null,
    indicator:
      mode === "frequency-suffix"
        ? Array.from({ length: values.length }, () => null)
        : [],
    frequencyTarget: mode === "frequency-suffix" ? (options.frequencyTarget ?? 0) : null,
    activeInputIndex: null,
    activeSuffixIndex: null,
    inputOperand: null,
    rightOperand: null,
    activeQuery: null,
    activeQueryResult: null,
    queryHistory: [],
    splitBoundary: null,
    boundaryPrefixSum: null,
    boundarySuffixSum: null,
    boundaryTotalSum: null,
    equilibriumTotalSum: null,
    equilibriumLeftSum: null,
    equilibriumRightSum: null,
    equilibriumPivotIndex: null,
    equilibriumIndices: [],
    equilibriumMatched: null,
    partitionTotalSum: null,
    partitionBoundary: null,
    partitionLeftSum: null,
    partitionRightSum: null,
    partitionDifference: null,
    bestPartitionDifference: null,
    bestPartitionBoundaries: [],
    equalPartitionBoundaries: [],
    partitionProfile: [],
    productPass: "idle",
    productPrefixAcc: isProduct ? "1" : null,
    productSuffixAcc: isProduct ? "1" : null,
    productLeftBuffer:
      isProduct && productStrategy === "two-buffer"
        ? Array.from({ length: values.length }, () => null)
        : [],
    productRightBuffer:
      isProduct && productStrategy === "two-buffer"
        ? Array.from({ length: values.length }, () => null)
        : [],
    productOutput: isProduct ? Array.from({ length: values.length }, () => null) : [],
    constructionMetrics: {
      inputReads: 0,
      suffixReads: 0,
      additions: 0,
      subtractions: 0,
      suffixWrites: 0,
      sentinelWrites: 0,
      initializationWrites: 0,
      allocatedSlots: suffixLen + prefixCompareLen,
      equalityComparisons: 0,
    },
    queryMetrics: {
      suffixReads: 0,
      inputReads: 0,
      additions: 0,
      subtractions: 0,
      divisions: 0,
      completedQueries: 0,
    },
    equilibriumMetrics: {
      totalPassInputReads: 0,
      totalPassAdditions: 0,
      scanInputReads: 0,
      rightSumSubtractions: 0,
      equalityComparisons: 0,
      leftSumAdditions: 0,
      equilibriumIndicesFound: 0,
    },
    partitionMetrics: {
      totalPassInputReads: 0,
      totalPassAdditions: 0,
      scanInputReads: 0,
      leftSumAdditions: 0,
      rightSumSubtractions: 0,
      equalityComparisons: 0,
      partitionsEvaluated: 0,
      bestUpdates: 0,
    },
    productMetrics: {
      inputReads: 0,
      outputReads: 0,
      outputWrites: 0,
      prefixBufferWrites: 0,
      suffixBufferWrites: 0,
      bufferReads: 0,
      prefixMultiplications: 0,
      suffixMultiplications: 0,
      combinationMultiplications: 0,
      totalMultiplications: 0,
    },
    lastOperationDetails: null,
    history: [],
    result: null,
  }
}

export function cloneSuffixSumState(
  state: SuffixSumVisualizationState | null,
): SuffixSumVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    input: [...state.input],
    items: state.items.map((item) => ({ ...item })),
    suffix: [...state.suffix],
    prefixCompare: [...state.prefixCompare],
    builtSnapshot: state.builtSnapshot
      ? {
          ...state.builtSnapshot,
          suffix: [...state.builtSnapshot.suffix],
          prefix: state.builtSnapshot.prefix ? [...state.builtSnapshot.prefix] : undefined,
          constructionMetrics: { ...state.builtSnapshot.constructionMetrics },
        }
      : null,
    indicator: [...state.indicator],
    inputOperand: state.inputOperand ? { ...state.inputOperand } : null,
    rightOperand: state.rightOperand ? { ...state.rightOperand } : null,
    activeQuery: state.activeQuery ? { ...state.activeQuery } : null,
    activeQueryResult: state.activeQueryResult ? { ...state.activeQueryResult } : null,
    queryHistory: state.queryHistory.map((q) => ({ ...q })),
    equilibriumIndices: [...state.equilibriumIndices],
    bestPartitionBoundaries: [...state.bestPartitionBoundaries],
    equalPartitionBoundaries: [...state.equalPartitionBoundaries],
    partitionProfile: state.partitionProfile.map((p) => ({ ...p })),
    productLeftBuffer: [...state.productLeftBuffer],
    productRightBuffer: [...state.productRightBuffer],
    productOutput: [...state.productOutput],
    constructionMetrics: { ...state.constructionMetrics },
    queryMetrics: { ...state.queryMetrics },
    equilibriumMetrics: { ...state.equilibriumMetrics },
    partitionMetrics: { ...state.partitionMetrics },
    productMetrics: { ...state.productMetrics },
    lastOperationDetails: state.lastOperationDetails ? { ...state.lastOperationDetails } : null,
    history: state.history.map((h) => ({ ...h })),
    result: state.result
      ? {
          ...state.result,
          builtSuffix: [...state.result.builtSuffix],
          builtPrefix: state.result.builtPrefix ? [...state.result.builtPrefix] : null,
          queryResults: state.result.queryResults.map((q) => ({ ...q })),
          equilibriumIndices: state.result.equilibriumIndices ? [...state.result.equilibriumIndices] : null,
          equalPartitionBoundaries: state.result.equalPartitionBoundaries
            ? [...state.result.equalPartitionBoundaries]
            : null,
          bestPartitionBoundaries: state.result.bestPartitionBoundaries
            ? [...state.result.bestPartitionBoundaries]
            : null,
          productOutput: state.result.productOutput ? [...state.result.productOutput] : null,
        }
      : null,
  }
}

export function reduceSuffixSumUniversalEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  if (
    !event.type.startsWith("suffix.") &&
    event.type !== "prefix.suffix.boundary-selected" &&
    !event.type.startsWith("equilibrium.") &&
    !event.type.startsWith("partition.") &&
    !event.type.startsWith("product.")
  ) {
    return false
  }

  let ss = state.suffixSumState

  switch (event.type) {
    case "suffix.initialized": {
      const p = event.payload
      ss = createInitialSuffixSumState({
        mode: p.mode,
        representation: p.representation,
        equilibriumStrategy: p.equilibriumStrategy,
        equilibriumTarget: p.equilibriumTarget,
        productStrategy: p.productStrategy,
        values: p.input,
        capacity: p.capacity,
        frequencyTarget: p.frequencyTarget ?? undefined,
        inputVersion: p.inputVersion,
      })
      ss.reusedSnapshot = p.reusedSnapshot
      if (p.reusedSnapshot && p.prefilledSuffix) {
        ss.suffix = [...p.prefilledSuffix]
        if (p.prefilledPrefixCompare) {
          ss.prefixCompare = [...p.prefilledPrefixCompare]
        }
        ss.builtSnapshot = {
          inputVersion: p.inputVersion,
          representation: p.representation,
          logicalLength: p.input.length,
          direction: "reverse",
          suffix: [...p.prefilledSuffix],
          prefix: p.prefilledPrefixCompare ? [...p.prefilledPrefixCompare] : undefined,
          algorithmVersion: "20.3.07",
          constructionMetrics: { ...ss.constructionMetrics },
        }
        ss.phase = "suffix_built"
      } else {
        ss.phase = "initial"
      }
      ss.constructionMetrics.initializationWrites += p.initializationWrites
      ss.constructionMetrics.sentinelWrites += p.sentinelWrites
      ss.constructionMetrics.suffixWrites += p.initialSuffixWrites
      ss.lastOperationDetails = {
        label: p.reusedSnapshot ? "Snapshot reused" : "Suffix initialized",
        detail: p.reusedSnapshot
          ? `Reused cached ${p.representation} suffix snapshot without rebuilding.`
          : `Prepared ${p.mode} (${p.representation}) across ${p.input.length} logical elements (capacity ${p.capacity}).`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: null,
        suffixIndex: null,
        operation: p.reusedSnapshot ? "Reuse snapshot" : "Initialize",
        explanation: ss.lastOperationDetails.detail,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.construction.started": {
      if (!ss) return false
      ss.direction = "reverse"
      ss.phase =
        ss.mode === "frequency-suffix" ? "building_frequency" : "building_suffix"
      ss.lastOperationDetails = {
        label: "Reverse scan started",
        detail: `Traversing right-to-left using ${event.payload.representation} recurrence.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.operand.read": {
      if (!ss) return false
      const p = event.payload
      ss.activeInputIndex = p.inputIndex
      ss.inputOperand = { index: p.inputIndex, value: p.inputValue }
      ss.rightOperand =
        p.nextSuffixIndex !== null && p.nextSuffixValue !== null
          ? { index: p.nextSuffixIndex, value: p.nextSuffixValue }
          : null
      if (ss.mode !== "frequency-suffix") {
        ss.constructionMetrics.inputReads += 1
      }
      if (p.nextSuffixIndex !== null) {
        ss.constructionMetrics.suffixReads += 1
      }
      ss.lastOperationDetails = {
        label: "Read operands",
        formula:
          p.nextSuffixIndex !== null
            ? `A[${p.inputIndex}] = ${p.inputValue}, S[${p.nextSuffixIndex}] = ${p.nextSuffixValue}`
            : `A[${p.inputIndex}] = ${p.inputValue}`,
        detail: "Loaded reverse accumulation operands.",
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.frequency.indicator-computed": {
      if (!ss) return false
      const p = event.payload
      if (p.index >= 0 && p.index < ss.indicator.length) {
        ss.indicator[p.index] = p.bit
      }
      ss.constructionMetrics.inputReads += 1
      ss.constructionMetrics.equalityComparisons += 1
      ss.activeInputIndex = p.index
      ss.lastOperationDetails = {
        label: "Indicator evaluation",
        formula: `B[${p.index}] = (${p.value} == ${p.target}) = ${p.bit}`,
        detail:
          p.bit === 1
            ? `Element A[${p.index}] matches target ${p.target}.`
            : `Element A[${p.index}] differs from target ${p.target}.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.value.computed": {
      if (!ss) return false
      const p = event.payload
      if (p.index >= 0 && p.index < ss.suffix.length) {
        ss.suffix[p.index] = p.value
      }
      ss.activeSuffixIndex = p.index
      ss.constructionMetrics.suffixWrites += 1
      if (p.isSentinel) {
        ss.constructionMetrics.sentinelWrites += 1
      } else if (p.nextSuffixValue !== null) {
        ss.constructionMetrics.additions += 1
      }
      ss.lastOperationDetails = {
        label: p.isSentinel ? "Write sentinel" : "Write suffix cell",
        formula: p.formulaText,
        detail: p.isSentinel
          ? `Initialized empty suffix sentinel at S[${p.index}] = ${p.value}.`
          : `Computed S[${p.index}] = ${p.value} via reverse addition.`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: ss.activeInputIndex,
        suffixIndex: p.index,
        operation: p.isSentinel ? "Sentinel" : "Write S[i]",
        explanation: p.formulaText,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.construction.completed": {
      if (!ss) return false
      const p = event.payload
      ss.suffix = [...p.suffix]
      ss.phase = "suffix_built"
      ss.activeInputIndex = null
      ss.activeSuffixIndex = null
      ss.inputOperand = null
      ss.rightOperand = null
      ss.builtSnapshot = {
        inputVersion: ss.inputVersion,
        representation: p.representation,
        logicalLength: ss.logicalLength,
        direction: "reverse",
        suffix: [...p.suffix],
        prefix: ss.prefixCompare.every((v) => v !== null)
          ? (ss.prefixCompare as number[])
          : undefined,
        algorithmVersion: "20.3.07",
        constructionMetrics: { ...ss.constructionMetrics },
      }
      ss.lastOperationDetails = {
        label: "Suffix built",
        formula: `[${p.suffix.join(", ")}]`,
        detail: `Constructed immutable ${p.representation} suffix snapshot.`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: null,
        suffixIndex: null,
        operation: "Build complete",
        explanation: `[${p.suffix.join(", ")}]`,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.query.started": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "querying_range"
      ss.activeQuery = { id: p.queryId, left: p.left, right: p.right }
      ss.inputOperand = null
      ss.rightOperand = null
      ss.lastOperationDetails = {
        label: p.isSuffixAverage ? "Suffix average query" : "Range query started",
        formula: `[${p.left}, ${p.right}] (${p.representation})`,
        detail: `Inspecting precomputed suffix entries for interval [${p.left}, ${p.right}].`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.query.operand-read": {
      if (!ss) return false
      const p = event.payload
      if (p.source === "input") {
        ss.queryMetrics.inputReads += 1
        ss.inputOperand = { index: p.index, value: p.value }
      } else {
        ss.queryMetrics.suffixReads += 1
        if (p.operandRole === "left-bound" || p.operandRole === "singleton") {
          ss.activeSuffixIndex = p.index
        } else {
          ss.rightOperand = { index: p.index, value: p.value }
        }
      }
      ss.lastOperationDetails = {
        label: "Read query operand",
        formula: `${p.source === "input" ? "A" : "S"}[${p.index}] = ${p.value}`,
        detail: `Read ${p.operandRole} operand from ${p.source}.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.query.subtracted": {
      if (!ss) return false
      const p = event.payload
      ss.queryMetrics.subtractions += 1
      ss.lastOperationDetails = {
        label: "Cancel trailing suffix",
        formula: `${p.leftVal} - ${p.rightVal} = ${p.sum}`,
        detail: `Removed trailing region past index ${p.right}.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.query.completed": {
      if (!ss) return false
      const res = event.payload.result
      ss.phase = "query_completed"
      ss.activeQueryResult = res
      ss.queryHistory.push(res)
      ss.queryMetrics.completedQueries += 1
      if (res.additions > 0) ss.queryMetrics.additions += res.additions
      if (res.divisions > 0) ss.queryMetrics.divisions += res.divisions
      ss.lastOperationDetails = {
        label: "Query result ready",
        formula: res.formulaText,
        detail: `Verified query [${res.left}, ${res.right}] sum = ${res.sum} (average ${res.average.toFixed(4)}).`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: res.left,
        suffixIndex: res.right,
        operation: `Query [${res.left},${res.right}]`,
        explanation: res.formulaText,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.snapshot.invalidated": {
      if (!ss) return false
      ss.builtSnapshot = null
      ss.reusedSnapshot = false
      ss.phase = "invalidated"
      ss.lastOperationDetails = {
        label: "Snapshot invalidated",
        detail: event.payload.reason,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "prefix.suffix.boundary-selected": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "comparing_prefix_suffix"
      if (p.boundary >= 0 && p.boundary < ss.prefixCompare.length) {
        ss.prefixCompare[p.boundary] = p.prefixSum
      }
      if (p.boundary >= 0 && p.boundary < ss.suffix.length) {
        ss.suffix[p.boundary] = p.suffixSum
      }
      ss.splitBoundary = p.boundary
      ss.boundaryPrefixSum = p.prefixSum
      ss.boundarySuffixSum = p.suffixSum
      ss.boundaryTotalSum = p.totalSum
      ss.lastOperationDetails = {
        label: `Boundary k = ${p.boundary}`,
        formula: `P[${p.boundary}] + S[${p.boundary}] = ${p.prefixSum} + ${p.suffixSum} = ${p.totalSum}`,
        detail: `Disjoint prefix [0..${p.boundary - 1}] and suffix [${p.boundary}..n-1] sum to TotalSum ${p.totalSum}.`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: p.boundary < ss.logicalLength ? p.boundary : null,
        suffixIndex: p.boundary,
        operation: `Split k=${p.boundary}`,
        explanation: `P[${p.boundary}] (${p.prefixSum}) + S[${p.boundary}] (${p.suffixSum}) = ${p.totalSum}`,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "equilibrium.total-sum.completed": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "scanning_equilibrium"
      ss.direction = "forward"
      ss.equilibriumTotalSum = p.totalSum
      ss.equilibriumLeftSum = 0
      ss.equilibriumMetrics.totalPassInputReads += p.inputReads
      ss.equilibriumMetrics.totalPassAdditions += p.additions
      ss.lastOperationDetails = {
        label: "Total sum computed",
        formula: `T = ${p.totalSum}`,
        detail: `Computed full sum T = ${p.totalSum} across ${p.inputReads} reads.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "equilibrium.pivot.selected": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "scanning_equilibrium"
      ss.activeInputIndex = p.index
      ss.equilibriumPivotIndex = p.index
      ss.equilibriumLeftSum = p.leftSum
      ss.equilibriumRightSum = p.rightSum
      ss.equilibriumMatched = null
      if (p.strategy === "optimized") {
        ss.equilibriumMetrics.scanInputReads += 1
        ss.equilibriumMetrics.rightSumSubtractions += 2
      }
      ss.lastOperationDetails = {
        label: `Pivot i = ${p.index}`,
        formula: `left=${p.leftSum}, pivot=A[${p.index}]=${p.value}, right=${p.rightSum}`,
        detail:
          p.strategy === "optimized"
            ? `Computed right = ${ss.equilibriumTotalSum} - ${p.leftSum} - ${p.value} = ${p.rightSum}.`
            : `Read P[${p.index}] = ${p.leftSum} and S[${p.index + 1}] = ${p.rightSum}.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "equilibrium.sums.compared": {
      if (!ss) return false
      const p = event.payload
      ss.equilibriumMatched = p.matched
      ss.equilibriumMetrics.equalityComparisons += 1
      ss.lastOperationDetails = {
        label: p.matched ? "Equilibrium match!" : "Mismatch",
        formula: `${p.leftSum} ${p.matched ? "==" : "!="} ${p.rightSum}`,
        detail: p.matched
          ? `Strictly left sum ${p.leftSum} matches strictly right sum ${p.rightSum} excluding A[${p.index}].`
          : `Left sum ${p.leftSum} differs from right sum ${p.rightSum}.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "equilibrium.index.found": {
      if (!ss) return false
      const p = event.payload
      ss.equilibriumIndices = [...p.indices]
      ss.equilibriumMetrics.equilibriumIndicesFound += 1
      ss.lastOperationDetails = {
        label: `Recorded equilibrium ${p.index}`,
        formula: `Equilibria = [${p.indices.join(", ")}]`,
        detail: `Appended verified equilibrium index ${p.index} (${p.leftSum} == ${p.rightSum}).`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: p.index,
        suffixIndex: p.index + 1,
        operation: `Equilibrium ${p.index}`,
        explanation: `left=${p.leftSum} == right=${p.rightSum}`,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "equilibrium.left-sum.updated": {
      if (!ss) return false
      const p = event.payload
      ss.equilibriumLeftSum = p.nextLeftSum
      ss.equilibriumMetrics.leftSumAdditions += 1
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "partition.boundary.selected": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "scanning_partition"
      ss.direction = "forward"
      ss.partitionBoundary = p.boundary
      ss.partitionTotalSum = p.totalSum
      ss.partitionMetrics.partitionsEvaluated += 1
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "partition.sums.computed": {
      if (!ss) return false
      const p = event.payload
      ss.partitionLeftSum = p.leftSum
      ss.partitionRightSum = p.rightSum
      ss.partitionMetrics.scanInputReads += 1
      ss.partitionMetrics.leftSumAdditions += 1
      ss.partitionMetrics.rightSumSubtractions += 1
      ss.lastOperationDetails = {
        label: `Split k = ${p.boundary}`,
        formula: `left=${p.leftSum}, right=${p.rightSum}`,
        detail: `Nonempty left [0..${p.boundary - 1}] = ${p.leftSum}; right [${p.boundary}..n-1] = ${p.rightSum}.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "partition.difference.computed": {
      if (!ss) return false
      const p = event.payload
      ss.partitionDifference = p.difference
      ss.partitionMetrics.equalityComparisons += 1
      ss.partitionProfile.push({
        boundary: p.boundary,
        leftSum: p.leftSum,
        rightSum: p.rightSum,
        difference: p.difference,
      })
      if (p.isEqual && ss.mode === "equal-partition") {
        ss.equalPartitionBoundaries.push(p.boundary)
      }
      ss.lastOperationDetails = {
        label: `Difference D(${p.boundary}) = ${p.difference}`,
        formula: `|${p.leftSum} - ${p.rightSum}| = ${p.difference}`,
        detail: p.isEqual
          ? `Exact equal partition found at boundary k = ${p.boundary}.`
          : `Partition imbalance at k = ${p.boundary} equals ${p.difference}.`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: p.boundary - 1,
        suffixIndex: p.boundary,
        operation: `D(${p.boundary})=${p.difference}`,
        explanation: `|${p.leftSum} - ${p.rightSum}| = ${p.difference}`,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "partition.best.updated": {
      if (!ss) return false
      const p = event.payload
      ss.bestPartitionDifference = p.bestDifference
      ss.bestPartitionBoundaries = [...p.bestBoundaries]
      ss.partitionMetrics.bestUpdates += 1
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "product.prefix.updated": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "product_prefix_pass"
      ss.productPass = "prefix"
      ss.direction = "forward"
      ss.activeInputIndex = p.index
      ss.productPrefixAcc = p.nextPrefixAcc
      if (p.strategy === "two-buffer") {
        ss.productLeftBuffer[p.index] = p.writtenPrefix
        ss.productMetrics.prefixBufferWrites += 1
      } else {
        ss.productOutput[p.index] = p.writtenPrefix
        ss.productMetrics.outputWrites += 1
      }
      ss.productMetrics.inputReads += 1
      ss.productMetrics.prefixMultiplications += 1
      ss.productMetrics.totalMultiplications += 1
      ss.lastOperationDetails = {
        label: `Prefix product [${p.index}]`,
        formula: `${p.strategy === "two-buffer" ? `L[${p.index}]` : `result[${p.index}]`} = ${p.writtenPrefix}; prefix *= ${p.inputValue} -> ${p.nextPrefixAcc}`,
        detail: `Recorded exclusive prefix product before index ${p.index}.`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: p.index,
        suffixIndex: null,
        operation: `Prefix * [${p.index}]`,
        explanation: `${p.writtenPrefix} (acc -> ${p.nextPrefixAcc})`,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "product.suffix.updated": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "product_suffix_pass"
      ss.productPass = "suffix"
      ss.direction = "reverse"
      ss.activeInputIndex = p.index
      ss.productSuffixAcc = p.nextSuffixAcc
      ss.productMetrics.inputReads += 1
      ss.productMetrics.suffixMultiplications += 1
      if (p.strategy === "two-buffer") {
        ss.productRightBuffer[p.index] = p.writtenSuffix
        ss.productMetrics.suffixBufferWrites += 1
        ss.productMetrics.totalMultiplications += 1
      } else {
        ss.productOutput[p.index] = p.writtenSuffix
        ss.productMetrics.outputReads += 1
        ss.productMetrics.outputWrites += 1
        ss.productMetrics.combinationMultiplications += 1
        ss.productMetrics.totalMultiplications += 2
      }
      ss.lastOperationDetails = {
        label: `Suffix product [${p.index}]`,
        formula:
          p.strategy === "two-buffer"
            ? `R[${p.index}] = ${p.writtenSuffix}; suffix *= ${p.inputValue} -> ${p.nextSuffixAcc}`
            : `result[${p.index}] = ${p.writtenSuffix}; suffix *= ${p.inputValue} -> ${p.nextSuffixAcc}`,
        detail: `Applied exclusive suffix product strictly right of index ${p.index}.`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: p.index,
        suffixIndex: p.index,
        operation: `Suffix * [${p.index}]`,
        explanation: `${p.writtenSuffix} (acc -> ${p.nextSuffixAcc})`,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "product.output.combined": {
      if (!ss) return false
      const p = event.payload
      ss.phase = "product_combine_pass"
      ss.productPass = "combine"
      ss.direction = "forward"
      ss.activeInputIndex = p.index
      ss.productOutput[p.index] = p.outputValue
      ss.productMetrics.bufferReads += 2
      ss.productMetrics.outputWrites += 1
      ss.productMetrics.combinationMultiplications += 1
      ss.productMetrics.totalMultiplications += 1
      ss.lastOperationDetails = {
        label: `Combine B[${p.index}]`,
        formula: `B[${p.index}] = ${p.prefixValue} * ${p.suffixValue} = ${p.outputValue}`,
        detail: `Multiplied exclusive prefix product L[${p.index}] by exclusive suffix product R[${p.index}].`,
      }
      ss.history.push({
        stepIndex: event.stepIndex,
        phase: ss.phase,
        inputIndex: p.index,
        suffixIndex: p.index,
        operation: `B[${p.index}]`,
        explanation: `${p.prefixValue} * ${p.suffixValue} = ${p.outputValue}`,
      })
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    case "suffix.result": {
      if (!ss) return false
      const summary = event.payload.summary
      ss.phase = "completed"
      ss.activeInputIndex = null
      ss.activeSuffixIndex = null
      ss.inputOperand = null
      ss.rightOperand = null
      if (summary.builtPrefix) {
        ss.prefixCompare = [...summary.builtPrefix]
      }
      if (summary.builtSuffix && summary.builtSuffix.length > 0) {
        ss.suffix = [...summary.builtSuffix]
      }
      if (ss.mode === "product-except-self") {
        ss.productPass = "completed"
      }
      if (summary.equilibriumIndices) {
        ss.equilibriumIndices = [...summary.equilibriumIndices]
      }
      if (summary.equalPartitionBoundaries) {
        ss.equalPartitionBoundaries = [...summary.equalPartitionBoundaries]
      }
      if (summary.bestPartitionBoundaries) {
        ss.bestPartitionBoundaries = [...summary.bestPartitionBoundaries]
        ss.bestPartitionDifference = summary.minimumPartitionDifference
      }
      ss.result = summary
      ss.lastOperationDetails = {
        label: "Completed",
        detail: `Finished Suffix Sum (${summary.mode}) using ${summary.representation}.`,
      }
      state.items = [...ss.items]
      state.slots = ss.items.map((el) => ({ ...el }))
      state.suffixSumState = ss
      return true
    }

    default:
      return false
  }
}

export function syncSuffixSumUniversalSharedEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  const ss = state.suffixSumState
  if (!ss) return
  if (event.type === "execution.started") {
    state.activeIndices = []
    state.pointers = {}
  } else if (ss.activeInputIndex !== null) {
    state.activeIndices = [ss.activeInputIndex]
  } else {
    state.activeIndices = []
  }
  if (ss.activeQueryResult) {
    state.activeRangeBounds = [
      ss.activeQueryResult.left,
      ss.activeQueryResult.right,
    ]
  } else if (ss.activeQuery) {
    state.activeRangeBounds = [ss.activeQuery.left, ss.activeQuery.right]
  }
}
