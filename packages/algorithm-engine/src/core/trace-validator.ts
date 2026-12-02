import type { UniversalVisualizationState } from "./contracts"
import type { ExecutionTrace } from "./trace-builder"
import { EXECUTION_EVENT_TYPES } from "./events"

export interface TraceValidationResult {
  valid: boolean
  errors: string[]
}

const VALID_EVENT_SET = new Set<string>(EXECUTION_EVENT_TYPES)

export function validateExecutionTrace<
  TInput,
  TState extends UniversalVisualizationState,
>(trace: ExecutionTrace<TInput, TState>): TraceValidationResult {
  const errors: string[] = []

  if (!trace.algorithmId || trace.algorithmVersion < 1) {
    errors.push("Trace is missing a valid algorithmId or version.")
  }

  for (let i = 0; i < trace.events.length; i++) {
    const evt = trace.events[i]!
    if (evt.stepIndex !== i) {
      errors.push(`Event at position ${i} has mismatched stepIndex ${evt.stepIndex}.`)
      break
    }
    if (!VALID_EVENT_SET.has(evt.type)) {
      errors.push(`Unsupported execution event type "${evt.type}" at step ${i}.`)
      break
    }
    if (!evt.id || !evt.explanation?.summary) {
      errors.push(`Event ${i} is missing required identifier or explanation.`)
      break
    }
  }

  let prevCpStep = -2
  for (const cp of trace.checkpoints) {
    if (cp.stepIndex < -1 || cp.stepIndex >= trace.events.length) {
      errors.push(`Checkpoint stepIndex ${cp.stepIndex} is out of trace bounds.`)
      break
    }
    if (cp.stepIndex <= prevCpStep) {
      errors.push(`Checkpoints must be strictly ordered (saw ${cp.stepIndex} after ${prevCpStep}).`)
      break
    }
    prevCpStep = cp.stepIndex
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}
