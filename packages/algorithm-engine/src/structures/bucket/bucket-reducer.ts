import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type { BucketSortState } from "./bucket-state"

export function cloneBucketState(
  state: BucketSortState | null,
): BucketSortState | null {
  if (!state) return null
  return {
    ...state,
    input: state.input.map((item) => ({ ...item })),
    buckets: state.buckets.map((bucket) => ({
      ...bucket,
      elements: bucket.elements.map((el) => (el ? { ...el } : null)),
      initialDistributionOrder: bucket.initialDistributionOrder.map((el) => ({
        ...el,
      })),
      passHistory: bucket.passHistory.map((h) => ({
        ...h,
        snapshot: [...h.snapshot],
      })),
    })),
    output: state.output.map((item) => ({ ...item })),
    nestedExecution: state.nestedExecution
      ? {
          ...state.nestedExecution,
          context: { ...state.nestedExecution.context },
          heldKey: state.nestedExecution.heldKey
            ? { ...state.nestedExecution.heldKey }
            : null,
          comparingIndices: state.nestedExecution.comparingIndices
            ? [...state.nestedExecution.comparingIndices]
            : null,
          activeShiftIndices: state.nestedExecution.activeShiftIndices
            ? [...state.nestedExecution.activeShiftIndices]
            : null,
        }
      : null,
    lastInvariant: state.lastInvariant ? { ...state.lastInvariant } : null,
  }
}

export function reduceBucketEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const bs = next.bucketState
  if (!bs) return false

  switch (event.type) {
    case "bucket.range_scan_started": {
      bs.phase = "scanning-range"
      bs.minValue = event.payload.initialMin
      bs.maxValue = event.payload.initialMax
      bs.scannedRangeCount = event.payload.scannedCount
      bs.activeInputIndex = 0
      next.activeIndices = [0]
      next.pointers = {
        i: { name: "i", index: 0, role: "primary" },
      }
      return true
    }

    case "element.read": {
      if (bs.phase === "scanning-range") {
        bs.activeInputIndex = event.payload.index
        bs.scannedRangeCount = Math.max(
          bs.scannedRangeCount,
          event.payload.index + 1,
        )
        next.activeIndices = [event.payload.index]
        next.pointers = {
          i: { name: "i", index: event.payload.index, role: "primary" },
        }
      }
      return false
    }

    case "bucket.minimum_updated": {
      bs.minValue = event.payload.nextMin
      bs.activeInputIndex = event.payload.index
      return true
    }

    case "bucket.maximum_updated": {
      bs.maxValue = event.payload.nextMax
      bs.activeInputIndex = event.payload.index
      return true
    }

    case "bucket.range_calculated": {
      bs.phase = "partitioning-range"
      bs.minValue = event.payload.min
      bs.maxValue = event.payload.max
      bs.rangeSize = event.payload.range
      bs.scannedRangeCount = event.payload.elementCount
      bs.activeInputIndex = null
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "bucket.partition_created": {
      bs.phase = "partitioning-range"
      bs.bucketCount = event.payload.bucketCount
      return true
    }

    case "bucket.allocated": {
      bs.phase = "allocating-buckets"
      bs.bucketCount = event.payload.boundaries.length
      bs.buckets = event.payload.boundaries.map((boundary) => ({
        id: boundary.id,
        index: boundary.index,
        lowerBound: boundary.lowerBound,
        upperBound: boundary.upperBound,
        emptyDomain: boundary.emptyDomain,
        elements: [],
        initialDistributionOrder: [],
        status: "empty",
        comparisons: 0,
        shifts: 0,
        insertions: 0,
        writes: 0,
        sortedPrefixLength: 0,
        passHistory: [],
      }))
      next.currentAuxiliarySlots = bs.buckets.length
      next.peakAuxiliarySlots = Math.max(
        next.peakAuxiliarySlots,
        next.currentAuxiliarySlots,
      )
      return true
    }

    case "bucket.mapping_calculated": {
      bs.phase = "distributing"
      bs.activeInputIndex = event.payload.inputIndex
      bs.activeValue = event.payload.value
      bs.mappedBucketIndex = event.payload.bucketIndex
      bs.activeBucketIndex = event.payload.bucketIndex
      bs.mappingEquation = event.payload.equation
      next.activeIndices = [event.payload.inputIndex]
      next.pointers = {
        i: { name: "i", index: event.payload.inputIndex, role: "primary" },
      }
      for (const b of bs.buckets) {
        if (b.index === event.payload.bucketIndex) {
          b.status = "receiving"
        } else if (b.status === "receiving") {
          b.status = b.elements.length > 0 ? "ready" : "empty"
        }
      }
      return true
    }

    case "bucket.element_distributed": {
      bs.phase = "distributing"
      const { inputIndex, bucketIndex, value, itemId, initialIndex, distributedCount } =
        event.payload
      const targetBucket = bs.buckets[bucketIndex]
      if (targetBucket) {
        const entry = { id: itemId, value, initialIndex }
        targetBucket.elements.push(entry)
        targetBucket.initialDistributionOrder.push({ ...entry })
        targetBucket.status = "ready"
      }
      bs.activeInputIndex = inputIndex
      bs.activeBucketIndex = bucketIndex
      bs.distributedCount = distributedCount
      next.currentAuxiliarySlots =
        bs.buckets.length + bs.distributedCount + bs.output.length
      next.peakAuxiliarySlots = Math.max(
        next.peakAuxiliarySlots,
        next.currentAuxiliarySlots,
      )
      return true
    }

    case "bucket.distribution_completed": {
      bs.phase = "sorting-buckets"
      bs.activeInputIndex = null
      bs.activeBucketIndex = null
      bs.activeValue = null
      bs.mappedBucketIndex = null
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "bucket.local_sort_skipped": {
      bs.phase = "sorting-buckets"
      const bucket = bs.buckets[event.payload.bucketIndex]
      if (bucket) {
        bucket.status = "sorted"
        bucket.sortedPrefixLength = bucket.elements.length
      }
      bs.activeBucketIndex = event.payload.bucketIndex
      bs.completedBuckets = event.payload.completedBuckets
      bs.nestedExecution = null
      return true
    }

    case "bucket.local_sort_started": {
      bs.phase = "sorting-buckets"
      const bucket = bs.buckets[event.payload.bucketIndex]
      if (bucket) {
        bucket.status = "sorting"
        bucket.sortedPrefixLength = Math.min(1, bucket.elements.length)
      }
      bs.activeBucketIndex = event.payload.bucketIndex
      bs.nestedExecution = {
        context: event.payload.context,
        activeLocalPass: 0,
        totalLocalPasses: Math.max(0, event.payload.elementCount - 1),
        localSortedPrefixLength: Math.min(1, event.payload.elementCount),
        heldKey: null,
        holeIndex: null,
        insertionIndex: null,
        comparingIndices: null,
        activeShiftIndices: null,
        comparisons: 0,
        shifts: 0,
        insertions: 0,
        writes: 0,
        lastLocalSummary: `Entered local Insertion Sort for ${event.payload.context.bucketId} (${event.payload.elementCount} elements).`,
      }
      return true
    }

    case "bucket.local_sort_completed": {
      const bucket = bs.buckets[event.payload.bucketIndex]
      if (bucket) {
        bucket.status = "sorted"
        bucket.sortedPrefixLength = bucket.elements.length
      }
      bs.completedBuckets = event.payload.completedBuckets
      bs.nestedExecution = null
      return true
    }

    case "bucket.collection_started": {
      bs.phase = "collecting"
      bs.activeBucketIndex = null
      bs.nestedExecution = null
      return true
    }

    case "bucket.element_collected": {
      bs.phase = "collecting"
      const { bucketIndex, outputIndex, value, itemId, initialIndex, collectedCount, bucketDone } =
        event.payload
      const bucket = bs.buckets[bucketIndex]
      if (bucket) {
        bucket.status = bucketDone ? "collected" : "collecting"
      }
      bs.output[outputIndex] = { id: itemId, value, initialIndex }
      bs.activeBucketIndex = bucketIndex
      bs.activeOutputIndex = outputIndex
      bs.collectedCount = collectedCount
      bs.collectionSummary = `Collected ${value}#${initialIndex} from ${bucket?.id ?? `B${bucketIndex}`} -> output[${outputIndex}].`
      next.currentAuxiliarySlots =
        bs.buckets.length + bs.distributedCount + bs.output.length
      next.peakAuxiliarySlots = Math.max(
        next.peakAuxiliarySlots,
        next.currentAuxiliarySlots,
      )
      return true
    }

    case "bucket.collection_completed": {
      bs.phase = "completed"
      bs.activeBucketIndex = null
      bs.activeOutputIndex = null
      bs.collectionSummary = `Collected all ${event.payload.collectedCount} elements in bucket order.`
      if (bs.output.length === next.items.length) {
        next.items = bs.output.map((item) => ({ ...item }))
        next.completedIndices = next.items.map((_, idx) => idx)
      }
      return true
    }

    case "execution.completed": {
      bs.phase = "completed"
      bs.activeInputIndex = null
      bs.activeBucketIndex = null
      bs.activeOutputIndex = null
      bs.nestedExecution = null
      if (bs.output.length === next.items.length) {
        next.items = bs.output.map((item) => ({ ...item }))
      }
      next.completedIndices = next.items.map((_, idx) => idx)
      return false
    }

    default:
      return false
  }
}

/** Handles nested Insertion Sort events inside the active bucket without touching parent `next.items`. */
export function reduceBucketNestedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const bs = next.bucketState
  if (!bs || !bs.nestedExecution) return false

  const ne = bs.nestedExecution
  const bucket = bs.buckets[ne.context.bucketIndex]
  if (!bucket) return false

  switch (event.type) {
    case "pass.started": {
      ne.activeLocalPass = event.payload.passNumber
      ne.totalLocalPasses = event.payload.totalPossiblePasses
      ne.comparingIndices = null
      ne.activeShiftIndices = null
      ne.lastLocalSummary = event.explanation.summary
      return true
    }

    case "key.extracted": {
      const slot = bucket.elements[event.payload.index]
      ne.heldKey = slot
        ? { ...slot }
        : {
            id: event.payload.itemId,
            value: event.payload.value,
            initialIndex: event.payload.initialIndex,
          }
      bucket.elements[event.payload.index] = null
      ne.holeIndex = event.payload.index
      ne.insertionIndex = null
      ne.comparingIndices = null
      ne.activeShiftIndices = null
      ne.lastLocalSummary = `Extracted key ${ne.heldKey.value}#${ne.heldKey.initialIndex} from ${bucket.id}[${event.payload.index}].`
      return true
    }

    case "element.compare": {
      ne.comparingIndices = [event.payload.leftIndex, event.payload.rightIndex]
      ne.comparisons += 1
      bucket.comparisons += 1
      ne.lastLocalSummary = event.explanation.summary
      return true
    }

    case "comparison.resolved": {
      ne.lastLocalSummary = event.explanation.summary
      return true
    }

    case "element.shift": {
      const { fromIndex, toIndex } = event.payload
      const shifted = bucket.elements[fromIndex]
      if (shifted) {
        bucket.elements[toIndex] = shifted
        bucket.elements[fromIndex] = null
        ne.holeIndex = fromIndex
      }
      ne.activeShiftIndices = [fromIndex, toIndex]
      ne.shifts += 1
      ne.writes += 1
      bucket.shifts += 1
      bucket.writes += 1
      ne.lastLocalSummary = `Shifted ${event.payload.value} right: ${bucket.id}[${fromIndex}] -> [${toIndex}].`
      return true
    }

    case "slot.moved": {
      ne.holeIndex = event.payload.toIndex
      return true
    }

    case "insertion.position_found": {
      ne.insertionIndex = event.payload.insertionIndex
      ne.lastLocalSummary = event.explanation.summary
      return true
    }

    case "key.inserted": {
      const placed = ne.heldKey ?? {
        id: event.payload.itemId,
        value: event.payload.value,
        initialIndex: event.payload.initialIndex,
      }
      bucket.elements[event.payload.index] = { ...placed }
      ne.heldKey = null
      ne.holeIndex = null
      ne.insertionIndex = null
      ne.comparingIndices = null
      ne.activeShiftIndices = null
      ne.insertions += 1
      ne.writes += 1
      bucket.insertions += 1
      bucket.writes += 1
      bucket.passHistory.push({
        stepIndex: event.stepIndex,
        passNumber: event.payload.passNumber,
        keyValue: placed.value,
        keyInitialIndex: placed.initialIndex,
        originalPassIndex: event.payload.originalPassIndex,
        insertionIndex: event.payload.index,
        comparisons: event.payload.comparisonsInPass ?? 0,
        shifts: event.payload.shiftsInPass ?? 0,
        writes: event.payload.writesInPass ?? 0,
        snapshot: bucket.elements.map((slot) => slot?.value ?? placed.value),
      })
      ne.lastLocalSummary = `Inserted ${placed.value}#${placed.initialIndex} at ${bucket.id}[${event.payload.index}].`
      return true
    }

    case "pass.completed": {
      const nextPrefix = event.payload.sortedPrefixLength ?? bucket.elements.length
      ne.localSortedPrefixLength = nextPrefix
      bucket.sortedPrefixLength = nextPrefix
      ne.lastLocalSummary = event.explanation.summary
      return true
    }

    default:
      return false
  }
}
