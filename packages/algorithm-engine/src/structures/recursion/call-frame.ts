export type RecursionFramePhase =
  | "entered"
  | "base-case"
  | "left-recursion"
  | "right-recursion"
  | "merging"
  | "partitioning"
  | "returning"

export type RecursionBranchSide = "root" | "left" | "right"

export type RecursionNodeStatus =
  | "pending"
  | "active"
  | "selecting-pivot"
  | "partitioning"
  | "pivot-finalized"
  | "waiting"
  | "merging"
  | "completed"

export interface RecursionFrame {
  id: string
  parentId: string | null
  depth: number
  functionName: string
  lo: number
  hi: number
  mid: number | null
  phase: RecursionFramePhase
  side: RecursionBranchSide
  pivotValue?: number | null
  finalizedPivotIndex?: number | null
}

export interface RecursionNodeState {
  id: string
  parentId: string | null
  childIds: string[]
  lo: number
  hi: number
  mid: number | null
  depth: number
  status: RecursionNodeStatus
  values: number[]
  side: RecursionBranchSide
  completedAtStep?: number
  pivotValue?: number | null
  finalizedPivotIndex?: number | null
  balanceScore?: number | null
}

/**
 * Generates deterministic hierarchical frame IDs so reverse playback, checkpoints,
 * and cross-worker traces always agree without random identifiers.
 */
export function createRecursionFrameId(
  functionName: string,
  depth: number,
  lo: number,
  hi: number,
  side: RecursionBranchSide = "root",
): string {
  return `${functionName}:d${depth}:${side}:[${lo},${hi})`
}
