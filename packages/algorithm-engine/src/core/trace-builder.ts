import type {
  AlgorithmDefinition,
  ExecutionLimits,
  MetricCounts,
  UniversalVisualizationState,
} from "./contracts"
import type { ExecutionEvent } from "./events"
import { ControlledExecutionContext } from "./execution-context"
import { cloneVisualizationState } from "./state-reducer"
import {
  ExecutionCancelledError,
  ExecutionResourceLimitError,
  resolveExecutionLimits,
} from "../validation/execution-limits"

export interface ExecutionCheckpoint<
  TState extends UniversalVisualizationState = UniversalVisualizationState,
> {
  /** Event index represented by this checkpoint (`-1` means initialState before any event). */
  stepIndex: number
  reason: "interval" | "semantic" | "initial"
  state: TState
}

export interface ExecutionTrace<
  TInput = unknown,
  TState extends UniversalVisualizationState = UniversalVisualizationState,
> {
  algorithmId: string
  algorithmVersion: number
  variant?: string
  validatedInput: TInput
  seed: number
  initialState: TState
  events: ExecutionEvent[]
  checkpoints: ExecutionCheckpoint<TState>[]
  checkpointInterval: number
  finalState: TState
  finalMetrics: MetricCounts
  estimatedMemoryBytes: number
  status: "completed" | "failed"
}

export type TraceGenerationOutcome<
  TInput = unknown,
  TState extends UniversalVisualizationState = UniversalVisualizationState,
> =
  | { ok: true; trace: ExecutionTrace<TInput, TState> }
  | {
      ok: false
      code:
        | "VALIDATION_ERROR"
        | "LIMIT_EXCEEDED"
        | "CANCELLED"
        | "EXECUTION_ERROR"
      message: string
    }

export function computeAdaptiveCheckpointInterval(
  elementCount: number,
  requested?: number,
): number {
  if (
    requested !== undefined &&
    Number.isInteger(requested) &&
    requested >= 10 &&
    requested <= 250
  ) {
    return requested
  }
  if (elementCount >= 80) return 100
  if (elementCount >= 32) return 75
  return 50
}

export function generateExecutionTrace<
  TInput,
  TState extends UniversalVisualizationState,
>(
  definition: AlgorithmDefinition<TInput, TState, ExecutionEvent>,
  rawInput: unknown,
  options: {
    seed?: number
    variant?: string
    checkpointInterval?: number
    limits?: Partial<ExecutionLimits>
    isCancelled?: () => boolean
    onProgress?: (eventCount: number) => void
  } = {},
): TraceGenerationOutcome<TInput, TState> {
  const parsed = definition.inputSchema.safeParse(rawInput)
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        parsed.error.issues[0]?.message ??
        "Algorithm input failed schema validation.",
    }
  }

  const validatedInput = parsed.data
  const seed = Number.isSafeInteger(options.seed)
    ? (options.seed as number)
    : 1337
  const variant = options.variant ?? definition.defaultVariant
  const mergedLimits = resolveExecutionLimits({
    ...definition.limits,
    ...options.limits,
  })
  const initialState = cloneVisualizationState(
    definition.createInitialState(validatedInput, seed, variant),
  ) as TState

  const checkpointInterval = computeAdaptiveCheckpointInterval(
    initialState.items.length,
    options.checkpointInterval,
  )

  const context = new ControlledExecutionContext({
    algorithmId: definition.id,
    algorithmVersion: definition.version,
    seed,
    limits: mergedLimits,
    isCancelled: options.isCancelled,
  })

  const events: ExecutionEvent[] = []
  const checkpoints: ExecutionCheckpoint<TState>[] = [
    {
      stepIndex: -1,
      reason: "initial",
      state: cloneVisualizationState(initialState) as TState,
    },
  ]

  let runningState = cloneVisualizationState(initialState) as TState

  try {
    const iterator = definition.execute(validatedInput, context, variant)
    for (const event of iterator) {
      context.checkCancelled()
      if (event.stepIndex !== events.length) {
        return {
          ok: false,
          code: "EXECUTION_ERROR",
          message: `Non-sequential event stepIndex ${event.stepIndex} (expected ${events.length}).`,
        }
      }
      events.push(event)
      runningState = cloneVisualizationState(
        definition.reduce(runningState, event),
      ) as TState

      const isPeriodicCheckpoint =
        event.stepIndex > 0 && (event.stepIndex + 1) % checkpointInterval === 0
      const isSemanticCheckpoint =
        Boolean(event.isCheckpointHint) || event.type === "checkpoint.created"

      if (isPeriodicCheckpoint || isSemanticCheckpoint) {
        checkpoints.push({
          stepIndex: event.stepIndex,
          reason: isSemanticCheckpoint ? "semantic" : "interval",
          state: cloneVisualizationState(runningState) as TState,
        })
      }

      if (options.onProgress && events.length % 250 === 0) {
        options.onProgress(events.length)
      }
    }

    return {
      ok: true,
      trace: {
        algorithmId: definition.id,
        algorithmVersion: definition.version,
        variant,
        validatedInput,
        seed,
        initialState,
        events,
        checkpoints,
        checkpointInterval,
        finalState: runningState,
        finalMetrics: { ...runningState.metrics },
        estimatedMemoryBytes: context.estimatedBytes,
        status: runningState.phase === "failed" ? "failed" : "completed",
      },
    }
  } catch (err) {
    if (err instanceof ExecutionCancelledError) {
      return { ok: false, code: "CANCELLED", message: err.message }
    }
    if (err instanceof ExecutionResourceLimitError) {
      return { ok: false, code: "LIMIT_EXCEEDED", message: err.message }
    }
    return {
      ok: false,
      code: "EXECUTION_ERROR",
      message:
        err instanceof Error
          ? err.message
          : "Unexpected failure while generating execution trace.",
    }
  }
}
