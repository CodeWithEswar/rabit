import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { cloneLinkedListState } from "../../../structures/linked-list/factory"
import {
  collectOrderedValuesFromState,
  computeSafeReachableOrder,
} from "../../../structures/linked-list/mutations"
import {
  beginLinkedListTransaction,
  finalizeLinkedListTransaction,
} from "../../../structures/linked-list/transactions"
import type {
  LinkedListNode,
  LinkedListReversalResult,
  NodeId,
} from "../../../structures/linked-list/types"
import {
  LINKED_LIST_REVERSAL_LIMITS,
  isReversalModeCompatibleWithKind,
  linkedListReversalInputSchema,
  normalizeLinkedListReversalMode,
  type LinkedListReversalInput,
} from "./schema"

export function* executeLinkedListReversal(
  rawInput: LinkedListReversalInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const input = linkedListReversalInputSchema.parse(rawInput)
  const requestedVariant =
    variant && variant !== "default" ? variant : undefined
  const mode = normalizeLinkedListReversalMode(input.mode ?? requestedVariant, input.kind)
  if (!isReversalModeCompatibleWithKind(mode, input.kind)) {
    throw new Error(
      `Reversal strategy "${mode}" is unsupported on "${input.kind}" linked lists.`,
    )
  }

  const seed = input.seed ?? context.seed ?? LINKED_LIST_REVERSAL_LIMITS.defaultSeed
  const tx = beginLinkedListTransaction({
    values: input.values,
    kind: input.kind,
    seed,
  })
  if (!tx.initialValidation.ok) {
    throw new Error(`[${tx.initialValidation.code}] ${tx.initialValidation.message}`)
  }

  const list = tx.workingList
  const n = list.size
  const sublistStart = input.sublistStart ?? 0
  const sublistEnd = input.sublistEnd ?? n

  if (mode === "sublist") {
    if (sublistStart < 0 || sublistEnd > n || sublistStart > sublistEnd) {
      throw new Error(
        `Invalid half-open interval [${sublistStart}, ${sublistEnd}) for list of size ${n}: requires 0 <= start <= end <= ${n}.`,
      )
    }
  }

  yield context.record({
    type: "execution.started",
    locationKey: "entry",
    payload: {
      inputSummary: `${list.kind}, n=${n}, mode=${mode}`,
      elementCount: n,
    },
  })

  yield context.record({
    type: "linkedList.mutationInitialized",
    locationKey: "entry",
    payload: {
      algorithmKind: "reversal",
      list: cloneLinkedListState(list),
      operation: mode,
      orderedNodeIds: [...tx.initialOrderedNodeIds],
      sublistStart: mode === "sublist" ? sublistStart : undefined,
      sublistEnd: mode === "sublist" ? sublistEnd : undefined,
      detail: {
        label: "Initialize transaction",
        detail: `Prepared in-place ${mode} reversal over ${n} node(s) (0 allocations, 0 releases).`,
      },
    },
  })

  let reversedCount = 0

  if (n === 0 || (mode === "sublist" && sublistEnd - sublistStart <= 1)) {
    const reason =
      n === 0
        ? "Empty list: nothing to reverse."
        : `Sublist interval [${sublistStart}, ${sublistEnd}) has <= 1 node: clean no-op.`
    const noopResult: LinkedListReversalResult = {
      operationKind: "reversal",
      mode,
      reversedCount: 0,
      ...(mode === "sublist"
        ? { sublistRange: { start: sublistStart, end: sublistEnd } }
        : {}),
      finalValues: collectOrderedValuesFromState(list),
      finalOrderedNodeIds: [...tx.initialOrderedNodeIds],
      finalHead: list.head,
      finalTail: list.tail,
      finalSize: list.size,
      status: "noop",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: "complete",
      payload: {
        list: cloneLinkedListState(list),
        orderedNodeIds: [...tx.initialOrderedNodeIds],
        result: noopResult,
        detail: { label: "No-op reversal", detail: reason },
      },
    })
    yield context.record({
      type: "execution.completed",
      locationKey: "complete",
      payload: { summary: reason },
    })
    return
  }

  if (mode === "iterative-singly") {
    const oldHead = list.head!
    let previous: NodeId | null = null
    let current: NodeId | null = oldHead
    const reversedPrefix: NodeId[] = []

    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "init",
      metricDeltas: { pointerAssignments: 1 },
      payload: {
        pointerName: "PREVIOUS",
        fromNodeId: null,
        toNodeId: null,
        detail: { label: "Initialize PREVIOUS", detail: "Set PREVIOUS = null." },
      },
    })
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "init",
      metricDeltas: { pointerAssignments: 1 },
      payload: {
        pointerName: "CURRENT",
        fromNodeId: null,
        toNodeId: current,
        detail: { label: "Initialize CURRENT", detail: `Set CURRENT = head (${current}).` },
      },
    })

    let step = 0
    while (current !== null) {
      step += 1
      const curNode: LinkedListNode = list.nodes[current]!
      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "loop",
        metricDeltas: { nodesVisited: 1, nodeLookups: 1 },
        payload: {
          nodeId: current,
          value: curNode.value,
          visitIndex: step,
          readsValue: false,
          detail: {
            label: `Visit ${current}`,
            detail: `Process CURRENT = ${current} (value = ${curNode.value}).`,
          },
        },
      })

      const nextNodeId = curNode.next
      yield context.record({
        type: "linkedList.temporaryReferenceSaved",
        locationKey: "save_next",
        metricDeltas: {
          nextReferenceReads: 1,
          referenceReads: 1,
          pointerAssignments: 1,
        },
        payload: {
          pointerName: "NEXT",
          targetNodeId: nextNodeId,
          fromNodeId: current,
          field: "next",
          detail: {
            label: `Save NEXT = ${nextNodeId ?? "null"}`,
            detail: `Save temporary NEXT = ${current}.next (${nextNodeId ?? "null"}) before rewiring.`,
          },
        },
      })

      const prevTarget = curNode.next
      curNode.next = previous
      reversedPrefix.unshift(current)
      const suffixOrder: NodeId[] = []
      let scan = nextNodeId
      while (scan && list.nodes[scan]) {
        suffixOrder.push(scan)
        scan = list.nodes[scan]!.next
      }

      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "reverse_link",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: current,
          field: "next",
          previousTargetId: prevTarget,
          newTargetId: previous,
          orderedNodeIds: [...reversedPrefix, ...suffixOrder],
          markReversed: true,
          detail: {
            label: `Flip ${current}.next`,
            detail: `Set ${current}.next = ${previous ?? "null"} (was ${prevTarget ?? "null"}).`,
          },
        },
      })

      const oldPrev = previous
      previous = current
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "advance",
        metricDeltas: { pointerAssignments: 1 },
        payload: {
          pointerName: "PREVIOUS",
          fromNodeId: oldPrev,
          toNodeId: previous,
          detail: { label: "Advance PREVIOUS", detail: `PREVIOUS = ${previous}.` },
        },
      })

      const oldCur = current
      current = nextNodeId
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "advance",
        metricDeltas: { pointerAssignments: 1 },
        payload: {
          pointerName: "CURRENT",
          fromNodeId: oldCur,
          toNodeId: current,
          detail: {
            label: "Advance CURRENT",
            detail: `CURRENT = ${current ?? "null"}.`,
          },
        },
      })

      reversedCount += 1
    }

    list.head = previous
    yield context.record({
      type: "linkedList.headUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousHeadId: oldHead,
        newHeadId: previous,
        orderedNodeIds: computeSafeReachableOrder(list),
        detail: { label: "Update head", detail: `Set head = ${previous ?? "null"}.` },
      },
    })
    list.tail = oldHead
    yield context.record({
      type: "linkedList.tailUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousTailId: previous,
        newTailId: oldHead,
        orderedNodeIds: computeSafeReachableOrder(list),
        detail: { label: "Update tail", detail: `Set tail = ${oldHead}.` },
      },
    })
  } else if (mode === "recursive-singly") {
    const oldHead = list.head!
    const idOrder = [...tx.initialOrderedNodeIds]
    let frameSeq = 0

    function* reverseRec(
      nodeId: NodeId,
      index: number,
      parentFrameId: string | null,
    ): Generator<ExecutionEvent, NodeId, void> {
      frameSeq += 1
      const frameId = `rev-frame-${frameSeq}`
      const curNode = list.nodes[nodeId]!
      const sliceVals = idOrder.slice(index).map((id) => list.nodes[id]!.value)

      yield context.record({
        type: "recursion.entered",
        locationKey: "rec_enter",
        payload: {
          frameId,
          parentId: parentFrameId,
          depth: index + 1,
          functionName: `reverse(${nodeId})`,
          lo: index,
          hi: n - 1,
          values: sliceVals,
          side: parentFrameId === null ? "root" : "left",
        },
      })

      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "rec_enter",
        metricDeltas: { nodesVisited: 1, nodeLookups: 1 },
        payload: {
          nodeId,
          value: curNode.value,
          visitIndex: index + 1,
          readsValue: false,
          detail: {
            label: `Call reverse(${nodeId})`,
            detail: `Push frame depth ${index + 1} for ${nodeId} (value ${curNode.value}).`,
          },
        },
      })

      const successorId = curNode.next
      yield context.record({
        type: "linkedList.temporaryReferenceSaved",
        locationKey: "rec_base",
        metricDeltas: {
          nextReferenceReads: 1,
          referenceReads: 1,
          pointerAssignments: 1,
        },
        payload: {
          pointerName: "SUCCESSOR",
          targetNodeId: successorId,
          fromNodeId: nodeId,
          field: "next",
          detail: {
            label: `Inspect ${nodeId}.next`,
            detail: `${nodeId}.next = ${successorId ?? "null"}.`,
          },
        },
      })

      if (successorId === null) {
        yield context.record({
          type: "recursion.base_case",
          locationKey: "rec_base",
          payload: {
            frameId,
            lo: index,
            hi: index,
            value: curNode.value,
          },
        })
        yield context.record({
          type: "recursion.returned",
          locationKey: "rec_base",
          payload: {
            frameId,
            parentId: parentFrameId,
            depth: index + 1,
            lo: index,
            hi: index,
            sortedValues: [curNode.value],
          },
        })
        reversedCount += 1
        return nodeId
      }

      const childSeqId = `rev-frame-${frameSeq + 1}`
      yield context.record({
        type: "recursion.child_started",
        locationKey: "rec_call",
        payload: {
          parentId: frameId,
          childId: childSeqId,
          branch: "left",
          lo: index + 1,
          hi: n - 1,
        },
      })

      const newHead = yield* reverseRec(successorId, index + 1, frameId)

      yield context.record({
        type: "recursion.child_completed",
        locationKey: "rec_call",
        payload: {
          parentId: frameId,
          childId: childSeqId,
          branch: "left",
          lo: index + 1,
          hi: n - 1,
        },
      })

      const succNode = list.nodes[successorId]!
      const oldSuccNext = succNode.next
      succNode.next = nodeId
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "rec_unwind",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: successorId,
          field: "next",
          previousTargetId: oldSuccNext,
          newTargetId: nodeId,
          markReversed: true,
          orderedNodeIds: idOrder
            .slice(index + 1)
            .reverse()
            .concat([nodeId]),
          detail: {
            label: `Unwind: ${successorId}.next = ${nodeId}`,
            detail: `Reversed child link: set ${successorId}.next = ${nodeId}.`,
          },
        },
      })

      const oldCurNext = curNode.next
      curNode.next = null
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "rec_unwind",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId,
          field: "next",
          previousTargetId: oldCurNext,
          newTargetId: null,
          markReversed: true,
          detail: {
            label: `Clear ${nodeId}.next = null`,
            detail: `Terminate partial reversed tail: ${nodeId}.next = null.`,
          },
        },
      })

      const reversedTailValues = sliceVals.slice().reverse()
      yield context.record({
        type: "recursion.returned",
        locationKey: "rec_return",
        payload: {
          frameId,
          parentId: parentFrameId,
          depth: index + 1,
          lo: index,
          hi: n - 1,
          sortedValues: reversedTailValues,
        },
      })
      reversedCount += 1
      return newHead
    }

    const newHeadId = yield* reverseRec(oldHead, 0, null)
    list.head = newHeadId
    yield context.record({
      type: "linkedList.headUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousHeadId: oldHead,
        newHeadId,
        orderedNodeIds: computeSafeReachableOrder(list),
        detail: { label: "Update head", detail: `Set head = ${newHeadId}.` },
      },
    })
    list.tail = oldHead
    yield context.record({
      type: "linkedList.tailUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousTailId: newHeadId,
        newTailId: oldHead,
        orderedNodeIds: computeSafeReachableOrder(list),
        detail: { label: "Update tail", detail: `Set tail = ${oldHead}.` },
      },
    })
  } else if (mode === "circular-singly") {
    const oldHead = list.head!
    const oldTail = list.tail!
    let previous: NodeId = oldTail
    let current: NodeId = oldHead
    let step = 0

    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "init",
      metricDeltas: { pointerAssignments: 1 },
      payload: {
        pointerName: "PREVIOUS",
        fromNodeId: null,
        toNodeId: previous,
        detail: { label: "Initialize PREVIOUS = tail", detail: `Set PREVIOUS = ${previous}.` },
      },
    })
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "init",
      metricDeltas: { pointerAssignments: 1 },
      payload: {
        pointerName: "CURRENT",
        fromNodeId: null,
        toNodeId: current,
        detail: { label: "Initialize CURRENT = head", detail: `Set CURRENT = ${current}.` },
      },
    })

    do {
      step += 1
      const curNode = list.nodes[current]!
      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "loop",
        metricDeltas: { nodesVisited: 1, nodeLookups: 1 },
        payload: {
          nodeId: current,
          value: curNode.value,
          visitIndex: step,
          readsValue: false,
          detail: {
            label: `Visit ${current}`,
            detail: `Process ring node ${current} (value = ${curNode.value}).`,
          },
        },
      })

      const nextNodeId = curNode.next!
      yield context.record({
        type: "linkedList.temporaryReferenceSaved",
        locationKey: "save_next",
        metricDeltas: {
          nextReferenceReads: 1,
          referenceReads: 1,
          pointerAssignments: 1,
        },
        payload: {
          pointerName: "NEXT",
          targetNodeId: nextNodeId,
          fromNodeId: current,
          field: "next",
          detail: { label: `Save NEXT = ${nextNodeId}`, detail: `Save ${current}.next = ${nextNodeId}.` },
        },
      })

      const oldTarget = curNode.next
      curNode.next = previous
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "reverse_link",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: current,
          field: "next",
          previousTargetId: oldTarget,
          newTargetId: previous,
          markReversed: true,
          detail: {
            label: `Flip ${current}.next`,
            detail: `Set ${current}.next = ${previous} around circular ring.`,
          },
        },
      })

      previous = current
      current = nextNodeId
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "advance",
        metricDeltas: { pointerAssignments: 1 },
        payload: {
          pointerName: "PREVIOUS",
          fromNodeId: null,
          toNodeId: previous,
          detail: { label: "Advance PREVIOUS", detail: `PREVIOUS = ${previous}.` },
        },
      })
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "advance",
        metricDeltas: { pointerAssignments: 1 },
        payload: {
          pointerName: "CURRENT",
          fromNodeId: null,
          toNodeId: current,
          detail: { label: "Advance CURRENT", detail: `CURRENT = ${current}.` },
        },
      })

      reversedCount += 1
    } while (current !== oldHead && step < n)

    list.head = oldTail
    list.tail = oldHead
    const finalOrder = computeSafeReachableOrder(list)
    yield context.record({
      type: "linkedList.headUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousHeadId: oldHead,
        newHeadId: oldTail,
        orderedNodeIds: finalOrder,
        detail: { label: "Swap head = oldTail", detail: `Set head = ${oldTail}.` },
      },
    })
    yield context.record({
      type: "linkedList.tailUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousTailId: oldTail,
        newTailId: oldHead,
        orderedNodeIds: finalOrder,
        detail: { label: "Swap tail = oldHead", detail: `Set tail = ${oldHead}.` },
      },
    })
  } else if (mode === "iterative-doubly" || mode === "circular-doubly") {
    const oldHead = list.head!
    const oldTail = list.tail!
    const circular = mode === "circular-doubly"
    let current: NodeId | null = oldHead
    let step = 0

    while (current !== null && step < n) {
      step += 1
      const curNode: LinkedListNode = list.nodes[current]!
      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "loop",
        metricDeltas: { nodesVisited: 1, nodeLookups: 1 },
        payload: {
          nodeId: current,
          value: curNode.value,
          visitIndex: step,
          readsValue: false,
          detail: {
            label: `Visit ${current}`,
            detail: `Exchange next and prev on ${current} (${curNode.value}).`,
          },
        },
      })

      const originalNext = curNode.next
      const originalPrev = curNode.prev ?? null

      yield context.record({
        type: "linkedList.temporaryReferenceSaved",
        locationKey: "save_next",
        metricDeltas: {
          nextReferenceReads: 1,
          referenceReads: 1,
          pointerAssignments: 1,
        },
        payload: {
          pointerName: "NEXT",
          targetNodeId: originalNext,
          fromNodeId: current,
          field: "next",
          detail: {
            label: "Save originalNext",
            detail: `Save NEXT = ${current}.next (${originalNext ?? "null"}).`,
          },
        },
      })

      yield context.record({
        type: "linkedList.temporaryReferenceSaved",
        locationKey: "save_next",
        metricDeltas: {
          prevReferenceReads: 1,
          referenceReads: 1,
          pointerAssignments: 1,
        },
        payload: {
          pointerName: "PREVIOUS",
          targetNodeId: originalPrev,
          fromNodeId: current,
          field: "prev",
          detail: {
            label: "Save originalPrev",
            detail: `Save PREVIOUS = ${current}.prev (${originalPrev ?? "null"}).`,
          },
        },
      })

      curNode.next = originalPrev
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "reverse_link",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: current,
          field: "next",
          previousTargetId: originalNext,
          newTargetId: originalPrev,
          markReversed: true,
          detail: {
            label: `Set ${current}.next = ${originalPrev ?? "null"}`,
            detail: `Exchange ${current}.next to saved originalPrev.`,
          },
        },
      })

      curNode.prev = originalNext
      yield context.record({
        type: "linkedList.reciprocalReferenceUpdated",
        locationKey: "reverse_link",
        metricDeltas: { referenceWrites: 1, prevReferenceWrites: 1 },
        payload: {
          nodeId: current,
          field: "prev",
          previousTargetId: originalPrev,
          newTargetId: originalNext,
          markReversed: true,
          detail: {
            label: `Set ${current}.prev = ${originalNext ?? "null"}`,
            detail: `Exchange ${current}.prev to saved originalNext.`,
          },
        },
      })

      current = originalNext
      reversedCount += 1
      if (circular && current === oldHead) break
    }

    list.head = oldTail
    list.tail = oldHead
    const finalOrder = computeSafeReachableOrder(list)
    yield context.record({
      type: "linkedList.headUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousHeadId: oldHead,
        newHeadId: oldTail,
        orderedNodeIds: finalOrder,
        detail: { label: "Swap head = oldTail", detail: `Set head = ${oldTail}.` },
      },
    })
    yield context.record({
      type: "linkedList.tailUpdated",
      locationKey: "update_boundaries",
      metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousTailId: oldTail,
        newTailId: oldHead,
        orderedNodeIds: finalOrder,
        detail: { label: "Swap tail = oldHead", detail: `Set tail = ${oldHead}.` },
      },
    })
  } else {
    let beforeStart: NodeId | null = null
    let cursor: NodeId = list.head!

    for (let i = 0; i < sublistStart; i++) {
      const curNode = list.nodes[cursor]!
      const nextId = curNode.next!
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "search",
        metricDeltas: {
          nodesVisited: 1,
          nodeLookups: 1,
          nextReferenceReads: 1,
          referenceReads: 1,
        },
        payload: {
          fromNodeId: cursor,
          field: "next",
          toNodeId: nextId,
          detail: {
            label: "Discover sublist start",
            detail: `Walk ${cursor}.next -> ${nextId} toward start = ${sublistStart}.`,
          },
        },
      })
      beforeStart = cursor
      cursor = nextId
    }

    const sublistOldFirst = cursor
    let previous: NodeId | null = null
    let cur: NodeId | null = sublistOldFirst
    const count = sublistEnd - sublistStart

    for (let step = 0; step < count && cur; step++) {
      const curNode: LinkedListNode = list.nodes[cur]!
      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "loop",
        metricDeltas: { nodesVisited: 1, nodeLookups: 1 },
        payload: {
          nodeId: cur,
          value: curNode.value,
          visitIndex: step + 1,
          readsValue: false,
          detail: {
            label: `Reverse sublist node ${cur}`,
            detail: `Process sublist element ${step + 1}/${count}: ${cur} (${curNode.value}).`,
          },
        },
      })

      const nextNodeId = curNode.next
      yield context.record({
        type: "linkedList.temporaryReferenceSaved",
        locationKey: "save_next",
        metricDeltas: {
          nextReferenceReads: 1,
          referenceReads: 1,
          pointerAssignments: 1,
        },
        payload: {
          pointerName: "NEXT",
          targetNodeId: nextNodeId,
          fromNodeId: cur,
          field: "next",
          detail: { label: "Save NEXT", detail: `NEXT = ${nextNodeId ?? "null"}.` },
        },
      })

      const prevTarget = curNode.next
      curNode.next = previous
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "reverse_link",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: cur,
          field: "next",
          previousTargetId: prevTarget,
          newTargetId: previous,
          markReversed: true,
          detail: {
            label: `Reverse ${cur}.next`,
            detail: `Set ${cur}.next = ${previous ?? "null"}.`,
          },
        },
      })

      previous = cur
      cur = nextNodeId
      reversedCount += 1
    }

    const afterEnd = cur
    const sublistNewFirst = previous!

    if (beforeStart !== null) {
      const beforeNode = list.nodes[beforeStart]!
      const oldBeforeNext = beforeNode.next
      beforeNode.next = sublistNewFirst
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "update_boundaries",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: beforeStart,
          field: "next",
          previousTargetId: oldBeforeNext,
          newTargetId: sublistNewFirst,
          detail: { label: "Reconnect prefix boundary", detail: `Set ${beforeStart}.next = ${sublistNewFirst}.` },
        },
      })
    } else {
      const oldHead = list.head
      list.head = sublistNewFirst
      yield context.record({
        type: "linkedList.headUpdated",
        locationKey: "update_boundaries",
        metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
        payload: {
          previousHeadId: oldHead,
          newHeadId: sublistNewFirst,
          detail: { label: "Update head to sublist head", detail: `start = 0: move head to ${sublistNewFirst}.` },
        },
      })
    }

    const firstNode = list.nodes[sublistOldFirst]!
    const oldTailNext = firstNode.next
    firstNode.next = afterEnd
    yield context.record({
      type: "linkedList.referenceWritten",
      locationKey: "update_boundaries",
      metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
      payload: {
        nodeId: sublistOldFirst,
        field: "next",
        previousTargetId: oldTailNext,
        newTargetId: afterEnd,
        orderedNodeIds: computeSafeReachableOrder(list),
        detail: { label: "Reconnect suffix boundary", detail: `Set ${sublistOldFirst}.next = ${afterEnd ?? "null"}.` },
      },
    })

    if (sublistEnd === n) {
      const oldTail = list.tail
      list.tail = sublistOldFirst
      yield context.record({
        type: "linkedList.tailUpdated",
        locationKey: "update_boundaries",
        metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
        payload: {
          previousTailId: oldTail,
          newTailId: sublistOldFirst,
          orderedNodeIds: computeSafeReachableOrder(list),
          detail: { label: "Update tail to sublist end", detail: `end = ${n}: move tail to ${sublistOldFirst}.` },
        },
      })
    }
  }

  const finalValidation = finalizeLinkedListTransaction(tx)
  if (!finalValidation.ok) {
    throw new Error(`Post-reversal invariant failure: ${finalValidation.message}`)
  }

  const finalOrderedIds = computeSafeReachableOrder(list)
  const finalValues = collectOrderedValuesFromState(list)
  const result: LinkedListReversalResult = {
    operationKind: "reversal",
    mode,
    reversedCount,
    ...(mode === "sublist"
      ? { sublistRange: { start: sublistStart, end: sublistEnd } }
      : {}),
    finalValues,
    finalOrderedNodeIds: finalOrderedIds,
    finalHead: list.head,
    finalTail: list.tail,
    finalSize: list.size,
    status: "reversed",
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "complete",
    payload: {
      list: cloneLinkedListState(list),
      orderedNodeIds: finalOrderedIds,
      result,
      detail: {
        label: "Reversal complete",
        detail: `Reversed ${reversedCount} node(s) in place (0 allocations, 0 releases).`,
      },
    },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "complete",
    payload: { summary: `Completed ${mode} reversal (${reversedCount} node(s)).` },
  })
}
