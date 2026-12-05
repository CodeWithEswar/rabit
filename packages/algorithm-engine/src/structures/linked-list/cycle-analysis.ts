import type { ExecutionContextInterface } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import { LINKED_LIST_CONSTRAINTS } from "./invariants"
import {
  emitNullCheck,
  emitPointerIdentityComparison,
  emitPointerInitialized,
  emitPointerMove,
  readNodeNextReference,
} from "./pointer-operations"
import type { LinkedListState, NodeId } from "./types"

export interface ModularCycleMathPrediction {
  mu: number
  lambda: number
  firstMeetingIteration: number
  slowDistanceAtMeeting: number
  fastDistanceAtMeeting: number
  meetingOffset: number
}

/**
 * Computes theoretical modular arithmetic meeting predictions for valid cycle parameters
 * (mu >= 0 prefix length, lambda >= 1 cycle length).
 */
export function computeModularCycleMath(
  mu: number,
  lambda: number,
): ModularCycleMathPrediction {
  const safeMu = Math.max(0, Math.trunc(mu))
  const safeLambda = Math.max(1, Math.trunc(lambda))
  const multiplier = Math.max(1, Math.ceil(safeMu / safeLambda))
  const firstMeetingIteration = safeLambda * multiplier
  const meetingOffset =
    ((firstMeetingIteration - safeMu) % safeLambda + safeLambda) % safeLambda
  return {
    mu: safeMu,
    lambda: safeLambda,
    firstMeetingIteration,
    slowDistanceAtMeeting: firstMeetingIteration,
    fastDistanceAtMeeting: 2 * firstMeetingIteration,
    meetingOffset,
  }
}

export interface FloydDetectionKernelOutcome {
  hasCycle: boolean
  meetingNodeId: NodeId | null
  iterations: number
}

/**
 * Independent non-tracing visited-map reference oracle using NodeId identity.
 * Used for exhaustive & property-based verification (never for Floyd execution).
 */
export function analyzeCycleWithVisitedMapOracle(listState: LinkedListState):
  | { hasCycle: false; visitedCount: number }
  | {
      hasCycle: true
      entryNodeId: NodeId
      prefixLength: number
      cycleLength: number
    } {
  const visited = new Map<NodeId, number>()
  let current = listState.head
  let index = 0
  const maxSteps = LINKED_LIST_CONSTRAINTS.maxNodes + 4

  while (current !== null) {
    if (index > maxSteps) {
      throw new Error("[GUARD_EXCEEDED] Oracle visited-map exceeded bounded step limit.")
    }
    const entryIndex = visited.get(current)
    if (entryIndex !== undefined) {
      return {
        hasCycle: true,
        entryNodeId: current,
        prefixLength: entryIndex,
        cycleLength: index - entryIndex,
      }
    }
    visited.set(current, index)
    const node = listState.nodes[current]
    if (!node) {
      throw new Error(`[DANGLING_REFERENCE] Missing node ${current}.`)
    }
    current = node.next
    index++
  }

  return { hasCycle: false, visitedCount: index }
}

/**
 * Reusable canonical Floyd detection generator (slow 1 step, fast 2 steps).
 * Equality is checked STRICTLY after movement so head === head at iteration 0 never false-positives.
 * Never reads editor or validation cycle metadata.
 */
export function* runFloydCycleDetectionSteps(
  context: ExecutionContextInterface<ExecutionEvent>,
  listState: LinkedListState,
  locations: {
    init: string
    loopCheck: string
    readFirst: string
    firstNullCheck: string
    readSecond: string
    movePointers: string
    comparePointers: string
    meetingFound: string
    noCycle: string
  },
): Generator<ExecutionEvent, FloydDetectionKernelOutcome, void> {
  const head = listState.head
  yield* emitPointerInitialized(context, {
    pointerName: "SLOW",
    role: "auxiliary",
    targetNodeId: head,
    locationKey: locations.init,
    resetTrails: true,
    detail: {
      label: "Initialize SLOW and FAST at head",
      detail: `Set slow = ${head ?? "null"} and fast = ${head ?? "null"} at iteration 0.`,
      formula: `slow = ${head ?? "null"}, fast = ${head ?? "null"}`,
    },
  })
  yield* emitPointerInitialized(context, {
    pointerName: "FAST",
    role: "auxiliary",
    targetNodeId: head,
    locationKey: locations.init,
    detail: {
      label: "Stage FAST pointer",
      detail: `Fast pointer starts coincident at ${head ?? "null"} (equality tested only after advancing).`,
      formula: "t = 0",
    },
  })

  let slow: NodeId | null = head
  let fast: NodeId | null = head
  let iterations = 0
  const maxIterations = Math.max(2, listState.size * 2 + 4)

  while (fast !== null) {
    if (iterations >= maxIterations) {
      throw new Error(
        `[EXECUTION_GUARD_EXCEEDED] Floyd detection exceeded bounded guard (${maxIterations} iterations).`,
      )
    }

    yield* emitNullCheck(context, {
      pointerName: "FAST",
      targetNodeId: fast,
      locationKey: locations.loopCheck,
      detail: {
        label: `Check fast !== null`,
        detail: `Fast pointer at ${fast} is non-null; read fast.next cleanly.`,
        formula: `fast (${fast}) !== null`,
      },
    })

    const { nextId: first } = yield* readNodeNextReference(
      context,
      listState,
      fast,
      locations.readFirst,
      "FAST step 1",
    )

    yield* emitNullCheck(context, {
      pointerName: "fast.next",
      targetNodeId: first,
      locationKey: locations.firstNullCheck,
      detail: {
        label: "Check fast.next === null",
        detail:
          first === null
            ? `Discovered fast.next === null at ${fast}; list is acyclic.`
            : `fast.next points to ${first}; continue to read second successor.`,
        formula: `first = ${fast}.next -> ${first ?? "null"}`,
      },
    })

    if (first === null) {
      yield context.record({
        type: "linkedList.traversalNullReached",
        locationKey: locations.noCycle,
        metricDeltas: {},
        payload: {
          lastNodeId: fast,
          field: "next",
          detail: {
            label: "Null reference reached (no cycle)",
            detail: `FAST reached terminal null after ${fast}; no cycle exists.`,
            formula: "fast.next === null -> hasCycle = false",
          },
        },
      })
      return { hasCycle: false, meetingNodeId: null, iterations }
    }

    // Cached fast.next advance: read slow.next and first.next cleanly without re-reading fast.next
    const { nextId: nextSlow } = yield* readNodeNextReference(
      context,
      listState,
      slow!,
      locations.movePointers,
      "SLOW step",
    )
    const { nextId: second } = yield* readNodeNextReference(
      context,
      listState,
      first,
      locations.readSecond,
      "FAST step 2",
    )

    const prevSlow = slow
    const prevFast = fast
    slow = nextSlow
    fast = second
    iterations += 1

    yield* emitPointerMove(context, {
      pointerName: "SLOW",
      pointerRole: "auxiliary",
      fromNodeId: prevSlow,
      toNodeId: slow,
      stepSize: 1,
      locationKey: locations.movePointers,
      detail: {
        label: `Advance SLOW -> ${slow ?? "null"}`,
        detail: `Iteration ${iterations}: slow advances 1 link from ${prevSlow ?? "null"} to ${slow ?? "null"}.`,
        formula: `d_slow = ${iterations}`,
      },
    })
    yield* emitPointerMove(context, {
      pointerName: "FAST",
      pointerRole: "auxiliary",
      fromNodeId: prevFast,
      toNodeId: fast,
      viaNodeId: first,
      stepSize: 2,
      locationKey: locations.movePointers,
      extraMetrics: { completedIterations: 1 },
      detail: {
        label: `Advance FAST ${prevFast ?? "null"} -> ${first} -> ${fast ?? "null"}`,
        detail: `Iteration ${iterations}: fast moves 2 links via ${first} to ${fast ?? "null"}.`,
        formula: `d_fast = ${iterations * 2}`,
      },
    })

    const met = yield* emitPointerIdentityComparison(context, {
      leftPointer: "SLOW",
      rightPointer: "FAST",
      leftNodeId: slow,
      rightNodeId: fast,
      phase: "detection",
      iteration: iterations,
      locationKey: locations.comparePointers,
      detail: {
        label:
          slow !== null && slow === fast
            ? `Meeting detected: SLOW === FAST === ${slow}`
            : `Compare identities: SLOW (${slow ?? "null"}) !== FAST (${fast ?? "null"})`,
        detail:
          slow !== null && slow === fast
            ? `Both pointers point to identical node ${slow} after ${iterations} iteration(s).`
            : `After iteration ${iterations}, slow (${slow ?? "null"}) and fast (${fast ?? "null"}) refer to distinct identities.`,
        formula: `${slow ?? "null"} === ${fast ?? "null"} -> ${String(slow !== null && slow === fast)}`,
      },
    })

    if (met && slow !== null) {
      const meetingVal = listState.nodes[slow]!.value
      yield context.record({
        type: "linkedList.cycleDetected",
        locationKey: locations.meetingFound,
        metricDeltas: {},
        payload: {
          meetingNodeId: slow,
          meetingValue: meetingVal,
          iterations,
          detail: {
            label: `Cycle detected at meeting node ${slow}`,
            detail: `SLOW and FAST met at ${slow} (value ${meetingVal}) on iteration t = ${iterations}.`,
            formula: `t = ${iterations}, meeting = ${slow}`,
          },
        },
      })
      return { hasCycle: true, meetingNodeId: slow, iterations }
    }
  }

  yield* emitNullCheck(context, {
    pointerName: "FAST",
    targetNodeId: null,
    locationKey: locations.loopCheck,
    detail: {
      label: "Loop exit: fast === null",
      detail: "FAST reached null directly after double-step; list has no cycle.",
      formula: "fast === null -> hasCycle = false",
    },
  })
  yield context.record({
    type: "linkedList.traversalNullReached",
    locationKey: locations.noCycle,
    metricDeltas: {},
    payload: {
      lastNodeId: slow,
      field: "next",
      detail: {
        label: "Null termination (no cycle)",
        detail: "FAST reached null without colliding with SLOW; list is acyclic.",
        formula: "hasCycle = false",
      },
    },
  })
  return { hasCycle: false, meetingNodeId: null, iterations }
}

/**
 * Reusable Phase 2 Floyd Cycle Entry discovery (seeker from head, meeting pointer advancing 1 link each).
 * Returns `{ entryNodeId, prefixLength }`.
 */
export function* runFloydEntryDiscoverySteps(
  context: ExecutionContextInterface<ExecutionEvent>,
  listState: LinkedListState,
  meetingNodeId: NodeId,
  locations: {
    init: string
    compare: string
    advance: string
    found: string
  },
): Generator<ExecutionEvent, { entryNodeId: NodeId; prefixLength: number }, void> {
  let seeker: NodeId = listState.head!
  let meeting: NodeId = meetingNodeId
  let steps = 0
  const maxSteps = Math.max(2, listState.size + 4)

  yield* emitPointerInitialized(context, {
    pointerName: "SEEKER",
    role: "auxiliary",
    targetNodeId: seeker,
    locationKey: locations.init,
    detail: {
      label: `Reset SEEKER to head (${seeker})`,
      detail: `Start Phase 2: seeker = head (${seeker}), meeting = ${meeting}. Both advance 1 step per iteration.`,
      formula: `seeker = ${seeker}, meeting = ${meeting}`,
    },
  })
  yield* emitPointerInitialized(context, {
    pointerName: "MEETING",
    role: "auxiliary",
    targetNodeId: meeting,
    locationKey: locations.init,
    detail: {
      label: `Track MEETING cursor at ${meeting}`,
      detail: `Meeting pointer begins at ${meeting} and steps forward synchronously with seeker.`,
      formula: `mu ≡ y (mod lambda)`,
    },
  })

  while (true) {
    if (steps > maxSteps) {
      throw new Error(
        `[EXECUTION_GUARD_EXCEEDED] Cycle entry discovery exceeded bounded guard (${maxSteps}).`,
      )
    }
    const equal = yield* emitPointerIdentityComparison(context, {
      leftPointer: "SEEKER",
      rightPointer: "MEETING",
      leftNodeId: seeker,
      rightNodeId: meeting,
      phase: "entry-discovery",
      iteration: steps,
      locationKey: locations.compare,
      detail: {
        label:
          seeker === meeting
            ? `Entry found: SEEKER === MEETING === ${seeker}`
            : `Compare SEEKER (${seeker}) !== MEETING (${meeting})`,
        detail:
          seeker === meeting
            ? `After ${steps} synchronous step(s), SEEKER and MEETING meet at cycle entry ${seeker}.`
            : `Not yet at cycle entry; advance both pointers 1 link.`,
        formula: `steps = ${steps}, ${seeker} === ${meeting} -> ${String(seeker === meeting)}`,
      },
    })

    if (equal) {
      break
    }

    const { nextId: nextSeeker } = yield* readNodeNextReference(
      context,
      listState,
      seeker,
      locations.advance,
      "SEEKER",
    )
    const { nextId: nextMeeting } = yield* readNodeNextReference(
      context,
      listState,
      meeting,
      locations.advance,
      "MEETING",
    )
    if (!nextSeeker || !nextMeeting) {
      throw new Error("[UNEXPECTED_NULL] Entry discovery encountered null inside cyclic path.")
    }

    const prevSeeker = seeker
    const prevMeeting = meeting
    seeker = nextSeeker
    meeting = nextMeeting
    steps += 1

    yield* emitPointerMove(context, {
      pointerName: "SEEKER",
      pointerRole: "auxiliary",
      fromNodeId: prevSeeker,
      toNodeId: seeker,
      stepSize: 1,
      locationKey: locations.advance,
      detail: {
        label: `Advance SEEKER -> ${seeker}`,
        detail: `Seeker moves from ${prevSeeker} to ${seeker} (step ${steps}).`,
        formula: `mu >= ${steps}`,
      },
    })
    yield* emitPointerMove(context, {
      pointerName: "MEETING",
      pointerRole: "auxiliary",
      fromNodeId: prevMeeting,
      toNodeId: meeting,
      stepSize: 1,
      locationKey: locations.advance,
      extraMetrics: { completedIterations: 1 },
      detail: {
        label: `Advance MEETING -> ${meeting}`,
        detail: `Meeting pointer moves from ${prevMeeting} to ${meeting} (step ${steps}).`,
        formula: `offset stepped by +1`,
      },
    })
  }

  const entryVal = listState.nodes[seeker]!.value
  yield context.record({
    type: "linkedList.cycleEntryIdentified",
    locationKey: locations.found,
    metricDeltas: {},
    payload: {
      entryNodeId: seeker,
      entryValue: entryVal,
      prefixLength: steps,
      detail: {
        label: `Cycle entry identified: ${seeker} (mu = ${steps})`,
        detail: `Node ${seeker} (value ${entryVal}) is the cycle entry after ${steps} prefix link(s).`,
        formula: `entry = ${seeker}, mu = ${steps}`,
      },
    },
  })

  return { entryNodeId: seeker, prefixLength: steps }
}

/**
 * Measures cycle length lambda by walking around the cycle from entry.
 * Self-loop returns 1 (reading entry.next === entry).
 */
export function* runCycleLengthMeasurementSteps(
  context: ExecutionContextInterface<ExecutionEvent>,
  listState: LinkedListState,
  entryNodeId: NodeId,
  locations: {
    init: string
    step: string
    compare: string
    complete: string
  },
): Generator<ExecutionEvent, number, void> {
  let length = 1
  const { nextId: firstAfterEntry } = yield* readNodeNextReference(
    context,
    listState,
    entryNodeId,
    locations.init,
    "ENTRY.next",
  )
  let current = firstAfterEntry
  const maxSteps = Math.max(2, listState.size + 4)

  yield* emitPointerInitialized(context, {
    pointerName: "CURRENT",
    role: "current",
    targetNodeId: current,
    locationKey: locations.init,
    detail: {
      label: `Measure cycle length from ${entryNodeId}.next -> ${current ?? "null"}`,
      detail: `Start length = 1 at entry ${entryNodeId} and walk cycle links until returning to ${entryNodeId}.`,
      formula: `lambda = 1, current = ${current ?? "null"}`,
    },
  })

  let guard = 0
  while (true) {
    if (guard++ > maxSteps || current === null) {
      throw new Error("[EXECUTION_GUARD_EXCEEDED] Cycle length walk exceeded bounds or hit null.")
    }

    const returned = yield* emitPointerIdentityComparison(context, {
      leftPointer: "CURRENT",
      rightPointer: "ENTRY",
      leftNodeId: current,
      rightNodeId: entryNodeId,
      phase: "cycle-length",
      iteration: length,
      locationKey: locations.compare,
      detail: {
        label:
          current === entryNodeId
            ? `Cycle complete: ${current} === ${entryNodeId} (lambda = ${length})`
            : `Count cycle node ${current} (current length = ${length})`,
        detail:
          current === entryNodeId
            ? `Returned to entry ${entryNodeId}; exact cycle length lambda = ${length}.`
            : `${current} !== ${entryNodeId}; increment length counter and continue.`,
        formula: `lambda = ${length}`,
      },
    })

    yield context.record({
      type: "linkedList.cycleLengthUpdated",
      locationKey: locations.step,
      metricDeltas: {},
      payload: {
        currentNodeId: current,
        entryNodeId,
        cycleLength: length,
        detail: {
          label: `Cycle length count: ${length}`,
          detail: `Measured ${length} node(s) in cycle so far (cursor at ${current}).`,
          formula: `lambda = ${length}`,
        },
      },
    })

    if (returned) {
      break
    }

    const { nextId } = yield* readNodeNextReference(
      context,
      listState,
      current,
      locations.step,
      "CURRENT",
    )
    const prev = current
    current = nextId
    length += 1

    yield* emitPointerMove(context, {
      pointerName: "CURRENT",
      pointerRole: "current",
      fromNodeId: prev,
      toNodeId: current,
      stepSize: 1,
      locationKey: locations.step,
      detail: {
        label: `Advance CURRENT -> ${current ?? "null"}`,
        detail: `Step around cycle from ${prev} to ${current ?? "null"} (length ${length}).`,
        formula: `lambda = ${length}`,
      },
    })
  }

  yield context.record({
    type: "linkedList.cycleLengthUpdated",
    locationKey: locations.complete,
    metricDeltas: {},
    payload: {
      currentNodeId: entryNodeId,
      entryNodeId,
      cycleLength: length,
      finalized: true,
      detail: {
        label: `Cycle length lambda = ${length}`,
        detail: `Completed cycle traversal around ${entryNodeId}; cycle contains ${length} node(s).`,
        formula: `lambda = ${length}`,
      },
    },
  })

  return length
}
