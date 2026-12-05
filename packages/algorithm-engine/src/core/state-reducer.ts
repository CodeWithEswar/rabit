import type {
  ArrayItemState,
  UniversalVisualizationState,
  VariableEntry,
} from "./contracts"
import type { ExecutionEvent } from "./events"
import { applyMetricDeltas, createEmptyMetrics } from "../metrics/operation-counter"
import {
  cloneMergeState,
  reduceMergeMemoryEvent,
} from "../structures/memory/memory-reducer"
import {
  cloneCountingState,
  reduceCountingEvent,
} from "../structures/counting/counting-reducer"
import {
  cloneRadixState,
  reduceRadixEvent,
} from "../structures/radix/radix-reducer"
import {
  cloneBucketState,
  reduceBucketEvent,
  reduceBucketNestedEvent,
} from "../structures/bucket/bucket-reducer"
import {
  cloneShellState,
  reduceShellEvent,
  syncShellSharedEvent,
} from "../structures/shell/shell-reducer"
import {
  cloneCocktailState,
  reduceCocktailEvent,
  syncCocktailSharedEvent,
} from "../structures/bidirectional/cocktail-reducer"
import {
  cloneCombState,
  reduceCombEvent,
  syncCombSharedEvent,
} from "../structures/gap/comb-reducer"
import {
  cloneSearchState,
  reduceSearchEvent,
  syncSearchSharedEvent,
} from "../structures/search/search-reducer"
import {
  cloneBinarySearchState,
  reduceBinarySearchEvent,
  syncBinarySearchSharedEvent,
} from "../structures/search/binary-search-reducer"
import {
  cloneJumpSearchState,
  reduceJumpSearchEvent,
  syncJumpSearchSharedEvent,
} from "../structures/search/jump-search-reducer"
import {
  cloneInterpolationSearchState,
  reduceInterpolationSearchEvent,
  syncInterpolationSearchSharedEvent,
} from "../structures/search/interpolation-search-reducer"
import {
  cloneExponentialSearchState,
  reduceExponentialSearchEvent,
  syncExponentialSearchSharedEvent,
} from "../structures/search/exponential-search-reducer"
import {
  cloneFibonacciSearchState,
  reduceFibonacciSearchEvent,
  syncFibonacciSearchSharedEvent,
} from "../structures/search/fibonacci-search-reducer"
import {
  cloneTernarySearchState,
  reduceTernarySearchEvent,
  syncTernarySearchSharedEvent,
} from "../structures/search/ternary-search-reducer"
import {
  cloneHashSearchState,
  reduceHashSearchEvent,
  syncHashSearchSharedEvent,
} from "../structures/search/hash-search-reducer"
import {
  cloneArrayTraversalState,
  reduceArrayTraversalEvent,
  syncArrayTraversalSharedEvent,
} from "../structures/arrays/array-traversal-reducer"
import {
  cloneArrayInsertionState,
  reduceArrayInsertionEvent,
  syncArrayInsertionSharedEvent,
} from "../structures/arrays/array-insertion-reducer"
import {
  cloneArrayDeletionState,
  reduceArrayDeletionEvent,
  syncArrayDeletionSharedEvent,
} from "../structures/arrays/array-deletion-reducer"
import {
  cloneArrayReversalState,
  reduceArrayReversalEvent,
  syncArrayReversalSharedEvent,
} from "../structures/arrays/array-reversal-reducer"
import {
  cloneArrayRotationState,
  reduceArrayRotationEvent,
  syncArrayRotationSharedEvent,
} from "../structures/arrays/array-rotation-reducer"
import {
  clonePrefixSumState,
  reducePrefixSumUniversalEvent,
  syncPrefixSumUniversalSharedEvent,
} from "../structures/arrays/prefix-sum-reducer"
import {
  cloneSuffixSumState,
  reduceSuffixSumUniversalEvent,
  syncSuffixSumUniversalSharedEvent,
} from "../structures/arrays/suffix-sum-reducer"
import {
  cloneDifferenceArrayState,
  reduceDifferenceArrayUniversalEvent,
  syncDifferenceArrayUniversalSharedEvent,
} from "../structures/arrays/difference-array-reducer"
import {
  cloneTwoPointersState,
  syncTwoPointersUniversalSharedEvent,
} from "../structures/arrays/two-pointers-reducer"
import {
  cloneSlidingWindowState,
  syncSlidingWindowUniversalSharedEvent,
} from "../structures/arrays/sliding-window-reducer"
import {
  cloneKadaneState,
  syncKadaneUniversalSharedEvent,
} from "../structures/arrays/kadane-reducer"
import {
  cloneDNFState,
  syncDNFUniversalSharedEvent,
} from "../structures/arrays/dnf-reducer"
import {
  cloneLinkedListVisualizationState,
  reduceLinkedListEvent,
  syncLinkedListMetricsFromState,
} from "../structures/linked-list/reducer"
import {
  cloneHeapState,
  reduceHeapEvent,
} from "../structures/heap/heap-reducer"
import {
  clonePartitionState,
  reducePartitionEvent,
} from "../structures/partition/partition-reducer"
import {
  cloneRecursionNodes,
  reduceRecursionEvent,
} from "../structures/recursion/recursion-reducer"

export function createInitialArrayState(
  values: readonly number[],
  initialSummary = "Ready to execute.",
  variant?: string,
): UniversalVisualizationState {
  const n = values.length
  const initialItems = values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))
  return {
    items: initialItems,
    slots: initialItems.map((item) => ({ ...item })),
    heldKey: null,
    holeIndex: null,
    insertionIndex: null,
    pointers: {},
    ranges: {},
    activeIndices: [],
    readingIndex: null,
    writingIndex: null,
    comparingIndices: null,
    swappingIndices: null,
    activeShiftIndices: null,
    completedIndices: [],
    minIndex: null,
    sortedPrefixLength: 0,
    skippedSwapsCount: 0,
    candidateUpdatesCount: 0,
    selectionConfirmed: false,
    candidateHistory: [],
    insertionHistory: [],
    recursionFrames: [],
    recursionNodes: {},
    recursionRootId: null,
    activeRecursionFrameId: null,
    mergeState: null,
    completedMergeLevels: [],
    partitionState: null,
    completedPartitions: [],
    lastPartitionInvariant: null,
    lastPivotComparisonNote: null,
    pivotStrategy: null,
    heapMode: null,
    heapState: null,
    countingState: null,
    radixState: null,
    bucketState: null,
    shellState: null,
    cocktailState: null,
    combState: null,
    searchState: null,
    binarySearchState: null,
    jumpSearchState: null,
    interpolationSearchState: null,
    exponentialSearchState: null,
    fibonacciSearchState: null,
    ternarySearchState: null,
    hashSearchState: null,
    arrayTraversalState: null,
    arrayInsertionState: null,
    arrayDeletionState: null,
    arrayReversalState: null,
    arrayRotationState: null,
    prefixSumState: null,
    suffixSumState: null,
    differenceArrayState: null,
    twoPointersState: null,
    slidingWindowState: null,
    kadaneState: null,
    dnfState: null,
    linkedListState: null,
    currentAuxiliarySlots: 0,
    peakAuxiliarySlots: 0,
    cumulativeAuxiliarySlots: 0,
    activeRangeBounds: null,
    activeMidpoint: null,
    visitedNodeIds: [],
    currentNodeId: null,
    variables: {},
    callStack: [],
    memoryBlocks: [],
    metrics: createEmptyMetrics(),
    currentPass: 0,
    completedPasses: 0,
    totalPossiblePasses: Math.max(0, n - 1),
    sortedFromIndex: n,
    swappedInPass: null,
    earlyExited: false,
    variant,
    lastComparisonOutcome: null,
    passMatrixRows: [
      {
        passNumber: 0,
        stepIndex: -1,
        values: [...values],
        swapped: null,
        sortedFromIndex: n,
        sortedPrefixLength: 0,
        label: "Initial",
      },
    ],
    lastExplanation: initialSummary,
    phase: "initial",
  }
}

export function cloneVisualizationState(
  state: Readonly<UniversalVisualizationState>,
): UniversalVisualizationState {
  const clonedPointers: UniversalVisualizationState["pointers"] = {}
  for (const [k, v] of Object.entries(state.pointers)) {
    clonedPointers[k] = { ...v }
  }
  const clonedRanges: UniversalVisualizationState["ranges"] = {}
  for (const [k, v] of Object.entries(state.ranges)) {
    clonedRanges[k] = { ...v }
  }
  const clonedVariables: UniversalVisualizationState["variables"] = {}
  for (const [k, v] of Object.entries(state.variables)) {
    clonedVariables[k] = {
      ...v,
      value: structuredSafeClone(v.value),
      previousValue:
        v.previousValue === undefined
          ? undefined
          : structuredSafeClone(v.previousValue),
    }
  }
  return {
    items: state.items.map((item) => ({ ...item })),
    slots: state.slots.map((slot) => (slot ? { ...slot } : null)),
    heldKey: state.heldKey ? { ...state.heldKey } : null,
    holeIndex: state.holeIndex,
    insertionIndex: state.insertionIndex,
    supportsKeyExtraction: state.supportsKeyExtraction,
    pointers: clonedPointers,
    ranges: clonedRanges,
    activeIndices: [...state.activeIndices],
    readingIndex: state.readingIndex,
    writingIndex: state.writingIndex,
    comparingIndices: state.comparingIndices
      ? [...state.comparingIndices]
      : null,
    swappingIndices: state.swappingIndices ? [...state.swappingIndices] : null,
    activeShiftIndices: state.activeShiftIndices
      ? [...state.activeShiftIndices]
      : null,
    completedIndices: [...state.completedIndices],
    minIndex: state.minIndex,
    sortedPrefixLength: state.sortedPrefixLength,
    skippedSwapsCount: state.skippedSwapsCount,
    candidateUpdatesCount: state.candidateUpdatesCount,
    selectionConfirmed: state.selectionConfirmed,
    candidateHistory: [...state.candidateHistory],
    insertionHistory: state.insertionHistory.map((entry) => ({
      ...entry,
      snapshot: [...entry.snapshot],
    })),
    recursionFrames: state.recursionFrames.map((frame) => ({ ...frame })),
    recursionNodes: cloneRecursionNodes(state.recursionNodes),
    recursionRootId: state.recursionRootId,
    activeRecursionFrameId: state.activeRecursionFrameId,
    mergeState: cloneMergeState(state.mergeState),
    completedMergeLevels: state.completedMergeLevels.map((lvl) => ({
      ...lvl,
      values: [...lvl.values],
    })),
    partitionState: clonePartitionState(state.partitionState),
    completedPartitions: state.completedPartitions.map((p) => ({ ...p })),
    lastPartitionInvariant: state.lastPartitionInvariant
      ? { ...state.lastPartitionInvariant }
      : null,
    lastPivotComparisonNote: state.lastPivotComparisonNote,
    pivotStrategy: state.pivotStrategy,
    heapMode: state.heapMode,
    heapState: cloneHeapState(state.heapState),
    countingState: cloneCountingState(state.countingState),
    radixState: state.radixState ? cloneRadixState(state.radixState) : null,
    bucketState: state.bucketState ? cloneBucketState(state.bucketState) : null,
    shellState: cloneShellState(state.shellState),
    cocktailState: cloneCocktailState(state.cocktailState),
    combState: cloneCombState(state.combState),
    searchState: cloneSearchState(state.searchState),
    binarySearchState: cloneBinarySearchState(state.binarySearchState),
    jumpSearchState: cloneJumpSearchState(state.jumpSearchState),
    interpolationSearchState: cloneInterpolationSearchState(
      state.interpolationSearchState,
    ),
    exponentialSearchState: cloneExponentialSearchState(
      state.exponentialSearchState,
    ),
    fibonacciSearchState: cloneFibonacciSearchState(state.fibonacciSearchState),
    ternarySearchState: cloneTernarySearchState(state.ternarySearchState),
    hashSearchState: cloneHashSearchState(state.hashSearchState),
    arrayTraversalState: cloneArrayTraversalState(state.arrayTraversalState),
    arrayInsertionState: cloneArrayInsertionState(state.arrayInsertionState),
    arrayDeletionState: cloneArrayDeletionState(state.arrayDeletionState),
    arrayReversalState: cloneArrayReversalState(state.arrayReversalState),
    arrayRotationState: cloneArrayRotationState(state.arrayRotationState),
    prefixSumState: clonePrefixSumState(state.prefixSumState),
    suffixSumState: cloneSuffixSumState(state.suffixSumState),
    differenceArrayState: state.differenceArrayState
      ? cloneDifferenceArrayState(state.differenceArrayState)
      : null,
    twoPointersState: cloneTwoPointersState(state.twoPointersState),
    slidingWindowState: cloneSlidingWindowState(state.slidingWindowState),
    kadaneState: cloneKadaneState(state.kadaneState),
    dnfState: cloneDNFState(state.dnfState),
    linkedListState: cloneLinkedListVisualizationState(state.linkedListState),
    currentAuxiliarySlots: state.currentAuxiliarySlots,
    peakAuxiliarySlots: state.peakAuxiliarySlots,
    cumulativeAuxiliarySlots: state.cumulativeAuxiliarySlots,
    activeRangeBounds: state.activeRangeBounds
      ? [...state.activeRangeBounds]
      : null,
    activeMidpoint: state.activeMidpoint,
    visitedNodeIds: [...state.visitedNodeIds],
    currentNodeId: state.currentNodeId,
    variables: clonedVariables,
    callStack: state.callStack.map((frame) => ({
      ...frame,
      args: structuredSafeClone(frame.args) as Record<string, unknown>,
      locals: structuredSafeClone(frame.locals) as Record<string, unknown>,
    })),
    memoryBlocks: state.memoryBlocks.map((block) => ({ ...block })),
    metrics: { ...state.metrics },
    currentPass: state.currentPass,
    completedPasses: state.completedPasses,
    totalPossiblePasses: state.totalPossiblePasses,
    sortedFromIndex: state.sortedFromIndex,
    swappedInPass: state.swappedInPass,
    earlyExited: state.earlyExited,
    variant: state.variant,
    lastComparisonOutcome: state.lastComparisonOutcome
      ? { ...state.lastComparisonOutcome }
      : null,
    passMatrixRows: [...state.passMatrixRows],
    lastLocationKey: state.lastLocationKey,
    lastExplanation: state.lastExplanation,
    phase: state.phase,
    errorMessage: state.errorMessage,
  }
}

function structuredSafeClone<T>(value: T): T {
  if (value === null || typeof value !== "object") return value
  if (Array.isArray(value)) {
    return value.map((entry) => structuredSafeClone(entry)) as unknown as T
  }
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = structuredSafeClone(v)
  }
  return out as T
}

function inferValueType(value: unknown): VariableEntry["valueType"] {
  if (value === null) return "null"
  if (Array.isArray(value)) return "array"
  if (typeof value === "number") return "number"
  if (typeof value === "boolean") return "boolean"
  if (typeof value === "object") return "object"
  return "string"
}

export function applyUniversalEvent(
  prevState: Readonly<UniversalVisualizationState>,
  event: ExecutionEvent,
): UniversalVisualizationState {
  const next = cloneVisualizationState(prevState)
  next.lastLocationKey = event.locationKey ?? next.lastLocationKey
  next.lastExplanation = event.explanation.summary
  next.readingIndex = null
  next.writingIndex = null
  next.comparingIndices = null
  next.swappingIndices = null
  next.activeShiftIndices = null
  next.metrics = applyMetricDeltas(next.metrics, event.metricDeltas)
  next.candidateUpdatesCount = next.metrics.candidateUpdates
  next.skippedSwapsCount = next.metrics.skippedSwaps

  if (next.bucketState?.nestedExecution && reduceBucketNestedEvent(next, event)) {
    return next
  }

  switch (event.type) {
    case "execution.started":
      next.phase = "running"
      next.activeIndices = []
      break

    case "execution.completed":
      next.phase = "completed"
      next.activeIndices = []
      next.minIndex = null
      next.selectionConfirmed = false
      next.lastComparisonOutcome = null
      next.sortedFromIndex = 0
      if (next.sortedPrefixLength > 0 || next.items.length <= 1) {
        next.sortedPrefixLength = next.items.length
      }
      next.metrics.settledElements = next.items.length
      if (event.payload.completedIndices) {
        const merged = new Set([
          ...next.completedIndices,
          ...event.payload.completedIndices,
        ])
        next.completedIndices = Array.from(merged).sort((a, b) => a - b)
      }
      break

    case "execution.early_exit":
      next.earlyExited = true
      next.sortedFromIndex = 0
      next.completedIndices = next.items.map((_, idx) => idx)
      next.metrics.settledElements = next.items.length
      break

    case "pass.started":
      next.currentPass = event.payload.passNumber
      next.totalPossiblePasses = event.payload.totalPossiblePasses
      next.swappedInPass = false
      next.minIndex = null
      next.selectionConfirmed = false
      next.lastComparisonOutcome = null
      next.metrics.currentPass = event.payload.passNumber
      break

    case "comparison.resolved":
      next.lastComparisonOutcome = { ...event.payload }
      next.comparingIndices = [
        event.payload.leftIndex,
        event.payload.rightIndex,
      ]
      next.activeIndices = [event.payload.leftIndex, event.payload.rightIndex]
      if (event.payload.mode === "merge" && next.mergeState) {
        next.mergeState.activeComparison = {
          leftValue: event.payload.leftValue,
          rightValue: event.payload.rightValue,
          chooseLeft: event.payload.selectedSource === "left",
          isTie: Boolean(event.payload.isTie),
        }
      } else if (event.payload.mode === "heap" && next.heapState) {
        const op = next.heapState.mode === "max" ? ">" : "<"
        next.heapState.lastComparisonNote = `${event.payload.leftValue} ${op} ${event.payload.rightValue} → ${event.payload.swapRequired ? "True" : "False"}`
        if (next.heapState.phase === "building-heap") {
          next.heapState.constructionComparisons += 1
        } else {
          next.heapState.extractionComparisons += 1
        }
      }
      break

    case "range.completed":
      next.sortedFromIndex = Math.min(
        next.sortedFromIndex,
        event.payload.sortedFromIndex,
      )
      if (event.payload.sortedPrefixLength !== undefined) {
        next.sortedPrefixLength = Math.max(
          next.sortedPrefixLength,
          event.payload.sortedPrefixLength,
        )
      }
      if (!next.completedIndices.includes(event.payload.settledIndex)) {
        next.completedIndices = [
          ...next.completedIndices,
          event.payload.settledIndex,
        ].sort((a, b) => a - b)
      }
      next.metrics.settledElements = next.completedIndices.length
      break

    case "pass.completed":
      next.completedPasses = Math.max(
        next.completedPasses,
        event.payload.passNumber,
      )
      next.swappedInPass = event.payload.swappedInPass
      next.sortedFromIndex = Math.min(
        next.sortedFromIndex,
        event.payload.sortedFromIndex,
      )
      next.sortedPrefixLength = Math.max(
        next.sortedPrefixLength,
        event.payload.sortedPrefixLength ?? 0,
      )
      next.metrics.completedPasses = next.completedPasses
      next.metrics.passes = next.completedPasses
      next.passMatrixRows.push({
        passNumber: event.payload.passNumber,
        stepIndex: event.stepIndex,
        values: [...event.payload.snapshot],
        swapped: event.payload.swappedInPass,
        sortedFromIndex: event.payload.sortedFromIndex,
        sortedPrefixLength: event.payload.sortedPrefixLength,
        selectedSwap: event.payload.selectedSwap ?? null,
        shiftsInPass: event.payload.shiftsInPass,
        comparisonsInPass: event.payload.comparisonsInPass,
        insertedKey: event.payload.insertedKey,
        insertionIndex: event.payload.insertionIndex,
        label: `Pass ${event.payload.passNumber}`,
      })
      break

    case "execution.failed":
      next.phase = "failed"
      next.errorMessage = event.payload.reason
      break

    case "element.read":
      next.readingIndex = event.payload.index
      next.activeIndices = [event.payload.index]
      if (next.countingState && next.countingState.phase === "scanning-range") {
        next.countingState.inputIndex = event.payload.index
        next.countingState.scannedRangeCount = Math.max(
          next.countingState.scannedRangeCount,
          event.payload.index + 1,
        )
        next.pointers = {
          i: { name: "i", index: event.payload.index, role: "primary" },
        }
      }
      if (next.bucketState && next.bucketState.phase === "scanning-range") {
        next.bucketState.activeInputIndex = event.payload.index
        next.bucketState.scannedRangeCount = Math.max(
          next.bucketState.scannedRangeCount,
          event.payload.index + 1,
        )
        next.pointers = {
          i: { name: "i", index: event.payload.index, role: "primary" },
        }
      }
      break

    case "element.write": {
      next.writingIndex = event.payload.index
      next.activeIndices = [event.payload.index]
      const target = next.items[event.payload.index]
      if (target) {
        const updated = {
          ...target,
          id: event.payload.itemId ?? target.id,
          value: event.payload.nextValue,
          initialIndex: event.payload.initialIndex ?? target.initialIndex,
        }
        next.items[event.payload.index] = updated
        if (next.slots[event.payload.index]) {
          next.slots[event.payload.index] = updated
        }
        if (
          next.mergeState &&
          event.payload.index >= next.mergeState.lo &&
          event.payload.index < next.mergeState.hi
        ) {
          next.mergeState.writtenOutput[
            event.payload.index - next.mergeState.lo
          ] = { ...updated }
        }
      }
      break
    }

    case "element.compare":
      next.comparingIndices = [
        event.payload.leftIndex,
        event.payload.rightIndex,
      ]
      next.activeIndices = [event.payload.leftIndex, event.payload.rightIndex]
      if (next.partitionState && next.partitionState.phase !== "selecting-pivot") {
        next.partitionState.phase = "comparing"
      }
      break

    case "element.swap": {
      const { leftIndex, rightIndex, leftValue, rightValue } = event.payload
      next.swappingIndices = [leftIndex, rightIndex]
      next.activeIndices = [leftIndex, rightIndex]
      const leftItem: ArrayItemState | undefined = next.items[leftIndex]
      const rightItem: ArrayItemState | undefined = next.items[rightIndex]
      if (leftItem && rightItem && leftIndex !== rightIndex) {
        next.items[leftIndex] = rightItem
        next.items[rightIndex] = leftItem
        next.slots[leftIndex] = rightItem
        next.slots[rightIndex] = leftItem
      }
      if (next.heapState) {
        if (next.heapState.phase === "building-heap") {
          next.heapState.constructionSwaps += 1
        } else if (next.heapState.phase === "extracting-root") {
          next.heapState.extractionSwaps += 1
          next.heapState.rootExtractionSwaps += 1
        } else if (next.heapState.phase === "restoring-heap") {
          next.heapState.extractionSwaps += 1
          next.heapState.restorationSwaps += 1
        }
      }
      if (next.partitionState) {
        if (next.partitionState.phase !== "placing-pivot") {
          next.partitionState.phase = "swapping"
        }
        if (leftIndex === next.partitionState.pivotIndex) {
          next.partitionState.pivotIndex = rightIndex
        } else if (rightIndex === next.partitionState.pivotIndex) {
          next.partitionState.pivotIndex = leftIndex
        }
      }
      if (next.selectionConfirmed && next.minIndex !== null) {
        next.candidateHistory.push({
          stepIndex: event.stepIndex,
          passNumber: next.currentPass,
          targetIndex: leftIndex,
          kind: "swapped",
          candidateIndex: rightIndex,
          candidateValue: rightValue,
          previousIndex: leftIndex,
          previousValue: leftValue,
          note: `Swapped index ${leftIndex} (${leftValue}) with minIndex ${rightIndex} (${rightValue}).`,
        })
        next.minIndex = leftIndex
      }
      break
    }

    case "key.extracted": {
      const target = next.slots[event.payload.index]
      next.heldKey = target
        ? { ...target }
        : {
            id: event.payload.itemId,
            value: event.payload.value,
            initialIndex: event.payload.initialIndex,
          }
      next.slots[event.payload.index] = null
      next.holeIndex = event.payload.index
      next.insertionIndex = null
      next.readingIndex = event.payload.index
      next.activeIndices = [event.payload.index]
      break
    }

    case "element.shift": {
      const { fromIndex, toIndex } = event.payload
      const shifted = next.slots[fromIndex]
      if (shifted) {
        next.slots[toIndex] = shifted
        next.slots[fromIndex] = null
        next.holeIndex = fromIndex
        // Keep physical array items synchronized in slot order without duplicating heldKey.
        next.items[toIndex] = shifted
        if (next.heldKey) {
          next.items[fromIndex] = { ...next.heldKey }
        }
      }
      next.writingIndex = toIndex
      next.activeShiftIndices = [fromIndex, toIndex]
      next.activeIndices = [fromIndex, toIndex]
      break
    }

    case "slot.moved":
      next.holeIndex = event.payload.toIndex
      next.activeIndices = [event.payload.toIndex]
      break

    case "insertion.position_found":
      next.insertionIndex = event.payload.insertionIndex
      next.activeIndices = [event.payload.insertionIndex]
      break

    case "key.inserted": {
      const placed = next.heldKey ?? {
        id: event.payload.itemId,
        value: event.payload.value,
        initialIndex: event.payload.initialIndex,
      }
      next.slots[event.payload.index] = placed
      next.items = next.slots.map((slot, idx) => slot ?? placed ?? next.items[idx]!)
      next.heldKey = null
      next.holeIndex = null
      next.insertionIndex = null
      next.writingIndex = event.payload.index
      next.activeIndices = [event.payload.index]
      next.insertionHistory.push({
        stepIndex: event.stepIndex,
        passNumber: event.payload.passNumber,
        keyValue: event.payload.value,
        keyInitialIndex: event.payload.initialIndex,
        originalPassIndex: event.payload.originalPassIndex,
        insertionIndex: event.payload.index,
        comparisons: event.payload.comparisonsInPass,
        shifts: event.payload.shiftsInPass,
        writes: event.payload.writesInPass,
        snapshot: next.items.map((item) => item.value),
      })
      break
    }

    case "swap.skipped":
      next.activeIndices = [event.payload.index]
      next.candidateHistory.push({
        stepIndex: event.stepIndex,
        passNumber: event.payload.passNumber,
        targetIndex: event.payload.index,
        kind: "skipped",
        candidateIndex: event.payload.index,
        candidateValue: event.payload.value,
        note: event.payload.reason,
      })
      break

    case "candidate.initialized":
      next.minIndex = event.payload.minIndex
      next.selectionConfirmed = false
      next.activeIndices = [event.payload.minIndex]
      next.candidateHistory.push({
        stepIndex: event.stepIndex,
        passNumber: event.payload.passNumber,
        targetIndex: event.payload.targetIndex,
        kind: "initialized",
        candidateIndex: event.payload.minIndex,
        candidateValue: event.payload.minValue,
        note: `Assume minIndex = ${event.payload.minIndex} (${event.payload.minValue}).`,
      })
      break

    case "candidate.updated":
      next.minIndex = event.payload.newMinIndex
      next.activeIndices = [event.payload.newMinIndex]
      next.candidateHistory.push({
        stepIndex: event.stepIndex,
        passNumber: event.payload.passNumber,
        targetIndex: event.payload.targetIndex,
        kind: "updated",
        candidateIndex: event.payload.newMinIndex,
        candidateValue: event.payload.newMinValue,
        previousIndex: event.payload.previousMinIndex,
        previousValue: event.payload.previousMinValue,
        note: `${event.payload.newMinValue} < ${event.payload.previousMinValue} -> minIndex = ${event.payload.newMinIndex}.`,
      })
      break

    case "candidate.retained":
      next.minIndex = event.payload.minIndex
      break

    case "selection.completed":
      next.minIndex = event.payload.minIndex
      next.selectionConfirmed = true
      next.activeIndices = event.payload.swapRequired
        ? [event.payload.targetIndex, event.payload.minIndex]
        : [event.payload.targetIndex]
      next.candidateHistory.push({
        stepIndex: event.stepIndex,
        passNumber: event.payload.passNumber,
        targetIndex: event.payload.targetIndex,
        kind: "selected",
        candidateIndex: event.payload.minIndex,
        candidateValue: event.payload.minValue,
        note: event.payload.swapRequired
          ? `Confirmed minIndex ${event.payload.minIndex} (${event.payload.minValue}); will swap with slot ${event.payload.targetIndex}.`
          : `Confirmed minIndex ${event.payload.minIndex} (${event.payload.minValue}) is already at slot ${event.payload.targetIndex}.`,
      })
      break

    case "element.highlight":
      next.activeIndices = [...event.payload.indices]
      if (event.payload.clearPrevious) {
        next.completedIndices = []
      }
      if (event.payload.markCompleted) {
        const merged = new Set([
          ...next.completedIndices,
          ...event.payload.indices,
        ])
        next.completedIndices = Array.from(merged).sort((a, b) => a - b)
      }
      break

    case "pointer.move":
      if (next.mergeState && event.payload.name === "i") {
        next.mergeState.i = event.payload.index
      } else if (next.mergeState && event.payload.name === "j") {
        next.mergeState.j = event.payload.index
      } else {
        if (next.mergeState && event.payload.name === "k") {
          next.mergeState.k = event.payload.index
        }
        if (next.partitionState && event.payload.name === "j") {
          next.partitionState.j = event.payload.index
          next.partitionState.phase = "scanning"
        }
        next.pointers[event.payload.name] = { ...event.payload }
      }
      break

    case "range.highlight":
      next.ranges[event.payload.id] = { ...event.payload }
      break

    case "range.clear":
      if (event.payload.id) {
        delete next.ranges[event.payload.id]
      } else {
        next.ranges = {}
      }
      break

    case "variable.set": {
      const existing = next.variables[event.payload.name]
      next.variables[event.payload.name] = {
        name: event.payload.name,
        value: structuredSafeClone(event.payload.value),
        valueType: inferValueType(event.payload.value),
        scope: event.payload.scope ?? existing?.scope ?? "local",
        previousValue: existing ? structuredSafeClone(existing.value) : undefined,
        changedAtStep: event.stepIndex,
      }
      break
    }

    case "variable.remove":
      delete next.variables[event.payload.name]
      break

    case "node.visit":
      next.currentNodeId = event.payload.nodeId
      if (!next.visitedNodeIds.includes(event.payload.nodeId)) {
        next.visitedNodeIds.push(event.payload.nodeId)
      }
      break

    case "function.enter": {
      const depth = next.callStack.length + 1
      next.callStack.push({
        frameId: event.payload.frameId,
        functionName: event.payload.functionName,
        args: structuredSafeClone(event.payload.args),
        locals: {},
        depth,
        locationKey: event.locationKey,
      })
      next.metrics.recursiveCalls += 1
      next.metrics.maxRecursionDepth = Math.max(
        next.metrics.maxRecursionDepth,
        depth,
      )
      break
    }

    case "function.exit": {
      let idx = -1
      for (let i = next.callStack.length - 1; i >= 0; i--) {
        if (next.callStack[i]!.frameId === event.payload.frameId) {
          idx = i
          break
        }
      }
      if (idx >= 0) {
        next.callStack.splice(idx, 1)
      } else if (next.callStack.length > 0) {
        next.callStack.pop()
      }
      break
    }

    case "memory.allocate": {
      const withoutExisting = next.memoryBlocks.filter(
        (b) => b.blockId !== event.payload.blockId,
      )
      withoutExisting.push({
        blockId: event.payload.blockId,
        label: event.payload.label,
        units: event.payload.units,
        category: event.payload.category,
        description: event.payload.description,
      })
      next.memoryBlocks = withoutExisting
      const totalUnits = next.memoryBlocks.reduce((sum, b) => sum + b.units, 0)
      next.metrics.auxiliaryStorageUnits = Math.max(
        next.metrics.auxiliaryStorageUnits,
        totalUnits,
      )
      break
    }

    case "memory.release":
      next.memoryBlocks = next.memoryBlocks.filter(
        (b) => b.blockId !== event.payload.blockId,
      )
      break

    default:
      if (!reduceRecursionEvent(next, event)) {
        if (!reduceMergeMemoryEvent(next, event)) {
          if (!reducePartitionEvent(next, event)) {
            if (!reduceHeapEvent(next, event)) {
              if (!reduceCountingEvent(next, event)) {
                if (!reduceRadixEvent(next, event)) {
                  if (!reduceBucketEvent(next, event)) {
                    if (!reduceShellEvent(next, event)) {
                      if (!reduceCocktailEvent(next, event)) {
                        if (!reduceCombEvent(next, event)) {
                          if (!reduceBinarySearchEvent(next, event)) {
                            if (!reduceJumpSearchEvent(next, event)) {
                              if (!reduceInterpolationSearchEvent(next, event)) {
                                if (!reduceExponentialSearchEvent(next, event)) {
                                  if (!reduceFibonacciSearchEvent(next, event)) {
                                    if (!reduceTernarySearchEvent(next, event)) {
                                      if (!reduceHashSearchEvent(next, event)) {
                                        if (!reduceArrayTraversalEvent(next, event)) {
                                          if (!reduceArrayInsertionEvent(next, event)) {
                                            if (!reduceArrayDeletionEvent(next, event)) {
                                              if (!reduceArrayReversalEvent(next, event)) {
                                                if (!reduceArrayRotationEvent(next, event)) {
                                                  if (!reducePrefixSumUniversalEvent(next, event)) {
                                                    if (!reduceSuffixSumUniversalEvent(next, event)) {
                                                      if (event.type.startsWith("difference.") || event.type.startsWith("matrix.")) {
                                                        const reduced = reduceDifferenceArrayUniversalEvent(next, event)
                                                        next.items = reduced.items
                                                        next.slots = reduced.slots
                                                        next.activeIndices = reduced.activeIndices
                                                        next.activeRangeBounds = reduced.activeRangeBounds
                                                        next.differenceArrayState = reduced.differenceArrayState
                                                      } else if (!reduceLinkedListEvent(next, event)) {
                                                        reduceSearchEvent(next, event)
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      break
  }

  syncShellSharedEvent(next, event)
  syncCocktailSharedEvent(next, event)
  syncCombSharedEvent(next, event)
  syncBinarySearchSharedEvent(next, event)
  syncJumpSearchSharedEvent(next, event)
  syncInterpolationSearchSharedEvent(next, event)
  syncExponentialSearchSharedEvent(next, event)
  syncFibonacciSearchSharedEvent(next, event)
  syncTernarySearchSharedEvent(next, event)
  syncHashSearchSharedEvent(next, event)
  syncArrayTraversalSharedEvent(next, event)
  syncArrayInsertionSharedEvent(next, event)
  syncArrayDeletionSharedEvent(next, event)
  syncArrayReversalSharedEvent(next, event)
  syncArrayRotationSharedEvent(next, event)
  syncPrefixSumUniversalSharedEvent(next, event)
  syncSuffixSumUniversalSharedEvent(next, event)
  syncDifferenceArrayUniversalSharedEvent(next, event)
  syncTwoPointersUniversalSharedEvent(next, event)
  syncSlidingWindowUniversalSharedEvent(next, event)
  syncKadaneUniversalSharedEvent(next, event)
  syncDNFUniversalSharedEvent(next, event)
  syncSearchSharedEvent(next, event)
  if (next.linkedListState) {
    syncLinkedListMetricsFromState(next.linkedListState, next.metrics)
  }

  if (next.phase !== "completed" && event.type === "execution.completed") {
    next.phase = "completed"
  }
  if (event.type === "execution.completed") {
    next.activeRangeBounds = null
    next.activeMidpoint = null
    next.partitionState = null
    next.pointers = {}
    if (next.countingState) {
      next.countingState.phase = "completed"
      next.countingState.inputIndex = null
      next.countingState.countIndex = null
      next.countingState.outputIndex = null
      next.countingState.activePrefixLeftIndex = null
      next.countingState.activePrefixRightIndex = null
      if (next.countingState.output.length === next.items.length) {
        next.items = next.countingState.output.map(
          (slot, idx) => slot ?? next.items[idx]!,
        )
      }
    }
    if (next.radixState) {
      next.radixState.phase = "completed"
      next.radixState.workingIndex = null
      next.radixState.countIndex = null
      next.radixState.outputIndex = null
      next.radixState.activePrefixLeftIndex = null
      next.radixState.activePrefixRightIndex = null
      next.radixState.output = next.radixState.working.map((item) => ({ ...item }))
      next.items = next.radixState.working.map((item) => ({ ...item }))
    }
    if (next.bucketState) {
      next.bucketState.phase = "completed"
      next.bucketState.activeInputIndex = null
      next.bucketState.activeBucketIndex = null
      next.bucketState.activeOutputIndex = null
      next.bucketState.nestedExecution = null
      if (next.bucketState.output.length === next.items.length) {
        next.items = next.bucketState.output.map((item) => ({ ...item }))
      }
    }
    if (next.heapState) {
      next.heapState.phase = "completed"
      next.heapState.heapSize = 0
      next.heapState.buildIndex = null
      next.heapState.rootIndex = null
      next.heapState.leftChildIndex = null
      next.heapState.rightChildIndex = null
      next.heapState.candidateIndex = null
      next.heapState.extractionIndex = null
      next.heapState.siftPath = []
      next.metrics.heapSize = 0
    }
  }

  return next
}
