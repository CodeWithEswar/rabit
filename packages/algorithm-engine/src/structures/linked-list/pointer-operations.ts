import type { ExecutionContextInterface, MetricKey } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  LinkedListNode,
  LinkedListOperationDetails,
  LinkedListPointerName,
  LinkedListState,
  NodeId,
} from "./types"

export interface PointerStepReadResult {
  node: LinkedListNode | null
  nextId: NodeId | null
}

/**
 * Emits a pointer initialization semantic event without fabricating future knowledge.
 */
export function* emitPointerInitialized(
  context: ExecutionContextInterface<ExecutionEvent>,
  options: {
    pointerName: LinkedListPointerName
    role: "head" | "tail" | "current" | "previous" | "next" | "auxiliary"
    targetNodeId: NodeId | null
    locationKey: string
    detail: LinkedListOperationDetails
    resetTrails?: boolean
  },
): Generator<ExecutionEvent, void, void> {
  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: options.locationKey,
    metricDeltas: { pointerAssignments: 1 },
    payload: {
      pointerName: options.pointerName,
      role: options.role,
      targetNodeId: options.targetNodeId,
      resetTrails: options.resetTrails,
      detail: options.detail,
    },
  })
}

/**
 * Emits an explicit null-check event separated from pointer assignments and reference reads.
 */
export function* emitNullCheck(
  context: ExecutionContextInterface<ExecutionEvent>,
  options: {
    pointerName: string
    targetNodeId: NodeId | null
    locationKey: string
    detail: LinkedListOperationDetails
  },
): Generator<ExecutionEvent, void, void> {
  yield context.record({
    type: "linkedList.nullChecked",
    locationKey: options.locationKey,
    metricDeltas: { nullChecks: 1, loopEvaluations: 1 },
    payload: {
      pointerName: options.pointerName,
      targetNodeId: options.targetNodeId,
      isNull: options.targetNodeId === null,
      detail: options.detail,
    },
  })
}

/**
 * Dereferences node.next from normalized node storage while emitting a canonical referenceRead event.
 */
export function* readNodeNextReference(
  context: ExecutionContextInterface<ExecutionEvent>,
  listState: LinkedListState,
  fromNodeId: NodeId,
  locationKey: string,
  pointerLabel: string,
): Generator<ExecutionEvent, PointerStepReadResult, void> {
  const node = listState.nodes[fromNodeId] ?? null
  if (!node) {
    throw new Error(`[DANGLING_REFERENCE] Missing node identity "${fromNodeId}".`)
  }
  const nextId = node.next
  yield context.record({
    type: "linkedList.referenceRead",
    locationKey,
    metricDeltas: {
      nextReferenceReads: 1,
      referenceReads: 1,
    },
    payload: {
      fromNodeId,
      field: "next",
      toNodeId: nextId,
      detail: {
        label: `Read ${fromNodeId}.next (${pointerLabel})`,
        detail: `${pointerLabel} reads ${fromNodeId}.next -> ${nextId ?? "null"}.`,
        formula: `${fromNodeId}.next = ${nextId ?? "null"}`,
        previousValue: fromNodeId,
        nextValue: nextId ?? "null",
      },
    },
  })
  return { node, nextId }
}

/**
 * Emits pointer advancement along 1 or 2 references with exact metric deltas.
 */
export function* emitPointerMove(
  context: ExecutionContextInterface<ExecutionEvent>,
  options: {
    pointerName: LinkedListPointerName
    pointerRole: "current" | "previous" | "next" | "auxiliary"
    fromNodeId: NodeId | null
    toNodeId: NodeId | null
    viaNodeId?: NodeId | null
    stepSize?: 1 | 2
    locationKey: string
    extraMetrics?: Partial<Record<MetricKey, number>>
    detail: LinkedListOperationDetails
  },
): Generator<ExecutionEvent, void, void> {
  const stepSize = options.stepSize ?? 1
  const deltas: Partial<Record<MetricKey, number>> = {
    pointerAssignments: 1,
    pointerMovements: 1,
    pointerAdvances: 1,
    ...options.extraMetrics,
  }
  if (options.pointerName === "SLOW") {
    deltas.slowPointerMoves = (deltas.slowPointerMoves ?? 0) + 1
  } else if (options.pointerName === "FAST") {
    deltas.fastPointerMoves = (deltas.fastPointerMoves ?? 0) + 1
  }

  yield context.record({
    type: "linkedList.pointerMoved",
    locationKey: options.locationKey,
    metricDeltas: deltas,
    payload: {
      pointerName: options.pointerName,
      pointerRole: options.pointerRole,
      fromNodeId: options.fromNodeId,
      toNodeId: options.toNodeId,
      viaNodeId: options.viaNodeId,
      stepSize,
      detail: options.detail,
    },
  })
}

/**
 * Compares two pointers strictly by NodeId identity (never by node payload value).
 */
export function* emitPointerIdentityComparison(
  context: ExecutionContextInterface<ExecutionEvent>,
  options: {
    leftPointer: LinkedListPointerName
    rightPointer: LinkedListPointerName
    leftNodeId: NodeId | null
    rightNodeId: NodeId | null
    phase: "detection" | "entry-discovery" | "cycle-length" | "predecessor-discovery"
    iteration: number
    locationKey: string
    detail: LinkedListOperationDetails
  },
): Generator<ExecutionEvent, boolean, void> {
  const equal = options.leftNodeId !== null && options.leftNodeId === options.rightNodeId
  yield context.record({
    type: "linkedList.pointerIdentityCompared",
    locationKey: options.locationKey,
    metricDeltas: {
      pointerComparisons: 1,
      comparisons: 1,
      equalityComparisons: 1,
    },
    payload: {
      leftPointer: options.leftPointer,
      rightPointer: options.rightPointer,
      leftNodeId: options.leftNodeId,
      rightNodeId: options.rightNodeId,
      equal,
      phase: options.phase,
      iteration: options.iteration,
      detail: options.detail,
    },
  })
  return equal
}
