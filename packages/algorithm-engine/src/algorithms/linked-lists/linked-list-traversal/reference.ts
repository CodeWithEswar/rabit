import { isCircularLinkedListKind, linkedListSupportsPrev } from "../../../structures/linked-list/allocator"
import { validateLinkedListState } from "../../../structures/linked-list/invariants"
import type {
  LinkedListNode,
  LinkedListResult,
  LinkedListSearchResult,
  LinkedListState,
  LinkedListTraversalDirection,
  LinkedListTraversalOperation,
  NodeId,
} from "../../../structures/linked-list/types"

export interface ReferenceLinkedListMetrics {
  nodesVisited: number
  nodeLookups: number
  valueReads: number
  nextReferenceReads: number
  prevReferenceReads: number
  referenceReads: number
  pointerAssignments: number
  comparisons: number
  accumulatorAdditions: number
  countIncrements: number
  divisions: number
  nodeAllocations: number
  nodeReleases: number
  referenceWrites: number
}

export interface ReferenceLinkedListOutcome {
  result: LinkedListResult
  metrics: ReferenceLinkedListMetrics
}

export function computeReferenceLinkedListTraversal(
  list: LinkedListState,
  options: {
    direction: LinkedListTraversalDirection
    operation: LinkedListTraversalOperation
    target?: number
    visitLimit?: number
  },
): ReferenceLinkedListOutcome {
  const validation = validateLinkedListState(list)
  if (!validation.ok) {
    throw new Error(`[${validation.code}] ${validation.message}`)
  }
  if (options.direction === "backward" && !linkedListSupportsPrev(list.kind)) {
    throw new Error(
      `Backward traversal requires previous references and is unsupported on "${list.kind}" lists.`,
    )
  }

  const circular = isCircularLinkedListKind(list.kind)
  const field: "next" | "prev" = options.direction === "backward" ? "prev" : "next"
  const startNodeId = options.direction === "backward" ? list.tail : list.head
  const limit = options.operation === "bounded" ? Math.max(0, options.visitLimit ?? 128) : Infinity
  const target = options.target ?? 7

  const metrics: ReferenceLinkedListMetrics = {
    nodesVisited: 0,
    nodeLookups: 0,
    valueReads: 0,
    nextReferenceReads: 0,
    prevReferenceReads: 0,
    referenceReads: 0,
    pointerAssignments: 1,
    comparisons: 0,
    accumulatorAdditions: 0,
    countIncrements: 0,
    divisions: 0,
    nodeAllocations: 0,
    nodeReleases: 0,
    referenceWrites: 0,
  }

  const visitedNodeIds: NodeId[] = []
  const visitedValues: number[] = []
  const matchingNodeIds: NodeId[] = []
  let sum = 0
  let count = 0
  let minimum: number | null = null
  let minimumNodeId: NodeId | null = null
  let maximum: number | null = null
  let maximumNodeId: NodeId | null = null
  let match: LinkedListSearchResult | null = null
  let terminationReason: "null" | "start-returned" | "visit-limit" | "matched" | "empty" =
    startNodeId === null ? "empty" : circular ? "start-returned" : "null"

  if (startNodeId !== null && limit > 0) {
    let current: NodeId | null = startNodeId
    const maxGuard = list.size + 1

    while (current !== null) {
      if (visitedNodeIds.length >= maxGuard) {
        throw new Error("Cycle guard exceeded during linked-list traversal.")
      }
      const node: LinkedListNode | undefined = list.nodes[current]
      if (!node) {
        throw new Error(`Dangling node lookup for "${current}".`)
      }

      const visitIndex = visitedNodeIds.length
      visitedNodeIds.push(current)
      metrics.nodesVisited += 1
      metrics.nodeLookups += 1

      if (options.operation !== "count") {
        metrics.valueReads += 1
        visitedValues.push(node.value)

        if (options.operation === "sum") {
          sum += node.value
          metrics.accumulatorAdditions += 1
        } else if (options.operation === "average") {
          sum += node.value
          count += 1
          metrics.accumulatorAdditions += 1
          metrics.countIncrements += 1
        } else if (options.operation === "min") {
          if (minimum === null) {
            minimum = node.value
            minimumNodeId = current
          } else {
            metrics.comparisons += 1
            if (node.value < minimum) {
              minimum = node.value
              minimumNodeId = current
            }
          }
        } else if (options.operation === "max") {
          if (maximum === null) {
            maximum = node.value
            maximumNodeId = current
          } else {
            metrics.comparisons += 1
            if (node.value > maximum) {
              maximum = node.value
              maximumNodeId = current
            }
          }
        } else if (options.operation === "frequency") {
          metrics.comparisons += 1
          if (node.value === target) {
            matchingNodeIds.push(current)
            metrics.countIncrements += 1
          }
        } else if (options.operation === "first-occurrence") {
          metrics.comparisons += 1
          if (node.value === target) {
            match = { nodeId: current, value: node.value, visitIndex }
            terminationReason = "matched"
            break
          }
        }
      } else {
        count += 1
        metrics.countIncrements += 1
      }

      if (options.operation === "bounded" && visitedNodeIds.length >= limit) {
        terminationReason = "visit-limit"
        break
      }

      const nextId: NodeId | null =
        field === "prev" ? (node.prev ?? null) : node.next
      if (field === "prev") {
        metrics.prevReferenceReads += 1
      } else {
        metrics.nextReferenceReads += 1
      }
      metrics.referenceReads += 1
      metrics.pointerAssignments += 1
      current = nextId

      if (circular && current === startNodeId) {
        terminationReason = "start-returned"
        break
      }
      if (!circular && current === null) {
        terminationReason = "null"
        break
      }
    }
  } else if (options.operation === "bounded" && limit === 0) {
    terminationReason = "visit-limit"
  }

  let average: number | null = null
  if (options.operation === "average" && count > 0) {
    average = sum / count
    metrics.divisions += 1
  }

  const normalizedTerm: "null" | "start-returned" | "empty" =
    terminationReason === "start-returned"
      ? "start-returned"
      : terminationReason === "empty"
        ? "empty"
        : "null"

  let result: LinkedListResult
  switch (options.operation) {
    case "visit":
      result = {
        operation: "visit",
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      break
    case "bounded":
      result = {
        operation: "bounded",
        visitLimit: limit,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason:
          terminationReason === "visit-limit"
            ? "visit-limit"
            : normalizedTerm,
      }
      break
    case "sum":
      result = {
        operation: "sum",
        sum,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      break
    case "count":
      result = {
        operation: "count",
        count,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        terminationReason: normalizedTerm,
      }
      break
    case "min":
      result = {
        operation: "min",
        minimum,
        minimumNodeId,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      break
    case "max":
      result = {
        operation: "max",
        maximum,
        maximumNodeId,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      break
    case "average":
      result = {
        operation: "average",
        average,
        sum,
        count,
        numerator: sum,
        denominator: count,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      break
    case "frequency":
      result = {
        operation: "frequency",
        target,
        frequency: matchingNodeIds.length,
        matchingNodeIds,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      break
    case "first-occurrence":
      result = {
        operation: "first-occurrence",
        target,
        match,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: match ? "matched" : normalizedTerm,
      }
      break
  }

  return { result, metrics }
}
