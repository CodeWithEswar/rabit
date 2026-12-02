import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { validateExecutionTrace } from "../../../core/trace-validator"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import {
  computeAutoBucketCount,
  computeBucketBoundaries,
  computeDistributionAnalysis,
  getBucketIndex,
} from "../../../structures/bucket/bucket-state"
import { createSeededRng } from "../../../validation/input-validation"
import { insertionSortAlgorithm } from "../insertion-sort/index"
import {
  BUCKET_SORT_GUIDED_INPUT,
  BUCKET_SORT_STABILITY_INPUT,
  BUCKET_SORT_WORST_CASE_INPUT,
  bucketSortAlgorithm,
  bucketSortInputSchema,
} from "./index"

function runBucket(
  values: readonly number[],
  options: { variant?: string; bucketCount?: number; seed?: number } = {},
) {
  const outcome = generateExecutionTrace(
    bucketSortAlgorithm,
    {
      values: [...values],
      ...(options.bucketCount !== undefined ? { bucketCount: options.bucketCount } : {}),
    },
    { variant: options.variant ?? "auto", seed: options.seed ?? 1337, checkpointInterval: 8 },
  )
  if (!outcome.ok) {
    throw new Error(`Bucket Sort failed (${outcome.code}): ${outcome.message}`)
  }
  return outcome.trace
}

describe("Phase 20.1.09 — Bucket Sort Production Algorithm", () => {
  it("registers bucket-sort in production registry with accurate metadata", () => {
    const registry = createDefaultAlgorithmRegistry()
    expect(registry.listProduction().map((a) => a.id)).toContain("bucket-sort")
    expect(registry.resolve("bucket-sort")?.name).toBe("Bucket Sort")
    expect(computeAutoBucketCount(12)).toBe(4)
    expect(computeAutoBucketCount(0)).toBe(1)
  })

  it("matches Section 11/12/80 exact boundaries, distribution & metrics on guided input with 5 buckets", () => {
    const boundaries = computeBucketBoundaries(12, 80, 5)
    expect(boundaries.map((b) => [b.lowerBound, b.upperBound])).toEqual([
      [12, 27],
      [28, 43],
      [44, 59],
      [60, 75],
      [76, 91],
    ])
    expect(getBucketIndex(42, 12, 80, 5)).toBe(1)
    expect(getBucketIndex(63, 12, 80, 5)).toBe(3)

    const trace = runBucket(BUCKET_SORT_GUIDED_INPUT, { bucketCount: 5 })
    expect(validateExecutionTrace(trace)).toEqual({ valid: true, errors: [] })

    const finalState = trace.finalState
    expect(finalState.items.map((x) => x.value)).toEqual([
      12, 17, 24, 35, 42, 63, 78, 91,
    ])
    expect(finalState.bucketState?.minValue).toBe(12)
    expect(finalState.bucketState?.maxValue).toBe(91)
    expect(finalState.bucketState?.rangeSize).toBe(80)

    const analysis = computeDistributionAnalysis(
      finalState.bucketState!.buckets,
      BUCKET_SORT_GUIDED_INPUT.length,
    )
    expect(analysis.occupancies).toEqual([3, 2, 0, 1, 2])
    expect(analysis.nonemptyBuckets).toBe(4)
    expect(analysis.emptyBuckets).toBe(1)
    expect(analysis.maxOccupancy).toBe(3)

    expect(finalState.metrics.rangeComparisons).toBe(14)
    expect(finalState.metrics.bucketAllocations).toBe(5)
    expect(finalState.metrics.bucketMappings).toBe(8)
    expect(finalState.metrics.distributionWrites).toBe(8)
    expect(finalState.metrics.localComparisons).toBe(5)
    expect(finalState.metrics.comparisons).toBe(5)
    expect(finalState.metrics.shifts).toBe(2)
    expect(finalState.metrics.insertions).toBe(4)
    expect(finalState.metrics.localArrayWrites).toBe(6)
    expect(finalState.metrics.outputWrites).toBe(8)
    expect(finalState.metrics.swaps).toBe(0)
    expect(finalState.metrics.auxiliaryStorageUnits).toBe(21)
  })

  it("matches Section 81 worst-case single-bucket metrics with standalone Insertion Sort", () => {
    const bucketTrace = runBucket(BUCKET_SORT_WORST_CASE_INPUT, { bucketCount: 1 })
    const insertionOutcome = generateExecutionTrace(insertionSortAlgorithm, {
      values: [...BUCKET_SORT_WORST_CASE_INPUT],
    })
    expect(insertionOutcome.ok).toBe(true)
    if (!insertionOutcome.ok) return

    expect(bucketTrace.finalMetrics.rangeComparisons).toBe(8)
    expect(bucketTrace.finalMetrics.bucketMappings).toBe(5)
    expect(bucketTrace.finalMetrics.distributionWrites).toBe(5)
    expect(bucketTrace.finalMetrics.localComparisons).toBe(
      insertionOutcome.trace.finalMetrics.comparisons,
    )
    expect(bucketTrace.finalMetrics.shifts).toBe(
      insertionOutcome.trace.finalMetrics.shifts,
    )
    expect(bucketTrace.finalMetrics.insertions).toBe(
      insertionOutcome.trace.finalMetrics.insertions,
    )
    expect(bucketTrace.finalMetrics.localArrayWrites).toBe(14)
    expect(bucketTrace.finalMetrics.outputWrites).toBe(5)
    expect(bucketTrace.finalMetrics.swaps).toBe(0)
  })

  it("handles Section 79 fixtures across k = 1, 2, 5, 8, 16, 32 including empty-domain buckets", () => {
    const fixtures: readonly (readonly number[])[] = [
      [],
      [0],
      [5],
      [2, 1],
      BUCKET_SORT_GUIDED_INPUT,
      [0, 0, 0],
      [7, 7, 7],
      [-20, 30, -5, 0, 12],
      BUCKET_SORT_STABILITY_INPUT,
      [5, 4, 3, 2, 1],
      [1, 2, 3, 4, 5],
      [-999_999, 999_999, 0],
    ]

    for (const values of fixtures) {
      for (const bucketCount of [1, 2, 5, 8, 16, 32]) {
        const trace = runBucket(values, { bucketCount })
        expect(validateExecutionTrace(trace)).toEqual({ valid: true, errors: [] })
        expect(trace.finalState.items.map((x) => x.value)).toEqual(
          [...values].sort((a, b) => a - b),
        )
      }
    }

    // Empty-domain check when range < bucketCount
    const tinyRangeTrace = runBucket([7, 7, 7], { bucketCount: 5 })
    const emptyDomains = tinyRangeTrace.finalState.bucketState!.buckets.filter(
      (b) => b.emptyDomain,
    )
    expect(emptyDomains.length).toBe(4)
  })

  it("preserves Section 42 stability [42A, 12A, 42B, 35A, 12B, 42C]", () => {
    const trace = runBucket(BUCKET_SORT_STABILITY_INPUT, { bucketCount: 4 })
    expect(
      trace.finalState.items.map((x) => `${x.value}#${x.initialIndex}`),
    ).toEqual(["12#1", "12#4", "35#3", "42#0", "42#2", "42#5"])
  })

  it("rejects Section 82 invalid decimals, NaN, out-of-range keys, and bad bucket counts", () => {
    expect(bucketSortInputSchema.safeParse({ values: [1.5, 2] }).success).toBe(false)
    expect(bucketSortInputSchema.safeParse({ values: [Number.NaN] }).success).toBe(false)
    expect(bucketSortInputSchema.safeParse({ values: [Number.POSITIVE_INFINITY] }).success).toBe(false)
    expect(bucketSortInputSchema.safeParse({ values: [1_000_000] }).success).toBe(false)
    expect(bucketSortInputSchema.safeParse({ values: [1, 2], bucketCount: 0 }).success).toBe(false)
    expect(bucketSortInputSchema.safeParse({ values: [1, 2], bucketCount: -2 }).success).toBe(false)
    expect(bucketSortInputSchema.safeParse({ values: [1, 2], bucketCount: 2.5 }).success).toBe(false)
    expect(bucketSortInputSchema.safeParse({ values: [1, 2], bucketCount: 33 }).success).toBe(false)
  })

  it("satisfies Section 83/84/85 property invariants & exact reversible nested playback", () => {
    const rng = createSeededRng(20109)
    for (let trial = 0; trial < 20; trial++) {
      const len = 3 + Math.floor(rng() * 18)
      const values = Array.from({ length: len }, () => -50 + Math.floor(rng() * 120))
      const bucketCount = 1 + Math.floor(rng() * 8)
      const trace = runBucket(values, { bucketCount, seed: 300 + trial })
      const sorted = trace.finalState.items
      expect(sorted.map((x) => x.value)).toEqual([...values].sort((a, b) => a - b))
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i]!.value === sorted[i - 1]!.value) {
          expect(sorted[i]!.initialIndex).toBeGreaterThan(sorted[i - 1]!.initialIndex)
        }
      }
    }

    const trace = runBucket(BUCKET_SORT_GUIDED_INPUT, { bucketCount: 5 })
    const controller = new PlaybackController()
    controller.loadTrace(trace, applyUniversalEvent)
    controller.jumpToEnd()

    for (let step = trace.events.length - 1; step >= 0; step--) {
      const snap = controller.getSnapshot()
      expect(snap.currentStep).toBe(step)
      const rebuilt = reconstructStateAtStep(trace, applyUniversalEvent, step)
      expect(snap.state).toEqual(rebuilt.state)
      controller.stepBackward()
    }
    expect(controller.getSnapshot().currentStep).toBe(-1)
  })
})
