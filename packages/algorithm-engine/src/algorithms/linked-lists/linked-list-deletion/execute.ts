import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  isCircularLinkedListKind,
  linkedListSupportsPrev,
} from "../../../structures/linked-list/allocator"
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
  LinkedListDeletionResult,
  LinkedListNode,
  NodeId,
} from "../../../structures/linked-list/types"
import {
  LINKED_LIST_DELETION_LIMITS,
  linkedListDeletionInputSchema,
  normalizeLinkedListDeletionMode,
  type LinkedListDeletionInput,
} from "./schema"

export function* executeLinkedListDeletion(
  rawInput: LinkedListDeletionInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const input = linkedListDeletionInputSchema.parse(rawInput)
  const mode = normalizeLinkedListDeletionMode(input.mode ?? variant)
  const seed = input.seed ?? context.seed ?? LINKED_LIST_DELETION_LIMITS.defaultSeed

  const tx = beginLinkedListTransaction({
    values: input.values,
    kind: input.kind,
    seed,
  })
  if (!tx.initialValidation.ok) {
    throw new Error(`[${tx.initialValidation.code}] ${tx.initialValidation.message}`)
  }

  const list = tx.workingList
  const circular = isCircularLinkedListKind(list.kind)
  const doubly = linkedListSupportsPrev(list.kind)
  const originalSize = list.size

  if (mode === "index") {
    if (originalSize === 0) {
      throw new Error("Invalid deletion index: list is empty (no valid indices in [0, -1]).")
    }
    const idx = input.deleteIndex ?? 0
    if (idx < 0 || idx >= originalSize) {
      throw new Error(
        `Invalid deletion index ${idx}: valid range for size ${originalSize} is [0, ${originalSize - 1}].`,
      )
    }
  }

  if (mode === "selected-node") {
    const targetId = input.selectedNodeId ?? ""
    if (!targetId || !list.nodes[targetId]) {
      throw new Error(`Missing or unknown target node identity "${targetId}" for deletion.`)
    }
  }

  const removedNodes: LinkedListDeletionResult["removedNodes"] = []

  yield context.record({
    type: "execution.started",
    locationKey: "entry",
    payload: {
      inputSummary: `${list.kind}, n=${originalSize}, mode=${mode}`,
      elementCount: originalSize,
    },
  })

  yield context.record({
    type: "linkedList.mutationInitialized",
    locationKey: "entry",
    payload: {
      algorithmKind: "deletion",
      list: cloneLinkedListState(list),
      operation: mode,
      orderedNodeIds: [...tx.initialOrderedNodeIds],
      selectedNodeId: input.selectedNodeId ?? null,
      target: input.target,
      deleteIndex: input.deleteIndex,
      detail: {
        label: "Initialize transaction",
        detail: `Prepared transactional snapshot for ${mode} deletion.`,
      },
    },
  })

  function* detachAndReleaseSingleNode(
    targetId: NodeId,
    knownPredecessorId: NodeId | null,
  ): Generator<ExecutionEvent, void, void> {
    const targetNode = list.nodes[targetId]
    if (!targetNode) return

    const successorId = targetNode.next
    yield context.record({
      type: "linkedList.temporaryReferenceSaved",
      locationKey: "save_succ",
      metricDeltas: {
        nextReferenceReads: 1,
        referenceReads: 1,
        pointerAssignments: 1,
      },
      payload: {
        pointerName: "SUCCESSOR",
        targetNodeId: successorId,
        fromNodeId: targetId,
        field: "next",
        detail: {
          label: "Save successor",
          detail: `Save SUCCESSOR = ${targetId}.next (${successorId ?? "null"}) before detaching.`,
        },
      },
    })

    if (list.size === 1) {
      const oldHead = list.head
      const oldTail = list.tail
      list.head = null
      yield context.record({
        type: "linkedList.headUpdated",
        locationKey: "update_head",
        metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
        payload: {
          previousHeadId: oldHead,
          newHeadId: null,
          orderedNodeIds: [],
          detail: { label: "Clear head", detail: "Singleton deletion sets head = null." },
        },
      })
      list.tail = null
      yield context.record({
        type: "linkedList.tailUpdated",
        locationKey: "update_tail",
        metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
        payload: {
          previousTailId: oldTail,
          newTailId: null,
          orderedNodeIds: [],
          detail: { label: "Clear tail", detail: "Singleton deletion sets tail = null." },
        },
      })
    } else {
      const isRemovingHead = targetId === list.head
      const isRemovingTail = targetId === list.tail
      const predId: NodeId | null = isRemovingHead
        ? circular
          ? list.tail
          : null
        : knownPredecessorId
      const nextId: NodeId | null = isRemovingTail
        ? circular
          ? list.head
          : null
        : successorId

      if (predId !== null) {
        const predNode = list.nodes[predId]!
        const oldPredNext = predNode.next
        predNode.next = nextId
        const provisionalHead = isRemovingHead ? nextId : list.head
        yield context.record({
          type: "linkedList.referenceWritten",
          locationKey: "reconnect_pred",
          metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
          payload: {
            nodeId: predId,
            field: "next",
            previousTargetId: oldPredNext,
            newTargetId: nextId,
            orderedNodeIds: computeSafeReachableOrder({ ...list, head: provisionalHead }),
            detail: {
              label: "Reconnect predecessor",
              detail: `Set ${predId}.next = ${nextId ?? "null"} bypassing ${targetId}.`,
            },
          },
        })
      }

      if (doubly && nextId !== null) {
        const succNode = list.nodes[nextId]!
        const oldSuccPrev = succNode.prev ?? null
        succNode.prev = predId
        const provisionalHead = isRemovingHead ? nextId : list.head
        yield context.record({
          type: "linkedList.reciprocalReferenceUpdated",
          locationKey: "reconnect_succ",
          metricDeltas: { referenceWrites: 1, prevReferenceWrites: 1 },
          payload: {
            nodeId: nextId,
            field: "prev",
            previousTargetId: oldSuccPrev,
            newTargetId: predId,
            orderedNodeIds: computeSafeReachableOrder({ ...list, head: provisionalHead }),
            detail: {
              label: "Reconnect successor prev",
              detail: `Set ${nextId}.prev = ${predId ?? "null"}.`,
            },
          },
        })
      }

      if (isRemovingHead) {
        const oldHead = list.head
        list.head = nextId
        yield context.record({
          type: "linkedList.headUpdated",
          locationKey: "update_head",
          metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
          payload: {
            previousHeadId: oldHead,
            newHeadId: nextId,
            orderedNodeIds: computeSafeReachableOrder(list),
            detail: {
              label: "Advance head",
              detail: `Move head from ${oldHead ?? "null"} to ${nextId ?? "null"}.`,
            },
          },
        })
      }

      if (isRemovingTail) {
        const oldTail = list.tail
        list.tail = predId
        yield context.record({
          type: "linkedList.tailUpdated",
          locationKey: "update_tail",
          metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
          payload: {
            previousTailId: oldTail,
            newTailId: predId,
            orderedNodeIds: computeSafeReachableOrder(list),
            detail: {
              label: "Update tail",
              detail: `Retreat tail from ${oldTail ?? "null"} to ${predId ?? "null"}.`,
            },
          },
        })
      }
    }

    const snapshotNode = { ...targetNode }
    delete list.nodes[targetId]
    const remainingOrder = computeSafeReachableOrder(list)
    yield context.record({
      type: "linkedList.nodeDetached",
      locationKey: "detach",
      payload: {
        node: snapshotNode,
        orderedNodeIds: remainingOrder,
        detail: {
          label: `Detach ${targetId}`,
          detail: `Detached ${targetId} (${snapshotNode.value}) cleanly from active links.`,
        },
      },
    })

    const prevSize = list.size
    list.size = prevSize - 1
    yield context.record({
      type: "linkedList.sizeUpdated",
      locationKey: "detach",
      metricDeltas: { sizeUpdates: 1 },
      payload: {
        previousSize: prevSize,
        newSize: list.size,
        orderedNodeIds: remainingOrder,
        detail: {
          label: "Decrement size",
          detail: `Updated size from ${prevSize} to ${list.size}.`,
        },
      },
    })

    yield context.record({
      type: "linkedList.nodeReleased",
      locationKey: "release",
      metricDeltas: { nodeReleases: 1 },
      payload: {
        nodeId: snapshotNode.id,
        value: snapshotNode.value,
        simulatedAddress: snapshotNode.simulatedAddress,
        detail: {
          label: `Release ${snapshotNode.id}`,
          detail: `Recorded simulated memory release of ${snapshotNode.id} (${snapshotNode.value}).`,
        },
      },
    })

    removedNodes.push({
      id: snapshotNode.id,
      value: snapshotNode.value,
      simulatedAddress: snapshotNode.simulatedAddress,
    })
  }

  if (originalSize === 0) {
    const emptyResult: LinkedListDeletionResult = {
      operationKind: "deletion",
      mode,
      removedCount: 0,
      removedNodes: [],
      finalValues: [],
      finalOrderedNodeIds: [],
      finalHead: null,
      finalTail: null,
      finalSize: 0,
      status: "empty",
      failureReason: "Empty list: no node to delete; list remained unchanged.",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: "complete",
      payload: {
        list: cloneLinkedListState(list),
        orderedNodeIds: [],
        result: emptyResult,
        detail: {
          label: "Empty list (no-op)",
          detail: emptyResult.failureReason!,
        },
      },
    })
    yield context.record({
      type: "execution.completed",
      locationKey: "complete",
      payload: { summary: emptyResult.failureReason! },
    })
    return
  }

  if (mode === "head") {
    const headId = list.head!
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "locate",
      metricDeltas: { nodeLookups: 1, nodesVisited: 1, pointerAssignments: 1 },
      payload: {
        pointerName: "TARGET",
        fromNodeId: null,
        toNodeId: headId,
        detail: {
          label: "Target head node",
          detail: `Select head node ${headId} for Θ(1) detachment.`,
        },
      },
    })
    yield* detachAndReleaseSingleNode(headId, circular ? list.tail : null)
  } else if (mode === "tail") {
    const tailId = list.tail!
    if (list.size === 1) {
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "locate",
        metricDeltas: { nodeLookups: 1, nodesVisited: 1, pointerAssignments: 1 },
        payload: {
          pointerName: "TARGET",
          fromNodeId: null,
          toNodeId: tailId,
          detail: {
            label: "Target singleton tail",
            detail: `Singleton tail ${tailId} also equals head.`,
          },
        },
      })
      yield* detachAndReleaseSingleNode(tailId, null)
    } else if (doubly) {
      const predId = list.nodes[tailId]!.prev ?? null
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "locate",
        metricDeltas: {
          nodeLookups: 1,
          nodesVisited: 1,
          prevReferenceReads: 1,
          referenceReads: 1,
        },
        payload: {
          fromNodeId: tailId,
          field: "prev",
          toNodeId: predId,
          detail: {
            label: "Locate predecessor via prev",
            detail: `Doubly tail deletion reads ${tailId}.prev -> ${predId} in Θ(1).`,
          },
        },
      })
      yield* detachAndReleaseSingleNode(tailId, predId)
    } else {
      let prev = list.head!
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "locate",
        metricDeltas: { nodeLookups: 1, pointerAssignments: 1 },
        payload: {
          pointerName: "PREVIOUS",
          fromNodeId: null,
          toNodeId: prev,
          detail: {
            label: "Start predecessor search",
            detail: `Tail metadata does not provide tail.prev in singly lists; walk from ${prev}.`,
          },
        },
      })
      while (list.nodes[prev]!.next !== tailId) {
        const nextId = list.nodes[prev]!.next!
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "locate",
          metricDeltas: {
            nodesVisited: 1,
            nextReferenceReads: 1,
            referenceReads: 1,
            comparisons: 1,
          },
          payload: {
            fromNodeId: prev,
            field: "next",
            toNodeId: nextId,
            detail: {
              label: "Check previous.next !== tail",
              detail: `${prev}.next (${nextId}) !== ${tailId}: advance PREVIOUS.`,
            },
          },
        })
        const oldPrev = prev
        prev = nextId
        yield context.record({
          type: "linkedList.pointerMoved",
          locationKey: "locate",
          metricDeltas: { pointerAssignments: 1, nodeLookups: 1 },
          payload: {
            pointerName: "PREVIOUS",
            fromNodeId: oldPrev,
            toNodeId: prev,
            detail: {
              label: "Advance PREVIOUS",
              detail: `Move PREVIOUS to ${prev}.`,
            },
          },
        })
      }
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "locate",
        metricDeltas: {
          nodesVisited: 1,
          nextReferenceReads: 1,
          referenceReads: 1,
          comparisons: 1,
        },
        payload: {
          fromNodeId: prev,
          field: "next",
          toNodeId: tailId,
          detail: {
            label: "Confirmed tail predecessor",
            detail: `${prev}.next === ${tailId}; ready to detach tail.`,
          },
        },
      })
      yield* detachAndReleaseSingleNode(tailId, prev)
    }
  } else if (mode === "index") {
    const p = input.deleteIndex ?? 0
    if (p === 0) {
      yield* detachAndReleaseSingleNode(list.head!, circular ? list.tail : null)
    } else {
      let prev = list.head!
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "locate",
        metricDeltas: { nodeLookups: 1, pointerAssignments: 1 },
        payload: {
          pointerName: "PREVIOUS",
          fromNodeId: null,
          toNodeId: prev,
          detail: {
            label: "Initialize predecessor",
            detail: `Walk from head (${prev}) to index ${p - 1}.`,
          },
        },
      })
      for (let i = 0; i < p - 1; i++) {
        const nextId = list.nodes[prev]!.next!
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "locate",
          metricDeltas: { nodesVisited: 1, nextReferenceReads: 1, referenceReads: 1 },
          payload: {
            fromNodeId: prev,
            field: "next",
            toNodeId: nextId,
            detail: {
              label: "Walk forward",
              detail: `Read ${prev}.next -> ${nextId}.`,
            },
          },
        })
        const fromId = prev
        prev = nextId
        yield context.record({
          type: "linkedList.pointerMoved",
          locationKey: "locate",
          metricDeltas: { nodeLookups: 1, pointerAssignments: 1 },
          payload: {
            pointerName: "PREVIOUS",
            fromNodeId: fromId,
            toNodeId: prev,
            detail: {
              label: "Move PREVIOUS",
              detail: `PREVIOUS = ${prev}.`,
            },
          },
        })
      }
      const targetId = list.nodes[prev]!.next!
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "locate",
        metricDeltas: { nodesVisited: 1, nextReferenceReads: 1, referenceReads: 1 },
        payload: {
          fromNodeId: prev,
          field: "next",
          toNodeId: targetId,
          detail: {
            label: "Target identified",
            detail: `Target at index ${p} is ${targetId} (${prev}.next).`,
          },
        },
      })
      yield* detachAndReleaseSingleNode(targetId, prev)
    }
  } else if (mode === "selected-node") {
    const targetId = input.selectedNodeId!
    if (targetId === list.head) {
      yield* detachAndReleaseSingleNode(targetId, circular ? list.tail : null)
    } else if (doubly) {
      const predId = list.nodes[targetId]!.prev ?? null
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "locate",
        metricDeltas: {
          nodeLookups: 1,
          nodesVisited: 1,
          prevReferenceReads: 1,
          referenceReads: 1,
        },
        payload: {
          fromNodeId: targetId,
          field: "prev",
          toNodeId: predId,
          detail: {
            label: "Read selected.prev",
            detail: `Doubly selected node exposes predecessor ${predId ?? "null"} in Θ(1).`,
          },
        },
      })
      yield* detachAndReleaseSingleNode(targetId, predId)
    } else {
      let prev: NodeId | null = list.head
      while (prev && list.nodes[prev]!.next !== targetId) {
        const nextId = list.nodes[prev]!.next
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "locate",
          metricDeltas: {
            nodesVisited: 1,
            nextReferenceReads: 1,
            referenceReads: 1,
            comparisons: 1,
          },
          payload: {
            fromNodeId: prev,
            field: "next",
            toNodeId: nextId,
            detail: {
              label: "Locate predecessor",
              detail: `Compare ${prev}.next (${nextId ?? "null"}) with ${targetId}.`,
            },
          },
        })
        prev = nextId
        if (!prev || (circular && prev === list.head)) break
      }
      yield* detachAndReleaseSingleNode(targetId, prev)
    }
  } else if (mode === "first-value") {
    const targetVal = input.target ?? LINKED_LIST_DELETION_LIMITS.defaultTarget
    let cur: NodeId | null = list.head
    let prev: NodeId | null = circular ? list.tail : null
    let foundId: NodeId | null = null

    for (let step = 0; step < originalSize && cur; step++) {
      const curNode: LinkedListNode | undefined = list.nodes[cur]
      if (!curNode) break
      const isMatch = curNode.value === targetVal
      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "locate",
        metricDeltas: {
          nodeLookups: 1,
          nodesVisited: 1,
          valueReads: 1,
          comparisons: 1,
        },
        payload: {
          nodeId: cur,
          value: curNode.value,
          visitIndex: step + 1,
          readsValue: true,
          detail: {
            label: isMatch ? `Matched ${targetVal}` : `Check ${cur}`,
            detail: isMatch
              ? `Node ${cur} matches value ${targetVal}; stop scan and detach.`
              : `Read ${cur}.value (${curNode.value}) !== ${targetVal}.`,
          },
        },
      })
      if (isMatch) {
        foundId = cur
        break
      }
      const nextId: NodeId | null = curNode.next
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "locate",
        metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
        payload: {
          fromNodeId: cur,
          field: "next",
          toNodeId: nextId,
          detail: {
            label: "Advance cursor",
            detail: `Follow ${cur}.next -> ${nextId ?? "null"}.`,
          },
        },
      })
      prev = cur
      cur = nextId
    }

    if (foundId) {
      yield* detachAndReleaseSingleNode(foundId, prev)
    }
  } else {
    const targetVal = input.target ?? LINKED_LIST_DELETION_LIMITS.defaultTarget
    let cur: NodeId | null = list.head
    let survivingPrev: NodeId | null = null

    for (let processed = 0; processed < originalSize && cur; processed++) {
      const curNode: LinkedListNode | undefined = list.nodes[cur]
      if (!curNode) break
      const savedNext = curNode.next
      const matched = curNode.value === targetVal

      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "locate",
        metricDeltas: {
          nodeLookups: 1,
          nodesVisited: 1,
          valueReads: 1,
          comparisons: 1,
        },
        payload: {
          nodeId: cur,
          value: curNode.value,
          visitIndex: processed + 1,
          readsValue: true,
          detail: {
            label: matched ? `Delete matching ${cur}` : `Keep ${cur}`,
            detail: matched
              ? `Node ${cur} (${curNode.value}) === ${targetVal}: detach in single pass.`
              : `Node ${cur} (${curNode.value}) !== ${targetVal}: advance survivingPrev = ${cur}.`,
          },
        },
      })

      if (matched) {
        const predForDetach =
          cur === list.head
            ? circular
              ? list.tail
              : null
            : survivingPrev
        yield* detachAndReleaseSingleNode(cur, predForDetach)
      } else {
        survivingPrev = cur
        if (processed + 1 < originalSize) {
          yield context.record({
            type: "linkedList.referenceRead",
            locationKey: "locate",
            metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
            payload: {
              fromNodeId: cur,
              field: "next",
              toNodeId: savedNext,
              detail: {
                label: "Step next survivor",
                detail: `Advance to saved next node ${savedNext ?? "null"}.`,
              },
            },
          })
        }
      }

      if (list.size === 0) break
      cur = savedNext
    }
  }

  const finalValidation = finalizeLinkedListTransaction(tx)
  if (!finalValidation.ok) {
    throw new Error(`Post-deletion invariant failure: ${finalValidation.message}`)
  }

  const finalOrderedIds = computeSafeReachableOrder(list)
  const finalValues = collectOrderedValuesFromState(list)
  const status: LinkedListDeletionResult["status"] =
    removedNodes.length > 0 ? "deleted" : "not-found"

  const result: LinkedListDeletionResult = {
    operationKind: "deletion",
    mode,
    removedCount: removedNodes.length,
    removedNodes,
    finalValues,
    finalOrderedNodeIds: finalOrderedIds,
    finalHead: list.head,
    finalTail: list.tail,
    finalSize: list.size,
    status,
    ...(status === "not-found"
      ? {
          failureReason: `Value ${input.target ?? LINKED_LIST_DELETION_LIMITS.defaultTarget} was not found; topology remained unchanged.`,
        }
      : {}),
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "complete",
    payload: {
      list: cloneLinkedListState(list),
      orderedNodeIds: finalOrderedIds,
      result,
      detail: {
        label: removedNodes.length > 0 ? "Deletion complete" : "Target not found",
        detail:
          removedNodes.length > 0
            ? `Removed ${removedNodes.length} node(s); final size = ${list.size}.`
            : result.failureReason!,
      },
    },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "complete",
    payload: {
      summary:
        removedNodes.length > 0
          ? `Deleted ${removedNodes.length} node(s) cleanly.`
          : result.failureReason!,
    },
  })
}
