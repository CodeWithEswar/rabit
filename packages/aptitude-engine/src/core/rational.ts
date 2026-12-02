import type { SerializedRational } from "./contracts"

export interface Rational {
  readonly n: bigint
  readonly d: bigint
}

const MAX_ABS_INPUT = 1e12
const MAX_SAFE_DIGITS = 36

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y !== 0n) {
    const t = x % y
    x = y
    y = t
  }
  return x === 0n ? 1n : x
}

export function lcmBigInt(a: bigint, b: bigint): bigint {
  const x = a < 0n ? -a : a
  const y = b < 0n ? -b : b
  if (x === 0n || y === 0n) return 0n
  return (x / gcdBigInt(x, y)) * y
}

export function rat(n: bigint, d: bigint = 1n): Rational {
  if (d === 0n) {
    throw new Error("Denominator cannot be zero.")
  }
  if (n === 0n) {
    return { n: 0n, d: 1n }
  }
  const sign = d < 0n ? -1n : 1n
  const num = n * sign
  const den = d * sign
  const g = gcdBigInt(num, den)
  const nn = num / g
  const dd = den / g
  if (
    nn.toString().replace("-", "").length > MAX_SAFE_DIGITS ||
    dd.toString().length > MAX_SAFE_DIGITS
  ) {
    // Bound extreme chained denominators cleanly without losing practical precision
    const scaled = Math.round((Number(nn) / Number(dd)) * 1_000_000_000)
    if (Number.isFinite(scaled)) {
      const sg = gcdBigInt(BigInt(scaled), 1_000_000_000n)
      return {
        n: BigInt(scaled) / sg,
        d: 1_000_000_000n / sg,
      }
    }
    throw new Error("Rational magnitude exceeded supported bounds.")
  }
  return { n: nn, d: dd }
}

export const RAT_ZERO: Rational = { n: 0n, d: 1n }
export const RAT_ONE: Rational = { n: 1n, d: 1n }

export function parseDecimalOrFraction(input: number | string): Rational {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new Error("Numeric value must be finite.")
    }
    if (Math.abs(input) > MAX_ABS_INPUT) {
      throw new Error(`Magnitude exceeds supported limit (${MAX_ABS_INPUT}).`)
    }
    if (Number.isInteger(input)) {
      return rat(BigInt(input), 1n)
    }
    const clean = input.toPrecision(12)
    return parseDecimalOrFraction(clean)
  }

  const trimmed = input.trim().replace(/,/g, "")
  if (!trimmed) {
    throw new Error("Numeric input is empty.")
  }

  // Exact fraction "a/b"
  if (trimmed.includes("/")) {
    const parts = trimmed.split("/")
    if (parts.length !== 2) {
      throw new Error(`Malformed fraction "${input}".`)
    }
    const left = parseDecimalOrFraction(parts[0]!)
    const right = parseDecimalOrFraction(parts[1]!)
    if (right.n === 0n) {
      throw new Error("Division by zero in fraction.")
    }
    return divRat(left, right)
  }

  // Scientific / standard decimal notation
  const match = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(
    trimmed,
  )
  if (!match) {
    throw new Error(`Malformed numeric input "${input}".`)
  }
  const sign = match[1] === "-" ? -1n : 1n
  const intPart = match[2] ?? "0"
  const fracPart = match[3] ?? match[4] ?? ""
  const exp = match[5] ? Number.parseInt(match[5], 10) : 0
  if (!Number.isFinite(exp) || Math.abs(exp) > 15) {
    throw new Error("Exponent out of supported range.")
  }

  const digits = `${intPart}${fracPart}`.replace(/^0+/, "") || "0"
  if (digits === "0") return RAT_ZERO

  const scale = exp - fracPart.length
  let value: Rational
  if (scale >= 0) {
    value = rat(sign * BigInt(digits) * 10n ** BigInt(scale), 1n)
  } else {
    value = rat(sign * BigInt(digits), 10n ** BigInt(-scale))
  }

  const approx = ratToNumber(value)
  if (!Number.isFinite(approx) || Math.abs(approx) > MAX_ABS_INPUT) {
    throw new Error(`Magnitude exceeds supported limit (${MAX_ABS_INPUT}).`)
  }
  return value
}

export function fromSerializedRational(sr: SerializedRational): Rational {
  return rat(BigInt(sr.numerator), BigInt(sr.denominator))
}

export function addRat(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d)
}

export function subRat(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d)
}

export function mulRat(a: Rational, b: Rational): Rational {
  return rat(a.n * b.n, a.d * b.d)
}

export function divRat(a: Rational, b: Rational): Rational {
  if (b.n === 0n) {
    throw new Error("Division by zero.")
  }
  return rat(a.n * b.d, a.d * b.n)
}

export function absRat(a: Rational): Rational {
  return a.n < 0n ? { n: -a.n, d: a.d } : a
}

export function negRat(a: Rational): Rational {
  return a.n === 0n ? a : { n: -a.n, d: a.d }
}

export function cmpRat(a: Rational, b: Rational): -1 | 0 | 1 {
  const diff = a.n * b.d - b.n * a.d
  if (diff < 0n) return -1
  if (diff > 0n) return 1
  return 0
}

export function eqRat(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d
}

/**
 * Exact LCM of two positive rationals: LCM(a/b, c/d) = LCM(a, c) / GCD(b, d).
 */
export function lcmPositiveRationals(a: Rational, b: Rational): Rational {
  if (a.n <= 0n || b.n <= 0n) {
    throw new Error("LCM requires positive rationals.")
  }
  return rat(lcmBigInt(a.n, b.n), gcdBigInt(a.d, b.d))
}

export function ratToNumber(r: Rational): number {
  return Number(r.n) / Number(r.d)
}

export function isTerminatingDecimalDenominator(d: bigint): boolean {
  let rem = d < 0n ? -d : d
  while (rem % 2n === 0n) rem /= 2n
  while (rem % 5n === 0n) rem /= 5n
  return rem === 1n
}

export function formatRationalDecimal(
  r: Rational,
  maxDecimals = 4,
): { text: string; isApproximate: boolean } {
  if (r.n === 0n) return { text: "0", isApproximate: false }
  if (r.d === 1n) return { text: r.n.toString(), isApproximate: false }

  const val = ratToNumber(r)
  const terminating = isTerminatingDecimalDenominator(r.d)
  const fixed = Number(val.toFixed(maxDecimals))
  // Reconstruct canonical rational for fixed decimal to test exactness
  let exactMatch = false
  try {
    exactMatch = terminating && eqRat(r, parseDecimalOrFraction(fixed))
  } catch {
    exactMatch = false
  }
  const text = fixed.toString()
  return {
    text,
    isApproximate: !exactMatch,
  }
}

export function formatRationalExactString(r: Rational): string {
  if (r.d === 1n) return r.n.toString()
  return `${r.n.toString()}/${r.d.toString()}`
}

export function formatRationalLatex(r: Rational): string {
  if (r.d === 1n) return r.n.toString()
  if (r.n < 0n) {
    return `-\\frac{${(-r.n).toString()}}{${r.d.toString()}}`
  }
  return `\\frac{${r.n.toString()}}{${r.d.toString()}}`
}

export function serializeRational(r: Rational): SerializedRational {
  return {
    numerator: r.n.toString(),
    denominator: r.d.toString(),
    decimal: ratToNumber(r),
    exactString: formatRationalExactString(r),
    latex: formatRationalLatex(r),
    isFraction: r.d !== 1n,
  }
}

export function formatMixedDurationFromSeconds(seconds: Rational): string {
  const totalSec = Math.round(ratToNumber(absRat(seconds)))
  const prefix = seconds.n < 0n ? "-" : ""
  if (totalSec === 0) return "0 s"
  const days = Math.floor(totalSec / 86400)
  const hrs = Math.floor((totalSec % 86400) / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  const parts: string[] = []
  if (days > 0) parts.push(`${days} d`)
  if (hrs > 0) parts.push(`${hrs} h`)
  if (mins > 0) parts.push(`${mins} min`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs} s`)
  return `${prefix}${parts.join(" ")}`
}
