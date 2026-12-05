import { createSeededLinkedListAllocator } from "./allocator"
import { LINKED_LIST_CONSTRAINTS } from "./invariants"
import type {
  LinkedListNode,
  LinkedListState,
  ListRoot,
  MultiListState,
  NodeId,
  NodeProvenance,
} from "./types"

export interface CreateDisjointMultiListInput {
  valuesA: readonly number[]
  valuesB: readonly number[]
  seed?: number
}

export interface BuiltMultiListTopology {
  multiList: MultiListState
  provenanceByNodeId: Record<NodeId, NodeProvenance>
  orderedA: NodeId[]
  orderedB: NodeId[]
}

/**
 * Builds a normalized multi-root singly linked state owning two disjoint lists A and B.
 * Enforces the 128-node distinct allocation budget across combined distinct nodes.
 */
export function createDisjointMultiListState({
  valuesA,
  valuesB,
  seed = 20260408,
}: CreateDisjointMultiListInput): BuiltMultiListTopology {
  if (valuesA.length + valuesB.length > LINKED_LIST_CONSTRAINTS.maxNodes) {
    throw new Error(
      `Combined node count (${valuesA.length + valuesB.length}) exceeds maximum of ${LINKED_LIST_CONSTRAINTS.maxNodes} distinct nodes.`,
    )
  }

  const allocator = createSeededLinkedListAllocator({ seed })
  const nodes: Record<NodeId, LinkedListNode> = {}
  const provenanceByNodeId: Record<NodeId, NodeProvenance> = {}

  const buildChain = (
    prefix: "A" | "B",
    values: readonly number[],
  ): { root: ListRoot; orderedIds: NodeId[] } => {
    const orderedIds: NodeId[] = []
    for (let i = 0; i < values.length; i++) {
      const id = `${prefix}${i + 1}`
      const alloc = allocator.allocate(id, "singly")
      orderedIds.push(id)
      provenanceByNodeId[id] = prefix
      nodes[id] = {
        id,
        value: Math.trunc(values[i]!),
        next: i + 1 < values.length ? `${prefix}${i + 2}` : null,
        simulatedAddress: alloc.simulatedAddress,
      }
    }
    return {
      root: {
        id: prefix,
        label: `List ${prefix}`,
        head: orderedIds[0] ?? null,
        tail: orderedIds[orderedIds.length - 1] ?? null,
        size: orderedIds.length,
      },
      orderedIds,
    }
  }

  const listA = buildChain("A", valuesA)
  const listB = buildChain("B", valuesB)

  return {
    multiList: {
      nodes,
      roots: {
        A: listA.root,
        B: listB.root,
      },
      version: 1,
    },
    provenanceByNodeId,
    orderedA: listA.orderedIds,
    orderedB: listB.orderedIds,
  }
}

export function cloneMultiListState(state: Readonly<MultiListState>): MultiListState {
  const nodes: Record<NodeId, LinkedListNode> = {}
  for (const [id, node] of Object.entries(state.nodes)) {
    nodes[id] = { ...node }
  }
  const roots: Record<string, ListRoot> = {}
  for (const [rootId, root] of Object.entries(state.roots)) {
    roots[rootId] = { ...root }
  }
  return {
    nodes,
    roots,
    version: state.version,
  }
}

export function getMultiListRootOrder(
  multiList: Readonly<MultiListState>,
  rootId: string,
  maxSteps = LINKED_LIST_CONSTRAINTS.maxNodes + 4,
): NodeId[] {
  const root = multiList.roots[rootId]
  if (!root) return []
  const order: NodeId[] = []
  const seen = new Set<NodeId>()
  let cursor = root.head
  while (cursor !== null && !seen.has(cursor) && order.length < maxSteps) {
    if (!multiList.nodes[cursor]) break
    seen.add(cursor)
    order.push(cursor)
    cursor = multiList.nodes[cursor]!.next
  }
  return order
}

/**
 * Projects one root from MultiListState into a legacy single-list LinkedListState
 * view so existing canvas/memory/inspector primitives work transparently.
 */
export function projectRootToLinkedListState(
  multiList: Readonly<MultiListState>,
  rootId: string,
): LinkedListState {
  const root = multiList.roots[rootId]
  const ordered = getMultiListRootOrder(multiList, rootId)
  const projectedNodes: Record<NodeId, LinkedListNode> = {}
  for (const id of ordered) {
    const node = multiList.nodes[id]
    if (node) projectedNodes[id] = { ...node }
  }
  return {
    kind: "singly",
    head: root?.head ?? null,
    tail: root?.tail ?? null,
    nodes: projectedNodes,
    size: root?.size ?? ordered.length,
  }
}
