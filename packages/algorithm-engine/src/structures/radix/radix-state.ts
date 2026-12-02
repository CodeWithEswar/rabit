import type { ArrayItemState } from "../../core/contracts"
import type { CountBufferSemanticMode } from "../counting/counting-state"

export const SUPPORTED_RADIX_BASES = [2, 4, 8, 10, 16] as const
export type RadixBase = (typeof SUPPORTED_RADIX_BASES)[number]

export type RadixSortPhase =
  | "ready"
  | "scanning-maximum"
  | "pass-started"
  | "initializing-counts"
  | "counting-frequencies"
  | "calculating-prefix-sums"
  | "placing-elements"
  | "swapping-buffers"
  | "pass-completed"
  | "completed"

export interface RadixBucketEntry {
  id: string
  value: number
  initialIndex: number
  baseRepresentation: string
}

export interface RadixDistributionBucket {
  digit: number
  digitSymbol: string
  items: RadixBucketEntry[]
}

export interface RadixPassSnapshot {
  passIndex: number
  digitPosition: number
  exponent: number
  digitLabel: string
  bucketFrequencies: number[]
  items: ArrayItemState[]
  invariantValid: boolean
}

export interface RadixSortState {
  phase: RadixSortPhase
  base: RadixBase
  variantId: string
  maxValue: number | null
  scannedMaxCount: number
  totalPasses: number
  passIndex: number
  exponent: number
  activeDigitPosition: number
  digitLabel: string
  working: ArrayItemState[]
  output: (ArrayItemState | null)[]
  counts: number[]
  originalFrequencies: number[]
  completedPrefixSnapshot: number[]
  buckets: RadixDistributionBucket[]
  countSemanticMode: CountBufferSemanticMode
  workingIndex: number | null
  countIndex: number | null
  outputIndex: number | null
  activeExtractedValue: number | null
  activeExtractedDigit: number | null
  activeExtractionEquation: string | null
  activePrefixRightIndex: number | null
  activePrefixLeftIndex: number | null
  lastPrefixEquation: string | null
  lastPlacementNote: string | null
  completedPasses: RadixPassSnapshot[]
  bufferRoleFlipped: boolean
  bufferExchangeCount: number
  lastInvariant: {
    valid: boolean
    note: string
  } | null
}

export function parseRadixBaseFromVariant(variant?: string): RadixBase {
  if (!variant) return 10
  const normalized = variant.trim().toLowerCase()
  for (const base of SUPPORTED_RADIX_BASES) {
    if (normalized === `base-${base}` || normalized === String(base)) {
      return base
    }
  }
  return 10
}

export function getRadixVariantId(base: RadixBase): string {
  return `base-${base}`
}

export function extractDigit(
  value: number,
  exponent: number,
  base: number,
): number {
  return Math.floor(Math.abs(value) / exponent) % base
}

/**
 * Computes the minimum number of positional digit passes needed to represent `maxValue` in `base`.
 * Returns 0 when `maxValue <= 0` so all-zero inputs exit deterministically with zero digit passes.
 */
export function computeRequiredPasses(maxValue: number, base: number): number {
  if (maxValue <= 0 || base < 2) return 0
  let passes = 0
  let exp = 1
  while (Math.floor(maxValue / exp) > 0) {
    passes += 1
    exp *= base
  }
  return passes
}

export function formatDigitSymbol(digit: number): string {
  return digit.toString(16).toUpperCase()
}

export function formatValueInBase(
  value: number,
  base: number,
  totalDigits: number,
): string {
  const digits = Math.max(1, totalDigits)
  return Math.max(0, value).toString(base).toUpperCase().padStart(digits, "0")
}

export function describeDigitPosition(
  digitPosition: number,
  base: RadixBase,
): string {
  if (base === 10) {
    const names = [
      "Units",
      "Tens",
      "Hundreds",
      "Thousands",
      "Ten-thousands",
      "Hundred-thousands",
    ]
    const label = names[digitPosition] ?? `10^${digitPosition}`
    return `${label} (10^${digitPosition})`
  }
  if (base === 2) return `Bit ${digitPosition} (2^${digitPosition})`
  if (base === 4) return `Base-4 Digit ${digitPosition} (4^${digitPosition})`
  if (base === 8) return `Octal Digit ${digitPosition} (8^${digitPosition})`
  return `Hex Digit ${digitPosition} (16^${digitPosition})`
}

export function createEmptyRadixBuckets(
  base: RadixBase,
): RadixDistributionBucket[] {
  return Array.from({ length: base }, (_, digit) => ({
    digit,
    digitSymbol: formatDigitSymbol(digit),
    items: [],
  }))
}

/**
 * Verifies the LSD Radix Sort loop invariant after completing digit pass `digitPosition`
 * (exponent `exp`, total divisor `modulo = exp * base`):
 * all values in `items` are ordered ascending modulo `modulo`, with ties preserving
 * stability relative to `previousOrder` from before the pass.
 */
export function verifyRadixPassInvariant(
  previousOrder: readonly ArrayItemState[],
  nextOrder: readonly ArrayItemState[],
  exponent: number,
  base: number,
): { valid: boolean; note: string } {
  if (previousOrder.length !== nextOrder.length) {
    return {
      valid: false,
      note: `Length mismatch after pass: expected ${previousOrder.length}, got ${nextOrder.length}.`,
    }
  }
  const modulo = exponent * base
  const prevRank = new Map<string, number>()
  previousOrder.forEach((item, idx) => prevRank.set(item.id, idx))

  for (let i = 1; i < nextOrder.length; i++) {
    const left = nextOrder[i - 1]!
    const right = nextOrder[i]!
    const leftSuffix = left.value % modulo
    const rightSuffix = right.value % modulo
    if (rightSuffix < leftSuffix) {
      return {
        valid: false,
        note: `Suffix order violated at index ${i}: ${left.value} (mod ${modulo}=${leftSuffix}) > ${right.value} (mod ${modulo}=${rightSuffix}).`,
      }
    }
    if (
      rightSuffix === leftSuffix &&
      (prevRank.get(right.id) ?? 0) < (prevRank.get(left.id) ?? 0)
    ) {
      return {
        valid: false,
        note: `Stability violated for suffix ${rightSuffix} between ${left.value}#${left.initialIndex} and ${right.value}#${right.initialIndex}.`,
      }
    }
  }
  return {
    valid: true,
    note: `Pass invariant verified: all ${nextOrder.length} elements are stably ordered modulo ${modulo}.`,
  }
}

export function createInitialRadixSortState(
  inputItems: readonly ArrayItemState[],
  variant?: string,
): RadixSortState {
  const base = parseRadixBaseFromVariant(variant)
  const variantId = getRadixVariantId(base)
  return {
    phase: inputItems.length === 0 ? "completed" : "ready",
    base,
    variantId,
    maxValue: null,
    scannedMaxCount: 0,
    totalPasses: 0,
    passIndex: 0,
    exponent: 1,
    activeDigitPosition: 0,
    digitLabel: describeDigitPosition(0, base),
    working: inputItems.map((item) => ({ ...item })),
    output: new Array<ArrayItemState | null>(inputItems.length).fill(null),
    counts: [],
    originalFrequencies: [],
    completedPrefixSnapshot: [],
    buckets: createEmptyRadixBuckets(base),
    countSemanticMode: "zeroed",
    workingIndex: null,
    countIndex: null,
    outputIndex: null,
    activeExtractedValue: null,
    activeExtractedDigit: null,
    activeExtractionEquation: null,
    activePrefixRightIndex: null,
    activePrefixLeftIndex: null,
    lastPrefixEquation: null,
    lastPlacementNote: null,
    completedPasses: [],
    bufferRoleFlipped: false,
    bufferExchangeCount: 0,
    lastInvariant: null,
  }
}
