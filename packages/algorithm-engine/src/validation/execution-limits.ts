import type { ExecutionLimits } from "../core/contracts"

export const DEFAULT_EXECUTION_LIMITS: Readonly<ExecutionLimits> = {
  minArrayLength: 2,
  maxArrayLength: 128,
  maxGraphNodes: 100,
  maxGraphEdges: 500,
  maxMatrixRows: 50,
  maxMatrixCols: 50,
  maxTraceEvents: 100_000,
  maxTraceMemoryBytes: 32 * 1024 * 1024,
  generationTimeoutMs: 5_000,
}

export class ExecutionResourceLimitError extends Error {
  readonly code:
    | "LIMIT_ARRAY_SIZE"
    | "LIMIT_TRACE_EVENTS"
    | "LIMIT_TRACE_MEMORY"
    | "LIMIT_GENERATION_TIMEOUT"
  readonly limit: number
  readonly actual: number

  constructor(
    code:
      | "LIMIT_ARRAY_SIZE"
      | "LIMIT_TRACE_EVENTS"
      | "LIMIT_TRACE_MEMORY"
      | "LIMIT_GENERATION_TIMEOUT",
    message: string,
    limit: number,
    actual: number,
  ) {
    super(message)
    this.name = "ExecutionResourceLimitError"
    this.code = code
    this.limit = limit
    this.actual = actual
  }
}

export class ExecutionCancelledError extends Error {
  constructor(message = "Execution generation was cancelled.") {
    super(message)
    this.name = "ExecutionCancelledError"
  }
}

export function resolveExecutionLimits(
  overrides?: Partial<ExecutionLimits>,
): ExecutionLimits {
  return {
    ...DEFAULT_EXECUTION_LIMITS,
    ...overrides,
  }
}

/** Rough bounded memory estimate for an event envelope so long traces stay under 32 MB. */
export function estimateEventBytes(event: unknown): number {
  try {
    const encoded = JSON.stringify(event)
    return encoded ? encoded.length * 2 : 256
  } catch {
    return 512
  }
}
