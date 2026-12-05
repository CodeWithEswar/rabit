import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { findMiddleNodeAlgorithm } from "./definition"

function oracleMiddle(
  values: readonly number[],
  policy: "first" | "second",
): { index: number; value: number } | null {
  const n = values.length
  if (n === 0) return null
  const idx = policy === "first" ? Math.floor((n - 1) / 2) : Math.floor(n / 2)
  return { index: idx, value: values[idx]! }
}

describe("Phase 20.4.05 — Find Middle Node Production Engine", () => {
  it("satisfies all Section 25 fixtures and exact Section 22 nextReferenceReads formulas", () => {
    const cases: Array<{
      values: number[]
      policy: "first" | "second"
      expectedIndex: number | null
      expectedValue: number | null
      expectedNodeId: string | null
    }> = [
      { values: [], policy: "second", expectedIndex: null, expectedValue: null, expectedNodeId: null },
      { values: [], policy: "first", expectedIndex: null, expectedValue: null, expectedNodeId: null },
      { values: [42], policy: "second", expectedIndex: 0, expectedValue: 42, expectedNodeId: "N1" },
      { values: [42], policy: "first", expectedIndex: 0, expectedValue: 42, expectedNodeId: "N1" },
      { values: [10, 20], policy: "first", expectedIndex: 0, expectedValue: 10, expectedNodeId: "N1" },
      { values: [10, 20], policy: "second", expectedIndex: 1, expectedValue: 20, expectedNodeId: "N2" },
      { values: [10, 20, 30, 40, 50], policy: "second", expectedIndex: 2, expectedValue: 30, expectedNodeId: "N3" },
      { values: [10, 20, 30, 40, 50, 60], policy: "first", expectedIndex: 2, expectedValue: 30, expectedNodeId: "N3" },
      { values: [10, 20, 30, 40, 50, 60], policy: "second", expectedIndex: 3, expectedValue: 40, expectedNodeId: "N4" },
      { values: [7, 7, 7, 7], policy: "first", expectedIndex: 1, expectedValue: 7, expectedNodeId: "N2" },
      { values: [7, 7, 7, 7], policy: "second", expectedIndex: 2, expectedValue: 7, expectedNodeId: "N3" },
    ]

    for (const c of cases) {
      for (const strategy of ["fast-slow", "two-pass"] as const) {
        const out = generateExecutionTrace(
          findMiddleNodeAlgorithm,
          { values: c.values, kind: "singly", policy: c.policy, strategy },
          { variant: strategy },
        )
        expect(out.ok).toBe(true)
        if (!out.ok) continue

        const ll = out.trace.finalState.linkedListState!
        const res = ll.result
        expect(res && "operationKind" in res && res.operationKind === "find-middle-node").toBe(true)
        if (res && "operationKind" in res && res.operationKind === "find-middle-node") {
          if (c.expectedIndex === null) {
            expect(res.middle).toBeNull()
            expect(res.status).toBe("empty")
          } else {
            expect(res.middle?.nodeId).toBe(c.expectedNodeId)
            expect(res.middle?.value).toBe(c.expectedValue)
            expect(res.middle?.index).toBe(c.expectedIndex)
            expect(res.middle?.policy).toBe(c.policy)
          }
        }

        const n = c.values.length
        const expectedK =
          n === 0
            ? 0
            : c.policy === "first"
              ? Math.max(0, Math.floor((n - 1) / 2))
              : Math.floor(n / 2)
        const expectedReads = n === 0 ? 0 : n + expectedK

        expect(out.trace.finalMetrics.nextReferenceReads).toBe(expectedReads)
        expect(out.trace.finalMetrics.completedIterations).toBe(expectedK)
        expect(out.trace.finalMetrics.referenceWrites).toBe(0)
        expect(out.trace.finalMetrics.nodeAllocations).toBe(0)
        expect(out.trace.finalMetrics.nodeReleases).toBe(0)
      }
    }
  })

  it("supports doubly linked linear lists and rejects cyclic / circular topologies cleanly", () => {
    const doublyOut = generateExecutionTrace(findMiddleNodeAlgorithm, {
      values: [12, 24, 36, 48, 60],
      kind: "doubly",
      policy: "second",
      strategy: "fast-slow",
    })
    expect(doublyOut.ok).toBe(true)
    if (doublyOut.ok) {
      const res = doublyOut.trace.finalState.linkedListState?.result
      expect(res && "middle" in res && res.middle?.nodeId).toBe("N3")
    }

    const circularRejected = generateExecutionTrace(findMiddleNodeAlgorithm, {
      values: [10, 20, 30],
      kind: "circular-singly",
      policy: "second",
    })
    expect(circularRejected.ok).toBe(false)

    const lassoRejected = generateExecutionTrace(findMiddleNodeAlgorithm, {
      values: [10, 20, 30],
      kind: "singly",
      cycleEnabled: true,
      policy: "second",
    })
    expect(lassoRejected.ok).toBe(false)
  })

  it("verifies exhaustive acyclic lengths 0..128 against independent oracle & exact seek replay", () => {
    for (let n = 0; n <= 128; n++) {
      const values = Array.from({ length: n }, (_, i) => i * 3 - 50)
      for (const policy of ["first", "second"] as const) {
        const expected = oracleMiddle(values, policy)
        const out = generateExecutionTrace(findMiddleNodeAlgorithm, {
          values,
          kind: "singly",
          policy,
          strategy: "fast-slow",
        })
        expect(out.ok).toBe(true)
        if (!out.ok) continue
        const res = out.trace.finalState.linkedListState?.result
        if (expected === null) {
          expect(res && "middle" in res && res.middle).toBeNull()
        } else {
          expect(res && "middle" in res && res.middle?.index).toBe(expected.index)
          expect(res && "middle" in res && res.middle?.value).toBe(expected.value)
        }
      }
    }

    // Check deterministic checkpoint & reverse replay on n=10
    const replayOut = generateExecutionTrace(findMiddleNodeAlgorithm, {
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      kind: "singly",
      policy: "first",
    })
    expect(replayOut.ok).toBe(true)
    if (replayOut.ok && replayOut.trace.events.length > 4) {
      const forward = reconstructStateAtStep(replayOut.trace, applyUniversalEvent, 5)
      const end = reconstructStateAtStep(
        replayOut.trace,
        applyUniversalEvent,
        replayOut.trace.events.length - 1,
      )
      const back = reconstructStateAtStep(replayOut.trace, applyUniversalEvent, 5)
      expect(end.state.linkedListState?.middleNodeId).toBe("N5")
      expect(back.state.linkedListState).toEqual(forward.state.linkedListState)
    }
  })
})
