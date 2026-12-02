import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import {
  accumulatePrefixSlot,
  decrementPlacementCursor,
  incrementCountBucket,
  initializeCountBuffer,
} from "../counting/counting-state"
import {
  createEmptyRadixBuckets,
  describeDigitPosition,
  formatDigitSymbol,
  formatValueInBase,
  verifyRadixPassInvariant,
  type RadixSortState,
} from "./radix-state"

export function cloneRadixState(
  state: RadixSortState | null,
): RadixSortState | null {
  if (!state) return null
  return {
    ...state,
    working: state.working.map((item) => ({ ...item })),
    output: state.output.map((slot) => (slot ? { ...slot } : null)),
    counts: [...state.counts],
    originalFrequencies: [...state.originalFrequencies],
    completedPrefixSnapshot: [...state.completedPrefixSnapshot],
    buckets: state.buckets.map((bucket) => ({
      ...bucket,
      items: bucket.items.map((entry) => ({ ...entry })),
    })),
    completedPasses: state.completedPasses.map((snap) => ({
      ...snap,
      bucketFrequencies: [...snap.bucketFrequencies],
      items: snap.items.map((item) => ({ ...item })),
    })),
    lastInvariant: state.lastInvariant ? { ...state.lastInvariant } : null,
  }
}

export function reduceRadixEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const rs = next.radixState
  if (!rs) return false

  switch (event.type) {
    case "radix.max_scan_started": {
      rs.phase = "scanning-maximum"
      rs.maxValue = event.payload.initialMax
      rs.scannedMaxCount = event.payload.scannedCount
      rs.workingIndex = 0
      next.activeIndices = [0]
      next.pointers = {
        i: { name: "i", index: 0, role: "primary" },
      }
      return true
    }

    case "radix.maximum_updated": {
      rs.phase = "scanning-maximum"
      rs.maxValue = event.payload.nextMax
      rs.workingIndex = event.payload.index
      rs.scannedMaxCount = Math.max(rs.scannedMaxCount, event.payload.index + 1)
      next.activeIndices = [event.payload.index]
      next.pointers = {
        i: { name: "i", index: event.payload.index, role: "primary" },
      }
      return true
    }

    case "radix.digit_count_determined": {
      rs.maxValue = event.payload.maxValue
      rs.totalPasses = event.payload.totalPasses
      rs.scannedMaxCount = rs.working.length
      rs.workingIndex = null
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "radix.pass_started": {
      rs.phase = "pass-started"
      rs.passIndex = event.payload.passIndex
      rs.activeDigitPosition = event.payload.digitPosition
      rs.exponent = event.payload.exponent
      rs.digitLabel = describeDigitPosition(event.payload.digitPosition, rs.base)
      rs.output = new Array(rs.working.length).fill(null)
      rs.buckets = createEmptyRadixBuckets(rs.base)
      rs.workingIndex = null
      rs.countIndex = null
      rs.outputIndex = null
      rs.activeExtractedValue = null
      rs.activeExtractedDigit = null
      rs.activeExtractionEquation = null
      rs.activePrefixRightIndex = null
      rs.activePrefixLeftIndex = null
      rs.lastPrefixEquation = null
      rs.lastPlacementNote = null
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "buffer.initialized": {
      if (event.payload.bufferId === "count") {
        rs.phase = "initializing-counts"
        rs.counts = initializeCountBuffer(event.payload.size)
        rs.originalFrequencies = initializeCountBuffer(event.payload.size)
        rs.completedPrefixSnapshot = []
        rs.countSemanticMode = "zeroed"
        next.currentAuxiliarySlots = rs.working.length + rs.output.length + rs.counts.length
        next.peakAuxiliarySlots = Math.max(
          next.peakAuxiliarySlots,
          next.currentAuxiliarySlots,
        )
        return true
      }
      return false
    }

    case "radix.digit_extracted": {
      rs.workingIndex = event.payload.index
      rs.countIndex = event.payload.digit
      rs.activeExtractedValue = event.payload.value
      rs.activeExtractedDigit = event.payload.digit
      rs.activeExtractionEquation = `floor(${event.payload.value} / ${event.payload.exponent}) % ${rs.base} = ${formatDigitSymbol(event.payload.digit)}`
      next.activeIndices = [event.payload.index]
      next.pointers = {
        i: { name: "i", index: event.payload.index, role: "primary" },
      }
      return true
    }

    case "radix.bucket_incremented": {
      rs.phase = "counting-frequencies"
      rs.countSemanticMode = "frequencies"
      const digit = event.payload.digit
      const res = incrementCountBucket(rs.counts, digit)
      rs.originalFrequencies[digit] = res.nextCount
      rs.countIndex = digit
      rs.workingIndex = event.payload.index

      const item = rs.working[event.payload.index]
      const bucket = rs.buckets[digit]
      if (item && bucket) {
        bucket.items.push({
          id: item.id,
          value: item.value,
          initialIndex: item.initialIndex,
          baseRepresentation: formatValueInBase(
            item.value,
            rs.base,
            Math.max(1, rs.totalPasses),
          ),
        })
      }
      return true
    }

    case "counting.prefix_added": {
      rs.phase = "calculating-prefix-sums"
      rs.countSemanticMode = "prefix-sums"
      const res = accumulatePrefixSlot(rs.counts, event.payload.rightIndex)
      rs.activePrefixRightIndex = event.payload.rightIndex
      rs.activePrefixLeftIndex = res.leftIndex
      rs.countIndex = event.payload.rightIndex
      rs.lastPrefixEquation = `count[${event.payload.rightIndex}] (${res.previousRightCount}) + count[${res.leftIndex}] (${res.leftCount}) = ${res.nextRightCount}`
      if (event.payload.rightIndex === rs.counts.length - 1) {
        rs.completedPrefixSnapshot = [...rs.counts]
      }
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "radix.output_placed": {
      rs.phase = "placing-elements"
      rs.countSemanticMode = "placement-cursors"
      const { workingIndex, digit, outputIndex, remainingCursor } = event.payload
      if (rs.completedPrefixSnapshot.length === 0) {
        rs.completedPrefixSnapshot = [...rs.counts]
      }
      rs.workingIndex = workingIndex
      rs.countIndex = digit
      rs.outputIndex = outputIndex
      decrementPlacementCursor(rs.counts, digit)
      rs.counts[digit] = remainingCursor
      const item = rs.working[workingIndex]
      if (item) {
        rs.output[outputIndex] = { ...item }
        rs.lastPlacementNote = `Placed ${item.value}#${item.initialIndex} (digit ${formatDigitSymbol(digit)}) at output[${outputIndex}]; cursor -> ${remainingCursor}`
      }
      next.activeIndices = [workingIndex]
      next.pointers = {
        i: { name: "i", index: workingIndex, role: "primary" },
      }
      return true
    }

    case "radix.buffers_swapped": {
      rs.phase = "swapping-buffers"
      const nextWorking = rs.output.map((slot, index) =>
        slot ? { ...slot } : { ...rs.working[index]! },
      )
      const invariant = verifyRadixPassInvariant(
        rs.working,
        nextWorking,
        rs.exponent,
        rs.base,
      )
      rs.lastInvariant = invariant
      rs.working = nextWorking
      rs.output = new Array(nextWorking.length).fill(null)
      rs.bufferRoleFlipped = !rs.bufferRoleFlipped
      rs.bufferExchangeCount += 1
      rs.workingIndex = null
      rs.countIndex = null
      rs.outputIndex = null
      next.items = nextWorking.map((item) => ({ ...item }))
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "radix.pass_completed": {
      rs.phase = "pass-completed"
      const completedSnap = {
        passIndex: event.payload.passIndex,
        digitPosition: event.payload.digitPosition,
        exponent: event.payload.exponent,
        digitLabel: describeDigitPosition(event.payload.digitPosition, rs.base),
        bucketFrequencies: [...rs.originalFrequencies],
        items: rs.working.map((item) => ({ ...item })),
        invariantValid: rs.lastInvariant ? rs.lastInvariant.valid : true,
      }
      const existingIdx = rs.completedPasses.findIndex(
        (p) => p.passIndex === completedSnap.passIndex,
      )
      if (existingIdx >= 0) {
        rs.completedPasses[existingIdx] = completedSnap
      } else {
        rs.completedPasses.push(completedSnap)
      }
      return true
    }

    case "element.read": {
      if (rs.phase === "scanning-maximum") {
        rs.workingIndex = event.payload.index
        rs.scannedMaxCount = Math.max(rs.scannedMaxCount, event.payload.index + 1)
        next.activeIndices = [event.payload.index]
        next.pointers = {
          i: { name: "i", index: event.payload.index, role: "primary" },
        }
      }
      return false
    }

    case "execution.completed": {
      rs.phase = "completed"
      rs.workingIndex = null
      rs.countIndex = null
      rs.outputIndex = null
      rs.activePrefixLeftIndex = null
      rs.activePrefixRightIndex = null
      rs.output = rs.working.map((item) => ({ ...item }))
      next.completedIndices = next.items.map((_, index) => index)
      return false
    }

    default:
      return false
  }
}
