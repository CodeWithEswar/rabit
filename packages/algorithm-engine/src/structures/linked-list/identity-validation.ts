import { LINKED_LIST_CONSTRAINTS } from "./invariants"
import type {
  LinkedListState,
  MultiListState,
  NodeId,
} from "./types"
import { validateLinkedListWithPolicy } from "./validation"

export type MultiListValidationResult =
  | {
      ok: true
      distinctNodeCount: number
      orderedByRoot: Record<string, NodeId[]>
    }
  | {
      ok: false
      code:
        | "INVALID_SIZE_BOUNDS"
        | "INVALID_VALUE"
        | "NON_INTEGER_VALUE"
        | "INVALID_HEAD"
        | "INVALID_TAIL"
        | "DANGLING_REFERENCE"
        | "UNEXPECTED_CYCLE"
        | "UNEXPECTED_PREV"
        | "INCONSISTENT_SIZE"
        | "UNSORTED_INPUT"
        | "OVERLAPPING_LISTS"
        | "INVALID_SHARED_SUFFIX"
        | "INVALID_N"
        | "UNSUPPORTED_TOPOLOGY"
      message: string
      failingRootId?: string
      failingNodeId?: NodeId
    }

/**
 * Validates multi-root linear singly linked state cleanly before execution.
 * Does NOT leak shared intersection identity back to kernels.
 */
export function validateMultiListIntegrity(
  multiList: Readonly<MultiListState>,
  options: { requireDisjoint?: boolean } = {},
): MultiListValidationResult {
  const distinctIds = Object.keys(multiList.nodes)
  if (distinctIds.length > LINKED_LIST_CONSTRAINTS.maxNodes) {
    return {
      ok: false,
      code: "INVALID_SIZE_BOUNDS",
      message: `Combined distinct node count (${distinctIds.length}) exceeds maximum of ${LINKED_LIST_CONSTRAINTS.maxNodes}.`,
    }
  }

  for (const [id, node] of Object.entries(multiList.nodes)) {
    if (!Number.isFinite(node.value) || !Number.isInteger(node.value)) {
      return {
        ok: false,
        code: "NON_INTEGER_VALUE",
        message: `Node ${id} holds a non-integer value (${node.value}).`,
        failingNodeId: id,
      }
    }
    if (
      node.value < LINKED_LIST_CONSTRAINTS.minValue ||
      node.value > LINKED_LIST_CONSTRAINTS.maxValue
    ) {
      return {
        ok: false,
        code: "INVALID_VALUE",
        message: `Node ${id} value ${node.value} is outside [${LINKED_LIST_CONSTRAINTS.minValue}, ${LINKED_LIST_CONSTRAINTS.maxValue}].`,
        failingNodeId: id,
      }
    }
    if (node.prev !== undefined && node.prev !== null) {
      return {
        ok: false,
        code: "UNEXPECTED_PREV",
        message: `Multi-list singly topology prohibits non-null prev reference on ${id}.`,
        failingNodeId: id,
      }
    }
    if (node.next !== null && !multiList.nodes[node.next]) {
      return {
        ok: false,
        code: "DANGLING_REFERENCE",
        message: `Node ${id}.next references missing node "${node.next}".`,
        failingNodeId: id,
      }
    }
  }

  const orderedByRoot: Record<string, NodeId[]> = {}
  const visitedPerRoot: Record<string, Set<NodeId>> = {}

  for (const [rootId, root] of Object.entries(multiList.roots)) {
    if (root.head !== null && !multiList.nodes[root.head]) {
      return {
        ok: false,
        code: "INVALID_HEAD",
        message: `Root "${rootId}" head references missing node "${root.head}".`,
        failingRootId: rootId,
      }
    }
    if (root.tail !== null && !multiList.nodes[root.tail]) {
      return {
        ok: false,
        code: "INVALID_TAIL",
        message: `Root "${rootId}" tail references missing node "${root.tail}".`,
        failingRootId: rootId,
      }
    }

    const seen = new Set<NodeId>()
    const ordered: NodeId[] = []
    let cursor = root.head
    while (cursor !== null) {
      if (seen.has(cursor)) {
        return {
          ok: false,
          code: "UNEXPECTED_CYCLE",
          message: `Root "${rootId}" contains a cycle at node ${cursor}; linear singly topology required.`,
          failingRootId: rootId,
          failingNodeId: cursor,
        }
      }
      seen.add(cursor)
      ordered.push(cursor)
      cursor = multiList.nodes[cursor]!.next
    }

    if (ordered.length !== root.size) {
      return {
        ok: false,
        code: "INCONSISTENT_SIZE",
        message: `Root "${rootId}" size metadata (${root.size}) disagrees with reachable length (${ordered.length}).`,
        failingRootId: rootId,
      }
    }
    const expectedTail = ordered[ordered.length - 1] ?? null
    if (root.tail !== expectedTail) {
      return {
        ok: false,
        code: "INVALID_TAIL",
        message: `Root "${rootId}" tail metadata (${root.tail ?? "null"}) disagrees with actual terminal node (${expectedTail ?? "null"}).`,
        failingRootId: rootId,
      }
    }

    orderedByRoot[rootId] = ordered
    visitedPerRoot[rootId] = seen
  }

  const orderA = orderedByRoot.A ?? []
  const orderB = orderedByRoot.B ?? []
  const setA = visitedPerRoot.A ?? new Set<NodeId>()

  if (options.requireDisjoint) {
    for (const id of orderB) {
      if (setA.has(id)) {
        return {
          ok: false,
          code: "OVERLAPPING_LISTS",
          message: `Input lists A and B share node identity "${id}". Destructive merge requires disjoint input ownership.`,
          failingNodeId: id,
        }
      }
    }
  } else {
    // Check shared-suffix linear invariant: once roots share a node, all subsequent nodes match identically
    const firstSharedInB = orderB.findIndex((id) => setA.has(id))
    if (firstSharedInB !== -1) {
      const sharedHead = orderB[firstSharedInB]!
      const idxInA = orderA.indexOf(sharedHead)
      const tailA = orderA.slice(idxInA)
      const tailB = orderB.slice(firstSharedInB)
      if (
        tailA.length !== tailB.length ||
        tailA.some((id, i) => id !== tailB[i])
      ) {
        return {
          ok: false,
          code: "INVALID_SHARED_SUFFIX",
          message: `Shared node "${sharedHead}" diverges across downstream tails, violating singly linear next semantics.`,
          failingNodeId: sharedHead,
        }
      }
    }
  }

  return {
    ok: true,
    distinctNodeCount: distinctIds.length,
    orderedByRoot,
  }
}

/**
 * Validates Merge Sorted Linked Lists prerequisites: valid disjoint singly chains
 * and nondecreasing sorted order in both A and B (never mutates/sorts automatically).
 */
export function validateMergeInputs(
  multiList: Readonly<MultiListState>,
): MultiListValidationResult {
  const base = validateMultiListIntegrity(multiList, { requireDisjoint: true })
  if (!base.ok) return base

  for (const rootId of ["A", "B"] as const) {
    const ordered = base.orderedByRoot[rootId] ?? []
    for (let i = 1; i < ordered.length; i++) {
      const prevNode = multiList.nodes[ordered[i - 1]!]!
      const currNode = multiList.nodes[ordered[i]!]!
      if (prevNode.value > currNode.value) {
        return {
          ok: false,
          code: "UNSORTED_INPUT",
          message: `List ${rootId} is not sorted in nondecreasing order (${prevNode.id}:${prevNode.value} > ${currNode.id}:${currNode.value}).`,
          failingRootId: rootId,
          failingNodeId: currNode.id,
        }
      }
    }
  }

  return base
}

/**
 * Validates Remove Nth Node from End input: linear singly linked list with 1 <= N <= L.
 */
export function validateRemoveNthInput(
  listState: Readonly<LinkedListState>,
  requestedN: number,
):
  | { ok: true; orderedIds: NodeId[]; length: number }
  | { ok: false; code: string; message: string } {
  if (listState.kind !== "singly") {
    return {
      ok: false,
      code: "UNSUPPORTED_TOPOLOGY",
      message: `Remove Nth Node from End initially supports linear singly linked lists; received "${listState.kind}".`,
    }
  }
  const topoCheck = validateLinkedListWithPolicy(listState, "linear-only")
  if (!topoCheck.ok) {
    return {
      ok: false,
      code: topoCheck.code,
      message: topoCheck.message,
    }
  }
  if (!Number.isFinite(requestedN) || !Number.isInteger(requestedN)) {
    return {
      ok: false,
      code: "INVALID_N",
      message: `Requested position N must be an integer; received ${requestedN}.`,
    }
  }
  const L = topoCheck.orderedIds.length
  if (L === 0) {
    return {
      ok: false,
      code: "EMPTY_LIST",
      message: `Cannot remove N = ${requestedN} from an empty linked list (L = 0).`,
    }
  }
  if (requestedN < 1 || requestedN > L) {
    return {
      ok: false,
      code: "INVALID_N",
      message: `Requested N = ${requestedN} is out of valid bounds [1, ${L}].`,
    }
  }
  return {
    ok: true,
    orderedIds: topoCheck.orderedIds,
    length: L,
  }
}
