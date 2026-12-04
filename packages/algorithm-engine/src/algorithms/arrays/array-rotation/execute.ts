import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { RotationResult } from "../../../structures/arrays/array-rotation-state"
import {
  createOccupiedStorage,
  slotsToLogicalArray,
  type ArraySlot,
} from "../../../structures/arrays/array-storage"
import { runAuxiliaryBufferRotation } from "./auxiliary-buffer"
import { runJugglingRotation } from "./juggling"
import { normalizeRotationParameters } from "./normalization"
import { runRepeatedShiftRotation } from "./repeated-shift"
import { runThreeReversalRotation } from "./reversal"
import {
  ARRAY_ROTATION_INPUT_LIMITS,
  arrayRotationInputSchema,
  normalizeRotationDirection,
  normalizeRotationStrategy,
  type ArrayRotationInput,
} from "./schema"

export function* executeArrayRotation(
  rawInput: ArrayRotationInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const explicitVariant =
    variant && variant !== "default" && variant !== "reversal"
      ? normalizeRotationStrategy(variant)
      : undefined

  const parsed = arrayRotationInputSchema.parse({
    ...rawInput,
    strategy:
      explicitVariant ??
      normalizeRotationStrategy(rawInput?.strategy ?? variant),
    direction: normalizeRotationDirection(rawInput?.direction),
  })

  const values = [...parsed.values]
  const n = values.length
  const capacity =
    parsed.capacity ?? Math.max(n, ARRAY_ROTATION_INPUT_LIMITS.defaultCapacity)
  const direction = parsed.direction
  const strategy = parsed.strategy
  const requestedDistance = parsed.distance

  const norm = normalizeRotationParameters({
    length: n,
    distance: requestedDistance,
    direction,
  })

  yield context.record({
    type: "execution.started",
    locationKey: "validate.input",
    payload: {
      inputSummary: `[${values.join(", ")}] | cap=${capacity} | ${direction} ${requestedDistance} (k=${norm.normalizedDistance}, d=${norm.effectiveLeftDistance}) | ${strategy}`,
      elementCount: n,
    },
    explanation: {
      key: "execution.started",
      summary: `Validated array rotation (${direction} by ${requestedDistance} -> k=${norm.normalizedDistance}, ${strategy}).`,
    },
  })

  yield context.record({
    type: "rotation.normalized",
    locationKey: "normalize.distance",
    metricDeltas: { peakStorageSlots: capacity },
    payload: {
      values: [...values],
      length: n,
      capacity,
      direction,
      strategy,
      requestedDistance,
      normalizedDistance: norm.normalizedDistance,
      effectiveLeftDistance: norm.effectiveLeftDistance,
    },
  })

  const inputSlots: ArraySlot[] = createOccupiedStorage(values, capacity, "el")

  if (norm.isNoOp) {
    const reasonDetail =
      norm.noOpReason === "empty"
        ? "Empty array skips modulo normalization and returns [] with 0 operations."
        : norm.noOpReason === "singleton"
          ? "Singleton array is invariant under all rotations (0 operations)."
          : `Normalized distance k = 0 (${requestedDistance} mod ${n} = 0): ${strategy === "auxiliary-buffer" ? "reuses unchanged input without allocating buffer B." : "array already matches target order (0 operations)."}`

    yield context.record({
      type: "rotation.no-op",
      locationKey: "check.no-op",
      payload: {
        reason: norm.noOpReason ?? "zero-distance",
        detail: reasonDetail,
      },
    })

    const noOpResult: RotationResult = {
      status: "no-op",
      noOpReason: norm.noOpReason,
      originalArray: [...values],
      rotatedArray: [...values],
      direction,
      requestedDistance,
      normalizedDistance: 0,
      effectiveLeftDistance: 0,
      strategy,
      logicalLength: n,
      originalCapacity: capacity,
      finalCapacity: capacity,
      mutatesInput: false,
      gcd: null,
      cyclesCount: null,
      cycleLength: null,
      reversalPhases: 0,
      metrics: {
        reads: 0,
        writes: 0,
        swaps: 0,
        tempAssignments: 0,
        completedShifts: 0,
        internalMovements: 0,
        wraparoundWrites: 0,
        outputCopies: 0,
        outputAllocations: 0,
        outputCapacity: 0,
        indexMappings: 0,
        moduloEvaluations: 0,
        reversalPhases: 0,
        pointerUpdates: 0,
        reversalConditionEvaluations: 0,
        gcdRemainderOperations: 0,
        completedCycles: 0,
        cycleNextCalculations: 0,
        cycleClosureChecks: 0,
        finalizedElements: n,
      },
    }

    yield context.record({
      type: "rotation.result",
      locationKey: "return.result",
      payload: { result: noOpResult },
    })
    yield context.record({
      type: "execution.completed",
      locationKey: "return.result",
      payload: {
        summary: reasonDetail,
        completedIndices: Array.from({ length: n }, (_, idx) => idx),
      },
    })
    return
  }

  let rotatedArray: number[] = [...values]
  let reads = 0
  let writes = 0
  let swaps = 0
  let tempAssignments = 0
  let completedShifts = 0
  let internalMovements = 0
  let wraparoundWrites = 0
  let outputCopies = 0
  let outputAllocations = 0
  let outputCapacity = 0
  let indexMappings = 0
  let moduloEvaluations = 0
  let reversalPhases = 0
  let pointerUpdates = 0
  let reversalConditionEvaluations = 0
  let gcdRemainderOperations = 0
  let completedCycles = 0
  let cycleNextCalculations = 0
  let cycleClosureChecks = 0
  let gcd: number | null = null
  let cyclesCount: number | null = null
  let cycleLength: number | null = null

  if (strategy === "repeated-shift") {
    const out = yield* runRepeatedShiftRotation({
      slots: inputSlots,
      logicalLength: n,
      normalizedDistance: norm.normalizedDistance,
      direction,
      context,
    })
    rotatedArray = slotsToLogicalArray(inputSlots, n)
    reads = out.reads
    writes = out.writes
    tempAssignments = out.tempAssignments
    completedShifts = out.completedShifts
    internalMovements = out.internalMovements
    wraparoundWrites = out.wraparoundWrites
  } else if (strategy === "auxiliary-buffer") {
    const out = yield* runAuxiliaryBufferRotation({
      inputSlots,
      logicalLength: n,
      capacity,
      effectiveLeftDistance: norm.effectiveLeftDistance,
      context,
    })
    rotatedArray = slotsToLogicalArray(out.outputSlots, n)
    reads = out.reads
    outputCopies = out.outputCopies
    outputAllocations = out.outputAllocations
    outputCapacity = out.outputCapacity
    indexMappings = out.indexMappings
    moduloEvaluations = out.moduloEvaluations
  } else if (strategy === "reversal") {
    const out = yield* runThreeReversalRotation({
      slots: inputSlots,
      logicalLength: n,
      normalizedDistance: norm.normalizedDistance,
      direction,
      context,
    })
    rotatedArray = slotsToLogicalArray(inputSlots, n)
    reads = out.reads
    writes = out.writes
    swaps = out.swaps
    tempAssignments = out.tempAssignments
    reversalPhases = out.reversalPhases
    pointerUpdates = out.pointerUpdates
    reversalConditionEvaluations = out.reversalConditionEvaluations
  } else {
    const out = yield* runJugglingRotation({
      slots: inputSlots,
      logicalLength: n,
      effectiveLeftDistance: norm.effectiveLeftDistance,
      context,
    })
    rotatedArray = slotsToLogicalArray(inputSlots, n)
    reads = out.reads
    writes = out.writes
    tempAssignments = out.tempAssignments
    internalMovements = out.internalMovements
    gcd = out.gcd
    cyclesCount = out.cyclesCount
    cycleLength = out.cycleLength
    gcdRemainderOperations = out.gcdRemainderOperations
    completedCycles = out.completedCycles
    cycleNextCalculations = out.cycleNextCalculations
    cycleClosureChecks = out.cycleClosureChecks
    moduloEvaluations = out.cycleNextCalculations
  }

  const result: RotationResult = {
    status: "rotated",
    originalArray: [...values],
    rotatedArray,
    direction,
    requestedDistance,
    normalizedDistance: norm.normalizedDistance,
    effectiveLeftDistance: norm.effectiveLeftDistance,
    strategy,
    logicalLength: n,
    originalCapacity: capacity,
    finalCapacity: capacity,
    mutatesInput: strategy !== "auxiliary-buffer",
    gcd,
    cyclesCount,
    cycleLength,
    reversalPhases,
    metrics: {
      reads,
      writes,
      swaps,
      tempAssignments,
      completedShifts,
      internalMovements,
      wraparoundWrites,
      outputCopies,
      outputAllocations,
      outputCapacity,
      indexMappings,
      moduloEvaluations,
      reversalPhases,
      pointerUpdates,
      reversalConditionEvaluations,
      gcdRemainderOperations,
      completedCycles,
      cycleNextCalculations,
      cycleClosureChecks,
      finalizedElements: n,
    },
  }

  yield context.record({
    type: "rotation.result",
    locationKey: "return.result",
    payload: { result },
  })
  yield context.record({
    type: "execution.completed",
    locationKey: "return.result",
    payload: {
      summary: `Completed ${direction} rotation by ${norm.normalizedDistance} (${strategy}) -> [${rotatedArray.join(", ")}].`,
      completedIndices: Array.from({ length: n }, (_, idx) => idx),
    },
  })
}
