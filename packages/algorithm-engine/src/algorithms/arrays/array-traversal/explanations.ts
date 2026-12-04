import type {
  TraversalDirection,
  TraversalOperation,
} from "../../../structures/arrays/array-traversal-state"

export function explainTraversalStart(
  n: number,
  direction: TraversalDirection,
  stride: number,
  operation: TraversalOperation,
): string {
  return `Starting ${direction} array traversal (n = ${n}, stride = ${stride}, operation = ${operation}).`
}
