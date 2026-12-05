import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { createLinkedListTopology } from "../../../structures/linked-list/topology"
import { removeNthNodeFromEndAlgorithm } from "./definition"

describe("Phase 20.4.09 — Remove Nth Node from End Production Engine", () => {
  it("satisfies Section 47 fixtures with exact reads, writes, releases & validation rejections", () => {
    const validCases = [
      {
        values: [10, 20, 30, 40, 50],
        n: 2,
        expected: [10, 20, 30, 50],
        removedId: "N4",
        reads: 9,
        writes: 1,
      },
      {
        values: [10, 20, 30, 40],
        n: 4,
        expected: [20, 30, 40],
        removedId: "N1",
        reads: 5,
        writes: 0,
      },
      {
        values: [10, 20, 30, 40],
        n: 1,
        expected: [10, 20, 30],
        removedId: "N4",
        reads: 8,
        writes: 1,
      },
      {
        values: [42],
        n: 1,
        expected: [],
        removedId: "N1",
        reads: 2,
        writes: 0,
      },
      {
        values: [7, 7, 7, 7],
        n: 2,
        expected: [7, 7, 7],
        removedId: "N3",
        reads: 7,
        writes: 1,
      },
      {
        values: [-5, 0, -3, 8],
        n: 3,
        expected: [-5, -3, 8],
        removedId: "N2",
        reads: 6,
        writes: 1,
      },
    ]

    for (const c of validCases) {
      for (const strategy of ["one-pass", "two-pass"] as const) {
        const out = generateExecutionTrace(
          removeNthNodeFromEndAlgorithm,
          { values: c.values, kind: "singly", requestedN: c.n, strategy },
          { variant: strategy },
        )
        expect(out.ok).toBe(true)
        if (!out.ok) continue

        const res = out.trace.finalState.linkedListState?.result
        expect(
          res &&
            "operationKind" in res &&
            res.operationKind === "remove-nth-node-from-end" &&
            res.status === "removed",
        ).toBe(true)
        if (
          res &&
          "operationKind" in res &&
          res.operationKind === "remove-nth-node-from-end" &&
          res.status === "removed"
        ) {
          expect(res.finalValues).toEqual(c.expected)
          expect(res.removedNodeId).toBe(c.removedId)
          expect(res.removedIndex).toBe(c.values.length - c.n)
          expect(res.finalSize).toBe(c.values.length - 1)
        }
        expect(out.trace.finalMetrics.nextReferenceReads).toBe(c.reads)
        expect(out.trace.finalMetrics.nextReferenceWrites).toBe(c.writes)
        expect(out.trace.finalMetrics.nodeReleases).toBe(1)
        expect(out.trace.finalMetrics.nodeAllocations).toBe(0)
      }
    }

    const invalidCases = [
      { values: [], n: 1 },
      { values: [10, 20], n: 0 },
      { values: [10, 20], n: 3 },
      { values: [10, 20], n: -1 },
    ]
    for (const inv of invalidCases) {
      const out = generateExecutionTrace(removeNthNodeFromEndAlgorithm, {
        values: inv.values,
        kind: "singly",
        requestedN: inv.n,
      })
      expect(out.ok).toBe(true)
      if (out.ok) {
        const res = out.trace.finalState.linkedListState?.result
        expect(res && "status" in res && res.status === "rejected").toBe(true)
      }
    }

    const cyclic = createLinkedListTopology({
      values: [1, 2, 3],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 1,
    })
    const cycOut = generateExecutionTrace(removeNthNodeFromEndAlgorithm, {
      values: [1, 2, 3],
      kind: "singly",
      requestedN: 1,
      listState: cyclic.state,
    })
    expect(cycOut.ok).toBe(true)
    if (cycOut.ok) {
      const res = cycOut.trace.finalState.linkedListState?.result
      expect(res && "status" in res && res.status === "rejected").toBe(true)
    }
  })

  it("exhaustively verifies bounded lengths L=1..24 across all valid N plus boundary cases up to L=128", () => {
    for (let L = 1; L <= 24; L++) {
      const values = Array.from({ length: L }, (_, i) => (i + 1) * 10)
      for (let N = 1; N <= L; N++) {
        const expectedReads = N === L ? L + 1 : 2 * L - N + 1
        const expectedWrites = N === L ? 0 : 1
        for (const strategy of ["one-pass", "two-pass"] as const) {
          const out = generateExecutionTrace(
            removeNthNodeFromEndAlgorithm,
            { values, kind: "singly", requestedN: N, strategy },
            { variant: strategy },
          )
          expect(out.ok).toBe(true)
          if (out.ok) {
            expect(out.trace.finalMetrics.nextReferenceReads).toBe(expectedReads)
            expect(out.trace.finalMetrics.nextReferenceWrites).toBe(expectedWrites)
            const res = out.trace.finalState.linkedListState?.result
            if (
              res &&
              "operationKind" in res &&
              res.operationKind === "remove-nth-node-from-end" &&
              res.status === "removed"
            ) {
              expect(res.removedIndex).toBe(L - N)
              expect(res.removedNodeId).toBe(`N${L - N + 1}`)
              expect(res.finalValues).toEqual(values.filter((_, idx) => idx !== L - N))
            }
          }
        }
      }
    }

    const values128 = Array.from({ length: 128 }, (_, i) => i)
    for (const N of [1, 64, 128]) {
      const out = generateExecutionTrace(removeNthNodeFromEndAlgorithm, {
        values: values128,
        kind: "singly",
        requestedN: N,
        strategy: "one-pass",
      })
      expect(out.ok).toBe(true)
      if (out.ok) {
        const expectedReads = N === 128 ? 129 : 256 - N + 1
        expect(out.trace.finalMetrics.nextReferenceReads).toBe(expectedReads)
        const mid = reconstructStateAtStep(
          out.trace,
          applyUniversalEvent,
          Math.floor(out.trace.events.length / 2),
        )
        expect(mid.state.linkedListState).toBeDefined()
      }
    }
  })
})
