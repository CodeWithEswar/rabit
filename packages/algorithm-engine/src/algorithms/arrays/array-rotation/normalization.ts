import type { RotationDirection } from "../../../structures/arrays/array-rotation-state"
import { positiveModulo } from "../../../structures/math/positive-modulo"

export interface NormalizedRotationSpec {
  logicalLength: number
  requestedDistance: number
  normalizedDistance: number
  effectiveLeftDistance: number
  direction: RotationDirection
  isNoOp: boolean
  noOpReason?: "empty" | "singleton" | "zero-distance"
}

/**
 * Normalizes signed distance into [0, n - 1] and converts right rotation cleanly
 * into effective left rotation d = (n - k) mod n, while preserving requested direction.
 */
export function normalizeRotationParameters(params: {
  length: number
  distance: number
  direction: RotationDirection
}): NormalizedRotationSpec {
  const { length: n, distance, direction } = params
  if (n <= 0) {
    return {
      logicalLength: 0,
      requestedDistance: distance,
      normalizedDistance: 0,
      effectiveLeftDistance: 0,
      direction,
      isNoOp: true,
      noOpReason: "empty",
    }
  }
  if (n === 1) {
    return {
      logicalLength: 1,
      requestedDistance: distance,
      normalizedDistance: 0,
      effectiveLeftDistance: 0,
      direction,
      isNoOp: true,
      noOpReason: "singleton",
    }
  }

  const k = positiveModulo(distance, n)
  const effectiveLeftDistance =
    direction === "left" ? k : positiveModulo(n - k, n)

  if (k === 0) {
    return {
      logicalLength: n,
      requestedDistance: distance,
      normalizedDistance: 0,
      effectiveLeftDistance: 0,
      direction,
      isNoOp: true,
      noOpReason: "zero-distance",
    }
  }

  return {
    logicalLength: n,
    requestedDistance: distance,
    normalizedDistance: k,
    effectiveLeftDistance,
    direction,
    isNoOp: false,
  }
}

export function mapDestinationToSource(
  destinationIndex: number,
  n: number,
  k: number,
  direction: RotationDirection,
): number {
  return direction === "left"
    ? positiveModulo(destinationIndex + k, n)
    : positiveModulo(destinationIndex - k, n)
}

export function mapSourceToDestination(
  sourceIndex: number,
  n: number,
  k: number,
  direction: RotationDirection,
): number {
  return direction === "left"
    ? positiveModulo(sourceIndex - k, n)
    : positiveModulo(sourceIndex + k, n)
}
