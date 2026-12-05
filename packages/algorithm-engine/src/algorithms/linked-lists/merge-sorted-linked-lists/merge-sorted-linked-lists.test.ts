import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { createDisjointMultiListState } from "../../../structures/linked-list/multi-list"
import { mergeSortedLinkedListsAlgorithm } from "./definition"

describe("Phase 20.4.08 — Merge Sorted Linked Lists Production Engine", () => {
  it("satisfies Section 29 Fixtures A-G with exact metrics, stability and validation guards", () => {
    // Fixture A: A=[1,3,5], B=[2,4,6]
    const fA = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [1, 3, 5],
      valuesB: [2, 4, 6],
      kind: "singly",
      strategy: "iterative",
    })
    expect(fA.ok).toBe(true)
    if (fA.ok) {
      const ll = fA.trace.finalState.linkedListState!
      const res = ll.result
      expect(res && "operationKind" in res && res.operationKind === "merge-sorted-linked-lists" && res.status === "merged").toBe(true)
      if (res && "finalValues" in res) {
        expect(res.finalValues).toEqual([1, 2, 3, 4, 5, 6])
        expect(res.finalOrderedNodeIds).toEqual(["A1", "B1", "A2", "B2", "A3", "B3"])
      }
      expect(fA.trace.finalMetrics.comparisons).toBe(5)
      expect(fA.trace.finalMetrics.valueReads).toBe(10)
      expect(fA.trace.finalMetrics.nextReferenceReads).toBe(5)
      expect(fA.trace.finalMetrics.nextReferenceWrites).toBe(5)
      expect(fA.trace.finalMetrics.nodeAllocations).toBe(0)
      expect(fA.trace.finalMetrics.nodeReleases).toBe(0)
    }

    // Fixture B: A=[1,2,3], B=[10,20,30]
    const fB = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [1, 2, 3],
      valuesB: [10, 20, 30],
      kind: "singly",
      strategy: "iterative",
    })
    expect(fB.ok).toBe(true)
    if (fB.ok) {
      expect(fB.trace.finalMetrics.comparisons).toBe(3)
      expect(fB.trace.finalMetrics.nextReferenceWrites).toBe(3)
    }

    // Fixture C & D: A=[], B=[2,4,6] and A=[], B=[]
    const fC = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [],
      valuesB: [2, 4, 6],
      kind: "singly",
    })
    expect(fC.ok).toBe(true)
    if (fC.ok) {
      expect(fC.trace.finalMetrics.comparisons).toBe(0)
      expect(fC.trace.finalMetrics.nextReferenceWrites).toBe(0)
      const res = fC.trace.finalState.linkedListState?.result
      if (res && "finalValues" in res) expect(res.finalValues).toEqual([2, 4, 6])
    }

    const fD = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [],
      valuesB: [],
      kind: "singly",
    })
    expect(fD.ok).toBe(true)
    if (fD.ok) {
      const res = fD.trace.finalState.linkedListState?.result
      if (res && "finalValues" in res) expect(res.finalValues).toEqual([])
      expect(fD.trace.finalMetrics.comparisons).toBe(0)
    }

    // Fixture E: Stable equal ties [1,3,3,5] + [1,3,4] -> A precedes B
    const fE = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [1, 3, 3, 5],
      valuesB: [1, 3, 4],
      kind: "singly",
    })
    expect(fE.ok).toBe(true)
    if (fE.ok) {
      const res = fE.trace.finalState.linkedListState?.result
      if (res && "finalOrderedNodeIds" in res) {
        expect(res.finalValues).toEqual([1, 1, 3, 3, 3, 4, 5])
        expect(res.finalOrderedNodeIds).toEqual([
          "A1",
          "B1",
          "A2",
          "A3",
          "B2",
          "B3",
          "A4",
        ])
      }
    }

    // Fixture F: Signed negatives
    const fF = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [-8, -3, 0],
      valuesB: [-5, -1, 4],
      kind: "singly",
    })
    expect(fF.ok).toBe(true)
    if (fF.ok) {
      const res = fF.trace.finalState.linkedListState?.result
      if (res && "finalValues" in res) {
        expect(res.finalValues).toEqual([-8, -5, -3, -1, 0, 4])
      }
    }

    // Fixture G: Unsorted input rejected cleanly
    const fG = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [3, 1, 5],
      valuesB: [2, 4, 6],
      kind: "singly",
    })
    expect(fG.ok).toBe(true)
    if (fG.ok) {
      const res = fG.trace.finalState.linkedListState?.result
      expect(res && "status" in res && res.status === "rejected").toBe(true)
    }

    // Overlapping node identity rejection
    const overlap = createDisjointMultiListState({
      valuesA: [1, 3],
      valuesB: [2, 4],
    })
    overlap.multiList.nodes.B2!.next = "A2"
    overlap.multiList.roots.B!.tail = "A2"
    overlap.multiList.roots.B!.size = 3
    const overlapOut = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
      valuesA: [1, 3],
      valuesB: [2, 4],
      kind: "singly",
      multiList: overlap.multiList,
    })
    expect(overlapOut.ok).toBe(true)
    if (overlapOut.ok) {
      const res = overlapOut.trace.finalState.linkedListState?.result
      expect(res && "status" in res && res.status === "rejected").toBe(true)
    }
  })

  it("verifies recursive and copy-based strategies plus deterministic seeded property oracles", () => {
    const rec = generateExecutionTrace(
      mergeSortedLinkedListsAlgorithm,
      { valuesA: [1, 3, 5], valuesB: [2, 4, 6], kind: "singly", strategy: "recursive" },
      { variant: "recursive" },
    )
    expect(rec.ok).toBe(true)
    if (rec.ok) {
      expect(rec.trace.finalMetrics.comparisons).toBe(5)
      expect(rec.trace.finalMetrics.nextReferenceWrites).toBe(5)
      expect(rec.trace.finalMetrics.recursiveCalls).toBe(6)
      expect(rec.trace.finalMetrics.maxRecursionDepth).toBe(6)
      const res = rec.trace.finalState.linkedListState?.result
      if (res && "finalOrderedNodeIds" in res) {
        expect(res.finalOrderedNodeIds).toEqual(["A1", "B1", "A2", "B2", "A3", "B3"])
      }
      const midSnap = reconstructStateAtStep(
        rec.trace,
        applyUniversalEvent,
        Math.floor(rec.trace.events.length / 2),
      )
      expect(midSnap.state.linkedListState).toBeDefined()
    }

    const copyOut = generateExecutionTrace(
      mergeSortedLinkedListsAlgorithm,
      { valuesA: [1, 3], valuesB: [2, 4], kind: "singly", strategy: "copy" },
      { variant: "copy" },
    )
    expect(copyOut.ok).toBe(true)
    if (copyOut.ok) {
      expect(copyOut.trace.finalMetrics.nodeAllocations).toBe(4)
      const ll = copyOut.trace.finalState.linkedListState!
      expect(ll.multiList?.roots.A?.head).toBe("A1")
      expect(ll.multiList?.roots.B?.head).toBe("B1")
      const res = ll.result
      if (res && "operationKind" in res && res.operationKind === "merge-sorted-linked-lists") {
        expect(res.allocatedNodeCount).toBe(4)
        expect(res.reusedNodeCount).toBe(0)
        expect(res.finalOrderedNodeIds).toEqual(["M1", "M2", "M3", "M4"])
      }
    }

    for (let trial = 0; trial < 20; trial++) {
      const m = (trial * 3) % 10
      const n = (trial * 5 + 2) % 10
      const valuesA: number[] = []
      const valuesB: number[] = []
      let curA = -5
      let curB = -4
      for (let i = 0; i < m; i++) {
        curA += (trial + i) % 3
        valuesA.push(curA)
      }
      for (let j = 0; j < n; j++) {
        curB += (trial + j + 1) % 3
        valuesB.push(curB)
      }

      const oracle = [
        ...valuesA.map((v, idx) => ({ v, id: `A${idx + 1}`, src: 0 })),
        ...valuesB.map((v, idx) => ({ v, id: `B${idx + 1}`, src: 1 })),
      ].sort((x, y) => x.v - y.v || x.src - y.src)

      const out = generateExecutionTrace(mergeSortedLinkedListsAlgorithm, {
        valuesA,
        valuesB,
        kind: "singly",
        strategy: "iterative",
      })
      expect(out.ok).toBe(true)
      if (out.ok) {
        const res = out.trace.finalState.linkedListState?.result
        if (res && "finalOrderedNodeIds" in res) {
          expect(res.finalOrderedNodeIds).toEqual(oracle.map((o) => o.id))
          expect(res.finalValues).toEqual(oracle.map((o) => o.v))
        }
        const c = out.trace.finalMetrics.comparisons
        if (m > 0 && n > 0) {
          expect(c).toBeGreaterThanOrEqual(Math.min(m, n))
          expect(c).toBeLessThanOrEqual(m + n - 1)
          expect(out.trace.finalMetrics.nextReferenceWrites).toBe(c)
        } else {
          expect(c).toBe(0)
          expect(out.trace.finalMetrics.nextReferenceWrites).toBe(0)
        }
      }
    }
  })
})
