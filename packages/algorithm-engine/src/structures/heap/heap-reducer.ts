import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import { createInitialHeapState, type HeapState } from "./heap-state"

export function cloneHeapState(state: HeapState | null): HeapState | null {
  if (!state) return null
  return {
    ...state,
    siftPath: [...state.siftPath],
    restoredSubtreeRoots: [...state.restoredSubtreeRoots],
    lastInvariant: state.lastInvariant
      ? {
          ...state.lastInvariant,
          violations: state.lastInvariant.violations.map((v) => ({ ...v })),
        }
      : null,
  }
}

export function reduceHeapEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "heap.build_started": {
      const state = createInitialHeapState(event.payload.elementCount, event.payload.mode)
      state.phase = event.payload.elementCount <= 1 ? "completed" : "building-heap"
      state.totalInternalNodes = event.payload.totalInternalNodes
      next.heapMode = event.payload.mode
      next.heapState = state
      next.metrics.heapSize = state.heapSize
      next.activeRangeBounds = [0, state.heapSize]
      return true
    }

    case "heap.build_node_selected": {
      const heap = next.heapState
      if (!heap) return true
      heap.phase = "building-heap"
      heap.buildIndex = event.payload.nodeIndex
      heap.rootIndex = event.payload.nodeIndex
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      heap.candidateIndex = event.payload.nodeIndex
      heap.extractionIndex = null
      heap.siftPath = [event.payload.nodeIndex]
      heap.siftOrigin = "construction"
      heap.lastComparisonNote = null
      heap.lastTerminationReason = null
      next.activeIndices = [event.payload.nodeIndex]
      next.activeRangeBounds = [0, heap.heapSize]
      next.pointers = {
        parent: { name: "parent", index: event.payload.nodeIndex, role: "primary" },
      }
      return true
    }

    case "heap.sift_started": {
      const heap = next.heapState
      if (!heap) return true
      heap.siftOrigin = event.payload.origin
      heap.phase =
        event.payload.origin === "construction" ? "building-heap" : "restoring-heap"
      heap.rootIndex = event.payload.rootIndex
      heap.candidateIndex = event.payload.rootIndex
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      heap.siftPath = [event.payload.rootIndex]
      heap.lastComparisonNote = null
      heap.lastTerminationReason = null
      next.activeIndices = [event.payload.rootIndex]
      next.pointers = {
        root: { name: "root", index: event.payload.rootIndex, role: "primary" },
      }
      return true
    }

    case "heap.children_identified": {
      const heap = next.heapState
      if (!heap) return true
      heap.rootIndex = event.payload.rootIndex
      heap.leftChildIndex = event.payload.leftIndex
      heap.rightChildIndex = event.payload.rightIndex
      heap.candidateIndex = event.payload.rootIndex
      const indices = [event.payload.rootIndex]
      const pointers: UniversalVisualizationState["pointers"] = {
        parent: { name: "parent", index: event.payload.rootIndex, role: "primary" },
      }
      if (event.payload.leftIndex !== null) {
        indices.push(event.payload.leftIndex)
        pointers.left = {
          name: "left",
          index: event.payload.leftIndex,
          role: "secondary",
        }
      }
      if (event.payload.rightIndex !== null) {
        indices.push(event.payload.rightIndex)
        pointers.right = {
          name: "right",
          index: event.payload.rightIndex,
          role: "secondary",
        }
      }
      next.activeIndices = indices
      next.pointers = pointers
      return true
    }

    case "heap.candidate_selected":
    case "heap.candidate_changed": {
      const heap = next.heapState
      if (!heap) return true
      heap.candidateIndex = event.payload.candidateIndex
      next.minIndex = event.payload.candidateIndex
      next.pointers = {
        ...next.pointers,
        best: { name: "best", index: event.payload.candidateIndex, role: "pivot" },
      }
      if ("reason" in event.payload && event.payload.reason) {
        heap.lastComparisonNote = event.payload.reason
      }
      return true
    }

    case "heap.sift_continued": {
      const heap = next.heapState
      if (!heap) return true
      heap.rootIndex = event.payload.nextRootIndex
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      heap.candidateIndex = event.payload.nextRootIndex
      heap.siftPath = [...event.payload.siftPath]
      heap.maxSiftDepth = Math.max(heap.maxSiftDepth, event.payload.levelsDescended)
      next.activeIndices = [event.payload.nextRootIndex]
      next.pointers = {
        root: { name: "root", index: event.payload.nextRootIndex, role: "primary" },
      }
      return true
    }

    case "heap.sift_completed": {
      const heap = next.heapState
      if (!heap) return true
      heap.lastTerminationReason = event.payload.reason
      heap.maxSiftDepth = Math.max(heap.maxSiftDepth, event.payload.levelsDescended)
      heap.siftPath = [...event.payload.siftPath]
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      heap.candidateIndex = null
      return true
    }

    case "heap.build_node_completed": {
      const heap = next.heapState
      if (!heap) return true
      heap.processedInternalNodes = event.payload.processedCount
      if (!heap.restoredSubtreeRoots.includes(event.payload.nodeIndex)) {
        heap.restoredSubtreeRoots = [...heap.restoredSubtreeRoots, event.payload.nodeIndex]
      }
      heap.rootIndex = null
      heap.candidateIndex = null
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      next.minIndex = null
      return true
    }

    case "heap.build_completed": {
      const heap = next.heapState
      if (!heap) return true
      heap.phase = "heap-built"
      heap.buildIndex = null
      heap.rootIndex = 0
      heap.candidateIndex = null
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      heap.siftPath = []
      next.activeIndices = heap.heapSize > 0 ? [0] : []
      next.pointers = heap.heapSize > 0 ? { root: { name: "root", index: 0, role: "pivot" } } : {}
      next.activeRangeBounds = [0, heap.heapSize]
      next.sortedPrefixLength = Math.max(0, next.items.length - heap.heapSize)
      return true
    }

    case "heap.extraction_started": {
      const heap = next.heapState
      if (!heap) return true
      heap.phase = "extracting-root"
      heap.rootIndex = 0
      heap.extractionIndex = event.payload.extractionIndex
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      heap.candidateIndex = null
      heap.siftPath = []
      heap.siftOrigin = "extraction"
      next.activeIndices = [0, event.payload.extractionIndex]
      next.pointers = {
        root: { name: "root", index: 0, role: "pivot" },
        end: { name: "end", index: event.payload.extractionIndex, role: "boundary" },
      }
      return true
    }

    case "heap.root_extracted": {
      const heap = next.heapState
      if (!heap) return true
      heap.completedExtractions += 1
      heap.extractionIndex = event.payload.finalizedIndex
      return true
    }

    case "heap.boundary_changed": {
      const heap = next.heapState
      if (!heap) return true
      heap.heapSize = event.payload.nextHeapSize
      next.metrics.heapSize = event.payload.nextHeapSize
      next.sortedFromIndex = event.payload.nextHeapSize
      next.activeRangeBounds = [0, event.payload.nextHeapSize]
      return true
    }

    case "element.finalized": {
      if (!next.completedIndices.includes(event.payload.index)) {
        next.completedIndices = [...next.completedIndices, event.payload.index].sort(
          (a, b) => a - b,
        )
      }
      next.metrics.settledElements = next.completedIndices.length
      if (next.heapState) {
        next.heapState.extractionIndex = null
        next.sortedFromIndex = next.heapState.heapSize
        if (next.heapState.heapSize <= 1 && event.payload.index === 0) {
          next.heapState.heapSize = 0
          next.metrics.heapSize = 0
        }
      }
      return true
    }

    case "heap.restore_started": {
      const heap = next.heapState
      if (!heap) return true
      heap.phase = "restoring-heap"
      heap.rootIndex = 0
      heap.extractionIndex = null
      heap.siftOrigin = "extraction"
      next.activeIndices = [0]
      return true
    }

    case "heap.restore_completed": {
      const heap = next.heapState
      if (!heap) return true
      heap.phase = "heap-built"
      heap.rootIndex = null
      heap.leftChildIndex = null
      heap.rightChildIndex = null
      heap.candidateIndex = null
      heap.siftPath = []
      heap.lastTerminationReason = null
      next.activeIndices = []
      next.pointers = {}
      return true
    }

    case "heap.invariant_checked": {
      const heap = next.heapState
      if (!heap) return true
      heap.lastInvariant = {
        ...event.payload.report,
        violations: event.payload.report.violations.map((v) => ({ ...v })),
      }
      return true
    }

    default:
      return false
  }
}
