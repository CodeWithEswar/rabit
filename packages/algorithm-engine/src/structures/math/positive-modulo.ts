/**
 * Computes canonical non-negative mathematical modulo in [0, modulus - 1].
 * Validates integer finite inputs and strictly positive modulus to prevent division by zero.
 */
export function positiveModulo(value: number, modulus: number): number {
  if (!Number.isFinite(modulus) || !Number.isInteger(modulus) || modulus <= 0) {
    throw new RangeError(
      `positiveModulo requires a positive integer modulus; received ${String(modulus)}.`,
    )
  }
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new RangeError(
      `positiveModulo requires a finite integer value; received ${String(value)}.`,
    )
  }
  const result = ((value % modulus) + modulus) % modulus
  return result === 0 ? 0 : result
}
