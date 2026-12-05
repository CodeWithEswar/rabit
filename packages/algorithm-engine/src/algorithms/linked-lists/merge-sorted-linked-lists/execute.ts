import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { createSeededLinkedListAllocator } from "../../../structures/linked-list/allocator"
import { validateMergeInputs } from "../../../structures/linked-list/identity-validation"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import {
  cloneMultiListState,
  createDisjointMultiListState,
  getMultiListRootOrder,
} from "../../../structures/linked-list/multi-list"
import type {
  LinkedListNode,
  MultiListState,
  NodeId,
  NodeProvenance,
} from "../../../structures/linked-list/types"
import {
  mergeSortedLinkedListsInputSchema,
  normalizeMergeStrategy,
  type MergeSortedLinkedListsInput,
} from "./schema"

export function* executeMergeSortedLinkedLists(
  rawInput: MergeSortedLinkedListsInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const parsed = mergeSortedLinkedListsInputSchema.parse(rawInput)
  const strategy = normalizeMergeStrategy(variant ?? parsed.strategy)

  let multiList: MultiListState
  let provenanceByNodeId: Record<NodeId, NodeProvenance> = {}

  if (parsed.multiList) {
    multiList = cloneMultiListState(parsed.multiList)
    const ordA = getMultiListRootOrder(multiList, "A")
    const ordB = getMultiListRootOrder(multiList, "B")
    for (const id of ordA) provenanceByNodeId[id] = "A"
    for (const id of ordB) {
      if (!provenanceByNodeId[id]) provenanceByNodeId[id] = "B"
    }
  } else {
    const combined = parsed.valuesA.length + parsed.valuesB.length
    if (combined > LINKED_LIST_CONSTRAINTS.maxNodes) {
      const failResult = {
        operationKind: "merge-sorted-linked-lists" as const,
        strategy,
        head: null,
        tail: null,
        size: 0,
        reusedNodeCount: 0 as const,
        allocatedNodeCount: 0 as const,
        finalValues: [],
        finalOrderedNodeIds: [],
        status: "rejected" as const,
        failureReason: `Combined node count (${combined}) exceeds maximum of ${LINKED_LIST_CONSTRAINTS.maxNodes} distinct nodes.`,
      }
      yield context.record({
        type: "linkedList.mutationFailed",
        locationKey: "init",
        payload: {
          code: "INVALID_SIZE_BOUNDS",
          message: failResult.failureReason,
          result: failResult,
          detail: {
            label: "Combined Node Limit Exceeded",
            detail: failResult.failureReason,
          },
        },
      })
      return
    }
    const built = createDisjointMultiListState({
      valuesA: parsed.valuesA,
      valuesB: parsed.valuesB,
      seed: parsed.seed,
    })
    multiList = built.multiList
    provenanceByNodeId = built.provenanceByNodeId
  }

  yield context.record({
    type: "linkedList.multiListInitialized",
    locationKey: "init",
    payload: {
      algorithmKind: "merge-sorted-linked-lists",
      operation: strategy,
      multiList: cloneMultiListState(multiList),
      provenanceByNodeId,
      primaryRootId: "A",
      detail: {
        label: `Initialize ${strategy} merge (A: ${multiList.roots.A?.size ?? 0}, B: ${multiList.roots.B?.size ?? 0})`,
        detail: `Staged List A (${multiList.roots.A?.size ?? 0} nodes) and List B (${multiList.roots.B?.size ?? 0} nodes).`,
      },
    },
  })

  if (parsed.kind !== "singly") {
    const failResult = {
      operationKind: "merge-sorted-linked-lists" as const,
      strategy,
      head: null,
      tail: null,
      size: 0,
      reusedNodeCount: 0 as const,
      allocatedNodeCount: 0 as const,
      finalValues: [],
      finalOrderedNodeIds: [],
      status: "rejected" as const,
      failureReason: `Merge Sorted Linked Lists initially supports linear singly linked lists; "${parsed.kind}" is unsupported.`,
    }
    yield context.record({
      type: "linkedList.mutationFailed",
      locationKey: "init",
      payload: {
        code: "UNSUPPORTED_TOPOLOGY",
        message: failResult.failureReason,
        result: failResult,
        detail: {
          label: "Unsupported Topology",
          detail: failResult.failureReason,
        },
      },
    })
    return
  }

  const validation = validateMergeInputs(multiList)
  if (!validation.ok) {
    const failResult = {
      operationKind: "merge-sorted-linked-lists" as const,
      strategy,
      head: null,
      tail: null,
      size: 0,
      reusedNodeCount: 0 as const,
      allocatedNodeCount: 0 as const,
      finalValues: [],
      finalOrderedNodeIds: [],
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

  const rootA = multiList.roots.A!
  const rootB = multiList.roots.B!
  const sizeA = rootA.size
  const sizeB = rootB.size

  if (strategy === "copy") {
    yield* executeCopyMerge(multiList, provenanceByNodeId, parsed.seed, context)
    return
  }

  if (strategy === "recursive") {
    yield* executeRecursiveMerge(multiList, provenanceByNodeId, context)
    return
  }

  // Default: sentinel-free iterative reference-rewiring kernel (Sections 15 & 25)
  let a: NodeId | null = rootA.head
  let b: NodeId | null = rootB.head
  let mergedHead: NodeId | null = null
  let mergedTail: NodeId | null = null
  const mergedOrder: NodeId[] = []

  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 4 },
    payload: {
      pointerName: "POINTER A",
      role: "current",
      targetNodeId: a,
      resetTrails: true,
      detail: {
        label: `Initialize POINTER A -> ${a ?? "null"}`,
        detail: `Set a = headA (${a ?? "null"}), b = headB (${b ?? "null"}), mergedHead = null, mergedTail = null.`,
      },
    },
  })

  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    payload: {
      pointerName: "POINTER B",
      role: "auxiliary",
      targetNodeId: b,
      detail: {
        label: `Initialize POINTER B -> ${b ?? "null"}`,
        detail: `Position secondary input cursor b at headB (${b ?? "null"}).`,
      },
    },
  })

  while (a !== null && b !== null) {
    yield context.record({
      type: "linkedList.nullChecked",
      locationKey: "compare",
      metricDeltas: { nullChecks: 2 },
      payload: {
        pointerName: "a && b",
        targetNodeId: a,
        isNull: false,
        detail: {
          label: `Check a !== null && b !== null`,
          detail: `Both cursors active: a = ${a}, b = ${b}.`,
        },
      },
    })

    const nodeA = multiList.nodes[a]!
    const nodeB = multiList.nodes[b]!
    const pickA = nodeA.value <= nodeB.value

    yield context.record({
      type: "linkedList.nodeCompared",
      locationKey: "compare",
      metricDeltas: {
        valueReads: 2,
        comparisons: 1,
        valueComparisons: 1,
      },
      payload: {
        nodeId: a,
        value: nodeA.value,
        target: nodeB.value,
        matched: pickA,
        detail: {
          label: `Compare ${a}(${nodeA.value}) <= ${b}(${nodeB.value}) -> ${pickA ? `pick ${a}` : `pick ${b}`}`,
          formula: `${nodeA.value} <= ${nodeB.value} is ${pickA ? "true (stable tie favors A)" : "false (pick B)"}`,
          detail: `Read a.value (${nodeA.value}) and b.value (${nodeB.value}); select ${pickA ? `${a} from List A` : `${b} from List B`}.`,
        },
      },
    })

    let selectedId: NodeId
    let sourceRoot: "A" | "B"
    let nextCursor: NodeId | null

    if (pickA) {
      selectedId = a
      sourceRoot = "A"
      nextCursor = nodeA.next
      a = nextCursor
    } else {
      selectedId = b
      sourceRoot = "B"
      nextCursor = nodeB.next
      b = nextCursor
    }

    yield context.record({
      type: "linkedList.nodeSelected",
      locationKey: pickA ? "selectA" : "selectB",
      metricDeltas: {
        nextReferenceReads: 1,
        referenceReads: 1,
        pointerAssignments: 2,
      },
      payload: {
        nodeId: selectedId,
        value: multiList.nodes[selectedId]!.value,
        sourceRoot,
        detail: {
          label: `Select ${selectedId} & advance POINTER ${sourceRoot} -> ${nextCursor ?? "null"}`,
          detail: `Cached ${selectedId}.next (${nextCursor ?? "null"}) and advanced List ${sourceRoot} cursor cleanly.`,
        },
      },
    })

    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: pickA ? "selectA" : "selectB",
      metricDeltas: { pointerMovements: 1 },
      payload: {
        pointerName: pickA ? "POINTER A" : "POINTER B",
        fromNodeId: selectedId,
        toNodeId: nextCursor,
        detail: {
          label: `Advance POINTER ${sourceRoot} to ${nextCursor ?? "null"}`,
          detail: `List ${sourceRoot} cursor now references ${nextCursor ?? "null"}.`,
        },
      },
    })

    if (mergedHead === null) {
      mergedHead = selectedId
      mergedTail = selectedId
      mergedOrder.push(selectedId)
      yield context.record({
        type: "linkedList.mergePrefixExtended",
        locationKey: "append",
        metricDeltas: { headAssignments: 1, tailAssignments: 1 },
        payload: {
          nodeId: selectedId,
          mergedHead,
          mergedTail,
          newSize: mergedOrder.length,
          orderedMergedIds: [...mergedOrder],
          detail: {
            label: `Set mergedHead = mergedTail = ${selectedId}`,
            detail: `First selected node ${selectedId} initializes merged output prefix.`,
          },
        },
      })
    } else {
      const prevTailId = mergedTail!
      const prevTarget = multiList.nodes[prevTailId]!.next
      multiList.nodes[prevTailId]!.next = selectedId
      mergedTail = selectedId
      mergedOrder.push(selectedId)

      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "append",
        metricDeltas: { nextReferenceWrites: 1, referenceWrites: 1 },
        payload: {
          nodeId: prevTailId,
          field: "next",
          previousTargetId: prevTarget,
          newTargetId: selectedId,
          detail: {
            label: `Write ${prevTailId}.next = ${selectedId}`,
            detail: `Connected previous merged tail ${prevTailId} to ${selectedId}.`,
          },
        },
      })

      yield context.record({
        type: "linkedList.mergePrefixExtended",
        locationKey: "append",
        metricDeltas: { tailAssignments: 1 },
        payload: {
          nodeId: selectedId,
          mergedHead,
          mergedTail,
          newSize: mergedOrder.length,
          orderedMergedIds: [...mergedOrder],
          detail: {
            label: `Advance mergedTail -> ${selectedId} (size ${mergedOrder.length})`,
            detail: `Updated mergedTail = ${selectedId}; prefix length is ${mergedOrder.length}.`,
          },
        },
      })
    }
  }

  // Final loop boundary null check
  yield context.record({
    type: "linkedList.nullChecked",
    locationKey: "compare",
    metricDeltas: { nullChecks: 1 },
    payload: {
      pointerName: a === null ? "a" : "b",
      targetNodeId: null,
      isNull: true,
      detail: {
        label: `${a === null ? "POINTER A" : "POINTER B"} reached null -> exit compare loop`,
        detail: `One input exhausted (${a === null ? "a === null" : "b === null"}); attach remaining suffix directly.`,
      },
    },
  })

  const remainingHead: NodeId | null = a !== null ? a : b
  const remainingSource: "A" | "B" | null =
    a !== null ? "A" : b !== null ? "B" : null

  const remainderOrder: NodeId[] = []
  let remWalk = remainingHead
  while (remWalk !== null) {
    remainderOrder.push(remWalk)
    remWalk = multiList.nodes[remWalk]!.next
  }

  let finalTail: NodeId | null = mergedTail
  if (mergedTail === null) {
    mergedHead = remainingHead
    finalTail =
      remainingSource === "A"
        ? rootA.tail
        : remainingSource === "B"
          ? rootB.tail
          : null
  } else {
    const prevRemTail = mergedTail
    multiList.nodes[prevRemTail]!.next = remainingHead
    finalTail =
      remainingSource === "A"
        ? rootA.tail
        : remainingSource === "B"
          ? rootB.tail
          : mergedTail
  }

  const finalOrder = [...mergedOrder, ...remainderOrder]
  const totalSize = sizeA + sizeB

  yield context.record({
    type: "linkedList.mergeSuffixAttached",
    locationKey: "attachSuffix",
    metricDeltas:
      mergedTail === null
        ? {
            headAssignments: remainingHead ? 1 : 0,
            tailAssignments: finalTail ? 1 : 0,
          }
        : {
            nextReferenceWrites: 1,
            referenceWrites: 1,
            tailAssignments: 1,
          },
    payload: {
      fromNodeId: mergedTail,
      suffixHeadId: remainingHead,
      sourceRoot: remainingSource,
      finalHead: mergedHead,
      finalTail,
      finalSize: totalSize,
      orderedMergedIds: finalOrder,
      detail: {
        label:
          mergedTail === null
            ? remainingHead
              ? `mergedHead = remaining List ${remainingSource} (${remainingHead})`
              : "Both lists empty -> null"
            : `Attach remaining List ${remainingSource} (${mergedTail}.next = ${remainingHead ?? "null"})`,
        detail:
          mergedTail === null
            ? `Zero comparisons needed; non-empty input ${remainingSource ?? "none"} supplies entire merged sequence.`
            : `Attached remaining suffix [${remainderOrder.join(" -> ")}] in O(1) using original root tail metadata (${finalTail}).`,
      },
    },
  })

  const finalValues = finalOrder.map((id) => multiList.nodes[id]!.value)
  const finalResult = {
    operationKind: "merge-sorted-linked-lists" as const,
    strategy: "iterative" as const,
    head: mergedHead,
    tail: finalTail,
    size: totalSize,
    reusedNodeCount: totalSize,
    allocatedNodeCount: 0,
    finalValues,
    finalOrderedNodeIds: finalOrder,
    status: "merged" as const,
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "attachSuffix",
    payload: {
      list: {
        kind: "singly",
        head: mergedHead,
        tail: finalTail,
        nodes: multiList.nodes,
        size: totalSize,
      },
      orderedNodeIds: finalOrder,
      result: finalResult,
      detail: {
        label: `Merged ${totalSize} node(s) cleanly (0 allocs)`,
        detail: `Completed iterative reference merge: [${finalValues.join(", ")}] preserving all original NodeIds and simulated addresses.`,
      },
    },
  })
}

function* executeRecursiveMerge(
  multiList: MultiListState,
  _provenanceByNodeId: Record<NodeId, NodeProvenance>,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const rootA = multiList.roots.A!
  const rootB = multiList.roots.B!
  const totalSize = rootA.size + rootB.size
  let frameSeq = 0

  function* mergeRec(
    aId: NodeId | null,
    bId: NodeId | null,
    depth: number,
    parentFrameId: string | null,
    remainingCountA: number,
    remainingCountB: number,
  ): Generator<ExecutionEvent, NodeId | null, void> {
    frameSeq += 1
    const frameId = `merge-rec-${frameSeq}`
    const totalRem = remainingCountA + remainingCountB

    yield context.record({
      type: "recursion.entered",
      locationKey: "recursiveBase",
      payload: {
        frameId,
        parentId: parentFrameId,
        depth,
        functionName: `merge(${aId ?? "null"}, ${bId ?? "null"})`,
        lo: 0,
        hi: Math.max(0, totalRem - 1),
        values: [],
        side: parentFrameId === null ? "root" : "left",
      },
    })

    if (aId === null || bId === null) {
      const baseRes = aId ?? bId
      yield context.record({
        type: "recursion.base_case",
        locationKey: "recursiveBase",
        payload: {
          frameId,
          lo: 0,
          hi: 0,
          value: baseRes ? multiList.nodes[baseRes]!.value : 0,
        },
      })
      yield context.record({
        type: "recursion.returned",
        locationKey: "recursiveBase",
        payload: {
          frameId,
          parentId: parentFrameId,
          depth,
          lo: 0,
          hi: 0,
          sortedValues: [],
        },
      })
      return baseRes
    }

    const nodeA = multiList.nodes[aId]!
    const nodeB = multiList.nodes[bId]!
    const pickA = nodeA.value <= nodeB.value

    yield context.record({
      type: "linkedList.nodeCompared",
      locationKey: "recursiveCall",
      metricDeltas: {
        valueReads: 2,
        comparisons: 1,
        valueComparisons: 1,
      },
      payload: {
        nodeId: aId,
        value: nodeA.value,
        target: nodeB.value,
        matched: pickA,
        detail: {
          label: `Compare ${aId}(${nodeA.value}) <= ${bId}(${nodeB.value})`,
          detail: `${aId}.value (${nodeA.value}) <= ${bId}.value (${nodeB.value}) -> choose ${pickA ? aId : bId}.`,
        },
      },
    })

    const selectedId = pickA ? aId : bId
    const nextA = pickA ? nodeA.next : aId
    const nextB = pickA ? bId : nodeB.next
    const readFromNode = pickA ? aId : bId

    yield context.record({
      type: "linkedList.nodeSelected",
      locationKey: "recursiveCall",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        nodeId: selectedId,
        value: multiList.nodes[selectedId]!.value,
        sourceRoot: pickA ? "A" : "B",
        detail: {
          label: `Select ${selectedId} & recurse`,
          detail: `Read ${readFromNode}.next before recursing into child subproblem.`,
        },
      },
    })

    const subHead: NodeId | null = yield* mergeRec(
      nextA,
      nextB,
      depth + 1,
      frameId,
      pickA ? remainingCountA - 1 : remainingCountA,
      pickA ? remainingCountB : remainingCountB - 1,
    )

    const prevNext = multiList.nodes[selectedId]!.next
    multiList.nodes[selectedId]!.next = subHead

    yield context.record({
      type: "linkedList.referenceWritten",
      locationKey: "recursiveCall",
      metricDeltas: { nextReferenceWrites: 1, referenceWrites: 1 },
      payload: {
        nodeId: selectedId,
        field: "next",
        previousTargetId: prevNext,
        newTargetId: subHead,
        detail: {
          label: `Unwind: ${selectedId}.next = ${subHead ?? "null"}`,
          detail: `Assigned ${selectedId}.next = ${subHead ?? "null"} during frame ${frameId} unwind.`,
        },
      },
    })

    yield context.record({
      type: "recursion.returned",
      locationKey: "recursiveCall",
      payload: {
        frameId,
        parentId: parentFrameId,
        depth,
        lo: 0,
        hi: Math.max(0, totalRem - 1),
        sortedValues: [multiList.nodes[selectedId]!.value],
      },
    })

    return selectedId
  }

  const finalHead = yield* mergeRec(
    rootA.head,
    rootB.head,
    1,
    null,
    rootA.size,
    rootB.size,
  )

  const finalOrder: NodeId[] = []
  let cursor = finalHead
  while (cursor !== null && finalOrder.length <= totalSize) {
    finalOrder.push(cursor)
    cursor = multiList.nodes[cursor]!.next
  }
  const finalTail = finalOrder[finalOrder.length - 1] ?? null
  const finalValues = finalOrder.map((id) => multiList.nodes[id]!.value)

  yield context.record({
    type: "linkedList.rootUpdated",
    locationKey: "attachSuffix",
    metricDeltas: {
      headAssignments: finalHead ? 1 : 0,
      tailAssignments: finalTail ? 1 : 0,
    },
    payload: {
      rootId: "MERGED",
      label: "Merged output",
      head: finalHead,
      tail: finalTail,
      size: totalSize,
      orderedNodeIds: finalOrder,
      detail: {
        label: `Recursive merge finalized (${totalSize} nodes)`,
        detail: `MERGED head = ${finalHead ?? "null"}, tail = ${finalTail ?? "null"}.`,
      },
    },
  })

  const finalResult = {
    operationKind: "merge-sorted-linked-lists" as const,
    strategy: "recursive" as const,
    head: finalHead,
    tail: finalTail,
    size: totalSize,
    reusedNodeCount: totalSize,
    allocatedNodeCount: 0,
    finalValues,
    finalOrderedNodeIds: finalOrder,
    status: "merged" as const,
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "recursiveCall",
    payload: {
      list: {
        kind: "singly",
        head: finalHead,
        tail: finalTail,
        nodes: multiList.nodes,
        size: totalSize,
      },
      orderedNodeIds: finalOrder,
      result: finalResult,
      detail: {
        label: `Completed recursive merge (${totalSize} nodes)`,
        detail: `Rewound ${frameSeq} call frame(s) producing [${finalValues.join(", ")}] with 0 heap node allocations.`,
      },
    },
  })
}

function* executeCopyMerge(
  multiList: MultiListState,
  _provenanceByNodeId: Record<NodeId, NodeProvenance>,
  seed: number | undefined,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const rootA = multiList.roots.A!
  const rootB = multiList.roots.B!
  const totalSize = rootA.size + rootB.size
  const copyAllocator = createSeededLinkedListAllocator({
    seed: (seed ?? 20260408) + 99,
  })

  if (Object.keys(multiList.nodes).length + totalSize > LINKED_LIST_CONSTRAINTS.maxNodes) {
    const failResult = {
      operationKind: "merge-sorted-linked-lists" as const,
      strategy: "copy" as const,
      head: null,
      tail: null,
      size: 0,
      reusedNodeCount: 0 as const,
      allocatedNodeCount: 0 as const,
      finalValues: [],
      finalOrderedNodeIds: [],
      status: "rejected" as const,
      failureReason: `Copy-based merge requires ${Object.keys(multiList.nodes).length + totalSize} distinct nodes (inputs + copies), exceeding the ${LINKED_LIST_CONSTRAINTS.maxNodes}-node limit.`,
    }
    yield context.record({
      type: "linkedList.mutationFailed",
      locationKey: "init",
      payload: {
        code: "ALLOCATION_LIMIT_EXCEEDED",
        message: failResult.failureReason,
        result: failResult,
        detail: {
          label: "Allocation Budget Exceeded",
          detail: failResult.failureReason,
        },
      },
    })
    return
  }

  let a: NodeId | null = rootA.head
  let b: NodeId | null = rootB.head
  let copyIdx = 0
  let copyHead: NodeId | null = null
  let copyTail: NodeId | null = null
  const copiedIds: NodeId[] = []

  const appendCopy = function* (
    srcId: NodeId,
    sourceRoot: "A" | "B",
  ): Generator<ExecutionEvent, void, void> {
    copyIdx += 1
    const newId = `M${copyIdx}`
    const srcNode = multiList.nodes[srcId]!
    const alloc = copyAllocator.allocate(newId, "singly")
    const copiedNode: LinkedListNode = {
      id: newId,
      value: srcNode.value,
      next: null,
      simulatedAddress: alloc.simulatedAddress,
    }
    multiList.nodes[newId] = copiedNode
    copiedIds.push(newId)

    yield context.record({
      type: "linkedList.nodeAllocated",
      locationKey: sourceRoot === "A" ? "selectA" : "selectB",
      metricDeltas: { nodeAllocations: 1, nodeInitializations: 1 },
      payload: {
        node: copiedNode,
        detail: {
          label: `Allocate copy ${newId}(${copiedNode.value}) from ${srcId}`,
          detail: `Allocated new output node ${newId} preserving source ${srcId} in List ${sourceRoot}.`,
        },
      },
    })

    if (copyHead === null) {
      copyHead = newId
      copyTail = newId
    } else {
      multiList.nodes[copyTail!]!.next = newId
      yield context.record({
        type: "linkedList.referenceWritten",
        locationKey: "append",
        metricDeltas: { nextReferenceWrites: 1, referenceWrites: 1 },
        payload: {
          nodeId: copyTail!,
          field: "next",
          previousTargetId: null,
          newTargetId: newId,
          detail: {
            label: `Link ${copyTail}.next = ${newId}`,
            detail: `Appended copy ${newId} to copied output list.`,
          },
        },
      })
      copyTail = newId
    }

    yield context.record({
      type: "linkedList.mergePrefixExtended",
      locationKey: "append",
      metricDeltas: {
        headAssignments: copyIdx === 1 ? 1 : 0,
        tailAssignments: 1,
      },
      payload: {
        nodeId: newId,
        mergedHead: copyHead,
        mergedTail: copyTail,
        newSize: copiedIds.length,
        orderedMergedIds: [...copiedIds],
        detail: {
          label: `Copied output size ${copiedIds.length}`,
          detail: `Copy ${newId} (from ${srcId}) added to MERGED lane.`,
        },
      },
    })
  }

  while (a !== null && b !== null) {
    const nodeA = multiList.nodes[a]!
    const nodeB = multiList.nodes[b]!
    const pickA = nodeA.value <= nodeB.value
    yield context.record({
      type: "linkedList.nodeCompared",
      locationKey: "compare",
      metricDeltas: {
        valueReads: 2,
        comparisons: 1,
        valueComparisons: 1,
      },
      payload: {
        nodeId: a,
        value: nodeA.value,
        target: nodeB.value,
        matched: pickA,
        detail: {
          label: `Compare ${a}(${nodeA.value}) <= ${b}(${nodeB.value})`,
          detail: `Copy-merge selects ${pickA ? `${a} (A)` : `${b} (B)`}.`,
        },
      },
    })

    if (pickA) {
      yield* appendCopy(a, "A")
      a = nodeA.next
    } else {
      yield* appendCopy(b, "B")
      b = nodeB.next
    }
  }

  while (a !== null) {
    yield* appendCopy(a, "A")
    a = multiList.nodes[a]!.next
  }
  while (b !== null) {
    yield* appendCopy(b, "B")
    b = multiList.nodes[b]!.next
  }

  const finalValues = copiedIds.map((id) => multiList.nodes[id]!.value)
  const finalResult = {
    operationKind: "merge-sorted-linked-lists" as const,
    strategy: "copy" as const,
    head: copyHead,
    tail: copyTail,
    size: totalSize,
    reusedNodeCount: 0,
    allocatedNodeCount: totalSize,
    finalValues,
    finalOrderedNodeIds: copiedIds,
    status: "merged" as const,
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "attachSuffix",
    payload: {
      list: {
        kind: "singly",
        head: copyHead,
        tail: copyTail,
        nodes: multiList.nodes,
        size: totalSize,
      },
      orderedNodeIds: copiedIds,
      result: finalResult,
      detail: {
        label: `Copy-merged ${totalSize} new node(s)`,
        detail: `Allocated ${totalSize} fresh copies [${copiedIds.join(", ")}] while leaving List A and List B intact.`,
      },
    },
  })
}
