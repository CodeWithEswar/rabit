import { describe, expect, it } from "vitest"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { analyzeCycleWithVisitedMapOracle } from "../../../structures/linked-list/cycle-analysis"
import { validateLinkedListState } from "../../../structures/linked-list/invariants"
import { applyLinkedListMutationOnce } from "../../../structures/linked-list/transactions"
import { cycleRemovalAlgorithm } from "./definition"

describe("Phase 20.4.07 — Cycle Removal & Transactional Reference Repair Engine", () => {
  it("satisfies all Section 60 fixtures preserving identities, addresses, order, and zero allocs/releases", () => {
    const cases = [
      {
        values: [10, 20, 30, 40, 50],
        kind: "singly" as const,
        cycleEnabled: true,
        cycleEntryIndex: 2,
        expectRemoved: true,
        entry: "N3",
        from: "N5",
        reads: 16,
      },
      {
        values: [10, 20, 30, 40],
        kind: "singly" as const,
        cycleEnabled: true,
        cycleEntryIndex: 0,
        expectRemoved: true,
        entry: "N1",
        from: "N4",
        reads: 16,
      },
      {
        values: [42],
        kind: "singly" as const,
        cycleEnabled: true,
        cycleEntryIndex: 0,
        expectRemoved: true,
        entry: "N1",
        from: "N1",
        reads: 4,
      },
      {
        values: [10, 20],
        kind: "singly" as const,
        cycleEnabled: true,
        cycleEntryIndex: 1,
        expectRemoved: true,
        entry: "N2",
        from: "N2",
        reads: 6,
      },
      {
        values: [7, 7, 7],
        kind: "singly" as const,
        cycleEnabled: true,
        cycleEntryIndex: 1,
        expectRemoved: true,
        entry: "N2",
        from: "N3",
        reads: 10,
      },
      {
        values: [10, 20, 30],
        kind: "singly" as const,
        cycleEnabled: false,
        cycleEntryIndex: null,
        expectRemoved: false,
        entry: null,
        from: null,
        reads: 4,
      },
      {
        values: [],
        kind: "singly" as const,
        cycleEnabled: false,
        cycleEntryIndex: null,
        expectRemoved: false,
        entry: null,
        from: null,
        reads: 0,
      },
    ]

    for (const c of cases) {
      const out = generateExecutionTrace(cycleRemovalAlgorithm, {
        values: c.values,
        kind: c.kind,
        cycleEnabled: c.cycleEnabled,
        cycleEntryIndex: c.cycleEntryIndex,
      })
      expect(out.ok).toBe(true)
      if (!out.ok) continue

      const ll = out.trace.finalState.linkedListState!
      const res = ll.result
      expect(res && "operationKind" in res && res.operationKind === "cycle-removal").toBe(true)
      if (res && "operationKind" in res && res.operationKind === "cycle-removal") {
        expect(res.removed).toBe(c.expectRemoved)
        expect(res.finalValues).toEqual(c.values)
        expect(res.finalOrderedNodeIds).toEqual(
          c.values.map((_, i) => `N${i + 1}`),
        )
        if (res.removed) {
          expect(res.entryNodeId).toBe(c.entry)
          expect(res.removedEdgeFrom).toBe(c.from)
          expect(res.removedEdgeTo).toBe(c.entry)
          expect(res.finalHead).toBe("N1")
          expect(res.finalTail).toBe(c.from)
          expect(res.finalSize).toBe(c.values.length)
        }
      }

      // Exact metrics & linear validation
      expect(out.trace.finalMetrics.nextReferenceReads).toBe(c.reads)
      expect(out.trace.finalMetrics.nextReferenceWrites).toBe(c.expectRemoved ? 1 : 0)
      expect(out.trace.finalMetrics.nodeAllocations).toBe(0)
      expect(out.trace.finalMetrics.nodeReleases).toBe(0)

      const finalValidation = validateLinkedListState(ll.list)
      expect(finalValidation.ok).toBe(true)
      const oracle = analyzeCycleWithVisitedMapOracle(ll.list)
      expect(oracle.hasCycle).toBe(false)

      // Removing a cycle twice produces no second mutation
      const secondPass = generateExecutionTrace(cycleRemovalAlgorithm, {
        values: c.values,
        kind: "singly",
        cycleEnabled: false,
        topology: ll.list,
      })
      expect(secondPass.ok).toBe(true)
      if (secondPass.ok) {
        const res2 = secondPass.trace.finalState.linkedListState?.result
        expect(res2 && "removed" in res2 && res2.removed).toBe(false)
        expect(secondPass.trace.finalMetrics.nextReferenceWrites).toBe(0)
      }
    }
  })

  it("handles intentional circular singly linearization, rejects doubly repair, and guards transactional apply", () => {
    const circOut = generateExecutionTrace(cycleRemovalAlgorithm, {
      values: [10, 20, 30, 40],
      kind: "circular-singly",
    })
    expect(circOut.ok).toBe(true)
    if (circOut.ok) {
      const ll = circOut.trace.finalState.linkedListState!
      const res = ll.result
      expect(res && "intentionalCircular" in res && res.intentionalCircular).toBe(true)
      expect(ll.list.kind).toBe("singly")
      expect(ll.list.tail).toBe("N4")
    }

    const doublyOut = generateExecutionTrace(cycleRemovalAlgorithm, {
      values: [10, 20, 30],
      kind: "doubly",
      cycleEnabled: false,
    })
    expect(doublyOut.ok).toBe(false)

    // Property checks across seeded lengths n=1..128 boundaries
    for (const n of [1, 2, 5, 17, 64, 128]) {
      const values = Array.from({ length: n }, (_, i) => i - 20)
      for (const mu of [0, Math.floor(n / 2), n - 1]) {
        const out = generateExecutionTrace(cycleRemovalAlgorithm, {
          values,
          kind: "singly",
          cycleEnabled: true,
          cycleEntryIndex: mu,
        })
        expect(out.ok).toBe(true)
        if (!out.ok) continue
        const ll = out.trace.finalState.linkedListState!
        expect(ll.orderedNodeIds).toEqual(values.map((_, i) => `N${i + 1}`))
        expect(analyzeCycleWithVisitedMapOracle(ll.list).hasCycle).toBe(false)
        expect(out.trace.finalMetrics.nextReferenceWrites).toBe(1)
      }
    }

    const commit1 = applyLinkedListMutationOnce({
      currentInputVersion: 1,
      traceInputVersion: 1,
      alreadyAppliedVersion: null,
      resultStatus: "removed",
      finalValues: [10, 20, 30, 40, 50],
    })
    expect(commit1.applied).toBe(true)
    const staleCommit = applyLinkedListMutationOnce({
      currentInputVersion: 2,
      traceInputVersion: 1,
      alreadyAppliedVersion: null,
      resultStatus: "removed",
      finalValues: [10, 20, 30, 40, 50],
    })
    expect(staleCommit.applied).toBe(false)
  })
})
