import {
  allocateNoncontiguousNodeAddresses,
  isCircularLinkedListKind,
  linkedListSupportsPrev,
} from "./allocator"
import { LINKED_LIST_CONSTRAINTS, validateLinkedListState } from "./invariants"
import type {
  LinkedListKind,
  LinkedListNode,
  LinkedListState,
  NodeId,
} from "./types"

export interface LinkedListFactoryInput {
  values: readonly number[]
  kind: LinkedListKind
  seed?: number
  idPrefix?: string
}

export interface LinkedListFactoryOutput {
  state: LinkedListState
  orderedNodeIds: NodeId[]
  constructionMetrics: {
    nodeAllocations: number
    referenceWrites: number
  }
}

export function createDeterministicNodeId(
  ordinalIndex: number,
  prefix = "N",
): NodeId {
  return `${prefix}${ordinalIndex + 1}`
}

export function createLinkedListState(
  input: LinkedListFactoryInput,
): LinkedListFactoryOutput {
  const { values, kind, seed = 20260401, idPrefix = "N" } = input

  if (values.length > LINKED_LIST_CONSTRAINTS.maxNodes) {
    throw new Error(
      `Linked list size ${values.length} exceeds maximum supported limit ${LINKED_LIST_CONSTRAINTS.maxNodes}.`,
    )
  }

  for (let i = 0; i < values.length; i++) {
    const v = values[i]!
    if (!Number.isInteger(v) || v < LINKED_LIST_CONSTRAINTS.minValue || v > LINKED_LIST_CONSTRAINTS.maxValue) {
      throw new Error(
        `Invalid value at position ${i}: ${String(v)} must be an integer in [${LINKED_LIST_CONSTRAINTS.minValue}, ${LINKED_LIST_CONSTRAINTS.maxValue}].`,
      )
    }
  }

  const n = values.length
  const nodeIds = values.map((_, index) =>
    createDeterministicNodeId(index, idPrefix),
  )
  const { addressesByNodeId, metadata } = allocateNoncontiguousNodeAddresses(
    nodeIds,
    kind,
    seed,
  )
  const supportsPrev = linkedListSupportsPrev(kind)
  const circular = isCircularLinkedListKind(kind)

  const nodes: Record<NodeId, LinkedListNode> = {}
  let referenceWrites = 0

  for (let i = 0; i < n; i++) {
    const id = nodeIds[i]!
    const next =
      i + 1 < n ? nodeIds[i + 1]! : circular && n > 0 ? nodeIds[0]! : null
    referenceWrites += 1

    const node: LinkedListNode = {
      id,
      value: values[i]!,
      next,
      simulatedAddress: addressesByNodeId[id]!,
    }

    if (supportsPrev) {
      node.prev =
        i - 1 >= 0 ? nodeIds[i - 1]! : circular && n > 0 ? nodeIds[n - 1]! : null
      referenceWrites += 1
    }

    nodes[id] = node
  }

  const state: LinkedListState = {
    kind,
    head: n > 0 ? nodeIds[0]! : null,
    tail: n > 0 ? nodeIds[n - 1]! : null,
    nodes,
    size: n,
    allocationMetadata: metadata,
  }

  const validation = validateLinkedListState(state)
  if (!validation.ok) {
    throw new Error(`[${validation.code}] ${validation.message}`)
  }

  return {
    state,
    orderedNodeIds: validation.orderedIds,
    constructionMetrics: {
      nodeAllocations: n,
      referenceWrites,
    },
  }
}

export function cloneLinkedListState(state: LinkedListState): LinkedListState {
  const nodes: Record<NodeId, LinkedListNode> = {}
  for (const [id, node] of Object.entries(state.nodes)) {
    nodes[id] = { ...node }
  }
  return {
    kind: state.kind,
    head: state.head,
    tail: state.tail,
    nodes,
    size: state.size,
    allocationMetadata: state.allocationMetadata
      ? {
          ...state.allocationMetadata,
          entries: state.allocationMetadata.entries.map((entry) => ({
            ...entry,
          })),
        }
      : undefined,
  }
}
