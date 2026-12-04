import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  emitTwoPointersInit,
  emitTwoPointersResult,
  emptyResultBase,
} from "./helpers"
import { buildTwoPointersInvariant } from "./invariants"
import type { TwoPointersInput } from "./schema"

export function* executeCycleDetection(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const next = parsed.nextIndices
  const n = next.length
  const start = parsed.cycleStartIndex

  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      tortoise: n > 0 ? start : null,
      hare: n > 0 ? start : null,
    },
    detail: {
      title: "Initialize Floyd Cycle Detection",
      formula: n > 0 ? `tortoise = ${start}, hare = ${start}` : "n = 0",
      detail:
        n > 0
          ? `Traverse successor graph from start = ${start} (+1 tortoise vs +2 hare).`
          : "Empty successor graph has no cycle.",
      decision: "init",
    },
  })

  if (n === 0) {
    const result = emptyResultBase("cycle-detection")
    result.foundMatch = false
    result.cycleResult = {
      hasCycle: false,
      meetingIndex: null,
      entryIndex: null,
      cycleLength: null,
      visitedTrail: [],
    }
    result.summary = "Empty successor graph contains no cycle."
    result.formula = "hasCycle = false"
    yield* emitTwoPointersResult({
      context,
      mode: "cycle-detection",
      result,
      detail: {
        title: "Empty graph",
        formula: "hasCycle = false",
        detail: result.summary,
        decision: "acyclic",
      },
    })
    return
  }

  let tortoise: number | null = start
  let hare: number | null = start
  const visitedTrail: number[] = [start]
  let meetingIndex: number | null = null
  const maxSteps = n * 4 + 4

  // Phase 1: Tortoise +1, Hare +2
  for (let step = 0; step < maxSteps; step++) {
    const tNext: number = tortoise !== null ? (next[tortoise] ?? -1) : -1
    const hHop1: number = hare !== null ? (next[hare] ?? -1) : -1
    const hHop2: number = hHop1 !== -1 ? (next[hHop1] ?? -1) : -1

    if (tNext === -1 || hHop1 === -1 || hHop2 === -1) {
      const readsCount = tNext === -1 ? 1 : hHop1 === -1 ? 2 : 3
      tortoise = tNext === -1 ? null : tNext
      hare = null
      if (tortoise !== null) visitedTrail.push(tortoise)
      if (hHop1 !== -1) visitedTrail.push(hHop1)

      yield context.record({
        type: "tp.cycle.stepped",
        locationKey: "tp.cycle.null-reached",
        metricDeltas: {
          successorReads: readsCount,
          pointerMovements: 2,
          earlyExit: 1,
        },
        payload: {
          phase: "CYCLE_SEARCH",
          tortoise,
          hare: null,
          hasCycle: false,
          meetingIndex: null,
          visitedIndices: [tortoise, hHop1].filter((v): v is number => v !== null),
          invariant: buildTwoPointersInvariant({
            mode: "cycle-detection",
            pointers: { tortoise, hare: null },
            detail: "Hare reached null (-1) successor; graph is strictly acyclic.",
          }),
          detail: {
            title: "Hare reached null (-1)",
            formula: hHop1 === -1 ? `next[${hare ?? "null"}] = -1` : `next[next[${hare ?? "null"}]] = -1`,
            detail: "Terminated cycle search cleanly: no cycle reachable from start node.",
            decision: "acyclic",
          },
          metricsDelta: { successorReads: readsCount, pointerMovements: 2 },
        },
      })

      const result = emptyResultBase("cycle-detection")
      result.foundMatch = false
      result.cycleResult = {
        hasCycle: false,
        meetingIndex: null,
        entryIndex: null,
        cycleLength: null,
        visitedTrail,
      }
      result.summary = `No cycle detected reachable from start node ${start}.`
      result.formula = "hasCycle = false"
      yield* emitTwoPointersResult({
        context,
        mode: "cycle-detection",
        result,
        detail: {
          title: "Graph is acyclic",
          formula: result.formula,
          detail: result.summary,
          decision: "acyclic",
        },
      })
      return
    }

    tortoise = tNext
    hare = hHop2
    visitedTrail.push(tNext, hHop1, hHop2)
    const met = tortoise === hare
    if (met) {
      meetingIndex = tortoise
    }

    yield context.record({
      type: "tp.cycle.stepped",
      locationKey: "tp.cycle.search-step",
      metricDeltas: {
        successorReads: 3,
        pointerMovements: 3,
        comparisons: 1,
      },
      payload: {
        phase: "CYCLE_SEARCH",
        tortoise,
        hare,
        hasCycle: met ? true : undefined,
        meetingIndex: met ? tortoise : undefined,
        visitedIndices: [tNext, hHop1, hHop2],
        invariant: buildTwoPointersInvariant({
          mode: "cycle-detection",
          pointers: { tortoise, hare },
        }),
        detail: {
          title: met
            ? `Meeting point at node ${tortoise}`
            : `Step: tortoise -> ${tortoise}, hare -> ${hare}`,
          formula: met
            ? `tortoise (${tortoise}) === hare (${hare})`
            : `tortoise = next -> ${tortoise}; hare = next(next) -> ${hare}`,
          detail: met
            ? `Pointers collided inside the cycle at node ${tortoise}. Proceeding to Phase 2 (entry detection).`
            : `Hare closes relative modular distance by 1 per iteration.`,
          decision: met ? "meeting-found" : "advance",
        },
        metricsDelta: { successorReads: 3, pointerMovements: 3, comparisons: 1 },
      },
    })

    if (met) break
  }

  if (meetingIndex === null) {
    // Defensive termination bound
    const result = emptyResultBase("cycle-detection")
    result.cycleResult = {
      hasCycle: false,
      meetingIndex: null,
      entryIndex: null,
      cycleLength: null,
      visitedTrail,
    }
    result.summary = "Cycle search terminated at safety bound."
    result.formula = "hasCycle = false"
    yield* emitTwoPointersResult({
      context,
      mode: "cycle-detection",
      result,
      detail: {
        title: "Search terminated",
        formula: "hasCycle = false",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  // Phase 2: Find Cycle Entry
  tortoise = start
  hare = meetingIndex
  yield context.record({
    type: "tp.cycle.stepped",
    locationKey: "tp.cycle.entry-reset",
    metricDeltas: { pointerMovements: 1 },
    payload: {
      phase: "CYCLE_ENTRY",
      tortoise,
      hare,
      hasCycle: true,
      meetingIndex,
      invariant: buildTwoPointersInvariant({
        mode: "cycle-detection",
        pointers: { tortoise, hare },
        detail: "Reset tortoise = start; distance from start to entry equals distance mod L from meeting to entry.",
      }),
      detail: {
        title: "Phase 2: Reset tortoise to start",
        formula: `tortoise = ${start}, hare = ${meetingIndex}`,
        detail: `Move both +1 step per iteration until they collide at the exact cycle entry.`,
        decision: "reset-tortoise",
      },
      metricsDelta: { pointerMovements: 1 },
    },
  })

  while (tortoise !== hare) {
    const tNext: number = next[tortoise!]!
    const hNext: number = next[hare!]!
    tortoise = tNext
    hare = hNext
    yield context.record({
      type: "tp.cycle.stepped",
      locationKey: "tp.cycle.entry-step",
      metricDeltas: {
        successorReads: 2,
        pointerMovements: 2,
        comparisons: 1,
      },
      payload: {
        phase: "CYCLE_ENTRY",
        tortoise,
        hare,
        visitedIndices: [tNext, hNext],
        entryIndex: tortoise === hare ? tortoise : undefined,
        detail: {
          title:
            tortoise === hare
              ? `Cycle entry located at node ${tortoise}`
              : `Entry walk: tortoise -> ${tortoise}, hare -> ${hare}`,
          formula:
            tortoise === hare
              ? `entry = ${tortoise}`
              : `tortoise=${tortoise}, hare=${hare}`,
          detail:
            tortoise === hare
              ? `Both pointers met at cycle entry node ${tortoise}.`
              : "Advancing both pointers +1 synchronously.",
          decision: tortoise === hare ? "entry-found" : "entry-step",
        },
        metricsDelta: { successorReads: 2, pointerMovements: 2, comparisons: 1 },
      },
    })
  }

  const entryIndex = tortoise!
  // Confirm entryIndex even if start === meetingIndex immediately
  let lengthProbe = next[entryIndex]!
  let cycleLength = 1

  yield context.record({
    type: "tp.cycle.stepped",
    locationKey: "tp.cycle.length-init",
    metricDeltas: { successorReads: 1, pointerMovements: 1 },
    payload: {
      phase: "CYCLE_LENGTH",
      tortoise: entryIndex,
      hare: lengthProbe,
      entryIndex,
      cycleLength: lengthProbe === entryIndex ? 1 : undefined,
      detail: {
        title: "Phase 3: Measure cycle length",
        formula: `entry = ${entryIndex}, probe = next[${entryIndex}] = ${lengthProbe}`,
        detail:
          lengthProbe === entryIndex
            ? `Self-loop detected at node ${entryIndex}: cycleLength = 1.`
            : `Walk probe around the loop until returning to entry ${entryIndex}.`,
        decision: "length-measure",
      },
      metricsDelta: { successorReads: 1, pointerMovements: 1 },
    },
  })

  while (lengthProbe !== entryIndex) {
    lengthProbe = next[lengthProbe]!
    cycleLength += 1
    yield context.record({
      type: "tp.cycle.stepped",
      locationKey: "tp.cycle.length-step",
      metricDeltas: { successorReads: 1, pointerMovements: 1, comparisons: 1 },
      payload: {
        phase: "CYCLE_LENGTH",
        tortoise: entryIndex,
        hare: lengthProbe,
        visitedIndices: [lengthProbe],
        cycleLength: lengthProbe === entryIndex ? cycleLength : undefined,
        detail: {
          title:
            lengthProbe === entryIndex
              ? `Cycle closed: length = ${cycleLength}`
              : `Measure hop #${cycleLength} -> node ${lengthProbe}`,
          formula: `length = ${cycleLength}`,
          detail:
            lengthProbe === entryIndex
              ? `Returned to entry ${entryIndex} after ${cycleLength} steps.`
              : `Counting loop vertices around cycle starting at ${entryIndex}.`,
          decision: lengthProbe === entryIndex ? "length-complete" : "length-step",
        },
        metricsDelta: { successorReads: 1, pointerMovements: 1, comparisons: 1 },
      },
    })
  }

  const result = emptyResultBase("cycle-detection")
  result.foundMatch = true
  result.cycleResult = {
    hasCycle: true,
    meetingIndex,
    entryIndex,
    cycleLength,
    visitedTrail,
  }
  result.summary = `Cycle detected: meeting=${meetingIndex}, entry=${entryIndex}, cycleLength=${cycleLength}.`
  result.formula = `hasCycle = true, entry = ${entryIndex}, L = ${cycleLength}`

  yield* emitTwoPointersResult({
    context,
    mode: "cycle-detection",
    result,
    detail: {
      title: "Floyd cycle detection complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}
