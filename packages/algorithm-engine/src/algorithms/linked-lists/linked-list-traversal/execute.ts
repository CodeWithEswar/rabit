import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  isCircularLinkedListKind,
  linkedListSupportsPrev,
} from "../../../structures/linked-list/allocator"
import { createLinkedListState } from "../../../structures/linked-list/factory"
import { validateLinkedListState } from "../../../structures/linked-list/invariants"
import type {
  LinkedListAccumulator,
  LinkedListResult,
  LinkedListSearchResult,
  LinkedListState,
  LinkedListTraversalOperation,
  NodeId,
} from "../../../structures/linked-list/types"
import {
  LINKED_LIST_TRAVERSAL_LIMITS,
  linkedListTraversalInputSchema,
  normalizeLinkedListDirection,
  normalizeLinkedListOperation,
  type LinkedListTraversalInput,
} from "./schema"

function createInitialAcc(
  operation: LinkedListTraversalOperation,
  target: number,
  visitLimit: number,
): LinkedListAccumulator {
  switch (operation) {
    case "visit":
      return { operation: "visit", visitedValues: [] }
    case "bounded":
      return { operation: "bounded", limit: visitLimit, visitedValues: [] }
    case "sum":
      return { operation: "sum", sum: 0, additions: 0 }
    case "count":
      return { operation: "count", count: 0 }
    case "min":
      return {
        operation: "min",
        minimum: null,
        minimumNodeId: null,
        candidateCount: 0,
      }
    case "max":
      return {
        operation: "max",
        maximum: null,
        maximumNodeId: null,
        candidateCount: 0,
      }
    case "average":
      return {
        operation: "average",
        sum: 0,
        count: 0,
        average: null,
        additions: 0,
        divided: false,
      }
    case "frequency":
      return {
        operation: "frequency",
        target,
        frequency: 0,
        matchingNodeIds: [],
      }
    case "first-occurrence":
      return {
        operation: "first-occurrence",
        target,
        found: false,
        match: null,
      }
  }
}

export function* executeLinkedListTraversal(
  rawInput: LinkedListTraversalInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const parsed = linkedListTraversalInputSchema.parse(rawInput)
  const listState: LinkedListState =
    parsed.topology ??
    createLinkedListState({
      values: parsed.values,
      kind: parsed.kind,
      seed: parsed.seed ?? context.seed,
    }).state

  const validation = validateLinkedListState(listState)
  if (!validation.ok) {
    throw new Error(`[${validation.code}] ${validation.message}`)
  }

  const direction = normalizeLinkedListDirection(parsed.direction, listState.kind)
  const operation = normalizeLinkedListOperation(parsed.operation ?? variant)
  if (direction === "backward" && !linkedListSupportsPrev(listState.kind)) {
    throw new Error(
      `Backward traversal requires previous references and is unsupported on "${listState.kind}".`,
    )
  }

  const circular = isCircularLinkedListKind(listState.kind)
  const field: "next" | "prev" = direction === "backward" ? "prev" : "next"
  const startNodeId = direction === "backward" ? listState.tail : listState.head
  const visitLimit = Math.max(
    LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit,
    Math.min(
      LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit,
      Math.trunc(
        parsed.visitLimit ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultVisitLimit,
      ),
    ),
  )
  const target = parsed.target ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget
  const orderedNodeIds =
    direction === "backward"
      ? [...validation.orderedIds].reverse()
      : validation.orderedIds
  const acc = createInitialAcc(operation, target, visitLimit)

  const getNode = (id: NodeId) => {
    const node = listState.nodes[id]
    if (!node) {
      throw new Error(`Dangling node reference "${id}".`)
    }
    return node
  }

  yield context.record({
    type: "execution.started",
    locationKey: "signature",
    payload: {
      inputSummary: `${listState.kind}, n=${listState.size}, dir=${direction}, op=${operation}`,
      elementCount: listState.size,
    },
  })

  yield context.record({
    type: "linkedList.initialized",
    locationKey: "signature",
    payload: {
      list: listState,
      direction,
      operation,
      target,
      visitLimit,
      orderedNodeIds,
      startNodeId,
      accumulator: acc,
      detail: {
        label: "Topology validated",
        detail: `Validated ${listState.kind} list with ${listState.size} node(s) (preprocessing allocations kept separate).`,
      },
    },
  })

  yield context.record({
    type: "linkedList.traversalStarted",
    locationKey: "init_pointer",
    metricDeltas: {
      pointerAssignments: 1,
    },
    payload: {
      startNodeId,
      direction,
      pointerName: "CURRENT",
      detail: {
        label: "Initialize CURRENT",
        formula: `CURRENT = ${startNodeId ?? "null"}`,
        detail:
          startNodeId === null
            ? `List is empty; initialized CURRENT = null.`
            : `Initialized CURRENT to ${direction === "backward" ? "tail" : "head"} (${startNodeId}).`,
      },
    },
  })

  const visitedNodeIds: NodeId[] = []
  const visitedValues: number[] = []
  const matchingNodeIds: NodeId[] = []
  let sum = 0
  let count = 0
  let additions = 0
  let minimum: number | null = null
  let minimumNodeId: NodeId | null = null
  let maximum: number | null = null
  let maximumNodeId: NodeId | null = null
  let match: LinkedListSearchResult | null = null
  let terminationReason:
    | "null"
    | "start-returned"
    | "visit-limit"
    | "matched"
    | "empty" = startNodeId === null ? "empty" : circular ? "start-returned" : "null"

  if (operation === "sum" || operation === "average" || operation === "count" || operation === "frequency") {
    yield context.record({
      type: "linkedList.aggregateUpdated",
      locationKey: "init_accumulator",
      metricDeltas: { accumulatorAssignments: 1 },
      payload: {
        operation,
        accumulator: acc,
        detail: {
          label: "Initialize workspace",
          detail:
            operation === "sum"
              ? "Initialized running sum = 0."
              : operation === "count"
                ? "Initialized visited counter = 0."
                : operation === "average"
                  ? "Initialized sum = 0 and count = 0."
                  : `Initialized frequency counter = 0 for target ${target}.`,
        },
      },
    })
  }

  if (operation === "bounded" && visitLimit === 0) {
    terminationReason = "visit-limit"
    yield context.record({
      type: "linkedList.traversalLimitReached",
      locationKey: "check_limit",
      payload: {
        lastNodeId: null,
        visitLimit: 0,
        visitedCount: 0,
        detail: {
          label: "Visit limit k = 0",
          detail:
            "Bounded limit k = 0 stops before entering loop: 0 node visits, 0 value reads, 0 reference reads.",
        },
      },
    })
  } else if (startNodeId !== null) {
    let current: NodeId | null = startNodeId
    const guardLimit = listState.size + 1

    while (current !== null) {
      context.checkCancelled()
      if (visitedNodeIds.length >= guardLimit) {
        throw new Error("Bounded safety guard exceeded during traversal.")
      }

      const node = getNode(current)
      const visitIndex = visitedNodeIds.length
      const readsValue = operation !== "count"
      visitedNodeIds.push(current)

      yield context.record({
        type: "linkedList.nodeVisited",
        locationKey: "visit_node",
        metricDeltas: {
          nodesVisited: 1,
          nodeLookups: 1,
          visitedElements: 1,
        },
        payload: {
          nodeId: current,
          value: node.value,
          visitIndex,
          readsValue,
          detail: {
            label: `Visit node ${current}`,
            formula: `visitIndex = ${visitIndex}`,
            detail: readsValue
              ? `Looked up ${current} (visit #${visitIndex + 1}) to inspect value and outgoing reference.`
              : `Looked up ${current} (visit #${visitIndex + 1}) in count mode without reading node.value.`,
          },
        },
      })

      if (readsValue) {
        visitedValues.push(node.value)
        yield context.record({
          type: "linkedList.nodeValueRead",
          locationKey: "read_value",
          metricDeltas: {
            valueReads: 1,
            reads: 1,
          },
          payload: {
            nodeId: current,
            value: node.value,
            visitIndex,
            detail: {
              label: `Read ${current}.value`,
              formula: `${current}.value = ${node.value}`,
              detail: `Read value ${node.value} from node ${current}.`,
            },
          },
        })

        if (operation === "visit") {
          const nextAcc: LinkedListAccumulator = {
            operation: "visit",
            visitedValues: [...visitedValues],
          }
          yield context.record({
            type: "linkedList.aggregateUpdated",
            locationKey: "update_aggregate",
            payload: {
              operation,
              accumulator: nextAcc,
              detail: {
                label: `Collect ${node.value}`,
                detail: `Recorded ${node.value} from ${current} (total collected: ${visitedValues.length}).`,
              },
            },
          })
        } else if (operation === "bounded") {
          const nextAcc: LinkedListAccumulator = {
            operation: "bounded",
            limit: visitLimit,
            visitedValues: [...visitedValues],
          }
          yield context.record({
            type: "linkedList.aggregateUpdated",
            locationKey: "update_aggregate",
            payload: {
              operation,
              accumulator: nextAcc,
              detail: {
                label: `Collect ${visitedValues.length} / ${visitLimit}`,
                detail: `Collected ${node.value} from ${current} (${visitedValues.length} of ${visitLimit} max visits).`,
              },
            },
          })
        } else if (operation === "sum") {
          const prevSum = sum
          sum += node.value
          additions += 1
          const nextAcc: LinkedListAccumulator = {
            operation: "sum",
            sum,
            additions,
          }
          yield context.record({
            type: "linkedList.aggregateUpdated",
            locationKey: "update_aggregate",
            metricDeltas: {
              accumulatorAdditions: 1,
              additions: 1,
            },
            payload: {
              operation,
              accumulator: nextAcc,
              detail: {
                label: `Add ${node.value}`,
                formula: `${prevSum} + ${node.value} = ${sum}`,
                detail: `Added ${node.value} to sum (${prevSum} -> ${sum}).`,
              },
            },
          })
        } else if (operation === "average") {
          const prevSum = sum
          sum += node.value
          count += 1
          additions += 1
          const nextAcc: LinkedListAccumulator = {
            operation: "average",
            sum,
            count,
            average: null,
            additions,
            divided: false,
          }
          yield context.record({
            type: "linkedList.aggregateUpdated",
            locationKey: "update_aggregate",
            metricDeltas: {
              accumulatorAdditions: 1,
              additions: 1,
              countIncrements: 1,
            },
            payload: {
              operation,
              accumulator: nextAcc,
              detail: {
                label: `Accumulate sum & count`,
                formula: `sum = ${prevSum} + ${node.value} = ${sum}, count = ${count}`,
                detail: `Updated running numerator ${sum} over ${count} visited node(s).`,
              },
            },
          })
        } else if (operation === "min") {
          if (minimum === null) {
            minimum = node.value
            minimumNodeId = current
            const nextAcc: LinkedListAccumulator = {
              operation: "min",
              minimum,
              minimumNodeId,
              candidateCount: 1,
            }
            yield context.record({
              type: "linkedList.aggregateUpdated",
              locationKey: "update_aggregate",
              metricDeltas: { accumulatorAssignments: 1 },
              payload: {
                operation,
                accumulator: nextAcc,
                detail: {
                  label: `Seed min = ${minimum}`,
                  formula: `min = ${minimum} (${current})`,
                  detail: `Seeded minimum from first visited node ${current} (${node.value}) without assuming 0.`,
                },
              },
            })
          } else {
            const improved = node.value < minimum
            if (improved) {
              minimum = node.value
              minimumNodeId = current
            }
            const nextAcc: LinkedListAccumulator = {
              operation: "min",
              minimum,
              minimumNodeId,
              candidateCount: visitedValues.length,
            }
            yield context.record({
              type: "linkedList.aggregateUpdated",
              locationKey: "update_aggregate",
              metricDeltas: { comparisons: 1 },
              payload: {
                operation,
                accumulator: nextAcc,
                detail: {
                  label: improved ? `New min ${minimum}` : `Keep min ${minimum}`,
                  formula: improved
                    ? `${node.value} < prev -> min = ${minimum} (${minimumNodeId})`
                    : `${node.value} >= ${minimum} -> keep ${minimum} (${minimumNodeId})`,
                  detail: improved
                    ? `Strict improvement: updated minimum to ${minimum} at node ${current}.`
                    : `Kept existing minimum ${minimum} at earlier node ${minimumNodeId}.`,
                },
              },
            })
          }
        } else if (operation === "max") {
          if (maximum === null) {
            maximum = node.value
            maximumNodeId = current
            const nextAcc: LinkedListAccumulator = {
              operation: "max",
              maximum,
              maximumNodeId,
              candidateCount: 1,
            }
            yield context.record({
              type: "linkedList.aggregateUpdated",
              locationKey: "update_aggregate",
              metricDeltas: { accumulatorAssignments: 1 },
              payload: {
                operation,
                accumulator: nextAcc,
                detail: {
                  label: `Seed max = ${maximum}`,
                  formula: `max = ${maximum} (${current})`,
                  detail: `Seeded maximum from first visited node ${current} (${node.value}).`,
                },
              },
            })
          } else {
            const improved = node.value > maximum
            if (improved) {
              maximum = node.value
              maximumNodeId = current
            }
            const nextAcc: LinkedListAccumulator = {
              operation: "max",
              maximum,
              maximumNodeId,
              candidateCount: visitedValues.length,
            }
            yield context.record({
              type: "linkedList.aggregateUpdated",
              locationKey: "update_aggregate",
              metricDeltas: { comparisons: 1 },
              payload: {
                operation,
                accumulator: nextAcc,
                detail: {
                  label: improved ? `New max ${maximum}` : `Keep max ${maximum}`,
                  formula: improved
                    ? `${node.value} > prev -> max = ${maximum} (${maximumNodeId})`
                    : `${node.value} <= ${maximum} -> keep ${maximum} (${maximumNodeId})`,
                  detail: improved
                    ? `Strict improvement: updated maximum to ${maximum} at node ${current}.`
                    : `Kept existing maximum ${maximum} at earlier node ${maximumNodeId}.`,
                },
              },
            })
          }
        } else if (operation === "frequency") {
          const matched = node.value === target
          if (matched) {
            matchingNodeIds.push(current)
            const nextAcc: LinkedListAccumulator = {
              operation: "frequency",
              target,
              frequency: matchingNodeIds.length,
              matchingNodeIds: [...matchingNodeIds],
            }
            yield context.record({
              type: "linkedList.nodeMatched",
              locationKey: "compare_target",
              metricDeltas: {
                comparisons: 1,
                countIncrements: 1,
                matchesFound: 1,
              },
              payload: {
                nodeId: current,
                value: node.value,
                visitIndex,
                target,
                accumulator: nextAcc,
                detail: {
                  label: `Matched ${target} at ${current}`,
                  formula: `${current}.value === ${target} -> freq = ${matchingNodeIds.length}`,
                  detail: `Node ${current} matched target ${target}; recorded ID (count = ${matchingNodeIds.length}).`,
                },
              },
            })
          } else {
            yield context.record({
              type: "linkedList.nodeCompared",
              locationKey: "compare_target",
              metricDeltas: { comparisons: 1 },
              payload: {
                nodeId: current,
                value: node.value,
                target,
                matched: false,
                detail: {
                  label: `Compare ${node.value} != ${target}`,
                  formula: `${node.value} !== ${target}`,
                  detail: `Node ${current} (${node.value}) does not equal target ${target}.`,
                },
              },
            })
          }
        } else if (operation === "first-occurrence") {
          const matched = node.value === target
          if (matched) {
            match = { nodeId: current, value: node.value, visitIndex }
            terminationReason = "matched"
            const nextAcc: LinkedListAccumulator = {
              operation: "first-occurrence",
              target,
              found: true,
              match,
            }
            yield context.record({
              type: "linkedList.nodeMatched",
              locationKey: "compare_target",
              metricDeltas: {
                comparisons: 1,
                matchesFound: 1,
              },
              payload: {
                nodeId: current,
                value: node.value,
                visitIndex,
                target,
                accumulator: nextAcc,
                detail: {
                  label: `Found ${target} at ${current}`,
                  formula: `match = { nodeId: ${current}, visitIndex: ${visitIndex} }`,
                  detail: `First occurrence found at node ${current} (visitIndex ${visitIndex}); returning immediately without reading ${current}.${field}.`,
                },
              },
            })
            break
          }
          yield context.record({
            type: "linkedList.nodeCompared",
            locationKey: "compare_target",
            metricDeltas: { comparisons: 1 },
            payload: {
              nodeId: current,
              value: node.value,
              target,
              matched: false,
              detail: {
                label: `Compare ${node.value} != ${target}`,
                formula: `${node.value} !== ${target}`,
                detail: `Node ${current} (${node.value}) does not match target ${target}.`,
              },
            },
          })
        }
      } else {
        // Count operation: never reads node.value!
        count += 1
        const nextAcc: LinkedListAccumulator = { operation: "count", count }
        yield context.record({
          type: "linkedList.aggregateUpdated",
          locationKey: "update_aggregate",
          metricDeltas: { countIncrements: 1 },
          payload: {
            operation: "count",
            accumulator: nextAcc,
            detail: {
              label: `Increment count = ${count}`,
              formula: `count = ${count} (0 value reads)`,
              detail: `Counted node ${current} via pointer traversal without reading node.value.`,
            },
          },
        })
      }

      // Canonical bounded traversal checks visit limit BEFORE reading outgoing reference
      if (operation === "bounded" && visitedNodeIds.length >= visitLimit) {
        terminationReason = "visit-limit"
        yield context.record({
          type: "linkedList.traversalLimitReached",
          locationKey: "check_limit",
          payload: {
            lastNodeId: current,
            visitLimit,
            visitedCount: visitedNodeIds.length,
            detail: {
              label: `Reached limit k = ${visitLimit}`,
              formula: `visitedCount (${visitedNodeIds.length}) === k (${visitLimit})`,
              detail: `Visit limit ${visitLimit} reached at node ${current}; stopping before reading ${current}.${field}.`,
            },
          },
        })
        break
      }

      const nextNodeId: NodeId | null =
        field === "prev" ? (node.prev ?? null) : node.next

      yield context.record({
        type: "linkedList.referenceRead",
        locationKey: "read_ref",
        metricDeltas:
          field === "prev"
            ? {
                prevReferenceReads: 1,
                referenceReads: 1,
                successorReads: 1,
              }
            : {
                nextReferenceReads: 1,
                referenceReads: 1,
                successorReads: 1,
              },
        payload: {
          fromNodeId: current,
          field,
          toNodeId: nextNodeId,
          detail: {
            label: `Read ${current}.${field}`,
            formula: `${current}.${field} = ${nextNodeId ?? "null"}`,
            detail:
              nextNodeId === null
                ? `Read ${current}.${field} -> null terminator.`
                : `Followed ${current}.${field} reference to ${nextNodeId}.`,
          },
        },
      })

      const prevNodeId = current
      current = nextNodeId

      yield context.record({
        type: "linkedList.pointerMoved",
        locationKey: "advance_pointer",
        metricDeltas: {
          pointerAssignments: 1,
          pointerMovements: 1,
          pointerAdvances: 1,
        },
        payload: {
          pointerName: "CURRENT",
          fromNodeId: prevNodeId,
          toNodeId: current,
          detail: {
            label: `Move CURRENT to ${current ?? "null"}`,
            formula: `CURRENT = ${prevNodeId}.${field} (${current ?? "null"})`,
            detail: `Advanced CURRENT pointer from ${prevNodeId} to ${current ?? "null"}.`,
          },
        },
      })

      if (circular && current === startNodeId) {
        terminationReason = "start-returned"
        yield context.record({
          type: "linkedList.traversalStartReached",
          locationKey: "terminate",
          payload: {
            lastNodeId: prevNodeId,
            startNodeId,
            field,
            detail: {
              label: `Returned to start (${startNodeId})`,
              formula: `CURRENT === start (${startNodeId})`,
              detail: `Cycle completed: ${prevNodeId}.${field} returned to starting node ${startNodeId} without revisiting it.`,
            },
          },
        })
        break
      }

      if (!circular && current === null) {
        terminationReason = "null"
        yield context.record({
          type: "linkedList.traversalNullReached",
          locationKey: "terminate",
          payload: {
            lastNodeId: prevNodeId,
            field,
            detail: {
              label: "Null reference reached",
              formula: "CURRENT === null",
              detail: `Reached null sentinel from ${prevNodeId}.${field}; linear traversal complete.`,
            },
          },
        })
        break
      }
    }
  } else {
    yield context.record({
      type: "linkedList.traversalNullReached",
      locationKey: "terminate",
      payload: {
        lastNodeId: null,
        field,
        detail: {
          label: "Empty list (CURRENT === null)",
          formula: "head = tail = null",
          detail: "Empty list terminated immediately with 0 node visits, 0 value reads, and 0 reference reads.",
        },
      },
    })
  }

  let average: number | null = null
  if (operation === "average" && count > 0) {
    average = sum / count
    const finalAcc: LinkedListAccumulator = {
      operation: "average",
      sum,
      count,
      average,
      additions,
      divided: true,
    }
    yield context.record({
      type: "linkedList.aggregateUpdated",
      locationKey: "return_result",
      metricDeltas: { divisions: 1, finalDivisions: 1 },
      payload: {
        operation: "average",
        accumulator: finalAcc,
        detail: {
          label: `Compute average`,
          formula: `${sum} / ${count} = ${Number.isInteger(average) ? average : average.toFixed(4)}`,
          detail: `Performed single final division ${sum} / ${count}.`,
        },
      },
    })
  }

  const normalizedTerm: "null" | "start-returned" | "empty" =
    terminationReason === "start-returned"
      ? "start-returned"
      : terminationReason === "empty"
        ? "empty"
        : "null"

  let finalAccumulator: LinkedListAccumulator
  let finalResult: LinkedListResult
  let summary: string

  switch (operation) {
    case "visit":
      finalAccumulator = { operation: "visit", visitedValues: [...visitedValues] }
      finalResult = {
        operation: "visit",
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      summary = `Visited ${visitedNodeIds.length} node(s): [${visitedValues.join(", ")}].`
      break
    case "bounded":
      finalAccumulator = {
        operation: "bounded",
        limit: visitLimit,
        visitedValues: [...visitedValues],
      }
      finalResult = {
        operation: "bounded",
        visitLimit,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason:
          terminationReason === "visit-limit" ? "visit-limit" : normalizedTerm,
      }
      summary = `Bounded k=${visitLimit} visited ${visitedNodeIds.length} node(s): [${visitedValues.join(", ")}].`
      break
    case "sum":
      finalAccumulator = { operation: "sum", sum, additions }
      finalResult = {
        operation: "sum",
        sum,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      summary = `Completed sum = ${sum} across ${visitedNodeIds.length} node(s).`
      break
    case "count":
      finalAccumulator = { operation: "count", count }
      finalResult = {
        operation: "count",
        count,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        terminationReason: normalizedTerm,
      }
      summary = `Counted ${count} node(s) with 0 value reads.`
      break
    case "min":
      finalAccumulator = {
        operation: "min",
        minimum,
        minimumNodeId,
        candidateCount: visitedNodeIds.length,
      }
      finalResult = {
        operation: "min",
        minimum,
        minimumNodeId,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      summary =
        minimum === null
          ? "Completed min = null (empty list)."
          : `Completed min = ${minimum} at node ${minimumNodeId}.`
      break
    case "max":
      finalAccumulator = {
        operation: "max",
        maximum,
        maximumNodeId,
        candidateCount: visitedNodeIds.length,
      }
      finalResult = {
        operation: "max",
        maximum,
        maximumNodeId,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      summary =
        maximum === null
          ? "Completed max = null (empty list)."
          : `Completed max = ${maximum} at node ${maximumNodeId}.`
      break
    case "average":
      finalAccumulator = {
        operation: "average",
        sum,
        count,
        average,
        additions,
        divided: count > 0,
      }
      finalResult = {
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
      summary =
        average === null
          ? "Completed average = null (empty list)."
          : `Completed average = ${Number.isInteger(average) ? average : average.toFixed(2)} (${sum} / ${count}).`
      break
    case "frequency":
      finalAccumulator = {
        operation: "frequency",
        target,
        frequency: matchingNodeIds.length,
        matchingNodeIds: [...matchingNodeIds],
      }
      finalResult = {
        operation: "frequency",
        target,
        frequency: matchingNodeIds.length,
        matchingNodeIds,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: normalizedTerm,
      }
      summary = `Frequency(${target}) = ${matchingNodeIds.length} [${matchingNodeIds.join(", ") || "none"}].`
      break
    case "first-occurrence":
      finalAccumulator = {
        operation: "first-occurrence",
        target,
        found: Boolean(match),
        match,
      }
      finalResult = {
        operation: "first-occurrence",
        target,
        match,
        visitedCount: visitedNodeIds.length,
        visitedNodeIds,
        visitedValues,
        terminationReason: match ? "matched" : normalizedTerm,
      }
      summary = match
        ? `Found ${target} at ${match.nodeId} (visitIndex ${match.visitIndex}).`
        : `Target ${target} not found across ${visitedNodeIds.length} node(s).`
      break
  }

  yield context.record({
    type: "linkedList.traversalCompleted",
    locationKey: "return_result",
    payload: {
      accumulator: finalAccumulator,
      result: finalResult,
      summary,
      detail: {
        label: "Traversal completed",
        detail: summary,
      },
    },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "return_result",
    payload: { summary },
  })
}
