import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  runFloydCycleDetectionSteps,
  runFloydEntryDiscoverySteps,
} from "../../../structures/linked-list/cycle-analysis"
import { cloneLinkedListState } from "../../../structures/linked-list/factory"
import {
  LINKED_LIST_CONSTRAINTS,
  validateLinkedListState,
} from "../../../structures/linked-list/invariants"
import {
  emitNullCheck,
  emitPointerIdentityComparison,
  emitPointerInitialized,
  emitPointerMove,
  readNodeNextReference,
} from "../../../structures/linked-list/pointer-operations"
import { createLinkedListTopology } from "../../../structures/linked-list/topology"
import type {
  LinkedListCycleRemovalResult,
  LinkedListState,
  NodeId,
} from "../../../structures/linked-list/types"
import { validateLinkedListWithPolicy } from "../../../structures/linked-list/validation"
import { cycleRemovalInputSchema, type CycleRemovalInput } from "./schema"
import { CYCLE_REMOVAL_LOCATIONS } from "./source-code"

export function* executeCycleRemoval(
  rawInput: CycleRemovalInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const parsed = cycleRemovalInputSchema.parse(rawInput)
  const circularKind = parsed.kind.startsWith("circular")
  const initialState: LinkedListState =
    parsed.topology ??
    createLinkedListTopology({
      values: parsed.values,
      kind: parsed.kind,
      cycleEnabled: circularKind ? true : parsed.cycleEnabled,
      cycleEntryIndex: circularKind
        ? 0
        : parsed.cycleEnabled
          ? (parsed.cycleEntryIndex ??
            (parsed.values.length > 0
              ? Math.min(2, Math.max(0, parsed.values.length - 1))
              : null))
          : null,
      seed: parsed.seed ?? context.seed,
    }).state

  const validation = validateLinkedListWithPolicy(initialState, "cycle-removal")
  if (!validation.ok) {
    throw new Error(`[${validation.code}] ${validation.message}`)
  }

  const intentionalCircular = initialState.kind === "circular-singly"
  // Clone working state so execution remains isolated and transactional until Apply Result
  const workingList = cloneLinkedListState(initialState)
  const initialOrderedIds = [...validation.orderedIds]
  const initialValues = initialOrderedIds.map((id) => workingList.nodes[id]!.value)

  yield context.record({
    type: "linkedList.topologyValidated",
    locationKey: CYCLE_REMOVAL_LOCATIONS.init,
    metricDeltas: {},
    payload: {
      structure:
        workingList.size === 0
          ? "empty"
          : intentionalCircular
            ? "circular"
            : "linear",
      valid: true,
      tailNodeId: workingList.tail,
      detail: {
        label: intentionalCircular
          ? "Validated intentional circular singly list"
          : `Validated singly topology (${workingList.size} nodes)`,
        detail: intentionalCircular
          ? "This operation converts the circular list into a linear list. Explicit confirmation is required before applying."
          : `Staged isolated working state (${workingList.size} nodes) for Floyd cycle removal.`,
        formula: `size = ${workingList.size}`,
      },
    },
  })

  if (workingList.head === null) {
    yield* emitNullCheck(context, {
      pointerName: "HEAD",
      targetNodeId: null,
      locationKey: CYCLE_REMOVAL_LOCATIONS.noCycle,
      detail: {
        label: "Empty list (no cycle to remove)",
        detail: "List is empty; 0 reads, 0 writes, 0 allocations, 0 releases.",
        formula: "removed = false",
      },
    })
    const noopEmpty: LinkedListCycleRemovalResult = {
      operationKind: "cycle-removal",
      removed: false,
      reason: "no-cycle",
      finalValues: [],
      finalOrderedNodeIds: [],
      finalHead: null,
      finalTail: null,
      finalSize: 0,
      status: "noop",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: CYCLE_REMOVAL_LOCATIONS.noCycle,
      metricDeltas: {},
      payload: {
        list: workingList,
        orderedNodeIds: [],
        result: noopEmpty,
        detail: {
          label: "No cycle detected (empty list unchanged)",
          detail: "Empty list preserved intact.",
          formula: "removed = false",
        },
      },
    })
    return
  }

  // Phase 1: Canonical Floyd detection
  const detection = yield* runFloydCycleDetectionSteps(context, workingList, {
    init: CYCLE_REMOVAL_LOCATIONS.init,
    loopCheck: CYCLE_REMOVAL_LOCATIONS.loopCheck,
    readFirst: CYCLE_REMOVAL_LOCATIONS.readFirst,
    firstNullCheck: CYCLE_REMOVAL_LOCATIONS.firstNullCheck,
    readSecond: CYCLE_REMOVAL_LOCATIONS.readSecond,
    movePointers: CYCLE_REMOVAL_LOCATIONS.movePointers,
    comparePointers: CYCLE_REMOVAL_LOCATIONS.comparePointers,
    meetingFound: CYCLE_REMOVAL_LOCATIONS.meetingFound,
    noCycle: CYCLE_REMOVAL_LOCATIONS.noCycle,
  })

  if (!detection.hasCycle || !detection.meetingNodeId) {
    const noopLinear: LinkedListCycleRemovalResult = {
      operationKind: "cycle-removal",
      removed: false,
      reason: "no-cycle",
      finalValues: initialValues,
      finalOrderedNodeIds: initialOrderedIds,
      finalHead: workingList.head,
      finalTail: workingList.tail,
      finalSize: workingList.size,
      status: "noop",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: CYCLE_REMOVAL_LOCATIONS.noCycle,
      metricDeltas: {},
      payload: {
        list: workingList,
        orderedNodeIds: initialOrderedIds,
        result: noopLinear,
        detail: {
          label: "No cycle detected — linear list unchanged",
          detail: "Preserved all references, head, tail, and metadata with 0 writes.",
          formula: "removed = false, writes = 0",
        },
      },
    })
    return
  }

  // Phase 2: Entry discovery
  const { entryNodeId } = yield* runFloydEntryDiscoverySteps(
    context,
    workingList,
    detection.meetingNodeId,
    {
      init: CYCLE_REMOVAL_LOCATIONS.entryInit,
      compare: CYCLE_REMOVAL_LOCATIONS.entryCompare,
      advance: CYCLE_REMOVAL_LOCATIONS.entryAdvance,
      found: CYCLE_REMOVAL_LOCATIONS.entryFound,
    },
  )

  // Phase 3: Walk cycle from entry to locate closing predecessor where predecessor.next === entryNodeId
  let predecessor: NodeId = entryNodeId
  let cycleWalkSteps = 0
  const maxSteps = Math.max(2, workingList.size + 4)

  yield* emitPointerInitialized(context, {
    pointerName: "PREDECESSOR",
    role: "previous",
    targetNodeId: predecessor,
    locationKey: CYCLE_REMOVAL_LOCATIONS.predInit,
    detail: {
      label: `Locate closing predecessor from entry ${entryNodeId}`,
      detail: `Initialize predecessor = ${entryNodeId} and advance until predecessor.next === ${entryNodeId}.`,
      formula: `pred = ${entryNodeId}`,
    },
  })

  while (true) {
    if (cycleWalkSteps >= maxSteps) {
      throw new Error(
        `[EXECUTION_GUARD_EXCEEDED] Closing predecessor discovery exceeded ${maxSteps} steps.`,
      )
    }
    const { nextId } = yield* readNodeNextReference(
      context,
      workingList,
      predecessor,
      CYCLE_REMOVAL_LOCATIONS.predCheckNext,
      "PREDECESSOR.next",
    )
    if (nextId === null) {
      throw new Error(
        `[UNEXPECTED_NULL] Predecessor scan from cyclic entry ${entryNodeId} encountered null at ${predecessor}.`,
      )
    }

    cycleWalkSteps += 1
    const closesCycle = yield* emitPointerIdentityComparison(context, {
      leftPointer: "PREDECESSOR.next",
      rightPointer: "ENTRY",
      leftNodeId: nextId,
      rightNodeId: entryNodeId,
      phase: "predecessor-discovery",
      iteration: cycleWalkSteps,
      locationKey: CYCLE_REMOVAL_LOCATIONS.predCheckNext,
      detail: {
        label:
          nextId === entryNodeId
            ? `Closing reference found: ${predecessor}.next === ${entryNodeId}`
            : `${predecessor}.next (${nextId}) !== ${entryNodeId}`,
        detail:
          nextId === entryNodeId
            ? `Node ${predecessor} closes the cycle onto entry ${entryNodeId}.`
            : `Continue along cycle to ${nextId}.`,
        formula: `${predecessor}.next === ${entryNodeId} -> ${String(nextId === entryNodeId)}`,
      },
    })

    if (closesCycle) {
      break
    }

    const prevPred = predecessor
    predecessor = nextId
    yield* emitPointerMove(context, {
      pointerName: "PREDECESSOR",
      pointerRole: "previous",
      fromNodeId: prevPred,
      toNodeId: predecessor,
      stepSize: 1,
      locationKey: CYCLE_REMOVAL_LOCATIONS.predAdvance,
      detail: {
        label: `Advance PREDECESSOR -> ${predecessor}`,
        detail: `Move predecessor from ${prevPred} to ${predecessor}.`,
        formula: `pred = ${predecessor}`,
      },
    })
  }

  yield context.record({
    type: "linkedList.cyclePredecessorIdentified",
    locationKey: CYCLE_REMOVAL_LOCATIONS.predFound,
    metricDeltas: {},
    payload: {
      predecessorNodeId: predecessor,
      entryNodeId,
      cycleLength: cycleWalkSteps,
      detail: {
        label: `Closing edge: ${predecessor}.next -> ${entryNodeId}`,
        detail: `Target edge to sever identified as ${predecessor}.next -> ${entryNodeId} (λ = ${cycleWalkSteps}).`,
        formula: `${predecessor}.next -> ${entryNodeId}`,
      },
    },
  })

  // Phase 4: Perform the single node next-reference write: predecessor.next = null
  const closingNode = workingList.nodes[predecessor]!
  const previousTargetId = closingNode.next!
  closingNode.next = null

  yield context.record({
    type: "linkedList.cycleEdgeRemoved",
    locationKey: CYCLE_REMOVAL_LOCATIONS.removeEdge,
    metricDeltas: {
      referenceWrites: 1,
      nextReferenceWrites: 1,
    },
    payload: {
      fromNodeId: predecessor,
      previousTargetId,
      entryNodeId,
      detail: {
        label: `Set ${predecessor}.next = null`,
        detail: `Removed closing reference ${predecessor}.next -> ${entryNodeId} in 1 write with 0 node deletions.`,
        formula: `${predecessor}.next = null`,
        previousValue: previousTargetId,
        nextValue: "null",
      },
    },
  })

  // Phase 5: Update tail metadata (and linearize kind if intentional circular-singly)
  const prevTail = workingList.tail
  workingList.tail = predecessor
  if (workingList.kind === "circular-singly") {
    workingList.kind = "singly"
  }

  yield context.record({
    type: "linkedList.tailUpdated",
    locationKey: CYCLE_REMOVAL_LOCATIONS.updateTail,
    metricDeltas: { tailAssignments: 1 },
    payload: {
      previousTailId: prevTail,
      newTailId: predecessor,
      orderedNodeIds: initialOrderedIds,
      detail: {
        label: `Set tail = ${predecessor}`,
        detail: `Updated terminal tail reference to ${predecessor} (${predecessor}.next === null).`,
        formula: `tail = ${predecessor}`,
      },
    },
  })

  // Phase 6: Post-removal linear validation (measured separately from kernel reference reads!)
  const linearCheck = validateLinkedListState(workingList)
  if (!linearCheck.ok || linearCheck.orderedIds.length > LINKED_LIST_CONSTRAINTS.maxNodes) {
    throw new Error(
      linearCheck.ok
        ? "[INVALID_SIZE_BOUNDS] Linear validation exceeded limits."
        : `[${linearCheck.code}] Post-removal validation failed: ${linearCheck.message}`,
    )
  }

  yield context.record({
    type: "linkedList.topologyValidated",
    locationKey: CYCLE_REMOVAL_LOCATIONS.validateLinear,
    metricDeltas: {},
    payload: {
      structure: "linear",
      valid: true,
      tailNodeId: predecessor,
      detail: {
        label: `Linear topology verified (head=${workingList.head}, tail=${predecessor}, size=${workingList.size})`,
        detail: `Confirmed all ${workingList.size} original node identities remain reachable in exact first-visit order with tail.next === null.`,
        formula: `head=${workingList.head} .. tail=${predecessor} -> null`,
      },
    },
  })

  const finalValues = linearCheck.orderedIds.map(
    (id) => workingList.nodes[id]!.value,
  )

  const removedResult: LinkedListCycleRemovalResult = {
    operationKind: "cycle-removal",
    removed: true,
    entryNodeId,
    removedEdgeFrom: predecessor,
    removedEdgeTo: entryNodeId,
    intentionalCircular,
    finalValues,
    finalOrderedNodeIds: linearCheck.orderedIds,
    finalHead: workingList.head!,
    finalTail: workingList.tail!,
    finalSize: workingList.size,
    status: "removed",
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: CYCLE_REMOVAL_LOCATIONS.validateLinear,
    metricDeltas: {},
    payload: {
      list: workingList,
      orderedNodeIds: linearCheck.orderedIds,
      result: removedResult,
      detail: {
        label: `Cycle removed: ${predecessor}.next = null (linearized ${workingList.size} nodes)`,
        detail: `Preserved all original identities [${linearCheck.orderedIds.join(", ")}] with 0 allocations and 0 releases.`,
        formula: `${predecessor}.next = null`,
      },
    },
  })
}
