import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  ArrayReversalVisualizationState,
  ReversalRangeMode,
  ReversalStrategy,
} from "./array-reversal-state"
import {
  cloneArraySlots,
  createEmptySlots,
  createOccupiedStorage,
  findDuplicateIdentityIndices,
  slotsToItems,
  slotsToNullableItems,
} from "./array-storage"

export function createInitialArrayReversalState(params: {
  values: readonly number[]
  capacity: number
  strategy: ReversalStrategy
  rangeMode: ReversalRangeMode
}): ArrayReversalVisualizationState {
  const n = params.values.length
  const storage = createOccupiedStorage(params.values, params.capacity, "el")
  const originalStorage = cloneArraySlots(storage)
  const start = params.rangeMode.kind === "full" ? 0 : params.rangeMode.start
  const end = params.rangeMode.kind === "full" ? n - 1 : params.rangeMode.end
  const spanLength = n === 0 || end < start ? 0 : end - start + 1
  const expectedSwaps = Math.floor(spanLength / 2)

  return {
    storage,
    originalStorage,
    outputStorage:
      params.strategy === "out-of-place"
        ? createEmptySlots(params.capacity)
        : null,
    originalValues: [...params.values],
    logicalLength: n,
    capacity: params.capacity,
    strategy: params.strategy,
    rangeMode: { ...params.rangeMode },
    rangeStart: start,
    rangeEnd: end,
    spanLength,
    phase: "INITIALIZATION",
    leftPointer: n > 0 && end >= start ? start : null,
    rightPointer: n > 0 && end >= start ? end : null,
    activeSourceIndex: null,
    activeOutputIndex: null,
    pointersCrossed: false,
    pointersMet: false,
    tempItem: null,
    swapStage: "idle",
    activePair:
      n > 0 && start < end ? [start, end] : null,
    duplicateSlotIndices: [],
    finalizedIndices: [],
    centerIndex: null,
    swapArcs: [],
    completedSwaps: 0,
    expectedSwaps,
    lastOperationDetails: {
      phase: "INITIALIZATION",
      label: "Array storage initialized",
      formula:
        n === 0
          ? `n = 0, C = ${params.capacity}`
          : `[${start}..${end}] (m = ${spanLength}, swaps = ⌊${spanLength}/2⌋ = ${expectedSwaps})`,
      detail: `Ready to execute ${params.strategy} reversal on logical array of length ${n} within capacity ${params.capacity}.`,
    },
    history: [],
    result: null,
  }
}

export function cloneArrayReversalState(
  state: ArrayReversalVisualizationState | null,
): ArrayReversalVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    storage: cloneArraySlots(state.storage),
    originalStorage: cloneArraySlots(state.originalStorage),
    outputStorage: state.outputStorage ? cloneArraySlots(state.outputStorage) : null,
    originalValues: [...state.originalValues],
    rangeMode: { ...state.rangeMode },
    tempItem: state.tempItem ? { ...state.tempItem } : null,
    activePair: state.activePair ? [state.activePair[0], state.activePair[1]] : null,
    duplicateSlotIndices: [...state.duplicateSlotIndices],
    finalizedIndices: [...state.finalizedIndices],
    swapArcs: state.swapArcs.map((arc) => ({ ...arc })),
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    history: state.history.map((row) => ({ ...row })),
    result: state.result
      ? {
          ...state.result,
          rangeMode: { ...state.result.rangeMode },
          originalArray: [...state.result.originalArray],
          reversedArray: [...state.result.reversedArray],
        }
      : null,
  }
}

function appendHistory(
  rev: ArrayReversalVisualizationState,
  stepIndex: number,
  operation: string,
  explanation: string,
): void {
  rev.history.push({
    stepIndex,
    phase: rev.phase,
    operation,
    leftPointer: rev.leftPointer !== null ? String(rev.leftPointer) : "—",
    rightPointer: rev.rightPointer !== null ? String(rev.rightPointer) : "—",
    tempValue: rev.tempItem ? String(rev.tempItem.value) : "—",
    activeRange:
      rev.leftPointer !== null &&
      rev.rightPointer !== null &&
      rev.leftPointer <= rev.rightPointer
        ? `[${rev.leftPointer}..${rev.rightPointer}]`
        : "∅",
    explanation,
  })
}

function syncBaseArrayFields(
  next: UniversalVisualizationState,
  rev: ArrayReversalVisualizationState,
): void {
  next.items = slotsToItems(rev.storage, rev.logicalLength)
  next.slots = slotsToNullableItems(rev.storage)
}

export function reduceArrayReversalEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const rev = next.arrayReversalState
  if (!rev) return false

  switch (event.type) {
    case "reversal.initialized": {
      const { values, capacity, strategy, rangeMode, start, end, expectedSwaps } =
        event.payload
      const nextState = createInitialArrayReversalState({
        values,
        capacity,
        strategy,
        rangeMode,
      })
      nextState.rangeStart = start
      nextState.rangeEnd = end
      nextState.spanLength = values.length === 0 || end < start ? 0 : end - start + 1
      nextState.expectedSwaps = expectedSwaps
      nextState.phase = "VALIDATING"
      nextState.lastOperationDetails = {
        phase: "VALIDATING",
        label: "Validated reversal bounds",
        formula:
          nextState.spanLength === 0
            ? "m = 0 -> 0 swaps"
            : `[${start}..${end}], m = ${nextState.spanLength}, ⌊m/2⌋ = ${expectedSwaps}`,
        detail: `Strategy ${strategy}; ${rangeMode.kind === "full" ? "full range" : `partial range [${start}..${end}]`}.`,
      }
      next.arrayReversalState = nextState
      syncBaseArrayFields(next, nextState)
      appendHistory(
        nextState,
        event.stepIndex,
        "Initialize",
        nextState.lastOperationDetails.detail,
      )
      return true
    }

    case "condition.evaluated": {
      const { left, right, holds, kind } = event.payload
      rev.phase = "CONDITION_CHECK"
      rev.leftPointer = left
      rev.rightPointer = right
      rev.pointersMet = left === right && rev.logicalLength > 0
      rev.pointersCrossed = left > right
      rev.activePair = holds && left < right ? [left, right] : null
      next.activeIndices = holds && left < right ? [left, right] : []

      const formula =
        kind === "base-case-ge"
          ? `${left} >= ${right} ? ${holds ? "false (swap & recurse)" : "true (base case)"}`
          : `${left} < ${right} ? ${holds ? "true" : "false"}`

      rev.lastOperationDetails = {
        phase: "CONDITION_CHECK",
        label:
          kind === "base-case-ge"
            ? "Evaluate recursion base case"
            : "Evaluate loop condition left < right",
        formula,
        detail: holds
          ? `Condition passes (${left} < ${right}); schedule swap for A[${left}] and A[${right}].`
          : rev.pointersMet
            ? `Pointers met at center index ${left} (${left} == ${right}); no self-swap needed.`
            : `Pointers crossed (${left} > ${right}); active subrange exhausted.`,
        leftIndex: left,
        rightIndex: right,
      }
      appendHistory(
        rev,
        event.stepIndex,
        holds ? "Check true" : "Check false",
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "element.swap.completed": {
      const { leftIndex, rightIndex, leftValue, rightValue, swapNumber, totalSwaps } =
        event.payload
      rev.phase = "SWAP_COMPLETED"
      rev.tempItem = null
      rev.duplicateSlotIndices = []
      rev.swapStage = "completed"
      rev.completedSwaps = swapNumber
      rev.activePair = [leftIndex, rightIndex]
      rev.swapArcs.push({
        left: leftIndex,
        right: rightIndex,
        leftValue,
        rightValue,
        completedAtStep: event.stepIndex,
      })
      rev.lastOperationDetails = {
        phase: "SWAP_COMPLETED",
        label: `Swap ${swapNumber}/${totalSwaps} completed`,
        formula: `A[${leftIndex}] ↔ A[${rightIndex}]`,
        detail: `Exchanged positions ${leftIndex} and ${rightIndex}: values are now (${leftValue}, ${rightValue}).`,
        leftIndex,
        rightIndex,
      }
      next.activeIndices = [leftIndex, rightIndex]
      appendHistory(
        rev,
        event.stepIndex,
        `Swap ${swapNumber}/${totalSwaps}`,
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "range.finalized": {
      const { leftIndex, rightIndex, finalizedIndices } = event.payload
      rev.finalizedIndices = [...finalizedIndices]
      next.completedIndices = [...finalizedIndices]
      rev.lastOperationDetails = {
        phase: rev.phase,
        label: "Symmetric outer pair finalized",
        formula: `Finalized {${leftIndex}, ${rightIndex}}`,
        detail: `Elements at indices ${leftIndex} and ${rightIndex} are now in their final reversed positions.`,
        leftIndex,
        rightIndex,
      }
      return true
    }

    case "reversal.center.finalized": {
      const { centerIndex, value } = event.payload
      rev.phase = "CENTER_FINALIZED"
      rev.centerIndex = centerIndex
      rev.activePair = null
      if (!rev.finalizedIndices.includes(centerIndex)) {
        rev.finalizedIndices = [...rev.finalizedIndices, centerIndex].sort(
          (a, b) => a - b,
        )
      }
      next.completedIndices = [...rev.finalizedIndices]
      next.activeIndices = [centerIndex]
      rev.lastOperationDetails = {
        phase: "CENTER_FINALIZED",
        label: "Odd-length center element finalized",
        formula: `A[${centerIndex}] = ${value} stays fixed`,
        detail: `Middle index ${centerIndex} maps symmetrically onto itself; 0 swaps executed.`,
        leftIndex: centerIndex,
        rightIndex: centerIndex,
      }
      appendHistory(
        rev,
        event.stepIndex,
        "Center fixed",
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "function.call": {
      const { left, right, depth } = event.payload
      rev.phase = "RECURSIVE_ENTER"
      rev.leftPointer = left
      rev.rightPointer = right
      rev.activePair = left < right ? [left, right] : null
      rev.lastOperationDetails = {
        phase: "RECURSIVE_ENTER",
        label: `Enter call frame depth ${depth}`,
        formula: `reverseRange(${left}, ${right})`,
        detail: `Pushed stack frame reverseRange(left=${left}, right=${right}) at depth ${depth}.`,
        leftIndex: left,
        rightIndex: right,
      }
      appendHistory(
        rev,
        event.stepIndex,
        `Call(${left},${right})`,
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "function.base-case": {
      const { left, right, depth, reason } = event.payload
      rev.phase = "RECURSIVE_BASE_CASE"
      rev.leftPointer = left
      rev.rightPointer = right
      rev.pointersMet = left === right && rev.logicalLength > 0
      rev.pointersCrossed = left > right
      rev.activePair = null
      rev.lastOperationDetails = {
        phase: "RECURSIVE_BASE_CASE",
        label: `Base case reached at depth ${depth}`,
        formula: `left (${left}) >= right (${right})`,
        detail: reason,
        leftIndex: left,
        rightIndex: right,
      }
      appendHistory(
        rev,
        event.stepIndex,
        `Base(${left},${right})`,
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "reversal.output.allocated": {
      const { capacity, logicalLength } = event.payload
      rev.phase = "OUTPUT_ALLOCATED"
      rev.outputStorage = createEmptySlots(capacity)
      rev.leftPointer = null
      rev.rightPointer = null
      rev.activePair = null
      rev.lastOperationDetails = {
        phase: "OUTPUT_ALLOCATED",
        label: "Allocated auxiliary output buffer B",
        formula: `B = new Slot[${capacity}] (n = ${logicalLength})`,
        detail: `Allocated auxiliary output storage B of capacity ${capacity} while keeping input A intact.`,
      }
      appendHistory(
        rev,
        event.stepIndex,
        "Alloc B",
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "reversal.source.mapped": {
      const { outputIndex, sourceIndex, inRange, start, end } = event.payload
      rev.phase = "OUTPUT_MAPPING"
      rev.activeOutputIndex = outputIndex
      rev.activeSourceIndex = sourceIndex
      rev.leftPointer = inRange ? outputIndex : null
      rev.rightPointer = inRange ? sourceIndex : null
      next.activeIndices = [sourceIndex]
      rev.lastOperationDetails = {
        phase: "OUTPUT_MAPPING",
        label: "Map output position to source index",
        formula: inRange
          ? `src = ${start} + ${end} - ${outputIndex} = ${sourceIndex}`
          : `src = ${outputIndex} (outside [${start}..${end}])`,
        detail: inRange
          ? `Output slot B[${outputIndex}] reads reflected element A[${sourceIndex}].`
          : `Index ${outputIndex} is outside partial range [${start}..${end}]; preserve A[${sourceIndex}].`,
        sourceIndex,
        targetIndex: outputIndex,
      }
      appendHistory(
        rev,
        event.stepIndex,
        `Map B[${outputIndex}]←A[${sourceIndex}]`,
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "reversal.output.written": {
      const { outputIndex, sourceIndex, element, value } = event.payload
      rev.phase = "OUTPUT_WRITING"
      if (!rev.outputStorage) {
        rev.outputStorage = createEmptySlots(rev.capacity)
      }
      rev.outputStorage[outputIndex] = {
        kind: "occupied",
        element: { ...element },
      }
      rev.activeOutputIndex = outputIndex
      rev.activeSourceIndex = sourceIndex
      if (!rev.finalizedIndices.includes(outputIndex)) {
        rev.finalizedIndices = [...rev.finalizedIndices, outputIndex].sort(
          (a, b) => a - b,
        )
      }
      next.completedIndices = [...rev.finalizedIndices]
      rev.lastOperationDetails = {
        phase: "OUTPUT_WRITING",
        label: `Write B[${outputIndex}] <- ${value}`,
        formula: `B[${outputIndex}] ← A[${sourceIndex}] (${value})`,
        detail: `Copied element identity ${element.id} (${value}) from A[${sourceIndex}] into B[${outputIndex}].`,
        sourceIndex,
        targetIndex: outputIndex,
        writeIndex: outputIndex,
        readIndex: sourceIndex,
      }
      appendHistory(
        rev,
        event.stepIndex,
        `Write B[${outputIndex}]=${value}`,
        rev.lastOperationDetails.detail,
      )
      return true
    }

    case "reversal.result": {
      const { result } = event.payload
      rev.result = {
        ...result,
        rangeMode: { ...result.rangeMode },
        originalArray: [...result.originalArray],
        reversedArray: [...result.reversedArray],
      }
      rev.phase = "COMPLETED"
      rev.activePair = null
      rev.activeSourceIndex = null
      rev.activeOutputIndex = null
      rev.tempItem = null
      rev.duplicateSlotIndices = []
      const rangeDone: number[] = []
      if (result.logicalLength > 0 && result.end >= result.start) {
        for (let i = result.start; i <= result.end; i++) {
          rangeDone.push(i)
        }
      }
      rev.finalizedIndices = rangeDone
      next.completedIndices = [...rangeDone]
      rev.lastOperationDetails = {
        phase: "COMPLETED",
        label: "Reversal completed",
        formula: `swaps = ${result.swaps}, reads = ${result.reads}, writes = ${result.writes}, auxWrites = ${result.auxiliaryWrites}`,
        detail: `Result: [${result.reversedArray.join(", ")}] via ${result.strategy} reversal.`,
      }
      appendHistory(
        rev,
        event.stepIndex,
        "Result",
        rev.lastOperationDetails.detail,
      )
      return true
    }

    default:
      return false
  }
}

export function syncArrayReversalSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  const rev = next.arrayReversalState
  if (!rev) return

  if (event.type === "pointer.move") {
    if (event.payload.name === "left") {
      const prevLeft = rev.leftPointer
      rev.leftPointer = event.payload.index
      if (prevLeft !== null && prevLeft !== event.payload.index) {
        rev.phase = "ADVANCING_POINTERS"
      }
    } else if (event.payload.name === "right") {
      const prevRight = rev.rightPointer
      rev.rightPointer = event.payload.index
      if (prevRight !== null && prevRight !== event.payload.index) {
        rev.phase = "ADVANCING_POINTERS"
      }
    }
    if (rev.leftPointer !== null && rev.rightPointer !== null) {
      rev.pointersMet =
        rev.leftPointer === rev.rightPointer && rev.logicalLength > 0
      rev.pointersCrossed = rev.leftPointer > rev.rightPointer
      if (rev.leftPointer < rev.rightPointer) {
        rev.activePair = [rev.leftPointer, rev.rightPointer]
      } else {
        rev.activePair = null
      }
      if (rev.phase === "ADVANCING_POINTERS") {
        rev.lastOperationDetails = {
          phase: "ADVANCING_POINTERS",
          label: "Move inward pointers",
          formula: `left = ${rev.leftPointer}, right = ${rev.rightPointer}`,
          detail:
            rev.leftPointer < rev.rightPointer
              ? `Pointers moved inward to (${rev.leftPointer}, ${rev.rightPointer}).`
              : rev.pointersMet
                ? `Pointers met at center index ${rev.leftPointer}.`
                : `Pointers crossed (${rev.leftPointer} > ${rev.rightPointer}).`,
          leftIndex: rev.leftPointer,
          rightIndex: rev.rightPointer,
        }
      }
    }
  } else if (event.type === "element.read") {
    const idx = event.payload.index
    const slot = rev.storage[idx]
    if (rev.strategy !== "out-of-place") {
      if (idx === rev.leftPointer) {
        rev.phase = "SWAP_CAPTURE_TEMP"
        rev.swapStage = "captured-temp"
        rev.lastOperationDetails = {
          phase: "SWAP_CAPTURE_TEMP",
          label: `Read left slot A[${idx}]`,
          formula: `temp ← A[${idx}] (${event.payload.value})`,
          detail: `Reading A[${idx}] = ${event.payload.value} before writing A[${idx}] <- A[${rev.rightPointer ?? "?"}].`,
          leftIndex: rev.leftPointer,
          rightIndex: rev.rightPointer,
          readIndex: idx,
        }
      } else if (idx === rev.rightPointer) {
        rev.phase = "SWAP_READ_RIGHT"
        rev.swapStage = "read-right"
        rev.lastOperationDetails = {
          phase: "SWAP_READ_RIGHT",
          label: `Read right slot A[${idx}]`,
          formula: `read A[${idx}] = ${event.payload.value}`,
          detail: `Reading A[${idx}] = ${event.payload.value} to overwrite A[${rev.leftPointer ?? "?"}].`,
          leftIndex: rev.leftPointer,
          rightIndex: rev.rightPointer,
          readIndex: idx,
          tempValue: rev.tempItem?.value ?? null,
        }
      }
    } else if (slot?.kind === "occupied") {
      rev.activeSourceIndex = idx
    }
    syncBaseArrayFields(next, rev)
  } else if (event.type === "variable.set" && event.payload.name === "temp") {
    const leftIdx = rev.leftPointer
    const slot = leftIdx !== null ? rev.storage[leftIdx] : undefined
    if (slot?.kind === "occupied") {
      rev.tempItem = { ...slot.element }
    } else if (typeof event.payload.value === "number") {
      rev.tempItem = {
        id: `temp-${event.stepIndex}`,
        value: event.payload.value,
        initialIndex: leftIdx ?? -1,
      }
    }
    rev.phase = "SWAP_CAPTURE_TEMP"
    rev.swapStage = "captured-temp"
    appendHistory(
      rev,
      event.stepIndex,
      `temp=${event.payload.value}`,
      `Captured ${event.payload.value} into temporary register.`,
    )
  } else if (event.type === "element.write") {
    const { index, nextValue, itemId, initialIndex } = event.payload
    const fallbackElement =
      rev.tempItem && rev.tempItem.value === nextValue
        ? { ...rev.tempItem }
        : {
            id: itemId ?? `el-${initialIndex ?? index}`,
            value: nextValue,
            initialIndex: initialIndex ?? index,
          }
    rev.storage[index] = {
      kind: "occupied",
      element: itemId
        ? {
            id: itemId,
            value: nextValue,
            initialIndex: initialIndex ?? index,
          }
        : fallbackElement,
    }
    rev.duplicateSlotIndices = findDuplicateIdentityIndices(rev.storage)
    const isLeftWrite = index === rev.leftPointer
    rev.phase = isLeftWrite ? "SWAP_WRITE_LEFT" : "SWAP_WRITE_RIGHT"
    rev.swapStage = isLeftWrite ? "wrote-left" : "wrote-right"
    rev.lastOperationDetails = {
      phase: rev.phase,
      label: isLeftWrite
        ? `Write left slot A[${index}]`
        : `Write right slot A[${index}]`,
      formula: isLeftWrite
        ? `A[${index}] ← A[${rev.rightPointer ?? "?"}] (${nextValue})`
        : `A[${index}] ← temp (${nextValue})`,
      detail: isLeftWrite
        ? `A[${index}] receives ${nextValue}; A[${rev.rightPointer ?? "?"}] holds a temporary duplicate reference until A[${rev.rightPointer ?? "?"}] <- temp.`
        : `Restores captured temp value ${nextValue} into A[${index}].`,
      leftIndex: rev.leftPointer,
      rightIndex: rev.rightPointer,
      writeIndex: index,
      tempValue: rev.tempItem?.value ?? null,
    }
    syncBaseArrayFields(next, rev)
    appendHistory(
      rev,
      event.stepIndex,
      `A[${index}]=${nextValue}`,
      rev.lastOperationDetails.detail,
    )
  } else if (event.type === "recursion.returned") {
    rev.phase = "RECURSIVE_RETURN"
  } else if (event.type === "execution.completed") {
    rev.phase = "COMPLETED"
    rev.activePair = null
    rev.tempItem = null
    rev.duplicateSlotIndices = []
    syncBaseArrayFields(next, rev)
  }
}
