import type { UniversalVisualizationState } from "../core/contracts"
import type { ExecutionEvent } from "../core/events"
import { applyUniversalEvent } from "../core/state-reducer"
import {
  assertExecutionTransition,
  type ExecutionStatus,
} from "../core/state-machine"
import type { ExecutionTrace } from "../core/trace-builder"
import {
  findAdjacentCheckpointStep,
  reconstructStateAtStep,
} from "./checkpoints"

export const PLAYBACK_SPEEDS = [
  0.25,
  0.5,
  0.75,
  1,
  1.5,
  2,
  3,
  4,
] as const

export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

export interface PlaybackSnapshot<
  TInput = unknown,
  TState extends UniversalVisualizationState = UniversalVisualizationState,
> {
  status: ExecutionStatus
  trace: ExecutionTrace<TInput, TState> | null
  currentStep: number
  totalSteps: number
  speed: PlaybackSpeed
  pauseAtCheckpoints: boolean
  state: TState | null
  activeEvent: ExecutionEvent | undefined
  lastCheckpointUsedStep: number
  lastReplayedEvents: number
}

export class PlaybackController<
  TInput = unknown,
  TState extends UniversalVisualizationState = UniversalVisualizationState,
> {
  private snapshot: PlaybackSnapshot<TInput, TState>
  private reduceFn: (state: TState, event: ExecutionEvent) => TState
  private timerHandle: ReturnType<typeof setTimeout> | null = null
  private readonly listeners = new Set<
    (snap: PlaybackSnapshot<TInput, TState>) => void
  >()
  private readonly baseIntervalMs: number

  constructor(options: {
    baseIntervalMs?: number
    initialSpeed?: PlaybackSpeed
    pauseAtCheckpoints?: boolean
  } = {}) {
    this.baseIntervalMs = options.baseIntervalMs ?? 520
    this.reduceFn = (state, event) => applyUniversalEvent(state, event) as TState
    this.snapshot = {
      status: "idle",
      trace: null,
      currentStep: -1,
      totalSteps: 0,
      speed: options.initialSpeed ?? 1,
      pauseAtCheckpoints: options.pauseAtCheckpoints ?? false,
      state: null,
      activeEvent: undefined,
      lastCheckpointUsedStep: -1,
      lastReplayedEvents: 0,
    }
  }

  getSnapshot(): PlaybackSnapshot<TInput, TState> {
    return this.snapshot
  }

  subscribe(
    listener: (snap: PlaybackSnapshot<TInput, TState>) => void,
  ): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit() {
    for (const listener of this.listeners) {
      listener(this.snapshot)
    }
  }

  private clearClock() {
    if (this.timerHandle !== null) {
      clearTimeout(this.timerHandle)
      this.timerHandle = null
    }
  }

  setStatus(nextStatus: ExecutionStatus) {
    assertExecutionTransition(this.snapshot.status, nextStatus)
    if (nextStatus !== "playing") {
      this.clearClock()
    }
    this.snapshot = { ...this.snapshot, status: nextStatus }
    this.emit()
  }

  loadTrace(
    trace: ExecutionTrace<TInput, TState>,
    reduce?: (state: TState, event: ExecutionEvent) => TState,
    initialStep = -1,
  ) {
    this.clearClock()
    if (reduce) {
      this.reduceFn = reduce
    }
    if (this.snapshot.status === "idle" || this.snapshot.status === "cancelled" || this.snapshot.status === "error") {
      this.snapshot = { ...this.snapshot, status: "validating" }
    }
    if (this.snapshot.status === "validating") {
      this.snapshot = { ...this.snapshot, status: "generating" }
    }
    if (
      this.snapshot.status === "playing" ||
      this.snapshot.status === "paused" ||
      this.snapshot.status === "completed" ||
      this.snapshot.status === "seeking"
    ) {
      this.snapshot = { ...this.snapshot, status: "ready" }
    }

    const reconstructed = reconstructStateAtStep(trace, this.reduceFn, initialStep)
    const finalIndex = trace.events.length - 1
    const nextStatus: ExecutionStatus =
      finalIndex >= 0 && reconstructed.clampedStep >= finalIndex
        ? "completed"
        : "ready"

    this.snapshot = {
      ...this.snapshot,
      status: nextStatus,
      trace,
      currentStep: reconstructed.clampedStep,
      totalSteps: trace.events.length,
      state: reconstructed.state,
      activeEvent: reconstructed.activeEvent,
      lastCheckpointUsedStep: reconstructed.checkpointUsedStep,
      lastReplayedEvents: reconstructed.replayedEvents,
    }
    this.emit()
  }

  clearTrace(nextStatus: ExecutionStatus = "idle") {
    this.clearClock()
    this.snapshot = {
      ...this.snapshot,
      status: nextStatus,
      trace: null,
      currentStep: -1,
      totalSteps: 0,
      state: null,
      activeEvent: undefined,
      lastCheckpointUsedStep: -1,
      lastReplayedEvents: 0,
    }
    this.emit()
  }

  setSpeed(speed: PlaybackSpeed) {
    if (!PLAYBACK_SPEEDS.includes(speed)) return
    const wasPlaying = this.snapshot.status === "playing"
    this.snapshot = { ...this.snapshot, speed }
    if (wasPlaying) {
      this.clearClock()
      this.scheduleNextTick()
    }
    this.emit()
  }

  setPauseAtCheckpoints(enabled: boolean) {
    this.snapshot = { ...this.snapshot, pauseAtCheckpoints: enabled }
    this.emit()
  }

  play() {
    const { trace, status, currentStep, totalSteps } = this.snapshot
    if (!trace || totalSteps === 0) return
    if (status === "completed" || currentStep >= totalSteps - 1) {
      this.applyStep(-1, "ready")
    }
    assertExecutionTransition(this.snapshot.status, "playing")
    this.snapshot = { ...this.snapshot, status: "playing" }
    this.emit()
    this.scheduleNextTick()
  }

  pause() {
    if (this.snapshot.status !== "playing") return
    this.clearClock()
    assertExecutionTransition("playing", "paused")
    this.snapshot = { ...this.snapshot, status: "paused" }
    this.emit()
  }

  togglePlayPause() {
    if (this.snapshot.status === "playing") {
      this.pause()
    } else {
      this.play()
    }
  }

  stepForward() {
    const { trace, totalSteps, currentStep } = this.snapshot
    if (!trace || totalSteps === 0) return
    this.clearClock()
    const target = Math.min(totalSteps - 1, currentStep + 1)
    this.applyStep(target, target >= totalSteps - 1 ? "completed" : "paused")
  }

  stepBackward() {
    const { trace, currentStep } = this.snapshot
    if (!trace) return
    this.clearClock()
    const target = Math.max(-1, currentStep - 1)
    this.applyStep(target, target < 0 ? "ready" : "paused")
  }

  jumpToStart() {
    if (!this.snapshot.trace) return
    this.clearClock()
    this.applyStep(-1, "ready")
  }

  jumpToEnd() {
    const { trace, totalSteps } = this.snapshot
    if (!trace) return
    this.clearClock()
    const target = totalSteps - 1
    this.applyStep(target, target >= 0 ? "completed" : "ready")
  }

  restart() {
    this.jumpToStart()
  }

  seek(targetStep: number, options?: { resumeIfPlaying?: boolean }) {
    const { trace, totalSteps, status } = this.snapshot
    if (!trace) return
    const wasPlaying = status === "playing" && Boolean(options?.resumeIfPlaying)
    this.clearClock()
    const clamped =
      totalSteps === 0
        ? -1
        : Math.max(-1, Math.min(totalSteps - 1, Math.floor(targetStep)))
    const nextStatus: ExecutionStatus = wasPlaying
      ? "playing"
      : clamped >= totalSteps - 1 && totalSteps > 0
        ? "completed"
        : clamped < 0
          ? "ready"
          : "paused"
    this.applyStep(clamped, nextStatus)
    if (wasPlaying && nextStatus === "playing") {
      this.scheduleNextTick()
    }
  }

  jumpToCheckpoint(direction: "prev" | "next"): number | null {
    const { trace, currentStep, totalSteps } = this.snapshot
    if (!trace) return null
    const target = findAdjacentCheckpointStep(
      trace.checkpoints,
      currentStep,
      direction,
    )
    if (target === null) return null
    this.clearClock()
    const nextStatus: ExecutionStatus =
      target < 0
        ? "ready"
        : target >= totalSteps - 1
          ? "completed"
          : "paused"
    this.applyStep(target, nextStatus)
    return target
  }

  private applyStep(targetStep: number, nextStatus: ExecutionStatus) {
    const { trace } = this.snapshot
    if (!trace) return
    const reconstructed = reconstructStateAtStep(
      trace,
      this.reduceFn,
      targetStep,
    )
    this.snapshot = {
      ...this.snapshot,
      status: nextStatus,
      currentStep: reconstructed.clampedStep,
      state: reconstructed.state,
      activeEvent: reconstructed.activeEvent,
      lastCheckpointUsedStep: reconstructed.checkpointUsedStep,
      lastReplayedEvents: reconstructed.replayedEvents,
    }
    this.emit()
  }

  private scheduleNextTick() {
    this.clearClock()
    const delayMs = Math.max(16, Math.round(this.baseIntervalMs / this.snapshot.speed))
    this.timerHandle = setTimeout(() => {
      this.timerHandle = null
      if (this.snapshot.status !== "playing" || !this.snapshot.trace) return
      const { trace, currentStep, totalSteps, pauseAtCheckpoints } = this.snapshot
      if (currentStep >= totalSteps - 1) {
        this.applyStep(totalSteps - 1, "completed")
        return
      }
      const nextStep = currentStep + 1
      const nextEvent = trace.events[nextStep]
      const hitSemanticCheckpoint =
        pauseAtCheckpoints &&
        nextEvent &&
        (Boolean(nextEvent.isCheckpointHint) ||
          nextEvent.type === "checkpoint.created")

      if (nextStep >= totalSteps - 1) {
        this.applyStep(nextStep, "completed")
        return
      }
      if (hitSemanticCheckpoint) {
        this.applyStep(nextStep, "paused")
        return
      }

      this.applyStep(nextStep, "playing")
      this.scheduleNextTick()
    }, delayMs)
  }

  destroy() {
    this.clearClock()
    this.listeners.clear()
  }
}
