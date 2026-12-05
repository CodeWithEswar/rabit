import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  runCycleLengthMeasurementSteps,
  runFloydCycleDetectionSteps,
  runFloydEntryDiscoverySteps,
} from "../../../structures/linked-list/cycle-analysis"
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
  LinkedListCycleDetectionResult,
  LinkedListState,
  NodeId,
} from "../../../structures/linked-list/types"
import { validateLinkedListWithPolicy } from "../../../structures/linked-list/validation"
import {
  cycleDetectionInputSchema,
  normalizeCycleDetectionAnalysisMode,
  normalizeCycleDetectionStrategy,
  type CycleDetectionInput,
} from "./schema"
import { CYCLE_DETECTION_LOCATIONS } from "./source-code"

export function* executeLinkedListCycleDetection(
  rawInput: CycleDetectionInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const parsed = cycleDetectionInputSchema.parse(rawInput)
  const strategy = normalizeCycleDetectionStrategy(parsed.strategy ?? variant)
  const analysisMode = normalizeCycleDetectionAnalysisMode(parsed.analysisMode)

  const circularKind = parsed.kind.startsWith("circular")
  const listState: LinkedListState =
    parsed.topology ??
    createLinkedListTopology({
      values: parsed.values,
      kind: parsed.kind,
      cycleEnabled: circularKind ? true : parsed.cycleEnabled,
      cycleEntryIndex: circularKind
        ? 0
        : parsed.cycleEnabled
          ? (parsed.cycleEntryIndex ??
            (parsed.values.length > 0
              ? Math.min(2, Math.max(0, parsed.values.length - 1))
              : null))
          : null,
      seed: parsed.seed ?? context.seed,
    }).state

  const validation = validateLinkedListWithPolicy(
    listState,
    "allow-cyclic-forward",
  )
  if (!validation.ok) {
    throw new Error(`[${validation.code}] ${validation.message}`)
  }

  yield context.record({
    type: "linkedList.topologyValidated",
    locationKey: CYCLE_DETECTION_LOCATIONS.init,
    metricDeltas: {},
    payload: {
      structure: listState.size === 0 ? "empty" : circularKind ? "circular" : "linear",
      valid: true,
      tailNodeId: listState.tail,
      detail: {
        label: `Validated ${listState.kind} forward topology (${listState.size} nodes)`,
        detail: `Topology validated cleanly before running ${strategy} (${analysisMode}) without exposing cycle configuration metadata to the execution kernel.`,
        formula: `strategy=${strategy}, mode=${analysisMode}`,
      },
    },
  })

  if (listState.head === null) {
    yield* emitNullCheck(context, {
      pointerName: "HEAD",
      targetNodeId: null,
      locationKey: CYCLE_DETECTION_LOCATIONS.noCycle,
      detail: {
        label: "Empty list (hasCycle = false)",
        detail: "Head is null; empty list contains no cycles (0 reference reads).",
        formula: "hasCycle = false",
      },
    })
    const emptyResult: LinkedListCycleDetectionResult = {
      operationKind: "cycle-detection",
      strategy,
      analysisMode,
      hasCycle: false,
      status: "acyclic",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: CYCLE_DETECTION_LOCATIONS.noCycle,
      metricDeltas: {},
      payload: {
        list: listState,
        orderedNodeIds: [],
        result: emptyResult,
        detail: {
          label: "Completed Cycle Detection -> hasCycle = false",
          detail: "Empty list has no cycles.",
          formula: "hasCycle = false",
        },
      },
    })
    return
  }

  if (strategy === "visited-map") {
    const visited = new Map<NodeId, number>()
    let current: NodeId | null = listState.head
    let index = 0
    const maxSteps = LINKED_LIST_CONSTRAINTS.maxNodes + 4

    yield* emitPointerInitialized(context, {
      pointerName: "CURRENT",
      role: "current",
      targetNodeId: current,
      locationKey: CYCLE_DETECTION_LOCATIONS.mapInit,
      resetTrails: true,
      detail: {
        label: `Initialize Visited Map & CURRENT = ${current}`,
        detail: "Record unique NodeId identities in a visited hash map (expected Θ(1) lookup, Θ(n+1) space).",
        formula: "visited = Map(), index = 0",
      },
    })

    while (current !== null) {
      if (index > maxSteps) {
        throw new Error("[EXECUTION_GUARD_EXCEEDED] Visited-map loop exceeded safety bound.")
      }
      yield* emitNullCheck(context, {
        pointerName: "CURRENT",
        targetNodeId: current,
        locationKey: CYCLE_DETECTION_LOCATIONS.mapLookup,
        detail: {
          label: `Inspect CURRENT = ${current} !== null`,
          detail: `Look up NodeId ${current} inside visited map.`,
          formula: `visited.has("${current}")`,
        },
      })

      const entryIndex = visited.get(current)
      if (entryIndex !== undefined) {
        const prefixLength =
          analysisMode === "detect-only" ? null : entryIndex
        const cycleLength =
          analysisMode === "complete" ? index - entryIndex : null
        const val = listState.nodes[current]!.value

        yield context.record({
          type: "linkedList.cycleEntryIdentified",
          locationKey: CYCLE_DETECTION_LOCATIONS.mapLookup,
          metricDeltas: { mapLookups: 1, comparisons: 1 },
          payload: {
            entryNodeId: current,
            entryValue: val,
            prefixLength: entryIndex,
            detail: {
              label: `Repeated NodeId ${current} found in Visited Map!`,
              detail: `Node ${current} (value ${val}) was previously stored at arrival index ${entryIndex} (prefix=${entryIndex}, cycleLength=${index - entryIndex}).`,
              formula: `visited.get("${current}") = ${entryIndex}`,
            },
          },
        })
        if (cycleLength !== null) {
          yield context.record({
            type: "linkedList.cycleLengthUpdated",
            locationKey: CYCLE_DETECTION_LOCATIONS.mapLookup,
            metricDeltas: {},
            payload: {
              currentNodeId: current,
              entryNodeId: current,
              cycleLength,
              finalized: true,
              detail: {
                label: `Cycle length lambda = ${index} - ${entryIndex} = ${cycleLength}`,
                detail: `Difference between collision step ${index} and stored entry index ${entryIndex} yields exact cycle length ${cycleLength}.`,
                formula: `lambda = ${cycleLength}`,
              },
            },
          })
        }

        const mapCyclicResult: LinkedListCycleDetectionResult = {
          operationKind: "cycle-detection",
          strategy,
          analysisMode,
          hasCycle: true,
          meetingNodeId: null, // Section 42: do not invent a Floyd meeting node for visited-map
          entryNodeId: analysisMode === "detect-only" ? current : current,
          cycleLength,
          prefixLength,
          status: "cyclic",
        }
        yield context.record({
          type: "linkedList.mutationCompleted",
          locationKey: CYCLE_DETECTION_LOCATIONS.mapLookup,
          metricDeltas: {},
          payload: {
            list: listState,
            orderedNodeIds: validation.ok ? validation.orderedIds : [],
            result: mapCyclicResult,
            detail: {
              label: `Visited Map Cycle Detected at ${current}`,
              detail: `Completed Visited Map check without fabricating a Floyd meeting node.`,
              formula: `hasCycle = true, entry = ${current}`,
            },
          },
        })
        return
      }

      const nodeVal = listState.nodes[current]!.value
      visited.set(current, index)
      yield context.record({
        type: "linkedList.visitedMapEntryAdded",
        locationKey: CYCLE_DETECTION_LOCATIONS.mapInsert,
        metricDeltas: {
          mapLookups: 1,
          mapWrites: 1,
          maxVisitedMapSize: visited.size,
          auxiliaryStorageUnits: 1,
          auxiliaryWrites: 1,
        },
        payload: {
          nodeId: current,
          value: nodeVal,
          visitIndex: index,
          mapSize: visited.size,
          detail: {
            label: `visited.set("${current}", ${index})`,
            detail: `Stored NodeId ${current} (value ${nodeVal}) at arrival index ${index} (map size ${visited.size}).`,
            formula: `map["${current}"] = ${index}`,
          },
        },
      })

      const nextStep: PointerStepReadResult = yield* readNodeNextReference(
        context,
        listState,
        current,
        CYCLE_DETECTION_LOCATIONS.mapInsert,
        "Visited-Map",
      )
      const prev = current
      current = nextStep.nextId
      index += 1

      yield* emitPointerMove(context, {
        pointerName: "CURRENT",
        pointerRole: "current",
        fromNodeId: prev,
        toNodeId: current,
        stepSize: 1,
        locationKey: CYCLE_DETECTION_LOCATIONS.mapInsert,
        extraMetrics: { completedIterations: 1 },
        detail: {
          label: `Advance CURRENT -> ${current ?? "null"}`,
          detail: `Move to ${current ?? "null"} (arrival index ${index}).`,
          formula: `index = ${index}`,
        },
      })
    }

    yield* emitNullCheck(context, {
      pointerName: "CURRENT",
      targetNodeId: null,
      locationKey: CYCLE_DETECTION_LOCATIONS.noCycle,
      detail: {
        label: "Reached null (hasCycle = false)",
        detail: `Visited ${visited.size} unique node(s) before null; no cycle exists.`,
        formula: "hasCycle = false",
      },
    })
    const mapAcyclic: LinkedListCycleDetectionResult = {
      operationKind: "cycle-detection",
      strategy,
      analysisMode,
      hasCycle: false,
      status: "acyclic",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: CYCLE_DETECTION_LOCATIONS.noCycle,
      metricDeltas: {},
      payload: {
        list: listState,
        orderedNodeIds: validation.ok ? validation.orderedIds : [],
        result: mapAcyclic,
        detail: {
          label: "Completed Visited Map -> hasCycle = false",
          detail: "Linear traversal reached null with zero repeated NodeIds.",
          formula: "hasCycle = false",
        },
      },
    })
    return
  }

  // Canonical Floyd's Tortoise & Hare strategy
  const detection = yield* runFloydCycleDetectionSteps(context, listState, {
    init: CYCLE_DETECTION_LOCATIONS.init,
    loopCheck: CYCLE_DETECTION_LOCATIONS.loopCheck,
    readFirst: CYCLE_DETECTION_LOCATIONS.readFirst,
    firstNullCheck: CYCLE_DETECTION_LOCATIONS.firstNullCheck,
    readSecond: CYCLE_DETECTION_LOCATIONS.readSecond,
    movePointers: CYCLE_DETECTION_LOCATIONS.movePointers,
    comparePointers: CYCLE_DETECTION_LOCATIONS.comparePointers,
    meetingFound: CYCLE_DETECTION_LOCATIONS.meetingFound,
    noCycle: CYCLE_DETECTION_LOCATIONS.noCycle,
  })

  if (!detection.hasCycle || !detection.meetingNodeId) {
    const linearRes: LinkedListCycleDetectionResult = {
      operationKind: "cycle-detection",
      strategy,
      analysisMode,
      hasCycle: false,
      status: "acyclic",
    }
    yield context.record({
      type: "linkedList.mutationCompleted",
      locationKey: CYCLE_DETECTION_LOCATIONS.noCycle,
      metricDeltas: {},
      payload: {
        list: listState,
        orderedNodeIds: validation.ok ? validation.orderedIds : [],
        result: linearRes,
        detail: {
          label: "Completed Floyd Detection -> No Cycle",
          detail: "List terminated cleanly at null without any identity collision.",
          formula: "hasCycle = false",
        },
      },
    })
    return
  }

  let entryNodeId: NodeId | null = null
  let prefixLength: number | null = null
  let cycleLength: number | null = null

  if (analysisMode === "detect-and-entry" || analysisMode === "complete") {
    const entryDiscovery = yield* runFloydEntryDiscoverySteps(
      context,
      listState,
      detection.meetingNodeId,
      {
        init: CYCLE_DETECTION_LOCATIONS.entryInit,
        compare: CYCLE_DETECTION_LOCATIONS.entryCompare,
        advance: CYCLE_DETECTION_LOCATIONS.entryAdvance,
        found: CYCLE_DETECTION_LOCATIONS.entryFound,
      },
    )
    entryNodeId = entryDiscovery.entryNodeId
    prefixLength = entryDiscovery.prefixLength
  }

  if (analysisMode === "complete" && entryNodeId !== null) {
    cycleLength = yield* runCycleLengthMeasurementSteps(
      context,
      listState,
      entryNodeId,
      {
        init: CYCLE_DETECTION_LOCATIONS.lengthInit,
        compare: CYCLE_DETECTION_LOCATIONS.lengthCompare,
        step: CYCLE_DETECTION_LOCATIONS.lengthStep,
        complete: CYCLE_DETECTION_LOCATIONS.lengthComplete,
      },
    )
  }

  const cyclicRes: LinkedListCycleDetectionResult = {
    operationKind: "cycle-detection",
    strategy,
    analysisMode,
    hasCycle: true,
    meetingNodeId: detection.meetingNodeId,
    entryNodeId,
    cycleLength,
    prefixLength,
    status: "cyclic",
  }

  yield context.record({
    type: "linkedList.mutationCompleted",
    locationKey:
      analysisMode === "detect-only"
        ? CYCLE_DETECTION_LOCATIONS.meetingFound
        : analysisMode === "detect-and-entry"
          ? CYCLE_DETECTION_LOCATIONS.entryFound
          : CYCLE_DETECTION_LOCATIONS.lengthComplete,
    metricDeltas: {},
    payload: {
      list: listState,
      orderedNodeIds: validation.ok ? validation.orderedIds : [],
      result: cyclicRes,
      detail: {
        label: entryNodeId
          ? `Cycle Analysis Complete (entry=${entryNodeId}, mu=${prefixLength}, lambda=${cycleLength ?? "—"})`
          : `Cycle Detected at meeting=${detection.meetingNodeId}`,
        detail: `Floyd (${analysisMode}) completed deterministically with Θ(1) workspace.`,
        formula:
          cycleLength !== null
            ? `mu = ${prefixLength}, lambda = ${cycleLength}`
            : `meeting = ${detection.meetingNodeId}`,
      },
    },
  })
}
