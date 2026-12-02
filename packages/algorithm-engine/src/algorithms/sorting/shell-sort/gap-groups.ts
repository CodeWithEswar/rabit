import type { GapGroup } from "../../../structures/shell/shell-state"

export function getGapGroups(n: number, gap: number): number[][] {
  if (n <= 0 || gap <= 0) return []
  return Array.from({ length: gap }, (_, remainder) => {
    const indices: number[] = []
    for (let i = remainder; i < n; i += gap) {
      indices.push(i)
    }
    return indices
  })
}

export function buildGapGroupStates(
  values: readonly number[],
  gap: number,
): GapGroup[] {
  const rawGroups = getGapGroups(values.length, gap)
  return rawGroups.map((indices, remainder) => ({
    remainder,
    indices,
    sorted: isIndicesSorted(values, indices),
  }))
}

export function isIndicesSorted(
  values: readonly number[],
  indices: readonly number[],
): boolean {
  for (let k = 1; k < indices.length; k++) {
    const prev = values[indices[k - 1]!]
    const curr = values[indices[k]!]
    if (prev !== undefined && curr !== undefined && prev > curr) {
      return false
    }
  }
  return true
}

export interface GapConnectionEdge {
  from: number
  to: number
  remainder: number
}

export function getGapConnectionEdges(
  n: number,
  gap: number,
): GapConnectionEdge[] {
  if (n <= 1 || gap <= 0 || gap >= n) return []
  const edges: GapConnectionEdge[] = []
  for (let remainder = 0; remainder < gap; remainder++) {
    for (let idx = remainder + gap; idx < n; idx += gap) {
      edges.push({
        from: idx - gap,
        to: idx,
        remainder,
      })
    }
  }
  return edges
}
