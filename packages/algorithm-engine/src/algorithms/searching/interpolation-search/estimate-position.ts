export const EQUAL_BOUNDARIES_EXPLANATION =
  "Both boundary values are equal. Interpolation is unnecessary because the remaining interval contains one distinct value."

export interface InterpolationEstimateInput {
  low: number
  high: number
  lowValue: number
  highValue: number
  target: number
}

export interface InterpolationEstimateSuccess {
  ok: true
  low: number
  high: number
  lowValue: number
  highValue: number
  target: number
  valueDifference: number
  indexSpan: number
  numerator: number
  denominator: number
  fractionalOffset: number
  continuousPosition: number
  estimatedOffset: number
  position: number
}

export interface InterpolationEstimateError {
  ok: false
  code:
    | "invalid-range"
    | "non-integer"
    | "out-of-range-target"
    | "zero-denominator"
    | "arithmetic-overflow"
    | "position-out-of-bounds"
  message: string
}

export type InterpolationEstimateOutcome =
  InterpolationEstimateSuccess | InterpolationEstimateError

/**
 * Computes exact floored integer interpolation position using BigInt intermediate arithmetic
 * so `(target - lowValue) * (high - low)` never loses floating-point precision or overflows.
 */
export function computeInterpolationEstimate(
  input: InterpolationEstimateInput,
): InterpolationEstimateOutcome {
  const { low, high, lowValue, highValue, target } = input
  if (
    !Number.isSafeInteger(low) ||
    !Number.isSafeInteger(high) ||
    !Number.isSafeInteger(lowValue) ||
    !Number.isSafeInteger(highValue) ||
    !Number.isSafeInteger(target)
  ) {
    return {
      ok: false,
      code: "non-integer",
      message: "Interpolation operands must all be safe integers.",
    }
  }
  if (low > high) {
    return {
      ok: false,
      code: "invalid-range",
      message: `Invalid active range [${low}, ${high}].`,
    }
  }
  if (target < lowValue || target > highValue) {
    return {
      ok: false,
      code: "out-of-range-target",
      message: `Target ${target} lies outside active boundary values [${lowValue}, ${highValue}].`,
    }
  }

  const denominator = highValue - lowValue
  if (denominator === 0) {
    return {
      ok: false,
      code: "zero-denominator",
      message: EQUAL_BOUNDARIES_EXPLANATION,
    }
  }
  if (!Number.isSafeInteger(denominator) || denominator < 0) {
    return {
      ok: false,
      code: "arithmetic-overflow",
      message:
        "Denominator overflowed safe integer range or violated monotonic order.",
    }
  }

  const valueDifference = target - lowValue
  const indexSpan = high - low

  const bigNumerator = BigInt(valueDifference) * BigInt(indexSpan)
  const bigDenominator = BigInt(denominator)
  // Both numerator >= 0 and denominator > 0 here because low <= high and lowValue <= target <= highValue
  const bigOffset = bigNumerator / bigDenominator
  const estimatedOffset = Number(bigOffset)
  const position = low + estimatedOffset

  const rawNumerator = Number(bigNumerator)
  if (
    !Number.isSafeInteger(rawNumerator) ||
    !Number.isSafeInteger(estimatedOffset) ||
    !Number.isSafeInteger(position)
  ) {
    return {
      ok: false,
      code: "arithmetic-overflow",
      message: "Intermediate numerator exceeded JS safe integer precision.",
    }
  }

  if (position < low || position > high) {
    return {
      ok: false,
      code: "position-out-of-bounds",
      message: `Estimated position ${position} fell outside [${low}, ${high}].`,
    }
  }

  const fractionalOffset = rawNumerator / denominator
  const continuousPosition = low + fractionalOffset

  return {
    ok: true,
    low,
    high,
    lowValue,
    highValue,
    target,
    valueDifference,
    indexSpan,
    numerator: rawNumerator,
    denominator,
    fractionalOffset,
    continuousPosition,
    estimatedOffset,
    position,
  }
}
