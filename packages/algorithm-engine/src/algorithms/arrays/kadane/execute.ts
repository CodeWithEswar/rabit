import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { executeBruteForceKadane } from "./brute-force"
import { executeCircularKadane } from "./circular-kernel"
import { executeDivideAndConquerKadane } from "./divide-and-conquer"
import { executeLinearKadane } from "./linear-kernel"
import { executePrefixMinimumKadane } from "./prefix-minimum"
import { kadaneInputSchema, type KadaneInput } from "./schema"

export function* executeKadane(
  input: KadaneInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variantOverride?: string,
): Generator<ExecutionEvent, void, void> {
  const isVariantId =
    variantOverride === "space-optimized" ||
    variantOverride === "dp-table" ||
    variantOverride === "prefix-minimum" ||
    variantOverride === "divide-and-conquer" ||
    variantOverride === "quadratic-brute-force" ||
    variantOverride === "cubic-brute-force"

  const effectiveVariant = isVariantId ? variantOverride : input.variant
  const effectiveMode =
    (variantOverride === "minimum-subarray" ||
      variantOverride === "maximum-circular-subarray" ||
      (variantOverride === "maximum-subarray" && !input?.mode))
      ? variantOverride
      : input.mode

  const parsed = kadaneInputSchema.parse({
    ...input,
    mode: effectiveMode,
    variant: effectiveVariant,
  })

  if (parsed.mode === "maximum-circular-subarray") {
    yield* executeCircularKadane(parsed, context)
    return
  }

  switch (parsed.variant) {
    case "space-optimized":
    case "dp-table":
      yield* executeLinearKadane(parsed, context)
      return
    case "prefix-minimum":
      yield* executePrefixMinimumKadane(parsed, context)
      return
    case "divide-and-conquer":
      yield* executeDivideAndConquerKadane(parsed, context)
      return
    case "quadratic-brute-force":
    case "cubic-brute-force":
      yield* executeBruteForceKadane(parsed, context)
      return
  }
}
