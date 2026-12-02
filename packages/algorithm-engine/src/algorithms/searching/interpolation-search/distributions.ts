import type { InterpolationDistributionKind } from "../../../structures/search/interpolation-search-state"
import { createSeededRng } from "../../../validation/input-validation"

export const INTERPOLATION_MIN_BOUND = -999_999
export const INTERPOLATION_MAX_BOUND = 999_999
export const INTERPOLATION_MAX_LENGTH = 128

export interface DistributionGenerationOptions {
  size?: number
  seed?: number
  start?: number
  step?: number
  scale?: number
  base?: number
}

export interface DistributionStatistics {
  length: number
  min: number | null
  max: number | null
  range: number | null
  uniqueCount: number
  adjacentGaps: number[]
  minGap: number | null
  maxGap: number | null
  meanGap: number | null
}

function clampLength(size: number | undefined, fallback: number): number {
  if (size === undefined || !Number.isFinite(size)) return fallback
  return Math.max(0, Math.min(INTERPOLATION_MAX_LENGTH, Math.round(size)))
}

function assertBoundedSortedIntegers(
  values: number[],
  label: string,
): number[] {
  for (let i = 0; i < values.length; i++) {
    const val = values[i]!
    if (
      !Number.isSafeInteger(val) ||
      val < INTERPOLATION_MIN_BOUND ||
      val > INTERPOLATION_MAX_BOUND
    ) {
      throw new RangeError(
        `Distribution "${label}" generated out-of-bounds value ${val} at index ${i}.`,
      )
    }
    if (i > 0 && values[i - 1]! > val) {
      throw new RangeError(
        `Distribution "${label}" violated sorted order at index ${i}.`,
      )
    }
  }
  return values
}

export function generateUniformArithmeticProgression(
  length = 10,
  start = 10,
  step = 10,
): number[] {
  const n = clampLength(length, 10)
  if (n === 0) return []
  const maxAllowedStep =
    n > 1
      ? Math.max(1, Math.floor((INTERPOLATION_MAX_BOUND - start) / (n - 1)))
      : step
  const safeStep = Math.max(0, Math.min(Math.round(step), maxAllowedStep))
  const safeStart = Math.max(
    INTERPOLATION_MIN_BOUND,
    Math.min(
      INTERPOLATION_MAX_BOUND - safeStep * Math.max(0, n - 1),
      Math.round(start),
    ),
  )
  return assertBoundedSortedIntegers(
    Array.from({ length: n }, (_, i) => safeStart + i * safeStep),
    "uniform-arithmetic",
  )
}

export function generateSeededApproximatelyUniform(
  length = 12,
  seed = 1337,
  start = 8,
  step = 9,
): number[] {
  const n = clampLength(length, 12)
  if (n === 0) return []
  const rng = createSeededRng(seed)
  const out: number[] = []
  let current = Math.max(
    INTERPOLATION_MIN_BOUND,
    Math.min(INTERPOLATION_MAX_BOUND - 1000, Math.round(start)),
  )
  for (let i = 0; i < n; i++) {
    const jitter = Math.floor(rng() * Math.max(2, Math.round(step * 0.6)))
    const delta = i === 0 ? 0 : Math.max(1, Math.round(step * 0.7) + jitter)
    current = Math.min(INTERPOLATION_MAX_BOUND, current + delta)
    out.push(current)
  }
  return assertBoundedSortedIntegers(out, "seeded-uniform")
}

export function generateQuadraticGrowth(
  length = 12,
  start = 2,
  scale = 3,
): number[] {
  const n = clampLength(length, 12)
  if (n === 0) return []
  const maxSpan = INTERPOLATION_MAX_BOUND - start
  const maxSafeN =
    scale > 0 ? Math.min(n, Math.floor(Math.sqrt(maxSpan / scale)) + 1) : n
  const out: number[] = []
  for (let i = 0; i < maxSafeN; i++) {
    out.push(Math.round(start) + Math.round(scale) * i * i)
  }
  return assertBoundedSortedIntegers(out, "quadratic-growth")
}

export function generateExponentialGrowth(
  length = 10,
  start = 1,
  scale = 2,
  base = 2,
): number[] {
  const requested = clampLength(length, 10)
  if (requested === 0) return []
  const safeBase = Math.max(2, Math.min(5, Math.round(base)))
  const safeScale = Math.max(1, Math.round(scale))
  const safeStart = Math.round(start)
  const out: number[] = []
  let power = 1
  for (let i = 0; i < requested; i++) {
    const val = safeStart + safeScale * (power - 1)
    if (val > INTERPOLATION_MAX_BOUND || !Number.isSafeInteger(val)) {
      break
    }
    out.push(val)
    power *= safeBase
  }
  return assertBoundedSortedIntegers(out, "exponential-growth")
}

export function generateClusteredDistribution(
  length = 12,
  seed = 20204,
): number[] {
  const n = clampLength(length, 12)
  if (n === 0) return []
  const rng = createSeededRng(seed)
  const anchors = [10, 140, 420, 860]
  const raw: number[] = []
  for (let i = 0; i < n; i++) {
    const anchor = anchors[Math.floor((i * anchors.length) / n)] ?? 10
    const offset = Math.floor(rng() * 14) - 6
    raw.push(
      Math.max(
        INTERPOLATION_MIN_BOUND,
        Math.min(INTERPOLATION_MAX_BOUND, anchor + offset),
      ),
    )
  }
  raw.sort((a, b) => a - b)
  return assertBoundedSortedIntegers(raw, "clustered-values")
}

export function generateLargeGapsDistribution(length = 10): number[] {
  const n = clampLength(length, 10)
  if (n === 0) return []
  const template = [2, 5, 9, 14, 210, 215, 1400, 1406, 9500, 9510, 24000, 24020]
  if (n <= template.length) {
    return assertBoundedSortedIntegers(template.slice(0, n), "large-gaps")
  }
  const out = [...template]
  let current = out[out.length - 1]!
  for (let i = template.length; i < n; i++) {
    current = Math.min(
      INTERPOLATION_MAX_BOUND,
      current + (i % 3 === 0 ? 5000 : 12),
    )
    out.push(current)
  }
  return assertBoundedSortedIntegers(out, "large-gaps")
}

export function generateDuplicateHeavyDistribution(length = 10): number[] {
  const n = clampLength(length, 10)
  if (n === 0) return []
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    if (i === 0) out.push(1)
    else if (i === 1) out.push(2)
    else if (i < Math.max(4, n - 2)) out.push(4)
    else out.push(4 + (i - (n - 3)) * 3)
  }
  return assertBoundedSortedIntegers(out, "duplicate-heavy")
}

export function generateNegativeValuesDistribution(length = 9): number[] {
  const n = clampLength(length, 9)
  if (n === 0) return []
  const start = -Math.floor(n / 2) * 10
  return generateUniformArithmeticProgression(n, start, 10)
}

export function generateSkewedTailDistribution(length = 10): number[] {
  const n = clampLength(length, 10)
  if (n === 0) return []
  if (n === 1) return [1]
  return assertBoundedSortedIntegers(
    Array.from({ length: n }, (_, i) => (i === n - 1 ? 1000 : i + 1)),
    "skewed-tail",
  )
}

export function generateInterpolationDistribution(
  kind: InterpolationDistributionKind,
  options: DistributionGenerationOptions = {},
): number[] {
  const seed = options.seed ?? 20204
  switch (kind) {
    case "uniform-arithmetic":
      return generateUniformArithmeticProgression(
        options.size ?? 10,
        options.start ?? 10,
        options.step ?? 10,
      )
    case "seeded-uniform":
      return generateSeededApproximatelyUniform(
        options.size ?? 12,
        seed,
        options.start ?? 8,
        options.step ?? 9,
      )
    case "quadratic-growth":
      return generateQuadraticGrowth(
        options.size ?? 10,
        options.start ?? 2,
        options.scale ?? 4,
      )
    case "exponential-growth":
      return generateExponentialGrowth(
        options.size ?? 10,
        options.start ?? 1,
        options.scale ?? 2,
        options.base ?? 2,
      )
    case "clustered-values":
      return generateClusteredDistribution(options.size ?? 12, seed)
    case "large-gaps":
      return generateLargeGapsDistribution(options.size ?? 10)
    case "duplicate-heavy":
      return generateDuplicateHeavyDistribution(options.size ?? 8)
    case "all-equal": {
      const n = clampLength(options.size ?? 4, 4)
      return Array.from({ length: n }, () => 7)
    }
    case "negative-values":
      return generateNegativeValuesDistribution(options.size ?? 7)
    case "skewed-tail":
      return generateSkewedTailDistribution(options.size ?? 10)
    case "target-below-min":
    case "target-above-max":
      return generateUniformArithmeticProgression(options.size ?? 4, 10, 10)
    case "target-absent-between":
      return generateUniformArithmeticProgression(options.size ?? 5, 10, 10)
    case "single-element":
      return [42]
    case "empty-array":
      return []
    case "custom":
    default:
      return generateUniformArithmeticProgression(options.size ?? 10, 10, 10)
  }
}

export function computeDistributionStatistics(
  values: readonly number[],
): DistributionStatistics {
  const n = values.length
  if (n === 0) {
    return {
      length: 0,
      min: null,
      max: null,
      range: null,
      uniqueCount: 0,
      adjacentGaps: [],
      minGap: null,
      maxGap: null,
      meanGap: null,
    }
  }
  const min = values[0]!
  const max = values[n - 1]!
  const uniqueCount = new Set(values).size
  if (n === 1) {
    return {
      length: 1,
      min,
      max,
      range: 0,
      uniqueCount: 1,
      adjacentGaps: [],
      minGap: null,
      maxGap: null,
      meanGap: null,
    }
  }
  const adjacentGaps: number[] = []
  let minGap = Infinity
  let maxGap = -Infinity
  let sumGap = 0
  for (let i = 1; i < n; i++) {
    const gap = values[i]! - values[i - 1]!
    adjacentGaps.push(gap)
    if (gap < minGap) minGap = gap
    if (gap > maxGap) maxGap = gap
    sumGap += gap
  }
  return {
    length: n,
    min,
    max,
    range: max - min,
    uniqueCount,
    adjacentGaps,
    minGap,
    maxGap,
    meanGap: sumGap / adjacentGaps.length,
  }
}
