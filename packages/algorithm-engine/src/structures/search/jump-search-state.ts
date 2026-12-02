export type JumpStrategy = "automatic" | "custom"

export type JumpSearchPhase =
  | "ready"
  | "initializing"
  | "jumping"
  | "scanning"
  | "found"
  | "not-found"
  | "completed"

export type JumpBlockStatus =
  | "unvisited"
  | "active"
  | "eliminated"
  | "candidate"
  | "scanned"

export interface JumpBlock {
  index: number
  start: number
  end: number
  endpoint: number
  length: number
  status: JumpBlockStatus
}

export interface JumpSearchResult {
  found: boolean
  index: number
  jumpSize: number | null
  candidateBlock: {
    start: number
    end: number
  } | null
}

export interface JumpSearchComparison {
  index: number
  value: number
  target: number
  operator: "<" | "===" | ">"
  passed: boolean
  phase: "jump" | "scan"
}

export interface JumpSearchHistoryEntry {
  id: string
  stepIndex: number
  kind: "jump" | "scan" | "result"
  blockIndex: number
  blockStart: number
  blockEnd: number
  endpointIndex: number
  index: number
  value: number | null
  target: number
  predicateText: string
  predicateResult: boolean | null
  note: string
}

export interface JumpSearchVisualizationState {
  target: number
  strategy: JumpStrategy
  jumpSize: number | null
  customJumpSize: number | null
  arrayLength: number
  blockCount: number
  phase: JumpSearchPhase
  currentBlockIndex: number | null
  previousEndpointIndex: number | null
  blockStart: number | null
  blockEnd: number | null
  endpointIndex: number | null
  scanIndex: number | null
  candidateBlock: { start: number; end: number } | null
  blocks: JumpBlock[]
  eliminatedBlocks: number[]
  eliminatedIndices: number[]
  probedIndices: number[]
  endpointProbedIndices: number[]
  scanProbedIndices: number[]
  activeComparison: JumpSearchComparison | null
  result: JumpSearchResult | null
  history: JumpSearchHistoryEntry[]
  jumpArc: { fromIndex: number | null; toIndex: number; blockIndex: number } | null
}
