import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { cloneLinkedListState, createLinkedListState } from "../../../structures/linked-list/factory"
import { validateRemoveNthInput } from "../../../structures/linked-list/identity-validation"
import type {
  LinkedListNode,
  LinkedListState,
  MultiListState,
  NodeId,
  NodeProvenance,
} from "../../../structures/linked-list/types"
import {
  normalizeRemoveNthStrategy,
  removeNthNodeInputSchema,
  type RemoveNthNodeInput,
} from "./schema"

export function* executeRemoveNthNodeFromEnd(
  rawInput: RemoveNthNodeInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const parsed = removeNthNodeInputSchema.parse(rawInput)
  const strategy = normalizeRemoveNthStrategy(variant ?? parsed.strategy)

  const listState: LinkedListState = parsed.listState
    ? cloneLinkedListState(parsed.listState)
    : createLinkedListState({
        values: parsed.values,
        kind: parsed.kind,
        seed: parsed.seed,
      }).state

  const provenanceByNodeId: Record<NodeId, NodeProvenance> = {}
  for (const id of Object.keys(listState.nodes)) {
    provenanceByNodeId[id] = "A"
  }
  const initialMulti: MultiListState = {
    nodes: { ...listState.nodes },
    roots: {
      A: {
        id: "A",
        label: "List A",
        head: listState.head,
        tail: listState.tail,
        size: listState.size,
      },
    },
    version: 1,
  }

  yield context.record({
    type: "linkedList.multiListInitialized",
    locationKey: "init",
    payload: {
      algorithmKind: "remove-nth-node-from-end",
      operation: strategy,
      multiList: initialMulti,
      provenanceByNodeId,
      primaryRootId: "A",
      requestedN: parsed.requestedN,
      detail: {
        label: `Initialize Nth Removal (N=${parsed.requestedN}, ${strategy})`,
        detail: `Validating linear singly input of size ${listState.size} for target position N = ${parsed.requestedN} from end.`,
      },
    },
  })

  const validation = validateRemoveNthInput(listState, parsed.requestedN)
  if (!validation.ok) {
    const surviving = Object.values(listState.nodes).map((n) => n.value)
    const failResult = {
      operationKind: "remove-nth-node-from-end" as const,
      strategy,
      requestedN: parsed.requestedN,
      removedIndex: null,
      removedNodeId: null,
      removedValue: null,
      finalHead: listState.head,
      finalTail: listState.tail,
      finalSize: listState.size,
      finalValues: surviving,
      finalOrderedNodeIds: Object.keys(listState.nodes),
      status: "rejected" as const,
      failureReason: validation.message,
    }
    yield context.record({
      type: "linkedList.mutationFailed",
      locationKey: "init",
      payload: {
        code: validation.code,
        message: validation.message,
        result: failResult,
        detail: {
          label: `Validation Failed (${validation.code})`,
          detail: validation.message,
        },
      },
    })
    return
  }

  const N = parsed.requestedN
  const L = validation.length
  const ordered = validation.orderedIds

  if (strategy === "two-pass") {
    yield* executeTwoPassRemoveNth(listState, N, L, ordered, context)
    return
  }

  // Canonical sentinel-free One-Pass Fixed-Gap kernel (Sections 35 & 42)
  let fast: NodeId | null = listState.head
  let slow: NodeId | null = listState.head
  let fastIndex: number | null = fast ? 0 : null
  let slowIndex: number | null = slow ? 0 : null

  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 2 },
    payload: {
      pointerName: "FAST",
      role: "current",
      targetNodeId: fast,
      resetTrails: true,
      detail: {
        label: `Initialize FAST = SLOW = ${fast}`,
        detail: `Start both FAST and SLOW at HEAD (${fast}); establish fixed gap N = ${N}.`,
      },
    },
  })

  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    payload: {
      pointerName: "SLOW",
      role: "auxiliary",
      targetNodeId: slow,
      detail: {
        label: `Position SLOW at ${slow}`,
        detail: `SLOW waits at index 0 while FAST establishes the N = ${N} step lead.`,
      },
    },
  })

  for (let i = 0; i < N; i++) {
    yield context.record({
      type: "linkedList.nullChecked",
      locationKey: "advanceGap",
      metricDeltas: { nullChecks: 1 },
      payload: {
        pointerName: "FAST",
        targetNodeId: fast,
        isNull: fast === null,
        detail: {
          label: `Gap setup step ${i + 1}/${N}: FAST !== null`,
          detail: `Advance FAST 1 of ${N} links ahead of SLOW.`,
        },
      },
    })

    const curFast = fast!
    const nextFast = listState.nodes[curFast]!.next
    fast = nextFast
    fastIndex = nextFast === null ? null : i + 1

    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "advanceGap",
      metricDeltas: {
        nextReferenceReads: 1,
        referenceReads: 1,
        pointerAssignments: 1,
        fastPointerMoves: 1,
      },
      payload: {
        fromNodeId: curFast,
        field: "next",
        toNodeId: nextFast,
        detail: {
          label: `Read ${curFast}.next -> ${nextFast ?? "null"}`,
          detail: `FAST moves from ${curFast} to ${nextFast ?? "null"} (gap step ${i + 1}/${N}).`,
        },
      },
    })

    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "advanceGap",
      metricDeltas: { pointerMovements: 1 },
      payload: {
        pointerName: "FAST",
        fromNodeId: curFast,
        toNodeId: nextFast,
        pointerRole: "auxiliary",
        stepSize: 1,
        detail: {
          label: `FAST -> ${nextFast ?? "null"} (gap ${i + 1})`,
          detail: `Pointer gap is now ${i + 1}.`,
        },
      },
    })

    yield context.record({
      type: "linkedList.gapUpdated",
      locationKey: "advanceGap",
      payload: {
        requestedN: N,
        slowIndex: 0,
        fastIndex,
        currentGap: i + 1,
        targetIndex: null,
        targetNodeId: null,
        phase: `Establishing gap (${i + 1}/${N})`,
        detail: {
          label: `Gap = ${i + 1} / ${N}`,
          detail: `SLOW @ index 0 (${slow}), FAST @ ${nextFast ?? "null"}.`,
        },
      },
    })
  }

  // Head removal check: fast === null => target is head (N === L)
  yield context.record({
    type: "linkedList.nullChecked",
    locationKey: "headCase",
    metricDeltas: { nullChecks: 1 },
    payload: {
      pointerName: "FAST",
      targetNodeId: fast,
      isNull: fast === null,
      detail: {
        label: fast === null ? "FAST === null -> target is HEAD" : "FAST !== null -> lockstep walk",
        detail:
          fast === null
            ? `N = ${N} equals L = ${L}; remove HEAD without accessing any predecessor.`
            : `FAST sits at ${fast} (gap = ${N}); advance FAST and SLOW together until FAST.next === null.`,
      },
    },
  })

  if (fast === null) {
    const removedId = listState.head!
    const removedNode = { ...listState.nodes[removedId]! }
    const successorId = removedNode.next

    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "headCase",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        fromNodeId: removedId,
        field: "next",
        toNodeId: successorId,
        detail: {
          label: `Read ${removedId}.next -> ${successorId ?? "null"}`,
          detail: `Cached successor ${successorId ?? "null"} before updating HEAD.`,
        },
      },
    })

    yield context.record({
      type: "linkedList.gapUpdated",
      locationKey: "headCase",
      payload: {
        requestedN: N,
        slowIndex: 0,
        fastIndex: null,
        currentGap: N,
        targetIndex: 0,
        targetNodeId: removedId,
        phase: `Head target ${removedId} identified (N = L)`,
        detail: {
          label: `Target = HEAD (${removedId}, index 0)`,
          detail: `Removing index 0 cleanly updates HEAD to ${successorId ?? "null"}.`,
        },
      },
    })

    const nextHead = successorId
    const nextTail = nextHead === null ? null : listState.tail
    const survivingOrder = ordered.slice(1)
    delete listState.nodes[removedId]
    listState.head = nextHead
    listState.tail = nextTail
    listState.size = survivingOrder.length

    yield context.record({
      type: "linkedList.headUpdated",
      locationKey: "headCase",
      metricDeltas: { headAssignments: 1 },
      payload: {
        previousHeadId: removedId,
        newHeadId: nextHead,
        orderedNodeIds: survivingOrder,
        detail: {
          label: `Update HEAD -> ${nextHead ?? "null"}`,
          detail: `Reassigned HEAD from ${removedId} to ${nextHead ?? "null"}.`,
        },
      },
    })

    if (nextHead === null) {
      yield context.record({
        type: "linkedList.tailUpdated",
        locationKey: "headCase",
        metricDeltas: { tailAssignments: 1 },
        payload: {
          previousTailId: removedId,
          newTailId: null,
          orderedNodeIds: survivingOrder,
          detail: {
            label: "Update TAIL -> null",
            detail: "Singleton removal clears TAIL cleanly to null.",
          },
        },
      })
    }

    yield* emitDetachReleaseAndFinish(
      listState,
      removedNode,
      0,
      N,
      strategy,
      survivingOrder,
      context,
    )
    return
  }

  // Synchronized lockstep phase until fast.next === null
  while (true) {
    const curFast: NodeId = fast!
    const nextFast: NodeId | null = listState.nodes[curFast]!.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "syncStep",
      metricDeltas: {
        nextReferenceReads: 1,
        referenceReads: 1,
        nullChecks: 1,
      },
      payload: {
        fromNodeId: curFast,
        field: "next",
        toNodeId: nextFast,
        detail: {
          label: `Inspect ${curFast}.next -> ${nextFast ?? "null"}`,
          detail:
            nextFast === null
              ? `${curFast}.next === null -> FAST sits at tail; SLOW.next is the N=${N}-th node from end.`
              : `Read nextFast = ${nextFast}; advance FAST and SLOW in lockstep.`,
        },
      },
    })

    if (nextFast === null) {
      break
    }

    const curSlow = slow!
    const nextSlow = listState.nodes[curSlow]!.next!
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "syncStep",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        fromNodeId: curSlow,
        field: "next",
        toNodeId: nextSlow,
        detail: {
          label: `Read ${curSlow}.next -> ${nextSlow}`,
          detail: `Advance SLOW one step alongside FAST.`,
        },
      },
    })

    fast = nextFast
    slow = nextSlow
    fastIndex = (fastIndex ?? N) + 1
    slowIndex = (slowIndex ?? 0) + 1

    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "syncStep",
      metricDeltas: {
        pointerAssignments: 2,
        pointerMovements: 2,
        fastPointerMoves: 1,
        slowPointerMoves: 1,
      },
      payload: {
        pointerName: "FAST",
        fromNodeId: curFast,
        toNodeId: nextFast,
        pointerRole: "auxiliary",
        stepSize: 1,
        detail: {
          label: `Lockstep: SLOW -> ${nextSlow}, FAST -> ${nextFast}`,
          detail: `Maintained fixed gap (${fastIndex} - ${slowIndex} = ${N}).`,
        },
      },
    })

    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "syncStep",
      payload: {
        pointerName: "SLOW",
        fromNodeId: curSlow,
        toNodeId: nextSlow,
        pointerRole: "current",
        stepSize: 1,
        detail: {
          label: `SLOW -> ${nextSlow} (index ${slowIndex})`,
          detail: `SLOW sits at index ${slowIndex}, preserving distance ${N} behind FAST.`,
        },
      },
    })

    yield context.record({
      type: "linkedList.gapUpdated",
      locationKey: "syncStep",
      payload: {
        requestedN: N,
        slowIndex,
        fastIndex,
        currentGap: N,
        targetIndex: null,
        targetNodeId: null,
        phase: `Maintained gap ${N}: SLOW=${nextSlow}, FAST=${nextFast}`,
        detail: {
          label: `Fixed gap = ${N}`,
          detail: `SLOW index ${slowIndex}, FAST index ${fastIndex}.`,
        },
      },
    })
  }

  // Unlink slow.next -> target
  const predId = slow!
  const removedId = listState.nodes[predId]!.next!
  const targetIndex = (slowIndex ?? 0) + 1

  yield context.record({
    type: "linkedList.referenceRead",
    locationKey: "unlink",
    metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
    payload: {
      fromNodeId: predId,
      field: "next",
      toNodeId: removedId,
      detail: {
        label: `Target identified: ${predId}.next = ${removedId} (index ${targetIndex})`,
        detail: `SLOW (${predId}) immediately precedes ${removedId} at target index ${L} - ${N} = ${targetIndex}.`,
      },
    },
  })

  const removedNode = { ...listState.nodes[removedId]! }
  const successorId = removedNode.next

  yield context.record({
    type: "linkedList.referenceRead",
    locationKey: "unlink",
    metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
    payload: {
      fromNodeId: removedId,
      field: "next",
      toNodeId: successorId,
      detail: {
        label: `Save successor: ${removedId}.next -> ${successorId ?? "null"}`,
        detail: `Cached ${removedId}'s successor ${successorId ?? "null"} prior to predecessor rewiring.`,
      },
    },
  })

  yield context.record({
    type: "linkedList.gapUpdated",
    locationKey: "unlink",
    payload: {
      requestedN: N,
      slowIndex,
      fastIndex,
      currentGap: N,
      targetIndex,
      targetNodeId: removedId,
      phase: `Target ${removedId} (index ${targetIndex}) identified`,
      detail: {
        label: `Target ${removedId} @ index ${targetIndex}`,
        detail: `Rewiring ${predId}.next = ${successorId ?? "null"}.`,
      },
    },
  })

  const survivingOrder = ordered.filter((id) => id !== removedId)
  listState.nodes[predId]!.next = successorId
  delete listState.nodes[removedId]
  listState.size = survivingOrder.length

  yield context.record({
    type: "linkedList.referenceWritten",
    locationKey: "unlink",
    metricDeltas: { nextReferenceWrites: 1, referenceWrites: 1 },
    payload: {
      nodeId: predId,
      field: "next",
      previousTargetId: removedId,
      newTargetId: successorId,
      orderedNodeIds: survivingOrder,
      detail: {
        label: `Write ${predId}.next = ${successorId ?? "null"}`,
        detail: `Bypassed ${removedId} by connecting ${predId}.next directly to ${successorId ?? "null"}.`,
      },
    },
  })

  if (successorId === null) {
    const prevTail = listState.tail
    listState.tail = predId
    yield context.record({
      type: "linkedList.tailUpdated",
      locationKey: "unlink",
      metricDeltas: { tailAssignments: 1 },
      payload: {
        previousTailId: prevTail,
        newTailId: predId,
        orderedNodeIds: survivingOrder,
        detail: {
          label: `Update TAIL -> ${predId}`,
          detail: `Removed previous tail ${removedId}; ${predId} becomes the new tail.`,
        },
      },
    })
  }

  yield* emitDetachReleaseAndFinish(
    listState,
    removedNode,
    targetIndex,
    N,
    strategy,
    survivingOrder,
    context,
  )
}

function* executeTwoPassRemoveNth(
  listState: LinkedListState,
  N: number,
  L: number,
  ordered: NodeId[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  let cursor: NodeId | null = listState.head
  let count = 0

  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 1 },
    payload: {
      pointerName: "CURRENT",
      role: "current",
      targetNodeId: cursor,
      resetTrails: true,
      detail: {
        label: `Pass 1: Count length from HEAD (${cursor})`,
        detail: `Walk all L nodes via next links before computing target index L - N.`,
      },
    },
  })

  while (cursor !== null) {
    const curNode: LinkedListNode = listState.nodes[cursor]!
    const nextNodeId: NodeId | null = curNode.next
    count += 1
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "advanceGap",
      metricDeltas: {
        nextReferenceReads: 1,
        referenceReads: 1,
        nodesVisited: 1,
        countIncrements: 1,
        pointerAssignments: 1,
        pointerMovements: 1,
      },
      payload: {
        fromNodeId: cursor,
        field: "next",
        toNodeId: nextNodeId,
        detail: {
          label: `Pass 1 count=${count}: ${cursor}.next -> ${nextNodeId ?? "null"}`,
          detail: `Counted node ${cursor}; next is ${nextNodeId ?? "null"}.`,
        },
      },
    })
    cursor = nextNodeId
  }

  const targetIndex = count - N
  if (targetIndex === 0) {
    const removedId = listState.head!
    const removedNode = { ...listState.nodes[removedId]! }
    const successorId = removedNode.next
    const survivingOrder = ordered.slice(1)

    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "headCase",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        fromNodeId: removedId,
        field: "next",
        toNodeId: successorId,
        detail: {
          label: `Pass 2 target=0: read ${removedId}.next -> ${successorId ?? "null"}`,
          detail: `Target index 0 removes HEAD ${removedId}.`,
        },
      },
    })

    delete listState.nodes[removedId]
    listState.head = successorId
    if (successorId === null) listState.tail = null
    listState.size = survivingOrder.length

    yield context.record({
      type: "linkedList.headUpdated",
      locationKey: "headCase",
      metricDeltas: { headAssignments: 1 },
      payload: {
        previousHeadId: removedId,
        newHeadId: successorId,
        orderedNodeIds: survivingOrder,
        detail: {
          label: `Update HEAD -> ${successorId ?? "null"}`,
          detail: `Head replaced cleanly with ${successorId ?? "null"}.`,
        },
      },
    })

    yield* emitDetachReleaseAndFinish(
      listState,
      removedNode,
      0,
      N,
      "two-pass",
      survivingOrder,
      context,
    )
    return
  }

  // Pass 2: walk targetIndex - 1 steps to predecessor
  let predId = listState.head!
  for (let i = 0; i < targetIndex - 1; i++) {
    const nextId = listState.nodes[predId]!.next!
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "syncStep",
      metricDeltas: {
        nextReferenceReads: 1,
        referenceReads: 1,
        pointerAssignments: 1,
        pointerMovements: 1,
      },
      payload: {
        fromNodeId: predId,
        field: "next",
        toNodeId: nextId,
        detail: {
          label: `Pass 2 walk to predecessor (${i + 1}/${targetIndex - 1}): ${nextId}`,
          detail: `Advancing toward predecessor at index ${targetIndex - 1}.`,
        },
      },
    })
    predId = nextId
  }

  const removedId = listState.nodes[predId]!.next!
  yield context.record({
    type: "linkedList.referenceRead",
    locationKey: "unlink",
    metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
    payload: {
      fromNodeId: predId,
      field: "next",
      toNodeId: removedId,
      detail: {
        label: `Target ${predId}.next = ${removedId} (index ${targetIndex})`,
        detail: `Located target node ${removedId} at zero-based index ${targetIndex}.`,
      },
    },
  })

  const removedNode = { ...listState.nodes[removedId]! }
  const successorId = removedNode.next
  yield context.record({
    type: "linkedList.referenceRead",
    locationKey: "unlink",
    metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
    payload: {
      fromNodeId: removedId,
      field: "next",
      toNodeId: successorId,
      detail: {
        label: `Save successor: ${removedId}.next -> ${successorId ?? "null"}`,
        detail: `Cached successor ${successorId ?? "null"} prior to unlinking.`,
      },
    },
  })

  const survivingOrder = ordered.filter((id) => id !== removedId)
  listState.nodes[predId]!.next = successorId
  delete listState.nodes[removedId]
  listState.size = survivingOrder.length

  yield context.record({
    type: "linkedList.referenceWritten",
    locationKey: "unlink",
    metricDeltas: { nextReferenceWrites: 1, referenceWrites: 1 },
    payload: {
      nodeId: predId,
      field: "next",
      previousTargetId: removedId,
      newTargetId: successorId,
      orderedNodeIds: survivingOrder,
      detail: {
        label: `Write ${predId}.next = ${successorId ?? "null"}`,
        detail: `Bypassed ${removedId} cleanly.`,
      },
    },
  })

  if (successorId === null) {
    const prevTail = listState.tail
    listState.tail = predId
    yield context.record({
      type: "linkedList.tailUpdated",
      locationKey: "unlink",
      metricDeltas: { tailAssignments: 1 },
      payload: {
        previousTailId: prevTail,
        newTailId: predId,
        orderedNodeIds: survivingOrder,
        detail: {
          label: `Update TAIL -> ${predId}`,
          detail: `Updated TAIL to surviving node ${predId}.`,
        },
      },
    })
  }

  yield* emitDetachReleaseAndFinish(
    listState,
    removedNode,
    targetIndex,
    N,
    "two-pass",
    survivingOrder,
    context,
  )
}

function* emitDetachReleaseAndFinish(
  listState: LinkedListState,
  removedNode: LinkedListNode,
  targetIndex: number,
  requestedN: number,
  strategy: "one-pass" | "two-pass",
  survivingOrder: NodeId[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  yield context.record({
    type: "linkedList.nodeDetached",
    locationKey: "unlink",
    payload: {
      node: removedNode,
      orderedNodeIds: survivingOrder,
      detail: {
        label: `Detach ${removedNode.id} (${removedNode.value})`,
        detail: `Removed node ${removedNode.id} from active chain; pending simulated release.`,
      },
    },
  })

  yield context.record({
    type: "linkedList.sizeUpdated",
    locationKey: "unlink",
    metricDeltas: { sizeUpdates: 1 },
    payload: {
      previousSize: survivingOrder.length + 1,
      newSize: survivingOrder.length,
      orderedNodeIds: survivingOrder,
      detail: {
        label: `Size -> ${survivingOrder.length}`,
        detail: `List size decremented cleanly from ${survivingOrder.length + 1} to ${survivingOrder.length}.`,
      },
    },
  })

  yield context.record({
    type: "linkedList.nodeReleased",
    locationKey: "unlink",
    metricDeltas: { nodeReleases: 1 },
    payload: {
      nodeId: removedNode.id,
      value: removedNode.value,
      simulatedAddress: removedNode.simulatedAddress,
      detail: {
        label: `Simulated release: ${removedNode.id} (${removedNode.value})`,
        detail: `Recorded simulated memory release of ${removedNode.id} at 0x${removedNode.simulatedAddress.toString(16).toUpperCase()}.`,
      },
    },
  })

  const finalValues = survivingOrder.map((id) => listState.nodes[id]!.value)
  const result = {
    operationKind: "remove-nth-node-from-end" as const,
    strategy,
    requestedN,
    removedIndex: targetIndex,
    removedNodeId: removedNode.id,
    removedValue: removedNode.value,
    removedSimulatedAddress: removedNode.simulatedAddress,
    finalHead: listState.head,
    finalTail: listState.tail,
    finalSize: survivingOrder.length,
    finalValues,
    finalOrderedNodeIds: survivingOrder,
    status: "removed" as const,
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "unlink",
    payload: {
      list: listState,
      orderedNodeIds: survivingOrder,
      result,
      detail: {
        label: `Removed ${removedNode.id} (N=${requestedN}, index=${targetIndex})`,
        detail: `Remaining values: [${finalValues.join(", ")}] with 0 allocations and 1 simulated release.`,
      },
    },
  })
}
