import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  ArrayRotationVisualizationState,
  RotationDirection,
  RotationStrategy,
} from "./array-rotation-state"
import {
  cloneArraySlots,
  createEmptySlots,
  createOccupiedStorage,
  findDuplicateIdentityIndices,
  slotsToItems,
  slotsToNullableItems,
} from "./array-storage"

export function createInitialArrayRotationState(params: {
  values: readonly number[]
  capacity: number
  distance: number
  direction: RotationDirection
  strategy: RotationStrategy
}): ArrayRotationVisualizationState {
  const n = params.values.length
  const storage = createOccupiedStorage(params.values, params.capacity, "el")
  const originalStorage = cloneArraySlots(storage)
  const k = n > 0 ? ((params.distance % n) + n) % n : 0
  const d =
    n > 0
      ? params.direction === "left"
        ? k
        : (((n - k) % n) + n) % n
      : 0

  return {
    storage,
    output: null,
    originalStorage,
    originalValues: [...params.values],
    logicalLength: n,
    capacity: params.capacity,
    requestedDistance: params.distance,
    normalizedDistance: k,
    effectiveLeftDistance: d,
    direction: params.direction,
    strategy: params.strategy,
    phase: "INITIALIZATION",
    temporary: null,
    sourceIndex: null,
    destinationIndex: null,
    left: null,
    right: null,
    activePair: null,
    duplicateSlotIndices: [],
    activeSegment: null,
    reversalPhases: [],
    activeReversalPhaseIndex: null,
    activeCycle: null,
    cycleStart: null,
    completedCycles: [],
    cycleSequence: [],
    visitedCycleIndices: [],
    gcdState: null,
    gcdResult: null,
    completedShifts: 0,
    currentShiftNumber: null,
    finalizedIndices: [],
    lastOperationDetails: {
      phase: "INITIALIZATION",
      label: "Array storage initialized",
      formula:
        n === 0
          ? `n = 0, C = ${params.capacity}, dist = ${params.distance}`
          : `n = ${n}, dir = ${params.direction}, dist = ${params.distance} (k = ${k}, d = ${d})`,
      detail: `Ready to rotate [${params.values.join(", ")}] (${params.direction} by ${params.distance} via ${params.strategy}).`,
    },
    history: [],
    result: null,
  }
}

export function cloneArrayRotationState(
  state: ArrayRotationVisualizationState | null,
): ArrayRotationVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    storage: cloneArraySlots(state.storage),
    output: state.output ? cloneArraySlots(state.output) : null,
    originalStorage: cloneArraySlots(state.originalStorage),
    originalValues: [...state.originalValues],
    temporary: state.temporary ? { ...state.temporary } : null,
    activePair: state.activePair ? [state.activePair[0], state.activePair[1]] : null,
    duplicateSlotIndices: [...state.duplicateSlotIndices],
    activeSegment: state.activeSegment
      ? [state.activeSegment[0], state.activeSegment[1]]
      : null,
    reversalPhases: state.reversalPhases.map((p) => ({ ...p })),
    completedCycles: [...state.completedCycles],
    cycleSequence: state.cycleSequence.map((c) => ({
      ...c,
      sequence: [...c.sequence],
    })),
    visitedCycleIndices: [...state.visitedCycleIndices],
    gcdState: state.gcdState
      ? {
          ...state.gcdState,
          steps: state.gcdState.steps.map((s) => ({ ...s })),
        }
      : null,
    finalizedIndices: [...state.finalizedIndices],
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    history: state.history.map((row) => ({ ...row })),
    result: state.result
      ? {
          ...state.result,
          originalArray: [...state.result.originalArray],
          rotatedArray: [...state.result.rotatedArray],
          metrics: { ...state.result.metrics },
        }
      : null,
  }
}

function appendHistory(
  rot: ArrayRotationVisualizationState,
  stepIndex: number,
  operation: string,
  explanation: string,
): void {
  rot.history.push({
    stepIndex,
    phase: rot.phase,
    cycle:
      rot.activeCycle !== null
        ? `C${rot.activeCycle}`
        : rot.activeReversalPhaseIndex !== null
          ? `P${rot.activeReversalPhaseIndex + 1}`
          : rot.currentShiftNumber !== null
            ? `S${rot.currentShiftNumber}`
            : "—",
    source: rot.sourceIndex !== null ? String(rot.sourceIndex) : "—",
    destination: rot.destinationIndex !== null ? String(rot.destinationIndex) : "—",
    operation,
    explanation,
  })
}

function syncBaseArrayFields(
  next: UniversalVisualizationState,
  rot: ArrayRotationVisualizationState,
): void {
  next.items = slotsToItems(rot.storage, rot.logicalLength)
  next.slots = slotsToNullableItems(rot.storage)
}

export function reduceArrayRotationEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const rot = next.arrayRotationState
  if (!rot) return false

  switch (event.type) {
    case "rotation.normalized": {
      const {
        values,
        capacity,
        direction,
        strategy,
        requestedDistance,
        normalizedDistance,
        effectiveLeftDistance,
      } = event.payload
      const nextState = createInitialArrayRotationState({
        values,
        capacity,
        distance: requestedDistance,
        direction,
        strategy,
      })
      nextState.normalizedDistance = normalizedDistance
      nextState.effectiveLeftDistance = effectiveLeftDistance
      nextState.phase = "DISTANCE_NORMALIZATION"
      nextState.lastOperationDetails = {
        phase: "DISTANCE_NORMALIZATION",
        label: "Normalize rotation distance",
        formula:
          values.length === 0
            ? "n = 0 -> immediate no-op (no modulo by 0)"
            : `k = ((${requestedDistance} % ${values.length}) + ${values.length}) % ${values.length} = ${normalizedDistance}, d_left = ${effectiveLeftDistance}`,
        detail:
          values.length === 0
            ? `Empty array skips modulo normalization cleanly.`
            : `Normalized requested distance ${requestedDistance} (${direction}) to k = ${normalizedDistance} and effective left distance d = ${effectiveLeftDistance}.`,
      }
      next.arrayRotationState = nextState
      syncBaseArrayFields(next, nextState)
      appendHistory(
        nextState,
        event.stepIndex,
        "Normalize",
        nextState.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.no-op": {
      const { reason, detail } = event.payload
      rot.phase = "NO_OP"
      rot.sourceIndex = null
      rot.destinationIndex = null
      rot.temporary = null
      rot.activeSegment = null
      rot.lastOperationDetails = {
        phase: "NO_OP",
        label: `No-op rotation (${reason})`,
        formula: reason === "empty" ? "n = 0" : reason === "singleton" ? "n = 1" : "k = 0",
        detail,
      }
      appendHistory(rot, event.stepIndex, "No-op", detail)
      return true
    }

    case "rotation.shift.started": {
      const { shiftNumber, totalShifts, direction } = event.payload
      rot.phase = "SHIFT_STARTED"
      rot.currentShiftNumber = shiftNumber
      rot.sourceIndex = null
      rot.destinationIndex = null
      rot.lastOperationDetails = {
        phase: "SHIFT_STARTED",
        label: `Shift ${shiftNumber} of ${totalShifts} (${direction})`,
        formula:
          direction === "left"
            ? "temp <- A[0]; A[i] <- A[i+1]; A[n-1] <- temp"
            : "temp <- A[n-1]; A[i] <- A[i-1]; A[0] <- temp",
        detail: `Starting single-position ${direction} shift #${shiftNumber} of ${totalShifts}.`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `Shift ${shiftNumber}/${totalShifts}`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.shift.completed": {
      const { shiftNumber, totalShifts } = event.payload
      rot.phase = "SHIFT_COMPLETED"
      rot.completedShifts = shiftNumber
      rot.temporary = null
      rot.sourceIndex = null
      rot.destinationIndex = null
      rot.duplicateSlotIndices = []
      rot.lastOperationDetails = {
        phase: "SHIFT_COMPLETED",
        label: `Completed shift ${shiftNumber}/${totalShifts}`,
        detail: `Finished single-position shift #${shiftNumber}. Positions remain tentative until final shift ${totalShifts}.`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `End S${shiftNumber}`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.mapping.calculated": {
      const { destinationIndex, sourceIndex, effectiveLeftDistance, length, wrapped } =
        event.payload
      rot.phase = "INDEX_MAPPING"
      rot.destinationIndex = destinationIndex
      rot.sourceIndex = sourceIndex
      next.activeIndices = [sourceIndex]
      rot.lastOperationDetails = {
        phase: "INDEX_MAPPING",
        label: "Calculate cyclic source index",
        formula: `(${destinationIndex} + ${effectiveLeftDistance}) mod ${length} = ${sourceIndex}`,
        detail: wrapped
          ? `Output slot B[${destinationIndex}] wraps around to read A[${sourceIndex}].`
          : `Output slot B[${destinationIndex}] reads A[${sourceIndex}].`,
        sourceIndex,
        destinationIndex,
        wraparound: wrapped,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `Map (${sourceIndex}→${destinationIndex})`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.phase.started": {
      const { phaseId, phaseNumber, title, start, end } = event.payload
      rot.phase = "REVERSAL_PHASE_STARTED"
      rot.activeReversalPhaseIndex = phaseNumber - 1
      rot.activeSegment = [start, end]
      rot.left = start
      rot.right = end
      rot.activePair = start < end ? [start, end] : null
      // Child finalization is local to current reversal phase (Section 50)
      rot.finalizedIndices = []
      next.completedIndices = []
      rot.reversalPhases.push({
        phaseId,
        phaseNumber,
        title,
        start,
        end,
        startEventIndex: event.stepIndex,
        endEventIndex: null,
        swaps: 0,
        reads: 0,
        writes: 0,
        completed: false,
      })
      rot.lastOperationDetails = {
        phase: "REVERSAL_PHASE_STARTED",
        label: `Phase ${phaseNumber}/3: ${title}`,
        formula: `reverseRange(A, ${start}, ${end})`,
        detail: `Reversing inclusive segment [${start}..${end}] (${title}).`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `Phase ${phaseNumber} start`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.phase.completed": {
      const { phaseNumber, swaps, reads, writes, start, end } = event.payload
      rot.phase = "REVERSAL_PHASE_COMPLETED"
      rot.activePair = null
      rot.temporary = null
      rot.duplicateSlotIndices = []
      const targetPhase = rot.reversalPhases.find(
        (p) => p.phaseNumber === phaseNumber,
      )
      if (targetPhase) {
        targetPhase.endEventIndex = event.stepIndex
        targetPhase.swaps = swaps
        targetPhase.reads = reads
        targetPhase.writes = writes
        targetPhase.completed = true
      }
      rot.lastOperationDetails = {
        phase: "REVERSAL_PHASE_COMPLETED",
        label: `Completed phase ${phaseNumber}/3`,
        formula: `[${start}..${end}] -> ${swaps} swaps, ${reads} reads, ${writes} writes`,
        detail: `Finished reversing [${start}..${end}] (${swaps} swaps).`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `Phase ${phaseNumber} done`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "math.gcd.started": {
      const { a, b } = event.payload
      rot.phase = "GCD_INITIALIZATION"
      rot.gcdState = {
        initialA: a,
        initialB: b,
        currentA: a,
        currentB: b,
        quotient: null,
        remainder: null,
        steps: [],
        completed: false,
        result: null,
      }
      rot.lastOperationDetails = {
        phase: "GCD_INITIALIZATION",
        label: "Initialize Euclidean GCD",
        formula: `gcd(a = ${a}, b = ${b})`,
        detail: `Starting Euclidean algorithm to determine disjoint juggling cycles for (n=${a}, d=${b}).`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        "GCD init",
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "math.gcd.remainder": {
      const { step, dividend, divisor, quotient, remainder, nextA, nextB } =
        event.payload
      rot.phase = "GCD_REMAINDER"
      if (rot.gcdState) {
        rot.gcdState.steps.push({
          step,
          dividend,
          divisor,
          quotient,
          remainder,
        })
        rot.gcdState.currentA = nextA
        rot.gcdState.currentB = nextB
        rot.gcdState.quotient = quotient
        rot.gcdState.remainder = remainder
      }
      rot.lastOperationDetails = {
        phase: "GCD_REMAINDER",
        label: `Euclidean step ${step}`,
        formula: `${dividend} = ${quotient} × ${divisor} + ${remainder}`,
        detail: `Remainder ${dividend} mod ${divisor} = ${remainder}; next operands (${nextA}, ${nextB}).`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `GCD step ${step}`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "math.gcd.completed": {
      const { gcd, initialA, initialB } = event.payload
      rot.phase = "GCD_COMPLETED"
      rot.gcdResult = gcd
      if (rot.gcdState) {
        rot.gcdState.completed = true
        rot.gcdState.result = gcd
      }
      const cycleLen = gcd > 0 ? Math.floor(rot.logicalLength / gcd) : 0
      rot.lastOperationDetails = {
        phase: "GCD_COMPLETED",
        label: `GCD(${initialA}, ${initialB}) = ${gcd}`,
        formula: `cycles = ${gcd}, cycle length = ${rot.logicalLength}/${gcd} = ${cycleLen}`,
        detail: `Decomposed into ${gcd} disjoint cycle(s) of length ${cycleLen}.`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `GCD = ${gcd}`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.cycle.started": {
      const { cycleIndex, startIndex, totalCycles, cycleLength, sequence } =
        event.payload
      rot.phase = "CYCLE_STARTED"
      rot.activeCycle = cycleIndex
      rot.cycleStart = startIndex
      rot.sourceIndex = null
      rot.destinationIndex = startIndex
      if (!rot.visitedCycleIndices.includes(startIndex)) {
        rot.visitedCycleIndices.push(startIndex)
      }
      if (!rot.cycleSequence.some((c) => c.cycleIndex === cycleIndex)) {
        rot.cycleSequence.push({
          cycleIndex,
          startIndex,
          length: cycleLength,
          sequence: [...sequence],
          completed: false,
        })
      }
      rot.lastOperationDetails = {
        phase: "CYCLE_STARTED",
        label: `Start cycle ${cycleIndex} of ${totalCycles}`,
        formula: `start = ${startIndex}, length = ${cycleLength}`,
        detail: `Cycle ${cycleIndex}: ${sequence.join(" → ")}.`,
        destinationIndex: startIndex,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `Cycle ${cycleIndex} start`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.cycle.next-index": {
      const { currentIndex, nextIndex, effectiveLeftDistance, length, wrapped } =
        event.payload
      rot.phase = "CYCLE_NEXT_INDEX"
      rot.destinationIndex = currentIndex
      rot.sourceIndex = nextIndex
      if (!rot.visitedCycleIndices.includes(nextIndex)) {
        rot.visitedCycleIndices.push(nextIndex)
      }
      next.activeIndices = [currentIndex, nextIndex]
      rot.lastOperationDetails = {
        phase: "CYCLE_NEXT_INDEX",
        label: "Calculate next cycle source index",
        formula: `(${currentIndex} + ${effectiveLeftDistance}) mod ${length} = ${nextIndex}`,
        detail: wrapped
          ? `Next index wraps around to ${nextIndex}.`
          : `Next index in cycle is ${nextIndex}.`,
        sourceIndex: nextIndex,
        destinationIndex: currentIndex,
        wraparound: wrapped,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `Next=${nextIndex}`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.cycle.closure-checked": {
      const { nextIndex, startIndex, closed, currentIndex } = event.payload
      rot.phase = "CYCLE_CLOSURE_CHECK"
      rot.sourceIndex = closed ? null : nextIndex
      rot.destinationIndex = currentIndex
      rot.lastOperationDetails = {
        phase: "CYCLE_CLOSURE_CHECK",
        label: "Check cycle closure",
        formula: `next (${nextIndex}) == start (${startIndex}) ? ${closed ? "true (close)" : "false (copy)"}`,
        detail: closed
          ? `Cycle closes back at start = ${startIndex}; write captured temp into A[${currentIndex}].`
          : `next (${nextIndex}) != start (${startIndex}); shift A[${nextIndex}] -> A[${currentIndex}].`,
        sourceIndex: closed ? null : nextIndex,
        destinationIndex: currentIndex,
      }
      appendHistory(
        rot,
        event.stepIndex,
        closed ? "Close cycle" : "Continue cycle",
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.cycle.closed": {
      const { cycleIndex, startIndex, closingWriteIndex } = event.payload
      rot.phase = "CYCLE_CLOSED"
      rot.temporary = null
      rot.duplicateSlotIndices = []
      if (!rot.completedCycles.includes(cycleIndex)) {
        rot.completedCycles.push(cycleIndex)
      }
      const entry = rot.cycleSequence.find((c) => c.cycleIndex === cycleIndex)
      if (entry) entry.completed = true
      rot.sourceIndex = null
      rot.destinationIndex = closingWriteIndex
      rot.lastOperationDetails = {
        phase: "CYCLE_CLOSED",
        label: `Completed cycle ${cycleIndex}`,
        formula: `A[${closingWriteIndex}] <- temp; start = ${startIndex} closed`,
        detail: `Restored temp element into A[${closingWriteIndex}], closing cycle ${cycleIndex}.`,
        destinationIndex: closingWriteIndex,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `Cycle ${cycleIndex} closed`,
        rot.lastOperationDetails.detail,
      )
      return true
    }

    case "rotation.result": {
      const { result } = event.payload
      rot.result = {
        ...result,
        originalArray: [...result.originalArray],
        rotatedArray: [...result.rotatedArray],
        metrics: { ...result.metrics },
      }
      rot.phase = "COMPLETED"
      rot.temporary = null
      rot.duplicateSlotIndices = []
      rot.sourceIndex = null
      rot.destinationIndex = null
      rot.activePair = null
      rot.activeSegment = null
      if (result.logicalLength > 0) {
        const allIdx = Array.from(
          { length: result.logicalLength },
          (_, idx) => idx,
        )
        rot.finalizedIndices = allIdx
        next.completedIndices = allIdx
      } else {
        rot.finalizedIndices = []
        next.completedIndices = []
      }
      rot.lastOperationDetails = {
        phase: "COMPLETED",
        label:
          result.status === "no-op"
            ? "Rotation no-op completed"
            : "Array rotation completed",
        formula:
          result.status === "no-op"
            ? "0 array operations"
            : `reads=${result.metrics.reads}, writes=${result.strategy === "auxiliary-buffer" ? result.metrics.outputCopies : result.metrics.writes}, swaps=${result.metrics.swaps}`,
        detail:
          result.status === "no-op"
            ? `No-op (${result.noOpReason}); output unchanged [${result.rotatedArray.join(", ")}].`
            : `Completed ${result.direction} rotation by ${result.normalizedDistance} (${result.strategy}) -> [${result.rotatedArray.join(", ")}].`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        "Result",
        rot.lastOperationDetails.detail,
      )
      return true
    }

    default:
      return false
  }
}

export function syncArrayRotationSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  const rot = next.arrayRotationState
  if (!rot) return

  if (event.type === "memory.allocate") {
    if (event.payload.blockId === "rotation-output-buffer") {
      rot.phase = "OUTPUT_ALLOCATION"
      rot.output = createEmptySlots(rot.capacity)
      rot.lastOperationDetails = {
        phase: "OUTPUT_ALLOCATION",
        label: `Allocated auxiliary output B[${rot.capacity}]`,
        formula: `B = new Slot[${rot.capacity}]`,
        detail: `Allocated output buffer B[${rot.capacity}] while keeping input array A untouched.`,
      }
      appendHistory(
        rot,
        event.stepIndex,
        "Alloc B",
        rot.lastOperationDetails.detail,
      )
    }
  } else if (event.type === "pointer.move") {
    if (event.payload.name === "left") {
      rot.left = event.payload.index
    } else if (event.payload.name === "right") {
      rot.right = event.payload.index
    }
    if (rot.left !== null && rot.right !== null && rot.left < rot.right) {
      rot.activePair = [rot.left, rot.right]
    } else {
      rot.activePair = null
    }
  } else if (event.type === "element.read") {
    const idx = event.payload.index
    rot.sourceIndex = idx
    if (rot.strategy !== "reversal") {
      rot.phase =
        rot.temporary === null &&
        (rot.strategy === "repeated-shift" || rot.strategy === "juggling")
          ? "TEMPORARY_CAPTURE"
          : "ELEMENT_READ"
      rot.lastOperationDetails = {
        phase: rot.phase,
        label: `Read A[${idx}] = ${event.payload.value}`,
        formula: `read A[${idx}] (${event.payload.value})`,
        detail: `Read value ${event.payload.value} from slot [${idx}].`,
        sourceIndex: idx,
        destinationIndex: rot.destinationIndex,
      }
    }
    syncBaseArrayFields(next, rot)
  } else if (event.type === "variable.set" && event.payload.name === "temp") {
    const captureIdx =
      rot.strategy === "reversal"
        ? rot.left
        : rot.sourceIndex ?? rot.cycleStart ?? 0
    const slot = captureIdx !== null ? rot.storage[captureIdx] : undefined
    if (slot?.kind === "occupied") {
      rot.temporary = { ...slot.element }
    } else if (typeof event.payload.value === "number") {
      rot.temporary = {
        id: `temp-${event.stepIndex}`,
        value: event.payload.value,
        initialIndex: captureIdx ?? -1,
      }
    }
    rot.phase =
      rot.strategy === "reversal" ? "REVERSAL_SWAP" : "TEMPORARY_CAPTURE"
    appendHistory(
      rot,
      event.stepIndex,
      `temp=${event.payload.value}`,
      `Captured ${event.payload.value} into temporary register.`,
    )
  } else if (event.type === "element.write") {
    const { index, nextValue, itemId, initialIndex } = event.payload
    if (rot.strategy === "auxiliary-buffer") {
      if (!rot.output) {
        rot.output = createEmptySlots(rot.capacity)
      }
      const srcIdx = rot.sourceIndex ?? index
      const srcSlot = rot.storage[srcIdx]
      const element =
        srcSlot?.kind === "occupied"
          ? { ...srcSlot.element }
          : {
              id: itemId ?? `el-${initialIndex ?? srcIdx}`,
              value: nextValue,
              initialIndex: initialIndex ?? srcIdx,
            }
      rot.output[index] = { kind: "occupied", element }
      rot.destinationIndex = index
      if (!rot.finalizedIndices.includes(index)) {
        rot.finalizedIndices = [...rot.finalizedIndices, index].sort(
          (a, b) => a - b,
        )
      }
      next.completedIndices = [...rot.finalizedIndices]
      rot.lastOperationDetails = {
        phase: "ELEMENT_WRITE",
        label: `Write B[${index}] <- A[${srcIdx}] (${nextValue})`,
        formula: `B[${index}] ← A[${srcIdx}] (${nextValue})`,
        detail: `Copied ${element.id} (${nextValue}) into output buffer B[${index}].`,
        sourceIndex: srcIdx,
        destinationIndex: index,
      }
      appendHistory(
        rot,
        event.stepIndex,
        `B[${index}]=${nextValue}`,
        rot.lastOperationDetails.detail,
      )
      return
    }

    const fallbackElement =
      rot.temporary && rot.temporary.value === nextValue
        ? { ...rot.temporary }
        : {
            id: itemId ?? `el-${initialIndex ?? index}`,
            value: nextValue,
            initialIndex: initialIndex ?? index,
          }
    rot.storage[index] = {
      kind: "occupied",
      element: itemId
        ? {
            id: itemId,
            value: nextValue,
            initialIndex: initialIndex ?? index,
          }
        : fallbackElement,
    }
    rot.duplicateSlotIndices = findDuplicateIdentityIndices(rot.storage)
    rot.destinationIndex = index

    if (rot.strategy === "juggling") {
      if (!rot.finalizedIndices.includes(index)) {
        rot.finalizedIndices = [...rot.finalizedIndices, index].sort(
          (a, b) => a - b,
        )
      }
      next.completedIndices = [...rot.finalizedIndices]
      rot.phase =
        rot.sourceIndex === null ? "CYCLE_CLOSED" : "CYCLE_MOVEMENT"
    } else if (rot.strategy === "repeated-shift") {
      const isWrap =
        (rot.direction === "left" && index === rot.logicalLength - 1) ||
        (rot.direction === "right" && index === 0)
      rot.phase = isWrap ? "WRAPAROUND_WRITE" : "ELEMENT_WRITE"
    } else if (rot.strategy === "reversal") {
      rot.phase = "REVERSAL_SWAP"
    }

    rot.lastOperationDetails = {
      phase: rot.phase,
      label:
        rot.phase === "WRAPAROUND_WRITE"
          ? `Wraparound write A[${index}] <- temp (${nextValue})`
          : `Write A[${index}] <- ${nextValue}`,
      formula:
        rot.sourceIndex !== null && rot.sourceIndex !== index
          ? `A[${index}] ← A[${rot.sourceIndex}] (${nextValue})`
          : `A[${index}] ← temp (${nextValue})`,
      detail: `Updated slot A[${index}] with value ${nextValue}.`,
      sourceIndex: rot.sourceIndex,
      destinationIndex: index,
      wraparound: rot.phase === "WRAPAROUND_WRITE",
    }
    syncBaseArrayFields(next, rot)
    appendHistory(
      rot,
      event.stepIndex,
      `A[${index}]=${nextValue}`,
      rot.lastOperationDetails.detail,
    )
  } else if (event.type === "element.swap.completed") {
    const { leftIndex, rightIndex, leftValue, rightValue } = event.payload
    rot.temporary = null
    rot.duplicateSlotIndices = []
    rot.phase = "REVERSAL_SWAP"
    if (!rot.finalizedIndices.includes(leftIndex)) {
      rot.finalizedIndices.push(leftIndex)
    }
    if (!rot.finalizedIndices.includes(rightIndex)) {
      rot.finalizedIndices.push(rightIndex)
    }
    next.completedIndices = [...rot.finalizedIndices]
    rot.lastOperationDetails = {
      phase: "REVERSAL_SWAP",
      label: `Swapped A[${leftIndex}] ↔ A[${rightIndex}]`,
      formula: `A[${leftIndex}] ↔ A[${rightIndex}] -> (${leftValue}, ${rightValue})`,
      detail: `Completed in-place swap within segment [${rot.activeSegment?.[0] ?? 0}..${rot.activeSegment?.[1] ?? 0}].`,
      sourceIndex: leftIndex,
      destinationIndex: rightIndex,
    }
    appendHistory(
      rot,
      event.stepIndex,
      `Swap (${leftIndex},${rightIndex})`,
      rot.lastOperationDetails.detail,
    )
  } else if (event.type === "execution.completed") {
    rot.phase = "COMPLETED"
    rot.temporary = null
    rot.duplicateSlotIndices = []
    rot.activePair = null
    rot.activeSegment = null
    syncBaseArrayFields(next, rot)
  }
}
