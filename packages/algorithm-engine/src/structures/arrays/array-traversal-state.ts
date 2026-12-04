export type TraversalDirection = "forward" | "reverse"

export type TraversalOperation =
  | "visit"
  | "sum"
  | "count"
  | "min"
  | "max"
  | "average"
  | "count-matching"

export type TraversalAccumulator =
  | { operation: "visit" }
  | { operation: "sum"; sum: number; additions: number }
  | { operation: "count"; count: number }
  | {
      operation: "min"
      minimum: number | null
      minIndex: number | null
      candidateCount: number
    }
  | {
      operation: "max"
      maximum: number | null
      maxIndex: number | null
      candidateCount: number
    }
  | {
      operation: "average"
      sum: number
      count: number
      average: number | null
      additions: number
      divided: boolean
    }
  | {
      operation: "count-matching"
      target: number
      matchCount: number
      matchingIndices: number[]
    }

export type TraversalResult =
  | {
      operation: "visit"
      visitedCount: number
      visitedIndices: number[]
      visitedValues: number[]
    }
  | {
      operation: "sum"
      sum: number
      visitedCount: number
      visitedIndices: number[]
      visitedValues: number[]
    }
  | {
      operation: "count"
      count: number
      visitedIndices: number[]
      visitedValues: number[]
    }
  | {
      operation: "min"
      minimum: number | null
      minIndex: number | null
      visitedCount: number
      visitedIndices: number[]
      visitedValues: number[]
    }
  | {
      operation: "max"
      maximum: number | null
      maxIndex: number | null
      visitedCount: number
      visitedIndices: number[]
      visitedValues: number[]
    }
  | {
      operation: "average"
      average: number | null
      sum: number
      count: number
      visitedIndices: number[]
      visitedValues: number[]
    }
  | {
      operation: "count-matching"
      target: number
      matchCount: number
      matchingIndices: number[]
      visitedCount: number
      visitedIndices: number[]
      visitedValues: number[]
    }

export interface TraversalOperationDetails {
  label: string
  formula?: string
  detail: string
  previousValue?: string
  currentValue?: string
  nextValue?: string
}

export interface TraversalHistoryRow {
  stepIndex: number
  index: number | null
  value: number | null
  operation: TraversalOperation
  accumulatorSummary: string
  explanation: string
}

export interface ArrayTraversalVisualizationState {
  direction: TraversalDirection
  stride: number
  operation: TraversalOperation
  target?: number
  scheduledIndices: number[]
  skippedIndices: number[]
  visitedIndices: number[]
  completedVisitedIndices: number[]
  visitedValues: number[]
  visitedCount: number
  currentIndex: number | null
  nextIndex: number | null
  currentValue: number | null
  accumulator: TraversalAccumulator
  result: TraversalResult | null
  lastOperationDetails: TraversalOperationDetails | null
  history: TraversalHistoryRow[]
  inputUnchanged: boolean
}
