import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  PointerStepReadResult,
} from "../../../structures/linked-list/pointer-operations"
import {
  emitNullCheck,
  emitPointerInitialized,
  emitPointerMove,
  readNodeNextReference,
} from "../../../structures/linked-list/pointer-operations"
import { createLinkedListTopology } from "../../../structures/linked-list/topology"
import type {
  LinkedListMiddleNodeResult,
  LinkedListState,
  NodeId,
} from "../../../structures/linked-list/types"
import { validateLinkedListWithPolicy } from "../../../structures/linked-list/validation"
import {
  findMiddleNodeInputSchema,
  normalizeFindMiddlePolicy,
  normalizeFindMiddleStrategy,
  type FindMiddleNodeInput,
} from "./schema"
import { FIND_MIDDLE_LOCATIONS } from "./source-code"

export function* executeFindMiddleNode(
  rawInput: FindMiddleNodeInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const parsed = findMiddleNodeInputSchema.parse(rawInput)
  const strategy = normalizeFindMiddleStrategy(parsed.strategy ?? variant)
  const policy = normalizeFindMiddlePolicy(parsed.policy)

  if (parsed.cycleEnabled) {
    throw new Error(
      "[UNEXPECTED_CYCLE] Find Middle Node requires an acyclic linear singly or doubly linked list; cyclic input is rejected.",
    )
  }

  const listState: LinkedListState =
    parsed.topology ??
    createLinkedListTopology({
      values: parsed.values,
      kind: parsed.kind,
      cycleEnabled: parsed.kind.startsWith("circular"),
      cycleEntryIndex: parsed.kind.startsWith("circular") ? 0 : null,
      seed: parsed.seed ?? context.seed,
    }).state

  const validation = validateLinkedListWithPolicy(listState, "linear-only")
  if (!validation.ok) {
    throw new Error(`[${validation.code}] ${validation.message}`)
  }

  yield context.record({
    type: "linkedList.topologyValidated",
    locationKey: FIND_MIDDLE_LOCATIONS.init,
    metricDeltas: {},
    payload: {
      structure: listState.size === 0 ? "empty" : "linear",
      valid: true,
      tailNodeId: listState.tail,
      detail: {
        label: `Validated ${listState.kind} (${listState.size} nodes)`,
        detail: `Validated linear ${listState.kind} topology for Find Middle Node (${strategy}, policy=${policy}).`,
        formula: `policy=${policy}, strategy=${strategy}`,
      },
    },
  })

  if (listState.head === null) {
    yield* emitNullCheck(context, {
      pointerName: "HEAD",
      targetNodeId: null,
      locationKey: FIND_MIDDLE_LOCATIONS.init,
      detail: {
        label: "Empty list (head === null)",
        detail: "List is empty; return null with zero reference reads.",
        formula: "middle = null",
      },
    })
    yield context.record({
      type: "linkedList.middleIdentified",
      locationKey: FIND_MIDDLE_LOCATIONS.returnMiddle,
      metricDeltas: {},
      payload: {
        nodeId: null,
        value: null,
        index: null,
        policy,
        strategy,
        detail: {
          label: "Return null (empty list)",
          detail: "Empty input contains no middle node.",
          formula: "result = null",
        },
      },
    })
    const emptyResult: LinkedListMiddleNodeResult = {
      operationKind: "find-middle-node",
      strategy,
      policy,
      middle: null,
      status: "empty",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: FIND_MIDDLE_LOCATIONS.returnMiddle,
      metricDeltas: {},
      payload: {
        list: listState,
        orderedNodeIds: [],
        result: emptyResult,
        detail: {
          label: "Find Middle Node complete: null",
          detail: "Completed empty list check cleanly.",
          formula: "null",
        },
      },
    })
    return
  }

  let middleNodeId: NodeId = listState.head
  let middleIndex = 0

  if (strategy === "two-pass") {
    let count = 0
    let current: NodeId | null = listState.head
    yield* emitPointerInitialized(context, {
      pointerName: "CURRENT",
      role: "current",
      targetNodeId: current,
      locationKey: FIND_MIDDLE_LOCATIONS.twoPassCount,
      resetTrails: true,
      detail: {
        label: `Pass 1: Initialize CURRENT = ${current}`,
        detail: "Traverse actual next references to count reachable nodes.",
        formula: "count = 0",
      },
    })

    let guard = 0
    while (current !== null) {
      if (++guard > LINKED_LIST_CONSTRAINTS.maxNodes + 2) {
        throw new Error("[EXECUTION_GUARD_EXCEEDED] Two-pass count exceeded bounds.")
      }
      yield* emitNullCheck(context, {
        pointerName: "CURRENT",
        targetNodeId: current,
        locationKey: FIND_MIDDLE_LOCATIONS.twoPassCount,
        detail: {
          label: `Pass 1 check ${current} !== null`,
          detail: `Node ${current} present; increment count (${count + 1}) and follow ${current}.next.`,
          formula: `count = ${count + 1}`,
        },
      })
      const read1: PointerStepReadResult = yield* readNodeNextReference(
        context,
        listState,
        current,
        FIND_MIDDLE_LOCATIONS.twoPassCount,
        "Pass 1",
      )
      count += 1
      const prev = current
      current = read1.nextId
      yield* emitPointerMove(context, {
        pointerName: "CURRENT",
        pointerRole: "current",
        fromNodeId: prev,
        toNodeId: current,
        stepSize: 1,
        locationKey: FIND_MIDDLE_LOCATIONS.twoPassCount,
        extraMetrics: { countIncrements: 1, nodesVisited: 1, visitedElements: 1 },
        detail: {
          label: `Pass 1 step -> ${current ?? "null"} (count=${count})`,
          detail: `Visited ${prev}; count is now ${count}, current advances to ${current ?? "null"}.`,
          formula: `count = ${count}`,
        },
      })
    }

    yield* emitNullCheck(context, {
      pointerName: "CURRENT",
      targetNodeId: null,
      locationKey: FIND_MIDDLE_LOCATIONS.twoPassCount,
      detail: {
        label: `Pass 1 complete (count = ${count})`,
        detail: `Reached null; counted ${count} nodes from actual references.`,
        formula: `count = ${count}`,
      },
    })

    const target =
      policy === "first" ? Math.floor((count - 1) / 2) : Math.floor(count / 2)

    yield context.record({
      type: "linkedList.phaseChanged",
      locationKey: FIND_MIDDLE_LOCATIONS.twoPassTarget,
      metricDeltas: { divisionOperations: 1 },
      payload: {
        phaseLabel: `Pass 2: walk to target index ${target}`,
        detail: {
          label: `Compute target middle index = ${target}`,
          detail:
            policy === "first"
              ? `floor((${count} - 1) / 2) = ${target}.`
              : `floor(${count} / 2) = ${target}.`,
          formula: `target = ${target}`,
        },
      },
    })

    current = listState.head
    yield* emitPointerInitialized(context, {
      pointerName: "CURRENT",
      role: "current",
      targetNodeId: current,
      locationKey: FIND_MIDDLE_LOCATIONS.twoPassWalk,
      detail: {
        label: `Pass 2: Reset CURRENT = ${current}`,
        detail: `Walk forward ${target} link(s) to target index ${target}.`,
        formula: `i = 0 / ${target}`,
      },
    })

    for (let i = 0; i < target; i++) {
      const walkRes: PointerStepReadResult = yield* readNodeNextReference(
        context,
        listState,
        current!,
        FIND_MIDDLE_LOCATIONS.twoPassWalk,
        "Pass 2",
      )
      const prev = current
      current = walkRes.nextId
      yield* emitPointerMove(context, {
        pointerName: "CURRENT",
        pointerRole: "current",
        fromNodeId: prev,
        toNodeId: current,
        stepSize: 1,
        locationKey: FIND_MIDDLE_LOCATIONS.twoPassWalk,
        extraMetrics: { completedIterations: 1 },
        detail: {
          label: `Pass 2 step ${i + 1}/${target} -> ${current ?? "null"}`,
          detail: `Advance CURRENT from ${prev} to ${current ?? "null"}.`,
          formula: `index = ${i + 1}`,
        },
      })
    }

    middleNodeId = current!
    middleIndex = target
  } else {
    // Fast & Slow strategy (never reads listState.size to short-circuit!)
    let slow: NodeId = listState.head
    let fast: NodeId | null = listState.head
    let iterations = 0

    yield* emitPointerInitialized(context, {
      pointerName: "SLOW",
      role: "auxiliary",
      targetNodeId: slow,
      locationKey: FIND_MIDDLE_LOCATIONS.init,
      resetTrails: true,
      detail: {
        label: `Initialize SLOW = ${slow}`,
        detail: `Slow pointer starts at head ${slow} and moves 1 link per iteration.`,
        formula: `slow = ${slow}`,
      },
    })
    yield* emitPointerInitialized(context, {
      pointerName: "FAST",
      role: "auxiliary",
      targetNodeId: fast,
      locationKey: FIND_MIDDLE_LOCATIONS.init,
      detail: {
        label: `Initialize FAST = ${fast}`,
        detail: `Fast pointer starts coincident at head ${fast} and checks 2 links per iteration.`,
        formula: `fast = ${fast}`,
      },
    })

    let guard = 0
    while (fast !== null) {
      if (++guard > LINKED_LIST_CONSTRAINTS.maxNodes + 2) {
        throw new Error("[EXECUTION_GUARD_EXCEEDED] Fast/slow middle loop exceeded bounds.")
      }
      yield* emitNullCheck(context, {
        pointerName: "FAST",
        targetNodeId: fast,
        locationKey: FIND_MIDDLE_LOCATIONS.loopCheck,
        detail: {
          label: `Inspect FAST = ${fast} !== null`,
          detail: `Fast pointer is at ${fast}; read fast.next cleanly.`,
          formula: `fast !== null`,
        },
      })

      const firstRes: PointerStepReadResult = yield* readNodeNextReference(
        context,
        listState,
        fast,
        FIND_MIDDLE_LOCATIONS.readFirst,
        "FAST 1",
      )
      const first = firstRes.nextId

      yield* emitNullCheck(context, {
        pointerName: "fast.next",
        targetNodeId: first,
        locationKey: FIND_MIDDLE_LOCATIONS.firstNullCheck,
        detail: {
          label:
            first === null
              ? `Termination check: ${fast}.next === null`
              : `Cached first = ${fast}.next -> ${first}`,
          detail:
            first === null
              ? `Discovered ${fast}.next === null; stop cleanly with SLOW at ${slow} (index ${iterations}).`
              : `First successor is ${first}; inspect second successor.`,
          formula: `first = ${first ?? "null"}`,
        },
      })

      if (first === null) {
        break
      }

      const secondRes: PointerStepReadResult = yield* readNodeNextReference(
        context,
        listState,
        first,
        FIND_MIDDLE_LOCATIONS.readSecond,
        "FAST 2",
      )
      const second = secondRes.nextId

      if (policy === "first") {
        yield* emitNullCheck(context, {
          pointerName: "first.next",
          targetNodeId: second,
          locationKey: FIND_MIDDLE_LOCATIONS.secondNullCheck,
          detail: {
            label:
              second === null
                ? `First-middle stop: ${first}.next === null`
                : `Second successor ready: ${second}`,
            detail:
              second === null
                ? `Under first-middle policy, stopping because fast.next.next === null keeps SLOW at first middle ${slow}.`
                : `Both successors exist (${first}, ${second}); advance SLOW and FAST.`,
            formula: `second = ${second ?? "null"}`,
          },
        })
        if (second === null) {
          break
        }
      }

      const { nextId: nextSlow } = yield* readNodeNextReference(
        context,
        listState,
        slow,
        FIND_MIDDLE_LOCATIONS.advancePointers,
        "SLOW",
      )

      const prevSlow = slow
      const prevFast = fast
      slow = nextSlow!
      fast = second
      iterations += 1

      yield* emitPointerMove(context, {
        pointerName: "SLOW",
        pointerRole: "auxiliary",
        fromNodeId: prevSlow,
        toNodeId: slow,
        stepSize: 1,
        locationKey: FIND_MIDDLE_LOCATIONS.advancePointers,
        detail: {
          label: `Advance SLOW: ${prevSlow} -> ${slow}`,
          detail: `Iteration ${iterations}: SLOW moves 1 link to ${slow} (index ${iterations}).`,
          formula: `slow_idx = ${iterations}`,
        },
      })
      yield* emitPointerMove(context, {
        pointerName: "FAST",
        pointerRole: "auxiliary",
        fromNodeId: prevFast,
        toNodeId: fast,
        viaNodeId: first,
        stepSize: 2,
        locationKey: FIND_MIDDLE_LOCATIONS.advancePointers,
        extraMetrics: { completedIterations: 1 },
        detail: {
          label: `Advance FAST: ${prevFast} -> ${first} -> ${fast ?? "null"}`,
          detail: `Iteration ${iterations}: FAST moves 2 links via cached ${first} to ${fast ?? "null"}.`,
          formula: `fast_idx = ${iterations * 2}`,
        },
      })
    }

    if (fast === null) {
      yield* emitNullCheck(context, {
        pointerName: "FAST",
        targetNodeId: null,
        locationKey: FIND_MIDDLE_LOCATIONS.loopCheck,
        detail: {
          label: "Loop exit: FAST === null",
          detail: `FAST reached null directly after 2-step advance; stop with SLOW at ${slow} (index ${iterations}).`,
          formula: `fast === null`,
        },
      })
    }

    middleNodeId = slow
    middleIndex = iterations
  }

  const middleNode = listState.nodes[middleNodeId]!
  yield context.record({
    type: "linkedList.middleIdentified",
    locationKey: FIND_MIDDLE_LOCATIONS.returnMiddle,
    metricDeltas: {},
    payload: {
      nodeId: middleNodeId,
      value: middleNode.value,
      index: middleIndex,
      policy,
      strategy,
      detail: {
        label: `Middle node: ${middleNodeId} (value ${middleNode.value}, index ${middleIndex})`,
        detail: `Identified ${middleNodeId} at zero-based index ${middleIndex} under ${policy}-middle policy using ${strategy}.`,
        formula: `middle = ${middleNodeId} @ index ${middleIndex}`,
      },
    },
  })

  const finalResult: LinkedListMiddleNodeResult = {
    operationKind: "find-middle-node",
    strategy,
    policy,
    middle: {
      nodeId: middleNodeId,
      value: middleNode.value,
      index: middleIndex,
      policy,
    },
    status: "found",
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey: FIND_MIDDLE_LOCATIONS.returnMiddle,
    metricDeltas: {},
    payload: {
      list: listState,
      orderedNodeIds: validation.ok ? validation.orderedIds : [],
      result: finalResult,
      detail: {
        label: `Completed Find Middle Node -> ${middleNodeId} (${middleNode.value})`,
        detail: `Read-only operation complete. Original node identities, values, and references untouched.`,
        formula: `${middleNodeId} (index ${middleIndex})`,
      },
    },
  })
}
