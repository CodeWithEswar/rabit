import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { validateExecutionTrace } from "../../../core/trace-validator"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import { createSeededRng } from "../../../validation/input-validation"
import { insertionSortAlgorithm } from "../insertion-sort/index"
import {
  CIURA_GAPS,
  ciuraGaps,
  getGapGroups,
  hibbardGaps,
  knuthGaps,
  parseCustomGapSequence,
  shellGaps,
  shellSort,
  shellSortAlgorithm,
  shellSortInputSchema,
  validateGapSequence,
} from "./index"

function runShell(
  values: readonly number[],
  options: { variant?: string; gaps?: number[]; seed?: number } = {},
) {
  const outcome = generateExecutionTrace(
    shellSortAlgorithm,
    {
      values: [...values],
      ...(options.gaps !== undefined ? { gaps: options.gaps } : {}),
    },
    {
      variant: options.variant ?? "shell",
      seed: options.seed ?? 1337,
      checkpointInterval: 8,
    },
  )
  if (!outcome.ok) {
    throw new Error(`Shell Sort failed (${outcome.code}): ${outcome.message}`)
  }
  return outcome.trace
}

describe("Phase 20.1.10 — Shell Sort Production Algorithm", () => {
  it("registers shell-sort in production registry with accurate metadata", () => {
    const registry = createDefaultAlgorithmRegistry()
    expect(registry.listProduction().map((a) => a.id)).toContain("shell-sort")
    const def = registry.getProduction("shell-sort")!
    expect(def).toBeDefined()
    expect(def.name).toBe("Shell Sort")
    expect(def.category).toBe("sorting")
    expect(def.difficulty).toBe("intermediate")
    expect(def.complexity.strategy).toBe("gap-based-insertion")
    expect(def.complexity.stable).toBe(false)
    expect(def.complexity.inPlace).toBe(true)
    expect(def.complexity.adaptive).toBe(true)
    expect(def.complexity.recursive).toBe(false)
    expect(def.defaultVariant).toBe("shell")
    expect(def.sourceCode.length).toBe(7)
  })

  it("generates deterministic decreasing gap sequences for Shell, Knuth, Hibbard, and Ciura", () => {
    expect(shellGaps(0)).toEqual([])
    expect(shellGaps(1)).toEqual([])
    expect(shellGaps(8)).toEqual([4, 2, 1])
    expect(shellGaps(12)).toEqual([6, 3, 1])
    expect(shellGaps(16)).toEqual([8, 4, 2, 1])
    expect(shellGaps(20)).toEqual([10, 5, 2, 1])

    expect(knuthGaps(1)).toEqual([])
    expect(knuthGaps(12)).toEqual([4, 1])
    expect(knuthGaps(41)).toEqual([40, 13, 4, 1])

    expect(hibbardGaps(1)).toEqual([])
    expect(hibbardGaps(8)).toEqual([7, 3, 1])
    expect(hibbardGaps(32)).toEqual([31, 15, 7, 3, 1])

    expect(ciuraGaps(1)).toEqual([])
    expect(ciuraGaps(12)).toEqual([10, 4, 1])
    expect(ciuraGaps(128)).toEqual([57, 23, 10, 4, 1])
    expect(CIURA_GAPS).toEqual([1, 4, 10, 23, 57, 132, 301, 701])
  })

  it("validates custom gap sequences strictly without silent repairing", () => {
    expect(parseCustomGapSequence("8, 4, 2, 1", 12)).toEqual({
      ok: true,
      gaps: [8, 4, 2, 1],
    })
    expect(parseCustomGapSequence("1", 8)).toEqual({
      ok: true,
      gaps: [1],
    })

    for (const invalid of [
      [4, 2],
      [1, 2, 4],
      [4, 4, 1],
      [4, 0, 1],
      [4, -2, 1],
      [4, 1.5, 1],
      [8, 4, 2, 1], // >= n for n = 8
    ]) {
      expect(validateGapSequence(invalid, 8).ok).toBe(false)
    }

    expect(parseCustomGapSequence("4, 1.5, 1", 8).ok).toBe(false)
    expect(parseCustomGapSequence("4, abc, 1", 8).ok).toBe(false)
    expect(parseCustomGapSequence("", 8).ok).toBe(false)
    expect(validateGapSequence([], 0).ok).toBe(true)
    expect(validateGapSequence([], 1).ok).toBe(true)
    expect(validateGapSequence([1], 1).ok).toBe(false)
  })

  it("computes interleaved congruence groups accurately for any gap", () => {
    expect(getGapGroups(8, 4)).toEqual([
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ])
    expect(getGapGroups(8, 2)).toEqual([
      [0, 2, 4, 6],
      [1, 3, 5, 7],
    ])
    expect(getGapGroups(8, 1)).toEqual([[0, 1, 2, 3, 4, 5, 6, 7]])
  })

  it("executes guided 8-element walkthrough cleanly with shift-only mutations and verified h-passes", () => {
    const trace = runShell([8, 3, 7, 1, 5, 6, 4, 2], { variant: "shell" })
    const final = trace.finalState

    expect(final.items.map((x) => x.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(final.metrics.swaps).toBe(0)
    expect(final.metrics.completedGapPasses).toBe(3)
    expect(final.metrics.insertions).toBe(17)
    expect(final.metrics.comparisons).toBe(27)
    expect(final.metrics.shifts).toBe(15)
    expect(final.metrics.writes).toBe(15 + 17)
    expect(final.metrics.reads).toBe(17 + 27)
    expect(final.shellState?.passHistory.map((p) => p.gap)).toEqual([4, 2, 1])
    expect(final.shellState?.passHistory.every((p) => p.gapSortedVerified)).toBe(true)

    const validation = validateExecutionTrace(trace)
    expect(validation.valid).toBe(true)
  })

  it("performs zero shifts on already-sorted input while verifying each gap pass", () => {
    const trace = runShell([1, 2, 3, 4, 5, 6, 7, 8], { variant: "shell" })
    expect(trace.finalState.items.map((x) => x.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(trace.finalState.metrics.comparisons).toBe(17)
    expect(trace.finalState.metrics.shifts).toBe(0)
    expect(trace.finalState.metrics.insertions).toBe(17)
    expect(trace.finalState.metrics.writes).toBe(17)
    expect(trace.finalState.metrics.swaps).toBe(0)
  })

  it("reduces to exact Insertion Sort equivalence under custom gap sequence [1]", () => {
    const input = [9, 2, 7, 4, 5, 1, 8, 3]
    const shellGap1 = runShell(input, { variant: "custom", gaps: [1] })
    const insOutcome = generateExecutionTrace(insertionSortAlgorithm, {
      values: input,
    })
    expect(insOutcome.ok).toBe(true)
    if (!insOutcome.ok) return

    expect(shellGap1.finalState.items.map((x) => x.value)).toEqual(
      insOutcome.trace.finalState.items.map((x) => x.value),
    )
    expect(shellGap1.finalState.metrics.comparisons).toBe(
      insOutcome.trace.finalState.metrics.comparisons,
    )
    expect(shellGap1.finalState.metrics.shifts).toBe(
      insOutcome.trace.finalState.metrics.shifts,
    )
    expect(shellGap1.finalState.metrics.writes).toBe(
      insOutcome.trace.finalState.metrics.writes,
    )
  })

  it("demonstrates non-stability across long-distance gaps on [2, 2, 1, 3]", () => {
    const trace = runShell([2, 2, 1, 3], { variant: "shell" })
    expect(trace.finalState.shellState?.gapSequence).toEqual([2, 1])
    expect(trace.finalState.items.map((x) => x.value)).toEqual([1, 2, 2, 3])
    // el-0 (value 2 at idx 0) and el-1 (value 2 at idx 1): G0 shifts el-0 past el-1 to index 2!
    const duplicateOrder = trace.finalState.items
      .filter((item) => item.value === 2)
      .map((item) => item.initialIndex)
    expect(duplicateOrder).toEqual([1, 0])
  })

  it("handles empty, singleton, negative, signed, and max-capacity 128 arrays safely", () => {
    const empty = runShell([])
    expect(empty.finalState.items).toEqual([])
    expect(empty.finalState.metrics.comparisons).toBe(0)

    const single = runShell([42])
    expect(single.finalState.items.map((x) => x.value)).toEqual([42])
    expect(single.finalState.metrics.comparisons).toBe(0)

    const signed = runShell([-45, 0, 19, -45, -1, 999999, -999999])
    expect(signed.finalState.items.map((x) => x.value)).toEqual([
      -999999, -45, -45, -1, 0, 19, 999999,
    ])

    const large = Array.from({ length: 128 }, (_, i) => (i * 37) % 97 - 48)
    const ciuraTrace = runShell(large, { variant: "ciura" })
    expect(ciuraTrace.finalState.items.map((x) => x.value)).toEqual(
      [...large].sort((a, b) => a - b),
    )

    expect(shellSortInputSchema.safeParse({ values: [1.5, 2] }).success).toBe(false)
    expect(shellSortInputSchema.safeParse({ values: [Number.NaN, 2] }).success).toBe(false)
    expect(shellSortInputSchema.safeParse({ values: [1_000_000, 2] }).success).toBe(false)
  })

  it("maintains strict logical hole & element identity conservation at every step", () => {
    const input = [8, 3, 7, 1, 5, 6, 4, 2]
    const trace = runShell(input, { variant: "shell" })
    const expectedIds = input.map((_, idx) => `el-${idx}`).sort()

    for (let step = -1; step < trace.events.length; step++) {
      const reconstructed = reconstructStateAtStep(trace, applyUniversalEvent, step)
      const st = reconstructed.state
      const presentIds: string[] = []
      for (const slot of st.slots) {
        if (slot !== null) presentIds.push(slot.id)
      }
      if (st.heldKey !== null) {
        expect(st.holeIndex).not.toBeNull()
        expect(st.slots[st.holeIndex!]).toBeNull()
        presentIds.push(st.heldKey.id)
      } else {
        expect(st.holeIndex).toBeNull()
      }
      expect(presentIds.sort()).toEqual(expectedIds)
    }
  })

  it("passes deterministic property tests across all gap strategies and reverse checkpoint playback", () => {
    const rng = createSeededRng(20110)
    for (const variant of ["shell", "knuth", "hibbard", "ciura"] as const) {
      const arr = Array.from({ length: 21 }, () => Math.floor(rng() * 120) - 60)
      const trace = runShell(arr, { variant })
      expect(trace.finalState.items.map((x) => x.value)).toEqual(
        [...arr].sort((a, b) => a - b),
      )
      expect(trace.finalState.metrics.swaps).toBe(0)
      expect(validateExecutionTrace(trace).valid).toBe(true)

      const pure = shellSort(
        arr.map((value, idx) => ({ id: `el-${idx}`, value, originalIndex: idx })),
        trace.finalState.shellState!.gapSequence,
      )
      expect(pure.map((e) => e.value)).toEqual([...arr].sort((a, b) => a - b))
    }

    const playbackTrace = runShell([8, 3, 7, 1, 5, 6, 4, 2], { variant: "knuth" })
    const controller = new PlaybackController()
    controller.loadTrace(playbackTrace)
    controller.jumpToEnd()
    const endValues = controller.getSnapshot().state!.items.map((i) => i.value)
    expect(endValues).toEqual([1, 2, 3, 4, 5, 6, 7, 8])

    const mid = Math.floor(playbackTrace.events.length / 2)
    controller.seek(mid)
    const midSnapshot = controller.getSnapshot().state!
    const directMid = reconstructStateAtStep(playbackTrace, applyUniversalEvent, mid).state
    expect(midSnapshot.slots).toEqual(directMid.slots)
    expect(midSnapshot.shellState).toEqual(directMid.shellState)
  })
})
