import {
  allocateNoncontiguousNodeAddresses,
  isCircularLinkedListKind,
  linkedListSupportsPrev,
} from "./allocator"
import { createDeterministicNodeId } from "./factory"
import { LINKED_LIST_CONSTRAINTS, validateLinkedListState } from "./invariants"
import type {
  LinkedListKind,
  LinkedListNode,
  LinkedListState,
  LinkedListTopologyStructure,
  NodeId,
} from "./types"

export interface LinkedListTopologyAnalysis {
  structure: LinkedListTopologyStructure
  orderedIds: NodeId[]
  closingNodeId: NodeId | null
  entryNodeId: NodeId | null
  prefixLength: number | null
  cycleLength: number | null
  intentionalCircular: boolean
}

export interface CreateLinkedListTopologyInput {
  values: readonly number[]
  kind: LinkedListKind
  cycleEnabled?: boolean
  cycleEntryIndex?: number | null
  seed?: number
  idPrefix?: string
}

export interface CreateLinkedListTopologyOutput {
  state: LinkedListState
  orderedNodeIds: NodeId[]
  structure: LinkedListTopologyStructure
  closingNodeId: NodeId | null
  entryNodeId: NodeId | null
  constructionMetrics: {
    nodeAllocations: number
    referenceWrites: number
  }
}

/**
 * Classifies a structurally valid forward-reference linked list into
 * empty, linear, intentional circular, or lasso topology.
 * Kept strictly isolated from Floyd / Visited-Map execution kernels.
 */
export function classifyLinkedListTopology(
  state: LinkedListState,
): LinkedListTopologyAnalysis {
  if (state.size === 0 || state.head === null) {
    return {
      structure: "empty",
      orderedIds: [],
      closingNodeId: null,
      entryNodeId: null,
      prefixLength: null,
      cycleLength: null,
      intentionalCircular: false,
    }
  }

  const orderedIds: NodeId[] = []
  const indexById = new Map<NodeId, number>()
  let cursor: NodeId | null = state.head
  let prevId: NodeId | null = null

  while (cursor !== null && orderedIds.length <= LINKED_LIST_CONSTRAINTS.maxNodes) {
    const existingIdx = indexById.get(cursor)
    if (existingIdx !== undefined) {
      const prefixLength = existingIdx
      const cycleLength = orderedIds.length - existingIdx
      const intentionalCircular =
        isCircularLinkedListKind(state.kind) &&
        prefixLength === 0 &&
        prevId === state.tail
      return {
        structure: existingIdx === 0 && isCircularLinkedListKind(state.kind)
          ? "circular"
          : "lasso",
        orderedIds,
        closingNodeId: prevId,
        entryNodeId: cursor,
        prefixLength,
        cycleLength,
        intentionalCircular,
      }
    }

    const node: LinkedListNode | undefined = state.nodes[cursor]
    if (!node) break

    indexById.set(cursor, orderedIds.length)
    orderedIds.push(cursor)
    prevId = cursor
    cursor = node.next
  }

  return {
    structure: "linear",
    orderedIds,
    closingNodeId: null,
    entryNodeId: null,
    prefixLength: null,
    cycleLength: null,
    intentionalCircular: false,
  }
}

/**
 * Constructs a normalized LinkedListState with optional cycle / lasso closing edge.
 */
export function createLinkedListTopology(
  input: CreateLinkedListTopologyInput,
): CreateLinkedListTopologyOutput {
  const {
    values,
    kind,
    cycleEnabled = isCircularLinkedListKind(kind),
    cycleEntryIndex = isCircularLinkedListKind(kind) ? 0 : null,
    seed = 20260405,
    idPrefix = "N",
  } = input

  if (values.length > LINKED_LIST_CONSTRAINTS.maxNodes) {
    throw new Error(
      `[INVALID_SIZE_BOUNDS] Linked list size ${values.length} exceeds maximum supported limit ${LINKED_LIST_CONSTRAINTS.maxNodes}.`,
    )
  }

  for (let i = 0; i < values.length; i++) {
    const v = values[i]!
    if (
      !Number.isInteger(v) ||
      v < LINKED_LIST_CONSTRAINTS.minValue ||
      v > LINKED_LIST_CONSTRAINTS.maxValue
    ) {
      throw new Error(
        `[INVALID_VALUE] Invalid value at position ${i}: ${String(v)} must be an integer in [${LINKED_LIST_CONSTRAINTS.minValue}, ${LINKED_LIST_CONSTRAINTS.maxValue}].`,
      )
    }
  }

  const n = values.length
  const circularKind = isCircularLinkedListKind(kind)

  if (n === 0) {
    if (cycleEnabled && !circularKind) {
      throw new Error(
        `[INVALID_CYCLE_ENTRY] Cannot create a cycle on an empty linked list.`,
      )
    }
    const { metadata } = allocateNoncontiguousNodeAddresses([], kind, seed)
    const emptyState: LinkedListState = {
      kind,
      head: null,
      tail: null,
      nodes: {},
      size: 0,
      allocationMetadata: metadata,
    }
    return {
      state: emptyState,
      orderedNodeIds: [],
      structure: "empty",
      closingNodeId: null,
      entryNodeId: null,
      constructionMetrics: { nodeAllocations: 0, referenceWrites: 0 },
    }
  }

  const effectiveCycleEnabled = circularKind ? true : Boolean(cycleEnabled)
  let effectiveEntryIndex: number | null = null

  if (effectiveCycleEnabled) {
    const candidate = cycleEntryIndex ?? 0
    if (!Number.isInteger(candidate) || candidate < 0 || candidate >= n) {
      throw new Error(
        `[INVALID_CYCLE_ENTRY] Cycle entry index ${String(cycleEntryIndex)} must be an integer in [0, ${n - 1}].`,
      )
    }
    if (circularKind && candidate !== 0) {
      throw new Error(
        `[INVALID_CYCLE_ENTRY] Intentional ${kind} topology requires cycle entry index 0 (tail.next === head); use singly topology for interior lasso cycles.`,
      )
    }
    effectiveEntryIndex = candidate
  }

  const nodeIds = values.map((_, index) =>
    createDeterministicNodeId(index, idPrefix),
  )
  const { addressesByNodeId, metadata } = allocateNoncontiguousNodeAddresses(
    nodeIds,
    kind,
    seed,
  )
  const supportsPrev = linkedListSupportsPrev(kind)
  const nodes: Record<NodeId, LinkedListNode> = {}
  let referenceWrites = 0

  const entryNodeId =
    effectiveEntryIndex !== null ? nodeIds[effectiveEntryIndex]! : null
  const closingNodeId =
    effectiveCycleEnabled ? nodeIds[n - 1]! : null

  for (let i = 0; i < n; i++) {
    const id = nodeIds[i]!
    const next =
      i + 1 < n
        ? nodeIds[i + 1]!
        : effectiveCycleEnabled
          ? entryNodeId
          : null
    referenceWrites += 1

    const node: LinkedListNode = {
      id,
      value: values[i]!,
      next,
      simulatedAddress: addressesByNodeId[id]!,
    }

    if (supportsPrev) {
      node.prev =
        i - 1 >= 0
          ? nodeIds[i - 1]!
          : circularKind
            ? nodeIds[n - 1]!
            : null
      referenceWrites += 1
    }

    nodes[id] = node
  }

  // Section 10: Linear retains terminal tail, intentional circular retains designated tail,
  // accidental/lasso cyclic input does not mislabel the cycle-closing node as a terminal tail.
  const tailId: NodeId | null = !effectiveCycleEnabled
    ? nodeIds[n - 1]!
    : circularKind
      ? nodeIds[n - 1]!
      : null

  const state: LinkedListState = {
    kind,
    head: nodeIds[0]!,
    tail: tailId,
    nodes,
    size: n,
    allocationMetadata: metadata,
  }

  if (!effectiveCycleEnabled || circularKind) {
    const linearCheck = validateLinkedListState(state)
    if (!linearCheck.ok) {
      throw new Error(`[${linearCheck.code}] ${linearCheck.message}`)
    }
  }

  const structure: LinkedListTopologyStructure = !effectiveCycleEnabled
    ? "linear"
    : circularKind
      ? "circular"
      : "lasso"

  return {
    state,
    orderedNodeIds: nodeIds,
    structure,
    closingNodeId,
    entryNodeId,
    constructionMetrics: {
      nodeAllocations: n,
      referenceWrites,
    },
  }
}
