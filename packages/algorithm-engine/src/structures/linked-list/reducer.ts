import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import { computeIllustrativeLinkedListMemory } from "./allocator"
import { cloneLinkedListState, createLinkedListState } from "./factory"
import { validateLinkedListState } from "./invariants"
import {
  cloneMultiListState,
  createDisjointMultiListState,
  projectRootToLinkedListState,
} from "./multi-list"
import { createSharedSuffixMultiListState } from "./shared-topology"
import { createLinkedListTopology } from "./topology"
import { validateLinkedListWithPolicy } from "./validation"
import type {
  CycleDetectionAnalysisMode,
  FindMiddleNodePolicy,
  LinkedListAccumulator,
  LinkedListKind,
  LinkedListMathState,
  LinkedListNode,
  LinkedListOperationMode,
  LinkedListPointerState,
  LinkedListTopologyPolicy,
  LinkedListTraversalDirection,
  LinkedListTraversalOperation,
  LinkedListVisualizationState,
  MultiListState,
  NodeId,
  NodeProvenance,
} from "./types"

function createDefaultAccumulator(
  operation: LinkedListTraversalOperation,
  target?: number,
  visitLimit?: number,
): LinkedListAccumulator {
  switch (operation) {
    case "visit":
      return { operation: "visit", visitedValues: [] }
    case "bounded":
      return {
        operation: "bounded",
        limit: visitLimit ?? 128,
        visitedValues: [],
      }
    case "sum":
      return { operation: "sum", sum: 0, additions: 0 }
    case "count":
      return { operation: "count", count: 0 }
    case "min":
      return {
        operation: "min",
        minimum: null,
        minimumNodeId: null,
        candidateCount: 0,
      }
    case "max":
      return {
        operation: "max",
        maximum: null,
        maximumNodeId: null,
        candidateCount: 0,
      }
    case "average":
      return {
        operation: "average",
        sum: 0,
        count: 0,
        average: null,
        additions: 0,
        divided: false,
      }
    case "frequency":
      return {
        operation: "frequency",
        target: target ?? 7,
        frequency: 0,
        matchingNodeIds: [],
      }
    case "first-occurrence":
      return {
        operation: "first-occurrence",
        target: target ?? 7,
        found: false,
        match: null,
      }
  }
}

export function createInitialLinkedListVisualizationState(options: {
  values: readonly number[]
  kind: LinkedListKind
  direction: LinkedListTraversalDirection
  operation: LinkedListTraversalOperation
  target?: number
  visitLimit?: number
  seed?: number
}): LinkedListVisualizationState {
  const { state: list, orderedNodeIds } = createLinkedListState({
    values: options.values,
    kind: options.kind,
    seed: options.seed,
  })
  const validation = validateLinkedListState(list)
  const pointers: Record<string, LinkedListPointerState> = {
    HEAD: {
      name: "HEAD",
      targetNodeId: list.head,
      role: "head",
    },
    TAIL: {
      name: "TAIL",
      targetNodeId: list.tail,
      role: "tail",
    },
  }

  return {
    algorithmKind: "traversal",
    list,
    initialValues: [...options.values],
    initialOrderedNodeIds: [...orderedNodeIds],
    direction: options.direction,
    operation: options.operation,
    target: options.target,
    visitLimit: options.visitLimit,
    orderedNodeIds:
      options.direction === "backward"
        ? [...orderedNodeIds].reverse()
        : orderedNodeIds,
    currentNodeId: null,
    startNodeId: options.direction === "backward" ? list.tail : list.head,
    pointers,
    visitedNodeIds: [],
    visitedOrderByNodeId: {},
    matchedNodeIds: [],
    reversedNodeIds: [],
    unreachableNodeIds: [],
    errorNodeIds: [],
    allocatedNodes: {},
    detachedNodes: {},
    releasedNodes: [],
    activeReference: null,
    phaseLabel: null,
    cycleCompleted: false,
    nullReached: false,
    limitReached: false,
    accumulator: createDefaultAccumulator(
      options.operation,
      options.target,
      options.visitLimit,
    ),
    result: null,
    memoryModel: computeIllustrativeLinkedListMemory(list.kind, list.size),
    validation,
    operationMetrics: {},
    lastOperationDetails: null,
    history: [],
  }
}

export function createInitialLinkedListMutationVisualizationState(options: {
  algorithmKind: "insertion" | "deletion" | "reversal"
  values: readonly number[]
  kind: LinkedListKind
  operation: LinkedListOperationMode
  selectedNodeId?: NodeId | null
  target?: number
  insertValue?: number
  insertIndex?: number
  deleteIndex?: number
  sublistStart?: number
  sublistEnd?: number
  seed?: number
}): LinkedListVisualizationState {
  const { state: list, orderedNodeIds } = createLinkedListState({
    values: options.values,
    kind: options.kind,
    seed: options.seed,
  })
  const validation = validateLinkedListState(list)
  const pointers: Record<string, LinkedListPointerState> = {
    HEAD: {
      name: "HEAD",
      targetNodeId: list.head,
      role: "head",
    },
    TAIL: {
      name: "TAIL",
      targetNodeId: list.tail,
      role: "tail",
    },
  }

  return {
    algorithmKind: options.algorithmKind,
    list,
    initialValues: [...options.values],
    initialOrderedNodeIds: [...orderedNodeIds],
    direction: "forward",
    operation: options.operation,
    target: options.target,
    selectedNodeId: options.selectedNodeId ?? null,
    insertValue: options.insertValue,
    insertIndex: options.insertIndex,
    deleteIndex: options.deleteIndex,
    sublistStart: options.sublistStart,
    sublistEnd: options.sublistEnd,
    orderedNodeIds,
    currentNodeId: null,
    startNodeId: list.head,
    pointers,
    visitedNodeIds: [],
    visitedOrderByNodeId: {},
    matchedNodeIds: [],
    reversedNodeIds: [],
    unreachableNodeIds: [],
    errorNodeIds: [],
    allocatedNodes: {},
    detachedNodes: {},
    releasedNodes: [],
    activeReference: null,
    phaseLabel: "Ready",
    cycleCompleted: false,
    nullReached: false,
    limitReached: false,
    accumulator: createDefaultAccumulator("visit"),
    result: null,
    memoryModel: computeIllustrativeLinkedListMemory(list.kind, list.size),
    validation,
    operationMetrics: {},
    lastOperationDetails: null,
    history: [],
  }
}

export function createDefaultLinkedListMathState(
  middlePolicy?: FindMiddleNodePolicy,
): LinkedListMathState {
  return {
    slowDistance: 0,
    fastDistance: 0,
    relativeDistance: 0,
    completedIterations: 0,
    discoveredPrefixLength: null,
    discoveredCycleLength: null,
    meetingIteration: null,
    meetingOffset: null,
    entryDiscoverySteps: 0,
    middleIndex: null,
    targetIndex: null,
    measuredCount: null,
    ...(middlePolicy ? { policy: middlePolicy } : {}),
  }
}

export function createInitialLinkedListPointerAnalysisState(options: {
  algorithmKind: "find-middle-node" | "cycle-detection" | "cycle-removal"
  values: readonly number[]
  kind: LinkedListKind
  operation: LinkedListOperationMode
  topologyPolicy: LinkedListTopologyPolicy
  cycleEnabled?: boolean
  cycleEntryIndex?: number | null
  middlePolicy?: FindMiddleNodePolicy
  analysisMode?: CycleDetectionAnalysisMode
  seed?: number
}): LinkedListVisualizationState {
  let topoOut: ReturnType<typeof createLinkedListTopology>
  try {
    topoOut = createLinkedListTopology({
      values: options.values,
      kind: options.kind,
      cycleEnabled: options.cycleEnabled,
      cycleEntryIndex: options.cycleEntryIndex,
      seed: options.seed,
    })
  } catch {
    topoOut = createLinkedListTopology({
      values: options.values,
      kind: options.kind,
      cycleEnabled: false,
      seed: options.seed,
    })
  }

  const list = topoOut.state
  const validation = validateLinkedListWithPolicy(list, options.topologyPolicy)
  const pointers: Record<string, LinkedListPointerState> = {
    HEAD: {
      name: "HEAD",
      targetNodeId: list.head,
      role: "head",
    },
    ...(list.tail
      ? {
          TAIL: {
            name: "TAIL",
            targetNodeId: list.tail,
            role: "tail" as const,
          },
        }
      : {}),
  }

  return {
    algorithmKind: options.algorithmKind,
    list,
    topologyStructure: topoOut.structure,
    cycleClosingNodeId: topoOut.closingNodeId,
    intentionalCircular: topoOut.structure === "circular",
    initialValues: [...options.values],
    initialOrderedNodeIds: [...topoOut.orderedNodeIds],
    direction: "forward",
    operation: options.operation,
    middlePolicy: options.middlePolicy,
    analysisMode: options.analysisMode,
    orderedNodeIds: topoOut.orderedNodeIds,
    currentNodeId: null,
    startNodeId: list.head,
    slowNodeId: null,
    fastNodeId: null,
    seekerNodeId: null,
    meetingNodeId: null,
    entryNodeId: null,
    discoveredPredecessorId: null,
    middleNodeId: null,
    removedEdgeFromId: null,
    removedEdgeToId: null,
    pointerTrails: {},
    visitedMapEntries: [],
    pointerTimeline: [],
    mathState: createDefaultLinkedListMathState(options.middlePolicy),
    pointers,
    visitedNodeIds: [],
    visitedOrderByNodeId: {},
    matchedNodeIds: [],
    reversedNodeIds: [],
    unreachableNodeIds: [],
    errorNodeIds: [],
    allocatedNodes: {},
    detachedNodes: {},
    releasedNodes: [],
    activeReference: null,
    phaseLabel: "Ready",
    cycleCompleted: false,
    nullReached: false,
    limitReached: false,
    accumulator: createDefaultAccumulator("visit"),
    result: null,
    memoryModel: computeIllustrativeLinkedListMemory(list.kind, list.size),
    validation,
    operationMetrics: {},
    lastOperationDetails: null,
    history: [],
  }
}

export function createInitialLinkedListMultiListState(options: {
  algorithmKind:
    | "merge-sorted-linked-lists"
    | "remove-nth-node-from-end"
    | "intersection-of-linked-lists"
  operation: LinkedListOperationMode
  valuesA?: readonly number[]
  valuesB?: readonly number[]
  prefixA?: readonly number[]
  prefixB?: readonly number[]
  sharedSuffix?: readonly number[]
  requestedN?: number
  seed?: number
}): LinkedListVisualizationState {
  let multiList: MultiListState
  let provenanceByNodeId: Record<NodeId, NodeProvenance> = {}
  let primaryOrdered: NodeId[] = []
  let list: ReturnType<typeof createLinkedListState>["state"]

  if (options.algorithmKind === "remove-nth-node-from-end") {
    const vals = options.valuesA ?? []
    const built = createLinkedListState({
      values: vals,
      kind: "singly",
      seed: options.seed,
    })
    list = built.state
    primaryOrdered = built.orderedNodeIds
    for (const id of primaryOrdered) {
      provenanceByNodeId[id] = "A"
    }
    multiList = {
      nodes: { ...list.nodes },
      roots: {
        A: {
          id: "A",
          label: "List A",
          head: list.head,
          tail: list.tail,
          size: list.size,
        },
      },
      version: 1,
    }
  } else if (options.algorithmKind === "merge-sorted-linked-lists") {
    try {
      const built = createDisjointMultiListState({
        valuesA: options.valuesA ?? [],
        valuesB: options.valuesB ?? [],
        seed: options.seed,
      })
      multiList = built.multiList
      provenanceByNodeId = built.provenanceByNodeId
      primaryOrdered = [...built.orderedA, ...built.orderedB]
    } catch {
      multiList = { nodes: {}, roots: { A: { id: "A", label: "List A", head: null, tail: null, size: 0 }, B: { id: "B", label: "List B", head: null, tail: null, size: 0 } }, version: 1 }
    }
    list = projectRootToLinkedListState(multiList, "A")
    list.nodes = { ...multiList.nodes }
    list.size = Object.keys(multiList.nodes).length
  } else {
    try {
      const built = createSharedSuffixMultiListState({
        prefixA: options.prefixA ?? [],
        prefixB: options.prefixB ?? [],
        sharedSuffix: options.sharedSuffix ?? [],
        seed: options.seed,
      })
      multiList = built.multiList
      provenanceByNodeId = built.provenanceByNodeId
      primaryOrdered = [...built.orderedA]
    } catch {
      multiList = { nodes: {}, roots: { A: { id: "A", label: "List A", head: null, tail: null, size: 0 }, B: { id: "B", label: "List B", head: null, tail: null, size: 0 } }, version: 1 }
    }
    list = projectRootToLinkedListState(multiList, "A")
    list.nodes = { ...multiList.nodes }
    list.size = Object.keys(multiList.nodes).length
  }

  return {
    algorithmKind: options.algorithmKind,
    list,
    multiList,
    provenanceByNodeId,
    copiedSourceByNodeId: {},
    mergedOrderIds: [],
    intersectionNodeId: null,
    fixedGap:
      options.algorithmKind === "remove-nth-node-from-end"
        ? {
            requestedN: options.requestedN ?? 1,
            slowIndex: null,
            fastIndex: null,
            currentGap: null,
            targetIndex: null,
            targetNodeId: null,
            phase: "ready",
          }
        : null,
    visitedSetIds: [],
    headSwitchEvents: [],
    topologyStructure: list.size === 0 ? "empty" : "linear",
    cycleClosingNodeId: null,
    intentionalCircular: false,
    initialValues: [...(options.valuesA ?? options.prefixA ?? [])],
    initialOrderedNodeIds: [...primaryOrdered],
    direction: "forward",
    operation: options.operation,
    orderedNodeIds: primaryOrdered,
    currentNodeId: null,
    startNodeId: list.head,
    pointers: {
      ...(multiList.roots.A
        ? { HEAD_A: { name: "HEAD A", targetNodeId: multiList.roots.A.head, role: "head" as const } }
        : {}),
      ...(multiList.roots.B
        ? { HEAD_B: { name: "HEAD B", targetNodeId: multiList.roots.B.head, role: "head" as const } }
        : {}),
    },
    visitedNodeIds: [],
    visitedOrderByNodeId: {},
    matchedNodeIds: [],
    reversedNodeIds: [],
    unreachableNodeIds: [],
    errorNodeIds: [],
    allocatedNodes: {},
    detachedNodes: {},
    releasedNodes: [],
    activeReference: null,
    phaseLabel: "Ready",
    cycleCompleted: false,
    nullReached: false,
    limitReached: false,
    accumulator: { operation: "visit", visitedValues: [] },
    result: null,
    memoryModel: computeIllustrativeLinkedListMemory(
      "singly",
      Object.keys(multiList.nodes).length,
    ),
    validation: {
      ok: true,
      orderedIds: primaryOrdered,
      validationTimeComplexity: "Θ(n + 1)",
      validationSpaceComplexity: "Θ(1)",
    },
    operationMetrics: {},
    lastOperationDetails: null,
    history: [],
  }
}

function cloneNodeRecord(
  record: Record<NodeId, LinkedListNode>,
): Record<NodeId, LinkedListNode> {
  const cloned: Record<NodeId, LinkedListNode> = {}
  for (const [id, node] of Object.entries(record)) {
    cloned[id] = { ...node }
  }
  return cloned
}

function cloneAccumulator(acc: LinkedListAccumulator): LinkedListAccumulator {
  switch (acc.operation) {
    case "visit":
      return { ...acc, visitedValues: [...acc.visitedValues] }
    case "bounded":
      return { ...acc, visitedValues: [...acc.visitedValues] }
    case "frequency":
      return { ...acc, matchingNodeIds: [...acc.matchingNodeIds] }
    case "first-occurrence":
      return { ...acc, match: acc.match ? { ...acc.match } : null }
    default:
      return { ...acc }
  }
}

export function cloneLinkedListVisualizationState(
  state: LinkedListVisualizationState | null,
): LinkedListVisualizationState | null {
  if (!state) return null
  const pointers: Record<string, LinkedListPointerState> = {}
  for (const [key, ptr] of Object.entries(state.pointers)) {
    pointers[key] = { ...ptr }
  }
  const pointerTrails: Record<string, NodeId[]> = {}
  if (state.pointerTrails) {
    for (const [key, trail] of Object.entries(state.pointerTrails)) {
      pointerTrails[key] = [...trail]
    }
  }
  return {
    ...state,
    list: cloneLinkedListState(state.list),
    multiList: state.multiList ? cloneMultiListState(state.multiList) : state.multiList,
    provenanceByNodeId: state.provenanceByNodeId
      ? { ...state.provenanceByNodeId }
      : undefined,
    copiedSourceByNodeId: state.copiedSourceByNodeId
      ? { ...state.copiedSourceByNodeId }
      : undefined,
    mergedOrderIds: state.mergedOrderIds ? [...state.mergedOrderIds] : undefined,
    fixedGap: state.fixedGap ? { ...state.fixedGap } : state.fixedGap,
    visitedSetIds: state.visitedSetIds ? [...state.visitedSetIds] : undefined,
    headSwitchEvents: state.headSwitchEvents
      ? state.headSwitchEvents.map((e) => ({ ...e }))
      : undefined,
    initialValues: [...state.initialValues],
    initialOrderedNodeIds: [...state.initialOrderedNodeIds],
    orderedNodeIds: [...state.orderedNodeIds],
    pointerTrails,
    visitedMapEntries: state.visitedMapEntries
      ? state.visitedMapEntries.map((entry) => ({ ...entry }))
      : undefined,
    pointerTimeline: state.pointerTimeline
      ? state.pointerTimeline.map((row) => ({ ...row }))
      : undefined,
    mathState: state.mathState ? { ...state.mathState } : undefined,
    pointers,
    visitedNodeIds: [...state.visitedNodeIds],
    visitedOrderByNodeId: { ...state.visitedOrderByNodeId },
    matchedNodeIds: [...state.matchedNodeIds],
    reversedNodeIds: [...state.reversedNodeIds],
    unreachableNodeIds: [...state.unreachableNodeIds],
    errorNodeIds: [...state.errorNodeIds],
    allocatedNodes: cloneNodeRecord(state.allocatedNodes),
    detachedNodes: cloneNodeRecord(state.detachedNodes),
    releasedNodes: state.releasedNodes.map((r) => ({ ...r })),
    activeReference: state.activeReference ? { ...state.activeReference } : null,
    accumulator: cloneAccumulator(state.accumulator),
    result: state.result
      ? ({
          ...state.result,
          ...("visitedNodeIds" in state.result
            ? { visitedNodeIds: [...state.result.visitedNodeIds] }
            : {}),
          ...("visitedValues" in state.result
            ? { visitedValues: [...state.result.visitedValues] }
            : {}),
          ...("matchingNodeIds" in state.result
            ? { matchingNodeIds: [...state.result.matchingNodeIds] }
            : {}),
          ...("match" in state.result && state.result.match
            ? { match: { ...state.result.match } }
            : {}),
          ...("finalValues" in state.result
            ? { finalValues: [...state.result.finalValues] }
            : {}),
          ...("finalOrderedNodeIds" in state.result
            ? { finalOrderedNodeIds: [...state.result.finalOrderedNodeIds] }
            : {}),
          ...("removedNodes" in state.result
            ? { removedNodes: state.result.removedNodes.map((n) => ({ ...n })) }
            : {}),
          ...("insertedNode" in state.result && state.result.insertedNode
            ? { insertedNode: { ...state.result.insertedNode } }
            : {}),
        } as typeof state.result)
      : null,
    memoryModel: { ...state.memoryModel },
    validation: state.validation.ok
      ? {
          ...state.validation,
          orderedIds: [...state.validation.orderedIds],
        }
      : {
          ...state.validation,
          unreachableNodeIds: state.validation.unreachableNodeIds
            ? [...state.validation.unreachableNodeIds]
            : undefined,
        },
    operationMetrics: { ...state.operationMetrics },
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    history: state.history.map((row) => ({ ...row })),
  }
}

function summarizeAccumulator(acc: LinkedListAccumulator): string {
  switch (acc.operation) {
    case "visit":
      return `visited = [${acc.visitedValues.join(", ")}]`
    case "bounded":
      return `visited = ${acc.visitedValues.length} / k=${acc.limit}`
    case "sum":
      return `sum = ${acc.sum}`
    case "count":
      return `count = ${acc.count}`
    case "min":
      return acc.minimum === null
        ? "min = null"
        : `min = ${acc.minimum} (${acc.minimumNodeId})`
    case "max":
      return acc.maximum === null
        ? "max = null"
        : `max = ${acc.maximum} (${acc.maximumNodeId})`
    case "average":
      return acc.average !== null
        ? `avg = ${Number.isInteger(acc.average) ? acc.average : acc.average.toFixed(2)}`
        : acc.count > 0
          ? `${acc.sum} / ${acc.count}`
          : "avg = null"
    case "frequency":
      return `freq(${acc.target}) = ${acc.frequency}`
    case "first-occurrence":
      return acc.match
        ? `match = ${acc.match.nodeId} (#${acc.match.visitIndex})`
        : `searching(${acc.target})`
  }
}

export function reduceLinkedListEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  if (!next.linkedListState) {
    return false
  }
  const ll = next.linkedListState

  switch (event.type) {
    case "linkedList.initialized": {
      ll.list = cloneLinkedListState(event.payload.list)
      ll.direction = event.payload.direction
      ll.operation = event.payload.operation
      ll.target = event.payload.target
      ll.visitLimit = event.payload.visitLimit
      ll.orderedNodeIds = [...event.payload.orderedNodeIds]
      ll.startNodeId = event.payload.startNodeId
      ll.currentNodeId = null
      ll.visitedNodeIds = []
      ll.visitedOrderByNodeId = {}
      ll.matchedNodeIds = []
      ll.activeReference = null
      ll.cycleCompleted = false
      ll.nullReached = false
      ll.limitReached = false
      ll.memoryModel = computeIllustrativeLinkedListMemory(
        ll.list.kind,
        ll.list.size,
      )
      ll.validation = validateLinkedListState(ll.list)
      ll.pointers = {
        HEAD: { name: "HEAD", targetNodeId: ll.list.head, role: "head" },
        TAIL: { name: "TAIL", targetNodeId: ll.list.tail, role: "tail" },
      }
      ll.accumulator = cloneAccumulator(event.payload.accumulator)
      ll.lastOperationDetails = { ...event.payload.detail }
      next.currentNodeId = null
      next.visitedNodeIds = []
      return true
    }

    case "linkedList.traversalStarted": {
      ll.currentNodeId = event.payload.startNodeId
      ll.activeReference = null
      ll.pointers.CURRENT = {
        name: "CURRENT",
        targetNodeId: event.payload.startNodeId,
        role: "current",
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      next.currentNodeId = event.payload.startNodeId
      return true
    }

    case "linkedList.nodeVisited": {
      const { nodeId, value, visitIndex } = event.payload
      ll.currentNodeId = nodeId
      ll.activeReference = null
      if (!ll.visitedNodeIds.includes(nodeId)) {
        ll.visitedNodeIds.push(nodeId)
      }
      ll.visitedOrderByNodeId[nodeId] = visitIndex
      ll.pointers.CURRENT = {
        name: "CURRENT",
        targetNodeId: nodeId,
        role: "current",
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      next.currentNodeId = nodeId
      if (!next.visitedNodeIds.includes(nodeId)) {
        next.visitedNodeIds.push(nodeId)
      }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex,
        nodeId,
        value: event.payload.readsValue ? value : null,
        referenceField: null,
        nextTargetId: null,
        operation: ll.operation,
        accumulatorSummary: summarizeAccumulator(ll.accumulator),
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.nodeValueRead": {
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.nodeCompared": {
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.nodeMatched": {
      if (!ll.matchedNodeIds.includes(event.payload.nodeId)) {
        ll.matchedNodeIds.push(event.payload.nodeId)
      }
      ll.accumulator = cloneAccumulator(event.payload.accumulator)
      ll.lastOperationDetails = { ...event.payload.detail }
      if (ll.history.length > 0) {
        ll.history[ll.history.length - 1]!.accumulatorSummary =
          summarizeAccumulator(ll.accumulator)
      }
      return true
    }

    case "linkedList.aggregateUpdated": {
      ll.accumulator = cloneAccumulator(event.payload.accumulator)
      ll.lastOperationDetails = { ...event.payload.detail }
      if (ll.history.length > 0) {
        ll.history[ll.history.length - 1]!.accumulatorSummary =
          summarizeAccumulator(ll.accumulator)
      }
      return true
    }

    case "linkedList.referenceRead": {
      ll.activeReference = {
        fromNodeId: event.payload.fromNodeId,
        field: event.payload.field,
        toNodeId: event.payload.toNodeId,
        highlightedAtStep: event.stepIndex,
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      const lastRow = ll.history[ll.history.length - 1]
      if (lastRow && lastRow.nodeId === event.payload.fromNodeId) {
        lastRow.referenceField = event.payload.field
        lastRow.nextTargetId = event.payload.toNodeId
      }
      return true
    }

    case "linkedList.pointerMoved": {
      const { pointerName, toNodeId, viaNodeId, stepSize } = event.payload
      ll.pointers[pointerName] = {
        name: pointerName,
        targetNodeId: toNodeId,
        role:
          event.payload.pointerRole ??
          (pointerName === "HEAD"
            ? "head"
            : pointerName === "TAIL"
              ? "tail"
              : pointerName === "PREVIOUS"
                ? "previous"
                : pointerName === "NEXT"
                  ? "next"
                  : pointerName === "CURRENT"
                    ? "current"
                    : "auxiliary"),
      }
      if (!ll.pointerTrails) ll.pointerTrails = {}
      const trail = ll.pointerTrails[pointerName] ?? []
      if (viaNodeId) trail.push(viaNodeId)
      if (toNodeId) trail.push(toNodeId)
      ll.pointerTrails[pointerName] = trail

      if (!ll.mathState) ll.mathState = createDefaultLinkedListMathState(ll.middlePolicy)
      if (pointerName === "SLOW") {
        ll.slowNodeId = toNodeId
        ll.mathState.slowDistance += stepSize ?? 1
        ll.mathState.relativeDistance = Math.max(
          0,
          ll.mathState.fastDistance - ll.mathState.slowDistance,
        )
      } else if (pointerName === "FAST") {
        ll.fastNodeId = toNodeId
        ll.mathState.fastDistance += stepSize ?? 1
        ll.mathState.relativeDistance = Math.max(
          0,
          ll.mathState.fastDistance - ll.mathState.slowDistance,
        )
        ll.mathState.completedIterations += 1
      } else if (pointerName === "SEEKER") {
        ll.seekerNodeId = toNodeId
        ll.mathState.entryDiscoverySteps += 1
      } else if (pointerName === "MEETING") {
        ll.meetingNodeId = toNodeId
      } else if (pointerName === "CURRENT") {
        ll.currentNodeId = toNodeId
        next.currentNodeId = toNodeId
      }
      if (toNodeId && !ll.visitedNodeIds.includes(toNodeId)) {
        ll.visitedNodeIds.push(toNodeId)
        ll.visitedOrderByNodeId[toNodeId] = ll.visitedNodeIds.length
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.traversalNullReached": {
      ll.nullReached = true
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex: null,
        nodeId: null,
        value: null,
        referenceField: event.payload.field,
        nextTargetId: null,
        operation: ll.operation,
        accumulatorSummary: summarizeAccumulator(ll.accumulator),
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.traversalStartReached": {
      ll.cycleCompleted = true
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex: null,
        nodeId: event.payload.startNodeId,
        value: null,
        referenceField: event.payload.field,
        nextTargetId: event.payload.startNodeId,
        operation: ll.operation,
        accumulatorSummary: summarizeAccumulator(ll.accumulator),
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.traversalLimitReached": {
      ll.limitReached = true
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex: null,
        nodeId: event.payload.lastNodeId,
        value: null,
        referenceField: null,
        nextTargetId: null,
        operation: ll.operation,
        accumulatorSummary: summarizeAccumulator(ll.accumulator),
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.traversalCompleted": {
      ll.accumulator = cloneAccumulator(event.payload.accumulator)
      ll.result = {
        ...event.payload.result,
        visitedNodeIds: [...event.payload.result.visitedNodeIds],
        ...("visitedValues" in event.payload.result
          ? { visitedValues: [...event.payload.result.visitedValues] }
          : {}),
        ...("matchingNodeIds" in event.payload.result
          ? { matchingNodeIds: [...event.payload.result.matchingNodeIds] }
          : {}),
        ...("match" in event.payload.result && event.payload.result.match
          ? { match: { ...event.payload.result.match } }
          : {}),
      } as typeof ll.result
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      if (event.payload.result.operation !== "first-occurrence" || !event.payload.result.match) {
        ll.currentNodeId = null
        next.currentNodeId = null
      }
      return true
    }

    case "linkedList.mutationInitialized": {
      ll.algorithmKind = event.payload.algorithmKind
      ll.list = cloneLinkedListState(event.payload.list)
      ll.operation = event.payload.operation
      ll.orderedNodeIds = [...event.payload.orderedNodeIds]
      ll.selectedNodeId = event.payload.selectedNodeId ?? null
      ll.target = event.payload.target
      ll.insertValue = event.payload.insertValue
      ll.insertIndex = event.payload.insertIndex
      ll.deleteIndex = event.payload.deleteIndex
      ll.sublistStart = event.payload.sublistStart
      ll.sublistEnd = event.payload.sublistEnd
      ll.currentNodeId = null
      ll.visitedNodeIds = []
      ll.visitedOrderByNodeId = {}
      ll.matchedNodeIds = []
      ll.reversedNodeIds = []
      ll.allocatedNodes = {}
      ll.detachedNodes = {}
      ll.releasedNodes = []
      ll.activeReference = null
      ll.phaseLabel = "Initialized"
      ll.memoryModel = computeIllustrativeLinkedListMemory(
        ll.list.kind,
        ll.list.size,
      )
      ll.validation = validateLinkedListState(ll.list)
      ll.pointers = {
        HEAD: { name: "HEAD", targetNodeId: ll.list.head, role: "head" },
        TAIL: { name: "TAIL", targetNodeId: ll.list.tail, role: "tail" },
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      next.currentNodeId = null
      next.visitedNodeIds = []
      return true
    }

    case "linkedList.nodeAllocated": {
      const allocated = { ...event.payload.node }
      ll.list.nodes[allocated.id] = allocated
      if (ll.multiList) {
        ll.multiList.nodes[allocated.id] = { ...allocated }
        if (!ll.provenanceByNodeId) ll.provenanceByNodeId = {}
        if (!ll.provenanceByNodeId[allocated.id]) {
          ll.provenanceByNodeId[allocated.id] = "COPY"
        }
      }
      ll.allocatedNodes[allocated.id] = { ...allocated }
      ll.pointers.NEW = {
        name: "NEW",
        targetNodeId: allocated.id,
        role: "auxiliary",
      }
      ll.memoryModel = computeIllustrativeLinkedListMemory(
        ll.list.kind,
        Object.keys(ll.list.nodes).length,
      )
      ll.lastOperationDetails = { ...event.payload.detail }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex: null,
        nodeId: allocated.id,
        value: allocated.value,
        referenceField: null,
        nextTargetId: null,
        operation: ll.operation,
        accumulatorSummary: `allocated ${allocated.id}`,
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.nodeInitialized": {
      const targetNode = ll.list.nodes[event.payload.nodeId]
      if (targetNode) {
        targetNode.value = event.payload.value
      }
      if (ll.allocatedNodes[event.payload.nodeId]) {
        ll.allocatedNodes[event.payload.nodeId]!.value = event.payload.value
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.temporaryReferenceSaved": {
      ll.pointers[event.payload.pointerName] = {
        name: event.payload.pointerName,
        targetNodeId: event.payload.targetNodeId,
        role:
          event.payload.pointerName === "NEXT"
            ? "next"
            : event.payload.pointerName === "PREVIOUS"
              ? "previous"
              : "auxiliary",
      }
      if (event.payload.fromNodeId && event.payload.field) {
        ll.activeReference = {
          fromNodeId: event.payload.fromNodeId,
          field: event.payload.field,
          toNodeId: event.payload.targetNodeId,
          highlightedAtStep: event.stepIndex,
          change: "read",
        }
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.referenceWritten":
    case "linkedList.reciprocalReferenceUpdated": {
      const { nodeId, field, previousTargetId, newTargetId, orderedNodeIds, markReversed } =
        event.payload
      const targetNode = ll.list.nodes[nodeId]
      if (targetNode) {
        if (field === "next") {
          targetNode.next = newTargetId
        } else {
          targetNode.prev = newTargetId
        }
      }
      if (ll.multiList?.nodes[nodeId]) {
        if (field === "next") {
          ll.multiList.nodes[nodeId]!.next = newTargetId
        } else {
          ll.multiList.nodes[nodeId]!.prev = newTargetId
        }
      }
      if (ll.allocatedNodes[nodeId]) {
        if (field === "next") {
          ll.allocatedNodes[nodeId]!.next = newTargetId
        } else {
          ll.allocatedNodes[nodeId]!.prev = newTargetId
        }
      }
      if (orderedNodeIds) {
        ll.orderedNodeIds = [...orderedNodeIds]
        for (const id of orderedNodeIds) {
          delete ll.allocatedNodes[id]
        }
      }
      if (markReversed && !ll.reversedNodeIds.includes(nodeId)) {
        ll.reversedNodeIds.push(nodeId)
      }
      ll.activeReference = {
        fromNodeId: nodeId,
        field,
        toNodeId: newTargetId,
        previousTargetId,
        highlightedAtStep: event.stepIndex,
        change:
          newTargetId === null
            ? "remove"
            : previousTargetId === null
              ? "create"
              : "rewire",
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex: null,
        nodeId,
        value: targetNode?.value ?? null,
        referenceField: field,
        nextTargetId: newTargetId,
        operation: ll.operation,
        accumulatorSummary: `${nodeId}.${field} = ${newTargetId ?? "null"}`,
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.headUpdated": {
      ll.list.head = event.payload.newHeadId
      ll.startNodeId = event.payload.newHeadId
      ll.pointers.HEAD = {
        name: "HEAD",
        targetNodeId: event.payload.newHeadId,
        role: "head",
      }
      if (event.payload.orderedNodeIds) {
        ll.orderedNodeIds = [...event.payload.orderedNodeIds]
        for (const id of event.payload.orderedNodeIds) {
          delete ll.allocatedNodes[id]
        }
      }
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.tailUpdated": {
      ll.list.tail = event.payload.newTailId
      ll.pointers.TAIL = {
        name: "TAIL",
        targetNodeId: event.payload.newTailId,
        role: "tail",
      }
      if (event.payload.orderedNodeIds) {
        ll.orderedNodeIds = [...event.payload.orderedNodeIds]
        for (const id of event.payload.orderedNodeIds) {
          delete ll.allocatedNodes[id]
        }
      }
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.sizeUpdated": {
      ll.list.size = event.payload.newSize
      if (event.payload.orderedNodeIds) {
        ll.orderedNodeIds = [...event.payload.orderedNodeIds]
        for (const id of event.payload.orderedNodeIds) {
          delete ll.allocatedNodes[id]
        }
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.nodeDetached": {
      const detached = { ...event.payload.node }
      delete ll.list.nodes[detached.id]
      delete ll.allocatedNodes[detached.id]
      ll.detachedNodes[detached.id] = detached
      ll.orderedNodeIds = [...event.payload.orderedNodeIds]
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex: null,
        nodeId: detached.id,
        value: detached.value,
        referenceField: null,
        nextTargetId: null,
        operation: ll.operation,
        accumulatorSummary: `detached ${detached.id}`,
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.nodeReleased": {
      const { nodeId, value, simulatedAddress } = event.payload
      delete ll.list.nodes[nodeId]
      delete ll.detachedNodes[nodeId]
      ll.releasedNodes.push({
        id: nodeId,
        value,
        simulatedAddress,
        releasedAtStep: event.stepIndex,
      })
      ll.memoryModel = computeIllustrativeLinkedListMemory(
        ll.list.kind,
        Object.keys(ll.list.nodes).length,
      )
      ll.activeReference = null
      ll.lastOperationDetails = { ...event.payload.detail }
      ll.history.push({
        stepIndex: event.stepIndex,
        visitIndex: null,
        nodeId,
        value,
        referenceField: null,
        nextTargetId: null,
        operation: ll.operation,
        accumulatorSummary: `released ${nodeId}`,
        explanation: event.explanation.summary,
      })
      return true
    }

    case "linkedList.phaseChanged": {
      ll.phaseLabel = event.payload.phaseLabel
      if (event.payload.orderedNodeIds) {
        ll.orderedNodeIds = [...event.payload.orderedNodeIds]
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.mutationCompleted": {
      ll.list = cloneLinkedListState(event.payload.list)
      ll.orderedNodeIds = [...event.payload.orderedNodeIds]
      ll.allocatedNodes = {}
      ll.detachedNodes = {}
      ll.result = event.payload.result
      ll.validation = validateLinkedListState(ll.list)
      ll.memoryModel = computeIllustrativeLinkedListMemory(
        ll.list.kind,
        ll.list.size,
      )
      ll.pointers.HEAD = {
        name: "HEAD",
        targetNodeId: ll.list.head,
        role: "head",
      }
      ll.pointers.TAIL = {
        name: "TAIL",
        targetNodeId: ll.list.tail,
        role: "tail",
      }
      ll.activeReference = null
      ll.currentNodeId = null
      next.currentNodeId = null
      ll.phaseLabel = "Completed"
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.mutationFailed": {
      ll.result = event.payload.result
      ll.activeReference = null
      ll.currentNodeId = null
      next.currentNodeId = null
      ll.phaseLabel = `Rejected (${event.payload.code})`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.pointerInitialized": {
      const { pointerName, role, targetNodeId, resetTrails } = event.payload
      if (resetTrails) {
        ll.pointerTrails = {}
        ll.visitedMapEntries = []
        ll.pointerTimeline = []
        ll.mathState = createDefaultLinkedListMathState(ll.middlePolicy)
      }
      if (!ll.pointerTrails) ll.pointerTrails = {}
      ll.pointerTrails[pointerName] = targetNodeId ? [targetNodeId] : []
      ll.pointers[pointerName] = {
        name: pointerName,
        targetNodeId,
        role,
      }
      if (pointerName === "SLOW") ll.slowNodeId = targetNodeId
      if (pointerName === "FAST") ll.fastNodeId = targetNodeId
      if (pointerName === "SEEKER") ll.seekerNodeId = targetNodeId
      if (pointerName === "MEETING") ll.meetingNodeId = targetNodeId
      if (pointerName === "MIDDLE") ll.middleNodeId = targetNodeId
      if (pointerName === "CURRENT") {
        ll.currentNodeId = targetNodeId
        next.currentNodeId = targetNodeId
      }
      if (targetNodeId && !ll.visitedNodeIds.includes(targetNodeId)) {
        ll.visitedNodeIds.push(targetNodeId)
        ll.visitedOrderByNodeId[targetNodeId] = ll.visitedNodeIds.length
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.nullChecked": {
      if (event.payload.isNull && event.payload.pointerName === "fast.next") {
        ll.activeReference = null
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.pointerIdentityCompared": {
      const {
        leftPointer,
        rightPointer,
        leftNodeId,
        rightNodeId,
        equal,
        phase,
        iteration,
      } = event.payload
      if (!ll.pointerTimeline) ll.pointerTimeline = []
      ll.pointerTimeline.push({
        stepIndex: event.stepIndex,
        phase,
        iteration,
        primaryPointerLabel: leftPointer,
        primaryNodeId: leftNodeId,
        secondaryPointerLabel: rightPointer,
        secondaryNodeId: rightNodeId,
        equal,
        note: event.payload.detail.label,
      })
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.middleIdentified": {
      const { nodeId, index, policy } = event.payload
      ll.middleNodeId = nodeId
      if (nodeId) {
        ll.pointers.MIDDLE = {
          name: "MIDDLE",
          targetNodeId: nodeId,
          role: "auxiliary",
        }
        if (!ll.matchedNodeIds.includes(nodeId)) {
          ll.matchedNodeIds.push(nodeId)
        }
      }
      if (!ll.mathState) ll.mathState = createDefaultLinkedListMathState(policy)
      ll.mathState.middleIndex = index
      ll.mathState.policy = policy
      ll.phaseLabel = nodeId
        ? `Middle identified: ${nodeId} (index ${index})`
        : "Empty list (null)"
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.cycleDetected": {
      const { meetingNodeId, iterations } = event.payload
      ll.meetingNodeId = meetingNodeId
      ll.pointers.MEETING = {
        name: "MEETING",
        targetNodeId: meetingNodeId,
        role: "auxiliary",
      }
      if (!ll.matchedNodeIds.includes(meetingNodeId)) {
        ll.matchedNodeIds.push(meetingNodeId)
      }
      if (!ll.mathState) ll.mathState = createDefaultLinkedListMathState(ll.middlePolicy)
      ll.mathState.meetingIteration = iterations
      ll.phaseLabel = `Cycle detected at ${meetingNodeId} (t=${iterations})`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.cycleEntryIdentified": {
      const { entryNodeId, prefixLength } = event.payload
      ll.entryNodeId = entryNodeId
      ll.pointers.ENTRY = {
        name: "ENTRY",
        targetNodeId: entryNodeId,
        role: "auxiliary",
      }
      if (!ll.mathState) ll.mathState = createDefaultLinkedListMathState(ll.middlePolicy)
      ll.mathState.discoveredPrefixLength = prefixLength
      if (ll.mathState.discoveredCycleLength !== null && ll.mathState.meetingIteration !== null) {
        const lam = ll.mathState.discoveredCycleLength
        ll.mathState.meetingOffset =
          (((ll.mathState.meetingIteration - prefixLength) % lam) + lam) % lam
      }
      ll.phaseLabel = `Cycle entry: ${entryNodeId} (mu=${prefixLength})`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.cycleLengthUpdated": {
      const { currentNodeId, cycleLength, finalized } = event.payload
      if (!ll.mathState) ll.mathState = createDefaultLinkedListMathState(ll.middlePolicy)
      ll.mathState.discoveredCycleLength = cycleLength
      if (
        finalized &&
        ll.mathState.discoveredPrefixLength !== null &&
        ll.mathState.meetingIteration !== null &&
        cycleLength > 0
      ) {
        const mu = ll.mathState.discoveredPrefixLength
        ll.mathState.meetingOffset =
          (((ll.mathState.meetingIteration - mu) % cycleLength) + cycleLength) %
          cycleLength
      }
      if (!ll.pointerTimeline) ll.pointerTimeline = []
      ll.pointerTimeline.push({
        stepIndex: event.stepIndex,
        phase: "cycle-length",
        iteration: cycleLength,
        primaryPointerLabel: "CURRENT",
        primaryNodeId: currentNodeId,
        secondaryPointerLabel: "LENGTH",
        secondaryNodeId: null,
        lengthCounter: cycleLength,
        note: event.payload.detail.label,
      })
      if (finalized) {
        ll.phaseLabel = `Cycle length lambda = ${cycleLength}`
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.cyclePredecessorIdentified": {
      const { predecessorNodeId } = event.payload
      ll.discoveredPredecessorId = predecessorNodeId
      ll.pointers.PREDECESSOR = {
        name: "PREDECESSOR",
        targetNodeId: predecessorNodeId,
        role: "previous",
      }
      ll.phaseLabel = `Closing node identified: ${predecessorNodeId}`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.cycleEdgeRemoved": {
      const { fromNodeId, previousTargetId, entryNodeId } = event.payload
      const node = ll.list.nodes[fromNodeId]
      if (node) {
        ll.list.nodes[fromNodeId] = { ...node, next: null }
      }
      ll.removedEdgeFromId = fromNodeId
      ll.removedEdgeToId = previousTargetId
      ll.cycleClosingNodeId = null
      ll.topologyStructure = "linear"
      ll.activeReference = {
        fromNodeId,
        field: "next",
        toNodeId: null,
        previousTargetId,
        change: "remove",
        highlightedAtStep: event.stepIndex,
      }
      ll.phaseLabel = `Removed edge ${fromNodeId}.next -> ${entryNodeId}`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.visitedMapEntryAdded": {
      const { nodeId, value, visitIndex } = event.payload
      if (!ll.visitedMapEntries) ll.visitedMapEntries = []
      ll.visitedMapEntries.push({ nodeId, value, index: visitIndex })
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.topologyValidated": {
      const { structure, valid, tailNodeId } = event.payload
      ll.topologyStructure = structure
      if (structure === "linear" && tailNodeId) {
        ll.list.tail = tailNodeId
        ll.pointers.TAIL = {
          name: "TAIL",
          targetNodeId: tailNodeId,
          role: "tail",
        }
      }
      ll.phaseLabel = valid
        ? `Validated ${structure} topology`
        : "Topology validation failed"
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.multiListInitialized": {
      const {
        algorithmKind,
        operation,
        multiList,
        provenanceByNodeId,
        primaryRootId,
        requestedN,
      } = event.payload
      ll.algorithmKind = algorithmKind
      ll.operation = operation
      ll.multiList = cloneMultiListState(multiList)
      ll.provenanceByNodeId = { ...provenanceByNodeId }
      ll.mergedOrderIds = []
      ll.intersectionNodeId = null
      ll.visitedSetIds = []
      ll.headSwitchEvents = []
      ll.pointerTimeline = []
      ll.pointerTrails = {}
      const primary = ll.multiList.roots[primaryRootId]
      ll.list = projectRootToLinkedListState(ll.multiList, primaryRootId)
      ll.list.nodes = cloneMultiListState(ll.multiList).nodes
      ll.list.size = Object.keys(ll.multiList.nodes).length
      ll.orderedNodeIds = Object.keys(ll.multiList.nodes)
      if (requestedN !== undefined) {
        ll.fixedGap = {
          requestedN,
          slowIndex: null,
          fastIndex: null,
          currentGap: null,
          targetIndex: null,
          targetNodeId: null,
          phase: "initialized",
        }
      }
      ll.pointers = {
        ...(ll.multiList.roots.A
          ? {
              HEAD_A: {
                name: "HEAD A",
                targetNodeId: ll.multiList.roots.A.head,
                role: "head" as const,
              },
            }
          : {}),
        ...(ll.multiList.roots.B
          ? {
              HEAD_B: {
                name: "HEAD B",
                targetNodeId: ll.multiList.roots.B.head,
                role: "head" as const,
              },
            }
          : {}),
        ...(primary
          ? {
              HEAD: {
                name: "HEAD",
                targetNodeId: primary.head,
                role: "head" as const,
              },
              TAIL: {
                name: "TAIL",
                targetNodeId: primary.tail,
                role: "tail" as const,
              },
            }
          : {}),
      }
      ll.phaseLabel = "Initialized"
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.rootUpdated": {
      const { rootId, label, head, tail, size, orderedNodeIds } = event.payload
      if (!ll.multiList) {
        ll.multiList = { nodes: cloneLinkedListState(ll.list).nodes, roots: {}, version: 1 }
      }
      ll.multiList.roots[rootId] = {
        id: rootId,
        label: label ?? ll.multiList.roots[rootId]?.label ?? rootId,
        head,
        tail,
        size,
      }
      if (rootId === "MERGED") {
        ll.pointers.MERGED_HEAD = {
          name: "MERGED HEAD",
          targetNodeId: head,
          role: "head",
        }
        ll.pointers.MERGED_TAIL = {
          name: "MERGED TAIL",
          targetNodeId: tail,
          role: "tail",
        }
      }
      if (orderedNodeIds) {
        ll.mergedOrderIds = [...orderedNodeIds]
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.nodeSelected": {
      const { nodeId, sourceRoot } = event.payload
      ll.currentNodeId = nodeId
      next.currentNodeId = nodeId
      if (!ll.matchedNodeIds.includes(nodeId)) {
        ll.matchedNodeIds.push(nodeId)
      }
      if (!ll.provenanceByNodeId) ll.provenanceByNodeId = {}
      if (!ll.provenanceByNodeId[nodeId]) {
        ll.provenanceByNodeId[nodeId] = sourceRoot
      }
      ll.phaseLabel = `Selected ${nodeId} from List ${sourceRoot}`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.mergePrefixExtended": {
      const { nodeId, mergedHead, mergedTail, newSize, orderedMergedIds } =
        event.payload
      if (!ll.multiList) {
        ll.multiList = { nodes: cloneLinkedListState(ll.list).nodes, roots: {}, version: 1 }
      }
      ll.multiList.roots.MERGED = {
        id: "MERGED",
        label: "Merged output",
        head: mergedHead,
        tail: mergedTail,
        size: newSize,
      }
      ll.mergedOrderIds = [...orderedMergedIds]
      delete ll.allocatedNodes[nodeId]
      ll.pointers.MERGED_HEAD = {
        name: "MERGED HEAD",
        targetNodeId: mergedHead,
        role: "head",
      }
      ll.pointers.MERGED_TAIL = {
        name: "MERGED TAIL",
        targetNodeId: mergedTail,
        role: "tail",
      }
      ll.phaseLabel = `Appended ${nodeId} (prefix size ${newSize})`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.mergeSuffixAttached": {
      const {
        fromNodeId,
        suffixHeadId,
        sourceRoot,
        finalHead,
        finalTail,
        finalSize,
        orderedMergedIds,
      } = event.payload
      if (fromNodeId && suffixHeadId) {
        if (ll.list.nodes[fromNodeId]) {
          ll.list.nodes[fromNodeId] = {
            ...ll.list.nodes[fromNodeId]!,
            next: suffixHeadId,
          }
        }
        if (ll.multiList?.nodes[fromNodeId]) {
          ll.multiList.nodes[fromNodeId] = {
            ...ll.multiList.nodes[fromNodeId]!,
            next: suffixHeadId,
          }
        }
        ll.activeReference = {
          fromNodeId,
          field: "next",
          toNodeId: suffixHeadId,
          highlightedAtStep: event.stepIndex,
          change: "rewire",
        }
      }
      if (!ll.multiList) {
        ll.multiList = { nodes: cloneLinkedListState(ll.list).nodes, roots: {}, version: 1 }
      }
      ll.multiList.roots.MERGED = {
        id: "MERGED",
        label: "Merged output",
        head: finalHead,
        tail: finalTail,
        size: finalSize,
      }
      ll.mergedOrderIds = [...orderedMergedIds]
      for (const id of orderedMergedIds) {
        delete ll.allocatedNodes[id]
      }
      ll.pointers.MERGED_HEAD = {
        name: "MERGED HEAD",
        targetNodeId: finalHead,
        role: "head",
      }
      ll.pointers.MERGED_TAIL = {
        name: "MERGED TAIL",
        targetNodeId: finalTail,
        role: "tail",
      }
      ll.phaseLabel = sourceRoot
        ? `Attached remaining List ${sourceRoot} suffix`
        : "Merged output finalized"
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.gapUpdated": {
      const {
        requestedN,
        slowIndex,
        fastIndex,
        currentGap,
        targetIndex,
        targetNodeId,
        phase,
      } = event.payload
      ll.fixedGap = {
        requestedN,
        slowIndex,
        fastIndex,
        currentGap,
        targetIndex,
        targetNodeId,
        phase,
      }
      if (targetNodeId) {
        ll.pointers.TARGET = {
          name: "TARGET",
          targetNodeId,
          role: "auxiliary",
        }
      }
      ll.phaseLabel = phase
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.pointerSwitchedHead": {
      const { pointerName, toHeadId, toRootId } = event.payload
      const displayName = pointerName === "A" ? "POINTER A" : "POINTER B"
      ll.pointers[displayName] = {
        name: displayName,
        targetNodeId: toHeadId,
        role: "current",
      }
      if (!ll.pointerTrails) ll.pointerTrails = {}
      if (!ll.pointerTrails[displayName]) ll.pointerTrails[displayName] = []
      if (toHeadId) {
        ll.pointerTrails[displayName]!.push(toHeadId)
      }
      if (!ll.headSwitchEvents) ll.headSwitchEvents = []
      ll.headSwitchEvents.push({
        pointerName: displayName,
        toRootId,
        toHeadId,
        stepIndex: event.stepIndex,
      })
      ll.phaseLabel = `${displayName} switched to HEAD ${toRootId}`
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.intersectionIdentified": {
      const { nodeId, value } = event.payload
      ll.intersectionNodeId = nodeId
      if (nodeId) {
        if (!ll.matchedNodeIds.includes(nodeId)) {
          ll.matchedNodeIds.push(nodeId)
        }
        ll.pointers.INTERSECTION = {
          name: "INTERSECTION",
          targetNodeId: nodeId,
          role: "auxiliary",
        }
        ll.phaseLabel = `Intersection identified: ${nodeId} (${value})`
      } else {
        ll.phaseLabel = "Disjoint lists (no intersection)"
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    case "linkedList.visitedSetEntryAdded": {
      const { nodeId } = event.payload
      if (!ll.visitedSetIds) ll.visitedSetIds = []
      if (!ll.visitedSetIds.includes(nodeId)) {
        ll.visitedSetIds.push(nodeId)
      }
      ll.lastOperationDetails = { ...event.payload.detail }
      return true
    }

    default:
      return false
  }
}

export function syncLinkedListMetricsFromState(
  ll: LinkedListVisualizationState,
  metrics: UniversalVisualizationState["metrics"],
): void {
  ll.operationMetrics = {
    nodesVisited: metrics.nodesVisited,
    nodeLookups: metrics.nodeLookups,
    valueReads: metrics.valueReads,
    valueComparisons: metrics.valueComparisons,
    identityComparisons: metrics.identityComparisons,
    headSwitches: metrics.headSwitches,
    setInsertions: metrics.setInsertions,
    setLookups: metrics.setLookups,
    maxSetSize: metrics.maxSetSize,
    nextReferenceReads: metrics.nextReferenceReads,
    prevReferenceReads: metrics.prevReferenceReads,
    referenceReads: metrics.referenceReads,
    pointerAssignments: metrics.pointerAssignments,
    pointerMovements: metrics.pointerMovements,
    pointerComparisons: metrics.pointerComparisons,
    nullChecks: metrics.nullChecks,
    completedIterations: metrics.completedIterations,
    slowPointerMoves: metrics.slowPointerMoves,
    fastPointerMoves: metrics.fastPointerMoves,
    mapLookups: metrics.mapLookups,
    mapWrites: metrics.mapWrites,
    maxVisitedMapSize: metrics.maxVisitedMapSize,
    comparisons: metrics.comparisons,
    accumulatorAdditions: metrics.accumulatorAdditions,
    countIncrements: metrics.countIncrements,
    divisions: metrics.divisions,
    nodeAllocations: metrics.nodeAllocations,
    nodeReleases: metrics.nodeReleases,
    referenceWrites: metrics.referenceWrites,
    nextReferenceWrites: metrics.nextReferenceWrites,
    prevReferenceWrites: metrics.prevReferenceWrites,
    headAssignments: metrics.headAssignments,
    tailAssignments: metrics.tailAssignments,
    sizeUpdates: metrics.sizeUpdates,
    nodeInitializations: metrics.nodeInitializations,
    recursiveCalls: metrics.recursiveCalls,
    maxRecursionDepth: metrics.maxRecursionDepth,
  }
}
