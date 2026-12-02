import type {
  AnyUnit,
  DistanceUnit,
  QuantityAnswer,
  QuantityDimension,
  QuantityValue,
  SolutionStep,
  SpeedUnit,
  TimeUnit,
} from "./contracts"
import {
  addRat,
  divRat,
  formatMixedDurationFromSeconds,
  formatRationalDecimal,
  formatRationalExactString,
  mulRat,
  parseDecimalOrFraction,
  rat,
  ratToNumber,
  serializeRational,
  type Rational,
} from "./rational"

export interface UnitDefinition {
  unit: AnyUnit
  symbol: string
  label: string
  pluralLabel: string
  dimension: QuantityDimension
  /** Exact conversion factor to canonical SI base unit (m, s, m/s, 1). */
  toBase: Rational
  aliases: readonly string[]
}

export const UNIT_DEFINITIONS: Readonly<Record<AnyUnit, UnitDefinition>> = {
  mm: {
    unit: "mm",
    symbol: "mm",
    label: "Millimetre",
    pluralLabel: "Millimetres",
    dimension: "distance",
    toBase: rat(1n, 1000n),
    aliases: ["mm", "millimetre", "millimetres", "millimeter", "millimeters"],
  },
  cm: {
    unit: "cm",
    symbol: "cm",
    label: "Centimetre",
    pluralLabel: "Centimetres",
    dimension: "distance",
    toBase: rat(1n, 100n),
    aliases: ["cm", "centimetre", "centimetres", "centimeter", "centimeters"],
  },
  m: {
    unit: "m",
    symbol: "m",
    label: "Metre",
    pluralLabel: "Metres",
    dimension: "distance",
    toBase: rat(1n, 1n),
    aliases: ["m", "metre", "metres", "meter", "meters"],
  },
  km: {
    unit: "km",
    symbol: "km",
    label: "Kilometre",
    pluralLabel: "Kilometres",
    dimension: "distance",
    toBase: rat(1000n, 1n),
    aliases: ["km", "kilometre", "kilometres", "kilometer", "kilometers", "kms"],
  },
  mi: {
    unit: "mi",
    symbol: "mi",
    label: "Mile",
    pluralLabel: "Miles",
    dimension: "distance",
    // Exact definition: 1 international mile = 1609.344 metres
    toBase: rat(1609344n, 1000n),
    aliases: ["mi", "mile", "miles"],
  },
  s: {
    unit: "s",
    symbol: "s",
    label: "Second",
    pluralLabel: "Seconds",
    dimension: "time",
    toBase: rat(1n, 1n),
    aliases: ["s", "sec", "secs", "second", "seconds"],
  },
  min: {
    unit: "min",
    symbol: "min",
    label: "Minute",
    pluralLabel: "Minutes",
    dimension: "time",
    toBase: rat(60n, 1n),
    aliases: ["min", "mins", "minute", "minutes"],
  },
  h: {
    unit: "h",
    symbol: "h",
    label: "Hour",
    pluralLabel: "Hours",
    dimension: "time",
    toBase: rat(3600n, 1n),
    aliases: ["h", "hr", "hrs", "hour", "hours"],
  },
  day: {
    unit: "day",
    symbol: "d",
    label: "Day",
    pluralLabel: "Days",
    dimension: "time",
    toBase: rat(86400n, 1n),
    aliases: ["d", "day", "days"],
  },
  mps: {
    unit: "mps",
    symbol: "m/s",
    label: "Metres per second",
    pluralLabel: "Metres per second",
    dimension: "speed",
    toBase: rat(1n, 1n),
    aliases: ["mps", "m/s", "m s^-1", "metres/sec", "meters/sec", "metres per second"],
  },
  kmph: {
    unit: "kmph",
    symbol: "km/h",
    label: "Kilometres per hour",
    pluralLabel: "Kilometres per hour",
    dimension: "speed",
    toBase: rat(5n, 18n),
    aliases: [
      "kmph",
      "km/h",
      "kph",
      "km/hr",
      "kilometres per hour",
      "kilometers per hour",
    ],
  },
  mph: {
    unit: "mph",
    symbol: "mph",
    label: "Miles per hour",
    pluralLabel: "Miles per hour",
    dimension: "speed",
    // Exact: 1609.344 m / 3600 s = 1397 / 3125 m/s
    toBase: rat(1609344n, 3_600_000n),
    aliases: ["mph", "mi/h", "miles/hour", "miles per hour"],
  },
  percent: {
    unit: "percent",
    symbol: "%",
    label: "Percent",
    pluralLabel: "Percent",
    dimension: "percent",
    toBase: rat(1n, 1n),
    aliases: ["%", "pct", "percent", "percentage"],
  },
  ratio: {
    unit: "ratio",
    symbol: "",
    label: "Ratio",
    pluralLabel: "Ratio",
    dimension: "ratio",
    toBase: rat(1n, 1n),
    aliases: ["ratio"],
  },
  unit: {
    unit: "unit",
    symbol: "",
    label: "Scalar",
    pluralLabel: "Scalar",
    dimension: "scalar",
    toBase: rat(1n, 1n),
    aliases: ["unit", "scalar"],
  },
}

export const DISTANCE_UNITS: readonly DistanceUnit[] = ["mm", "cm", "m", "km", "mi"]
export const TIME_UNITS: readonly TimeUnit[] = ["s", "min", "h", "day"]
export const SPEED_UNITS: readonly SpeedUnit[] = ["mps", "kmph", "mph"]

export function getUnitDefinition(unit: AnyUnit): UnitDefinition {
  const def = UNIT_DEFINITIONS[unit]
  if (!def) {
    throw new Error(`Unsupported unit "${String(unit)}".`)
  }
  return def
}

export function resolveUnitAlias(raw: string): AnyUnit | null {
  const normalized = raw.trim().toLowerCase()
  for (const def of Object.values(UNIT_DEFINITIONS)) {
    if (
      def.unit.toLowerCase() === normalized ||
      def.symbol.toLowerCase() === normalized ||
      def.aliases.includes(normalized)
    ) {
      return def.unit
    }
  }
  return null
}

export function assertSameDimension(a: AnyUnit, b: AnyUnit): QuantityDimension {
  const defA = getUnitDefinition(a)
  const defB = getUnitDefinition(b)
  if (defA.dimension !== defB.dimension) {
    throw new Error(
      `Incompatible unit dimensions: "${defA.symbol}" (${defA.dimension}) and "${defB.symbol}" (${defB.dimension}).`,
    )
  }
  return defA.dimension
}

export function toBaseUnit(value: Rational, unit: AnyUnit): Rational {
  return mulRat(value, getUnitDefinition(unit).toBase)
}

export function fromBaseUnit(baseValue: Rational, targetUnit: AnyUnit): Rational {
  return divRat(baseValue, getUnitDefinition(targetUnit).toBase)
}

export function convertQuantityRational(
  value: Rational,
  fromUnit: AnyUnit,
  toUnit: AnyUnit,
): Rational {
  assertSameDimension(fromUnit, toUnit)
  if (fromUnit === toUnit) return value
  const base = toBaseUnit(value, fromUnit)
  return fromBaseUnit(base, toUnit)
}

export function makeQuantityValue(value: Rational, unit: AnyUnit): QuantityValue {
  const def = getUnitDefinition(unit)
  return {
    value: serializeRational(value),
    unit,
    dimension: def.dimension,
  }
}

export function buildQuantityAnswer(
  value: Rational,
  unit: AnyUnit,
  maxDecimals = 4,
): QuantityAnswer {
  const def = getUnitDefinition(unit)
  const dec = formatRationalDecimal(value, maxDecimals)
  const suffix = def.symbol ? ` ${def.symbol}` : ""
  const formatted = `${dec.text}${suffix}`

  const alternates: { label: string; unit?: AnyUnit; text: string }[] = []
  if (value.d !== 1n) {
    alternates.push({
      label: "Exact fraction",
      unit,
      text: `${formatRationalExactString(value)}${suffix}`,
    })
  }
  if (def.dimension === "time") {
    const secs = toBaseUnit(value, unit)
    alternates.push({
      label: "Mixed time",
      text: formatMixedDurationFromSeconds(secs),
    })
  }
  if (unit === "kmph") {
    const mps = convertQuantityRational(value, "kmph", "mps")
    const mpsFmt = formatRationalDecimal(mps, 3)
    alternates.push({
      label: "Metres per second",
      unit: "mps",
      text: `${mpsFmt.isApproximate ? "≈ " : ""}${mpsFmt.text} m/s`,
    })
  } else if (unit === "mps") {
    const kmph = convertQuantityRational(value, "mps", "kmph")
    const kmphFmt = formatRationalDecimal(kmph, 3)
    alternates.push({
      label: "Kilometres per hour",
      unit: "kmph",
      text: `${kmphFmt.isApproximate ? "≈ " : ""}${kmphFmt.text} km/h`,
    })
  }

  return {
    value: serializeRational(value),
    unit,
    dimension: def.dimension,
    formatted,
    isApproximate: dec.isApproximate,
    alternateDisplays: alternates.length > 0 ? alternates : undefined,
  }
}

export function convertQuantityWithSteps(
  rawValue: number | string,
  fromUnit: AnyUnit,
  toUnit: AnyUnit,
): {
  converted: Rational
  answer: QuantityAnswer
  factor: Rational
  steps: readonly SolutionStep[]
} {
  const dim = assertSameDimension(fromUnit, toUnit)
  const input = parseDecimalOrFraction(rawValue)
  const fromDef = getUnitDefinition(fromUnit)
  const toDef = getUnitDefinition(toUnit)
  const factor = divRat(fromDef.toBase, toDef.toBase)
  const converted = mulRat(input, factor)
  const answer = buildQuantityAnswer(converted, toUnit, 4)

  const steps: SolutionStep[] = [
    {
      id: "unit-identify",
      title: "Identify dimensions & conversion factor",
      explanation: `Convert ${formatRationalExactString(input)} ${fromDef.symbol} (${dim}) to ${toDef.symbol} using exact factor ${formatRationalExactString(factor)}.`,
      latex: `\\text{factor} = ${serializeRational(factor).latex}`,
    },
    {
      id: "unit-multiply",
      title: "Multiply by exact rational factor",
      explanation:
        fromUnit === "kmph" && toUnit === "mps"
          ? "Since 1 km = 1000 m and 1 h = 3600 s, multiply km/h by 1000/3600 = 5/18."
          : fromUnit === "mps" && toUnit === "kmph"
            ? "Multiply m/s by 3600/1000 = 18/5 to convert to km/h."
            : `Multiply ${formatRationalExactString(input)} by ${formatRationalExactString(factor)}.`,
      latex: `${serializeRational(input).latex} \\times ${serializeRational(factor).latex} = ${serializeRational(converted).latex}`,
    },
    {
      id: "unit-result",
      title: "Converted quantity",
      explanation: `Final result is ${answer.isApproximate ? `approximately ${answer.formatted}` : answer.formatted} (exact: ${formatRationalExactString(converted)} ${toDef.symbol}).`,
      latex: `${serializeRational(converted).latex}\\text{ ${toDef.symbol}}`,
    },
  ]

  return { converted, answer, factor, steps }
}

/**
 * Parses compound time expressions such as "2 hours 30 minutes", "1h 15m",
 * or scalar strings "2.5 h", returning total seconds in exact rational form.
 */
export function parseFlexibleQuantityInput(
  raw: string,
  expectedDimension?: QuantityDimension,
): { value: Rational; unit: AnyUnit; dimension: QuantityDimension } | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  // Handle compound durations like "2 hours 30 minutes" or "1h 20m 15s"
  if (!expectedDimension || expectedDimension === "time") {
    const segmentRegex =
      /([+-]?(?:\d+(?:\.\d+)?|\d+\/\d+))\s*(days?|d|hours?|hrs?|h|minutes?|mins?|min|m|seconds?|secs?|s)\b/gi
    const matches = [...trimmed.matchAll(segmentRegex)]
    if (matches.length > 0) {
      const rebuilt = matches.map((m) => m[0]).join(" ").replace(/\s+/g, " ")
      if (rebuilt.length >= trimmed.replace(/\s+/g, " ").length * 0.6) {
        let totalSeconds = rat(0n, 1n)
        let firstUnit: TimeUnit = "s"
        for (let i = 0; i < matches.length; i += 1) {
          const num = parseDecimalOrFraction(matches[i]![1]!)
          const token = matches[i]![2]!.toLowerCase()
          const unit: TimeUnit =
            token.startsWith("d")
              ? "day"
              : token.startsWith("h")
                ? "h"
                : token.startsWith("m")
                  ? "min"
                  : "s"
          if (i === 0) firstUnit = unit
          totalSeconds = addRat(totalSeconds, toBaseUnit(num, unit))
        }
        return {
          value: fromBaseUnit(totalSeconds, firstUnit),
          unit: firstUnit,
          dimension: "time",
        }
      }
    }
  }

  // Handle single value + unit like "20 m/s" or "150 km" or "1/2 hour"
  const singleRegex =
    /^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+|\d+\s*\/\s*\d+))\s*([a-zA-Z/%][a-zA-Z0-9/^-]*(?:\s+[a-zA-Z]+)*)?\s*$/
  const m = singleRegex.exec(trimmed)
  if (!m) return null

  const numericStr = m[1]!.replace(/\s+/g, "")
  let value: Rational
  try {
    value = parseDecimalOrFraction(numericStr)
  } catch {
    return null
  }

  const rawUnit = m[2]?.trim()
  if (!rawUnit) {
    return {
      value,
      unit: expectedDimension === "percent" ? "percent" : "unit",
      dimension: expectedDimension ?? "scalar",
    }
  }

  const resolved = resolveUnitAlias(rawUnit)
  if (!resolved) return null
  const def = getUnitDefinition(resolved)
  return {
    value,
    unit: resolved,
    dimension: def.dimension,
  }
}

export function formatNumberWithUnit(num: number, unit: AnyUnit, decimals = 2): string {
  const def = getUnitDefinition(unit)
  const rounded = Number.isInteger(num) ? String(num) : Number(num.toFixed(decimals)).toString()
  return def.symbol ? `${rounded} ${def.symbol}` : rounded
}

export function baseMetersToUnit(meters: number, unit: DistanceUnit): number {
  return meters / ratToNumber(getUnitDefinition(unit).toBase)
}
