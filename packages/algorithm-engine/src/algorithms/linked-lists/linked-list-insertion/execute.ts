import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  isCircularLinkedListKind,
  linkedListSupportsPrev,
} from "../../../structures/linked-list/allocator"
import { cloneLinkedListState } from "../../../structures/linked-list/factory"
import {
  allocateDetachedLinkedListNode,
  collectOrderedValuesFromState,
  computeSafeReachableOrder,
} from "../../../structures/linked-list/mutations"
import {
  beginLinkedListTransaction,
  finalizeLinkedListTransaction,
} from "../../../structures/linked-list/transactions"
import type {
  LinkedListInsertionResult,
  LinkedListNode,
  NodeId,
} from "../../../structures/linked-list/types"
import {
  LINKED_LIST_INSERTION_LIMITS,
  linkedListInsertionInputSchema,
  normalizeLinkedListInsertionMode,
  validateSortedInsertionPreconditions,
  type LinkedListInsertionInput,
} from "./schema"

export function* executeLinkedListInsertion(
  rawInput: LinkedListInsertionInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const input = linkedListInsertionInputSchema.parse(rawInput)
  if (input.values.length >= LINKED_LIST_INSERTION_LIMITS.maxNodes) {
    throw new Error(
      `Allocation limit reached: list already contains maximum ${LINKED_LIST_INSERTION_LIMITS.maxNodes} nodes.`,
    )
  }

  const mode = normalizeLinkedListInsertionMode(input.mode ?? variant)
  const seed = input.seed ?? context.seed ?? LINKED_LIST_INSERTION_LIMITS.defaultSeed

  if (mode === "sorted") {
    const sortedCheck = validateSortedInsertionPreconditions(input.values, input.kind)
    if (!sortedCheck.ok) {
      throw new Error(sortedCheck.message)
    }
  }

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
  const n = list.size

  if (mode === "index") {
    const idx = input.insertIndex ?? n
    if (idx < 0 || idx > n) {
      throw new Error(
        `Invalid insertion index ${idx}: valid range for size ${n} is [0, ${n}].`,
      )
    }
  }

  if (mode === "before-node" || mode === "after-node") {
    const targetId = input.selectedNodeId ?? ""
    if (!targetId || !list.nodes[targetId]) {
      throw new Error(
        `Missing or invalid target node identity "${targetId}" for "${mode}" insertion.`,
      )
    }
  }

  const retiredIds = new Set<NodeId>()
  const usedAddresses = new Set<number>(
    Object.values(list.nodes).map((node) => node.simulatedAddress),
  )

  yield context.record({
    type: "execution.started",
    locationKey: "entry",
    payload: {
      inputSummary: `${list.kind}, n=${n}, mode=${mode}, insert=${input.insertValue}`,
      elementCount: n,
    },
  })

  yield context.record({
    type: "linkedList.mutationInitialized",
    locationKey: "entry",
    payload: {
      algorithmKind: "insertion",
      list: cloneLinkedListState(list),
      operation: mode,
      orderedNodeIds: [...tx.initialOrderedNodeIds],
      selectedNodeId: input.selectedNodeId ?? null,
      target: input.target,
      insertValue: input.insertValue,
      insertIndex: input.insertIndex,
      detail: {
        label: "Initialize transaction",
        detail: `Prepared transactional snapshot for ${mode} insertion of value ${input.insertValue}.`,
      },
    },
  })

  let predecessorId: NodeId | null = null
  let successorId: NodeId | null = null
  let boundaryKind: "empty" | "head" | "tail" | "interior" = "head"
  let insertedAtPosition = 0

  if (mode === "head") {
    if (n === 0) {
      boundaryKind = "empty"
      insertedAtPosition = 0
    } else {
      boundaryKind = "head"
      successorId = list.head
      predecessorId = circular ? list.tail : null
      insertedAtPosition = 0
    }
  } else if (mode === "tail") {
    if (n === 0) {
      boundaryKind = "empty"
      insertedAtPosition = 0
    } else {
      boundaryKind = "tail"
      predecessorId = list.tail
      successorId = circular ? list.head : null
      insertedAtPosition = n
    }
  } else if (mode === "index") {
    const p = input.insertIndex ?? n
    insertedAtPosition = p
    if (n === 0) {
      boundaryKind = "empty"
    } else if (p === 0) {
      boundaryKind = "head"
      successorId = list.head
      predecessorId = circular ? list.tail : null
    } else if (p === n) {
      boundaryKind = "tail"
      predecessorId = list.tail
      successorId = circular ? list.head : null
    } else if (doubly && input.useClosestEndpoint && p > Math.floor(n / 2)) {
      boundaryKind = "interior"
      let cur: NodeId | null = list.tail
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "search",
        metricDeltas: { pointerAssignments: 1, nodeLookups: 1 },
        payload: {
          pointerName: "CURRENT",
          fromNodeId: null,
          toNodeId: cur,
          detail: {
            label: "Start backward discovery",
            detail: `Index ${p} is closer to tail: start at ${cur}.`,
          },
        },
      })
      for (let step = n - 1; step > p && cur; step--) {
        const node: LinkedListNode | undefined = list.nodes[cur]
        if (!node) break
        const prevId: NodeId | null = node.prev ?? null
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "search",
          metricDeltas: {
            nodesVisited: 1,
            prevReferenceReads: 1,
            referenceReads: 1,
          },
          payload: {
            fromNodeId: cur,
            field: "prev",
            toNodeId: prevId,
            detail: {
              label: "Walk backward via prev",
              detail: `Read ${cur}.prev -> ${prevId ?? "null"}.`,
            },
          },
        })
        cur = prevId
        yield context.record({
          type: "linkedList.pointerMoved",
          locationKey: "search",
          metricDeltas: { pointerAssignments: 1, nodeLookups: 1 },
          payload: {
            pointerName: "CURRENT",
            fromNodeId: node.id,
            toNodeId: cur,
            detail: {
              label: "Advance cursor",
              detail: `Move CURRENT to ${cur}.`,
            },
          },
        })
      }
      successorId = cur
      const succNode = successorId ? list.nodes[successorId] : undefined
      predecessorId = succNode?.prev ?? null
      if (successorId && succNode) {
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "search",
          metricDeltas: {
            prevReferenceReads: 1,
            referenceReads: 1,
            nodesVisited: 1,
          },
          payload: {
            fromNodeId: successorId,
            field: "prev",
            toNodeId: predecessorId,
            detail: {
              label: "Read predecessor",
              detail: `Read ${successorId}.prev -> ${predecessorId ?? "null"}.`,
            },
          },
        })
      }
    } else {
      boundaryKind = "interior"
      let prev = list.head!
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "search",
        metricDeltas: { pointerAssignments: 1, nodeLookups: 1 },
        payload: {
          pointerName: "PREVIOUS",
          fromNodeId: null,
          toNodeId: prev,
          detail: {
            label: "Initialize predecessor cursor",
            detail: `Start PREVIOUS at head (${prev}) to locate index ${p - 1}.`,
          },
        },
      })
      for (let i = 0; i < p - 1; i++) {
        const node: LinkedListNode | undefined = list.nodes[prev]
        if (!node || !node.next) break
        const nextId: NodeId = node.next
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "search",
          metricDeltas: {
            nodesVisited: 1,
            nextReferenceReads: 1,
            referenceReads: 1,
          },
          payload: {
            fromNodeId: prev,
            field: "next",
            toNodeId: nextId,
            detail: {
              label: "Advance predecessor",
              detail: `Read ${prev}.next -> ${nextId} (step ${i + 1}/${p - 1}).`,
            },
          },
        })
        const prevFrom = prev
        prev = nextId
        yield context.record({
          type: "linkedList.pointerMoved",
          locationKey: "search",
          metricDeltas: { pointerAssignments: 1, nodeLookups: 1 },
          payload: {
            pointerName: "PREVIOUS",
            fromNodeId: prevFrom,
            toNodeId: prev,
            detail: {
              label: "Move PREVIOUS",
              detail: `PREVIOUS = ${prev}.`,
            },
          },
        })
      }
      predecessorId = prev
      const predNode = list.nodes[predecessorId]!
      successorId = predNode.next
      yield context.record({
        type: "linkedList.temporaryReferenceSaved",
        locationKey: "search",
        metricDeltas: {
          nodesVisited: 1,
          nextReferenceReads: 1,
          referenceReads: 1,
          pointerAssignments: 1,
        },
        payload: {
          pointerName: "SUCCESSOR",
          targetNodeId: successorId,
          fromNodeId: predecessorId,
          field: "next",
          detail: {
            label: "Save successor",
            detail: `Save SUCCESSOR = ${predecessorId}.next (${successorId ?? "null"}) before overwriting.`,
          },
        },
      })
    }
  } else if (mode === "after-node") {
    const targetId = input.selectedNodeId!
    const targetNode = list.nodes[targetId]!
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "search",
      metricDeltas: { nodeLookups: 1, pointerAssignments: 1, nodesVisited: 1 },
      payload: {
        pointerName: "PREVIOUS",
        fromNodeId: null,
        toNodeId: targetId,
        detail: {
          label: "Bind selected node",
          detail: `Selected node ${targetId} acts as predecessor in Θ(1).`,
        },
      },
    })
    predecessorId = targetId
    successorId = targetNode.next
    insertedAtPosition = tx.initialOrderedNodeIds.indexOf(targetId) + 1
    boundaryKind = targetId === list.tail ? "tail" : "interior"
    yield context.record({
      type: "linkedList.temporaryReferenceSaved",
      locationKey: "search",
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
          detail: `Save SUCCESSOR = ${targetId}.next (${successorId ?? "null"}).`,
        },
      },
    })
  } else if (mode === "before-node") {
    const targetId = input.selectedNodeId!
    insertedAtPosition = tx.initialOrderedNodeIds.indexOf(targetId)
    if (targetId === list.head) {
      boundaryKind = "head"
      successorId = targetId
      predecessorId = circular ? list.tail : null
    } else if (doubly) {
      boundaryKind = "interior"
      successorId = targetId
      predecessorId = list.nodes[targetId]!.prev ?? null
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "search",
        metricDeltas: {
          nodeLookups: 1,
          nodesVisited: 1,
          prevReferenceReads: 1,
          referenceReads: 1,
        },
        payload: {
          fromNodeId: targetId,
          field: "prev",
          toNodeId: predecessorId,
          detail: {
            label: "Read prev in Θ(1)",
            detail: `Doubly linked node exposes predecessor ${predecessorId ?? "null"} directly via ${targetId}.prev.`,
          },
        },
      })
    } else {
      boundaryKind = "interior"
      successorId = targetId
      let prev: NodeId | null = list.head
      while (prev) {
        const pNode: LinkedListNode | undefined = list.nodes[prev]
        if (!pNode) break
        const nextId: NodeId | null = pNode.next
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "search",
          metricDeltas: {
            nodesVisited: 1,
            nodeLookups: 1,
            nextReferenceReads: 1,
            referenceReads: 1,
            comparisons: 1,
          },
          payload: {
            fromNodeId: prev,
            field: "next",
            toNodeId: nextId,
            detail: {
              label: "Discover predecessor",
              detail: `Check if ${prev}.next (${nextId ?? "null"}) equals ${targetId}.`,
            },
          },
        })
        if (nextId === targetId) {
          predecessorId = prev
          break
        }
        if (circular && nextId === list.head) break
        prev = nextId
      }
    }
  } else if (mode === "after-value" || mode === "before-value") {
    const targetVal = input.target ?? LINKED_LIST_INSERTION_LIMITS.defaultTarget
    let cur = list.head
    let prev: NodeId | null = circular ? list.tail : null
    let matchedId: NodeId | null = null
    let visitIdx = 0

    while (cur && visitIdx < n) {
      const curNode: LinkedListNode | undefined = list.nodes[cur]
      if (!curNode) break
      visitIdx += 1
      const matched = curNode.value === targetVal
      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "search",
        metricDeltas: {
          nodeLookups: 1,
          nodesVisited: 1,
          valueReads: 1,
          comparisons: 1,
        },
        payload: {
          nodeId: cur,
          value: curNode.value,
          visitIndex: visitIdx,
          readsValue: true,
          detail: {
            label: matched ? `Found ${targetVal}` : `Check ${cur}`,
            detail: matched
              ? `Node ${cur} matches target value ${targetVal}.`
              : `Read ${cur}.value (${curNode.value}) !== ${targetVal}.`,
          },
        },
      })
      if (matched) {
        matchedId = cur
        break
      }
      const nextId: NodeId | null = curNode.next
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "search",
        metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
        payload: {
          fromNodeId: cur,
          field: "next",
          toNodeId: nextId,
          detail: {
            label: "Advance search",
            detail: `Follow ${cur}.next -> ${nextId ?? "null"}.`,
          },
        },
      })
      prev = cur
      cur = nextId
      if (circular && cur === list.head) break
    }

    if (!matchedId) {
      const failedResult: LinkedListInsertionResult = {
        operationKind: "insertion",
        mode,
        insertedNode: null,
        insertedAtPosition: null,
        finalValues: [...input.values],
        finalOrderedNodeIds: [...tx.initialOrderedNodeIds],
        finalHead: list.head,
        finalTail: list.tail,
        finalSize: list.size,
        status: "rejected",
        failureReason: `Target value ${targetVal} was not found in the list.`,
      }
      yield context.record({
        type: "linkedList.mutationFailed",
        locationKey: "search",
        payload: {
          code: "TARGET_NOT_FOUND",
          message: failedResult.failureReason!,
          result: failedResult,
          detail: {
            label: "Target not found",
            detail: failedResult.failureReason!,
          },
        },
      })
      yield context.record({
        type: "execution.completed",
        locationKey: "complete",
        payload: { summary: failedResult.failureReason! },
      })
      return
    }

    const matchedNode = list.nodes[matchedId]!
    if (mode === "after-value") {
      predecessorId = matchedId
      successorId = matchedNode.next
      insertedAtPosition = visitIdx
      boundaryKind = matchedId === list.tail ? "tail" : "interior"
    } else {
      successorId = matchedId
      insertedAtPosition = visitIdx - 1
      if (matchedId === list.head) {
        boundaryKind = "head"
        predecessorId = circular ? list.tail : null
      } else {
        boundaryKind = "interior"
        predecessorId = prev
      }
    }
  } else {
    if (n === 0) {
      boundaryKind = "empty"
      insertedAtPosition = 0
    } else {
      let cur: NodeId | null = list.head
      let prev: NodeId | null = null
      let pos = 0
      while (cur) {
        const curNode: LinkedListNode | undefined = list.nodes[cur]
        if (!curNode) break
        pos += 1
        const le = curNode.value <= input.insertValue
        yield context.record({
          type: "linkedList.nodeVisited",
          locationKey: "search",
          metricDeltas: {
            nodeLookups: 1,
            nodesVisited: 1,
            valueReads: 1,
            comparisons: 1,
          },
          payload: {
            nodeId: cur,
            value: curNode.value,
            visitIndex: pos,
            readsValue: true,
            detail: {
              label: le ? `Advance past ${curNode.value}` : `Stop before ${curNode.value}`,
              detail: le
                ? `${cur}.value (${curNode.value}) <= ${input.insertValue}: continue so duplicates keep stable order.`
                : `${cur}.value (${curNode.value}) > ${input.insertValue}: insert before ${cur}.`,
            },
          },
        })
        if (!le) {
          break
        }
        prev = cur
        const nextId: NodeId | null = curNode.next
        yield context.record({
          type: "linkedList.referenceRead",
          locationKey: "search",
          metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
          payload: {
            fromNodeId: cur,
            field: "next",
            toNodeId: nextId,
            detail: {
              label: "Read next",
              detail: `Follow ${cur}.next -> ${nextId ?? "null"}.`,
            },
          },
        })
        cur = nextId
        insertedAtPosition = pos
      }

      if (prev === null) {
        boundaryKind = "head"
        successorId = list.head
        predecessorId = null
        insertedAtPosition = 0
      } else if (cur === null) {
        boundaryKind = "tail"
        predecessorId = prev
        successorId = null
        insertedAtPosition = n
      } else {
        boundaryKind = "interior"
        predecessorId = prev
        successorId = cur
      }
    }
  }

  const { node: newNode } = allocateDetachedLinkedListNode({
    list,
    value: input.insertValue,
    retiredNodeIds: retiredIds,
    usedAddresses,
    seed,
    allocationSeq: 1,
  })

  yield context.record({
    type: "linkedList.nodeAllocated",
    locationKey: "alloc",
    metricDeltas: { nodeAllocations: 1 },
    payload: {
      node: { ...newNode },
      detail: {
        label: `Allocate node ${newNode.id}`,
        detail: `Allocated detached node ${newNode.id} (value = ${newNode.value}) in simulated memory.`,
      },
    },
  })

  list.nodes[newNode.id] = newNode

  yield context.record({
    type: "linkedList.nodeInitialized",
    locationKey: "init",
    metricDeltas: { nodeInitializations: 1 },
    payload: {
      nodeId: newNode.id,
      value: newNode.value,
      detail: {
        label: `Initialize ${newNode.id}`,
        detail: `Initialized ${newNode.id}.value = ${newNode.value}, next = null${doubly ? ", prev = null" : ""}.`,
      },
    },
  })

  if (boundaryKind === "empty") {
    if (circular) {
      newNode.next = newNode.id
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "link_new",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: newNode.id,
          field: "next",
          previousTargetId: null,
          newTargetId: newNode.id,
          detail: {
            label: "Create circular self-loop",
            detail: `Singleton circular list: ${newNode.id}.next = ${newNode.id}.`,
          },
        },
      })
      if (doubly) {
        newNode.prev = newNode.id
        yield context.record({
          type: "linkedList.reciprocalReferenceUpdated",
          locationKey: "link_prev",
          metricDeltas: { referenceWrites: 1, prevReferenceWrites: 1 },
          payload: {
            nodeId: newNode.id,
            field: "prev",
            previousTargetId: null,
            newTargetId: newNode.id,
            detail: {
              label: "Create reciprocal self-loop",
              detail: `Singleton circular doubly: ${newNode.id}.prev = ${newNode.id}.`,
            },
          },
        })
      }
    }
    list.head = newNode.id
    yield context.record({
      type: "linkedList.headUpdated",
      locationKey: "update_head",
      metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousHeadId: null,
        newHeadId: newNode.id,
        orderedNodeIds: [newNode.id],
        detail: {
          label: "Assign head",
          detail: `Empty list: head = ${newNode.id}.`,
        },
      },
    })
    list.tail = newNode.id
    yield context.record({
      type: "linkedList.tailUpdated",
      locationKey: "update_tail",
      metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
      payload: {
        previousTailId: null,
        newTailId: newNode.id,
        orderedNodeIds: [newNode.id],
        detail: {
          label: "Assign tail",
          detail: `Empty list: tail = ${newNode.id}.`,
        },
      },
    })
  } else {
    if (successorId !== null) {
      newNode.next = successorId
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "link_new",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: newNode.id,
          field: "next",
          previousTargetId: null,
          newTargetId: successorId,
          detail: {
            label: `Connect ${newNode.id}.next`,
            detail: `Set ${newNode.id}.next = ${successorId} before rewiring predecessor.`,
          },
        },
      })
    }

    if (doubly && predecessorId !== null) {
      newNode.prev = predecessorId
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "link_prev",
        metricDeltas: { referenceWrites: 1, prevReferenceWrites: 1 },
        payload: {
          nodeId: newNode.id,
          field: "prev",
          previousTargetId: null,
          newTargetId: predecessorId,
          detail: {
            label: `Connect ${newNode.id}.prev`,
            detail: `Set ${newNode.id}.prev = ${predecessorId}.`,
          },
        },
      })
    }

    if (boundaryKind === "head") {
      const oldHead = list.head
      list.head = newNode.id
      if (circular && predecessorId) {
        const tailNode = list.nodes[predecessorId]!
        const oldTailNext = tailNode.next
        tailNode.next = newNode.id
        yield context.record({
          type: "linkedList.referenceWritten",
          locationKey: "link_next",
          metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
          payload: {
            nodeId: predecessorId,
            field: "next",
            previousTargetId: oldTailNext,
            newTargetId: newNode.id,
            orderedNodeIds: computeSafeReachableOrder({ ...list, head: newNode.id }),
            detail: {
              label: "Preserve circular tail.next",
              detail: `Set ${predecessorId}.next = ${newNode.id} to maintain circular head wrap.`,
            },
          },
        })
      }
      yield context.record({
        type: "linkedList.headUpdated",
        locationKey: "update_head",
        metricDeltas: { headAssignments: 1, pointerAssignments: 1 },
        payload: {
          previousHeadId: oldHead,
          newHeadId: newNode.id,
          orderedNodeIds: computeSafeReachableOrder(list),
          detail: {
            label: "Update head",
            detail: `Move head from ${oldHead ?? "null"} to ${newNode.id}.`,
          },
        },
      })
      if (doubly && successorId) {
        const succNode = list.nodes[successorId]!
        const prevTarget = succNode.prev ?? null
        succNode.prev = newNode.id
        yield context.record({
          type: "linkedList.reciprocalReferenceUpdated",
          locationKey: "link_prev",
          metricDeltas: { referenceWrites: 1, prevReferenceWrites: 1 },
          payload: {
            nodeId: successorId,
            field: "prev",
            previousTargetId: prevTarget,
            newTargetId: newNode.id,
            orderedNodeIds: computeSafeReachableOrder(list),
            detail: {
              label: "Update old head prev",
              detail: `Set ${successorId}.prev = ${newNode.id}.`,
            },
          },
        })
      }
    } else {
      const predNode = list.nodes[predecessorId!]!
      const oldPredNext = predNode.next
      predNode.next = newNode.id
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "link_next",
        metricDeltas: { referenceWrites: 1, nextReferenceWrites: 1 },
        payload: {
          nodeId: predecessorId!,
          field: "next",
          previousTargetId: oldPredNext,
          newTargetId: newNode.id,
          orderedNodeIds: computeSafeReachableOrder(list),
          detail: {
            label: `Link ${predecessorId}.next`,
            detail: `Point ${predecessorId}.next from ${oldPredNext ?? "null"} to ${newNode.id}.`,
          },
        },
      })

      if (doubly && successorId) {
        const succNode = list.nodes[successorId]!
        const prevTarget = succNode.prev ?? null
        succNode.prev = newNode.id
        yield context.record({
          type: "linkedList.reciprocalReferenceUpdated",
          locationKey: "link_prev",
          metricDeltas: { referenceWrites: 1, prevReferenceWrites: 1 },
          payload: {
            nodeId: successorId,
            field: "prev",
            previousTargetId: prevTarget,
            newTargetId: newNode.id,
            orderedNodeIds: computeSafeReachableOrder(list),
            detail: {
              label: "Update successor prev",
              detail: `Set ${successorId}.prev = ${newNode.id} to preserve reciprocity.`,
            },
          },
        })
      }

      if (boundaryKind === "tail") {
        const oldTail = list.tail
        list.tail = newNode.id
        yield context.record({
          type: "linkedList.tailUpdated",
          locationKey: "update_tail",
          metricDeltas: { tailAssignments: 1, pointerAssignments: 1 },
          payload: {
            previousTailId: oldTail,
            newTailId: newNode.id,
            orderedNodeIds: computeSafeReachableOrder(list),
            detail: {
              label: "Update tail",
              detail: `Advance tail from ${oldTail ?? "null"} to ${newNode.id}.`,
            },
          },
        })
      }
    }
  }

  list.size += 1
  const finalOrderedIds = computeSafeReachableOrder(list)
  yield context.record({
    type: "linkedList.sizeUpdated",
    locationKey: "update_size",
    metricDeltas: { sizeUpdates: 1 },
    payload: {
      previousSize: n,
      newSize: list.size,
      orderedNodeIds: finalOrderedIds,
      detail: {
        label: "Increment size",
        detail: `Updated list size from ${n} to ${list.size}.`,
      },
    },
  })

  const finalValidation = finalizeLinkedListTransaction(tx)
  if (!finalValidation.ok) {
    throw new Error(`Post-insertion invariant failure: ${finalValidation.message}`)
  }

  const finalValues = collectOrderedValuesFromState(list)
  const result: LinkedListInsertionResult = {
    operationKind: "insertion",
    mode,
    insertedNode: {
      id: newNode.id,
      value: newNode.value,
      simulatedAddress: newNode.simulatedAddress,
    },
    insertedAtPosition,
    finalValues,
    finalOrderedNodeIds: finalOrderedIds,
    finalHead: list.head,
    finalTail: list.tail,
    finalSize: list.size,
    status: "inserted",
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "complete",
    payload: {
      list: cloneLinkedListState(list),
      orderedNodeIds: finalOrderedIds,
      result,
      detail: {
        label: "Insertion complete",
        detail: `Inserted ${newNode.id} (${newNode.value}) at position ${insertedAtPosition}. Final size = ${list.size}.`,
      },
    },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "complete",
    payload: {
      summary: `Inserted ${newNode.id} (${newNode.value}) cleanly.`,
    },
  })
}
