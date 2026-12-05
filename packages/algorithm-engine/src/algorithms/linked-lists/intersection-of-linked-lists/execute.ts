import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { validateMultiListIntegrity } from "../../../structures/linked-list/identity-validation"
import {
  cloneMultiListState,
  getMultiListRootOrder,
  projectRootToLinkedListState,
} from "../../../structures/linked-list/multi-list"
import { createSharedSuffixMultiListState } from "../../../structures/linked-list/shared-topology"
import type {
  LinkedListIntersectionResult,
  MultiListState,
  NodeId,
  NodeProvenance,
} from "../../../structures/linked-list/types"
import {
  INTERSECTION_LIMITS,
  intersectionInputSchema,
  normalizeIntersectionStrategy,
  type IntersectionInput,
} from "./schema"

function deriveProvenance(multiList: Readonly<MultiListState>): Record<NodeId, NodeProvenance> {
  const orderA = new Set(getMultiListRootOrder(multiList, "A"))
  const orderB = new Set(getMultiListRootOrder(multiList, "B"))
  const provenance: Record<NodeId, NodeProvenance> = {}
  for (const id of Object.keys(multiList.nodes)) {
    const inA = orderA.has(id)
    const inB = orderB.has(id)
    if (inA && inB) provenance[id] = "SHARED"
    else if (inB) provenance[id] = "B"
    else provenance[id] = "A"
  }
  return provenance
}

function measurePostDiscoverySegments(
  multiList: Readonly<MultiListState>,
  intersectionNodeId: NodeId | null,
): { prefixA: number | null; prefixB: number | null; sharedLength: number | null } {
  if (!intersectionNodeId) {
    return { prefixA: null, prefixB: null, sharedLength: null }
  }
  const orderA = getMultiListRootOrder(multiList, "A")
  const orderB = getMultiListRootOrder(multiList, "B")
  const idxA = orderA.indexOf(intersectionNodeId)
  const idxB = orderB.indexOf(intersectionNodeId)
  if (idxA < 0 || idxB < 0) {
    return { prefixA: null, prefixB: null, sharedLength: null }
  }
  return {
    prefixA: idxA,
    prefixB: idxB,
    sharedLength: orderA.length - idxA,
  }
}

export function* executeIntersectionOfLinkedLists(
  rawInput: IntersectionInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const parsed = intersectionInputSchema.parse(rawInput)
  const strategy = normalizeIntersectionStrategy(variant ?? parsed.strategy)

  let multiList: MultiListState
  let provenanceByNodeId: Record<NodeId, NodeProvenance>

  if (parsed.multiList) {
    multiList = cloneMultiListState(parsed.multiList)
    provenanceByNodeId = deriveProvenance(multiList)
  } else {
    const built = createSharedSuffixMultiListState({
      prefixA: parsed.prefixA,
      prefixB: parsed.prefixB,
      sharedSuffix: parsed.sharedSuffix,
      seed: parsed.seed ?? INTERSECTION_LIMITS.defaultSeed,
    })
    multiList = built.multiList
    provenanceByNodeId = built.provenanceByNodeId
  }

  const orderedA = getMultiListRootOrder(multiList, "A")

  yield context.record({
    type: "linkedList.multiListInitialized",
    locationKey: "init",
    payload: {
      algorithmKind: "intersection-of-linked-lists",
      operation: strategy,
      multiList,
      provenanceByNodeId,
      primaryRootId: "A",
      detail: {
        label: `Initialize Intersection (${strategy})`,
        detail: `Staged List A (${multiList.roots.A?.size ?? 0} nodes) and List B (${multiList.roots.B?.size ?? 0} nodes) for read-only identity comparison.`,
      },
    },
  })

  if (parsed.kind !== "singly") {
    const failResult: LinkedListIntersectionResult = {
      operationKind: "intersection-of-linked-lists",
      strategy,
      intersects: false,
      status: "rejected",
      failureReason: `Intersection initially supports linear singly linked lists; received "${parsed.kind}".`,
    }
    yield context.record({
      type: "linkedList.mutationFailed",
      locationKey: "init",
      payload: {
        code: "UNSUPPORTED_TOPOLOGY",
        message: failResult.failureReason!,
        result: failResult,
        detail: {
          label: "Rejected unsupported topology",
          detail: failResult.failureReason!,
        },
      },
    })
    return
  }

  const validation = validateMultiListIntegrity(multiList, { requireDisjoint: false })
  if (!validation.ok) {
    const failResult: LinkedListIntersectionResult = {
      operationKind: "intersection-of-linked-lists",
      strategy,
      intersects: false,
      status: "rejected",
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

  let intersectionId: NodeId | null = null

  if (strategy === "pointer-switching") {
    intersectionId = yield* executePointerSwitching(multiList, context)
  } else if (strategy === "length-alignment") {
    intersectionId = yield* executeLengthAlignment(multiList, context)
  } else {
    intersectionId = yield* executeHashSet(multiList, context)
  }

  const intersectionNode = intersectionId ? multiList.nodes[intersectionId] ?? null : null
  const segments = measurePostDiscoverySegments(multiList, intersectionId)

  yield context.record({
    type: "linkedList.intersectionIdentified",
    locationKey: "done",
    payload: {
      nodeId: intersectionId,
      value: intersectionNode ? intersectionNode.value : null,
      prefixA: segments.prefixA,
      prefixB: segments.prefixB,
      sharedLength: segments.sharedLength,
      detail: intersectionNode
        ? {
            label: `Intersection at ${intersectionNode.id} (${intersectionNode.value})`,
            detail: `Both paths meet at shared node ${intersectionNode.id} (0x${intersectionNode.simulatedAddress.toString(16).toUpperCase()}).`,
            formula: `${intersectionNode.id} === ${intersectionNode.id}`,
          }
        : {
            label: "No Intersection (Disjoint -> null)",
            detail: "Lists share zero node identities; terminated cleanly at null.",
            formula: "a === b === null",
          },
    },
  })

  const finalResult: LinkedListIntersectionResult = intersectionNode
    ? {
        operationKind: "intersection-of-linked-lists",
        strategy,
        intersects: true,
        nodeId: intersectionNode.id,
        value: intersectionNode.value,
        simulatedAddress: intersectionNode.simulatedAddress,
        status: "intersecting",
      }
    : {
        operationKind: "intersection-of-linked-lists",
        strategy,
        intersects: false,
        status: "disjoint",
      }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: "done",
    payload: {
      list: projectRootToLinkedListState(multiList, "A"),
      orderedNodeIds: orderedA,
      result: finalResult,
      detail: intersectionNode
        ? {
            label: `Completed (${strategy}): ${intersectionNode.id}`,
            detail: `Read-only check confirmed shared identity ${intersectionNode.id} (value ${intersectionNode.value}).`,
          }
        : {
            label: `Completed (${strategy}): Disjoint`,
            detail: "Read-only check confirmed zero shared node identities.",
          },
    },
  })
}

function* executePointerSwitching(
  multiList: Readonly<MultiListState>,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, NodeId | null, void> {
  const headA = multiList.roots.A?.head ?? null
  const headB = multiList.roots.B?.head ?? null
  let a: NodeId | null = headA
  let b: NodeId | null = headB

  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 2 },
    payload: {
      pointerName: "POINTER A",
      role: "current",
      targetNodeId: a,
      resetTrails: true,
      detail: {
        label: `Initialize POINTER A -> ${a ?? "null"}`,
        detail: `Set a = headA (${a ?? "null"}) and b = headB (${b ?? "null"}).`,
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
        detail: `Position pointer B at headB (${b ?? "null"}).`,
      },
    },
  })

  let iteration = 0
  const guardLimit = (Object.keys(multiList.nodes).length + 4) * 3

  while (iteration <= guardLimit) {
    const equal = a === b
    yield context.record({
      type: "linkedList.pointerIdentityCompared",
      locationKey: "compare",
      metricDeltas: { identityComparisons: 1, pointerComparisons: 1 },
      payload: {
        leftPointer: "POINTER A",
        rightPointer: "POINTER B",
        leftNodeId: a,
        rightNodeId: b,
        equal,
        phase: "pointer-switching",
        iteration,
        detail: {
          label: equal
            ? `Identity Match: ${a ?? "null"} === ${b ?? "null"}`
            : `Compare Identities: ${a ?? "null"} !== ${b ?? "null"}`,
          detail: equal
            ? `Pointers agree on ${a ?? "null"}; loop terminates.`
            : "Compare NodeId identity strictly (never value equality).",
          formula: `${a ?? "null"} ${equal ? "===" : "!=="} ${b ?? "null"}`,
        },
      },
    })

    if (equal) {
      return a
    }

    // Step Pointer A: switch null -> headB without reading .next, otherwise follow a.next
    const aIsNull = a === null
    yield context.record({
      type: "linkedList.nullChecked",
      locationKey: "stepA",
      metricDeltas: { nullChecks: 1 },
      payload: {
        pointerName: "POINTER A",
        targetNodeId: a,
        isNull: aIsNull,
        detail: {
          label: aIsNull ? "POINTER A reached null -> switch to headB" : `POINTER A (${a}) !== null`,
          detail: aIsNull
            ? `Switch pointer A from null terminator to headB (${headB ?? "null"}).`
            : `Read ${a}.next for pointer A.`,
        },
      },
    })

    if (aIsNull) {
      a = headB
      yield context.record({
        type: "linkedList.pointerSwitchedHead",
        locationKey: "stepA",
        metricDeltas: { headSwitches: 1, pointerAssignments: 1 },
        payload: {
          pointerName: "A",
          fromNodeId: null,
          toHeadId: headB,
          toRootId: "B",
          detail: {
            label: `POINTER A switched -> headB (${headB ?? "null"})`,
            detail: `Pointer A begins second pass on List B to equalize prefix lengths.`,
            formula: `a <- ${headB ?? "null"}`,
          },
        },
      })
    } else {
      const fromA: NodeId = a!
      const nextA: NodeId | null = multiList.nodes[fromA]!.next
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "stepA",
        metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
        payload: {
          fromNodeId: fromA,
          field: "next",
          toNodeId: nextA,
          detail: {
            label: `Read ${fromA}.next -> ${nextA ?? "null"}`,
            detail: `Follow outgoing reference from ${fromA}.`,
          },
        },
      })
      a = nextA
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "stepA",
        metricDeltas: { pointerAssignments: 1, pointerMovements: 1 },
        payload: {
          pointerName: "POINTER A",
          pointerRole: "current",
          fromNodeId: fromA,
          toNodeId: a,
          detail: {
            label: `POINTER A -> ${a ?? "null"}`,
            detail: `Advanced pointer A from ${fromA} to ${a ?? "null"}.`,
          },
        },
      })
    }

    // Step Pointer B: switch null -> headA without reading .next, otherwise follow b.next
    const bIsNull = b === null
    yield context.record({
      type: "linkedList.nullChecked",
      locationKey: "stepB",
      metricDeltas: { nullChecks: 1 },
      payload: {
        pointerName: "POINTER B",
        targetNodeId: b,
        isNull: bIsNull,
        detail: {
          label: bIsNull ? "POINTER B reached null -> switch to headA" : `POINTER B (${b}) !== null`,
          detail: bIsNull
            ? `Switch pointer B from null terminator to headA (${headA ?? "null"}).`
            : `Read ${b}.next for pointer B.`,
        },
      },
    })

    if (bIsNull) {
      b = headA
      yield context.record({
        type: "linkedList.pointerSwitchedHead",
        locationKey: "stepB",
        metricDeltas: { headSwitches: 1, pointerAssignments: 1, completedIterations: 1 },
        payload: {
          pointerName: "B",
          fromNodeId: null,
          toHeadId: headA,
          toRootId: "A",
          detail: {
            label: `POINTER B switched -> headA (${headA ?? "null"})`,
            detail: `Pointer B begins second pass on List A to equalize prefix lengths.`,
            formula: `b <- ${headA ?? "null"}`,
          },
        },
      })
    } else {
      const fromB: NodeId = b!
      const nextB: NodeId | null = multiList.nodes[fromB]!.next
      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "stepB",
        metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
        payload: {
          fromNodeId: fromB,
          field: "next",
          toNodeId: nextB,
          detail: {
            label: `Read ${fromB}.next -> ${nextB ?? "null"}`,
            detail: `Follow outgoing reference from ${fromB}.`,
          },
        },
      })
      b = nextB
      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "stepB",
        metricDeltas: {
          pointerAssignments: 1,
          pointerMovements: 1,
          completedIterations: 1,
        },
        payload: {
          pointerName: "POINTER B",
          pointerRole: "auxiliary",
          fromNodeId: fromB,
          toNodeId: b,
          detail: {
            label: `POINTER B -> ${b ?? "null"}`,
            detail: `Advanced pointer B from ${fromB} to ${b ?? "null"}.`,
          },
        },
      })
    }

    iteration += 1
  }

  return null
}

function* executeLengthAlignment(
  multiList: Readonly<MultiListState>,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, NodeId | null, void> {
  const headA = multiList.roots.A?.head ?? null
  const headB = multiList.roots.B?.head ?? null

  // Count m cleanly without reading root.size metadata
  let m = 0
  let walkA: NodeId | null = headA
  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 1 },
    payload: {
      pointerName: "POINTER A",
      role: "current",
      targetNodeId: walkA,
      resetTrails: true,
      detail: {
        label: `Count List A from ${walkA ?? "null"}`,
        detail: "Measure true chain length m explicitly (ignoring cached size metadata).",
      },
    },
  })

  while (walkA !== null) {
    yield context.record({
      type: "linkedList.nullChecked",
      locationKey: "stepA",
      metricDeltas: { nullChecks: 1 },
      payload: {
        pointerName: "POINTER A",
        targetNodeId: walkA,
        isNull: false,
        detail: { label: `Count node ${walkA} (m = ${m + 1})`, detail: "Increment length counter m." },
      },
    })
    const nextId: NodeId | null = multiList.nodes[walkA]!.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "stepA",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1, countIncrements: 1 },
      payload: {
        fromNodeId: walkA,
        field: "next",
        toNodeId: nextId,
        detail: { label: `Read ${walkA}.next -> ${nextId ?? "null"}`, detail: `Length count m -> ${m + 1}.` },
      },
    })
    m += 1
    const prevA = walkA
    walkA = nextId
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepA",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1, completedIterations: 1 },
      payload: {
        pointerName: "POINTER A",
        pointerRole: "current",
        fromNodeId: prevA,
        toNodeId: walkA,
        detail: { label: `POINTER A -> ${walkA ?? "null"}`, detail: `m = ${m}.` },
      },
    })
  }

  let n = 0
  let walkB: NodeId | null = headB
  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 1 },
    payload: {
      pointerName: "POINTER B",
      role: "auxiliary",
      targetNodeId: walkB,
      detail: {
        label: `Count List B from ${walkB ?? "null"}`,
        detail: "Measure true chain length n explicitly.",
      },
    },
  })

  while (walkB !== null) {
    yield context.record({
      type: "linkedList.nullChecked",
      locationKey: "stepB",
      metricDeltas: { nullChecks: 1 },
      payload: {
        pointerName: "POINTER B",
        targetNodeId: walkB,
        isNull: false,
        detail: { label: `Count node ${walkB} (n = ${n + 1})`, detail: "Increment length counter n." },
      },
    })
    const nextId: NodeId | null = multiList.nodes[walkB]!.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "stepB",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1, countIncrements: 1 },
      payload: {
        fromNodeId: walkB,
        field: "next",
        toNodeId: nextId,
        detail: { label: `Read ${walkB}.next -> ${nextId ?? "null"}`, detail: `Length count n -> ${n + 1}.` },
      },
    })
    n += 1
    const prevB = walkB
    walkB = nextId
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepB",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1, completedIterations: 1 },
      payload: {
        pointerName: "POINTER B",
        pointerRole: "auxiliary",
        fromNodeId: prevB,
        toNodeId: walkB,
        detail: { label: `POINTER B -> ${walkB ?? "null"}`, detail: `n = ${n}.` },
      },
    })
  }

  let a: NodeId | null = headA
  let b: NodeId | null = headB
  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 2 },
    payload: {
      pointerName: "POINTER A",
      role: "current",
      targetNodeId: a,
      detail: {
        label: `Align Phase: m = ${m}, n = ${n}, |m - n| = ${Math.abs(m - n)}`,
        detail: `Reset cursors and pre-advance the longer chain by ${Math.abs(m - n)} node(s).`,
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
      detail: { label: `POINTER B -> ${b ?? "null"}`, detail: "Secondary cursor aligned." },
    },
  })

  let diff = m - n
  while (diff > 0 && a !== null) {
    const nextA: NodeId | null = multiList.nodes[a]!.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "stepA",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        fromNodeId: a,
        field: "next",
        toNodeId: nextA,
        detail: { label: `Pre-advance POINTER A (remaining offset ${diff - 1})`, detail: `Step longer List A forward.` },
      },
    })
    const prevA = a
    a = nextA
    diff -= 1
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepA",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1, completedIterations: 1 },
      payload: {
        pointerName: "POINTER A",
        pointerRole: "current",
        fromNodeId: prevA,
        toNodeId: a,
        detail: { label: `POINTER A -> ${a ?? "null"}`, detail: `Equalizing remaining distance.` },
      },
    })
  }
  while (diff < 0 && b !== null) {
    const nextB: NodeId | null = multiList.nodes[b]!.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "stepB",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        fromNodeId: b,
        field: "next",
        toNodeId: nextB,
        detail: { label: `Pre-advance POINTER B (remaining offset ${-diff - 1})`, detail: `Step longer List B forward.` },
      },
    })
    const prevB = b
    b = nextB
    diff += 1
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepB",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1, completedIterations: 1 },
      payload: {
        pointerName: "POINTER B",
        pointerRole: "auxiliary",
        fromNodeId: prevB,
        toNodeId: b,
        detail: { label: `POINTER B -> ${b ?? "null"}`, detail: `Equalizing remaining distance.` },
      },
    })
  }

  let iter = 0
  while (true) {
    const equal = a === b
    yield context.record({
      type: "linkedList.pointerIdentityCompared",
      locationKey: "compare",
      metricDeltas: { identityComparisons: 1, pointerComparisons: 1 },
      payload: {
        leftPointer: "POINTER A",
        rightPointer: "POINTER B",
        leftNodeId: a,
        rightNodeId: b,
        equal,
        phase: "length-alignment",
        iteration: iter,
        detail: {
          label: equal
            ? `Aligned Match: ${a ?? "null"} === ${b ?? "null"}`
            : `Compare Aligned: ${a ?? "null"} !== ${b ?? "null"}`,
          detail: equal ? "Equal identity reached after alignment." : "Advance both aligned pointers synchronously.",
        },
      },
    })
    if (equal || a === null || b === null) {
      return a === b ? a : null
    }
    const nextA: NodeId | null = multiList.nodes[a]!.next
    const nextB: NodeId | null = multiList.nodes[b]!.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "stepA",
      metricDeltas: { nextReferenceReads: 2, referenceReads: 2 },
      payload: {
        fromNodeId: a,
        field: "next",
        toNodeId: nextA,
        detail: { label: `Advance aligned pair (${a} -> ${nextA ?? "null"}, ${b} -> ${nextB ?? "null"})`, detail: "Step synchronously." },
      },
    })
    const prevA = a
    const prevB = b
    a = nextA
    b = nextB
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepA",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1 },
      payload: {
        pointerName: "POINTER A",
        pointerRole: "current",
        fromNodeId: prevA,
        toNodeId: a,
        detail: { label: `POINTER A -> ${a ?? "null"}`, detail: "Synchronized step." },
      },
    })
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepB",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1, completedIterations: 1 },
      payload: {
        pointerName: "POINTER B",
        pointerRole: "auxiliary",
        fromNodeId: prevB,
        toNodeId: b,
        detail: { label: `POINTER B -> ${b ?? "null"}`, detail: "Synchronized step." },
      },
    })
    iter += 1
  }
}

function* executeHashSet(
  multiList: Readonly<MultiListState>,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, NodeId | null, void> {
  const visited = new Set<NodeId>()
  let a: NodeId | null = multiList.roots.A?.head ?? null

  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 1 },
    payload: {
      pointerName: "POINTER A",
      role: "current",
      targetNodeId: a,
      resetTrails: true,
      detail: {
        label: `Populate Visited NodeId Set from A (${a ?? "null"})`,
        detail: "Record every node identity in List A inside an O(m) identity hash set.",
      },
    },
  })

  while (a !== null) {
    const node = multiList.nodes[a]!
    visited.add(a)
    yield context.record({
      type: "linkedList.visitedSetEntryAdded",
      locationKey: "stepA",
      metricDeltas: { setInsertions: 1, maxSetSize: visited.size },
      payload: {
        nodeId: a,
        value: node.value,
        setSize: visited.size,
        detail: {
          label: `VisitedSet.add(${a})`,
          detail: `Inserted NodeId ${a} (value ${node.value}) into visited identity set (size ${visited.size}).`,
        },
      },
    })

    const nextA: NodeId | null = node.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "stepA",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        fromNodeId: a,
        field: "next",
        toNodeId: nextA,
        detail: { label: `Read ${a}.next -> ${nextA ?? "null"}`, detail: "Continue indexing List A." },
      },
    })
    const prevA = a
    a = nextA
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepA",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1, completedIterations: 1 },
      payload: {
        pointerName: "POINTER A",
        pointerRole: "current",
        fromNodeId: prevA,
        toNodeId: a,
        detail: { label: `POINTER A -> ${a ?? "null"}`, detail: "Proceed along List A." },
      },
    })
  }

  let b: NodeId | null = multiList.roots.B?.head ?? null
  yield context.record({
    type: "linkedList.pointerInitialized",
    locationKey: "init",
    metricDeltas: { pointerAssignments: 1 },
    payload: {
      pointerName: "POINTER B",
      role: "auxiliary",
      targetNodeId: b,
      detail: {
        label: `Probe List B against VisitedSet (${b ?? "null"})`,
        detail: "Scan List B checking strictly for existing NodeId keys.",
      },
    },
  })

  let iter = 0
  while (b !== null) {
    const hit = visited.has(b)
    yield context.record({
      type: "linkedList.pointerIdentityCompared",
      locationKey: "compare",
      metricDeltas: { setLookups: 1, identityComparisons: 1, pointerComparisons: 1 },
      payload: {
        leftPointer: "POINTER B",
        rightPointer: "VISITED SET",
        leftNodeId: b,
        rightNodeId: hit ? b : null,
        equal: hit,
        phase: "hash-set",
        iteration: iter,
        detail: {
          label: hit ? `VisitedSet.has(${b}) -> true` : `VisitedSet.has(${b}) -> false`,
          detail: hit
            ? `First shared NodeId ${b} found in visited set.`
            : `NodeId ${b} not in List A set (ignoring scalar payload value).`,
        },
      },
    })
    if (hit) {
      return b
    }

    const nextB: NodeId | null = multiList.nodes[b]!.next
    yield context.record({
      type: "linkedList.referenceRead",
      locationKey: "stepB",
      metricDeltas: { nextReferenceReads: 1, referenceReads: 1 },
      payload: {
        fromNodeId: b,
        field: "next",
        toNodeId: nextB,
        detail: { label: `Read ${b}.next -> ${nextB ?? "null"}`, detail: "Continue probing List B." },
      },
    })
    const prevB = b
    b = nextB
    yield context.record({
      type: "linkedList.pointerMoved",
      locationKey: "stepB",
      metricDeltas: { pointerAssignments: 1, pointerMovements: 1, completedIterations: 1 },
      payload: {
        pointerName: "POINTER B",
        pointerRole: "auxiliary",
        fromNodeId: prevB,
        toNodeId: b,
        detail: { label: `POINTER B -> ${b ?? "null"}`, detail: "Advance pointer B." },
      },
    })
    iter += 1
  }

  return null
}
