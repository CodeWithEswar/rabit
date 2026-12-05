import { describe, expect, it, vi } from "vitest"
import {
  ALGORITHM_CATEGORIES,
  applyUniversalEvent,
  arrayEngineProbeFixture,
  canTransitionExecutionStatus,
  createDefaultAlgorithmRegistry,
  createInitialArrayState,
  ExecutionWorkerClient,
  generateExecutionTrace,
  generatePresetArray,
  handleWorkerRequest,
  largeTraceStressFixture,
  parseNumericArrayText,
  PlaybackController,
  reconstructStateAtStep,
  validateExecutionTrace,
} from "../index"

describe("@rabit/algorithm-engine — Core & State Reconstruction", () => {
  it("keeps production catalog free of fixtures and exposes 16 algorithm categories", () => {
    expect(Object.keys(ALGORITHM_CATEGORIES)).toHaveLength(16)
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: true })

    expect(registry.listProduction().map((entry) => entry.id)).toEqual([
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
      "heap-sort",
      "counting-sort",
      "radix-sort",
      "bucket-sort",
      "shell-sort",
      "cocktail-shaker-sort",
      "comb-sort",
      "linear-search",
      "binary-search",
      "jump-search",
      "interpolation-search",
      "exponential-search",
      "fibonacci-search",
      "ternary-search",
      "hash-based-search",
      "array-traversal",
      "array-insertion",
      "array-deletion",
      "array-reversal",
      "array-rotation",
      "prefix-sum",
      "suffix-sum",
      "difference-array",
      "two-pointers",
      "sliding-window",
      "kadane",
      "dutch-national-flag",
      "linked-list-traversal",
      "linked-list-insertion",
      "linked-list-deletion",
      "linked-list-reversal",
      "find-middle-node",
      "cycle-detection",
      "cycle-removal",
      "merge-sorted-linked-lists",
      "remove-nth-node-from-end",
      "intersection-of-linked-lists",
    ])
    expect(registry.listFixtures()).toHaveLength(2)
    expect(registry.resolve("fixture-array-engine-probe")).toBeUndefined()
    expect(
      registry.resolve("fixture-array-engine-probe", { allowFixtures: true })
        ?.id,
    ).toBe("fixture-array-engine-probe")
  })

  it("refuses registering a dev fixture as a production algorithm", () => {
    const registry = createDefaultAlgorithmRegistry()
    expect(() => registry.registerProduction(arrayEngineProbeFixture)).toThrow(
      /Refusing to register fixture/,
    )
  })

  it("validates numeric arrays strictly without truncating NaN, Infinity, or out-of-range tokens", () => {
    expect(parseNumericArrayText("42, 78, 26, 65, 35")).toEqual({
      ok: true,
      values: [42, 78, 26, 65, 35],
    })
    expect(parseNumericArrayText("42, NaN, 26").ok).toBe(false)
    expect(parseNumericArrayText("42, Infinity, 26").ok).toBe(false)
    expect(parseNumericArrayText("42, abc, 26").ok).toBe(false)
    expect(parseNumericArrayText("42").ok).toBe(false)
    expect(parseNumericArrayText("1000, 12, 14").ok).toBe(false)
  })

  it("generates reproducible seeded presets including negative, mixed, and duplicate arrays", () => {
    const first = generatePresetArray({
      preset: "random",
      length: 12,
      minValue: -50,
      maxValue: 50,
      seed: 9001,
    })
    const second = generatePresetArray({
      preset: "random",
      length: 12,
      minValue: -50,
      maxValue: 50,
      seed: 9001,
    })
    expect(first).toEqual(second)

    const allNeg = generatePresetArray({
      preset: "negative",
      length: 8,
      minValue: -80,
      maxValue: -5,
      seed: 7,
    })
    expect(allNeg.every((val) => val < 0)).toBe(true)

    const allEqual = generatePresetArray({
      preset: "all-equal",
      length: 6,
      minValue: 10,
      maxValue: 30,
      seed: 1,
    })
    expect(new Set(allEqual).size).toBe(1)

    const initial = createInitialArrayState([5, 5, 5])
    expect(new Set(initial.items.map((item) => item.id)).size).toBe(3)
  })

  it("produces deterministic traces and identical state across direct replay and checkpoint reconstruction", () => {
    const input = { values: [42, 78, 26, 65, 35] }
    const out1 = generateExecutionTrace(arrayEngineProbeFixture, input, {
      seed: 42,
    })
    const out2 = generateExecutionTrace(arrayEngineProbeFixture, input, {
      seed: 42,
    })

    expect(out1.ok).toBe(true)
    expect(out2.ok).toBe(true)
    if (!out1.ok || !out2.ok) return

    expect(out1.trace.events).toEqual(out2.trace.events)
    expect(validateExecutionTrace(out1.trace).valid).toBe(true)

    // Verify EVERY reachable step (-1 .. events.length - 1) matches linear replay from initialState
    let linearState = out1.trace.initialState
    for (let step = -1; step < out1.trace.events.length; step++) {
      if (step >= 0) {
        linearState = applyUniversalEvent(linearState, out1.trace.events[step]!)
      }
      const reconstructed = reconstructStateAtStep(
        out1.trace,
        applyUniversalEvent,
        step,
      )
      expect(reconstructed.state.items).toEqual(linearState.items)
      expect(reconstructed.state.metrics).toEqual(linearState.metrics)
      expect(reconstructed.state.variables).toEqual(linearState.variables)
      expect(reconstructed.state.pointers).toEqual(linearState.pointers)
      expect(reconstructed.state.lastLocationKey).toBe(
        linearState.lastLocationKey,
      )
    }
  })

  it("verifies checkpoint interval reconstruction across a large multi-pass stress trace", () => {
    const out = generateExecutionTrace(
      largeTraceStressFixture,
      { values: [90, 12, -5, 44, 18, 72, 3, -19, 55, 18] },
      { seed: 77, checkpointInterval: 50 },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    expect(out.trace.events.length).toBeGreaterThan(500)
    expect(out.trace.checkpoints.length).toBeGreaterThan(8)

    // Sample steps forwards and backwards, verifying nearest checkpoint replay count <= 50
    let linearState = out.trace.initialState
    const checkpointsToTest = new Set([0, 49, 50, 51, 149, 250, out.trace.events.length - 1])
    for (let s = 0; s < out.trace.events.length; s++) {
      linearState = applyUniversalEvent(linearState, out.trace.events[s]!)
      if (checkpointsToTest.has(s)) {
        const reconstructed = reconstructStateAtStep(
          out.trace,
          applyUniversalEvent,
          s,
        )
        expect(reconstructed.replayedEvents).toBeLessThanOrEqual(50)
        expect(reconstructed.state).toEqual(linearState)
      }
    }
  })

  it("maintains accurate metrics and variables through forward/reverse playback and speed changes", () => {
    vi.useFakeTimers()
    try {
      const out = generateExecutionTrace(
        arrayEngineProbeFixture,
        { values: [42, 78, 26, 65, 35] },
      )
      expect(out.ok).toBe(true)
      if (!out.ok) return

      const controller = new PlaybackController({ baseIntervalMs: 100 })
      controller.loadTrace(out.trace, applyUniversalEvent)

      controller.stepForward()
      controller.stepForward()
      const stepAt2 = controller.getSnapshot().currentStep
      const metricsAt2 = { ...controller.getSnapshot().state!.metrics }

      controller.stepForward()
      controller.stepForward()
      expect(controller.getSnapshot().currentStep).toBe(stepAt2 + 2)

      // Speed change while paused or playing must NOT reset step
      controller.setSpeed(2)
      expect(controller.getSnapshot().currentStep).toBe(stepAt2 + 2)

      // Reverse back to step 2 -> restores exact metrics & item identity positions
      controller.stepBackward()
      controller.stepBackward()
      expect(controller.getSnapshot().currentStep).toBe(stepAt2)
      expect(controller.getSnapshot().state!.metrics).toEqual(metricsAt2)

      // Jump to end then seek back to -1
      controller.jumpToEnd()
      expect(controller.getSnapshot().status).toBe("completed")
      expect(controller.getSnapshot().state!.phase).toBe("completed")

      controller.jumpToStart()
      expect(controller.getSnapshot().currentStep).toBe(-1)
      expect(controller.getSnapshot().status).toBe("ready")
      controller.destroy()
    } finally {
      vi.useRealTimers()
    }
  })

  it("enforces execution resource limits and valid state machine transitions", () => {
    expect(canTransitionExecutionStatus("idle", "validating")).toBe(true)
    expect(canTransitionExecutionStatus("idle", "completed")).toBe(false)

    const limited = generateExecutionTrace(
      largeTraceStressFixture,
      { values: [42, 78, 26, 65, 35, 19] },
      { limits: { maxTraceEvents: 25 } },
    )
    expect(limited.ok).toBe(false)
    if (!limited.ok) {
      expect(limited.code).toBe("LIMIT_EXCEEDED")
    }
  })

  it("handles worker protocol cancellation and rejects stale worker responses", async () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: true })
    const cancelled = new Set<string>(["req-cancelled"])
    const responses: unknown[] = []

    handleWorkerRequest(
      {
        type: "execute",
        requestId: "req-cancelled",
        algorithmId: "fixture-array-engine-probe",
        allowFixtures: true,
        input: { values: [42, 78, 26] },
      },
      registry,
      (res) => responses.push(res),
      cancelled,
    )
    expect(responses[0]).toMatchObject({
      type: "failure",
      requestId: "req-cancelled",
      code: "CANCELLED",
    })

    // Client-level stale request superseding
    const client = new ExecutionWorkerClient({ registry, allowWorker: false })
    const p1 = client.execute({
      algorithmId: "fixture-array-engine-probe",
      allowFixtures: true,
      input: { values: [42, 78, 26, 65, 35] },
    })
    const p2 = client.execute({
      algorithmId: "fixture-array-engine-probe",
      allowFixtures: true,
      input: { values: [10, 20, 30, 40] },
    })

    const [r1, r2] = await Promise.all([p1, p2])
    expect(r1.ok).toBe(false)
    expect(r2.ok).toBe(true)
    if (r2.ok) {
      expect(r2.trace.initialState.items.map((x) => x.value)).toEqual([
        10, 20, 30, 40,
      ])
    }
    client.destroy()
  })
})
