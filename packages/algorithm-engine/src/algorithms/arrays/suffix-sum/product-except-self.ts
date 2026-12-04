import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { ProductStrategy } from "../../../structures/arrays/suffix-sum-state"
import { assertSafeSuffixBigIntBits } from "./schema"

/**
 * Independent BigInt oracle verifying Product Except Self without division.
 */
export function computeProductExceptSelfOracle(values: readonly number[]): string[] {
  const n = values.length
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    let prod = 1n
    for (let j = 0; j < n; j++) {
      if (j !== i) {
        prod = assertSafeSuffixBigIntBits(
          prod * BigInt(values[j]!),
          `oracle product [${i}]`,
        )
      }
    }
    out.push(prod.toString())
  }
  return out
}

/**
 * Two-buffer educational strategy:
 * - Builds left[0..n-1] (exclusive prefix products)
 * - Builds right[0..n-1] (exclusive suffix products)
 * - Combines result[i] = left[i] * right[i]
 * Exact Section 52 metrics:
 * inputReads = 2n, prefixBufferWrites = n, suffixBufferWrites = n, bufferReads = 2n, outputWrites = n, multiplications = 3n.
 */
export function* executeProductTwoBuffersWithTrace(
  values: readonly number[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, string[], undefined> {
  const n = values.length
  const left = new Array<bigint>(n)
  const right = new Array<bigint>(n)
  const result = new Array<bigint>(n)

  let prefix = 1n
  for (let i = 0; i < n; i++) {
    const val = values[i]!
    left[i] = prefix
    prefix = assertSafeSuffixBigIntBits(
      prefix * BigInt(val),
      `two-buffer prefix pass index ${i}`,
    )
    yield context.record({
      type: "product.prefix.updated",
      locationKey: "product.prefix.multiply",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
        writes: 1,
        prefixBufferWrites: 1,
        prefixMultiplications: 1,
        multiplications: 1,
      },
      payload: {
        index: i,
        inputValue: val,
        writtenPrefix: left[i]!.toString(),
        nextPrefixAcc: prefix.toString(),
        strategy: "two-buffer",
      },
    })
  }

  let suffix = 1n
  for (let i = n - 1; i >= 0; i--) {
    const val = values[i]!
    right[i] = suffix
    suffix = assertSafeSuffixBigIntBits(
      suffix * BigInt(val),
      `two-buffer suffix pass index ${i}`,
    )
    yield context.record({
      type: "product.suffix.updated",
      locationKey: "product.suffix.multiply",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
        writes: 1,
        suffixBufferWrites: 1,
        suffixMultiplications: 1,
        multiplications: 1,
      },
      payload: {
        index: i,
        inputValue: val,
        writtenSuffix: right[i]!.toString(),
        nextSuffixAcc: suffix.toString(),
        strategy: "two-buffer",
      },
    })
  }

  for (let i = 0; i < n; i++) {
    const l = left[i]!
    const r = right[i]!
    const prod = assertSafeSuffixBigIntBits(
      l * r,
      `two-buffer combine index ${i}`,
    )
    result[i] = prod
    yield context.record({
      type: "product.output.combined",
      locationKey: "product.combine",
      metricDeltas: {
        reads: 2,
        bufferReads: 2,
        writes: 1,
        outputWrites: 1,
        combinationMultiplications: 1,
        multiplications: 1,
      },
      payload: {
        index: i,
        prefixValue: l.toString(),
        suffixValue: r.toString(),
        outputValue: prod.toString(),
        strategy: "two-buffer",
      },
    })
  }

  return result.map((x) => x.toString())
}

/**
 * Optimized two-pass in-place output reuse strategy:
 * Exact Section 52 metrics:
 * inputReads = 2n, outputReads = n, outputWrites = 2n,
 * prefixMultiplications = n, suffixMultiplications = n, combinationMultiplications = n, multiplications = 3n.
 */
export function* executeProductOptimizedWithTrace(
  values: readonly number[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, string[], undefined> {
  const n = values.length
  const result = new Array<bigint>(n)

  let prefix = 1n
  for (let i = 0; i < n; i++) {
    const val = values[i]!
    result[i] = prefix
    prefix = assertSafeSuffixBigIntBits(
      prefix * BigInt(val),
      `optimized prefix pass index ${i}`,
    )
    yield context.record({
      type: "product.prefix.updated",
      locationKey: "product.prefix.write",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
        writes: 1,
        outputWrites: 1,
        prefixMultiplications: 1,
        multiplications: 1,
      },
      payload: {
        index: i,
        inputValue: val,
        writtenPrefix: result[i]!.toString(),
        nextPrefixAcc: prefix.toString(),
        strategy: "optimized",
      },
    })
  }

  let suffix = 1n
  for (let i = n - 1; i >= 0; i--) {
    const val = values[i]!
    const prevPrefix = result[i]!
    const combined = assertSafeSuffixBigIntBits(
      prevPrefix * suffix,
      `optimized combine index ${i}`,
    )
    result[i] = combined
    suffix = assertSafeSuffixBigIntBits(
      suffix * BigInt(val),
      `optimized suffix update index ${i}`,
    )
    yield context.record({
      type: "product.suffix.updated",
      locationKey: "product.combine",
      metricDeltas: {
        reads: 2,
        inputReads: 1,
        outputReads: 1,
        writes: 1,
        outputWrites: 1,
        suffixMultiplications: 1,
        combinationMultiplications: 1,
        multiplications: 2,
      },
      payload: {
        index: i,
        inputValue: val,
        writtenSuffix: combined.toString(),
        nextSuffixAcc: suffix.toString(),
        strategy: "optimized",
      },
    })
  }

  return result.map((x) => x.toString())
}

export function* executeProductExceptSelfWithTrace(params: {
  values: readonly number[]
  strategy: ProductStrategy
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, string[], undefined> {
  const { values, strategy, context } = params
  if (strategy === "two-buffer") {
    return yield* executeProductTwoBuffersWithTrace(values, context)
  }
  return yield* executeProductOptimizedWithTrace(values, context)
}
