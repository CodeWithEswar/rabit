import type { TraversalDirection } from "../../../structures/arrays/array-traversal-state"

export interface TraversalSchedule {
  length: number
  direction: TraversalDirection
  stride: number
  scheduledIndices: number[]
  skippedIndices: number[]
  visitedCount: number
  skippedCount: number
  coverageRatio: number
}

/**
 * Pure canonical traversal index scheduler:
 * - Forward: 0, s, 2s, ... < n
 * - Reverse: n - 1, n - 1 - s, ... >= 0
 */
export function computeTraversalSchedule(
  length: number,
  direction: TraversalDirection = "forward",
  stride = 1,
): TraversalSchedule {
  const safeLength = Math.max(0, Math.trunc(length))
  const safeStride = Math.max(1, Math.trunc(stride))
  const scheduledIndices: number[] = []

  if (direction === "forward") {
    for (let i = 0; i < safeLength; i += safeStride) {
      scheduledIndices.push(i)
    }
  } else {
    for (let i = safeLength - 1; i >= 0; i -= safeStride) {
      scheduledIndices.push(i)
    }
  }

  const visitedSet = new Set(scheduledIndices)
  const skippedIndices: number[] = []
  for (let i = 0; i < safeLength; i++) {
    if (!visitedSet.has(i)) {
      skippedIndices.push(i)
    }
  }

  const visitedCount = scheduledIndices.length
  return {
    length: safeLength,
    direction,
    stride: safeStride,
    scheduledIndices,
    skippedIndices,
    visitedCount,
    skippedCount: skippedIndices.length,
    coverageRatio: safeLength === 0 ? 0 : visitedCount / safeLength,
  }
}
