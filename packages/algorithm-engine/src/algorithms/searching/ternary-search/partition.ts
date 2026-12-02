import type { TernaryPartitionBounds } from "../../../structures/search/ternary-search-state"
import { calculateTernaryMidpoints } from "./midpoint-calculator"

function normalizeInterval(
  start: number,
  end: number,
): { interval: [number, number] | null; count: number } {
  if (start > end) {
    return { interval: null, count: 0 }
  }
  return {
    interval: [start, end],
    count: end - start + 1,
  }
}

/**
 * Computes exact three-way remaining candidate intervals after inspecting
 * distinct/coinciding midpoints (mid1, mid2). Midpoint indices themselves
 * are excluded from all three candidate regions.
 */
export function computeTernaryPartitions(
  low: number,
  mid1: number,
  mid2: number,
  high: number,
): TernaryPartitionBounds {
  if (low > high) {
    return {
      left: null,
      middle: null,
      right: null,
      leftCount: 0,
      middleCount: 0,
      rightCount: 0,
    }
  }
  const left = normalizeInterval(low, mid1 - 1)
  const middle = normalizeInterval(mid1 + 1, mid2 - 1)
  const right = normalizeInterval(mid2 + 1, high)

  return {
    left: left.interval,
    middle: middle.interval,
    right: right.interval,
    leftCount: left.count,
    middleCount: middle.count,
    rightCount: right.count,
  }
}

export type HypotheticalPartitionDirection = "left" | "middle" | "right"

export interface HypotheticalTernaryPartitionResult {
  low: number
  high: number
  intervalLength: number
  third: number
  mid1: number
  mid2: number
  partitions: TernaryPartitionBounds
  nextLow: number
  nextHigh: number
  remainingCandidates: number
  eliminatedCount: number
  eliminatedPercent: number
}

/**
 * Pure mathematical partition explorer helper for hypothetical left / middle / right choices
 * without inventing array values or target comparisons.
 */
export function computeHypotheticalTernaryPartition(
  arrayLength: number,
  lowInput: number,
  highInput: number,
  direction: HypotheticalPartitionDirection,
): HypotheticalTernaryPartitionResult {
  const safeN = Math.max(1, Math.floor(arrayLength))
  const low = Math.max(0, Math.min(safeN - 1, Math.floor(lowInput)))
  const high = Math.max(low, Math.min(safeN - 1, Math.floor(highInput)))
  const calc = calculateTernaryMidpoints(low, high)
  const partitions = computeTernaryPartitions(low, calc.mid1, calc.mid2, high)

  let nextLow = low
  let nextHigh = high
  if (direction === "left") {
    nextHigh = calc.mid1 - 1
  } else if (direction === "right") {
    nextLow = calc.mid2 + 1
  } else {
    nextLow = calc.mid1 + 1
    nextHigh = calc.mid2 - 1
  }

  const remainingCandidates = Math.max(0, nextHigh - nextLow + 1)
  const eliminatedCount = Math.max(0, calc.remaining - remainingCandidates)
  const eliminatedPercent =
    calc.remaining > 0 ? (eliminatedCount / calc.remaining) * 100 : 0

  return {
    low,
    high,
    intervalLength: calc.remaining,
    third: calc.third,
    mid1: calc.mid1,
    mid2: calc.mid2,
    partitions,
    nextLow,
    nextHigh,
    remainingCandidates,
    eliminatedCount,
    eliminatedPercent,
  }
}
