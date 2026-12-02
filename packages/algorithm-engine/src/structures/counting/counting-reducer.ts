import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import {
  deriveCountingKeyIntervals,
  type CountingSortState,
} from "./counting-state"

export function cloneCountingState(
  state: CountingSortState | null,
): CountingSortState | null {
  if (!state) return null
  return {
    ...state,
    input: state.input.map((item) => ({ ...item })),
    counts: [...state.counts],
    originalFrequencies: [...state.originalFrequencies],
    completedPrefixSnapshot: [...state.completedPrefixSnapshot],
    keyIntervals: state.keyIntervals.map((k) => ({ ...k })),
    output: state.output.map((slot) => (slot ? { ...slot } : null)),
    lastInvariant: state.lastInvariant ? { ...state.lastInvariant } : null,
  }
}

export function reduceCountingEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const cs = next.countingState
  if (!cs) return false

  switch (event.type) {
    case "counting.range_scan_started": {
      cs.phase = "scanning-range"
      cs.min = event.payload.initialMin
      cs.max = event.payload.initialMax
      cs.scannedRangeCount = event.payload.scannedCount
      cs.inputIndex = 0
      next.activeIndices = [0]
      next.pointers = {
        i: { name: "i", index: 0, role: "primary" },
      }
      return true
    }

    case "element.read": {
      if (cs.phase === "scanning-range") {
        cs.inputIndex = event.payload.index
        cs.scannedRangeCount = Math.max(cs.scannedRangeCount, event.payload.index + 1)
        next.pointers = {
          i: { name: "i", index: event.payload.index, role: "primary" },
        }
      }
      return false
    }

    case "counting.minimum_updated": {
      cs.min = event.payload.nextMin
      cs.inputIndex = event.payload.index
      return true
    }

    case "counting.maximum_updated": {
      cs.max = event.payload.nextMax
      cs.inputIndex = event.payload.index
      return true
    }

    case "counting.range_calculated": {
      cs.phase = "initializing-counts"
      cs.min = event.payload.min
      cs.max = event.payload.max
      cs.range = event.payload.range
      cs.distinctCount = event.payload.distinctCount
      cs.inputIndex = null
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "buffer.initialized": {
      if (event.payload.bufferId === "count") {
        cs.phase = "initializing-counts"
        cs.counts = new Array<number>(event.payload.size).fill(0)
        cs.countSemanticMode = "zeroed"
        cs.originalFrequencies = new Array<number>(event.payload.size).fill(0)
        next.currentAuxiliarySlots = cs.counts.length + cs.output.length
        next.peakAuxiliarySlots = Math.max(
          next.peakAuxiliarySlots,
          next.currentAuxiliarySlots,
        )
        return true
      }
      return false
    }

    case "counting.frequency_selected": {
      cs.phase = "counting-frequencies"
      cs.countSemanticMode = "frequencies"
      cs.inputIndex = event.payload.inputIndex
      cs.countIndex = event.payload.countIndex
      cs.previousCount = cs.counts[event.payload.countIndex] ?? 0
      cs.currentCount = cs.previousCount
      cs.lastTransferValue = event.payload.value
      cs.lastMappingNote = `${event.payload.value} - (${event.payload.min}) = ${event.payload.countIndex}`
      next.activeIndices = [event.payload.inputIndex]
      next.pointers = {
        i: { name: "i", index: event.payload.inputIndex, role: "primary" },
      }
      return true
    }

    case "counting.frequency_incremented": {
      cs.phase = "counting-frequencies"
      cs.countSemanticMode = "frequencies"
      cs.inputIndex = event.payload.inputIndex
      cs.countIndex = event.payload.countIndex
      cs.previousCount = event.payload.previousCount
      cs.currentCount = event.payload.nextCount
      cs.counts[event.payload.countIndex] = event.payload.nextCount
      cs.originalFrequencies[event.payload.countIndex] = event.payload.nextCount
      cs.processedInputCount = event.payload.processedInputCount
      cs.lastTransferValue = event.payload.value
      cs.lastMappingNote = `${event.payload.value} - (${cs.min ?? 0}) = ${event.payload.countIndex}`
      return true
    }

    case "counting.prefix_started": {
      cs.phase = "calculating-prefix-sums"
      cs.countSemanticMode = "prefix-sums"
      cs.inputIndex = null
      cs.countIndex = cs.counts.length > 0 ? 0 : null
      cs.activePrefixLeftIndex = null
      cs.activePrefixRightIndex = null
      cs.lastTransferValue = null
      cs.lastMappingNote = null
      cs.lastPrefixEquation =
        cs.counts.length > 0
          ? `C[0] = ${cs.counts[0] ?? 0} remains unchanged.`
          : null
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "counting.prefix_operands_selected": {
      cs.phase = "calculating-prefix-sums"
      cs.countSemanticMode = "prefix-sums"
      cs.activePrefixLeftIndex = event.payload.leftIndex
      cs.activePrefixRightIndex = event.payload.rightIndex
      cs.countIndex = event.payload.rightIndex
      cs.previousCount = event.payload.leftValue
      cs.currentCount = event.payload.rightValue
      cs.lastPrefixEquation = `${event.payload.leftValue} + ${event.payload.rightValue} = ${event.payload.leftValue + event.payload.rightValue}`
      return true
    }

    case "counting.prefix_updated": {
      cs.phase = "calculating-prefix-sums"
      cs.countSemanticMode = "prefix-sums"
      cs.countIndex = event.payload.index
      cs.previousCount = event.payload.previousValue
      cs.currentCount = event.payload.nextValue
      cs.counts[event.payload.index] = event.payload.nextValue
      cs.processedPrefixCount = event.payload.processedPrefixCount
      cs.lastPrefixEquation = `${event.payload.addedCumulative} + ${event.payload.previousValue} = ${event.payload.nextValue}`
      return true
    }

    case "counting.prefix_completed": {
      cs.phase = "calculating-prefix-sums"
      cs.countSemanticMode = "prefix-sums"
      cs.completedPrefixSnapshot = [...cs.counts]
      cs.activePrefixLeftIndex = null
      cs.activePrefixRightIndex = null
      cs.countIndex = null
      cs.keyIntervals =
        cs.min !== null
          ? deriveCountingKeyIntervals(
              cs.completedPrefixSnapshot,
              cs.originalFrequencies,
              cs.min,
            )
          : []
      return true
    }

    case "counting.output_allocated": {
      cs.phase = "allocating-output"
      cs.output = new Array(event.payload.size).fill(null)
      next.currentAuxiliarySlots = cs.counts.length + cs.output.length
      next.peakAuxiliarySlots = Math.max(
        next.peakAuxiliarySlots,
        next.currentAuxiliarySlots,
      )
      return true
    }

    case "counting.placement_started": {
      cs.phase = "placing-elements"
      cs.countSemanticMode = "placement-cursors"
      cs.activePrefixLeftIndex = null
      cs.activePrefixRightIndex = null
      cs.lastPrefixEquation = null
      return true
    }

    case "counting.index_mapped": {
      cs.phase = "placing-elements"
      cs.countSemanticMode = "placement-cursors"
      cs.inputIndex = event.payload.inputIndex
      cs.countIndex = event.payload.countIndex
      cs.outputIndex = null
      cs.lastTransferValue = event.payload.value
      cs.lastMappingNote = `${event.payload.value} - (${event.payload.min}) = ${event.payload.countIndex}`
      next.activeIndices = [event.payload.inputIndex]
      next.pointers = {
        i: { name: "i", index: event.payload.inputIndex, role: "primary" },
      }
      return true
    }

    case "counting.destination_calculated": {
      cs.phase = "placing-elements"
      cs.countSemanticMode = "placement-cursors"
      cs.countIndex = event.payload.countIndex
      cs.outputIndex = event.payload.outputIndex
      cs.currentCount = event.payload.cursorBefore
      cs.lastPlacementNote = `cursor ${event.payload.cursorBefore} - 1 = slot [${event.payload.outputIndex}]`
      return true
    }

    case "buffer.write":
    case "counting.element_placed": {
      cs.phase = "placing-elements"
      cs.countSemanticMode = "placement-cursors"
      const slotItem = cs.input[event.payload.inputIndex] ?? {
        id: event.payload.itemId,
        value: event.payload.value,
        initialIndex: event.payload.initialIndex,
      }
      cs.output[event.payload.outputIndex] = { ...slotItem }
      cs.outputIndex = event.payload.outputIndex
      cs.placedElementCount = event.payload.placedElementCount
      next.writingIndex = event.payload.outputIndex
      return true
    }

    case "counting.cursor_decremented": {
      cs.phase = "placing-elements"
      cs.countSemanticMode = "placement-cursors"
      cs.countIndex = event.payload.countIndex
      cs.previousCount = event.payload.previousCursor
      cs.currentCount = event.payload.nextCursor
      cs.counts[event.payload.countIndex] = event.payload.nextCursor
      return true
    }

    case "counting.invariant_checked": {
      cs.lastInvariant = { ...event.payload.report }
      return true
    }

    default:
      return false
  }
}
