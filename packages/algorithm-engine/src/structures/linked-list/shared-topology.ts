import { createSeededLinkedListAllocator } from "./allocator"
import { LINKED_LIST_CONSTRAINTS } from "./invariants"
import type {
  LinkedListNode,
  MultiListState,
  NodeId,
  NodeProvenance,
} from "./types"

export interface CreateSharedSuffixTopologyInput {
  prefixA: readonly number[]
  prefixB: readonly number[]
  sharedSuffix: readonly number[]
  seed?: number
}

export interface BuiltSharedSuffixTopology {
  multiList: MultiListState
  provenanceByNodeId: Record<NodeId, NodeProvenance>
  orderedA: NodeId[]
  orderedB: NodeId[]
  orderedShared: NodeId[]
}

/**
 * Constructs a canonical Y-shaped linear singly topology where List A and List B
 * have independent prefix nodes A1..Ap / B1..Bq connecting into one shared
 * suffix object chain C1..Cs (or disjoint if sharedSuffix is empty).
 * Shared nodes are stored once and counted once against the 128-node limit.
 */
export function createSharedSuffixMultiListState({
  prefixA,
  prefixB,
  sharedSuffix,
  seed = 20260410,
}: CreateSharedSuffixTopologyInput): BuiltSharedSuffixTopology {
  const totalDistinct = prefixA.length + prefixB.length + sharedSuffix.length
  if (totalDistinct > LINKED_LIST_CONSTRAINTS.maxNodes) {
    throw new Error(
      `Combined distinct node count (${totalDistinct}) exceeds maximum of ${LINKED_LIST_CONSTRAINTS.maxNodes}.`,
    )
  }

  const allocator = createSeededLinkedListAllocator({ seed })
  const nodes: Record<NodeId, LinkedListNode> = {}
  const provenanceByNodeId: Record<NodeId, NodeProvenance> = {}
  const orderedShared: NodeId[] = []

  // Allocate shared suffix once
  for (let i = 0; i < sharedSuffix.length; i++) {
    const id = `C${i + 1}`
    const alloc = allocator.allocate(id, "singly")
    orderedShared.push(id)
    provenanceByNodeId[id] = "SHARED"
    nodes[id] = {
      id,
      value: Math.trunc(sharedSuffix[i]!),
      next: i + 1 < sharedSuffix.length ? `C${i + 2}` : null,
      simulatedAddress: alloc.simulatedAddress,
    }
  }

  const sharedHead = orderedShared[0] ?? null
  const sharedTail = orderedShared[orderedShared.length - 1] ?? null

  const buildBranch = (
    prefix: "A" | "B",
    vals: readonly number[],
  ): {
    prefixIds: NodeId[]
    head: NodeId | null
    tail: NodeId | null
    size: number
  } => {
    const prefixIds: NodeId[] = []
    for (let i = 0; i < vals.length; i++) {
      const id = `${prefix}${i + 1}`
      const alloc = allocator.allocate(id, "singly")
      prefixIds.push(id)
      provenanceByNodeId[id] = prefix
      nodes[id] = {
        id,
        value: Math.trunc(vals[i]!),
        next: i + 1 < vals.length ? `${prefix}${i + 2}` : sharedHead,
        simulatedAddress: alloc.simulatedAddress,
      }
    }
    const head = prefixIds[0] ?? sharedHead
    const tail = sharedTail ?? prefixIds[prefixIds.length - 1] ?? null
    const size = prefixIds.length + orderedShared.length
    return { prefixIds, head, tail, size }
  }

  const branchA = buildBranch("A", prefixA)
  const branchB = buildBranch("B", prefixB)

  return {
    multiList: {
      nodes,
      roots: {
        A: {
          id: "A",
          label: "List A",
          head: branchA.head,
          tail: branchA.tail,
          size: branchA.size,
        },
        B: {
          id: "B",
          label: "List B",
          head: branchB.head,
          tail: branchB.tail,
          size: branchB.size,
        },
      },
      version: 1,
    },
    provenanceByNodeId,
    orderedA: [...branchA.prefixIds, ...orderedShared],
    orderedB: [...branchB.prefixIds, ...orderedShared],
    orderedShared,
  }
}
