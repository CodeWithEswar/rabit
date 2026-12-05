import type { MetricKey } from "../../core/contracts"

export type NodeId = string

export type LinkedListKind =
  | "singly"
  | "doubly"
  | "circular-singly"
  | "circular-doubly"

export interface LinkedListNode {
  id: NodeId
  value: number
  next: NodeId | null
  prev?: NodeId | null
  simulatedAddress: number
}

export interface LinkedListAllocationEntry {
  nodeId: NodeId
  simulatedAddress: number
  bytesAllocated: number
  orderAllocated: number
}

export interface LinkedListAllocationMetadata {
  seed: number
  illustrative: true
  allocationCount: number
  addressSpaceStart: number
  alignmentBytes: number
  entries: LinkedListAllocationEntry[]
  disclaimer: string
}

export interface LinkedListState {
  kind: LinkedListKind
  head: NodeId | null
  tail: NodeId | null
  nodes: Record<NodeId, LinkedListNode>
  size: number
  allocationMetadata?: LinkedListAllocationMetadata
}

export interface LinkedListMemoryLayoutModel {
  kind: LinkedListKind
  valueBytes: number
  referenceBytes: number
  alignmentBytes: number
  paddingBytes: number
  referenceFieldCount: 1 | 2
  bytesPerNode: number
  allocatedNodeCount: number
  totalNodeStorageBytes: number
  valueStorageBytes: number
  referenceStorageBytes: number
  paddingStorageBytes: number
  illustrative: true
  formula: string
  disclaimer: string
}

export type LinkedListValidationErrorCode =
  | "INVALID_KIND"
  | "INVALID_SIZE_BOUNDS"
  | "INVALID_VALUE"
  | "NON_INTEGER_VALUE"
  | "DUPLICATE_NODE_ID"
  | "INVALID_NODE_ID"
  | "INVALID_HEAD"
  | "INVALID_TAIL"
  | "DANGLING_REFERENCE"
  | "UNSUPPORTED_PREV_REFERENCE"
  | "UNEXPECTED_CYCLE"
  | "UNEXPECTED_NULL"
  | "BROKEN_RECIPROCAL_REFERENCE"
  | "INVALID_TAIL_NEXT"
  | "INVALID_HEAD_PREV"
  | "INCONSISTENT_SIZE"
  | "UNREACHABLE_NODE"
  | "DISCONNECTED_CYCLE"
  | "UNSUPPORTED_TOPOLOGY"
  | "INVALID_CYCLE_ENTRY"

export type LinkedListTopologyStructure =
  | "empty"
  | "linear"
  | "circular"
  | "lasso"

export type LinkedListTopologyPolicy =
  | "linear-only"
  | "allow-cyclic-forward"
  | "cycle-removal"

export type LinkedListValidationResult =
  | {
      ok: true
      orderedIds: NodeId[]
      validationTimeComplexity: string
      validationSpaceComplexity: string
    }
  | {
      ok: false
      code: LinkedListValidationErrorCode
      message: string
      failingNodeId?: NodeId
      unreachableNodeIds?: NodeId[]
      validationTimeComplexity: string
      validationSpaceComplexity: string
    }

export type LinkedListPointerName =
  | "HEAD"
  | "TAIL"
  | "CURRENT"
  | "PREVIOUS"
  | "NEXT"
  | "SLOW"
  | "FAST"
  | "SEEKER"
  | "MEETING"
  | "ENTRY"
  | "PREDECESSOR"
  | "MIDDLE"
  | "TEMP"
  | (string & {})

export interface LinkedListPointerState {
  name: LinkedListPointerName
  targetNodeId: NodeId | null
  role: "head" | "tail" | "current" | "previous" | "next" | "auxiliary"
}

export interface LinkedListActiveReference {
  fromNodeId: NodeId
  field: "next" | "prev"
  toNodeId: NodeId | null
  highlightedAtStep: number
  change?: "read" | "create" | "rewire" | "remove"
  previousTargetId?: NodeId | null
}

export type LinkedListNodeVisualStatus =
  | "default"
  | "current"
  | "visited"
  | "reading-ref"
  | "matched"
  | "allocated"
  | "detached"
  | "released"
  | "reversed"
  | "slow"
  | "fast"
  | "meeting"
  | "cycle-entry"
  | "cycle-closing"
  | "middle"
  | "visited-map"
  | "selected-a"
  | "selected-b"
  | "shared"
  | "intersection"
  | "unreachable"
  | "error"

export type LinkedListTraversalDirection = "forward" | "backward"

export type LinkedListTraversalOperation =
  | "visit"
  | "sum"
  | "count"
  | "min"
  | "max"
  | "average"
  | "frequency"
  | "first-occurrence"
  | "bounded"

export interface LinkedListSearchResult {
  nodeId: NodeId
  value: number
  visitIndex: number
}

export type LinkedListAccumulator =
  | { operation: "visit"; visitedValues: number[] }
  | { operation: "bounded"; limit: number; visitedValues: number[] }
  | { operation: "sum"; sum: number; additions: number }
  | { operation: "count"; count: number }
  | {
      operation: "min"
      minimum: number | null
      minimumNodeId: NodeId | null
      candidateCount: number
    }
  | {
      operation: "max"
      maximum: number | null
      maximumNodeId: NodeId | null
      candidateCount: number
    }
  | {
      operation: "average"
      sum: number
      count: number
      average: number | null
      additions: number
      divided: boolean
    }
  | {
      operation: "frequency"
      target: number
      frequency: number
      matchingNodeIds: NodeId[]
    }
  | {
      operation: "first-occurrence"
      target: number
      found: boolean
      match: LinkedListSearchResult | null
    }

export type LinkedListResult =
  | {
      operation: "visit"
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "null" | "start-returned" | "empty"
    }
  | {
      operation: "bounded"
      visitLimit: number
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "visit-limit" | "null" | "start-returned" | "empty"
    }
  | {
      operation: "sum"
      sum: number
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "null" | "start-returned" | "empty"
    }
  | {
      operation: "count"
      count: number
      visitedCount: number
      visitedNodeIds: NodeId[]
      terminationReason: "null" | "start-returned" | "empty"
    }
  | {
      operation: "min"
      minimum: number | null
      minimumNodeId: NodeId | null
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "null" | "start-returned" | "empty"
    }
  | {
      operation: "max"
      maximum: number | null
      maximumNodeId: NodeId | null
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "null" | "start-returned" | "empty"
    }
  | {
      operation: "average"
      average: number | null
      sum: number
      count: number
      numerator: number
      denominator: number
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "null" | "start-returned" | "empty"
    }
  | {
      operation: "frequency"
      target: number
      frequency: number
      matchingNodeIds: NodeId[]
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "null" | "start-returned" | "empty"
    }
  | {
      operation: "first-occurrence"
      target: number
      match: LinkedListSearchResult | null
      visitedCount: number
      visitedNodeIds: NodeId[]
      visitedValues: number[]
      terminationReason: "matched" | "null" | "start-returned" | "empty"
    }

export interface LinkedListOperationDetails {
  label: string
  formula?: string
  detail: string
  previousValue?: string
  currentValue?: string
  nextValue?: string
}

export type LinkedListInsertionMode =
  | "head"
  | "tail"
  | "index"
  | "before-node"
  | "after-node"
  | "before-value"
  | "after-value"
  | "sorted"

export type LinkedListDeletionMode =
  | "head"
  | "tail"
  | "index"
  | "selected-node"
  | "first-value"
  | "all-values"

export type LinkedListReversalMode =
  | "iterative-singly"
  | "recursive-singly"
  | "iterative-doubly"
  | "circular-singly"
  | "circular-doubly"
  | "sublist"

export type FindMiddleNodePolicy = "first" | "second"
export type FindMiddleNodeStrategy = "fast-slow" | "two-pass"
export type CycleDetectionStrategy = "floyd" | "visited-map"
export type CycleDetectionAnalysisMode =
  | "detect-only"
  | "detect-and-entry"
  | "complete"
export type MergeStrategy = "iterative" | "recursive" | "copy"
export type RemoveNthStrategy = "one-pass" | "two-pass"
export type IntersectionStrategy =
  | "pointer-switching"
  | "length-alignment"
  | "hash-set"
export type NodeProvenance = "A" | "B" | "SHARED" | "COPY"

export interface ListRoot {
  id: string
  label: string
  head: NodeId | null
  tail: NodeId | null
  size: number
}

export interface MultiListState {
  nodes: Record<NodeId, LinkedListNode>
  roots: Record<string, ListRoot>
  version: number
}

export type LinkedListOperationMode =
  | LinkedListTraversalOperation
  | LinkedListInsertionMode
  | LinkedListDeletionMode
  | LinkedListReversalMode
  | FindMiddleNodeStrategy
  | CycleDetectionStrategy
  | "remove-cycle"
  | MergeStrategy
  | RemoveNthStrategy
  | IntersectionStrategy

export interface LinkedListReleasedNodeRecord {
  id: NodeId
  value: number
  simulatedAddress: number
  releasedAtStep: number
}

export interface LinkedListInsertionResult {
  operationKind: "insertion"
  mode: LinkedListInsertionMode
  insertedNode: {
    id: NodeId
    value: number
    simulatedAddress: number
  } | null
  insertedAtPosition: number | null
  finalValues: number[]
  finalOrderedNodeIds: NodeId[]
  finalHead: NodeId | null
  finalTail: NodeId | null
  finalSize: number
  status: "inserted" | "rejected"
  failureReason?: string
}

export interface LinkedListDeletionResult {
  operationKind: "deletion"
  mode: LinkedListDeletionMode
  removedCount: number
  removedNodes: Array<{
    id: NodeId
    value: number
    simulatedAddress: number
  }>
  finalValues: number[]
  finalOrderedNodeIds: NodeId[]
  finalHead: NodeId | null
  finalTail: NodeId | null
  finalSize: number
  status: "deleted" | "empty" | "not-found" | "rejected"
  failureReason?: string
}

export interface LinkedListReversalResult {
  operationKind: "reversal"
  mode: LinkedListReversalMode
  reversedCount: number
  sublistRange?: { start: number; end: number }
  finalValues: number[]
  finalOrderedNodeIds: NodeId[]
  finalHead: NodeId | null
  finalTail: NodeId | null
  finalSize: number
  status: "reversed" | "noop" | "rejected"
  failureReason?: string
}

export interface MiddleNodeResult {
  nodeId: string
  value: number
  index: number
  policy: "first" | "second"
}

export interface LinkedListMiddleNodeResult {
  operationKind: "find-middle-node"
  strategy: FindMiddleNodeStrategy
  policy: FindMiddleNodePolicy
  middle: MiddleNodeResult | null
  status: "found" | "empty" | "rejected"
  failureReason?: string
}

export type CycleDetectionSummary =
  | {
      hasCycle: false
    }
  | {
      hasCycle: true
      meetingNodeId: string | null
      entryNodeId: string | null
      cycleLength: number | null
      prefixLength: number | null
    }

export type LinkedListCycleDetectionResult =
  | {
      operationKind: "cycle-detection"
      strategy: CycleDetectionStrategy
      analysisMode: CycleDetectionAnalysisMode
      hasCycle: false
      status: "acyclic" | "rejected"
      failureReason?: string
    }
  | {
      operationKind: "cycle-detection"
      strategy: CycleDetectionStrategy
      analysisMode: CycleDetectionAnalysisMode
      hasCycle: true
      meetingNodeId: NodeId | null
      entryNodeId: NodeId | null
      cycleLength: number | null
      prefixLength: number | null
      status: "cyclic"
    }

export type CycleRemovalSummary =
  | {
      removed: false
      reason: "no-cycle"
    }
  | {
      removed: true
      entryNodeId: string
      removedEdgeFrom: string
      removedEdgeTo: string
      finalHead: string
      finalTail: string
      finalSize: number
    }

export type LinkedListCycleRemovalResult =
  | {
      operationKind: "cycle-removal"
      removed: false
      reason: "no-cycle" | "rejected"
      intentionalCircular?: boolean
      confirmationRequired?: boolean
      finalValues: number[]
      finalOrderedNodeIds: NodeId[]
      finalHead: NodeId | null
      finalTail: NodeId | null
      finalSize: number
      status: "noop" | "rejected"
      failureReason?: string
    }
  | {
      operationKind: "cycle-removal"
      removed: true
      entryNodeId: NodeId
      removedEdgeFrom: NodeId
      removedEdgeTo: NodeId
      intentionalCircular: boolean
      finalValues: number[]
      finalOrderedNodeIds: NodeId[]
      finalHead: NodeId
      finalTail: NodeId
      finalSize: number
      status: "removed"
    }

export type LinkedListMergeResult =
  | {
      operationKind: "merge-sorted-linked-lists"
      strategy: MergeStrategy
      head: NodeId | null
      tail: NodeId | null
      size: number
      reusedNodeCount: number
      allocatedNodeCount: number
      finalValues: number[]
      finalOrderedNodeIds: NodeId[]
      status: "merged"
    }
  | {
      operationKind: "merge-sorted-linked-lists"
      strategy: MergeStrategy
      head: NodeId | null
      tail: NodeId | null
      size: number
      reusedNodeCount: 0
      allocatedNodeCount: 0
      finalValues: number[]
      finalOrderedNodeIds: NodeId[]
      status: "rejected"
      failureReason: string
    }

export type LinkedListRemoveNthResult =
  | {
      operationKind: "remove-nth-node-from-end"
      strategy: RemoveNthStrategy
      requestedN: number
      removedIndex: number
      removedNodeId: NodeId
      removedValue: number
      removedSimulatedAddress: number
      finalHead: NodeId | null
      finalTail: NodeId | null
      finalSize: number
      finalValues: number[]
      finalOrderedNodeIds: NodeId[]
      status: "removed"
    }
  | {
      operationKind: "remove-nth-node-from-end"
      strategy: RemoveNthStrategy
      requestedN: number
      removedIndex: null
      removedNodeId: null
      removedValue: null
      finalHead: NodeId | null
      finalTail: NodeId | null
      finalSize: number
      finalValues: number[]
      finalOrderedNodeIds: NodeId[]
      status: "rejected"
      failureReason: string
    }

export type LinkedListIntersectionResult =
  | {
      operationKind: "intersection-of-linked-lists"
      strategy: IntersectionStrategy
      intersects: false
      status: "disjoint" | "rejected"
      failureReason?: string
    }
  | {
      operationKind: "intersection-of-linked-lists"
      strategy: IntersectionStrategy
      intersects: true
      nodeId: NodeId
      value: number
      simulatedAddress: number
      status: "intersecting"
    }

export type LinkedListAnyResult =
  | LinkedListResult
  | LinkedListInsertionResult
  | LinkedListDeletionResult
  | LinkedListReversalResult
  | LinkedListMiddleNodeResult
  | LinkedListCycleDetectionResult
  | LinkedListCycleRemovalResult
  | LinkedListMergeResult
  | LinkedListRemoveNthResult
  | LinkedListIntersectionResult

export interface LinkedListPointerTimelineRow {
  stepIndex: number
  phase: string
  iteration: number
  primaryPointerLabel: string
  primaryNodeId: NodeId | null
  secondaryPointerLabel: string
  secondaryNodeId: NodeId | null
  equal?: boolean
  lengthCounter?: number
  note: string
}

export interface LinkedListMathState {
  slowDistance: number
  fastDistance: number
  relativeDistance: number
  completedIterations: number
  discoveredPrefixLength: number | null
  discoveredCycleLength: number | null
  meetingIteration: number | null
  meetingOffset: number | null
  entryDiscoverySteps: number
  middleIndex: number | null
  targetIndex: number | null
  measuredCount: number | null
  policy?: FindMiddleNodePolicy
}

export interface LinkedListVisitedMapEntry {
  nodeId: NodeId
  value: number
  index: number
}

export interface LinkedListHistoryRow {
  stepIndex: number
  visitIndex: number | null
  nodeId: NodeId | null
  value: number | null
  referenceField?: "next" | "prev" | null
  nextTargetId?: NodeId | null
  operation: string
  accumulatorSummary: string
  explanation: string
}

export interface LinkedListVisualizationState {
  algorithmKind:
    | "traversal"
    | "insertion"
    | "deletion"
    | "reversal"
    | "find-middle-node"
    | "cycle-detection"
    | "cycle-removal"
    | "merge-sorted-linked-lists"
    | "remove-nth-node-from-end"
    | "intersection-of-linked-lists"
  list: LinkedListState
  multiList?: MultiListState | null
  provenanceByNodeId?: Record<NodeId, NodeProvenance>
  copiedSourceByNodeId?: Record<NodeId, NodeId>
  mergedOrderIds?: NodeId[]
  intersectionNodeId?: NodeId | null
  fixedGap?: {
    requestedN: number
    slowIndex: number | null
    fastIndex: number | null
    currentGap: number | null
    targetIndex: number | null
    targetNodeId: NodeId | null
    phase: string
  } | null
  visitedSetIds?: NodeId[]
  headSwitchEvents?: {
    pointerName: string
    toRootId: string
    toHeadId: NodeId | null
    stepIndex: number
  }[]
  topologyStructure?: LinkedListTopologyStructure
  cycleClosingNodeId?: NodeId | null
  intentionalCircular?: boolean
  initialValues: number[]
  initialOrderedNodeIds: NodeId[]
  direction: LinkedListTraversalDirection
  operation: LinkedListOperationMode
  middlePolicy?: FindMiddleNodePolicy
  analysisMode?: CycleDetectionAnalysisMode
  target?: number
  visitLimit?: number
  selectedNodeId?: NodeId | null
  insertValue?: number
  insertIndex?: number
  deleteIndex?: number
  sublistStart?: number
  sublistEnd?: number
  /** Logical visitation path determined strictly by following pointers from start. */
  orderedNodeIds: NodeId[]
  currentNodeId: NodeId | null
  startNodeId: NodeId | null
  /** Pointer tracking for fast/slow, cycle seeker/meeting/entry, and middle discovery. */
  slowNodeId?: NodeId | null
  fastNodeId?: NodeId | null
  seekerNodeId?: NodeId | null
  meetingNodeId?: NodeId | null
  entryNodeId?: NodeId | null
  discoveredPredecessorId?: NodeId | null
  middleNodeId?: NodeId | null
  removedEdgeFromId?: NodeId | null
  removedEdgeToId?: NodeId | null
  pointerTrails?: Record<string, NodeId[]>
  visitedMapEntries?: LinkedListVisitedMapEntry[]
  pointerTimeline?: LinkedListPointerTimelineRow[]
  mathState?: LinkedListMathState
  /** Pointers explicitly present in the current execution state. */
  pointers: Record<string, LinkedListPointerState>
  visitedNodeIds: NodeId[]
  visitedOrderByNodeId: Record<NodeId, number>
  matchedNodeIds: NodeId[]
  reversedNodeIds: NodeId[]
  unreachableNodeIds: NodeId[]
  errorNodeIds: NodeId[]
  /** Unconnected newly allocated nodes before wiring. */
  allocatedNodes: Record<NodeId, LinkedListNode>
  /** Detached nodes pending simulated release. */
  detachedNodes: Record<NodeId, LinkedListNode>
  /** Simulated release history after nodes leave active structure. */
  releasedNodes: LinkedListReleasedNodeRecord[]
  activeReference: LinkedListActiveReference | null
  phaseLabel: string | null
  cycleCompleted: boolean
  nullReached: boolean
  limitReached: boolean
  accumulator: LinkedListAccumulator
  result: LinkedListAnyResult | null
  memoryModel: LinkedListMemoryLayoutModel
  validation: LinkedListValidationResult
  operationMetrics: Partial<Record<MetricKey, number>>
  lastOperationDetails: LinkedListOperationDetails | null
  history: LinkedListHistoryRow[]
}
