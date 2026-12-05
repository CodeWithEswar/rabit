import {
  isCircularLinkedListKind,
  linkedListSupportsPrev,
} from "./allocator"
import {
  LINKED_LIST_CONSTRAINTS,
  VALID_LINKED_LIST_KINDS,
  validateLinkedListState,
} from "./invariants"
import type {
  LinkedListNode,
  LinkedListState,
  LinkedListTopologyPolicy,
  LinkedListValidationResult,
  NodeId,
} from "./types"

function failPolicyValidation(
  code: Extract<LinkedListValidationResult, { ok: false }>["code"],
  message: string,
  extra?: { failingNodeId?: NodeId; unreachableNodeIds?: NodeId[] },
): LinkedListValidationResult {
  return {
    ok: false,
    code,
    message,
    ...extra,
    validationTimeComplexity: "Theta(n + 1)",
    validationSpaceComplexity: "O(n)",
  }
}

export function validateLinkedListWithPolicy(
  state: LinkedListState,
  policy: LinkedListTopologyPolicy = "linear-only",
): LinkedListValidationResult {
  if (!VALID_LINKED_LIST_KINDS.includes(state.kind)) {
    return failPolicyValidation(
      "INVALID_KIND",
      `Unsupported linked list topology "${String(state.kind)}".`,
    )
  }

  const nodeEntries = Object.entries(state.nodes)
  const actualCount = nodeEntries.length

  if (actualCount > LINKED_LIST_CONSTRAINTS.maxNodes) {
    return failPolicyValidation(
      "INVALID_SIZE_BOUNDS",
      `Linked list node count ${actualCount} exceeds maximum supported limit ${LINKED_LIST_CONSTRAINTS.maxNodes}.`,
    )
  }

  if (state.size < 0 || !Number.isInteger(state.size) || state.size !== actualCount) {
    return failPolicyValidation(
      "INCONSISTENT_SIZE",
      `Size metadata (${state.size}) does not match stored node count (${actualCount}).`,
    )
  }

  const circular = isCircularLinkedListKind(state.kind)
  const supportsPrev = linkedListSupportsPrev(state.kind)

  if (policy === "linear-only") {
    if (circular) {
      return failPolicyValidation(
        "UNSUPPORTED_TOPOLOGY",
        `This operation requires a linear linked list and does not allow circular topology "${state.kind}".`,
      )
    }
    return validateLinkedListState(state)
  }

  if (policy === "cycle-removal" && supportsPrev) {
    return failPolicyValidation(
      "UNSUPPORTED_TOPOLOGY",
      `Cycle removal is restricted to singly linked structures in this phase; "${state.kind}" requires separate reciprocal-reference repair.`,
    )
  }

  // Validate individual nodes, values, dangling pointers, and prev field contracts.
  for (const [key, node] of nodeEntries) {
    if (!node || key !== node.id || node.id.trim().length === 0) {
      return failPolicyValidation(
        "INVALID_NODE_ID",
        `Normalized node dictionary key "${key}" has invalid or mismatched node ID "${node?.id}".`,
        { failingNodeId: node?.id ?? key },
      )
    }
    if (
      typeof node.value !== "number" ||
      !Number.isFinite(node.value) ||
      !Number.isInteger(node.value) ||
      node.value < LINKED_LIST_CONSTRAINTS.minValue ||
      node.value > LINKED_LIST_CONSTRAINTS.maxValue
    ) {
      return failPolicyValidation(
        "INVALID_VALUE",
        `Node ${node.id} value ${String(node.value)} must be an integer in [${LINKED_LIST_CONSTRAINTS.minValue}, ${LINKED_LIST_CONSTRAINTS.maxValue}].`,
        { failingNodeId: node.id },
      )
    }
    if (
      node.next !== null &&
      !Object.prototype.hasOwnProperty.call(state.nodes, node.next)
    ) {
      return failPolicyValidation(
        "DANGLING_REFERENCE",
        `Node ${node.id}.next references missing node "${node.next}".`,
        { failingNodeId: node.id },
      )
    }
    if (!supportsPrev && node.prev !== undefined && node.prev !== null) {
      return failPolicyValidation(
        "UNSUPPORTED_PREV_REFERENCE",
        `Singly linked node ${node.id} must not carry a prev reference (${node.prev}).`,
        { failingNodeId: node.id },
      )
    }
    if (
      supportsPrev &&
      node.prev !== undefined &&
      node.prev !== null &&
      !Object.prototype.hasOwnProperty.call(state.nodes, node.prev)
    ) {
      return failPolicyValidation(
        "DANGLING_REFERENCE",
        `Node ${node.id}.prev references missing node "${node.prev}".`,
        { failingNodeId: node.id },
      )
    }
  }

  if (actualCount === 0) {
    if (state.head !== null || state.tail !== null) {
      return failPolicyValidation(
        "INCONSISTENT_SIZE",
        "Empty linked list must satisfy head = null and tail = null.",
      )
    }
    return {
      ok: true,
      orderedIds: [],
      validationTimeComplexity: "Theta(n + 1)",
      validationSpaceComplexity: "O(n)",
    }
  }

  if (state.head === null || !Object.prototype.hasOwnProperty.call(state.nodes, state.head)) {
    return failPolicyValidation(
      "INVALID_HEAD",
      `Nonempty list head reference (${String(state.head)}) must point to an existing node.`,
    )
  }

  if (state.tail !== null && !Object.prototype.hasOwnProperty.call(state.nodes, state.tail)) {
    return failPolicyValidation(
      "INVALID_TAIL",
      `Tail reference (${state.tail}) does not reference a valid stored node.`,
      { failingNodeId: state.tail },
    )
  }

  if (circular) {
    return validateLinkedListState(state)
  }

  // Traverse forward links allowing at most one reachable lasso cycle (without leaking cycle info to kernels).
  const orderedIds: NodeId[] = []
  const visited = new Set<NodeId>()
  let cursor: NodeId | null = state.head
  let hasCycle = false
  let cycleEntryId: NodeId | null = null

  while (cursor !== null) {
    if (visited.has(cursor)) {
      hasCycle = true
      cycleEntryId = cursor
      break
    }
    const node: LinkedListNode | undefined = state.nodes[cursor]
    if (!node) {
      return failPolicyValidation("DANGLING_REFERENCE", `Dangling pointer to ${cursor}.`)
    }
    visited.add(cursor)
    orderedIds.push(cursor)
    if (orderedIds.length > LINKED_LIST_CONSTRAINTS.maxNodes) {
      return failPolicyValidation(
        "INVALID_SIZE_BOUNDS",
        "Validation traversal exceeded maximum supported node limit.",
      )
    }
    cursor = node.next
  }

  if (orderedIds.length !== actualCount) {
    const unreachable = Object.keys(state.nodes).filter((id) => !visited.has(id))
    return failPolicyValidation(
      "UNREACHABLE_NODE",
      `Unreachable node(s) detected outside head-reachable path: ${unreachable.join(", ")}.`,
      { unreachableNodeIds: unreachable, failingNodeId: unreachable[0] },
    )
  }

  if (!hasCycle) {
    // Acyclic linear list must match terminal tail if provided (or reject broken tail)
    const lastId = orderedIds[orderedIds.length - 1]!
    if (state.tail !== lastId) {
      return failPolicyValidation(
        "INVALID_TAIL",
        `Linear list tail (${String(state.tail)}) must match terminal node ${lastId}.`,
        { failingNodeId: state.tail ?? lastId },
      )
    }
  } else {
    // Cyclic singly/lasso structure must not declare a conflicting terminal tail
    if (state.tail !== null && !circular) {
      return failPolicyValidation(
        "INVALID_TAIL",
        `Non-circular cyclic lasso input must keep terminal tail null (found ${state.tail}).`,
        { failingNodeId: state.tail },
      )
    }
  }

  // Forward-reference analysis on doubly structures still verifies reciprocal chain links
  // along unique consecutive edges so corrupted doubly prev pointers are caught.
  if (supportsPrev) {
    for (let i = 0; i < orderedIds.length; i++) {
      const id = orderedIds[i]!
      const node = state.nodes[id]!
      const expectedPrev =
        i === 0 ? null : orderedIds[i - 1]!
      if (cycleEntryId === id && i > 0 && (node.prev ?? null) !== expectedPrev && (node.prev ?? null) !== orderedIds[orderedIds.length - 1]) {
        return failPolicyValidation(
          "BROKEN_RECIPROCAL_REFERENCE",
          `Doubly node ${id}.prev (${String(node.prev)}) does not match a valid adjacent predecessor.`,
          { failingNodeId: id },
        )
      }
      if (cycleEntryId !== id && (node.prev ?? null) !== expectedPrev) {
        return failPolicyValidation(
          "BROKEN_RECIPROCAL_REFERENCE",
          `Doubly node ${id}.prev expected ${String(expectedPrev)} but found ${String(node.prev)}.`,
          { failingNodeId: id },
        )
      }
    }
  }

  return {
    ok: true,
    orderedIds,
    validationTimeComplexity: "Theta(n + 1)",
    validationSpaceComplexity: "O(n)",
  }
}

export function assertValidLinkedListState(state: LinkedListState): string[] {
  const result = validateLinkedListState(state)
  if (!result.ok) {
    throw new Error(`[${result.code}] ${result.message}`)
  }
  return result.orderedIds
}

export function isLinkedListStateValid(state: LinkedListState): boolean {
  return validateLinkedListState(state).ok
}

export { validateLinkedListState, type LinkedListValidationResult }
