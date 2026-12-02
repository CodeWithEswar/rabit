import type { AnyUnit, QuantityDimension, SolverOutcome } from "./contracts"
import { parseDecimalOrFraction, ratToNumber, type Rational } from "./rational"
import { getUnitDefinition } from "./units"

export function invalidOutcome<TData = unknown>(
  message: string,
  status: SolverOutcome<TData>["status"] = "invalid_input",
): SolverOutcome<TData> {
  return { status, message }
}

export function parseValidatedQuantity(
  raw: number | string,
  options: {
    label: string
    unit: AnyUnit
    expectedDimension: QuantityDimension
    allowZero?: boolean
    minPositive?: boolean
  },
): { ok: true; value: Rational } | { ok: false; error: string } {
  const def = getUnitDefinition(options.unit)
  if (def.dimension !== options.expectedDimension) {
    return {
      ok: false,
      error: `${options.label}: unit "${def.symbol}" has dimension "${def.dimension}", expected "${options.expectedDimension}".`,
    }
  }

  let parsed: Rational
  try {
    parsed = parseDecimalOrFraction(raw)
  } catch (err) {
    return {
      ok: false,
      error: `${options.label}: ${err instanceof Error ? err.message : "Invalid numeric input."}`,
    }
  }

  const num = ratToNumber(parsed)
  if (!Number.isFinite(num)) {
    return { ok: false, error: `${options.label}: value must be finite.` }
  }
  if (parsed.n < 0n) {
    return {
      ok: false,
      error: `${options.label}: physical ${options.expectedDimension} cannot be negative.`,
    }
  }
  if (options.minPositive && parsed.n === 0n) {
    return {
      ok: false,
      error: `${options.label}: must be strictly greater than zero.`,
    }
  }
  if (!options.allowZero && !options.minPositive && parsed.n === 0n) {
    return {
      ok: false,
      error: `${options.label}: zero is not permitted here.`,
    }
  }

  return { ok: true, value: parsed }
}
