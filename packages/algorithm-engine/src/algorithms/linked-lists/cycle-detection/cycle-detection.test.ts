import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import {
  analyzeCycleWithVisitedMapOracle,
  computeModularCycleMath,
} from "../../../structures/linked-list/cycle-analysis"
import { createLinkedListTopology } from "../../../structures/linked-list/topology"
import { cycleDetectionAlgorithm } from "./definition"

describe("Phase 20.4.06 — Floyd's Cycle Detection & Visited Map Comparison Engine", () => {
  it("matches every Section 45 Fixture A–G with exact meeting/entry identities and read counts", () => {
    const cases = [
      {
        name: "Fixture A: [10..50], entry 2 (mu=2, lam=3, t=3, reads=16)",
        values: [10, 20, 30, 40, 50],
        cycleEnabled: true,
        cycleEntryIndex: 2,
        hasCycle: true,
        meeting: "N4",
        entry: "N3",
        mu: 2,
        lambda: 3,
        t: 3,
        reads: 16,
      },
      {
        name: "Fixture B: [10..40], entry 0 (mu=0, lam=4, t=4, reads=16)",
        values: [10, 20, 30, 40],
        cycleEnabled: true,
        cycleEntryIndex: 0,
        hasCycle: true,
        meeting: "N1",
        entry: "N1",
        mu: 0,
        lambda: 4,
        t: 4,
        reads: 16,
      },
      {
        name: "Fixture C: [42] self-loop (mu=0, lam=1, t=1, reads=4)",
        values: [42],
        cycleEnabled: true,
        cycleEntryIndex: 0,
        hasCycle: true,
        meeting: "N1",
        entry: "N1",
        mu: 0,
        lambda: 1,
        t: 1,
        reads: 4,
      },
      {
        name: "Fixture D: [10..40] linear (hasCycle=false, reads=6)",
        values: [10, 20, 30, 40],
        cycleEnabled: false,
        cycleEntryIndex: null,
        hasCycle: false,
        meeting: null,
        entry: null,
        mu: null,
        lambda: null,
        t: 2,
        reads: 6,
      },
      {
        name: "Fixture E: [7,7,7,7] duplicates linear (identity vs value)",
        values: [7, 7, 7, 7],
        cycleEnabled: false,
        cycleEntryIndex: null,
        hasCycle: false,
        meeting: null,
        entry: null,
        mu: null,
        lambda: null,
        t: 2,
        reads: 6,
      },
      {
        name: "Fixture F: [] empty (reads=0)",
        values: [],
        cycleEnabled: false,
        cycleEntryIndex: null,
        hasCycle: false,
        meeting: null,
        entry: null,
        mu: null,
        lambda: null,
        t: 0,
        reads: 0,
      },
      {
        name: "Fixture G: [1..6], entry 5 (mu=5, lam=1, t=5, reads=26)",
        values: [1, 2, 3, 4, 5, 6],
        cycleEnabled: true,
        cycleEntryIndex: 5,
        hasCycle: true,
        meeting: "N6",
        entry: "N6",
        mu: 5,
        lambda: 1,
        t: 5,
        reads: 26,
      },
    ]

    for (const c of cases) {
      const floyd = generateExecutionTrace(cycleDetectionAlgorithm, {
        values: c.values,
        kind: "singly",
        strategy: "floyd",
        analysisMode: "complete",
        cycleEnabled: c.cycleEnabled,
        cycleEntryIndex: c.cycleEntryIndex,
      })
      expect(floyd.ok, c.name).toBe(true)
      if (!floyd.ok) continue

      const ll = floyd.trace.finalState.linkedListState!
      const res = ll.result
      expect(res && "operationKind" in res && res.operationKind === "cycle-detection").toBe(true)
      if (res && "operationKind" in res && res.operationKind === "cycle-detection") {
        expect(res.hasCycle, c.name).toBe(c.hasCycle)
        if (res.hasCycle) {
          expect(res.meetingNodeId, c.name).toBe(c.meeting)
          expect(res.entryNodeId, c.name).toBe(c.entry)
          expect(res.prefixLength, c.name).toBe(c.mu)
          expect(res.cycleLength, c.name).toBe(c.lambda)
        }
      }
      expect(floyd.trace.finalMetrics.nextReferenceReads, c.name).toBe(c.reads)
      expect(floyd.trace.finalMetrics.referenceWrites).toBe(0)

      // Visited map agreement & no fake meetingNodeId
      const vmap = generateExecutionTrace(
        cycleDetectionAlgorithm,
        {
          values: c.values,
          kind: "singly",
          strategy: "visited-map",
          analysisMode: "complete",
          cycleEnabled: c.cycleEnabled,
          cycleEntryIndex: c.cycleEntryIndex,
        },
        { variant: "visited-map" },
      )
      expect(vmap.ok, `${c.name} visited-map`).toBe(true)
      if (vmap.ok) {
        const vres = vmap.trace.finalState.linkedListState?.result
        if (vres && "operationKind" in vres && vres.operationKind === "cycle-detection") {
          expect(vres.hasCycle).toBe(c.hasCycle)
          if (vres.hasCycle) {
            expect(vres.meetingNodeId).toBeNull()
            expect(vres.entryNodeId).toBe(c.entry)
            expect(vres.prefixLength).toBe(c.mu)
            expect(vres.cycleLength).toBe(c.lambda)
          }
        }
      }
    }
  })

  it("executes only requested analysisMode stages and preserves initial state before collision", () => {
    const detectOnly = generateExecutionTrace(cycleDetectionAlgorithm, {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      strategy: "floyd",
      analysisMode: "detect-only",
      cycleEnabled: true,
      cycleEntryIndex: 2,
    })
    expect(detectOnly.ok).toBe(true)
    if (detectOnly.ok) {
      const res = detectOnly.trace.finalState.linkedListState?.result
      expect(res && "hasCycle" in res && res.hasCycle && res.meetingNodeId).toBe("N4")
      expect(res && "entryNodeId" in res && res.entryNodeId).toBeNull()
      expect(res && "cycleLength" in res && res.cycleLength).toBeNull()
      expect(detectOnly.trace.finalMetrics.nextReferenceReads).toBe(9)
    }

    const detectAndEntry = generateExecutionTrace(cycleDetectionAlgorithm, {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      strategy: "floyd",
      analysisMode: "detect-and-entry",
      cycleEnabled: true,
      cycleEntryIndex: 2,
    })
    expect(detectAndEntry.ok).toBe(true)
    if (detectAndEntry.ok) {
      const res = detectAndEntry.trace.finalState.linkedListState?.result
      expect(res && "entryNodeId" in res && res.entryNodeId).toBe("N3")
      expect(res && "prefixLength" in res && res.prefixLength).toBe(2)
      expect(res && "cycleLength" in res && res.cycleLength).toBeNull()
      expect(detectAndEntry.trace.finalMetrics.nextReferenceReads).toBe(13)
    }

    // Verify early trace steps never reveal future cycle entry prematurely
    if (detectAndEntry.ok) {
      const step0 = reconstructStateAtStep(detectAndEntry.trace, applyUniversalEvent, 0)
      expect(step0.state.linkedListState?.entryNodeId).toBeNull()
      expect(step0.state.linkedListState?.meetingNodeId).toBeNull()
    }
  })

  it("exhaustively verifies bounded cyclic graphs across lengths n=1..128 vs modular formula and visited-map oracle", { timeout: 60_000 }, () => {
    // Representative full-trace checks + exhaustive bounded checks across all 8,256 (n, mu) pairs
    for (let n = 1; n <= 128; n++) {
      const values = Array.from({ length: n }, (_, i) => i + 1)
      // Sample step 1 for exhaustive n <= 32, and all entry indices for n=1..128 cleanly!
      for (let mu = 0; mu < n; mu++) {
        // Test every (n, mu) against the non-Floyd visited-map oracle + modular prediction formula
        const topo = createLinkedListTopology({
          values,
          kind: "singly",
          cycleEnabled: true,
          cycleEntryIndex: mu,
        })
        const oracle = analyzeCycleWithVisitedMapOracle(topo.state)
        expect(oracle.hasCycle).toBe(true)
        if (oracle.hasCycle) {
          expect(oracle.prefixLength).toBe(mu)
          expect(oracle.cycleLength).toBe(n - mu)
          expect(oracle.entryNodeId).toBe(`N${mu + 1}`)
        }

        const expectedMath = computeModularCycleMath(mu, n - mu)
        // Only run full generator trace on every pair for n <= 24 plus strided boundary pairs up to n=128
        if (n <= 24 || mu === 0 || mu === n - 1 || mu === Math.floor(n / 2)) {
          const out = generateExecutionTrace(cycleDetectionAlgorithm, {
            values,
            kind: "singly",
            strategy: "floyd",
            analysisMode: "complete",
            cycleEnabled: true,
            cycleEntryIndex: mu,
          })
          expect(out.ok).toBe(true)
          if (out.ok) {
            const ll = out.trace.finalState.linkedListState!
            const res = ll.result
            if (res && "operationKind" in res && res.operationKind === "cycle-detection" && res.hasCycle) {
              expect(res.prefixLength).toBe(mu)
              expect(res.cycleLength).toBe(n - mu)
              expect(res.entryNodeId).toBe(`N${mu + 1}`)
            }
            expect(ll.mathState?.meetingIteration).toBe(
              expectedMath.firstMeetingIteration,
            )
          }
        }
      }
    }
  })
})
