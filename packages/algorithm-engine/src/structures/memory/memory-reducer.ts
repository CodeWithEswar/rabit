import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type { ActiveMergeState } from "./merge-state"

export function cloneMergeState(
  merge: Readonly<ActiveMergeState> | null,
): ActiveMergeState | null {
  if (!merge) return null
  return {
    ...merge,
    leftBuffer: merge.leftBuffer.map((item) => ({ ...item })),
    rightBuffer: merge.rightBuffer.map((item) => ({ ...item })),
    writtenOutput: merge.writtenOutput.map((slot) => (slot ? { ...slot } : null)),
    activeComparison: merge.activeComparison
      ? { ...merge.activeComparison }
      : null,
  }
}

export function reduceMergeMemoryEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "merge.started": {
      const { frameId, lo, mid, hi } = event.payload
      const frame = next.recursionFrames.find((f) => f.id === frameId)
      if (frame) frame.phase = "merging"
      const node = next.recursionNodes[frameId]
      if (node) node.status = "merging"
      next.activeRangeBounds = [lo, hi]
      next.activeMidpoint = mid
      next.mergeState = {
        frameId,
        lo,
        mid,
        hi,
        leftBuffer: [],
        rightBuffer: [],
        i: 0,
        j: 0,
        k: lo,
        selectedSource: null,
        exhaustedSide: null,
        writtenOutput: Array.from({ length: hi - lo }, () => null),
        activeComparison: null,
      }
      return true
    }

    case "buffer.allocated": {
      const { frameId, leftCapacity, rightCapacity } = event.payload
      const total = leftCapacity + rightCapacity
      const blockId = `aux:${frameId}`
      next.memoryBlocks = [
        ...next.memoryBlocks.filter((b) => b.blockId !== blockId),
        {
          blockId,
          label: `Merge buffers (L:${leftCapacity}, R:${rightCapacity})`,
          units: total,
          category: "logical-auxiliary",
          description: `Temporary left[${leftCapacity}] + right[${rightCapacity}] slots for active merge.`,
        },
      ]
      next.currentAuxiliarySlots += total
      next.cumulativeAuxiliarySlots += total
      next.peakAuxiliarySlots = Math.max(
        next.peakAuxiliarySlots,
        next.currentAuxiliarySlots,
      )
      next.metrics.auxiliaryStorageUnits = next.peakAuxiliarySlots
      return true
    }

    case "buffer.copied": {
      if (next.mergeState && next.mergeState.frameId === event.payload.frameId) {
        next.mergeState.leftBuffer = event.payload.leftItems.map((i) => ({ ...i }))
        next.mergeState.rightBuffer = event.payload.rightItems.map((i) => ({ ...i }))
      }
      return true
    }

    case "pointer.initialized": {
      if (next.mergeState && next.mergeState.frameId === event.payload.frameId) {
        next.mergeState.i = event.payload.i
        next.mergeState.j = event.payload.j
        next.mergeState.k = event.payload.k ?? event.payload.lo ?? 0
        next.pointers.k = {
          name: "k",
          index: event.payload.k ?? event.payload.lo ?? 0,
          role: "primary",
        }
        return true
      }
      if (next.partitionState && next.partitionState.frameId === event.payload.frameId) {
        next.partitionState.i = event.payload.i
        next.partitionState.j = event.payload.j
        next.partitionState.phase = "scanning"
        next.pointers.i = {
          name: "i",
          index: event.payload.i,
          role: "boundary",
        }
        next.pointers.j = {
          name: "j",
          index: event.payload.j,
          role: "primary",
        }
        if (event.payload.pivotIndex !== undefined) {
          next.pointers.pivot = {
            name: "pivot",
            index: event.payload.pivotIndex,
            role: "pivot",
          }
        }
        return true
      }
      if (event.payload.k !== undefined) {
        next.pointers.k = {
          name: "k",
          index: event.payload.k,
          role: "primary",
        }
      }
      return true
    }

    case "element.selected": {
      if (next.mergeState && next.mergeState.frameId === event.payload.frameId) {
        next.mergeState.selectedSource = event.payload.source
      }
      return true
    }

    case "buffer.exhausted": {
      if (next.mergeState && next.mergeState.frameId === event.payload.frameId) {
        next.mergeState.exhaustedSide = event.payload.exhaustedSide
        next.mergeState.activeComparison = null
      }
      return true
    }

    case "merge.remainder_copied": {
      if (next.mergeState && next.mergeState.frameId === event.payload.frameId) {
        next.mergeState.selectedSource = event.payload.source
      }
      return true
    }

    case "merge.completed": {
      const { frameId, lo, hi, depth, sortedValues } = event.payload
      const node = next.recursionNodes[frameId]
      if (node) {
        node.values = [...sortedValues]
      }
      if (next.mergeState && next.mergeState.frameId === frameId) {
        next.mergeState.activeComparison = null
        next.mergeState.selectedSource = null
      }
      next.completedMergeLevels.push({
        depth,
        lo,
        hi,
        values: [...sortedValues],
        stepIndex: event.stepIndex,
      })
      if (lo === 0 && hi === next.items.length) {
        next.completedIndices = next.items.map((_, idx) => idx)
        next.sortedFromIndex = 0
        next.sortedPrefixLength = next.items.length
      }
      return true
    }

    case "buffer.released": {
      const { frameId, units } = event.payload
      const blockId = `aux:${frameId}`
      next.memoryBlocks = next.memoryBlocks.filter((b) => b.blockId !== blockId)
      next.currentAuxiliarySlots = Math.max(0, next.currentAuxiliarySlots - units)
      if (next.mergeState?.frameId === frameId) {
        next.mergeState = null
      }
      delete next.pointers.k
      return true
    }

    default:
      return false
  }
}
