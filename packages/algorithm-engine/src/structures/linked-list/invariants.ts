import {
  isCircularLinkedListKind,
  linkedListSupportsPrev,
} from "./allocator"
import type {
  LinkedListKind,
  LinkedListNode,
  LinkedListState,
  LinkedListValidationResult,
  NodeId,
} from "./types"

export const LINKED_LIST_CONSTRAINTS = {
  minNodes: 0,
  maxNodes: 128,
  minValue: -999_999,
  maxValue: 999_999,
} as const

export const VALID_LINKED_LIST_KINDS: readonly LinkedListKind[] = [
  "singly",
  "doubly",
  "circular-singly",
  "circular-doubly",
]

function failValidation(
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

function validateNodeValue(node: LinkedListNode): LinkedListValidationResult | null {
  if (!node.id || typeof node.id !== "string" || node.id.trim().length === 0) {
    return failValidation("INVALID_NODE_ID", "Every linked-list node must define a non-empty string ID.")
  }
  if (typeof node.value !== "number" || !Number.isFinite(node.value)) {
    return failValidation(
      "INVALID_VALUE",
      `Node ${node.id} contains non-finite numeric value.`,
      { failingNodeId: node.id },
    )
  }
  if (!Number.isInteger(node.value)) {
    return failValidation(
      "NON_INTEGER_VALUE",
      `Node ${node.id} value ${node.value} must be an integer in [${LINKED_LIST_CONSTRAINTS.minValue}, ${LINKED_LIST_CONSTRAINTS.maxValue}].`,
      { failingNodeId: node.id },
    )
  }
  if (
    node.value < LINKED_LIST_CONSTRAINTS.minValue ||
    node.value > LINKED_LIST_CONSTRAINTS.maxValue
  ) {
    return failValidation(
      "INVALID_VALUE",
      `Node ${node.id} value ${node.value} exceeds bounds [${LINKED_LIST_CONSTRAINTS.minValue}, ${LINKED_LIST_CONSTRAINTS.maxValue}].`,
      { failingNodeId: node.id },
    )
  }
  return null
}

/**
 * Strictly validates topology invariants for singly, doubly, circular-singly,
 * and circular-doubly linked lists before executing any traversal kernel.
 *
 * Validation runs in Theta(n + 1) time with O(n) visited-set auxiliary storage.
 */
export function validateLinkedListState(
  state: LinkedListState,
): LinkedListValidationResult {
  if (!VALID_LINKED_LIST_KINDS.includes(state.kind)) {
    return failValidation(
      "INVALID_KIND",
      `Unsupported linked list topology "${String(state.kind)}".`,
    )
  }

  const nodeEntries = Object.entries(state.nodes)
  const actualCount = nodeEntries.length

  if (actualCount > LINKED_LIST_CONSTRAINTS.maxNodes) {
    return failValidation(
      "INVALID_SIZE_BOUNDS",
      `Linked list node count ${actualCount} exceeds maximum supported limit ${LINKED_LIST_CONSTRAINTS.maxNodes}.`,
    )
  }

  if (state.size < 0 || !Number.isInteger(state.size)) {
    return failValidation(
      "INCONSISTENT_SIZE",
      `Linked list size metadata (${state.size}) must be a non-negative integer.`,
    )
  }

  // Validate key/id correspondence, node values, and prev-field rules across all stored nodes
  const supportsPrev = linkedListSupportsPrev(state.kind)
  for (const [key, node] of nodeEntries) {
    if (!node || key !== node.id) {
      return failValidation(
        "DUPLICATE_NODE_ID",
        `Normalized node dictionary key "${key}" does not match node ID "${node?.id}".`,
        { failingNodeId: node?.id ?? key },
      )
    }
    const valueErr = validateNodeValue(node)
    if (valueErr) return valueErr

    if (node.next !== null && !Object.prototype.hasOwnProperty.call(state.nodes, node.next)) {
      return failValidation(
        "DANGLING_REFERENCE",
        `Node ${node.id}.next references missing node "${node.next}".`,
        { failingNodeId: node.id },
      )
    }

    if (!supportsPrev && node.prev !== undefined && node.prev !== null) {
      return failValidation(
        "UNSUPPORTED_PREV_REFERENCE",
        `Singly linked node ${node.id} must not hold an active previous reference (${node.prev}).`,
        { failingNodeId: node.id },
      )
    }

    if (
      supportsPrev &&
      node.prev !== undefined &&
      node.prev !== null &&
      !Object.prototype.hasOwnProperty.call(state.nodes, node.prev)
    ) {
      return failValidation(
        "DANGLING_REFERENCE",
        `Node ${node.id}.prev references missing node "${node.prev}".`,
        { failingNodeId: node.id },
      )
    }
  }

  // Empty-list invariants
  if (actualCount === 0) {
    if (state.head !== null || state.tail !== null || state.size !== 0) {
      return failValidation(
        "INCONSISTENT_SIZE",
        "Empty linked list must satisfy head = null, tail = null, and size = 0 with empty nodes.",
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
    return failValidation(
      "INVALID_HEAD",
      `Nonempty list head reference (${String(state.head)}) must point to an existing node.`,
    )
  }

  if (state.tail === null || !Object.prototype.hasOwnProperty.call(state.nodes, state.tail)) {
    return failValidation(
      "INVALID_TAIL",
      `Nonempty list tail reference (${String(state.tail)}) must point to an existing node.`,
    )
  }

  if (state.size !== actualCount) {
    return failValidation(
      "INCONSISTENT_SIZE",
      `Size metadata (${state.size}) does not match stored node count (${actualCount}).`,
    )
  }

  const headNode = state.nodes[state.head]!
  const tailNode = state.nodes[state.tail]!
  const circular = isCircularLinkedListKind(state.kind)

  if (!circular) {
    if (tailNode.next !== null) {
      return failValidation(
        "INVALID_TAIL_NEXT",
        `Linear list tail ${tailNode.id}.next must be null (found ${tailNode.next}).`,
        { failingNodeId: tailNode.id },
      )
    }
    if (supportsPrev && (headNode.prev ?? null) !== null) {
      return failValidation(
        "INVALID_HEAD_PREV",
        `Linear doubly linked list head ${headNode.id}.prev must be null (found ${headNode.prev}).`,
        { failingNodeId: headNode.id },
      )
    }
  } else {
    if (tailNode.next !== state.head) {
      return failValidation(
        "INVALID_TAIL_NEXT",
        `Circular list tail ${tailNode.id}.next must reference head ${state.head} (found ${String(tailNode.next)}).`,
        { failingNodeId: tailNode.id },
      )
    }
    if (supportsPrev && headNode.prev !== state.tail) {
      return failValidation(
        "INVALID_HEAD_PREV",
        `Circular doubly linked list head ${headNode.id}.prev must reference tail ${state.tail} (found ${String(headNode.prev)}).`,
        { failingNodeId: headNode.id },
      )
    }
  }

  // Forward chain verification using visited set (O(n))
  const orderedIds: NodeId[] = []
  const visited = new Set<NodeId>()
  let cursor: NodeId | null = state.head

  while (cursor !== null) {
    if (visited.has(cursor)) {
      if (circular && cursor === state.head && orderedIds.length === actualCount) {
        break
      }
      if (circular) {
        return failValidation(
          "DISCONNECTED_CYCLE",
          `Circular list returned to already-visited node ${cursor} after ${orderedIds.length} of ${actualCount} nodes.`,
          { failingNodeId: cursor },
        )
      }
      return failValidation(
        "UNEXPECTED_CYCLE",
        `Accidental cycle detected at node ${cursor} in linear ${state.kind} list.`,
        { failingNodeId: cursor },
      )
    }

    const node: LinkedListNode | undefined = state.nodes[cursor]
    if (!node) {
      return failValidation("DANGLING_REFERENCE", `Dangling pointer to ${cursor}.`)
    }

    visited.add(cursor)
    orderedIds.push(cursor)

    if (circular && node.next === null) {
      return failValidation(
        "UNEXPECTED_NULL",
        `Circular list encountered unexpected null next pointer at node ${node.id}.`,
        { failingNodeId: node.id },
      )
    }

    if (orderedIds.length > LINKED_LIST_CONSTRAINTS.maxNodes) {
      return failValidation(
        "UNEXPECTED_CYCLE",
        "Traversal safety guard exceeded maximum node bound during validation.",
        { failingNodeId: cursor },
      )
    }

    cursor = node.next
    if (circular && cursor === state.head) {
      break
    }
  }

  if (orderedIds.length !== actualCount) {
    const unreachable = Object.keys(state.nodes).filter((id) => !visited.has(id))
    return failValidation(
      "UNREACHABLE_NODE",
      `Unreachable node(s) detected outside canonical head-to-tail chain: ${unreachable.join(", ")}.`,
      { unreachableNodeIds: unreachable, failingNodeId: unreachable[0] },
    )
  }

  if (orderedIds[orderedIds.length - 1] !== state.tail) {
    return failValidation(
      "INVALID_TAIL",
      `Final reachable node ${orderedIds[orderedIds.length - 1]} does not match tail ${state.tail}.`,
      { failingNodeId: state.tail },
    )
  }

  // Validate reciprocal previous links when doubly linked
  if (supportsPrev) {
    for (let i = 0; i < orderedIds.length; i++) {
      const currentId = orderedIds[i]!
      const current = state.nodes[currentId]!
      const expectedNext =
        i + 1 < orderedIds.length
          ? orderedIds[i + 1]!
          : circular
            ? state.head
            : null
      const expectedPrev =
        i - 1 >= 0
          ? orderedIds[i - 1]!
          : circular
            ? state.tail
            : null

      if (current.next !== expectedNext) {
        return failValidation(
          "BROKEN_RECIPROCAL_REFERENCE",
          `Node ${currentId}.next expected ${String(expectedNext)} but found ${String(current.next)}.`,
          { failingNodeId: currentId },
        )
      }
      if ((current.prev ?? null) !== expectedPrev) {
        return failValidation(
          "BROKEN_RECIPROCAL_REFERENCE",
          `Node ${currentId}.prev expected ${String(expectedPrev)} but found ${String(current.prev)}.`,
          { failingNodeId: currentId },
        )
      }
    }

    // Verify backward traversal covers exact reversed identities
    const backwardVisited = new Set<NodeId>()
    let backCursor: NodeId | null = state.tail
    let backSteps = 0
    while (backCursor !== null) {
      if (backwardVisited.has(backCursor)) {
        if (circular && backCursor === state.tail && backSteps === actualCount) {
          break
        }
        return failValidation(
          "BROKEN_RECIPROCAL_REFERENCE",
          `Backward traversal encountered premature cycle at ${backCursor}.`,
          { failingNodeId: backCursor },
        )
      }
      const bNode: LinkedListNode | undefined = state.nodes[backCursor]
      if (!bNode) {
        return failValidation(
          "DANGLING_REFERENCE",
          `Backward traversal encountered dangling reference ${backCursor}.`,
        )
      }
      backwardVisited.add(backCursor)
      const expectedForwardId = orderedIds[orderedIds.length - 1 - backSteps]
      if (backCursor !== expectedForwardId) {
        return failValidation(
          "BROKEN_RECIPROCAL_REFERENCE",
          `Backward traversal node ${backCursor} mismatch against forward order (${expectedForwardId}).`,
          { failingNodeId: backCursor },
        )
      }
      backSteps++
      backCursor = bNode.prev ?? null
      if (circular && backCursor === state.tail) {
        break
      }
    }

    if (backwardVisited.size !== orderedIds.length) {
      return failValidation(
        "BROKEN_RECIPROCAL_REFERENCE",
        "Backward traversal did not visit all nodes covered by forward traversal.",
      )
    }
  }

  return {
    ok: true,
    orderedIds,
    validationTimeComplexity: "Theta(n + 1)",
    validationSpaceComplexity: "O(n)",
  }
}
