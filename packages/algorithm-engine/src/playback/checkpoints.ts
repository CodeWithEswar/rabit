import type { UniversalVisualizationState } from "../core/contracts"
import type { ExecutionEvent } from "../core/events"
import { cloneVisualizationState } from "../core/state-reducer"
import type {
  ExecutionCheckpoint,
  ExecutionTrace,
} from "../core/trace-builder"

/**
 * Reconstructs exact deterministic state for any target event step (`-1` = initial state,
 * `0..events.length - 1` = state after applying that event) from the nearest preceding
 * checkpoint so forward and reverse seeking never guess previous values.
 */
export function reconstructStateAtStep<
  TInput,
  TState extends UniversalVisualizationState,
>(
  trace: ExecutionTrace<TInput, TState>,
  reduce: (state: TState, event: ExecutionEvent) => TState,
  requestedStep: number,
): {
  clampedStep: number
  state: TState
  activeEvent: ExecutionEvent | undefined
  checkpointUsedStep: number
  replayedEvents: number
} {
  const maxStep = trace.events.length - 1
  const clampedStep =
    maxStep < 0
      ? -1
      : Math.max(-1, Math.min(maxStep, Math.floor(requestedStep)))

  if (clampedStep === -1) {
    return {
      clampedStep: -1,
      state: cloneVisualizationState(trace.initialState) as TState,
      activeEvent: undefined,
      checkpointUsedStep: -1,
      replayedEvents: 0,
    }
  }

  let nearest: ExecutionCheckpoint<TState> | undefined
  let lo = 0
  let hi = trace.checkpoints.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const candidate = trace.checkpoints[mid]!
    if (candidate.stepIndex <= clampedStep) {
      nearest = candidate
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }

  let state = cloneVisualizationState(
    nearest ? nearest.state : trace.initialState,
  ) as TState
  const startEventIndex = nearest ? nearest.stepIndex + 1 : 0
  let replayedEvents = 0

  for (let i = startEventIndex; i <= clampedStep; i++) {
    state = reduce(state, trace.events[i]!)
    replayedEvents += 1
  }

  return {
    clampedStep,
    state: cloneVisualizationState(state) as TState,
    activeEvent: trace.events[clampedStep],
    checkpointUsedStep: nearest ? nearest.stepIndex : -1,
    replayedEvents,
  }
}

export function findAdjacentCheckpointStep(
  checkpoints: readonly ExecutionCheckpoint[],
  currentStep: number,
  direction: "prev" | "next",
): number | null {
  if (checkpoints.length === 0) return null
  if (direction === "next") {
    const match = checkpoints.find((cp) => cp.stepIndex > currentStep)
    return match ? match.stepIndex : null
  }
  for (let i = checkpoints.length - 1; i >= 0; i--) {
    if (checkpoints[i]!.stepIndex < currentStep) {
      return checkpoints[i]!.stepIndex
    }
  }
  return null
}
