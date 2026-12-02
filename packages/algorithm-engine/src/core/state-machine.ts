export const EXECUTION_STATUSES = [
  "idle",
  "validating",
  "generating",
  "ready",
  "playing",
  "paused",
  "seeking",
  "completed",
  "cancelled",
  "error",
] as const

export type ExecutionStatus = (typeof EXECUTION_STATUSES)[number]

export const VALID_EXECUTION_TRANSITIONS: Readonly<
  Record<ExecutionStatus, readonly ExecutionStatus[]>
> = {
  idle: ["idle", "validating", "error"],
  validating: ["generating", "error", "cancelled", "idle"],
  generating: ["ready", "cancelled", "error", "idle"],
  ready: ["playing", "paused", "seeking", "completed", "validating", "idle"],
  playing: ["paused", "seeking", "completed", "validating", "idle", "error"],
  paused: ["playing", "seeking", "completed", "ready", "validating", "idle"],
  seeking: ["paused", "ready", "completed", "playing", "validating", "idle"],
  completed: ["ready", "paused", "seeking", "playing", "validating", "idle"],
  cancelled: ["validating", "idle", "ready"],
  error: ["validating", "idle"],
}

export class InvalidExecutionTransitionError extends Error {
  readonly from: ExecutionStatus
  readonly to: ExecutionStatus

  constructor(from: ExecutionStatus, to: ExecutionStatus) {
    super(`Invalid execution state transition: "${from}" -> "${to}".`)
    this.name = "InvalidExecutionTransitionError"
    this.from = from
    this.to = to
  }
}

export function canTransitionExecutionStatus(
  from: ExecutionStatus,
  to: ExecutionStatus,
): boolean {
  return VALID_EXECUTION_TRANSITIONS[from].includes(to)
}

export function assertExecutionTransition(
  from: ExecutionStatus,
  to: ExecutionStatus,
): ExecutionStatus {
  if (!canTransitionExecutionStatus(from, to)) {
    throw new InvalidExecutionTransitionError(from, to)
  }
  return to
}
