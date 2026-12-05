import { createSeededRng } from "../../validation/input-validation"
import { computeIllustrativeLinkedListMemory } from "./allocator"
import { createDeterministicNodeId } from "./factory"
import { isCircularLinkedListKind, linkedListSupportsPrev } from "./allocator"
import type {
  LinkedListAllocationEntry,
  LinkedListKind,
  LinkedListNode,
  LinkedListState,
  NodeId,
} from "./types"

/**
 * Generates the next unused stable NodeId without ever reusing active IDs
 * or previously retired IDs from the same session/trace.
 */
export function allocateNextStableNodeId(
  list: LinkedListState,
  retiredNodeIds: ReadonlySet<NodeId>,
  idPrefix: string = "N",
): NodeId {
  let ordinal = list.size + retiredNodeIds.size + 1
  for (const id of Object.keys(list.nodes)) {
    const match = /^N(\d+)$/.exec(id)
    if (match) {
      ordinal = Math.max(ordinal, Number(match[1]) + 1)
    }
  }
  for (const id of retiredNodeIds) {
    const match = /^N(\d+)$/.exec(id)
    if (match) {
      ordinal = Math.max(ordinal, Number(match[1]) + 1)
    }
  }
  let candidate = createDeterministicNodeId(ordinal - 1, idPrefix)
  while (list.nodes[candidate] || retiredNodeIds.has(candidate)) {
    ordinal += 1
    candidate = createDeterministicNodeId(ordinal - 1, idPrefix)
  }
  return candidate
}

/**
 * Allocates an 8-byte aligned noncontiguous simulated address that does not collide
 * with any currently allocated node inside the list or pending lane.
 */
export function allocateNoncontiguousMutationAddress(
  usedAddresses: ReadonlySet<number>,
  kind: LinkedListKind,
  seed: number,
  allocationSeq: number,
): { entry: LinkedListAllocationEntry; address: number } {
  const layout = computeIllustrativeLinkedListMemory(kind, 1)
  const rng = createSeededRng((seed ^ (allocationSeq * 2654435761)) >>> 0)
  const existing = Array.from(usedAddresses)
  const base = existing.length > 0 ? Math.max(...existing) : 0x1000
  const gapUnits = 3 + Math.floor(rng() * 11)
  let address = base + gapUnits * 8
  while (usedAddresses.has(address)) {
    address += 16
  }
  return {
    address,
    entry: {
      nodeId: `pending-${allocationSeq}`,
      simulatedAddress: address,
      bytesAllocated: layout.bytesPerNode,
      orderAllocated: allocationSeq,
    },
  }
}

/**
 * Allocates one detached unlinked node without mutating list topology.
 */
export function allocateDetachedLinkedListNode(options: {
  list: LinkedListState
  value: number
  retiredNodeIds: ReadonlySet<NodeId>
  usedAddresses: Set<number>
  seed: number
  allocationSeq: number
  idPrefix?: string
}): { node: LinkedListNode; allocationEntry: LinkedListAllocationEntry } {
  const id = allocateNextStableNodeId(
    options.list,
    options.retiredNodeIds,
    options.idPrefix ?? "N",
  )
  const { address, entry } = allocateNoncontiguousMutationAddress(
    options.usedAddresses,
    options.list.kind,
    options.seed,
    options.allocationSeq,
  )
  options.usedAddresses.add(address)

  const node: LinkedListNode = {
    id,
    value: options.value,
    next: null,
    ...(linkedListSupportsPrev(options.list.kind) ? { prev: null } : {}),
    simulatedAddress: address,
  }

  return {
    node,
    allocationEntry: {
      ...entry,
      nodeId: id,
    },
  }
}

/**
 * Safely extracts reachable logical order from current head pointers while tolerating
 * partial/intermediate states without throwing or entering infinite loops.
 */
export function computeSafeReachableOrder(list: LinkedListState): NodeId[] {
  if (!list.head || !list.nodes[list.head]) {
    return []
  }
  const order: NodeId[] = []
  const seen = new Set<NodeId>()
  const limit = Math.max(Object.keys(list.nodes).length + 2, 16)
  let cursor: NodeId | null = list.head

  while (cursor && !seen.has(cursor) && order.length < limit) {
    const node: LinkedListNode | undefined = list.nodes[cursor]
    if (!node) break
    seen.add(cursor)
    order.push(cursor)
    cursor = node.next
    if (isCircularLinkedListKind(list.kind) && cursor === list.head) {
      break
    }
  }

  return order
}

export function collectOrderedValuesFromState(list: LinkedListState): number[] {
  return computeSafeReachableOrder(list)
    .map((id) => list.nodes[id]?.value)
    .filter((v): v is number => typeof v === "number")
}
