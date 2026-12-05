import { describe, expect, it } from "vitest"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { getMultiListRootOrder } from "../../../structures/linked-list/multi-list"
import { createSharedSuffixMultiListState } from "../../../structures/linked-list/shared-topology"
import type { LinkedListIntersectionResult, MultiListState } from "../../../structures/linked-list/types"
import { intersectionOfLinkedListsAlgorithm } from "./definition"

function runIntersection(
  prefixA: number[],
  prefixB: number[],
  sharedSuffix: number[],
  strategy: "pointer-switching" | "length-alignment" | "hash-set" = "pointer-switching",
  kind: "singly" | "doubly" | "circular-singly" | "circular-doubly" = "singly",
) {
  const res = generateExecutionTrace(
    intersectionOfLinkedListsAlgorithm,
    { prefixA, prefixB, sharedSuffix, kind, strategy },
    { variant: strategy },
  )
  if (!res.ok) throw new Error(`Trace generation failed: ${res.message}`)
  return res.trace
}

function runRawMultiList(
  multiList: MultiListState,
  strategy: "pointer-switching" | "length-alignment" | "hash-set" = "pointer-switching",
) {
  const res = generateExecutionTrace(
    intersectionOfLinkedListsAlgorithm,
    { prefixA: [], prefixB: [], sharedSuffix: [], kind: "singly", strategy, multiList },
    { variant: strategy },
  )
  if (!res.ok) throw new Error(`Trace generation failed: ${res.message}`)
  return res.trace
}

describe("Intersection of Linked Lists (Phase 20.4.10)", () => {
  it("Fixture A: classic unequal Y-intersection A[4,1]+B[5,6,1]->C[8,9] verifies exact pointer-switching formulas", () => {
    const out = runIntersection([4, 1], [5, 6, 1], [8, 9], "pointer-switching")
    const ll = out.finalState.linkedListState!
    const res = ll.result as LinkedListIntersectionResult
    expect(res.status).toBe("intersecting")
    if (res.status !== "intersecting") throw new Error("expected intersecting")
    expect(res.nodeId).toBe("C1")
    expect(res.value).toBe(8)

    expect(out.finalMetrics.completedIterations).toBe(8)
    expect(out.finalMetrics.identityComparisons).toBe(9)
    expect(out.finalMetrics.headSwitches).toBe(2)
    expect(out.finalMetrics.nextReferenceReads).toBe(14)
    expect(out.finalMetrics.nextReferenceWrites).toBe(0)
    expect(out.finalMetrics.nodeAllocations).toBe(0)
    expect(out.finalMetrics.nodeReleases).toBe(0)
    expect(out.finalMetrics.valueComparisons).toBe(0)
  })

  it("Fixture B: disjoint equal-value lists A[1,2] and B[1,2] return null without value matching", () => {
    for (const strategy of ["pointer-switching", "length-alignment", "hash-set"] as const) {
      const out = runIntersection([1, 2], [1, 2], [], strategy)
      const ll = out.finalState.linkedListState!
      const res = ll.result as LinkedListIntersectionResult
      expect(res.status).toBe("disjoint")
      expect(res.intersects).toBe(false)
      expect(ll.intersectionNodeId ?? null).toBeNull()
      expect(out.finalMetrics.nextReferenceWrites).toBe(0)
    }
  })

  it("Fixture C: equal-value identity trap [7,7]+[7,7,7]->C[7] ignores A1/B1 and returns C1", () => {
    for (const strategy of ["pointer-switching", "length-alignment", "hash-set"] as const) {
      const out = runIntersection([7, 7], [7, 7, 7], [7], strategy)
      const res = out.finalState.linkedListState!.result as LinkedListIntersectionResult
      expect(res.status).toBe("intersecting")
      if (res.status === "intersecting") {
        expect(res.nodeId).toBe("C1")
        expect(res.value).toBe(7)
      }
    }
  })

  it("Fixture D: shared head []+[]->C[7,8] detects C1 in 0 iterations, 1 comparison, 0 switches", () => {
    const out = runIntersection([], [], [7, 8], "pointer-switching")
    const res = out.finalState.linkedListState!.result as LinkedListIntersectionResult
    expect(res.status).toBe("intersecting")
    if (res.status === "intersecting") expect(res.nodeId).toBe("C1")
    expect(out.finalMetrics.completedIterations).toBe(0)
    expect(out.finalMetrics.identityComparisons).toBe(1)
    expect(out.finalMetrics.headSwitches).toBe(0)
    expect(out.finalMetrics.nextReferenceReads).toBe(0)
  })

  it("Fixture E: both empty []+[]->null terminates cleanly in 0 iterations and 1 comparison", () => {
    const out = runIntersection([], [], [], "pointer-switching")
    const res = out.finalState.linkedListState!.result as LinkedListIntersectionResult
    expect(res.status).toBe("disjoint")
    expect(out.finalMetrics.completedIterations).toBe(0)
    expect(out.finalMetrics.identityComparisons).toBe(1)
    expect(out.finalMetrics.headSwitches).toBe(0)
  })

  it("Fixture F: asymmetric head-in-suffix A[1,2]+B[]->C[3,4] returns C1 cleanly", () => {
    for (const strategy of ["pointer-switching", "length-alignment", "hash-set"] as const) {
      const out = runIntersection([1, 2], [], [3, 4], strategy)
      const res = out.finalState.linkedListState!.result as LinkedListIntersectionResult
      expect(res.status).toBe("intersecting")
      if (res.status === "intersecting") expect(res.nodeId).toBe("C1")
    }
  })

  it("Hash-Set strategy records m setInsertions, maxSetSize === m, and zero mutations", () => {
    const out = runIntersection([4, 1], [5, 6, 1], [8, 9], "hash-set")
    expect(out.finalMetrics.setInsertions).toBe(4)
    expect(out.finalMetrics.maxSetSize).toBe(4)
    expect(out.finalMetrics.setLookups).toBeGreaterThanOrEqual(4)
    expect(out.finalState.linkedListState!.visitedSetIds).toEqual(["A1", "A2", "C1", "C2"])
    expect(out.finalMetrics.nextReferenceWrites).toBe(0)
  })

  it("Length Alignment strategy aligns |m - n| without altering references", () => {
    const out = runIntersection([4, 1], [5, 6, 1], [8, 9], "length-alignment")
    const res = out.finalState.linkedListState!.result as LinkedListIntersectionResult
    expect(res.status).toBe("intersecting")
    if (res.status === "intersecting") expect(res.nodeId).toBe("C1")
    expect(out.finalMetrics.countIncrements).toBe(9)
    expect(out.finalMetrics.nextReferenceWrites).toBe(0)
  })

  it("Fixture G: enforces 128 distinct-node limit and rejects cyclic/corrupted/unsupported topologies cleanly", () => {
    expect(() =>
      createSharedSuffixMultiListState({
        prefixA: Array.from({ length: 60 }, (_, i) => i),
        prefixB: Array.from({ length: 60 }, (_, i) => i),
        sharedSuffix: Array.from({ length: 10 }, (_, i) => i),
      }),
    ).toThrow(/exceeds maximum of 128/)

    const doublyOut = runIntersection([1], [2], [3], "pointer-switching", "doubly")
    expect((doublyOut.finalState.linkedListState!.result as LinkedListIntersectionResult).status).toBe("rejected")

    const cyclic = createSharedSuffixMultiListState({
      prefixA: [1, 2],
      prefixB: [3],
      sharedSuffix: [4, 5],
    })
    cyclic.multiList.nodes.C2!.next = "C1"
    const cyclicOut = runRawMultiList(cyclic.multiList)
    expect((cyclicOut.finalState.linkedListState!.result as LinkedListIntersectionResult).status).toBe("rejected")
  })

  it("Property oracle: all strategies agree on intersection NodeId across exhaustive small topologies and preserve chains read-only", () => {
    for (let p = 0; p <= 4; p++) {
      for (let q = 0; q <= 4; q++) {
        for (let s = 0; s <= 3; s++) {
          const prefixA = Array.from({ length: p }, () => 7)
          const prefixB = Array.from({ length: q }, () => 7)
          const shared = Array.from({ length: s }, () => 7)
          const sw = runIntersection(prefixA, prefixB, shared, "pointer-switching")
          const la = runIntersection(prefixA, prefixB, shared, "length-alignment")
          const hs = runIntersection(prefixA, prefixB, shared, "hash-set")

          const resSw = sw.finalState.linkedListState!.result as LinkedListIntersectionResult
          const resLa = la.finalState.linkedListState!.result as LinkedListIntersectionResult
          const resHs = hs.finalState.linkedListState!.result as LinkedListIntersectionResult

          if (s > 0) {
            expect(resSw.status).toBe("intersecting")
            expect(resLa.status).toBe("intersecting")
            expect(resHs.status).toBe("intersecting")
            if (resSw.status === "intersecting" && resLa.status === "intersecting" && resHs.status === "intersecting") {
              expect(resSw.nodeId).toBe("C1")
              expect(resLa.nodeId).toBe("C1")
              expect(resHs.nodeId).toBe("C1")
            }
          } else {
            expect(resSw.status).toBe("disjoint")
            expect(resLa.status).toBe("disjoint")
            expect(resHs.status).toBe("disjoint")
          }

          const m = sw.finalMetrics
          if (p === q) {
            expect(m.completedIterations).toBe(p)
            expect(m.headSwitches).toBe(0)
            expect(m.nextReferenceReads).toBe(2 * p)
          } else {
            const expectedT = p + q + s + 1
            expect(m.completedIterations).toBe(expectedT)
            expect(m.headSwitches).toBe(2)
            expect(m.nextReferenceReads).toBe(2 * expectedT - 2)
          }
          expect(m.identityComparisons).toBe(m.completedIterations + 1)

          const multi = sw.finalState.linkedListState!.multiList!
          expect(getMultiListRootOrder(multi, "A").length).toBe(p + s)
          expect(getMultiListRootOrder(multi, "B").length).toBe(q + s)
        }
      }
    }
  })

  it("Guarantees bit-for-bit determinism across repeated runs", () => {
    const run1 = runIntersection([4, 1], [5, 6, 1], [8, 9], "pointer-switching")
    const run2 = runIntersection([4, 1], [5, 6, 1], [8, 9], "pointer-switching")
    expect(run1.events).toEqual(run2.events)
    expect(run1.finalMetrics).toEqual(run2.finalMetrics)
  })
})
