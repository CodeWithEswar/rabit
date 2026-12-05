import type {
  ArrayItemState,
  DistributiveOmit,
  MetricKey,
  PointerState,
  RangeHighlight,
} from "./contracts"
import type {
  PivotCandidateInfo,
  PivotStrategy,
} from "../structures/partition/partition-state"
import type {
  HeapInvariantReport,
  HeapMode,
} from "../structures/heap/heap-state"
import type { CountingSortInvariantReport } from "../structures/counting/counting-state"
import type {
  BucketBoundary,
  NestedExecutionContext,
} from "../structures/bucket/bucket-state"
import type {
  GapGroup,
  GapSequenceStrategy,
} from "../structures/shell/shell-state"
import type {
  CocktailTerminationReason,
  SweepDirection,
} from "../structures/bidirectional/cocktail-state"
import type { RecursionBranchSide } from "../structures/recursion/call-frame"
import type {
  LinearSearchMode,
  LinearSearchResult,
} from "../structures/search/search-state"
import type {
  BinaryBoundaryConvention,
  BinarySearchDirection,
  BinarySearchImplementation,
  BinarySearchMode,
  BinarySearchResult,
} from "../structures/search/binary-search-state"
import type {
  JumpBlock,
  JumpSearchResult,
  JumpStrategy,
} from "../structures/search/jump-search-state"
import type {
  InterpolationSearchMode,
  InterpolationSearchResult,
} from "../structures/search/interpolation-search-state"
import type {
  ExponentialSearchMode,
  ExponentialSearchResult,
} from "../structures/search/exponential-search-state"
import type {
  FibonacciSearchMode,
  FibonacciSearchResult,
} from "../structures/search/fibonacci-search-state"
import type {
  TernarySearchMode,
  TernarySearchResult,
} from "../structures/search/ternary-search-state"
import type {
  HashCollisionStrategy,
  HashSearchResult,
} from "../structures/search/hash-search-state"
import type {
  TraversalAccumulator,
  TraversalDirection,
  TraversalOperation,
  TraversalResult,
} from "../structures/arrays/array-traversal-state"
import type {
  ArrayStorageMode,
  ShrinkPolicy,
} from "../structures/arrays/array-storage"
import type { InsertionResult } from "../structures/arrays/array-insertion-state"
import type {
  DeletionOperation,
  DeletionResult,
} from "../structures/arrays/array-deletion-state"
import type {
  ReversalRangeMode,
  ReversalResult,
  ReversalStrategy,
} from "../structures/arrays/array-reversal-state"
import type {
  RotationDirection,
  RotationGcdStep,
  RotationResult,
  RotationStrategy,
} from "../structures/arrays/array-rotation-state"
import type {
  CompletedQueryResult,
  CompletedRectangleResult,
  PrefixRepresentation,
  PrefixResultSummary,
  PrefixSubarrayStrategy,
  PrefixSumMode,
  RangeQuerySpec,
  RectangleQuerySpec,
  SubarrayTraceRow,
} from "../structures/arrays/prefix-sum-state"
import type {
  EquilibriumStrategy,
  EquilibriumTarget,
  ProductStrategy,
  SuffixRepresentation,
  SuffixResultSummary,
  SuffixSumMode,
} from "../structures/arrays/suffix-sum-state"
import type {
  CoverageResult,
  DifferenceArrayMode,
  DifferenceComparisonMetrics,
  DifferenceRepresentation,
  EndpointConvention,
  MatrixCornerDetail,
  MatrixDifferenceConstructionOperand,
  MatrixOperandBreakdown,
  RangeUpdateHistoryEntry,
  RangeUpdateSpec,
  RectangleUpdateHistoryEntry,
  RectangleUpdateSpec,
} from "../structures/arrays/difference-array-state"
import type {
  CandidateEliminationEntry,
  TwoPointerInvariantStatus,
  TwoPointerMode,
  TwoPointerOperationDetail,
  TwoPointerPositions,
  TwoPointersMetrics,
  TwoPointersPhase,
  TwoPointersResultSummary,
} from "../structures/arrays/two-pointers-state"
import type {
  DequeEntryView,
  DequeRemovalNote,
  FrequencyEntryState,
  SlidingWindowInvariantStatus,
  SlidingWindowMetrics,
  SlidingWindowMode,
  SlidingWindowOperationDetail,
  SlidingWindowPhase,
  SlidingWindowResultSummary,
  SlidingWindowVariant,
  WindowRange,
} from "../structures/arrays/sliding-window-state"
import type {
  CircularSubarrayResult,
  KadaneCircularViewState,
  KadaneDecision,
  KadaneInvariantStatus,
  KadaneMetrics,
  KadaneMode,
  KadaneOperationDetail,
  KadanePhase,
  KadanePrefixMinimumViewState,
  KadaneRecursionViewState,
  KadaneVariant,
  KadaneWindowRange,
  LinearSubarrayResult,
  SubarrayPolicy,
} from "../structures/arrays/kadane-state"
import type {
  DNFInvariantStatus,
  DNFMetrics,
  DNFMode,
  DNFOperationDetail,
  DNFPhase,
  DNFResult,
  DNFVariant,
} from "../structures/arrays/dnf-state"
import type {
  LinkedListAccumulator,
  LinkedListAnyResult,
  LinkedListNode,
  LinkedListOperationDetails,
  LinkedListOperationMode,
  LinkedListResult,
  LinkedListState,
  LinkedListTraversalDirection,
  LinkedListTraversalOperation,
  MultiListState,
  NodeId,
  NodeProvenance,
} from "../structures/linked-list/types"

export const EXECUTION_EVENT_TYPES = [
  "execution.started",
  "execution.completed",
  "execution.early_exit",
  "execution.failed",
  "element.read",
  "element.write",
  "element.compare",
  "comparison.resolved",
  "element.swap",
  "swap.skipped",
  "key.extracted",
  "element.shift",
  "slot.moved",
  "insertion.position_found",
  "key.inserted",
  "element.highlight",
  "pointer.move",
  "candidate.initialized",
  "candidate.updated",
  "candidate.retained",
  "selection.completed",
  "range.highlight",
  "range.completed",
  "range.clear",
  "pass.started",
  "pass.completed",
  "variable.set",
  "variable.remove",
  "node.visit",
  "node.update",
  "edge.inspect",
  "edge.highlight",
  "stack.push",
  "stack.pop",
  "queue.enqueue",
  "queue.dequeue",
  "matrix.read",
  "matrix.write",
  "function.enter",
  "function.exit",
  "memory.allocate",
  "memory.release",
  "recursion.entered",
  "recursion.base_case",
  "range.split",
  "recursion.child_started",
  "recursion.child_completed",
  "recursion.returned",
  "merge.started",
  "buffer.allocated",
  "buffer.copied",
  "pointer.initialized",
  "element.selected",
  "buffer.exhausted",
  "merge.remainder_copied",
  "merge.completed",
  "buffer.released",
  "partition.started",
  "pivot.candidates_identified",
  "pivot.candidate_compared",
  "pivot.selected",
  "pivot.relocated",
  "partition.boundary_moved",
  "partition.scan_completed",
  "pivot.placement_started",
  "pivot.finalized",
  "partition.completed",
  "heap.build_started",
  "heap.build_node_selected",
  "heap.sift_started",
  "heap.children_identified",
  "heap.candidate_selected",
  "heap.candidate_changed",
  "heap.sift_continued",
  "heap.sift_completed",
  "heap.build_node_completed",
  "heap.build_completed",
  "heap.extraction_started",
  "heap.root_extracted",
  "heap.boundary_changed",
  "element.finalized",
  "heap.restore_started",
  "heap.restore_completed",
  "heap.invariant_checked",
  "counting.range_scan_started",
  "counting.minimum_updated",
  "counting.maximum_updated",
  "counting.range_calculated",
  "buffer.initialized",
  "counting.frequency_selected",
  "counting.frequency_incremented",
  "counting.prefix_started",
  "counting.prefix_operands_selected",
  "counting.prefix_updated",
  "counting.prefix_completed",
  "counting.output_allocated",
  "counting.placement_started",
  "counting.index_mapped",
  "counting.destination_calculated",
  "buffer.write",
  "counting.element_placed",
  "counting.cursor_decremented",
  "counting.invariant_checked",
  "counting.prefix_added",
  "radix.max_scan_started",
  "radix.maximum_updated",
  "radix.digit_count_determined",
  "radix.pass_started",
  "radix.digit_extracted",
  "radix.bucket_incremented",
  "radix.output_placed",
  "radix.buffers_swapped",
  "radix.pass_completed",
  "bucket.range_scan_started",
  "bucket.minimum_updated",
  "bucket.maximum_updated",
  "bucket.range_calculated",
  "bucket.partition_created",
  "bucket.allocated",
  "bucket.mapping_calculated",
  "bucket.element_distributed",
  "bucket.distribution_completed",
  "bucket.local_sort_started",
  "bucket.local_sort_skipped",
  "bucket.local_sort_completed",
  "bucket.collection_started",
  "bucket.element_collected",
  "bucket.collection_completed",
  "gap.sequence_generated",
  "gap.groups_initialized",
  "gap.pass_started",
  "insertion.started",
  "hole.moved",
  "insertion.completed",
  "gap.pass_completed",
  "gap.reduced",
  "range.initialized",
  "cycle.started",
  "sweep.started",
  "sweep.completed",
  "boundary.moved",
  "direction.changed",
  "cycle.completed",
  "gap.initialized",
  "gap.reduction_started",
  "gap.changed",
  "gap.retained",
  "convergence.started",
  "convergence.checked",
  "search.started",
  "search.range_initialized",
  "search.midpoint_calculated",
  "search.direction_selected",
  "search.range_eliminated",
  "search.boundary_updated",
  "search.candidate_updated",
  "search.boundary_phase_started",
  "search.boundary_phase_completed",
  "search.insertion_position_found",
  "search.output_index_recorded",
  "search.element_visited",
  "search.element_rejected",
  "search.match_found",
  "search.latest_match_updated",
  "search.match_recorded",
  "search.early_exit",
  "search.range_exhausted",
  "search.result_returned",
  "jump.size_calculated",
  "jump.partition_initialized",
  "jump.block_selected",
  "jump.endpoint_selected",
  "jump.block_eliminated",
  "jump.block_advanced",
  "jump.candidate_block_found",
  "jump.scan_started",
  "jump.scan_advanced",
  "interpolation.boundaries_read",
  "interpolation.lower_bound_checked",
  "interpolation.upper_bound_checked",
  "interpolation.equal_boundaries_checked",
  "interpolation.constant_range_resolved",
  "interpolation.numerator_calculated",
  "interpolation.denominator_calculated",
  "interpolation.position_calculated",
  "search.best_match_updated",
  "search.boundaries_updated",
  "exponential.initial_probe",
  "exponential.expansion_started",
  "exponential.bound_selected",
  "exponential.bound_checked",
  "exponential.bound_doubled",
  "exponential.expansion_stopped",
  "exponential.candidate_range_calculated",
  "exponential.binary_search_started",
  "exponential.binary_search_completed",
  "fibonacci.generation_started",
  "fibonacci.number_generated",
  "fibonacci.initial_window_selected",
  "fibonacci.offset_initialized",
  "fibonacci.probe_calculated",
  "fibonacci.probe_clamped",
  "fibonacci.partition_selected",
  "fibonacci.window_updated",
  "fibonacci.offset_updated",
  "fibonacci.final_candidate_selected",
  "fibonacci.final_candidate_skipped",
  "ternary.iteration_started",
  "ternary.third_calculated",
  "ternary.midpoints_calculated",
  "ternary.first_probe_selected",
  "ternary.second_probe_selected",
  "ternary.second_probe_skipped",
  "ternary.partition_selected",
  "ternary.iteration_completed",
  "hash.table_initialized",
  "hash.entry_inserted",
  "hash.lookup_started",
  "hash.bucket_probed",
  "hash.lookup_completed",
  "traversal.initialized",
  "accumulator.initialized",
  "accumulator.updated",
  "traversal.element.completed",
  "traversal.result",
  "insertion.initialized",
  "capacity.checked",
  "memory.allocated",
  "element.relocated",
  "storage.committed",
  "element.shifted",
  "insertion.value.written",
  "array.length.updated",
  "insertion.result",
  "deletion.initialized",
  "deletion.target.found",
  "deletion.element.removed",
  "element.compacted",
  "slot.cleared",
  "capacity.updated",
  "deletion.shrink.skipped",
  "deletion.result",
  "reversal.initialized",
  "condition.evaluated",
  "element.swap.completed",
  "range.finalized",
  "reversal.center.finalized",
  "function.call",
  "function.base-case",
  "reversal.output.allocated",
  "reversal.source.mapped",
  "reversal.output.written",
  "reversal.result",
  "math.gcd.started",
  "math.gcd.remainder",
  "math.gcd.completed",
  "rotation.normalized",
  "rotation.no-op",
  "rotation.shift.started",
  "rotation.shift.completed",
  "rotation.mapping.calculated",
  "rotation.phase.started",
  "rotation.phase.completed",
  "rotation.cycle.started",
  "rotation.cycle.next-index",
  "rotation.cycle.closure-checked",
  "rotation.cycle.closed",
  "rotation.result",
  "prefix.initialized",
  "prefix.construction.started",
  "prefix.value.computed",
  "prefix.construction.completed",
  "prefix.query.started",
  "prefix.query.operand-read",
  "prefix.query.subtracted",
  "prefix.query.completed",
  "prefix.snapshot.invalidated",
  "frequency.indicator.computed",
  "frequency.lookup.completed",
  "frequency.updated",
  "subarray.required-prefix.computed",
  "subarray.matches.added",
  "matrix.prefix.cell-computed",
  "matrix.rectangle.operand-read",
  "matrix.rectangle.completed",
  "prefix.result",
  "suffix.initialized",
  "suffix.construction.started",
  "suffix.operand.read",
  "suffix.value.computed",
  "suffix.construction.completed",
  "suffix.query.started",
  "suffix.query.operand-read",
  "suffix.query.subtracted",
  "suffix.query.completed",
  "suffix.snapshot.invalidated",
  "suffix.frequency.indicator-computed",
  "prefix.suffix.boundary-selected",
  "equilibrium.total-sum.completed",
  "equilibrium.pivot.selected",
  "equilibrium.sums.compared",
  "equilibrium.index.found",
  "equilibrium.left-sum.updated",
  "partition.boundary.selected",
  "partition.sums.computed",
  "partition.difference.computed",
  "partition.best.updated",
  "product.prefix.updated",
  "product.suffix.updated",
  "product.output.combined",
  "suffix.result",
  "difference.initialized",
  "difference.construction.started",
  "difference.operand.read",
  "difference.value.computed",
  "difference.construction.completed",
  "difference.update.started",
  "difference.boundary.read",
  "difference.boundary.updated",
  "difference.update.completed",
  "difference.update.rejected",
  "difference.output.invalidated",
  "difference.reconstruction.started",
  "difference.accumulator.updated",
  "difference.output.written",
  "difference.reconstruction.completed",
  "matrix.difference.computed",
  "matrix.rectangle.started",
  "matrix.corner.updated",
  "difference.matrix.rectangle.completed",
  "matrix.reconstruction.cell-computed",
  "difference.result",
  "tp.initialized",
  "tp.preprocessed",
  "tp.pointers.moved",
  "tp.pair.compared",
  "tp.match.recorded",
  "tp.array.written",
  "tp.cycle.stepped",
  "tp.result",
  "sw.initialized",
  "sw.window.updated",
  "sw.result",
  "kadane.initialized",
  "kadane.step",
  "kadane.result",
  "dnf.initialized",
  "dnf.step",
  "dnf.result",
  "linkedList.initialized",
  "linkedList.traversalStarted",
  "linkedList.nodeVisited",
  "linkedList.nodeValueRead",
  "linkedList.nodeCompared",
  "linkedList.nodeMatched",
  "linkedList.aggregateUpdated",
  "linkedList.referenceRead",
  "linkedList.pointerMoved",
  "linkedList.traversalNullReached",
  "linkedList.traversalStartReached",
  "linkedList.traversalLimitReached",
  "linkedList.traversalCompleted",
  "linkedList.mutationInitialized",
  "linkedList.nodeAllocated",
  "linkedList.nodeInitialized",
  "linkedList.nodeDetached",
  "linkedList.nodeReleased",
  "linkedList.referenceWritten",
  "linkedList.temporaryReferenceSaved",
  "linkedList.reciprocalReferenceUpdated",
  "linkedList.headUpdated",
  "linkedList.tailUpdated",
  "linkedList.sizeUpdated",
  "linkedList.phaseChanged",
  "linkedList.mutationCompleted",
  "linkedList.mutationFailed",
  "linkedList.pointerInitialized",
  "linkedList.nullChecked",
  "linkedList.pointerIdentityCompared",
  "linkedList.middleIdentified",
  "linkedList.cycleDetected",
  "linkedList.cycleEntryIdentified",
  "linkedList.cycleLengthUpdated",
  "linkedList.cyclePredecessorIdentified",
  "linkedList.cycleEdgeRemoved",
  "linkedList.visitedMapEntryAdded",
  "linkedList.topologyValidated",
  "linkedList.multiListInitialized",
  "linkedList.rootUpdated",
  "linkedList.nodeSelected",
  "linkedList.mergePrefixExtended",
  "linkedList.mergeSuffixAttached",
  "linkedList.gapUpdated",
  "linkedList.pointerSwitchedHead",
  "linkedList.intersectionIdentified",
  "linkedList.visitedSetEntryAdded",
  "checkpoint.created",
] as const

export type ExecutionEventType = (typeof EXECUTION_EVENT_TYPES)[number]

export interface EventExplanation {
  key: string
  summary: string
  detail?: string
}

interface EventEnvelopeBase<TType extends ExecutionEventType, TPayload> {
  id: string
  stepIndex: number
  type: TType
  payload: TPayload
  locationKey?: string
  explanation: EventExplanation
  metricDeltas?: Partial<Record<MetricKey, number>>
  isCheckpointHint?: boolean
}

export type ExecutionEvent =
  | EventEnvelopeBase<
      "execution.started",
      { inputSummary: string; elementCount: number }
    >
  | EventEnvelopeBase<
      "execution.completed",
      { summary: string; completedIndices?: number[] }
    >
  | EventEnvelopeBase<
      "execution.early_exit",
      {
        passNumber: number
        comparisonsSavedVsStandard: number
        reason: string
      }
    >
  | EventEnvelopeBase<"execution.failed", { reason: string; code: string }>
  | EventEnvelopeBase<"element.read", { index: number; value: number }>
  | EventEnvelopeBase<
      "element.write",
      {
        index: number
        previousValue: number
        nextValue: number
        itemId?: string
        initialIndex?: number
      }
    >
  | EventEnvelopeBase<
      "element.compare",
      {
        leftIndex: number
        rightIndex: number
        leftValue: number
        rightValue: number
        outcome: "lt" | "eq" | "gt"
      }
    >
  | EventEnvelopeBase<
      "comparison.resolved",
      {
        leftIndex: number
        rightIndex: number
        leftValue: number
        rightValue: number
        swapRequired: boolean
        mode?: "bubble" | "selection" | "insertion" | "shell" | "merge" | "quick" | "heap"
        selectedSource?: "left" | "right"
        isTie?: boolean
      }
    >
  | EventEnvelopeBase<
      "element.swap",
      {
        leftIndex: number
        rightIndex: number
        leftValue: number
        rightValue: number
      }
    >
  | EventEnvelopeBase<
      "swap.skipped",
      {
        passNumber: number
        index: number
        value: number
        reason: string
      }
    >
  | EventEnvelopeBase<
      "key.extracted",
      {
        passNumber: number
        index: number
        value: number
        itemId: string
        initialIndex: number
      }
    >
  | EventEnvelopeBase<
      "element.shift",
      {
        passNumber: number
        fromIndex: number
        toIndex: number
        value: number
        itemId: string
      }
    >
  | EventEnvelopeBase<
      "slot.moved",
      {
        fromIndex: number
        toIndex: number
      }
    >
  | EventEnvelopeBase<
      "insertion.position_found",
      {
        passNumber: number
        keyValue: number
        insertionIndex: number
        alreadyOrdered: boolean
        insertedAtStart: boolean
        predecessorValue?: number
      }
    >
  | EventEnvelopeBase<
      "key.inserted",
      {
        passNumber: number
        index: number
        originalPassIndex: number
        value: number
        itemId: string
        initialIndex: number
        comparisonsInPass: number
        shiftsInPass: number
        writesInPass: number
      }
    >
  | EventEnvelopeBase<
      "candidate.initialized",
      {
        passNumber: number
        targetIndex: number
        minIndex: number
        minValue: number
      }
    >
  | EventEnvelopeBase<
      "candidate.updated",
      {
        passNumber: number
        targetIndex: number
        previousMinIndex: number
        previousMinValue: number
        newMinIndex: number
        newMinValue: number
      }
    >
  | EventEnvelopeBase<
      "candidate.retained",
      {
        passNumber: number
        minIndex: number
        minValue: number
        scannedIndex: number
        scannedValue: number
      }
    >
  | EventEnvelopeBase<
      "selection.completed",
      {
        passNumber: number
        targetIndex: number
        minIndex: number
        minValue: number
        swapRequired: boolean
      }
    >
  | EventEnvelopeBase<
      "element.highlight",
      {
        indices: number[]
        markCompleted?: boolean
        clearPrevious?: boolean
      }
    >
  | EventEnvelopeBase<"pointer.move", PointerState>
  | EventEnvelopeBase<"range.highlight", RangeHighlight>
  | EventEnvelopeBase<
      "range.completed",
      {
        sortedFromIndex: number
        settledIndex: number
        sortedPrefixLength?: number
      }
    >
  | EventEnvelopeBase<"range.clear", { id?: string }>
  | EventEnvelopeBase<
      "pass.started",
      {
        passNumber: number
        totalPossiblePasses: number
        unsortedEndIndex: number
      }
    >
  | EventEnvelopeBase<
      "pass.completed",
      {
        passNumber: number
        swappedInPass: boolean
        sortedFromIndex: number
        sortedPrefixLength?: number
        selectedSwap?: [number, number] | null
        shiftsInPass?: number
        comparisonsInPass?: number
        insertedKey?: number
        insertionIndex?: number
        snapshot: number[]
      }
    >
  | EventEnvelopeBase<
      "variable.set",
      { name: string; value: unknown; scope?: string }
    >
  | EventEnvelopeBase<"variable.remove", { name: string }>
  | EventEnvelopeBase<"node.visit", { nodeId: string; label?: string }>
  | EventEnvelopeBase<
      "node.update",
      { nodeId: string; stateLabel: string; value?: unknown }
    >
  | EventEnvelopeBase<
      "edge.inspect",
      { fromId: string; toId: string; weight?: number }
    >
  | EventEnvelopeBase<
      "edge.highlight",
      { fromId: string; toId: string; tone?: "active" | "completed" }
    >
  | EventEnvelopeBase<"stack.push", { frameLabel: string; value?: unknown }>
  | EventEnvelopeBase<"stack.pop", { frameLabel: string; value?: unknown }>
  | EventEnvelopeBase<"queue.enqueue", { itemId: string; value: unknown }>
  | EventEnvelopeBase<"queue.dequeue", { itemId: string; value: unknown }>
  | EventEnvelopeBase<
      "matrix.read",
      { row: number; col: number; value: number }
    >
  | EventEnvelopeBase<
      "matrix.write",
      { row: number; col: number; previousValue: number; nextValue: number }
    >
  | EventEnvelopeBase<
      "function.enter",
      {
        frameId: string
        functionName: string
        args: Record<string, unknown>
      }
    >
  | EventEnvelopeBase<
      "function.exit",
      { frameId: string; functionName: string; returnValue?: unknown }
    >
  | EventEnvelopeBase<
      "memory.allocate",
      {
        blockId: string
        label: string
        units: number
        category: "logical-auxiliary" | "conceptual-allocation"
        description?: string
      }
    >
  | EventEnvelopeBase<"memory.release", { blockId: string }>
  | EventEnvelopeBase<
      "recursion.entered",
      {
        frameId: string
        parentId: string | null
        depth: number
        functionName: string
        lo: number
        hi: number
        values: number[]
        side: RecursionBranchSide
      }
    >
  | EventEnvelopeBase<
      "recursion.base_case",
      {
        frameId: string
        lo: number
        hi: number
        value?: number
      }
    >
  | EventEnvelopeBase<
      "range.split",
      {
        frameId: string
        lo: number
        mid: number
        hi: number
        leftId: string
        rightId: string
      }
    >
  | EventEnvelopeBase<
      "recursion.child_started",
      {
        parentId: string
        childId: string
        branch: "left" | "right"
        lo: number
        hi: number
      }
    >
  | EventEnvelopeBase<
      "recursion.child_completed",
      {
        parentId: string
        childId: string
        branch: "left" | "right"
        lo: number
        hi: number
      }
    >
  | EventEnvelopeBase<
      "recursion.returned",
      {
        frameId: string
        parentId: string | null
        depth: number
        lo: number
        hi: number
        sortedValues: number[]
      }
    >
  | EventEnvelopeBase<
      "merge.started",
      {
        frameId: string
        lo: number
        mid: number
        hi: number
      }
    >
  | EventEnvelopeBase<
      "buffer.allocated",
      {
        frameId: string
        leftCapacity: number
        rightCapacity: number
      }
    >
  | EventEnvelopeBase<
      "buffer.copied",
      {
        frameId: string
        lo: number
        mid: number
        hi: number
        leftItems: ArrayItemState[]
        rightItems: ArrayItemState[]
      }
    >
  | EventEnvelopeBase<
      "pointer.initialized",
      {
        frameId: string
        i: number
        j: number
        k?: number
        lo?: number
        hi?: number
        pivotIndex?: number
      }
    >
  | EventEnvelopeBase<
      "element.selected",
      {
        frameId: string
        source: "left" | "right"
        bufferIndex: number
        value: number
        targetIndex: number
        isTie?: boolean
      }
    >
  | EventEnvelopeBase<
      "buffer.exhausted",
      {
        frameId: string
        exhaustedSide: "left" | "right"
        remainingSide: "left" | "right"
      }
    >
  | EventEnvelopeBase<
      "merge.remainder_copied",
      {
        frameId: string
        source: "left" | "right"
        bufferIndex: number
        targetIndex: number
        value: number
      }
    >
  | EventEnvelopeBase<
      "merge.completed",
      {
        frameId: string
        lo: number
        mid: number
        hi: number
        depth: number
        sortedValues: number[]
      }
    >
  | EventEnvelopeBase<
      "buffer.released",
      {
        frameId: string
        units: number
      }
    >
  | EventEnvelopeBase<
      "partition.started",
      {
        frameId: string
        lo: number
        hi: number
        strategy: PivotStrategy
      }
    >
  | EventEnvelopeBase<
      "pivot.candidates_identified",
      {
        frameId: string
        lo: number
        hi: number
        strategy: PivotStrategy
        candidates: PivotCandidateInfo[]
      }
    >
  | EventEnvelopeBase<
      "pivot.candidate_compared",
      {
        frameId: string
        leftCandidate: PivotCandidateInfo
        rightCandidate: PivotCandidateInfo
        outcome: "lt" | "eq" | "gt"
        note: string
      }
    >
  | EventEnvelopeBase<
      "pivot.selected",
      {
        frameId: string
        pivotIndex: number
        pivotValue: number
        pivotElementId: string
        strategy: PivotStrategy
        rationale: string
      }
    >
  | EventEnvelopeBase<
      "pivot.relocated",
      {
        frameId: string
        fromIndex: number
        toIndex: number
        pivotValue: number
        pivotElementId: string
        relocated: boolean
      }
    >
  | EventEnvelopeBase<
      "partition.boundary_moved",
      {
        frameId: string
        previousI: number
        nextI: number
        includedIndex: number
        includedValue: number
        pivotValue: number
      }
    >
  | EventEnvelopeBase<
      "partition.scan_completed",
      {
        frameId: string
        lo: number
        hi: number
        boundaryIndex: number
        pivotIndex: number
        pivotValue: number
      }
    >
  | EventEnvelopeBase<
      "pivot.placement_started",
      {
        frameId: string
        fromIndex: number
        toIndex: number
        pivotValue: number
        pivotElementId: string
        swapRequired: boolean
      }
    >
  | EventEnvelopeBase<
      "pivot.finalized",
      {
        frameId: string
        finalIndex: number
        pivotValue: number
        pivotElementId: string
        leftLo: number
        leftHi: number
        rightLo: number
        rightHi: number
        depth: number
      }
    >
  | EventEnvelopeBase<
      "partition.completed",
      {
        frameId: string
        depth: number
        strategy: PivotStrategy
        lo: number
        hi: number
        pivotIndex: number
        pivotValue: number
        pivotElementId: string
        leftSize: number
        rightSize: number
        balanceScore: number
        comparisons: number
        swaps: number
      }
    >
  | EventEnvelopeBase<
      "heap.build_started",
      {
        mode: HeapMode
        elementCount: number
        lastInternalIndex: number
        totalInternalNodes: number
      }
    >
  | EventEnvelopeBase<
      "heap.build_node_selected",
      {
        nodeIndex: number
        nodeValue: number
        leftIndex: number | null
        rightIndex: number | null
        totalInternalNodes: number
      }
    >
  | EventEnvelopeBase<
      "heap.sift_started",
      {
        origin: "construction" | "extraction"
        rootIndex: number
        rootValue: number
        heapSize: number
        mode: HeapMode
      }
    >
  | EventEnvelopeBase<
      "heap.children_identified",
      {
        rootIndex: number
        rootValue: number
        leftIndex: number | null
        leftValue: number | null
        rightIndex: number | null
        rightValue: number | null
        heapSize: number
      }
    >
  | EventEnvelopeBase<
      "heap.candidate_selected",
      {
        rootIndex: number
        candidateIndex: number
        candidateValue: number
        reason: string
      }
    >
  | EventEnvelopeBase<
      "heap.candidate_changed",
      {
        rootIndex: number
        previousCandidateIndex: number
        previousCandidateValue: number
        candidateIndex: number
        candidateValue: number
        childSide: "left" | "right"
        mode: HeapMode
        reason: string
      }
    >
  | EventEnvelopeBase<
      "heap.sift_continued",
      {
        previousRootIndex: number
        nextRootIndex: number
        siftPath: number[]
        levelsDescended: number
      }
    >
  | EventEnvelopeBase<
      "heap.sift_completed",
      {
        origin: "construction" | "extraction"
        terminationKind: "heap-order-satisfied" | "leaf-reached" | "single-element"
        rootIndex: number
        levelsDescended: number
        siftPath: number[]
        reason: string
      }
    >
  | EventEnvelopeBase<
      "heap.build_node_completed",
      {
        nodeIndex: number
        processedCount: number
        totalInternalNodes: number
      }
    >
  | EventEnvelopeBase<
      "heap.build_completed",
      {
        mode: HeapMode
        heapSize: number
        rootValue: number | null
        constructionComparisons: number
        constructionSwaps: number
        heapValues: number[]
      }
    >
  | EventEnvelopeBase<
      "heap.extraction_started",
      {
        mode: HeapMode
        rootIndex: number
        rootValue: number
        extractionIndex: number
        endValue: number
        heapSize: number
      }
    >
  | EventEnvelopeBase<
      "heap.root_extracted",
      {
        mode: HeapMode
        extractedValue: number
        extractedItemId: string
        finalizedIndex: number
        replacedWithValue: number
      }
    >
  | EventEnvelopeBase<
      "heap.boundary_changed",
      {
        previousHeapSize: number
        nextHeapSize: number
        finalizedFromIndex: number
      }
    >
  | EventEnvelopeBase<
      "element.finalized",
      {
        index: number
        value: number
        itemId: string
        reason: "extracted-root" | "last-remaining-singleton"
      }
    >
  | EventEnvelopeBase<
      "heap.restore_started",
      {
        mode: HeapMode
        heapSize: number
        rootValue: number
      }
    >
  | EventEnvelopeBase<
      "heap.restore_completed",
      {
        mode: HeapMode
        heapSize: number
        rootValue: number | null
      }
    >
  | EventEnvelopeBase<
      "heap.invariant_checked",
      {
        report: HeapInvariantReport
      }
    >
  | EventEnvelopeBase<
      "counting.range_scan_started",
      {
        elementCount: number
        initialMin: number
        initialMax: number
        scannedCount: number
      }
    >
  | EventEnvelopeBase<
      "counting.minimum_updated",
      {
        index: number
        previousMin: number
        nextMin: number
      }
    >
  | EventEnvelopeBase<
      "counting.maximum_updated",
      {
        index: number
        previousMax: number
        nextMax: number
      }
    >
  | EventEnvelopeBase<
      "counting.range_calculated",
      {
        elementCount: number
        min: number
        max: number
        range: number
        distinctCount: number
      }
    >
  | EventEnvelopeBase<
      "buffer.initialized",
      {
        bufferId: "count" | "output"
        size: number
        min: number
        max: number
      }
    >
  | EventEnvelopeBase<
      "counting.frequency_selected",
      {
        inputIndex: number
        value: number
        min: number
        countIndex: number
      }
    >
  | EventEnvelopeBase<
      "counting.frequency_incremented",
      {
        inputIndex: number
        value: number
        countIndex: number
        previousCount: number
        nextCount: number
        processedInputCount: number
      }
    >
  | EventEnvelopeBase<
      "counting.prefix_started",
      {
        range: number
        min: number
        firstCount: number
      }
    >
  | EventEnvelopeBase<
      "counting.prefix_operands_selected",
      {
        leftIndex: number
        rightIndex: number
        leftValue: number
        rightValue: number
      }
    >
  | EventEnvelopeBase<
      "counting.prefix_updated",
      {
        index: number
        representedValue: number
        previousValue: number
        addedCumulative: number
        nextValue: number
        processedPrefixCount: number
      }
    >
  | EventEnvelopeBase<
      "counting.prefix_completed",
      {
        totalElements: number
        range: number
      }
    >
  | EventEnvelopeBase<
      "counting.output_allocated",
      {
        size: number
      }
    >
  | EventEnvelopeBase<
      "counting.placement_started",
      {
        elementCount: number
        min: number
      }
    >
  | EventEnvelopeBase<
      "counting.index_mapped",
      {
        inputIndex: number
        value: number
        min: number
        countIndex: number
      }
    >
  | EventEnvelopeBase<
      "counting.destination_calculated",
      {
        inputIndex: number
        value: number
        countIndex: number
        cursorBefore: number
        outputIndex: number
      }
    >
  | EventEnvelopeBase<
      "buffer.write",
      {
        bufferId: "output"
        inputIndex: number
        outputIndex: number
        value: number
        itemId: string
        initialIndex: number
        placedElementCount: number
      }
    >
  | EventEnvelopeBase<
      "counting.element_placed",
      {
        inputIndex: number
        outputIndex: number
        value: number
        itemId: string
        initialIndex: number
        placedElementCount: number
      }
    >
  | EventEnvelopeBase<
      "counting.cursor_decremented",
      {
        countIndex: number
        representedValue: number
        previousCursor: number
        nextCursor: number
      }
    >
  | EventEnvelopeBase<
      "counting.invariant_checked",
      {
        report: CountingSortInvariantReport
      }
    >
  | EventEnvelopeBase<
      "counting.prefix_added",
      {
        leftIndex: number
        rightIndex: number
        leftValue: number
        previousRightValue: number
        nextRightValue: number
      }
    >
  | EventEnvelopeBase<
      "radix.max_scan_started",
      {
        elementCount: number
        initialMax: number
        scannedCount: number
      }
    >
  | EventEnvelopeBase<
      "radix.maximum_updated",
      {
        index: number
        previousMax: number
        nextMax: number
      }
    >
  | EventEnvelopeBase<
      "radix.digit_count_determined",
      {
        maxValue: number
        base: number
        totalPasses: number
      }
    >
  | EventEnvelopeBase<
      "radix.pass_started",
      {
        passIndex: number
        totalPasses: number
        digitPosition: number
        exponent: number
        base: number
      }
    >
  | EventEnvelopeBase<
      "radix.digit_extracted",
      {
        index: number
        value: number
        exponent: number
        base: number
        digit: number
        phase: "frequency" | "placement"
      }
    >
  | EventEnvelopeBase<
      "radix.bucket_incremented",
      {
        index: number
        value: number
        digit: number
        previousCount: number
        nextCount: number
      }
    >
  | EventEnvelopeBase<
      "radix.output_placed",
      {
        workingIndex: number
        outputIndex: number
        value: number
        initialIndex: number
        digit: number
        remainingCursor: number
      }
    >
  | EventEnvelopeBase<
      "radix.buffers_swapped",
      {
        passIndex: number
        digitPosition: number
        exponent: number
        base: number
        exchangeCount: number
      }
    >
  | EventEnvelopeBase<
      "radix.pass_completed",
      {
        passIndex: number
        totalPasses: number
        digitPosition: number
        exponent: number
        base: number
        snapshotValues: number[]
      }
    >
  | EventEnvelopeBase<
      "bucket.range_scan_started",
      {
        elementCount: number
        initialMin: number
        initialMax: number
        scannedCount: number
      }
    >
  | EventEnvelopeBase<
      "bucket.minimum_updated",
      {
        index: number
        previousMin: number
        nextMin: number
      }
    >
  | EventEnvelopeBase<
      "bucket.maximum_updated",
      {
        index: number
        previousMax: number
        nextMax: number
      }
    >
  | EventEnvelopeBase<
      "bucket.range_calculated",
      {
        elementCount: number
        min: number
        max: number
        range: number
      }
    >
  | EventEnvelopeBase<
      "bucket.partition_created",
      {
        min: number
        max: number
        range: number
        bucketCount: number
      }
    >
  | EventEnvelopeBase<
      "bucket.allocated",
      {
        bucketCount: number
        boundaries: BucketBoundary[]
      }
    >
  | EventEnvelopeBase<
      "bucket.mapping_calculated",
      {
        inputIndex: number
        value: number
        min: number
        range: number
        bucketCount: number
        bucketIndex: number
        equation: string
      }
    >
  | EventEnvelopeBase<
      "bucket.element_distributed",
      {
        inputIndex: number
        bucketIndex: number
        value: number
        itemId: string
        initialIndex: number
        distributedCount: number
      }
    >
  | EventEnvelopeBase<
      "bucket.distribution_completed",
      {
        bucketCount: number
        occupancies: number[]
        nonemptyBuckets: number
        emptyBuckets: number
        maxOccupancy: number
      }
    >
  | EventEnvelopeBase<
      "bucket.local_sort_started",
      {
        bucketIndex: number
        elementCount: number
        lowerBound: number
        upperBound: number
        context: NestedExecutionContext
      }
    >
  | EventEnvelopeBase<
      "bucket.local_sort_skipped",
      {
        bucketIndex: number
        elementCount: number
        completedBuckets: number
        reason: "empty" | "singleton"
      }
    >
  | EventEnvelopeBase<
      "bucket.local_sort_completed",
      {
        bucketIndex: number
        comparisons: number
        shifts: number
        insertions: number
        writes: number
        completedBuckets: number
        sortedValues: number[]
      }
    >
  | EventEnvelopeBase<
      "bucket.collection_started",
      {
        bucketCount: number
        elementCount: number
      }
    >
  | EventEnvelopeBase<
      "bucket.element_collected",
      {
        bucketIndex: number
        localIndex: number
        outputIndex: number
        value: number
        itemId: string
        initialIndex: number
        collectedCount: number
        bucketDone: boolean
      }
    >
  | EventEnvelopeBase<
      "bucket.collection_completed",
      {
        collectedCount: number
        outputValues: number[]
      }
    >
  | EventEnvelopeBase<
      "gap.sequence_generated",
      {
        strategy: GapSequenceStrategy
        gapSequence: number[]
        elementCount: number
        formula: string
      }
    >
  | EventEnvelopeBase<
      "gap.pass_started",
      {
        gap: number
        gapIndex: number
        totalGapPasses: number
        elementCount: number
      }
    >
  | EventEnvelopeBase<
      "gap.groups_initialized",
      {
        gap: number
        groups: GapGroup[]
      }
    >
  | EventEnvelopeBase<
      "insertion.started",
      {
        gap: number
        i: number
        remainderGroup: number
        value: number
        itemId: string
      }
    >
  | EventEnvelopeBase<
      "hole.moved",
      {
        gap: number
        fromIndex: number
        toIndex: number
        nextJ: number
      }
    >
  | EventEnvelopeBase<
      "insertion.completed",
      {
        gap: number
        i: number
        insertionIndex: number
        remainderGroup: number
        keyValue: number
        itemId: string
        comparisonsInInsertion: number
        shiftsInInsertion: number
        writesInInsertion: number
        completedInsertions: number
      }
    >
  | EventEnvelopeBase<
      "gap.pass_completed",
      {
        gap: number
        gapIndex: number
        totalGapPasses: number
        comparisons: number
        shifts: number
        writes: number
        insertions: number
        totalShiftDistance: number
        maxShiftDistance: number
        values: number[]
        itemIds: string[]
        gapSortedVerified: boolean
      }
    >
  | EventEnvelopeBase<
      "gap.reduced",
      {
        previousGap: number
        nextGap: number | null
        remainingGaps: number[]
      }
    >
  | EventEnvelopeBase<
      "range.initialized",
      {
        left: number
        right: number
        elementCount: number
      }
    >
  | EventEnvelopeBase<
      "cycle.started",
      {
        cycleIndex: number
        left: number
        right: number
      }
    >
  | EventEnvelopeBase<
      "sweep.started",
      {
        sweepIndex: number
        cycleIndex: number
        direction: SweepDirection
        left: number
        right: number
        values: number[]
        itemIds: string[]
      }
    >
  | EventEnvelopeBase<
      "sweep.completed",
      {
        sweepIndex: number
        cycleIndex: number
        direction: SweepDirection
        leftAtStart: number
        rightAtStart: number
        leftAfter: number
        rightAfter: number
        comparisons: number
        swaps: number
        writes: number
        terminatedEarly: boolean
        terminationReason: CocktailTerminationReason | null
        values: number[]
        itemIds: string[]
      }
    >
  | EventEnvelopeBase<
      "boundary.moved",
      {
        boundary: "left" | "right"
        previousValue: number
        nextValue: number
        settledIndex: number
      }
    >
  | EventEnvelopeBase<
      "direction.changed",
      {
        fromDirection: SweepDirection
        toDirection: SweepDirection
        left: number
        right: number
      }
    >
  | EventEnvelopeBase<
      "cycle.completed",
      {
        cycleIndex: number
        left: number
        right: number
        converged: boolean
      }
    >
  | EventEnvelopeBase<
      "gap.initialized",
      {
        initialGap: number
        shrinkFactor: number
        elementCount: number
      }
    >
  | EventEnvelopeBase<
      "gap.reduction_started",
      {
        previousGap: number
        shrinkFactor: number
        rawQuotient: number
        flooredValue: number
        clampedGap: number
      }
    >
  | EventEnvelopeBase<
      "gap.changed",
      {
        previousGap: number
        nextGap: number
        reductionNumber: number
      }
    >
  | EventEnvelopeBase<
      "gap.retained",
      {
        gap: number
        reason: string
      }
    >
  | EventEnvelopeBase<
      "convergence.started",
      {
        passIndex: number
        gap: number
      }
    >
  | EventEnvelopeBase<
      "convergence.checked",
      {
        passIndex: number
        gap: number
        swappedInPass: boolean
        converged: boolean
        remainingAction: string
      }
    >
  | EventEnvelopeBase<
      "search.started",
      {
        target: number
        mode:
          | LinearSearchMode
          | BinarySearchMode
          | "jump"
          | InterpolationSearchMode
          | ExponentialSearchMode
          | FibonacciSearchMode
          | TernarySearchMode
        elementCount: number
        implementation?:
          | BinarySearchImplementation
          | JumpStrategy
          | "interpolation"
          | "exponential"
          | "fibonacci"
          | "ternary"
      }
    >
  | EventEnvelopeBase<
      "search.range_initialized",
      {
        low: number
        high: number
        convention: BinaryBoundaryConvention
        phaseLabel?: "first" | "last"
      }
    >
  | EventEnvelopeBase<
      "search.midpoint_calculated",
      {
        low: number
        high: number
        mid: number
        value: number
        target: number
        convention: BinaryBoundaryConvention
      }
    >
  | EventEnvelopeBase<
      "search.direction_selected",
      {
        mid: number
        midValue: number
        target: number
        direction: BinarySearchDirection
        reason: string
      }
    >
  | EventEnvelopeBase<
      "search.range_eliminated",
      {
        eliminatedIndices: number[]
        side: "left" | "right" | "midpoint" | "middle" | "outer" | "both"
        low: number
        high: number
      }
    >
  | EventEnvelopeBase<
      "search.boundary_updated",
      {
        low: number
        high: number
        updatedPointer: "low" | "high"
        previousValue: number
        nextValue: number
        convention: BinaryBoundaryConvention
      }
    >
  | EventEnvelopeBase<
      "search.candidate_updated",
      {
        candidateIndex: number
        previousCandidate: number | null
        mode: "first" | "last"
      }
    >
  | EventEnvelopeBase<
      "search.boundary_phase_started",
      {
        phase: "first" | "last"
        label: string
      }
    >
  | EventEnvelopeBase<
      "search.boundary_phase_completed",
      {
        phase: "first" | "last"
        boundaryIndex: number
        probes: number
      }
    >
  | EventEnvelopeBase<
      "search.insertion_position_found",
      {
        insertionIndex: number
        target: number
        mode: "lower-bound" | "upper-bound"
      }
    >
  | EventEnvelopeBase<
      "search.output_index_recorded",
      {
        index: number
        target: number
        outputPosition: number
      }
    >
  | EventEnvelopeBase<
      "search.element_visited",
      {
        index: number
        value: number
        target: number
        mode: LinearSearchMode | BinarySearchMode
      }
    >
  | EventEnvelopeBase<
      "search.element_rejected",
      {
        index: number
        value: number
        target: number
        mode: LinearSearchMode | BinarySearchMode
      }
    >
  | EventEnvelopeBase<
      "search.match_found",
      {
        index: number
        value: number
        target: number
        mode:
          | LinearSearchMode
          | BinarySearchMode
          | "jump"
          | InterpolationSearchMode
          | ExponentialSearchMode
          | FibonacciSearchMode
          | TernarySearchMode
          | HashCollisionStrategy
      }
    >
  | EventEnvelopeBase<
      "search.latest_match_updated",
      {
        index: number
        value: number
        previousMatchIndex: number | null
      }
    >
  | EventEnvelopeBase<
      "search.match_recorded",
      {
        index: number
        value: number
        indices: number[]
      }
    >
  | EventEnvelopeBase<
      "search.early_exit",
      {
        matchedIndex: number
        value: number
        comparisons: number
        reason?: string
      }
    >
  | EventEnvelopeBase<
      "search.range_exhausted",
      {
        mode:
          | LinearSearchMode
          | BinarySearchMode
          | "jump"
          | InterpolationSearchMode
          | ExponentialSearchMode
          | FibonacciSearchMode
          | TernarySearchMode
          | HashCollisionStrategy
        visitedCount: number
        matchCount: number
      }
    >
  | EventEnvelopeBase<
      "search.result_returned",
      {
        mode:
          | LinearSearchMode
          | BinarySearchMode
          | "jump"
          | InterpolationSearchMode
          | ExponentialSearchMode
          | FibonacciSearchMode
          | TernarySearchMode
          | HashCollisionStrategy
        target: number
        result:
          | LinearSearchResult
          | BinarySearchResult
          | JumpSearchResult
          | InterpolationSearchResult
          | ExponentialSearchResult
          | FibonacciSearchResult
          | TernarySearchResult
          | HashSearchResult
        comparisons: number
      }
    >
  | EventEnvelopeBase<
      "jump.size_calculated",
      {
        elementCount: number
        strategy: JumpStrategy
        jumpSize: number
        customJumpSize: number | null
        blockCount: number
      }
    >
  | EventEnvelopeBase<
      "jump.partition_initialized",
      {
        elementCount: number
        jumpSize: number
        blocks: Omit<JumpBlock, "status">[]
      }
    >
  | EventEnvelopeBase<
      "jump.block_selected",
      {
        blockIndex: number
        start: number
        end: number
        endpoint: number
        fromEndpoint: number | null
      }
    >
  | EventEnvelopeBase<
      "jump.endpoint_selected",
      {
        blockIndex: number
        start: number
        end: number
        endpoint: number
        value: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "jump.block_eliminated",
      {
        blockIndex: number
        start: number
        end: number
        endpoint: number
        endpointValue: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "jump.block_advanced",
      {
        fromBlockIndex: number
        toBlockIndex: number
        fromEndpoint: number
        toEndpoint: number
        jumpSize: number
      }
    >
  | EventEnvelopeBase<
      "jump.candidate_block_found",
      {
        blockIndex: number
        start: number
        end: number
        endpoint: number
        endpointValue: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "jump.scan_started",
      {
        blockIndex: number
        start: number
        end: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "jump.scan_advanced",
      {
        blockIndex: number
        fromIndex: number
        toIndex: number
      }
    >
  | EventEnvelopeBase<
      "interpolation.boundaries_read",
      {
        iteration: number
        low: number
        high: number
        lowValue: number
        highValue: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "interpolation.lower_bound_checked",
      {
        iteration: number
        low: number
        lowValue: number
        target: number
        outOfRange: boolean
      }
    >
  | EventEnvelopeBase<
      "interpolation.upper_bound_checked",
      {
        iteration: number
        high: number
        highValue: number
        target: number
        outOfRange: boolean
      }
    >
  | EventEnvelopeBase<
      "interpolation.equal_boundaries_checked",
      {
        iteration: number
        low: number
        high: number
        lowValue: number
        highValue: number
        equal: boolean
        explanation: string
      }
    >
  | EventEnvelopeBase<
      "interpolation.constant_range_resolved",
      {
        iteration: number
        low: number
        high: number
        value: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "interpolation.numerator_calculated",
      {
        iteration: number
        low: number
        high: number
        lowValue: number
        target: number
        valueDifference: number
        indexSpan: number
        numerator: number
      }
    >
  | EventEnvelopeBase<
      "interpolation.denominator_calculated",
      {
        iteration: number
        lowValue: number
        highValue: number
        denominator: number
      }
    >
  | EventEnvelopeBase<
      "interpolation.position_calculated",
      {
        iteration: number
        low: number
        high: number
        lowValue: number
        highValue: number
        target: number
        numerator: number
        denominator: number
        fractionalOffset: number
        continuousPosition: number
        estimatedOffset: number
        position: number
      }
    >
  | EventEnvelopeBase<
      "search.best_match_updated",
      {
        candidateIndex: number
        previousCandidate: number | null
        value: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "search.boundaries_updated",
      {
        previousLow: number
        previousHigh: number
        low: number
        high: number
        updatedPointer: "low" | "high" | "both"
        comparisonText: string
        outcomeText: string
      }
    >
  | EventEnvelopeBase<
      "exponential.initial_probe",
      {
        index: number
        value: number
        target: number
        matched: boolean
        exceeded: boolean
      }
    >
  | EventEnvelopeBase<
      "exponential.expansion_started",
      {
        initialBound: number
        elementCount: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "exponential.bound_selected",
      {
        bound: number
        previousValidBound: number | null
        inBounds: boolean
        elementCount: number
      }
    >
  | EventEnvelopeBase<
      "exponential.bound_checked",
      {
        bound: number
        value: number
        target: number
        continueDoubling: boolean
      }
    >
  | EventEnvelopeBase<
      "exponential.bound_doubled",
      {
        previousBound: number
        nextBound: number
        nextInBounds: boolean
        doublings: number
      }
    >
  | EventEnvelopeBase<
      "exponential.expansion_stopped",
      {
        stoppingBound: number
        lastValidBound: number
        outOfBounds: boolean
        reason: string
      }
    >
  | EventEnvelopeBase<
      "exponential.candidate_range_calculated",
      {
        stoppingBound: number
        elementCount: number
        low: number
        high: number
        size: number
        eliminatedLeftIndices: number[]
        eliminatedRightIndices: number[]
      }
    >
  | EventEnvelopeBase<
      "exponential.binary_search_started",
      {
        low: number
        high: number
        target: number
        mode: ExponentialSearchMode
      }
    >
  | EventEnvelopeBase<
      "exponential.binary_search_completed",
      {
        low: number
        high: number
        resultIndex: number
        binaryProbes: number
        binaryComparisons: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.generation_started",
      {
        arrayLength: number
        initialSequence: number[]
        fibM2: number
        fibM1: number
        fibM: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.number_generated",
      {
        step: number
        prev2: number
        prev1: number
        nextValue: number
        sequenceIndex: number
        targetLength: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.initial_window_selected",
      {
        arrayLength: number
        fibM2: number
        fibM1: number
        fibM: number
        sequence: number[]
        additions: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.offset_initialized",
      {
        offset: number
        arrayLength: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.probe_calculated",
      {
        offset: number
        fibM2: number
        rawIndex: number
        maxIndex: number
        clampedIndex: number
        wasClamped: boolean
        fibM1: number
        fibM: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.probe_clamped",
      {
        rawIndex: number
        maxIndex: number
        clampedIndex: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.partition_selected",
      {
        direction: "right" | "left" | "left-first-occurrence" | "match"
        probeIndex: number
        probeValue: number
        target: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.window_updated",
      {
        direction: "left" | "right"
        prevFibM2: number
        prevFibM1: number
        prevFibM: number
        fibM2: number
        fibM1: number
        fibM: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.offset_updated",
      {
        previousOffset: number
        nextOffset: number
        excludedCount: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.final_candidate_selected",
      {
        finalIndex: number
        fibM1: number
        offset: number
        value: number
      }
    >
  | EventEnvelopeBase<
      "fibonacci.final_candidate_skipped",
      {
        fibM1: number
        finalIndex: number
        arrayLength: number
        reason: string
      }
    >
  | EventEnvelopeBase<
      "ternary.iteration_started",
      {
        iteration: number
        low: number
        high: number
        remaining: number
      }
    >
  | EventEnvelopeBase<
      "ternary.third_calculated",
      {
        iteration: number
        low: number
        high: number
        third: number
      }
    >
  | EventEnvelopeBase<
      "ternary.midpoints_calculated",
      {
        iteration: number
        low: number
        high: number
        third: number
        mid1: number
        mid2: number
        midpointsCoincide: boolean
        left: [number, number] | null
        middle: [number, number] | null
        right: [number, number] | null
      }
    >
  | EventEnvelopeBase<
      "ternary.first_probe_selected",
      {
        iteration: number
        mid1: number
      }
    >
  | EventEnvelopeBase<
      "ternary.second_probe_selected",
      {
        iteration: number
        mid2: number
      }
    >
  | EventEnvelopeBase<
      "ternary.second_probe_skipped",
      {
        iteration: number
        mid1: number
        mid2: number
        reason: "first-midpoint-matched" | "midpoints-coincide"
      }
    >
  | EventEnvelopeBase<
      "ternary.partition_selected",
      {
        iteration: number
        decision:
          | "left"
          | "middle"
          | "right"
          | "match"
          | "first-occurrence-left"
          | "coinciding-stop"
        mid1: number
        mid2: number
        nextLow: number
        nextHigh: number
      }
    >
  | EventEnvelopeBase<
      "ternary.iteration_completed",
      {
        iteration: number
        low: number
        high: number
      }
    >
  | EventEnvelopeBase<
      "hash.table_initialized",
      {
        capacity: number
        elementCount: number
        strategy: HashCollisionStrategy
      }
    >
  | EventEnvelopeBase<
      "hash.entry_inserted",
      {
        sourceIndex: number
        key: number
        hash: number
        bucketIndex: number
        collisionCount: number
      }
    >
  | EventEnvelopeBase<
      "hash.lookup_started",
      {
        target: number
        hash: number
        capacity: number
        loadFactor: number
      }
    >
  | EventEnvelopeBase<
      "hash.bucket_probed",
      {
        bucketIndex: number
        slotKey: number | null
        sourceIndex: number | null
        stepCollision: boolean
        matched: boolean
      }
    >
  | EventEnvelopeBase<
      "hash.lookup_completed",
      {
        found: boolean
        resultIndex: number
        bucketIndex: number | null
        totalCollisions: number
      }
    >
  | EventEnvelopeBase<
      "traversal.initialized",
      {
        direction: TraversalDirection
        stride: number
        operation: TraversalOperation
        target?: number
        elementCount: number
        scheduledIndices: number[]
        skippedIndices: number[]
      }
    >
  | EventEnvelopeBase<
      "accumulator.initialized",
      {
        operation: TraversalOperation
        accumulator: TraversalAccumulator
        formula?: string
        detail: string
      }
    >
  | EventEnvelopeBase<
      "accumulator.updated",
      {
        operation: TraversalOperation
        index: number
        value: number
        accumulator: TraversalAccumulator
        label: string
        formula?: string
        detail: string
        previousValue?: string
        currentValue?: string
        nextValue?: string
      }
    >
  | EventEnvelopeBase<
      "traversal.element.completed",
      {
        index: number
        value: number
        visitedCount: number
        scheduledTotal: number
      }
    >
  | EventEnvelopeBase<
      "traversal.result",
      {
        direction: TraversalDirection
        stride: number
        operation: TraversalOperation
        result: TraversalResult
        inputUnchanged: true
      }
    >
  | EventEnvelopeBase<
      "insertion.initialized",
      {
        values: number[]
        originalLength: number
        capacity: number
        insertionIndex: number
        insertionValue: number
        incomingElement: ArrayItemState
        storageMode: ArrayStorageMode
      }
    >
  | EventEnvelopeBase<
      "capacity.checked",
      {
        logicalLength: number
        capacity: number
        storageMode: ArrayStorageMode
        fits: boolean
        needsExpansion: boolean
        exceeded: boolean
        checkKind?: "insertion" | "shrink"
        shouldShrink?: boolean
        shrinkPolicy?: ShrinkPolicy
      }
    >
  | EventEnvelopeBase<
      "memory.allocated",
      {
        oldCapacity: number
        newCapacity: number
        growthFactor: number
        reason?: "expand" | "shrink"
      }
    >
  | EventEnvelopeBase<
      "element.relocated",
      {
        sourceIndex: number
        destinationIndex: number
        element: ArrayItemState
      }
    >
  | EventEnvelopeBase<
      "storage.committed",
      {
        oldCapacity: number
        newCapacity: number
        logicalLength: number
      }
    >
  | EventEnvelopeBase<
      "element.shifted",
      {
        fromIndex: number
        toIndex: number
        value: number
        element: ArrayItemState
        remainingShifts: number
      }
    >
  | EventEnvelopeBase<
      "insertion.value.written",
      {
        index: number
        element: ArrayItemState
      }
    >
  | EventEnvelopeBase<
      "array.length.updated",
      {
        previousLength: number
        nextLength: number
        capacity: number
      }
    >
  | EventEnvelopeBase<
      "insertion.result",
      {
        result: InsertionResult
      }
    >
  | EventEnvelopeBase<
      "deletion.initialized",
      {
        values: number[]
        originalLength: number
        capacity: number
        operation: DeletionOperation
        storageMode: ArrayStorageMode
        shrinkPolicy: ShrinkPolicy
      }
    >
  | EventEnvelopeBase<
      "deletion.target.found",
      {
        index: number
        value: number
        element: ArrayItemState
        occurrence: "first"
      }
    >
  | EventEnvelopeBase<
      "deletion.element.removed",
      {
        index: number
        element: ArrayItemState
        mode: "index" | "first" | "all"
        removedCount: number
      }
    >
  | EventEnvelopeBase<
      "element.compacted",
      {
        fromIndex: number
        toIndex: number
        element: ArrayItemState
        writePointerAfter: number
      }
    >
  | EventEnvelopeBase<
      "slot.cleared",
      {
        index: number
        previousValue: number | null
        previousId: string | null
        remainingToClear: number
      }
    >
  | EventEnvelopeBase<
      "capacity.updated",
      {
        previousCapacity: number
        nextCapacity: number
        reason: "expand" | "shrink"
      }
    >
  | EventEnvelopeBase<
      "deletion.shrink.skipped",
      {
        status: "disabled" | "above-threshold" | "not-applicable" | "failed"
        logicalLength: number
        capacity: number
        reason: string
      }
    >
  | EventEnvelopeBase<
      "deletion.result",
      {
        result: DeletionResult
      }
    >
  | EventEnvelopeBase<
      "reversal.initialized",
      {
        values: readonly number[]
        length: number
        capacity: number
        strategy: ReversalStrategy
        rangeMode: ReversalRangeMode
        start: number
        end: number
        expectedSwaps: number
      }
    >
  | EventEnvelopeBase<
      "condition.evaluated",
      {
        left: number
        right: number
        holds: boolean
        kind: "while-left-lt-right" | "base-case-ge"
        iteration?: number
      }
    >
  | EventEnvelopeBase<
      "element.swap.completed",
      {
        leftIndex: number
        rightIndex: number
        leftValue: number
        rightValue: number
        swapNumber: number
        totalSwaps: number
      }
    >
  | EventEnvelopeBase<
      "range.finalized",
      {
        leftIndex: number
        rightIndex: number
        rangeStart: number
        rangeEnd: number
        finalizedIndices: readonly number[]
      }
    >
  | EventEnvelopeBase<
      "reversal.center.finalized",
      {
        centerIndex: number
        value: number
      }
    >
  | EventEnvelopeBase<
      "function.call",
      {
        frameId: string
        parentFrameId: string | null
        functionName: string
        left: number
        right: number
        depth: number
      }
    >
  | EventEnvelopeBase<
      "function.base-case",
      {
        frameId: string
        left: number
        right: number
        depth: number
        reason: string
      }
    >
  | EventEnvelopeBase<
      "reversal.output.allocated",
      {
        capacity: number
        logicalLength: number
      }
    >
  | EventEnvelopeBase<
      "reversal.source.mapped",
      {
        outputIndex: number
        sourceIndex: number
        inRange: boolean
        start: number
        end: number
      }
    >
  | EventEnvelopeBase<
      "reversal.output.written",
      {
        outputIndex: number
        sourceIndex: number
        element: ArrayItemState
        value: number
      }
    >
  | EventEnvelopeBase<
      "reversal.result",
      {
        result: ReversalResult
      }
    >
  | EventEnvelopeBase<
      "math.gcd.started",
      {
        a: number
        b: number
      }
    >
  | EventEnvelopeBase<
      "math.gcd.remainder",
      {
        step: number
        dividend: number
        divisor: number
        quotient: number
        remainder: number
        nextA: number
        nextB: number
      }
    >
  | EventEnvelopeBase<
      "math.gcd.completed",
      {
        initialA: number
        initialB: number
        gcd: number
        remainderOperations: number
        steps: readonly RotationGcdStep[]
      }
    >
  | EventEnvelopeBase<
      "rotation.normalized",
      {
        values: readonly number[]
        length: number
        capacity: number
        direction: RotationDirection
        strategy: RotationStrategy
        requestedDistance: number
        normalizedDistance: number
        effectiveLeftDistance: number
      }
    >
  | EventEnvelopeBase<
      "rotation.no-op",
      {
        reason: "empty" | "singleton" | "zero-distance"
        detail: string
      }
    >
  | EventEnvelopeBase<
      "rotation.shift.started",
      {
        shiftNumber: number
        totalShifts: number
        direction: RotationDirection
      }
    >
  | EventEnvelopeBase<
      "rotation.shift.completed",
      {
        shiftNumber: number
        totalShifts: number
      }
    >
  | EventEnvelopeBase<
      "rotation.mapping.calculated",
      {
        destinationIndex: number
        sourceIndex: number
        effectiveLeftDistance: number
        length: number
        wrapped: boolean
      }
    >
  | EventEnvelopeBase<
      "rotation.phase.started",
      {
        phaseId: string
        phaseNumber: number
        title: string
        start: number
        end: number
      }
    >
  | EventEnvelopeBase<
      "rotation.phase.completed",
      {
        phaseId: string
        phaseNumber: number
        start: number
        end: number
        swaps: number
        reads: number
        writes: number
      }
    >
  | EventEnvelopeBase<
      "rotation.cycle.started",
      {
        cycleIndex: number
        startIndex: number
        totalCycles: number
        cycleLength: number
        sequence: readonly number[]
      }
    >
  | EventEnvelopeBase<
      "rotation.cycle.next-index",
      {
        cycleIndex: number
        currentIndex: number
        nextIndex: number
        effectiveLeftDistance: number
        length: number
        wrapped: boolean
      }
    >
  | EventEnvelopeBase<
      "rotation.cycle.closure-checked",
      {
        cycleIndex: number
        currentIndex: number
        nextIndex: number
        startIndex: number
        closed: boolean
      }
    >
  | EventEnvelopeBase<
      "rotation.cycle.closed",
      {
        cycleIndex: number
        startIndex: number
        closingWriteIndex: number
      }
    >
  | EventEnvelopeBase<
      "rotation.result",
      {
        result: RotationResult
      }
    >
  | EventEnvelopeBase<
      "prefix.initialized",
      {
        mode: PrefixSumMode
        representation: PrefixRepresentation
        subarrayStrategy: PrefixSubarrayStrategy
        input: readonly number[]
        capacity: number
        targetK: number | null
        frequencyTarget: number | null
        matrixInput: readonly (readonly number[])[] | null
        inputVersion: string
        reusedSnapshot: boolean
        prefilledPrefix?: readonly number[]
        prefilledMatrixPrefix?: readonly (readonly number[])[]
        allocatedSlots: number
        initializationWrites: number
        sentinelWrites: number
        initialPrefixWrites: number
      }
    >
  | EventEnvelopeBase<
      "prefix.construction.started",
      {
        mode: PrefixSumMode
        representation: PrefixRepresentation
        length: number
      }
    >
  | EventEnvelopeBase<
      "prefix.value.computed",
      {
        inputIndex: number
        prefixIndex: number
        inputValue: number
        previousPrefixIndex: number | null
        previousPrefixValue: number | null
        writtenValue: number
        formula: string
        inputReadsDelta: number
        prefixReadsDelta: number
        additionsDelta: number
        prefixWritesDelta: number
      }
    >
  | EventEnvelopeBase<
      "prefix.construction.completed",
      {
        representation: PrefixRepresentation
        prefix: readonly number[]
      }
    >
  | EventEnvelopeBase<
      "prefix.query.started",
      {
        query: RangeQuerySpec
        representation: PrefixRepresentation
      }
    >
  | EventEnvelopeBase<
      "prefix.query.operand-read",
      {
        side: "left" | "right"
        prefixIndex: number
        value: number
      }
    >
  | EventEnvelopeBase<
      "prefix.query.subtracted",
      {
        left: number
        right: number
        sum: number
        length: number
        average: number
        formula: string
        subtractionsDelta: number
        additionsDelta: number
        divisionsDelta: number
      }
    >
  | EventEnvelopeBase<
      "prefix.query.completed",
      {
        result: CompletedQueryResult
      }
    >
  | EventEnvelopeBase<
      "prefix.snapshot.invalidated",
      {
        reason: string
      }
    >
  | EventEnvelopeBase<
      "frequency.indicator.computed",
      {
        inputIndex: number
        inputValue: number
        target: number
        indicatorValue: 0 | 1
      }
    >
  | EventEnvelopeBase<
      "frequency.lookup.completed",
      {
        inputIndex: number
        runningPrefix: number
        requiredPrefix: number
        key: number
        countFound: number
        formula: string
        matchLookupsDelta: number
        updateLookupsDelta: number
      }
    >
  | EventEnvelopeBase<
      "frequency.updated",
      {
        inputIndex: number
        key: number
        newCount: number
        entries: readonly [number, number][]
        frequencyWritesDelta: number
        frequencyIncrementsDelta: number
      }
    >
  | EventEnvelopeBase<
      "subarray.required-prefix.computed",
      {
        inputIndex: number
        inputValue: number
        runningPrefix: number
        targetK: number
        requiredPrefix: number
        inputReadsDelta: number
        runningAdditionsDelta: number
        requiredSubtractionsDelta: number
      }
    >
  | EventEnvelopeBase<
      "subarray.matches.added",
      {
        matchesAdded: number
        totalMatches: number
        resultAdditionsDelta: number
        quadraticCandidatesDelta: number
        quadraticRange?: readonly [number, number]
        row?: SubarrayTraceRow
        newRanges?: readonly [number, number][]
      }
    >
  | EventEnvelopeBase<
      "matrix.prefix.cell-computed",
      {
        inputRow: number
        inputCol: number
        prefixRow: number
        prefixCol: number
        inputValue: number
        above: number
        left: number
        overlap: number
        value: number
        formula: string
      }
    >
  | EventEnvelopeBase<
      "matrix.rectangle.operand-read",
      {
        rectangle: RectangleQuerySpec
        role: "full" | "above" | "left" | "overlap"
        label: string
        row: number
        col: number
        sign: "+" | "-"
        value: number
      }
    >
  | EventEnvelopeBase<
      "matrix.rectangle.completed",
      {
        result: CompletedRectangleResult
      }
    >
  | EventEnvelopeBase<
      "prefix.result",
      {
        summary: PrefixResultSummary
      }
    >
  | EventEnvelopeBase<
      "suffix.initialized",
      {
        mode: SuffixSumMode
        representation: SuffixRepresentation
        equilibriumStrategy: EquilibriumStrategy
        equilibriumTarget: EquilibriumTarget
        productStrategy: ProductStrategy
        input: readonly number[]
        capacity: number
        frequencyTarget: number | null
        inputVersion: string
        reusedSnapshot: boolean
        prefilledSuffix?: readonly number[]
        prefilledPrefixCompare?: readonly number[]
        allocatedSlots: number
        sentinelWrites: number
        initializationWrites: number
        initialSuffixWrites: number
      }
    >
  | EventEnvelopeBase<
      "suffix.construction.started",
      {
        mode: SuffixSumMode
        representation: SuffixRepresentation
      }
    >
  | EventEnvelopeBase<
      "suffix.operand.read",
      {
        inputIndex: number
        inputValue: number
        nextSuffixIndex: number | null
        nextSuffixValue: number | null
      }
    >
  | EventEnvelopeBase<
      "suffix.value.computed",
      {
        index: number
        value: number
        inputValue: number | null
        nextSuffixValue: number | null
        formulaText: string
        isSentinel?: boolean
      }
    >
  | EventEnvelopeBase<
      "suffix.construction.completed",
      {
        representation: SuffixRepresentation
        suffix: readonly number[]
      }
    >
  | EventEnvelopeBase<
      "suffix.query.started",
      {
        queryId: string
        left: number
        right: number
        representation: SuffixRepresentation
        isSuffixAverage?: boolean
      }
    >
  | EventEnvelopeBase<
      "suffix.query.operand-read",
      {
        operandRole: "left-bound" | "right-bound" | "first-input" | "singleton"
        source: "suffix" | "input"
        index: number
        value: number
      }
    >
  | EventEnvelopeBase<
      "suffix.query.subtracted",
      {
        left: number
        right: number
        leftVal: number
        rightVal: number
        sum: number
      }
    >
  | EventEnvelopeBase<
      "suffix.query.completed",
      {
        result: CompletedQueryResult
      }
    >
  | EventEnvelopeBase<
      "suffix.snapshot.invalidated",
      {
        previousVersion: string
        nextVersion: string
        reason: string
      }
    >
  | EventEnvelopeBase<
      "suffix.frequency.indicator-computed",
      {
        index: number
        value: number
        target: number
        bit: 0 | 1
      }
    >
  | EventEnvelopeBase<
      "prefix.suffix.boundary-selected",
      {
        boundary: number
        prefixSum: number
        suffixSum: number
        totalSum: number
      }
    >
  | EventEnvelopeBase<
      "equilibrium.total-sum.completed",
      {
        totalSum: number
        inputReads: number
        additions: number
      }
    >
  | EventEnvelopeBase<
      "equilibrium.pivot.selected",
      {
        index: number
        value: number
        leftSum: number
        rightSum: number
        strategy: EquilibriumStrategy
      }
    >
  | EventEnvelopeBase<
      "equilibrium.sums.compared",
      {
        index: number
        leftSum: number
        rightSum: number
        matched: boolean
      }
    >
  | EventEnvelopeBase<
      "equilibrium.index.found",
      {
        index: number
        leftSum: number
        rightSum: number
        indices: readonly number[]
      }
    >
  | EventEnvelopeBase<
      "equilibrium.left-sum.updated",
      {
        index: number
        value: number
        nextLeftSum: number
      }
    >
  | EventEnvelopeBase<
      "partition.boundary.selected",
      {
        boundary: number
        leftSum: number
        rightSum: number
        totalSum: number
      }
    >
  | EventEnvelopeBase<
      "partition.sums.computed",
      {
        boundary: number
        leftSum: number
        rightSum: number
        totalSum: number
      }
    >
  | EventEnvelopeBase<
      "partition.difference.computed",
      {
        boundary: number
        leftSum: number
        rightSum: number
        difference: number
        isEqual: boolean
      }
    >
  | EventEnvelopeBase<
      "partition.best.updated",
      {
        bestDifference: number
        bestBoundaries: readonly number[]
        reset: boolean
      }
    >
  | EventEnvelopeBase<
      "product.prefix.updated",
      {
        index: number
        inputValue: number
        writtenPrefix: string
        nextPrefixAcc: string
        strategy: ProductStrategy
      }
    >
  | EventEnvelopeBase<
      "product.suffix.updated",
      {
        index: number
        inputValue: number
        writtenSuffix: string
        nextSuffixAcc: string
        strategy: ProductStrategy
      }
    >
  | EventEnvelopeBase<
      "product.output.combined",
      {
        index: number
        prefixValue: string
        suffixValue: string
        outputValue: string
        strategy: ProductStrategy
      }
    >
  | EventEnvelopeBase<
      "suffix.result",
      {
        summary: SuffixResultSummary
      }
    >
  | EventEnvelopeBase<
      "difference.initialized",
      {
        mode: DifferenceArrayMode
        representation: DifferenceRepresentation
        endpointConvention: EndpointConvention
        inputVersion: string
        reusedSnapshot: boolean
        original: readonly number[]
        capacity: number
        updates: readonly RangeUpdateSpec[]
        matrixInput: readonly (readonly number[])[]
        allocatedSlots: number
        initializationWrites: number
        prefilledDifference?: readonly number[]
        prefilledMatrixDifference?: readonly (readonly number[])[]
      }
    >
  | EventEnvelopeBase<
      "difference.construction.started",
      {
        representation: DifferenceRepresentation
        length: number
        allocatedSlots: number
      }
    >
  | EventEnvelopeBase<
      "difference.operand.read",
      {
        targetIndex: number
        readIndices: readonly number[]
        readValues: readonly number[]
        readCount: number
        formula: string
      }
    >
  | EventEnvelopeBase<
      "difference.value.computed",
      {
        targetIndex: number
        value: number
        isSubtraction: boolean
        isNegation: boolean
        isSentinel: boolean
        formula: string
        detail: string
      }
    >
  | EventEnvelopeBase<
      "difference.construction.completed",
      {
        representation: DifferenceRepresentation
        difference: readonly number[]
        closedSignalSum: number | null
        closedSignalValid: boolean | null
      }
    >
  | EventEnvelopeBase<
      "difference.update.started",
      {
        updateId: string
        kind: "apply" | "undo" | "redo"
        left: number
        right: number
        endpointConvention: EndpointConvention
        delta: number
        startIndex: number
        cancelIndex: number | null
        inclusiveRange: readonly [number, number]
        affectedCount: number
      }
    >
  | EventEnvelopeBase<
      "difference.boundary.read",
      {
        index: number
        role: "start" | "cancel"
        value: number
      }
    >
  | EventEnvelopeBase<
      "difference.boundary.updated",
      {
        index: number
        role: "start" | "cancel"
        op: "add" | "subtract"
        before: number
        after: number
        delta: number
        isSentinel: boolean
        formula: string
        directWrittenCount?: number
        directSnapshot?: readonly number[]
      }
    >
  | EventEnvelopeBase<
      "difference.output.invalidated",
      {
        reason: string
      }
    >
  | EventEnvelopeBase<
      "difference.update.completed",
      {
        entry: RangeUpdateHistoryEntry
        outputIsCurrent: boolean
        closedSignalSum: number | null
        closedSignalValid: boolean | null
      }
    >
  | EventEnvelopeBase<
      "difference.update.rejected",
      {
        entry: RangeUpdateHistoryEntry
      }
    >
  | EventEnvelopeBase<
      "difference.reconstruction.started",
      {
        logicalLength: number
        representation: DifferenceRepresentation
      }
    >
  | EventEnvelopeBase<
      "difference.accumulator.updated",
      {
        index: number
        diffValue: number
        prevRunningSum: number
        nextRunningSum: number
      }
    >
  | EventEnvelopeBase<
      "difference.output.written",
      {
        index: number
        value: number
      }
    >
  | EventEnvelopeBase<
      "difference.reconstruction.completed",
      {
        output: readonly number[]
        sentinelVerified: boolean
        closedTotal: number | null
      }
    >
  | EventEnvelopeBase<
      "matrix.difference.computed",
      {
        operand: MatrixDifferenceConstructionOperand
      }
    >
  | EventEnvelopeBase<
      "matrix.rectangle.started",
      {
        rectangle: RectangleUpdateSpec
        affectedCells: number
      }
    >
  | EventEnvelopeBase<
      "matrix.corner.updated",
      {
        rectangleId: string
        corner: MatrixCornerDetail
        delta: number
      }
    >
  | EventEnvelopeBase<
      "difference.matrix.rectangle.completed",
      {
        historyEntry: RectangleUpdateHistoryEntry
        directMatrix: readonly (readonly number[])[]
        matrixOutputIsCurrent: boolean
      }
    >
  | EventEnvelopeBase<
      "matrix.reconstruction.cell-computed",
      {
        operand: MatrixOperandBreakdown
      }
    >
  | EventEnvelopeBase<
      "difference.result",
      {
        difference?: readonly number[]
        output?: readonly (number | null)[]
        outputIsCurrent: boolean
        directOutput?: readonly number[]
        comparison?: DifferenceComparisonMetrics
        coverageResult?: CoverageResult
        matrixDifference?: readonly (readonly number[])[]
        matrixOutput?: readonly (readonly (number | null)[])[]
        directMatrixOutput?: readonly (readonly number[])[]
        matrixOutputIsCurrent: boolean
        summaryFormula: string
        summaryDetail: string
      }
    >
  | EventEnvelopeBase<
      "tp.initialized",
      {
        mode: TwoPointerMode
        values: readonly number[]
        arrayB?: readonly number[]
        textInput?: string
        normalizedChars?: readonly string[]
        nextIndices?: readonly number[]
        cycleStartIndex?: number
        target?: number
        removeTargetValue?: number
        mergeDirection?: "forward" | "backward"
        intersectionMode?: "unique" | "multiset"
        reversalStrategy?: "iterative" | "recursive"
        palindromeNormalize?: boolean
        findAllMatches?: boolean
        uniqueTriplets?: boolean
        phase?: TwoPointersPhase
        pointers?: Partial<TwoPointerPositions>
        invariant?: TwoPointerInvariantStatus
        detail?: TwoPointerOperationDetail
      }
    >
  | EventEnvelopeBase<
      "tp.preprocessed",
      {
        values?: readonly number[]
        originalIndices?: readonly number[]
        normalizedChars?: readonly string[]
        sortedByPreprocessing?: boolean
        preprocessingOps?: number
        pointers?: Partial<TwoPointerPositions>
        invariant?: TwoPointerInvariantStatus
        detail: TwoPointerOperationDetail
      }
    >
  | EventEnvelopeBase<
      "tp.pointers.moved",
      {
        phase?: TwoPointersPhase
        pointers: Partial<TwoPointerPositions>
        activePair?: readonly [number, number] | null
        eliminatedIndices?: readonly number[]
        duplicateSkippedIndices?: readonly number[]
        finalizedIndices?: readonly number[]
        invariant?: TwoPointerInvariantStatus | null
        detail: TwoPointerOperationDetail
        metricsDelta?: Partial<Record<keyof TwoPointersMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "tp.pair.compared",
      {
        phase?: TwoPointersPhase
        currentSum?: number
        currentArea?: number
        bestArea?: number
        bestContainer?: readonly [number, number] | null
        leftMax?: number
        rightMax?: number
        leftMaxIndex?: number
        leftMaxValue?: number
        rightMaxIndex?: number
        rightMaxValue?: number
        activePair?: readonly [number, number] | null
        candidateEntry?: CandidateEliminationEntry
        eliminatedIndices?: readonly number[]
        invariant?: TwoPointerInvariantStatus | null
        detail: TwoPointerOperationDetail
        metricsDelta?: Partial<Record<keyof TwoPointersMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "tp.match.recorded",
      {
        pair?: readonly [number, number]
        triplet?: readonly [number, number, number]
        outputAppend?: number
        waterIndex?: number
        waterAmount?: number
        totalWater?: number
        isPalindrome?: boolean
        mismatchPair?: readonly [number, number] | null
        matchedIndices?: readonly number[]
        invariant?: TwoPointerInvariantStatus | null
        detail: TwoPointerOperationDetail
        metricsDelta?: Partial<Record<keyof TwoPointersMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "tp.array.written",
      {
        phase?: TwoPointersPhase
        values?: readonly number[]
        outputValues?: readonly (number | null)[]
        outputIndex?: number
        outputValue?: number
        retainedLength?: number | null
        matchedIndices?: readonly number[]
        finalizedIndices?: readonly number[]
        invariant?: TwoPointerInvariantStatus | null
        detail: TwoPointerOperationDetail
        metricsDelta?: Partial<Record<keyof TwoPointersMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "tp.cycle.stepped",
      {
        phase: TwoPointersPhase
        tortoise: number | null
        hare: number | null
        visitedIndices?: readonly number[]
        hasCycle?: boolean
        meetingIndex?: number | null
        entryIndex?: number | null
        cycleLength?: number | null
        invariant?: TwoPointerInvariantStatus | null
        detail: TwoPointerOperationDetail
        metricsDelta?: Partial<Record<keyof TwoPointersMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "tp.result",
      {
        result: TwoPointersResultSummary
        finalValues?: readonly number[]
        finalOutputValues?: readonly (number | null)[]
        retainedLength?: number | null
        invariant?: TwoPointerInvariantStatus | null
        detail: TwoPointerOperationDetail
      }
    >
  | EventEnvelopeBase<
      "sw.initialized",
      {
        mode: SlidingWindowMode
        variant: SlidingWindowVariant
        values: readonly number[]
        symbols: readonly string[]
        patternSymbols: readonly string[]
        windowSize: number
        targetSum: number
        distinctLimit: number
        budgetK: number
        frequencies?: readonly FrequencyEntryState[]
        requiredKinds?: number | null
        satisfiedKinds?: number | null
        invariant?: SlidingWindowInvariantStatus
        detail: SlidingWindowOperationDetail
      }
    >
  | EventEnvelopeBase<
      "sw.window.updated",
      {
        phase: SlidingWindowPhase
        activeRange: WindowRange
        bestRange?: WindowRange | null
        incomingIndex?: number | null
        outgoingIndex?: number | null
        windowValid?: boolean
        currentSum?: number | null
        bestSum?: number | null
        currentAverage?: number | null
        bestAverage?: number | null
        zeroCount?: number | null
        historicalMaxFrequency?: number | null
        actualMaxFrequency?: number | null
        requiredKinds?: number | null
        satisfiedKinds?: number | null
        frequencies?: readonly FrequencyEntryState[]
        lastSeenMap?: ReadonlyArray<{ key: string; index: number }>
        dequeEntries?: readonly DequeEntryView[]
        recentDequeRemoval?: DequeRemovalNote | null
        outputAppend?: number | null
        windowSumAppend?: number
        invariant?: SlidingWindowInvariantStatus | null
        detail: SlidingWindowOperationDetail
        metricsDelta?: Partial<Record<keyof SlidingWindowMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "sw.result",
      {
        result: SlidingWindowResultSummary
        detail: SlidingWindowOperationDetail
      }
    >
  | EventEnvelopeBase<
      "kadane.initialized",
      {
        mode: KadaneMode
        variant: KadaneVariant
        subarrayPolicy: SubarrayPolicy
        values: readonly number[]
        detail: KadaneOperationDetail
      }
    >
  | EventEnvelopeBase<
      "kadane.step",
      {
        phase: KadanePhase
        activeIndex?: number | null
        dependencyIndex?: number | null
        currentSum?: number | null
        currentRange?: KadaneWindowRange | null
        bestSum?: number | null
        bestRange?: KadaneWindowRange | null
        restartCandidate?: number | null
        extendCandidate?: number | null
        decision?: KadaneDecision | null
        historyPoint?: {
          index: number
          value: number
          currentSum: number
          bestSum: number
          decision: KadaneDecision
        }
        dpWrite?: {
          index: number
          dpValue: number
          startIndex: number
        }
        circularState?: KadaneCircularViewState
        prefixMinState?: KadanePrefixMinimumViewState
        recursionState?: KadaneRecursionViewState
        invariant?: KadaneInvariantStatus | null
        detail: KadaneOperationDetail
        metricsDelta?: Partial<Record<keyof KadaneMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "kadane.result",
      {
        linearResult: LinearSubarrayResult | null
        circularResult: CircularSubarrayResult | null
        summary: string
        detail: KadaneOperationDetail
        metricsDelta?: Partial<Record<keyof KadaneMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "dnf.initialized",
      {
        mode: DNFMode
        variant: DNFVariant
        values: readonly number[]
        pivot: number
        invariant?: DNFInvariantStatus | null
        detail: DNFOperationDetail
      }
    >
  | EventEnvelopeBase<
      "dnf.step",
      {
        phase: DNFPhase
        low: number
        mid: number
        high: number
        activeIndex: number | null
        activeElementId: string | null
        activeValue: number | null
        classification: "less" | "equal" | "greater" | null
        elementsSnapshot?: readonly ArrayItemState[]
        swapInfo?: { a: number; b: number; skipped: boolean; note: string } | null
        countingBuckets?: readonly [number, number, number]
        stableBuckets?: {
          less: readonly ArrayItemState[]
          equal: readonly ArrayItemState[]
          greater: readonly ArrayItemState[]
        }
        invariant?: DNFInvariantStatus | null
        detail: DNFOperationDetail
        metricsDelta?: Partial<Record<keyof DNFMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "dnf.result",
      {
        result: DNFResult
        elementsSnapshot?: readonly ArrayItemState[]
        invariant?: DNFInvariantStatus | null
        summary: string
        detail: DNFOperationDetail
        metricsDelta?: Partial<Record<keyof DNFMetrics, number>>
      }
    >
  | EventEnvelopeBase<
      "linkedList.initialized",
      {
        list: LinkedListState
        direction: LinkedListTraversalDirection
        operation: LinkedListTraversalOperation
        target?: number
        visitLimit?: number
        orderedNodeIds: readonly NodeId[]
        startNodeId: NodeId | null
        accumulator: LinkedListAccumulator
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.traversalStarted",
      {
        startNodeId: NodeId | null
        direction: LinkedListTraversalDirection
        pointerName: string
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeVisited",
      {
        nodeId: NodeId
        value: number
        visitIndex: number
        readsValue: boolean
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeValueRead",
      {
        nodeId: NodeId
        value: number
        visitIndex: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeCompared",
      {
        nodeId: NodeId
        value: number
        target: number
        matched: boolean
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeMatched",
      {
        nodeId: NodeId
        value: number
        visitIndex: number
        target: number
        accumulator: LinkedListAccumulator
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.aggregateUpdated",
      {
        operation: LinkedListTraversalOperation
        accumulator: LinkedListAccumulator
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.referenceRead",
      {
        fromNodeId: NodeId
        field: "next" | "prev"
        toNodeId: NodeId | null
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.pointerMoved",
      {
        pointerName: string
        pointerRole?: "head" | "tail" | "current" | "previous" | "next" | "auxiliary"
        fromNodeId: NodeId | null
        toNodeId: NodeId | null
        viaNodeId?: NodeId | null
        stepSize?: 1 | 2
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.traversalNullReached",
      {
        lastNodeId: NodeId | null
        field: "next" | "prev"
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.traversalStartReached",
      {
        lastNodeId: NodeId
        startNodeId: NodeId
        field: "next" | "prev"
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.traversalLimitReached",
      {
        lastNodeId: NodeId | null
        visitLimit: number
        visitedCount: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.traversalCompleted",
      {
        accumulator: LinkedListAccumulator
        result: LinkedListResult
        summary: string
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.mutationInitialized",
      {
        algorithmKind: "insertion" | "deletion" | "reversal"
        list: LinkedListState
        operation: LinkedListOperationMode
        orderedNodeIds: readonly NodeId[]
        selectedNodeId?: NodeId | null
        target?: number
        insertValue?: number
        insertIndex?: number
        deleteIndex?: number
        sublistStart?: number
        sublistEnd?: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeAllocated",
      {
        node: LinkedListNode
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeInitialized",
      {
        nodeId: NodeId
        value: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeDetached",
      {
        node: LinkedListNode
        orderedNodeIds: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeReleased",
      {
        nodeId: NodeId
        value: number
        simulatedAddress: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.referenceWritten",
      {
        nodeId: NodeId
        field: "next" | "prev"
        previousTargetId: NodeId | null
        newTargetId: NodeId | null
        orderedNodeIds?: readonly NodeId[]
        markReversed?: boolean
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.temporaryReferenceSaved",
      {
        pointerName: string
        targetNodeId: NodeId | null
        fromNodeId: NodeId | null
        field: "next" | "prev" | null
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.reciprocalReferenceUpdated",
      {
        nodeId: NodeId
        field: "next" | "prev"
        previousTargetId: NodeId | null
        newTargetId: NodeId | null
        orderedNodeIds?: readonly NodeId[]
        markReversed?: boolean
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.headUpdated",
      {
        previousHeadId: NodeId | null
        newHeadId: NodeId | null
        orderedNodeIds?: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.tailUpdated",
      {
        previousTailId: NodeId | null
        newTailId: NodeId | null
        orderedNodeIds?: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.sizeUpdated",
      {
        previousSize: number
        newSize: number
        orderedNodeIds?: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.phaseChanged",
      {
        phaseLabel: string
        orderedNodeIds?: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.mutationCompleted",
      {
        list: LinkedListState
        orderedNodeIds: readonly NodeId[]
        result: LinkedListAnyResult
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.mutationFailed",
      {
        code: string
        message: string
        result: LinkedListAnyResult
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.pointerInitialized",
      {
        pointerName: string
        role: "head" | "tail" | "current" | "previous" | "next" | "auxiliary"
        targetNodeId: NodeId | null
        resetTrails?: boolean
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nullChecked",
      {
        pointerName: string
        targetNodeId: NodeId | null
        isNull: boolean
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.pointerIdentityCompared",
      {
        leftPointer: string
        rightPointer: string
        leftNodeId: NodeId | null
        rightNodeId: NodeId | null
        equal: boolean
        phase:
          | "detection"
          | "entry-discovery"
          | "cycle-length"
          | "predecessor-discovery"
          | "pointer-switching"
          | "length-alignment"
          | "hash-set"
          | "fixed-gap"
          | "merge"
        iteration: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.middleIdentified",
      {
        nodeId: NodeId | null
        value: number | null
        index: number | null
        policy: "first" | "second"
        strategy: "fast-slow" | "two-pass"
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.cycleDetected",
      {
        meetingNodeId: NodeId
        meetingValue: number
        iterations: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.cycleEntryIdentified",
      {
        entryNodeId: NodeId
        entryValue: number
        prefixLength: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.cycleLengthUpdated",
      {
        currentNodeId: NodeId
        entryNodeId: NodeId
        cycleLength: number
        finalized?: boolean
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.cyclePredecessorIdentified",
      {
        predecessorNodeId: NodeId
        entryNodeId: NodeId
        cycleLength: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.cycleEdgeRemoved",
      {
        fromNodeId: NodeId
        previousTargetId: NodeId
        entryNodeId: NodeId
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.visitedMapEntryAdded",
      {
        nodeId: NodeId
        value: number
        visitIndex: number
        mapSize: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.topologyValidated",
      {
        structure: "empty" | "linear" | "circular" | "lasso"
        valid: boolean
        tailNodeId: NodeId | null
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.multiListInitialized",
      {
        algorithmKind:
          | "merge-sorted-linked-lists"
          | "remove-nth-node-from-end"
          | "intersection-of-linked-lists"
        operation: LinkedListOperationMode
        multiList: MultiListState
        provenanceByNodeId: Record<NodeId, NodeProvenance>
        primaryRootId: string
        requestedN?: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.rootUpdated",
      {
        rootId: string
        label?: string
        head: NodeId | null
        tail: NodeId | null
        size: number
        orderedNodeIds?: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.nodeSelected",
      {
        nodeId: NodeId
        value: number
        sourceRoot: "A" | "B"
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.mergePrefixExtended",
      {
        nodeId: NodeId
        mergedHead: NodeId
        mergedTail: NodeId
        newSize: number
        orderedMergedIds: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.mergeSuffixAttached",
      {
        fromNodeId: NodeId | null
        suffixHeadId: NodeId | null
        sourceRoot: "A" | "B" | null
        finalHead: NodeId | null
        finalTail: NodeId | null
        finalSize: number
        orderedMergedIds: readonly NodeId[]
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.gapUpdated",
      {
        requestedN: number
        slowIndex: number | null
        fastIndex: number | null
        currentGap: number | null
        targetIndex: number | null
        targetNodeId: NodeId | null
        phase: string
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.pointerSwitchedHead",
      {
        pointerName: "A" | "B"
        fromNodeId: NodeId | null
        toHeadId: NodeId | null
        toRootId: "A" | "B"
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.intersectionIdentified",
      {
        nodeId: NodeId | null
        value: number | null
        prefixA: number | null
        prefixB: number | null
        sharedLength: number | null
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<
      "linkedList.visitedSetEntryAdded",
      {
        nodeId: NodeId
        value: number
        setSize: number
        detail: LinkedListOperationDetails
      }
    >
  | EventEnvelopeBase<"checkpoint.created", { reason: string }>

export type ExecutionEventDraft = DistributiveOmit<
  ExecutionEvent,
  "id" | "stepIndex" | "explanation"
> & {
  explanation?: EventExplanation
}

export function buildDeterministicExplanation(
  draft: ExecutionEventDraft,
): EventExplanation {
  if (draft.explanation) return draft.explanation

  switch (draft.type) {
    case "execution.started":
      return {
        key: "execution.started",
        summary: `Initialized execution (${draft.payload.inputSummary}).`,
        detail: `${draft.payload.elementCount} elements staged for deterministic tracing.`,
      }
    case "execution.completed":
      return {
        key: "execution.completed",
        summary: draft.payload.summary,
      }
    case "execution.early_exit":
      return {
        key: "execution.early_exit",
        summary: `Early termination after pass ${draft.payload.passNumber}: no swaps occurred.`,
        detail: draft.payload.reason,
      }
    case "comparison.resolved":
      return {
        key: "comparison.resolved",
        summary: draft.payload.swapRequired
          ? `${draft.payload.leftValue} > ${draft.payload.rightValue}: swap required.`
          : `${draft.payload.leftValue} ≤ ${draft.payload.rightValue}: already in order.`,
      }
    case "range.completed":
      return {
        key: "range.completed",
        summary: `Element at index ${draft.payload.settledIndex} is now settled.`,
        detail:
          draft.payload.sortedPrefixLength !== undefined
            ? `Sorted prefix length is now ${draft.payload.sortedPrefixLength}.`
            : `Sorted suffix now starts at index ${draft.payload.sortedFromIndex}.`,
      }
    case "pass.started":
      return {
        key: "pass.started",
        summary: `Starting pass ${draft.payload.passNumber} (unsorted range [0..${draft.payload.unsortedEndIndex}]).`,
      }
    case "pass.completed":
      return {
        key: "pass.completed",
        summary: draft.payload.swappedInPass
          ? `Pass ${draft.payload.passNumber} completed with swaps.`
          : `Pass ${draft.payload.passNumber} completed with zero swaps.`,
        detail:
          draft.payload.sortedPrefixLength !== undefined
            ? `Sorted prefix now covers indices [0..${Math.max(0, draft.payload.sortedPrefixLength - 1)}].`
            : `Sorted suffix starts at index ${draft.payload.sortedFromIndex}.`,
      }
    case "execution.failed":
      return {
        key: "execution.failed",
        summary: `Execution failed: ${draft.payload.reason}`,
      }
    case "element.read":
      return {
        key: "element.read",
        summary: `Reading value ${draft.payload.value} at index ${draft.payload.index}.`,
      }
    case "element.write":
      return {
        key: "element.write",
        summary: `Writing ${draft.payload.nextValue} to index ${draft.payload.index}.`,
        detail: `Previous value at index ${draft.payload.index} was ${draft.payload.previousValue}.`,
      }
    case "element.compare": {
      const symbol =
        draft.payload.outcome === "gt"
          ? ">"
          : draft.payload.outcome === "lt"
            ? "<"
            : "="
      return {
        key: "element.compare",
        summary: `Comparing indices ${draft.payload.leftIndex} and ${draft.payload.rightIndex}.`,
        detail: `Reads values ${draft.payload.leftValue} ${symbol} ${draft.payload.rightValue}.`,
      }
    }
    case "element.swap":
      return {
        key: "element.swap",
        summary: `Swapping indices ${draft.payload.leftIndex} and ${draft.payload.rightIndex}.`,
        detail: `Exchanging values ${draft.payload.leftValue} and ${draft.payload.rightValue}.`,
      }
    case "swap.skipped":
      return {
        key: "swap.skipped",
        summary: `Minimum ${draft.payload.value} is already at target index ${draft.payload.index}. Swap skipped.`,
        detail: draft.payload.reason,
      }
    case "key.extracted":
      return {
        key: "key.extracted",
        summary: `Extract key ${draft.payload.value} from index ${draft.payload.index}.`,
        detail: `Hold key outside the array and reveal empty slot [${draft.payload.index}].`,
      }
    case "element.shift":
      return {
        key: "element.shift",
        summary: `Shift ${draft.payload.value} from index ${draft.payload.fromIndex} to ${draft.payload.toIndex}.`,
        detail: `Predecessor ${draft.payload.value} > held key, so move it one position right.`,
      }
    case "slot.moved":
      return {
        key: "slot.moved",
        summary: `Empty slot moved left from [${draft.payload.fromIndex}] to [${draft.payload.toIndex}].`,
      }
    case "insertion.position_found":
      return {
        key: "insertion.position_found",
        summary: draft.payload.alreadyOrdered
          ? `Key ${draft.payload.keyValue} is already in order at slot [${draft.payload.insertionIndex}].`
          : draft.payload.insertedAtStart
            ? `Reached beginning of array (j = -1). Insert ${draft.payload.keyValue} at slot [0].`
            : `${draft.payload.predecessorValue} ≤ ${draft.payload.keyValue}: insertion slot [${draft.payload.insertionIndex}] found.`,
      }
    case "key.inserted":
      return {
        key: "key.inserted",
        summary: `Insert key ${draft.payload.value} into slot [${draft.payload.index}].`,
        detail: `Sorted prefix now extends through index ${draft.payload.passNumber}.`,
      }
    case "candidate.initialized":
      return {
        key: "candidate.initialized",
        summary: `Initialized minIndex = ${draft.payload.minIndex} (value ${draft.payload.minValue}) for pass ${draft.payload.passNumber}.`,
      }
    case "candidate.updated":
      return {
        key: "candidate.updated",
        summary: `Found smaller candidate ${draft.payload.newMinValue} at index ${draft.payload.newMinIndex} (< ${draft.payload.previousMinValue}).`,
        detail: `Updating minIndex from ${draft.payload.previousMinIndex} to ${draft.payload.newMinIndex}.`,
      }
    case "candidate.retained":
      return {
        key: "candidate.retained",
        summary: `Retaining minIndex = ${draft.payload.minIndex} (${draft.payload.minValue} ≤ ${draft.payload.scannedValue}).`,
      }
    case "selection.completed":
      return {
        key: "selection.completed",
        summary: `Confirmed minimum ${draft.payload.minValue} at index ${draft.payload.minIndex} for target slot ${draft.payload.targetIndex}.`,
      }
    case "element.highlight":
      return {
        key: "element.highlight",
        summary:
          draft.payload.indices.length > 0
            ? `Highlighting indices ${draft.payload.indices.join(", ")}.`
            : "Clearing active element highlights.",
      }
    case "pointer.move":
      return {
        key: "pointer.move",
        summary: `Moving pointer ${draft.payload.name} to index ${draft.payload.index}.`,
      }
    case "range.highlight":
      return {
        key: "range.highlight",
        summary: `Marking range ${draft.payload.label} [${draft.payload.start}..${draft.payload.end}].`,
      }
    case "range.clear":
      return {
        key: "range.clear",
        summary: draft.payload.id
          ? `Clearing range highlight ${draft.payload.id}.`
          : "Clearing active range highlights.",
      }
    case "variable.set":
      return {
        key: "variable.set",
        summary: `Updating variable ${draft.payload.name} = ${formatCompactValue(draft.payload.value)}.`,
      }
    case "variable.remove":
      return {
        key: "variable.remove",
        summary: `Clearing variable ${draft.payload.name}.`,
      }
    case "node.visit":
      return {
        key: "node.visit",
        summary: `Visiting node ${draft.payload.label ?? draft.payload.nodeId}.`,
      }
    case "node.update":
      return {
        key: "node.update",
        summary: `Updated node ${draft.payload.nodeId} (${draft.payload.stateLabel}).`,
      }
    case "edge.inspect":
      return {
        key: "edge.inspect",
        summary: `Inspecting edge ${draft.payload.fromId} → ${draft.payload.toId}.`,
      }
    case "edge.highlight":
      return {
        key: "edge.highlight",
        summary: `Highlighting edge ${draft.payload.fromId} → ${draft.payload.toId}.`,
      }
    case "stack.push":
      return {
        key: "stack.push",
        summary: `Pushing ${draft.payload.frameLabel} onto stack.`,
      }
    case "stack.pop":
      return {
        key: "stack.pop",
        summary: `Popping ${draft.payload.frameLabel} from stack.`,
      }
    case "queue.enqueue":
      return {
        key: "queue.enqueue",
        summary: `Enqueuing item ${draft.payload.itemId}.`,
      }
    case "queue.dequeue":
      return {
        key: "queue.dequeue",
        summary: `Dequeuing item ${draft.payload.itemId}.`,
      }
    case "matrix.read":
      return {
        key: "matrix.read",
        summary: `Reading matrix[${draft.payload.row}][${draft.payload.col}] = ${draft.payload.value}.`,
      }
    case "matrix.write":
      return {
        key: "matrix.write",
        summary: `Writing ${draft.payload.nextValue} at matrix[${draft.payload.row}][${draft.payload.col}].`,
      }
    case "function.enter":
      return {
        key: "function.enter",
        summary: `Entering ${draft.payload.functionName}().`,
      }
    case "function.exit":
      return {
        key: "function.exit",
        summary: `Returning from ${draft.payload.functionName}().`,
      }
    case "memory.allocate":
      return {
        key: "memory.allocate",
        summary: `Allocating ${draft.payload.units} logical unit(s) for ${draft.payload.label}.`,
      }
    case "memory.release":
      return {
        key: "memory.release",
        summary: `Releasing auxiliary allocation ${draft.payload.blockId}.`,
      }
    case "recursion.entered":
      return {
        key: "recursion.entered",
        summary: `Enter ${draft.payload.functionName}(${draft.payload.lo}, ${draft.payload.hi}) at depth ${draft.payload.depth}.`,
        detail: `Half-open subrange [${draft.payload.lo}, ${draft.payload.hi}) has length ${draft.payload.hi - draft.payload.lo}.`,
      }
    case "recursion.base_case":
      return {
        key: "recursion.base_case",
        summary: `Base case reached for [${draft.payload.lo}, ${draft.payload.hi}).`,
        detail: "A range containing at most one element is already sorted.",
      }
    case "range.split":
      return {
        key: "range.split",
        summary: `Divide [${draft.payload.lo}, ${draft.payload.hi}) at mid = ${draft.payload.mid}.`,
        detail: `Left [${draft.payload.lo}, ${draft.payload.mid}) and right [${draft.payload.mid}, ${draft.payload.hi}).`,
      }
    case "recursion.child_started":
      return {
        key: "recursion.child_started",
        summary: `Recurse on ${draft.payload.branch} child [${draft.payload.lo}, ${draft.payload.hi}).`,
        detail: "Parent call waits on the stack until this child returns.",
      }
    case "recursion.child_completed":
      return {
        key: "recursion.child_completed",
        summary: `Completed ${draft.payload.branch} child [${draft.payload.lo}, ${draft.payload.hi}).`,
      }
    case "recursion.returned":
      return {
        key: "recursion.returned",
        summary: `Return from [${draft.payload.lo}, ${draft.payload.hi}) (${draft.payload.sortedValues.length} sorted elements).`,
      }
    case "merge.started":
      return {
        key: "merge.started",
        summary: `Begin merging [${draft.payload.lo}, ${draft.payload.mid}) and [${draft.payload.mid}, ${draft.payload.hi}).`,
      }
    case "buffer.allocated":
      return {
        key: "buffer.allocated",
        summary: `Allocate auxiliary buffers (left: ${draft.payload.leftCapacity}, right: ${draft.payload.rightCapacity} slots).`,
      }
    case "buffer.copied":
      return {
        key: "buffer.copied",
        summary: `Copy ${draft.payload.leftItems.length} left and ${draft.payload.rightItems.length} right elements into auxiliary buffers.`,
      }
    case "pointer.initialized":
      return {
        key: "pointer.initialized",
        summary:
          draft.payload.k !== undefined
            ? `Initialize merge pointers i = 0, j = 0, k = ${draft.payload.k}.`
            : `Initialize partition boundary i = ${draft.payload.i} and scan pointer j = ${draft.payload.j}.`,
      }
    case "element.selected":
      return {
        key: "element.selected",
        summary: draft.payload.isTie
          ? `Tie: select ${draft.payload.value} from left buffer (stability preserved).`
          : `Select ${draft.payload.value} from ${draft.payload.source} buffer for slot [${draft.payload.targetIndex}].`,
      }
    case "buffer.exhausted":
      return {
        key: "buffer.exhausted",
        summary: `${draft.payload.exhaustedSide === "left" ? "Left" : "Right"} buffer exhausted; copy remaining ${draft.payload.remainingSide} buffer without comparisons.`,
      }
    case "merge.remainder_copied":
      return {
        key: "merge.remainder_copied",
        summary: `Copy remaining ${draft.payload.source} element ${draft.payload.value} into slot [${draft.payload.targetIndex}].`,
      }
    case "merge.completed":
      return {
        key: "merge.completed",
        summary: `Merge completed for [${draft.payload.lo}, ${draft.payload.hi}): [${draft.payload.sortedValues.join(", ")}].`,
      }
    case "buffer.released":
      return {
        key: "buffer.released",
        summary: `Release ${draft.payload.units} auxiliary buffer slot(s) back to pool.`,
      }
    case "partition.started":
      return {
        key: "partition.started",
        summary: `Begin Lomuto partition on [${draft.payload.lo}, ${draft.payload.hi}) using ${draft.payload.strategy} pivot.`,
      }
    case "pivot.candidates_identified":
      return {
        key: "pivot.candidates_identified",
        summary: `Inspect ${draft.payload.candidates.length} pivot candidate(s) for [${draft.payload.lo}, ${draft.payload.hi}).`,
      }
    case "pivot.candidate_compared":
      return {
        key: "pivot.candidate_compared",
        summary: draft.payload.note,
      }
    case "pivot.selected":
      return {
        key: "pivot.selected",
        summary: `Select pivot ${draft.payload.pivotValue} at index [${draft.payload.pivotIndex}].`,
        detail: draft.payload.rationale,
      }
    case "pivot.relocated":
      return {
        key: "pivot.relocated",
        summary: draft.payload.relocated
          ? `Relocate pivot ${draft.payload.pivotValue} from [${draft.payload.fromIndex}] to Lomuto slot [${draft.payload.toIndex}].`
          : `Pivot ${draft.payload.pivotValue} is already at Lomuto slot [${draft.payload.toIndex}].`,
      }
    case "partition.boundary_moved":
      return {
        key: "partition.boundary_moved",
        summary: `Advance boundary pointer i to [${draft.payload.nextI}] (${draft.payload.includedValue} ≤ ${draft.payload.pivotValue}).`,
      }
    case "partition.scan_completed":
      return {
        key: "partition.scan_completed",
        summary: `Scan complete for [${draft.payload.lo}, ${draft.payload.hi}); boundary settles at i = [${draft.payload.boundaryIndex}].`,
      }
    case "pivot.placement_started":
      return {
        key: "pivot.placement_started",
        summary: draft.payload.swapRequired
          ? `Place pivot ${draft.payload.pivotValue} from [${draft.payload.fromIndex}] into final index [${draft.payload.toIndex}].`
          : `Pivot ${draft.payload.pivotValue} already rests at final index [${draft.payload.toIndex}].`,
      }
    case "pivot.finalized":
      return {
        key: "pivot.finalized",
        summary: `Finalize pivot ${draft.payload.pivotValue} at index [${draft.payload.finalIndex}]; child ranges [${draft.payload.leftLo}, ${draft.payload.leftHi}) and [${draft.payload.rightLo}, ${draft.payload.rightHi}).`,
      }
    case "partition.completed":
      return {
        key: "partition.completed",
        summary: `Partition complete on [${draft.payload.lo}, ${draft.payload.hi}): pivot ${draft.payload.pivotValue} at [${draft.payload.pivotIndex}] (left ${draft.payload.leftSize}, right ${draft.payload.rightSize}).`,
      }
    case "heap.build_started":
      return {
        key: "heap.build_started",
        summary: `Begin Floyd bottom-up ${draft.payload.mode}-heap construction across ${draft.payload.totalInternalNodes} internal node(s), starting at [${draft.payload.lastInternalIndex}].`,
      }
    case "heap.build_node_selected":
      return {
        key: "heap.build_node_selected",
        summary: `Select internal node [${draft.payload.nodeIndex}] (${draft.payload.nodeValue}) for bottom-up sift-down.`,
      }
    case "heap.sift_started":
      return {
        key: "heap.sift_started",
        summary: `Start ${draft.payload.mode}-heap sift-down at root index [${draft.payload.rootIndex}] (${draft.payload.rootValue}) inside [0, ${draft.payload.heapSize}).`,
      }
    case "heap.children_identified":
      return {
        key: "heap.children_identified",
        summary: `Identify active children for [${draft.payload.rootIndex}]: left=${draft.payload.leftIndex !== null ? `[${draft.payload.leftIndex}]=${draft.payload.leftValue}` : "none"}, right=${draft.payload.rightIndex !== null ? `[${draft.payload.rightIndex}]=${draft.payload.rightValue}` : "none"}.`,
      }
    case "heap.candidate_selected":
      return {
        key: "heap.candidate_selected",
        summary: `Candidate [${draft.payload.candidateIndex}] (${draft.payload.candidateValue}): ${draft.payload.reason}`,
      }
    case "heap.candidate_changed":
      return {
        key: "heap.candidate_changed",
        summary: `${draft.payload.reason} Update candidate to ${draft.payload.childSide} child [${draft.payload.candidateIndex}] (${draft.payload.candidateValue}).`,
      }
    case "heap.sift_continued":
      return {
        key: "heap.sift_continued",
        summary: `Continue sift-down from [${draft.payload.previousRootIndex}] to [${draft.payload.nextRootIndex}] (path ${draft.payload.siftPath.join(" -> ")}).`,
      }
    case "heap.sift_completed":
      return {
        key: "heap.sift_completed",
        summary: draft.payload.reason,
      }
    case "heap.build_node_completed":
      return {
        key: "heap.build_node_completed",
        summary: `Subtree rooted at [${draft.payload.nodeIndex}] restored (${draft.payload.processedCount}/${draft.payload.totalInternalNodes} internal nodes processed).`,
      }
    case "heap.build_completed":
      return {
        key: "heap.build_completed",
        summary: `Bottom-up ${draft.payload.mode}-heap construction complete (${draft.payload.constructionComparisons} comparisons, ${draft.payload.constructionSwaps} swaps).`,
      }
    case "heap.extraction_started":
      return {
        key: "heap.extraction_started",
        summary: `Extract ${draft.payload.mode}-heap root [${draft.payload.rootIndex}] (${draft.payload.rootValue}) by swapping with final active slot [${draft.payload.extractionIndex}] (${draft.payload.endValue}).`,
      }
    case "heap.root_extracted":
      return {
        key: "heap.root_extracted",
        summary: `Moved root value ${draft.payload.extractedValue} to finalized suffix slot [${draft.payload.finalizedIndex}]; [${draft.payload.replacedWithValue}] rises to root.`,
      }
    case "heap.boundary_changed":
      return {
        key: "heap.boundary_changed",
        summary: `Shrink active heap boundary to [0, ${draft.payload.nextHeapSize}); finalized suffix starts at [${draft.payload.finalizedFromIndex}].`,
      }
    case "element.finalized":
      return {
        key: "element.finalized",
        summary: `Finalize element ${draft.payload.value} at sorted position [${draft.payload.index}].`,
      }
    case "heap.restore_started":
      return {
        key: "heap.restore_started",
        summary: `Restore ${draft.payload.mode}-heap order from root [0] (${draft.payload.rootValue}) across [0, ${draft.payload.heapSize}).`,
      }
    case "heap.restore_completed":
      return {
        key: "heap.restore_completed",
        summary: `Restored ${draft.payload.mode}-heap property across [0, ${draft.payload.heapSize}).`,
      }
    case "heap.invariant_checked":
      return {
        key: "heap.invariant_checked",
        summary: draft.payload.report.note,
      }
    case "counting.range_scan_started":
      return {
        key: "counting.range_scan_started",
        summary: `Initialize min = ${draft.payload.initialMin} and max = ${draft.payload.initialMax} from input[0] across ${draft.payload.elementCount} elements.`,
      }
    case "counting.minimum_updated":
      return {
        key: "counting.minimum_updated",
        summary: `Update running minimum from ${draft.payload.previousMin} to ${draft.payload.nextMin} at input[${draft.payload.index}].`,
      }
    case "counting.maximum_updated":
      return {
        key: "counting.maximum_updated",
        summary: `Update running maximum from ${draft.payload.previousMax} to ${draft.payload.nextMax} at input[${draft.payload.index}].`,
      }
    case "counting.range_calculated":
      return {
        key: "counting.range_calculated",
        summary: `Validated integer range k = ${draft.payload.max} - (${draft.payload.min}) + 1 = ${draft.payload.range} (${draft.payload.distinctCount} distinct keys).`,
      }
    case "buffer.initialized":
      return {
        key: "buffer.initialized",
        summary: `Initialize ${draft.payload.bufferId} buffer with ${draft.payload.size} zeroed slots spanning keys [${draft.payload.min}, ${draft.payload.max}].`,
      }
    case "counting.frequency_selected":
      return {
        key: "counting.frequency_selected",
        summary: `Map input[${draft.payload.inputIndex}] = ${draft.payload.value} via ${draft.payload.value} - (${draft.payload.min}) = count[${draft.payload.countIndex}].`,
      }
    case "counting.frequency_incremented":
      return {
        key: "counting.frequency_incremented",
        summary: `Increment frequency count[${draft.payload.countIndex}] for key ${draft.payload.value} from ${draft.payload.previousCount} to ${draft.payload.nextCount}.`,
      }
    case "counting.prefix_started":
      return {
        key: "counting.prefix_started",
        summary: `Transform frequency counts into cumulative prefix sums; count[0] = ${draft.payload.firstCount} stays unchanged.`,
      }
    case "counting.prefix_operands_selected":
      return {
        key: "counting.prefix_operands_selected",
        summary: `Combine previous cumulative count[${draft.payload.leftIndex}] = ${draft.payload.leftValue} with count[${draft.payload.rightIndex}] = ${draft.payload.rightValue}.`,
      }
    case "counting.prefix_updated":
      return {
        key: "counting.prefix_updated",
        summary: `Update cumulative prefix count[${draft.payload.index}] (key ${draft.payload.representedValue}): ${draft.payload.addedCumulative} + ${draft.payload.previousValue} = ${draft.payload.nextValue}.`,
      }
    case "counting.prefix_completed":
      return {
        key: "counting.prefix_completed",
        summary: `Prefix sum phase complete across ${draft.payload.range} slots; final cumulative count = ${draft.payload.totalElements}.`,
      }
    case "counting.output_allocated":
      return {
        key: "counting.output_allocated",
        summary: `Allocate unfilled output buffer of ${draft.payload.size} slots to store sorted element identities.`,
      }
    case "counting.placement_started":
      return {
        key: "counting.placement_started",
        summary: `Traverse input right-to-left from i = ${draft.payload.elementCount - 1} down to 0 for stable output placement.`,
      }
    case "counting.index_mapped":
      return {
        key: "counting.index_mapped",
        summary: `Read input[${draft.payload.inputIndex}] = ${draft.payload.value}; offset index ${draft.payload.value} - (${draft.payload.min}) = count[${draft.payload.countIndex}].`,
      }
    case "counting.destination_calculated":
      return {
        key: "counting.destination_calculated",
        summary: `Key ${draft.payload.value} cursor count[${draft.payload.countIndex}] = ${draft.payload.cursorBefore} -> output position ${draft.payload.cursorBefore} - 1 = [${draft.payload.outputIndex}].`,
      }
    case "buffer.write":
    case "counting.element_placed":
      return {
        key: draft.type,
        summary: `Place input[${draft.payload.inputIndex}] (${draft.payload.value} #${draft.payload.initialIndex}) into output[${draft.payload.outputIndex}].`,
      }
    case "counting.cursor_decremented":
      return {
        key: "counting.cursor_decremented",
        summary: `Decrement placement cursor count[${draft.payload.countIndex}] (key ${draft.payload.representedValue}) from ${draft.payload.previousCursor} to ${draft.payload.nextCursor}.`,
      }
    case "counting.invariant_checked":
      return {
        key: "counting.invariant_checked",
        summary: draft.payload.report.note,
      }
    case "counting.prefix_added":
      return {
        key: "counting.prefix_added",
        summary: `Accumulate prefix count[${draft.payload.rightIndex}] = ${draft.payload.previousRightValue} + ${draft.payload.leftValue} = ${draft.payload.nextRightValue}.`,
      }
    case "radix.max_scan_started":
      return {
        key: "radix.max_scan_started",
        summary: `Initialize max = ${draft.payload.initialMax} and scan ${draft.payload.elementCount} element(s) to find the maximum key.`,
      }
    case "radix.maximum_updated":
      return {
        key: "radix.maximum_updated",
        summary: `Update maximum from ${draft.payload.previousMax} to ${draft.payload.nextMax} at index [${draft.payload.index}].`,
      }
    case "radix.digit_count_determined":
      return {
        key: "radix.digit_count_determined",
        summary:
          draft.payload.totalPasses === 0
            ? `Maximum value is ${draft.payload.maxValue}; array needs 0 digit passes in Base ${draft.payload.base}.`
            : `Maximum value ${draft.payload.maxValue} requires d = ${draft.payload.totalPasses} LSD->MSD passes in Base ${draft.payload.base}.`,
      }
    case "radix.pass_started":
      return {
        key: "radix.pass_started",
        summary: `Start Pass ${draft.payload.passIndex + 1} of ${draft.payload.totalPasses}: digit position ${draft.payload.digitPosition} (exp = ${draft.payload.exponent}, Base ${draft.payload.base}).`,
      }
    case "radix.digit_extracted":
      return {
        key: "radix.digit_extracted",
        summary: `Extract digit: floor(${draft.payload.value} / ${draft.payload.exponent}) % ${draft.payload.base} = ${draft.payload.digit.toString(16).toUpperCase()}.`,
      }
    case "radix.bucket_incremented":
      return {
        key: "radix.bucket_incremented",
        summary: `Increment bucket count[${draft.payload.digit.toString(16).toUpperCase()}]: ${draft.payload.previousCount} -> ${draft.payload.nextCount}.`,
      }
    case "radix.output_placed":
      return {
        key: "radix.output_placed",
        summary: `Place ${draft.payload.value}#${draft.payload.initialIndex} (digit ${draft.payload.digit.toString(16).toUpperCase()}) into output[${draft.payload.outputIndex}]; cursor -> ${draft.payload.remainingCursor}.`,
      }
    case "radix.buffers_swapped":
      return {
        key: "radix.buffers_swapped",
        summary: `Swap working and output buffer references after Pass ${draft.payload.passIndex + 1} in O(1) (${draft.payload.exchangeCount} buffer exchange).`,
      }
    case "radix.pass_completed":
      return {
        key: "radix.pass_completed",
        summary: `Completed Pass ${draft.payload.passIndex + 1}/${draft.payload.totalPasses} (exp = ${draft.payload.exponent}): [${draft.payload.snapshotValues.join(", ")}].`,
      }
    case "bucket.range_scan_started":
      return {
        key: "bucket.range_scan_started",
        summary: `Scan ${draft.payload.elementCount} elements to find min (${draft.payload.initialMin}) and max (${draft.payload.initialMax}).`,
      }
    case "bucket.minimum_updated":
      return {
        key: "bucket.minimum_updated",
        summary: `Update minimum from ${draft.payload.previousMin} to ${draft.payload.nextMin} at index [${draft.payload.index}].`,
      }
    case "bucket.maximum_updated":
      return {
        key: "bucket.maximum_updated",
        summary: `Update maximum from ${draft.payload.previousMax} to ${draft.payload.nextMax} at index [${draft.payload.index}].`,
      }
    case "bucket.range_calculated":
      return {
        key: "bucket.range_calculated",
        summary: `Inclusive integer range [${draft.payload.min}, ${draft.payload.max}] spans ${draft.payload.range} values.`,
      }
    case "bucket.partition_created":
      return {
        key: "bucket.partition_created",
        summary: `Partition range ${draft.payload.min}..${draft.payload.max} across ${draft.payload.bucketCount} equal-width buckets.`,
      }
    case "bucket.allocated":
      return {
        key: "bucket.allocated",
        summary: `Allocated ${draft.payload.bucketCount} ordered bucket containers.`,
      }
    case "bucket.mapping_calculated":
      return {
        key: "bucket.mapping_calculated",
        summary: `Value ${draft.payload.value} maps to Bucket ${draft.payload.bucketIndex}: ${draft.payload.equation}.`,
      }
    case "bucket.element_distributed":
      return {
        key: "bucket.element_distributed",
        summary: `Distributed ${draft.payload.value}#${draft.payload.initialIndex} into B${draft.payload.bucketIndex} preserving encounter order.`,
      }
    case "bucket.distribution_completed":
      return {
        key: "bucket.distribution_completed",
        summary: `Distributed elements into ${draft.payload.nonemptyBuckets}/${draft.payload.bucketCount} nonempty buckets (max occupancy ${draft.payload.maxOccupancy}).`,
      }
    case "bucket.local_sort_started":
      return {
        key: "bucket.local_sort_started",
        summary: `Enter nested Insertion Sort on ${draft.payload.context.bucketId} (${draft.payload.lowerBound}..${draft.payload.upperBound}, ${draft.payload.elementCount} items).`,
      }
    case "bucket.local_sort_skipped":
      return {
        key: "bucket.local_sort_skipped",
        summary: `B${draft.payload.bucketIndex} has ${draft.payload.elementCount} element(s) — no local sorting required.`,
      }
    case "bucket.local_sort_completed":
      return {
        key: "bucket.local_sort_completed",
        summary: `Sorted B${draft.payload.bucketIndex}: [${draft.payload.sortedValues.join(", ")}] (${draft.payload.comparisons} cmp, ${draft.payload.shifts} shifts).`,
      }
    case "bucket.collection_started":
      return {
        key: "bucket.collection_started",
        summary: `Collect locally sorted elements in bucket order B0 -> B${draft.payload.bucketCount - 1}.`,
      }
    case "bucket.element_collected":
      return {
        key: "bucket.element_collected",
        summary: `Collect ${draft.payload.value}#${draft.payload.initialIndex} from B${draft.payload.bucketIndex} -> output[${draft.payload.outputIndex}].`,
      }
    case "bucket.collection_completed":
      return {
        key: "bucket.collection_completed",
        summary: `Ordered collection completed across ${draft.payload.collectedCount} elements.`,
      }
    case "gap.sequence_generated":
      return {
        key: "gap.sequence_generated",
        summary: `Generated ${draft.payload.strategy} gap sequence [${draft.payload.gapSequence.join(", ")}] for n = ${draft.payload.elementCount}.`,
      }
    case "gap.pass_started":
      return {
        key: "gap.pass_started",
        summary: `Start gap pass ${draft.payload.gapIndex + 1}/${draft.payload.totalGapPasses} with h = ${draft.payload.gap}.`,
      }
    case "gap.groups_initialized":
      return {
        key: "gap.groups_initialized",
        summary: `Partitioned indices into ${draft.payload.groups.length} interleaved congruence groups mod ${draft.payload.gap}.`,
      }
    case "insertion.started":
      return {
        key: "insertion.started",
        summary: `Begin h-insertion at i = ${draft.payload.i} (G${draft.payload.remainderGroup}, key = ${draft.payload.value}, h = ${draft.payload.gap}).`,
      }
    case "hole.moved":
      return {
        key: "hole.moved",
        summary: `Logical hole moved from [${draft.payload.fromIndex}] to [${draft.payload.toIndex}] (j -> ${draft.payload.nextJ}).`,
      }
    case "insertion.completed":
      return {
        key: "insertion.completed",
        summary: `Completed h-insertion for ${draft.payload.keyValue} at [${draft.payload.insertionIndex}] (${draft.payload.shiftsInInsertion} shifts, ${draft.payload.comparisonsInInsertion} cmp).`,
      }
    case "gap.pass_completed":
      return {
        key: "gap.pass_completed",
        summary: `Completed gap h = ${draft.payload.gap}: ${draft.payload.comparisons} cmp, ${draft.payload.shifts} shifts (h-sorted: ${draft.payload.gapSortedVerified ? "verified" : "false"}).`,
      }
    case "gap.reduced":
      return {
        key: "gap.reduced",
        summary:
          draft.payload.nextGap !== null
            ? `Reduce gap h from ${draft.payload.previousGap} to ${draft.payload.nextGap}.`
            : `All gap passes completed after h = ${draft.payload.previousGap}.`,
      }
    case "range.initialized":
      return {
        key: "range.initialized",
        summary: `Initialize inclusive active range [left = ${draft.payload.left}, right = ${draft.payload.right}].`,
      }
    case "cycle.started":
      return {
        key: "cycle.started",
        summary: `Start shaker cycle ${draft.payload.cycleIndex} on active range [${draft.payload.left}, ${draft.payload.right}].`,
      }
    case "sweep.started":
      return {
        key: "sweep.started",
        summary: `Start ${draft.payload.direction} sweep #${draft.payload.sweepIndex} over [${draft.payload.left}, ${draft.payload.right}].`,
      }
    case "sweep.completed":
      return {
        key: "sweep.completed",
        summary: `Complete ${draft.payload.direction} sweep #${draft.payload.sweepIndex}: ${draft.payload.comparisons} cmp, ${draft.payload.swaps} swaps.`,
      }
    case "boundary.moved":
      return {
        key: "boundary.moved",
        summary: `Contract ${draft.payload.boundary} boundary (${draft.payload.previousValue} -> ${draft.payload.nextValue}), settling [${draft.payload.settledIndex}].`,
      }
    case "direction.changed":
      return {
        key: "direction.changed",
        summary: `Reverse sweep direction: ${draft.payload.fromDirection} -> ${draft.payload.toDirection} on [${draft.payload.left}, ${draft.payload.right}].`,
      }
    case "cycle.completed":
      return {
        key: "cycle.completed",
        summary: `Complete shaker cycle ${draft.payload.cycleIndex} ([${draft.payload.left}, ${draft.payload.right}]).`,
      }
    case "gap.initialized":
      return {
        key: "gap.initialized",
        summary: `Initialize Comb Sort gap = ${draft.payload.initialGap} (n = ${draft.payload.elementCount}, shrinkFactor = ${draft.payload.shrinkFactor}).`,
      }
    case "gap.reduction_started":
      return {
        key: "gap.reduction_started",
        summary: `Compute next gap: floor(${draft.payload.previousGap} / ${draft.payload.shrinkFactor}) = ${draft.payload.flooredValue} -> max(1, ${draft.payload.flooredValue}) = ${draft.payload.clampedGap}.`,
      }
    case "gap.changed":
      return {
        key: "gap.changed",
        summary: `Reduce comparison gap ${draft.payload.previousGap} -> ${draft.payload.nextGap} (reduction #${draft.payload.reductionNumber}).`,
      }
    case "gap.retained":
      return {
        key: "gap.retained",
        summary: `Retain gap = ${draft.payload.gap} (${draft.payload.reason}).`,
      }
    case "convergence.started":
      return {
        key: "convergence.started",
        summary: `Enter final gap-1 convergence sweep (pass #${draft.payload.passIndex}).`,
      }
    case "convergence.checked":
      return {
        key: "convergence.checked",
        summary: draft.payload.converged
          ? `Gap = ${draft.payload.gap}, swaps = 0: sorting converged.`
          : `Gap = ${draft.payload.gap}, swapped = ${draft.payload.swappedInPass}: ${draft.payload.remainingAction}`,
      }
    case "search.started":
      return {
        key: "search.started",
        summary: `Start ${draft.payload.implementation ? `${draft.payload.implementation} ` : ""}search for target ${draft.payload.target} (${draft.payload.mode} mode, n = ${draft.payload.elementCount}).`,
      }
    case "search.range_initialized":
      return {
        key: "search.range_initialized",
        summary: `Initialize ${draft.payload.convention} search bounds: low = ${draft.payload.low}, high = ${draft.payload.high}.`,
      }
    case "search.midpoint_calculated":
      return {
        key: "search.midpoint_calculated",
        summary: `Compute mid = ${draft.payload.low} + floor((${draft.payload.high} - ${draft.payload.low}) / 2) = ${draft.payload.mid} (a[${draft.payload.mid}] = ${draft.payload.value}).`,
      }
    case "search.direction_selected":
      return {
        key: "search.direction_selected",
        summary: draft.payload.reason,
      }
    case "search.range_eliminated":
      return {
        key: "search.range_eliminated",
        summary: `Eliminate ${draft.payload.eliminatedIndices.length} candidate(s) on ${draft.payload.side} outside active range [${draft.payload.low}..${draft.payload.high}].`,
      }
    case "search.boundary_updated":
      return {
        key: "search.boundary_updated",
        summary: `Update ${draft.payload.updatedPointer} from ${draft.payload.previousValue} to ${draft.payload.nextValue}; active range now ${draft.payload.convention === "inclusive" ? `[${draft.payload.low}, ${draft.payload.high}]` : `[${draft.payload.low}, ${draft.payload.high})`}.`,
      }
    case "search.candidate_updated":
      return {
        key: "search.candidate_updated",
        summary: `Record ${draft.payload.mode}-occurrence candidate index ${draft.payload.candidateIndex} (previous: ${draft.payload.previousCandidate ?? "none"}) and continue shrinking range.`,
      }
    case "search.boundary_phase_started":
      return {
        key: "search.boundary_phase_started",
        summary: draft.payload.label,
      }
    case "search.boundary_phase_completed":
      return {
        key: "search.boundary_phase_completed",
        summary: `Completed ${draft.payload.phase} boundary phase -> index ${draft.payload.boundaryIndex} (${draft.payload.probes} probe(s)).`,
      }
    case "search.insertion_position_found":
      return {
        key: "search.insertion_position_found",
        summary: `${draft.payload.mode} insertion position converged at index ${draft.payload.insertionIndex} for target ${draft.payload.target}.`,
      }
    case "search.output_index_recorded":
      return {
        key: "search.output_index_recorded",
        summary: `Record matching index ${draft.payload.index} at output slot ${draft.payload.outputPosition}.`,
      }
    case "search.element_visited":
      return {
        key: "search.element_visited",
        summary: `Inspect a[${draft.payload.index}] = ${draft.payload.value} against target ${draft.payload.target}.`,
      }
    case "search.element_rejected":
      return {
        key: "search.element_rejected",
        summary: `Compare a[${draft.payload.index}] (${draft.payload.value} === ${draft.payload.target}) -> false; reject index ${draft.payload.index}.`,
      }
    case "search.match_found":
      return {
        key: "search.match_found",
        summary: `Compare a[${draft.payload.index}] (${draft.payload.value} === ${draft.payload.target}) -> true; match found at index ${draft.payload.index}.`,
      }
    case "search.latest_match_updated":
      return {
        key: "search.latest_match_updated",
        summary: `Record lastMatch = ${draft.payload.index} (previously ${draft.payload.previousMatchIndex ?? -1}) and continue forward scan.`,
      }
    case "search.match_recorded":
      return {
        key: "search.match_recorded",
        summary: `Record matching index ${draft.payload.index} (matches: [${draft.payload.indices.join(", ")}]).`,
      }
    case "search.early_exit":
      return {
        key: "search.early_exit",
        summary:
          draft.payload.matchedIndex >= 0
            ? `Early termination at first match index ${draft.payload.matchedIndex} after ${draft.payload.comparisons} comparison(s).`
            : (draft.payload.reason ??
              `Early termination after ${draft.payload.comparisons} comparison(s).`),
      }
    case "search.range_exhausted":
      return {
        key: "search.range_exhausted",
        summary: `Search range exhausted after ${draft.payload.visitedCount} probe(s) (${draft.payload.matchCount} match(es)).`,
      }
    case "search.result_returned":
      return {
        key: "search.result_returned",
        summary:
          "insertionIndex" in draft.payload.result
            ? `Return ${draft.payload.result.mode} insertion index ${draft.payload.result.insertionIndex} after ${draft.payload.comparisons} comparison(s).`
            : "indices" in draft.payload.result
              ? draft.payload.result.found
                ? `Return indices [${draft.payload.result.indices.join(", ")}] after ${draft.payload.comparisons} comparison(s).`
                : `Return [] (target ${draft.payload.target} not found).`
              : draft.payload.result.found
                ? `Return index ${draft.payload.result.index} (position ${draft.payload.result.index + 1}) after ${draft.payload.comparisons} comparison(s).`
                : `Return -1 (target ${draft.payload.target} not found).`,
      }
    case "jump.size_calculated":
      return {
        key: "jump.size_calculated",
        summary: `Compute jump size m = ${draft.payload.jumpSize} (${draft.payload.strategy}) -> ${draft.payload.blockCount} block(s) across n = ${draft.payload.elementCount}.`,
      }
    case "jump.partition_initialized":
      return {
        key: "jump.partition_initialized",
        summary: `Partitioned ${draft.payload.elementCount} element(s) into ${draft.payload.blocks.length} half-open block(s) of max width ${draft.payload.jumpSize}.`,
      }
    case "jump.block_selected":
      return {
        key: "jump.block_selected",
        summary: `Select block ${draft.payload.blockIndex} [${draft.payload.start}, ${draft.payload.end}) with endpoint index ${draft.payload.endpoint}.`,
      }
    case "jump.endpoint_selected":
      return {
        key: "jump.endpoint_selected",
        summary: `Inspect block ${draft.payload.blockIndex} endpoint a[${draft.payload.endpoint}] = ${draft.payload.value} against target ${draft.payload.target}.`,
      }
    case "jump.block_eliminated":
      return {
        key: "jump.block_eliminated",
        summary: `${draft.payload.endpointValue} < ${draft.payload.target}: eliminate block ${draft.payload.blockIndex} [${draft.payload.start}, ${draft.payload.end}).`,
      }
    case "jump.block_advanced":
      return {
        key: "jump.block_advanced",
        summary: `Jump from endpoint [${draft.payload.fromEndpoint}] to block ${draft.payload.toBlockIndex} endpoint [${draft.payload.toEndpoint}] (+${draft.payload.jumpSize}).`,
      }
    case "jump.candidate_block_found":
      return {
        key: "jump.candidate_block_found",
        summary: `${draft.payload.endpointValue} < ${draft.payload.target} is false: candidate block ${draft.payload.blockIndex} [${draft.payload.start}, ${draft.payload.end}) detected.`,
      }
    case "jump.scan_started":
      return {
        key: "jump.scan_started",
        summary: `Switch from jumping to sequential scan across block ${draft.payload.blockIndex} [${draft.payload.start}, ${draft.payload.end}).`,
      }
    case "jump.scan_advanced":
      return {
        key: "jump.scan_advanced",
        summary: `Advance sequential scan pointer ${draft.payload.fromIndex} -> ${draft.payload.toIndex}.`,
      }
    case "interpolation.boundaries_read":
      return {
        key: "interpolation.boundaries_read",
        summary: `Iteration ${draft.payload.iteration}: boundaries a[${draft.payload.low}] = ${draft.payload.lowValue}, a[${draft.payload.high}] = ${draft.payload.highValue}.`,
      }
    case "interpolation.lower_bound_checked":
      return {
        key: "interpolation.lower_bound_checked",
        summary: draft.payload.outOfRange
          ? `Range check: ${draft.payload.target} < a[${draft.payload.low}] (${draft.payload.lowValue}) -> target below minimum; terminate.`
          : `Range check: ${draft.payload.target} < ${draft.payload.lowValue} is false (lower bound passed).`,
      }
    case "interpolation.upper_bound_checked":
      return {
        key: "interpolation.upper_bound_checked",
        summary: draft.payload.outOfRange
          ? `Range check: ${draft.payload.target} > a[${draft.payload.high}] (${draft.payload.highValue}) -> target above maximum; terminate.`
          : `Range check: ${draft.payload.target} > ${draft.payload.highValue} is false (upper bound passed).`,
      }
    case "interpolation.equal_boundaries_checked":
      return {
        key: "interpolation.equal_boundaries_checked",
        summary: draft.payload.equal
          ? `Equal boundaries: a[${draft.payload.low}] === a[${draft.payload.high}] = ${draft.payload.lowValue}. ${draft.payload.explanation}`
          : `Boundaries differ: a[${draft.payload.high}] - a[${draft.payload.low}] = ${draft.payload.highValue - draft.payload.lowValue} > 0.`,
      }
    case "interpolation.constant_range_resolved":
      return {
        key: "interpolation.constant_range_resolved",
        summary: `Constant interval a[${draft.payload.low}..${draft.payload.high}] = ${draft.payload.value} matches target ${draft.payload.target}: return index ${draft.payload.low} with 0 divisions.`,
      }
    case "interpolation.numerator_calculated":
      return {
        key: "interpolation.numerator_calculated",
        summary: `Numerator = (${draft.payload.target} - ${draft.payload.lowValue}) × (${draft.payload.high} - ${draft.payload.low}) = ${draft.payload.valueDifference} × ${draft.payload.indexSpan} = ${draft.payload.numerator}.`,
      }
    case "interpolation.denominator_calculated":
      return {
        key: "interpolation.denominator_calculated",
        summary: `Denominator = ${draft.payload.highValue} - ${draft.payload.lowValue} = ${draft.payload.denominator}.`,
      }
    case "interpolation.position_calculated":
      return {
        key: "interpolation.position_calculated",
        summary: `Position = ${draft.payload.low} + floor(${draft.payload.numerator} / ${draft.payload.denominator}) = ${draft.payload.position}.`,
      }
    case "search.best_match_updated":
      return {
        key: "search.best_match_updated",
        summary: `Recorded provisional match at index ${draft.payload.candidateIndex}; continuing left search for first occurrence.`,
      }
    case "search.boundaries_updated":
      return {
        key: "search.boundaries_updated",
        summary: `${draft.payload.comparisonText}: update ${draft.payload.updatedPointer}; active interval [${draft.payload.low}, ${draft.payload.high}].`,
      }
    case "exponential.initial_probe":
      return {
        key: "exponential.initial_probe",
        summary: draft.payload.matched
          ? `Index 0 contains ${draft.payload.value} === ${draft.payload.target}. Return index 0 immediately.`
          : draft.payload.exceeded
            ? `Index 0 contains ${draft.payload.value} > ${draft.payload.target}. Target cannot exist; return -1.`
            : `Index 0 contains ${draft.payload.value} < ${draft.payload.target}. Begin exponential expansion at bound = 1.`,
      }
    case "exponential.expansion_started":
      return {
        key: "exponential.expansion_started",
        summary: `Start exponential range discovery at bound = ${draft.payload.initialBound} for target ${draft.payload.target}.`,
      }
    case "exponential.bound_selected":
      return {
        key: "exponential.bound_selected",
        summary: draft.payload.inBounds
          ? `Select valid expansion bound = ${draft.payload.bound}.`
          : `Calculated bound = ${draft.payload.bound} reaches or exceeds n = ${draft.payload.elementCount}; stop without reading out of bounds.`,
      }
    case "exponential.bound_checked":
      return {
        key: "exponential.bound_checked",
        summary: draft.payload.continueDoubling
          ? `Index ${draft.payload.bound} contains ${draft.payload.value} < ${draft.payload.target}. Double expansion bound to ${draft.payload.bound * 2}.`
          : `Index ${draft.payload.bound} contains ${draft.payload.value} >= ${draft.payload.target}. Stop expansion and lock candidate interval.`,
      }
    case "exponential.bound_doubled":
      return {
        key: "exponential.bound_doubled",
        summary: `Doubling #${draft.payload.doublings}: ${draft.payload.previousBound} × 2 = ${draft.payload.nextBound}${draft.payload.nextInBounds ? "" : " (out of array bounds)"}.`,
      }
    case "exponential.expansion_stopped":
      return {
        key: "exponential.expansion_stopped",
        summary: draft.payload.reason,
      }
    case "exponential.candidate_range_calculated":
      return {
        key: "exponential.candidate_range_calculated",
        summary:
          draft.payload.size > 0
            ? `Candidate interval [${draft.payload.low}, ${draft.payload.high}] (${draft.payload.size} element(s)) discovered from stopping bound ${draft.payload.stoppingBound}.`
            : `Candidate interval [${draft.payload.low}, ${draft.payload.high}] is empty (target exceeds array[${draft.payload.elementCount - 1}]).`,
      }
    case "exponential.binary_search_started":
      return {
        key: "exponential.binary_search_started",
        summary: `Enter bounded Binary Search on [${draft.payload.low}, ${draft.payload.high}] (${draft.payload.mode}).`,
      }
    case "exponential.binary_search_completed":
      return {
        key: "exponential.binary_search_completed",
        summary:
          draft.payload.resultIndex >= 0
            ? `Bounded Binary Search resolved match at index ${draft.payload.resultIndex} (${draft.payload.binaryProbes} binary probe(s)).`
            : `Bounded Binary Search exhausted [${draft.payload.low}, ${draft.payload.high}] -> -1 (${draft.payload.binaryProbes} binary probe(s)).`,
      }
    case "fibonacci.generation_started":
      return {
        key: "fibonacci.generation_started",
        summary: `Initialized covering Fibonacci triple for array length ${draft.payload.arrayLength}.`,
      }
    case "fibonacci.number_generated":
      return {
        key: "fibonacci.number_generated",
        summary: `${draft.payload.prev2} + ${draft.payload.prev1} = ${draft.payload.nextValue}.`,
      }
    case "fibonacci.initial_window_selected":
      return {
        key: "fibonacci.initial_window_selected",
        summary: `Selected covering window F(m) = ${draft.payload.fibM} -> (${draft.payload.fibM2}, ${draft.payload.fibM1}, ${draft.payload.fibM}).`,
      }
    case "fibonacci.offset_initialized":
      return {
        key: "fibonacci.offset_initialized",
        summary: `Initialized excluded prefix offset = ${draft.payload.offset}.`,
      }
    case "fibonacci.probe_calculated":
      return {
        key: "fibonacci.probe_calculated",
        summary: `Probe = min(${draft.payload.offset} + ${draft.payload.fibM2}, ${draft.payload.maxIndex}) = ${draft.payload.clampedIndex}.`,
      }
    case "fibonacci.probe_clamped":
      return {
        key: "fibonacci.probe_clamped",
        summary: `Clamped raw probe ${draft.payload.rawIndex} to maximum valid index ${draft.payload.clampedIndex}.`,
      }
    case "fibonacci.partition_selected":
      return {
        key: "fibonacci.partition_selected",
        summary: `Probe ${draft.payload.probeIndex} (${draft.payload.probeValue}) vs target ${draft.payload.target} -> ${draft.payload.direction}.`,
      }
    case "fibonacci.window_updated":
      return {
        key: "fibonacci.window_updated",
        summary: `Reduced ${draft.payload.direction} window to (${draft.payload.fibM2}, ${draft.payload.fibM1}, ${draft.payload.fibM}).`,
      }
    case "fibonacci.offset_updated":
      return {
        key: "fibonacci.offset_updated",
        summary: `Updated offset from ${draft.payload.previousOffset} to ${draft.payload.nextOffset}.`,
      }
    case "fibonacci.final_candidate_selected":
      return {
        key: "fibonacci.final_candidate_selected",
        summary: `Checking final candidate at offset + 1 = ${draft.payload.finalIndex} (value ${draft.payload.value}).`,
      }
    case "fibonacci.final_candidate_skipped":
      return {
        key: "fibonacci.final_candidate_skipped",
        summary: `Skipped final candidate check: ${draft.payload.reason}`,
      }
    case "ternary.iteration_started":
      return {
        key: "ternary.iteration_started",
        summary: `Iteration ${draft.payload.iteration}: searching [${draft.payload.low}, ${draft.payload.high}] (${draft.payload.remaining} candidates).`,
      }
    case "ternary.third_calculated":
      return {
        key: "ternary.third_calculated",
        summary: `third = floor((${draft.payload.high} - ${draft.payload.low}) / 3) = ${draft.payload.third}.`,
      }
    case "ternary.midpoints_calculated":
      return {
        key: "ternary.midpoints_calculated",
        summary: `Midpoints calculated: mid1 = ${draft.payload.mid1}, mid2 = ${draft.payload.mid2}.`,
      }
    case "ternary.first_probe_selected":
      return {
        key: "ternary.first_probe_selected",
        summary: `Select first midpoint index mid1 = ${draft.payload.mid1}.`,
      }
    case "ternary.second_probe_selected":
      return {
        key: "ternary.second_probe_selected",
        summary: `Select second midpoint index mid2 = ${draft.payload.mid2}.`,
      }
    case "ternary.second_probe_skipped":
      return {
        key: "ternary.second_probe_skipped",
        summary:
          draft.payload.reason === "midpoints-coincide"
            ? `Midpoints coincide at ${draft.payload.mid1}: skip duplicate second read.`
            : `Matched M1 at ${draft.payload.mid1}: skip second midpoint ${draft.payload.mid2}.`,
      }
    case "ternary.partition_selected":
      return {
        key: "ternary.partition_selected",
        summary: `Partition selected: ${draft.payload.decision} -> [${draft.payload.nextLow}, ${draft.payload.nextHigh}].`,
      }
    case "ternary.iteration_completed":
      return {
        key: "ternary.iteration_completed",
        summary: `Iteration ${draft.payload.iteration} complete: next bounds [${draft.payload.low}, ${draft.payload.high}].`,
      }
    case "hash.table_initialized":
      return {
        key: "hash.table_initialized",
        summary: `Allocated hash table of capacity m = ${draft.payload.capacity} (${draft.payload.strategy}).`,
      }
    case "hash.entry_inserted":
      return {
        key: "hash.entry_inserted",
        summary: `Inserted a[${draft.payload.sourceIndex}] = ${draft.payload.key} into bucket ${draft.payload.bucketIndex} (h=${draft.payload.hash}).`,
      }
    case "hash.lookup_started":
      return {
        key: "hash.lookup_started",
        summary: `Lookup h(${draft.payload.target}) mod ${draft.payload.capacity} = ${draft.payload.hash} (α = ${draft.payload.loadFactor.toFixed(2)}).`,
      }
    case "hash.bucket_probed":
      return {
        key: "hash.bucket_probed",
        summary:
          draft.payload.slotKey === null
            ? `Bucket ${draft.payload.bucketIndex} is empty: target absent.`
            : draft.payload.matched
              ? `Matched key ${draft.payload.slotKey} at bucket ${draft.payload.bucketIndex} (index ${draft.payload.sourceIndex}).`
              : `Bucket ${draft.payload.bucketIndex} holds ${draft.payload.slotKey}: continue collision probe.`,
      }
    case "hash.lookup_completed":
      return {
        key: "hash.lookup_completed",
        summary: draft.payload.found
          ? `Lookup succeeded: source index ${draft.payload.resultIndex} in bucket ${draft.payload.bucketIndex}.`
          : `Lookup exhausted bucket chain: target not found (-1).`,
      }
    case "traversal.initialized":
      return {
        key: "traversal.initialized",
        summary: `Scheduled ${draft.payload.direction} traversal (stride ${draft.payload.stride}, operation ${draft.payload.operation}) across ${draft.payload.scheduledIndices.length} / ${draft.payload.elementCount} elements.`,
      }
    case "accumulator.initialized":
      return {
        key: "accumulator.initialized",
        summary: draft.payload.detail,
      }
    case "accumulator.updated":
      return {
        key: "accumulator.updated",
        summary: draft.payload.detail,
      }
    case "traversal.element.completed":
      return {
        key: "traversal.element.completed",
        summary: `Completed A[${draft.payload.index}] = ${draft.payload.value} (${draft.payload.visitedCount}/${draft.payload.scheduledTotal}).`,
      }
    case "traversal.result":
      return {
        key: "traversal.result",
        summary: `Finished ${draft.payload.direction} traversal (${draft.payload.operation}, stride ${draft.payload.stride}): input array unchanged.`,
      }
    case "insertion.initialized":
      return {
        key: "insertion.initialized",
        summary: `Initialized ${draft.payload.storageMode}-capacity storage (n=${draft.payload.originalLength}, C=${draft.payload.capacity}) to insert ${draft.payload.insertionValue} at [${draft.payload.insertionIndex}].`,
      }
    case "capacity.checked":
      return {
        key: "capacity.checked",
        summary: draft.payload.fits
          ? `Capacity check passed (${draft.payload.logicalLength} < ${draft.payload.capacity}).`
          : draft.payload.needsExpansion
            ? `Storage full (${draft.payload.logicalLength} == ${draft.payload.capacity}): dynamic expansion required.`
            : `Capacity exceeded (${draft.payload.logicalLength} == ${draft.payload.capacity} in ${draft.payload.storageMode} mode).`,
      }
    case "memory.allocated":
      return {
        key: "memory.allocated",
        summary: `Allocated new storage of capacity ${draft.payload.newCapacity} (up from ${draft.payload.oldCapacity}).`,
      }
    case "element.relocated":
      return {
        key: "element.relocated",
        summary: `Relocated element ${draft.payload.element.value} from Old[${draft.payload.sourceIndex}] to New[${draft.payload.destinationIndex}].`,
      }
    case "storage.committed":
      return {
        key: "storage.committed",
        summary: `Committed new storage buffer (capacity ${draft.payload.newCapacity}, logical length ${draft.payload.logicalLength}).`,
      }
    case "element.shifted":
      return {
        key: "element.shifted",
        summary: `Shifted A[${draft.payload.fromIndex}] = ${draft.payload.value} right into A[${draft.payload.toIndex}].`,
      }
    case "insertion.value.written":
      return {
        key: "insertion.value.written",
        summary: `Inserted value ${draft.payload.element.value} into target slot A[${draft.payload.index}].`,
      }
    case "array.length.updated":
      return {
        key: "array.length.updated",
        summary: `Updated logical array length from ${draft.payload.previousLength} to ${draft.payload.nextLength}.`,
      }
    case "insertion.result":
      return {
        key: "insertion.result",
        summary:
          draft.payload.result.status === "inserted"
            ? `Inserted ${draft.payload.result.insertedValue} at [${draft.payload.result.insertedIndex}]; length = ${draft.payload.result.logicalLength}/${draft.payload.result.capacity}.`
            : draft.payload.result.reason,
      }
    case "deletion.initialized":
      return {
        key: "deletion.initialized",
        summary: `Initialized ${draft.payload.storageMode}-capacity storage (n=${draft.payload.originalLength}, C=${draft.payload.capacity}, shrink=${draft.payload.shrinkPolicy}).`,
      }
    case "deletion.target.found":
      return {
        key: "deletion.target.found",
        summary: `Found first occurrence of ${draft.payload.value} at index [${draft.payload.index}].`,
      }
    case "deletion.element.removed":
      return {
        key: "deletion.element.removed",
        summary: `Removed ${draft.payload.element.value} (id ${draft.payload.element.id}) from original index [${draft.payload.index}].`,
      }
    case "element.compacted":
      return {
        key: "element.compacted",
        summary:
          draft.payload.fromIndex === draft.payload.toIndex
            ? `Retained ${draft.payload.element.value} in place at index [${draft.payload.toIndex}] (no write needed).`
            : `Compacted ${draft.payload.element.value} from [${draft.payload.fromIndex}] to [${draft.payload.toIndex}].`,
      }
    case "slot.cleared":
      return {
        key: "slot.cleared",
        summary: `Cleared trailing slot [${draft.payload.index}] to EMPTY.`,
      }
    case "capacity.updated":
      return {
        key: "capacity.updated",
        summary: `Updated allocated capacity from ${draft.payload.previousCapacity} to ${draft.payload.nextCapacity} (${draft.payload.reason}).`,
      }
    case "deletion.shrink.skipped":
      return {
        key: "deletion.shrink.skipped",
        summary: draft.payload.reason,
      }
    case "deletion.result":
      return {
        key: "deletion.result",
        summary:
          draft.payload.result.status === "deleted"
            ? `Deleted ${draft.payload.result.removedCount} element(s); result [${draft.payload.result.updatedArray.join(", ")}] (len=${draft.payload.result.logicalLength}/${draft.payload.result.capacity}).`
            : `Target not found; array remained unchanged at [${draft.payload.result.updatedArray.join(", ")}].`,
      }
    case "reversal.initialized":
      return {
        key: "reversal.initialized",
        summary: `Initialized ${draft.payload.strategy} reversal on [${draft.payload.start}..${draft.payload.end}] (${draft.payload.expectedSwaps} expected swaps).`,
      }
    case "condition.evaluated":
      return {
        key: "condition.evaluated",
        summary:
          draft.payload.kind === "base-case-ge"
            ? `Check left (${draft.payload.left}) < right (${draft.payload.right}): ${draft.payload.holds ? "recurse" : "base case"}.`
            : `Check while left (${draft.payload.left}) < right (${draft.payload.right}): ${draft.payload.holds ? "true" : "false"}.`,
      }
    case "element.swap.completed":
      return {
        key: "element.swap.completed",
        summary: `Completed swap ${draft.payload.swapNumber}/${draft.payload.totalSwaps}: A[${draft.payload.leftIndex}] <-> A[${draft.payload.rightIndex}] (${draft.payload.leftValue}, ${draft.payload.rightValue}).`,
      }
    case "range.finalized":
      return {
        key: "range.finalized",
        summary: `Finalized symmetric indices {${draft.payload.leftIndex}, ${draft.payload.rightIndex}}.`,
      }
    case "reversal.center.finalized":
      return {
        key: "reversal.center.finalized",
        summary: `Center element A[${draft.payload.centerIndex}] = ${draft.payload.value} stays fixed.`,
      }
    case "function.call":
      return {
        key: "function.call",
        summary: `Enter ${draft.payload.functionName}(left=${draft.payload.left}, right=${draft.payload.right}) [depth ${draft.payload.depth}].`,
      }
    case "function.base-case":
      return {
        key: "function.base-case",
        summary: `Base case ${draft.payload.left} >= ${draft.payload.right}: ${draft.payload.reason}`,
      }
    case "reversal.output.allocated":
      return {
        key: "reversal.output.allocated",
        summary: `Allocated output buffer B[${draft.payload.capacity}] for ${draft.payload.logicalLength} elements.`,
      }
    case "reversal.source.mapped":
      return {
        key: "reversal.source.mapped",
        summary: draft.payload.inRange
          ? `Map B[${draft.payload.outputIndex}] <- A[${draft.payload.sourceIndex}] (symmetrical index).`
          : `Map B[${draft.payload.outputIndex}] <- A[${draft.payload.sourceIndex}] (preserved outside range).`,
      }
    case "reversal.output.written":
      return {
        key: "reversal.output.written",
        summary: `Copied ${draft.payload.value} from A[${draft.payload.sourceIndex}] into B[${draft.payload.outputIndex}].`,
      }
    case "reversal.result":
      return {
        key: "reversal.result",
        summary: `Completed ${draft.payload.result.strategy} reversal on [${draft.payload.result.start}..${draft.payload.result.end}] -> [${draft.payload.result.reversedArray.join(", ")}].`,
      }
    case "math.gcd.started":
      return {
        key: "math.gcd.started",
        summary: `Initialize Euclidean GCD(${draft.payload.a}, ${draft.payload.b}).`,
      }
    case "math.gcd.remainder":
      return {
        key: "math.gcd.remainder",
        summary: `${draft.payload.dividend} = ${draft.payload.quotient} × ${draft.payload.divisor} + ${draft.payload.remainder}.`,
      }
    case "math.gcd.completed":
      return {
        key: "math.gcd.completed",
        summary: `GCD(${draft.payload.initialA}, ${draft.payload.initialB}) = ${draft.payload.gcd}.`,
      }
    case "rotation.normalized":
      return {
        key: "rotation.normalized",
        summary: `Normalized ${draft.payload.direction} rotation distance ${draft.payload.requestedDistance} -> k=${draft.payload.normalizedDistance} (effective left d=${draft.payload.effectiveLeftDistance}).`,
      }
    case "rotation.no-op":
      return {
        key: "rotation.no-op",
        summary: draft.payload.detail,
      }
    case "rotation.shift.started":
      return {
        key: "rotation.shift.started",
        summary: `Starting ${draft.payload.direction} shift ${draft.payload.shiftNumber}/${draft.payload.totalShifts}.`,
      }
    case "rotation.shift.completed":
      return {
        key: "rotation.shift.completed",
        summary: `Completed shift ${draft.payload.shiftNumber}/${draft.payload.totalShifts}.`,
      }
    case "rotation.mapping.calculated":
      return {
        key: "rotation.mapping.calculated",
        summary: `Map B[${draft.payload.destinationIndex}] <- A[${draft.payload.sourceIndex}].`,
      }
    case "rotation.phase.started":
      return {
        key: "rotation.phase.started",
        summary: `Phase ${draft.payload.phaseNumber}/3: reverse(${draft.payload.start}, ${draft.payload.end}) — ${draft.payload.title}.`,
      }
    case "rotation.phase.completed":
      return {
        key: "rotation.phase.completed",
        summary: `Completed phase ${draft.payload.phaseNumber}/3 (${draft.payload.swaps} swaps).`,
      }
    case "rotation.cycle.started":
      return {
        key: "rotation.cycle.started",
        summary: `Start juggling cycle ${draft.payload.cycleIndex}/${draft.payload.totalCycles} at index ${draft.payload.startIndex}.`,
      }
    case "rotation.cycle.next-index":
      return {
        key: "rotation.cycle.next-index",
        summary: `Next source index: (${draft.payload.currentIndex} + ${draft.payload.effectiveLeftDistance}) mod ${draft.payload.length} = ${draft.payload.nextIndex}.`,
      }
    case "rotation.cycle.closure-checked":
      return {
        key: "rotation.cycle.closure-checked",
        summary: draft.payload.closed
          ? `next (${draft.payload.nextIndex}) == start (${draft.payload.startIndex}): cycle closes.`
          : `next (${draft.payload.nextIndex}) != start (${draft.payload.startIndex}): continue shifting.`,
      }
    case "rotation.cycle.closed":
      return {
        key: "rotation.cycle.closed",
        summary: `Closed juggling cycle ${draft.payload.cycleIndex} with final write to A[${draft.payload.closingWriteIndex}].`,
      }
    case "rotation.result":
      return {
        key: "rotation.result",
        summary:
          draft.payload.result.status === "no-op"
            ? `No-op (${draft.payload.result.noOpReason}): [${draft.payload.result.rotatedArray.join(", ")}].`
            : `Completed ${draft.payload.result.direction} rotation by ${draft.payload.result.normalizedDistance} (${draft.payload.result.strategy}) -> [${draft.payload.result.rotatedArray.join(", ")}].`,
      }
    case "prefix.initialized":
      return {
        key: "prefix.initialized",
        summary: draft.payload.reusedSnapshot
          ? `Reused built ${draft.payload.representation} prefix snapshot (${draft.payload.inputVersion}).`
          : `Initialized ${draft.payload.mode} (${draft.payload.representation}) for n=${draft.payload.input.length}.`,
      }
    case "prefix.construction.started":
      return {
        key: "prefix.construction.started",
        summary: `Starting ${draft.payload.representation} prefix construction for ${draft.payload.length} elements.`,
      }
    case "prefix.value.computed":
      return {
        key: "prefix.value.computed",
        summary: `Computed ${draft.payload.formula} = ${draft.payload.writtenValue}.`,
      }
    case "prefix.construction.completed":
      return {
        key: "prefix.construction.completed",
        summary: `Completed ${draft.payload.representation} prefix array [${draft.payload.prefix.join(", ")}].`,
      }
    case "prefix.query.started":
      return {
        key: "prefix.query.started",
        summary: `Executing ${draft.payload.representation} range query [${draft.payload.query.left}, ${draft.payload.query.right}].`,
      }
    case "prefix.query.operand-read":
      return {
        key: "prefix.query.operand-read",
        summary: `Read ${draft.payload.side} prefix operand P[${draft.payload.prefixIndex}] = ${draft.payload.value}.`,
      }
    case "prefix.query.subtracted":
      return {
        key: "prefix.query.subtracted",
        summary: `Evaluated ${draft.payload.formula} = ${draft.payload.sum}.`,
      }
    case "prefix.query.completed":
      return {
        key: "prefix.query.completed",
        summary: `Query [${draft.payload.result.left}, ${draft.payload.result.right}] = ${draft.payload.result.sum} (avg ${draft.payload.result.average}).`,
      }
    case "prefix.snapshot.invalidated":
      return {
        key: "prefix.snapshot.invalidated",
        summary: `Prefix snapshot invalidated: ${draft.payload.reason}.`,
      }
    case "frequency.indicator.computed":
      return {
        key: "frequency.indicator.computed",
        summary: `Indicator(${draft.payload.inputValue} == ${draft.payload.target}) = ${draft.payload.indicatorValue} at index ${draft.payload.inputIndex}.`,
      }
    case "frequency.lookup.completed":
      return {
        key: "frequency.lookup.completed",
        summary: `${draft.payload.formula} -> found ${draft.payload.countFound}.`,
      }
    case "frequency.updated":
      return {
        key: "frequency.updated",
        summary: `Updated frequency map: freq[${draft.payload.key}] = ${draft.payload.newCount}.`,
      }
    case "subarray.required-prefix.computed":
      return {
        key: "subarray.required-prefix.computed",
        summary: `At index ${draft.payload.inputIndex}: running=${draft.payload.runningPrefix}, required=${draft.payload.requiredPrefix}.`,
      }
    case "subarray.matches.added":
      return {
        key: "subarray.matches.added",
        summary: `Added ${draft.payload.matchesAdded} match(es); total matching subarrays = ${draft.payload.totalMatches}.`,
      }
    case "matrix.prefix.cell-computed":
      return {
        key: "matrix.prefix.cell-computed",
        summary: `${draft.payload.formula} = ${draft.payload.value}.`,
      }
    case "matrix.rectangle.operand-read":
      return {
        key: "matrix.rectangle.operand-read",
        summary: `Read ${draft.payload.label} P[${draft.payload.row}][${draft.payload.col}] = ${draft.payload.value} (${draft.payload.sign}).`,
      }
    case "matrix.rectangle.completed":
      return {
        key: "matrix.rectangle.completed",
        summary: `Rectangle (${draft.payload.result.top},${draft.payload.result.left})..(${draft.payload.result.bottom},${draft.payload.result.right}) sum = ${draft.payload.result.sum}.`,
      }
    case "prefix.result":
      return {
        key: "prefix.result",
        summary: `Completed Prefix Sum execution (${draft.payload.summary.mode}, ${draft.payload.summary.representation}).`,
      }
    case "suffix.initialized":
      return {
        key: "suffix.initialized",
        summary: draft.payload.reusedSnapshot
          ? `Reused cached ${draft.payload.representation} suffix snapshot (${draft.payload.inputVersion}).`
          : `Initialized Suffix Sum (${draft.payload.mode}, ${draft.payload.representation}).`,
      }
    case "suffix.construction.started":
      return {
        key: "suffix.construction.started",
        summary: `Started right-to-left ${draft.payload.representation} suffix construction.`,
      }
    case "suffix.operand.read":
      return {
        key: "suffix.operand.read",
        summary: `Read A[${draft.payload.inputIndex}] = ${draft.payload.inputValue}${
          draft.payload.nextSuffixIndex !== null
            ? ` and S[${draft.payload.nextSuffixIndex}] = ${draft.payload.nextSuffixValue}.`
            : "."
        }`,
      }
    case "suffix.value.computed":
      return {
        key: "suffix.value.computed",
        summary: `${draft.payload.formulaText}.`,
      }
    case "suffix.construction.completed":
      return {
        key: "suffix.construction.completed",
        summary: `Completed ${draft.payload.representation} suffix array [${draft.payload.suffix.join(", ")}].`,
      }
    case "suffix.query.started":
      return {
        key: "suffix.query.started",
        summary: `Started suffix query on [${draft.payload.left}, ${draft.payload.right}].`,
      }
    case "suffix.query.operand-read":
      return {
        key: "suffix.query.operand-read",
        summary: `Read ${draft.payload.source === "input" ? "A" : "S"}[${draft.payload.index}] = ${draft.payload.value}.`,
      }
    case "suffix.query.subtracted":
      return {
        key: "suffix.query.subtracted",
        summary: `Subtracted trailing suffix: ${draft.payload.leftVal} - ${draft.payload.rightVal} = ${draft.payload.sum}.`,
      }
    case "suffix.query.completed":
      return {
        key: "suffix.query.completed",
        summary: `Completed [${draft.payload.result.left}, ${draft.payload.result.right}] = ${draft.payload.result.sum}.`,
      }
    case "suffix.snapshot.invalidated":
      return {
        key: "suffix.snapshot.invalidated",
        summary: `Invalidated cached suffix snapshot: ${draft.payload.reason}.`,
      }
    case "suffix.frequency.indicator-computed":
      return {
        key: "suffix.frequency.indicator-computed",
        summary: `B[${draft.payload.index}] = (${draft.payload.value} === ${draft.payload.target}) = ${draft.payload.bit}.`,
      }
    case "prefix.suffix.boundary-selected":
      return {
        key: "prefix.suffix.boundary-selected",
        summary: `Boundary k=${draft.payload.boundary}: P[${draft.payload.boundary}] (${draft.payload.prefixSum}) + S[${draft.payload.boundary}] (${draft.payload.suffixSum}) = ${draft.payload.totalSum}.`,
      }
    case "equilibrium.total-sum.completed":
      return {
        key: "equilibrium.total-sum.completed",
        summary: `Computed total sum T = ${draft.payload.totalSum} across ${draft.payload.inputReads} reads.`,
      }
    case "equilibrium.pivot.selected":
      return {
        key: "equilibrium.pivot.selected",
        summary: `Selected pivot index ${draft.payload.index} (A[${draft.payload.index}] = ${draft.payload.value}).`,
      }
    case "equilibrium.sums.compared":
      return {
        key: "equilibrium.sums.compared",
        summary: `Index ${draft.payload.index}: left=${draft.payload.leftSum} vs right=${draft.payload.rightSum} (${draft.payload.matched ? "match" : "mismatch"}).`,
      }
    case "equilibrium.index.found":
      return {
        key: "equilibrium.index.found",
        summary: `Verified equilibrium index ${draft.payload.index} (${draft.payload.leftSum} == ${draft.payload.rightSum}).`,
      }
    case "equilibrium.left-sum.updated":
      return {
        key: "equilibrium.left-sum.updated",
        summary: `Updated running left sum after index ${draft.payload.index} to ${draft.payload.nextLeftSum}.`,
      }
    case "partition.boundary.selected":
      return {
        key: "partition.boundary.selected",
        summary: `Evaluating partition boundary k = ${draft.payload.boundary} ([0..${draft.payload.boundary - 1}] | [${draft.payload.boundary}..n-1]).`,
      }
    case "partition.sums.computed":
      return {
        key: "partition.sums.computed",
        summary: `k = ${draft.payload.boundary}: left=${draft.payload.leftSum}, right=${draft.payload.rightSum}.`,
      }
    case "partition.difference.computed":
      return {
        key: "partition.difference.computed",
        summary: `D(${draft.payload.boundary}) = |${draft.payload.leftSum} - ${draft.payload.rightSum}| = ${draft.payload.difference}.`,
      }
    case "partition.best.updated":
      return {
        key: "partition.best.updated",
        summary: `Best partition diff = ${draft.payload.bestDifference} at boundaries [${draft.payload.bestBoundaries.join(", ")}].`,
      }
    case "product.prefix.updated":
      return {
        key: "product.prefix.updated",
        summary: `Pass 1 [${draft.payload.index}]: L[${draft.payload.index}] = ${draft.payload.writtenPrefix}, prefix -> ${draft.payload.nextPrefixAcc}.`,
      }
    case "product.suffix.updated":
      return {
        key: "product.suffix.updated",
        summary: `Pass 2 [${draft.payload.index}]: ${draft.payload.strategy === "two-buffer" ? `R[${draft.payload.index}] = ${draft.payload.writtenSuffix}` : `B[${draft.payload.index}] *= ${draft.payload.writtenSuffix}`}, suffix -> ${draft.payload.nextSuffixAcc}.`,
      }
    case "product.output.combined":
      return {
        key: "product.output.combined",
        summary: `Combine [${draft.payload.index}]: ${draft.payload.prefixValue} * ${draft.payload.suffixValue} = ${draft.payload.outputValue}.`,
      }
    case "suffix.result":
      return {
        key: "suffix.result",
        summary: `Completed Suffix Sum (${draft.payload.summary.mode}, ${draft.payload.summary.representation}).`,
      }
    case "difference.initialized":
      return {
        key: "difference.initialized",
        summary: `Initialized Difference Array (${draft.payload.mode}, ${draft.payload.representation}).`,
      }
    case "difference.construction.started":
      return {
        key: "difference.construction.started",
        summary: `Started ${draft.payload.representation} difference construction (n = ${draft.payload.length}).`,
      }
    case "difference.operand.read":
      return {
        key: "difference.operand.read",
        summary: `Read operands [${draft.payload.readIndices.join(", ")}] for D[${draft.payload.targetIndex}].`,
      }
    case "difference.value.computed":
      return {
        key: "difference.value.computed",
        summary: draft.payload.formula,
      }
    case "difference.construction.completed":
      return {
        key: "difference.construction.completed",
        summary: `Constructed ${draft.payload.representation} difference array [${draft.payload.difference.join(", ")}].`,
      }
    case "difference.update.started":
      return {
        key: "difference.update.started",
        summary: `Started update [${draft.payload.left}, ${draft.payload.right}] (${draft.payload.delta >= 0 ? "+" : ""}${draft.payload.delta}).`,
      }
    case "difference.boundary.read":
      return {
        key: "difference.boundary.read",
        summary: `Read ${draft.payload.role} boundary D[${draft.payload.index}] = ${draft.payload.value}.`,
      }
    case "difference.boundary.updated":
      return {
        key: "difference.boundary.updated",
        summary: draft.payload.formula,
      }
    case "difference.output.invalidated":
      return {
        key: "difference.output.invalidated",
        summary: draft.payload.reason,
      }
    case "difference.update.completed":
      return {
        key: "difference.update.completed",
        summary: `Committed update ${draft.payload.entry.updateId} (${draft.payload.entry.boundaryWrites} boundary write(s)).`,
      }
    case "difference.update.rejected":
      return {
        key: "difference.update.rejected",
        summary: draft.payload.entry.reason ?? "Rejected invalid range update.",
      }
    case "difference.reconstruction.started":
      return {
        key: "difference.reconstruction.started",
        summary: `Started prefix reconstruction for n = ${draft.payload.logicalLength}.`,
      }
    case "difference.accumulator.updated":
      return {
        key: "difference.accumulator.updated",
        summary: `Running[${draft.payload.index}] = ${draft.payload.prevRunningSum} + (${draft.payload.diffValue}) = ${draft.payload.nextRunningSum}.`,
      }
    case "difference.output.written":
      return {
        key: "difference.output.written",
        summary: `Output[${draft.payload.index}] = ${draft.payload.value}.`,
      }
    case "difference.reconstruction.completed":
      return {
        key: "difference.reconstruction.completed",
        summary: `Reconstructed output [${draft.payload.output.join(", ")}].`,
      }
    case "matrix.difference.computed":
      return {
        key: "matrix.difference.computed",
        summary: draft.payload.operand.formula,
      }
    case "matrix.rectangle.started":
      return {
        key: "matrix.rectangle.started",
        summary: `Started rectangle (${draft.payload.rectangle.r1},${draft.payload.rectangle.c1})..(${draft.payload.rectangle.r2},${draft.payload.rectangle.c2}) (${draft.payload.rectangle.delta >= 0 ? "+" : ""}${draft.payload.rectangle.delta}).`,
      }
    case "matrix.corner.updated":
      return {
        key: "matrix.corner.updated",
        summary: `${draft.payload.corner.label}: ${draft.payload.corner.before} -> ${draft.payload.corner.after}.`,
      }
    case "difference.matrix.rectangle.completed":
      return {
        key: "difference.matrix.rectangle.completed",
        summary: `Committed 4-corner rectangle update affecting ${draft.payload.historyEntry.affectedCells} cells.`,
      }
    case "matrix.reconstruction.cell-computed":
      return {
        key: "matrix.reconstruction.cell-computed",
        summary: draft.payload.operand.formula,
      }
    case "difference.result":
      return {
        key: "difference.result",
        summary: draft.payload.summaryDetail,
      }
    case "tp.initialized":
    case "tp.preprocessed":
    case "tp.pointers.moved":
    case "tp.pair.compared":
    case "tp.match.recorded":
    case "tp.array.written":
    case "tp.cycle.stepped":
    case "tp.result":
      return {
        key: draft.type,
        summary: draft.payload.detail?.detail ?? `Executed ${draft.type}`,
      }
    case "sw.initialized":
    case "sw.window.updated":
    case "sw.result":
      return {
        key: draft.type,
        summary: draft.payload.detail?.detail ?? `Executed ${draft.type}`,
      }
    case "kadane.initialized":
    case "kadane.step":
    case "kadane.result":
      return {
        key: draft.type,
        summary: draft.payload.detail?.detail ?? `Executed ${draft.type}`,
      }
    case "dnf.initialized":
    case "dnf.step":
    case "dnf.result":
      return {
        key: draft.type,
        summary: draft.payload.detail?.detail ?? `Executed ${draft.type}`,
      }
    case "linkedList.initialized":
    case "linkedList.traversalStarted":
    case "linkedList.nodeVisited":
    case "linkedList.nodeValueRead":
    case "linkedList.nodeCompared":
    case "linkedList.nodeMatched":
    case "linkedList.aggregateUpdated":
    case "linkedList.referenceRead":
    case "linkedList.pointerMoved":
    case "linkedList.traversalNullReached":
    case "linkedList.traversalStartReached":
    case "linkedList.traversalLimitReached":
    case "linkedList.traversalCompleted":
    case "linkedList.mutationInitialized":
    case "linkedList.nodeAllocated":
    case "linkedList.nodeInitialized":
    case "linkedList.nodeDetached":
    case "linkedList.nodeReleased":
    case "linkedList.referenceWritten":
    case "linkedList.temporaryReferenceSaved":
    case "linkedList.reciprocalReferenceUpdated":
    case "linkedList.headUpdated":
    case "linkedList.tailUpdated":
    case "linkedList.sizeUpdated":
    case "linkedList.phaseChanged":
    case "linkedList.mutationCompleted":
    case "linkedList.mutationFailed":
    case "linkedList.pointerInitialized":
    case "linkedList.nullChecked":
    case "linkedList.pointerIdentityCompared":
    case "linkedList.middleIdentified":
    case "linkedList.cycleDetected":
    case "linkedList.cycleEntryIdentified":
    case "linkedList.cycleLengthUpdated":
    case "linkedList.cyclePredecessorIdentified":
    case "linkedList.cycleEdgeRemoved":
    case "linkedList.visitedMapEntryAdded":
    case "linkedList.topologyValidated":
    case "linkedList.multiListInitialized":
    case "linkedList.rootUpdated":
    case "linkedList.nodeSelected":
    case "linkedList.mergePrefixExtended":
    case "linkedList.mergeSuffixAttached":
    case "linkedList.gapUpdated":
    case "linkedList.pointerSwitchedHead":
    case "linkedList.intersectionIdentified":
    case "linkedList.visitedSetEntryAdded":
      return {
        key: draft.type,
        summary: draft.payload.detail.detail,
        detail: draft.payload.detail.formula,
      }
    case "checkpoint.created":
      return {
        key: "checkpoint.created",
        summary: `Semantic checkpoint: ${draft.payload.reason}.`,
      }
  }
}

function formatCompactValue(value: unknown): string {
  if (value === null) return "null"
  if (Array.isArray(value)) return `[${value.length} items]`
  if (typeof value === "object") return "{…}"
  return String(value)
}
