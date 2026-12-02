import type {
  ExecutionContextInterface,
  ExecutionLimits,
} from "./contracts"
import {
  buildDeterministicExplanation,
  type ExecutionEvent,
  type ExecutionEventDraft,
} from "./events"
import {
  estimateEventBytes,
  ExecutionCancelledError,
  ExecutionResourceLimitError,
  resolveExecutionLimits,
} from "../validation/execution-limits"
import { createSeededRng } from "../validation/input-validation"

export class ControlledExecutionContext
  implements ExecutionContextInterface<ExecutionEvent>
{
  readonly algorithmId: string
  readonly algorithmVersion: number
  readonly seed: number
  readonly limits: Readonly<ExecutionLimits>

  private _stepCount = 0
  private _estimatedBytes = 0
  private _idCounter = 0
  private readonly rng: () => number
  private readonly startedAtMs: number
  private readonly isCancelledCallback: () => boolean

  constructor(params: {
    algorithmId: string
    algorithmVersion: number
    seed: number
    limits?: Partial<ExecutionLimits>
    isCancelled?: () => boolean
    nowMs?: () => number
  }) {
    this.algorithmId = params.algorithmId
    this.algorithmVersion = params.algorithmVersion
    this.seed = params.seed
    this.limits = resolveExecutionLimits(params.limits)
    this.rng = createSeededRng(params.seed)
    this.startedAtMs = (params.nowMs ?? Date.now)()
    this.isCancelledCallback = params.isCancelled ?? (() => false)
    this.nowMs = params.nowMs ?? Date.now
  }

  private readonly nowMs: () => number

  get stepCount(): number {
    return this._stepCount
  }

  get estimatedBytes(): number {
    return this._estimatedBytes
  }

  nextId(prefix: string): string {
    this._idCounter += 1
    return `${prefix}_${this.algorithmVersion}_${this._idCounter}`
  }

  random(): number {
    return this.rng()
  }

  checkCancelled(): void {
    if (this.isCancelledCallback()) {
      throw new ExecutionCancelledError()
    }
    const elapsed = this.nowMs() - this.startedAtMs
    if (elapsed > this.limits.generationTimeoutMs) {
      throw new ExecutionResourceLimitError(
        "LIMIT_GENERATION_TIMEOUT",
        `Trace generation exceeded ${this.limits.generationTimeoutMs}ms time limit.`,
        this.limits.generationTimeoutMs,
        elapsed,
      )
    }
  }

  record(draft: ExecutionEventDraft): ExecutionEvent {
    this.checkCancelled()

    if (this._stepCount >= this.limits.maxTraceEvents) {
      throw new ExecutionResourceLimitError(
        "LIMIT_TRACE_EVENTS",
        `Execution exceeded maximum trace event limit (${this.limits.maxTraceEvents.toLocaleString()}).`,
        this.limits.maxTraceEvents,
        this._stepCount + 1,
      )
    }

    const stepIndex = this._stepCount
    const envelope: ExecutionEvent = {
      ...draft,
      id: `evt_${stepIndex}_${draft.type}`,
      stepIndex,
      explanation: buildDeterministicExplanation(draft),
    } as ExecutionEvent

    const eventBytes = estimateEventBytes(envelope)
    if (this._estimatedBytes + eventBytes > this.limits.maxTraceMemoryBytes) {
      throw new ExecutionResourceLimitError(
        "LIMIT_TRACE_MEMORY",
        `Trace memory exceeded limit of ${Math.round(this.limits.maxTraceMemoryBytes / (1024 * 1024))} MB.`,
        this.limits.maxTraceMemoryBytes,
        this._estimatedBytes + eventBytes,
      )
    }

    this._stepCount += 1
    this._estimatedBytes += eventBytes
    return envelope
  }
}
