import type { ExecutionLimits, UniversalVisualizationState } from "../core/contracts"
import type { ExecutionTrace } from "../core/trace-builder"
import type { AlgorithmRegistry } from "../registry/algorithm-registry"
import { handleWorkerRequest, type WorkerResponse } from "./protocol"

export interface WorkerExecutionOptions {
  algorithmId: string
  allowFixtures?: boolean
  variant?: string
  input: unknown
  seed?: number
  checkpointInterval?: number
  limits?: Partial<ExecutionLimits>
  onProgress?: (eventCount: number) => void
}

export type ClientExecutionResult =
  | { ok: true; requestId: string; trace: ExecutionTrace<unknown, UniversalVisualizationState> }
  | {
      ok: false
      requestId: string
      stale?: boolean
      code:
        | "UNKNOWN_ALGORITHM"
        | "VALIDATION_ERROR"
        | "LIMIT_EXCEEDED"
        | "CANCELLED"
        | "EXECUTION_ERROR"
        | "WORKER_FAILURE"
      message: string
    }

/**
 * Coordinates trace generation with request-ID correlation, stale response rejection,
 * cooperative cancellation, hard worker termination on timeout, and safe main-thread
 * fallback when browser Workers are unavailable.
 */
export class ExecutionWorkerClient {
  private worker: Worker | null = null
  private activeRequestId: string | null = null
  private seq = 0
  private pendingResolve: ((res: ClientExecutionResult) => void) | null = null
  private terminateTimer: ReturnType<typeof setTimeout> | null = null
  private readonly fallbackCancelled = new Set<string>()
  private readonly registry: AlgorithmRegistry
  private readonly allowWorker: boolean

  constructor(options: {
    registry: AlgorithmRegistry
    allowWorker?: boolean
  }) {
    this.registry = options.registry
    this.allowWorker = options.allowWorker ?? true
  }

  private nextRequestId(): string {
    this.seq += 1
    return `exec_${this.seq}`
  }

  private clearTerminateTimer() {
    if (this.terminateTimer !== null) {
      clearTimeout(this.terminateTimer)
      this.terminateTimer = null
    }
  }

  private terminateWorkerInstance() {
    this.clearTerminateTimer()
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
  }

  private ensureWorker(): Worker | null {
    if (!this.allowWorker || typeof Worker === "undefined") {
      return null
    }
    if (!this.worker) {
      try {
        this.worker = new Worker(
          new URL("./execution.worker.ts", import.meta.url),
          { type: "module" },
        )
      } catch {
        return null
      }
    }
    return this.worker
  }

  cancelActive(reason = "Execution cancelled due to newer input or user cancel.") {
    if (!this.activeRequestId) return
    const reqId = this.activeRequestId
    this.fallbackCancelled.add(reqId)
    if (this.worker) {
      try {
        this.worker.postMessage({ type: "cancel", requestId: reqId })
      } catch {
        // Ignore postMessage errors if already terminating.
      }
      this.clearTerminateTimer()
      this.terminateTimer = setTimeout(() => {
        if (this.activeRequestId === reqId) {
          this.terminateWorkerInstance()
        }
      }, 250)
    }

    const resolve = this.pendingResolve
    this.activeRequestId = null
    this.pendingResolve = null
    if (resolve) {
      resolve({
        ok: false,
        requestId: reqId,
        code: "CANCELLED",
        message: reason,
      })
    }
  }

  execute(options: WorkerExecutionOptions): Promise<ClientExecutionResult> {
    if (this.activeRequestId) {
      this.cancelActive("Superseded by newer input or execution request.")
    }

    const requestId = this.nextRequestId()
    this.activeRequestId = requestId

    const worker = this.ensureWorker()
    if (!worker) {
      return new Promise((resolve) => {
        this.pendingResolve = resolve
        setTimeout(() => {
          if (this.activeRequestId !== requestId) {
            resolve({
              ok: false,
              requestId,
              stale: true,
              code: "CANCELLED",
              message: "Ignored stale execution response.",
            })
            return
          }
          handleWorkerRequest(
            {
              type: "execute",
              requestId,
              algorithmId: options.algorithmId,
              allowFixtures: options.allowFixtures,
              variant: options.variant,
              input: options.input,
              seed: options.seed,
              checkpointInterval: options.checkpointInterval,
              limits: options.limits,
            },
            this.registry,
            (msg) => this.handleIncomingResponse(msg, options.onProgress),
            this.fallbackCancelled,
          )
        }, 0)
      })
    }

    return new Promise((resolve) => {
      this.pendingResolve = resolve

      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        this.handleIncomingResponse(event.data, options.onProgress)
      }

      worker.onerror = () => {
        if (this.activeRequestId !== requestId) return
        this.terminateWorkerInstance()
        const resolver = this.pendingResolve
        this.activeRequestId = null
        this.pendingResolve = null
        resolver?.({
          ok: false,
          requestId,
          code: "WORKER_FAILURE",
          message: "Execution worker encountered an unexpected runtime error.",
        })
      }

      worker.postMessage({
        type: "execute",
        requestId,
        algorithmId: options.algorithmId,
        allowFixtures: options.allowFixtures,
        variant: options.variant,
        input: options.input,
        seed: options.seed,
        checkpointInterval: options.checkpointInterval,
        limits: options.limits,
      })
    })
  }

  private handleIncomingResponse(
    msg: WorkerResponse,
    onProgress?: (count: number) => void,
  ) {
    // Reject stale worker responses after input edits or newer requests.
    if (msg.requestId !== this.activeRequestId) {
      return
    }
    if (msg.type === "progress") {
      onProgress?.(msg.eventCount)
      return
    }

    this.clearTerminateTimer()
    const resolver = this.pendingResolve
    this.activeRequestId = null
    this.pendingResolve = null
    if (!resolver) return

    if (msg.type === "completed") {
      resolver({
        ok: true,
        requestId: msg.requestId,
        trace: msg.trace,
      })
      return
    }

    resolver({
      ok: false,
      requestId: msg.requestId,
      code: msg.code,
      message: msg.message,
    })
  }

  destroy() {
    this.cancelActive("Workspace unmounted.")
    this.terminateWorkerInstance()
  }
}
