import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  LinkedListKind,
  linkedListDeletionAlgorithm,
  reconstructStateAtStep,
  validateLinkedListState,
} from "../../../index"

const ALL_KINDS: readonly LinkedListKind[] = [
  "singly",
  "doubly",
  "circular-singly",
  "circular-doubly",
]

function runToEnd(
  input: Parameters<typeof linkedListDeletionAlgorithm.createInitialState>[0],
  variant?: string,
) {
  const outcome = generateExecutionTrace(linkedListDeletionAlgorithm, input, { variant })
  expect(outcome.ok).toBe(true)
  if (!outcome.ok) throw new Error(outcome.message)
  const finalState = reconstructStateAtStep(
    outcome.trace,
    applyUniversalEvent,
    outcome.trace.events.length,
  ).state
  return { outcome, finalState }
}

describe("Linked List Deletion (Phase 20.4.03)", () => {
  it("runs canonical fixtures A-H across all four topologies", () => {
    for (const kind of ALL_KINDS) {
      const fA = runToEnd({ values: [10, 20, 30, 40], kind }, "head")
      expect(fA.finalState.linkedListState!.result).toMatchObject({
        removedCount: 1,
        finalValues: [20, 30, 40],
        finalSize: 3,
      })
      expect(validateLinkedListState(fA.finalState.linkedListState!.list).ok).toBe(true)

      const fB = runToEnd({ values: [10, 20, 30, 40], kind }, "tail")
      expect(fB.finalState.linkedListState!.result).toMatchObject({
        removedCount: 1,
        finalValues: [10, 20, 30],
        finalSize: 3,
      })
      expect(validateLinkedListState(fB.finalState.linkedListState!.list).ok).toBe(true)

      const fC = runToEnd({ values: [10, 20, 30, 40], kind, deleteIndex: 2 }, "index")
      expect(fC.finalState.linkedListState!.result).toMatchObject({
        removedCount: 1,
        finalValues: [10, 20, 40],
        finalSize: 3,
      })

      const fD = runToEnd({ values: [7, 3, 7, 9, 7], kind, target: 7 }, "first-value")
      expect(fD.finalState.linkedListState!.result).toMatchObject({
        removedCount: 1,
        finalValues: [3, 7, 9, 7],
        finalSize: 4,
      })

      const fE = runToEnd({ values: [7, 3, 7, 9, 7], kind, target: 7 }, "all-values")
      const llE = fE.finalState.linkedListState!
      expect(llE.result).toMatchObject({
        removedCount: 3,
        finalValues: [3, 9],
        finalSize: 2,
      })
      expect(llE.releasedNodes.map((r) => r.id)).toEqual(["N1", "N3", "N5"])
      expect(llE.operationMetrics.nodeReleases).toBe(3)
      expect(validateLinkedListState(llE.list).ok).toBe(true)

      const fF = runToEnd({ values: [5, 5, 5], kind, target: 5 }, "all-values")
      expect(fF.finalState.linkedListState!.result).toMatchObject({
        removedCount: 3,
        finalValues: [],
        finalSize: 0,
        finalHead: null,
        finalTail: null,
      })

      const fG = runToEnd({ values: [42], kind }, "head")
      expect(fG.finalState.linkedListState!.result).toMatchObject({
        removedCount: 1,
        finalValues: [],
        finalSize: 0,
      })

      const fH = runToEnd({ values: [10, 20, 30], kind, target: 99 }, "first-value")
      expect(fH.finalState.linkedListState!.result).toMatchObject({
        removedCount: 0,
        finalValues: [10, 20, 30],
        finalSize: 3,
        status: "not-found",
      })
    }
  })

  it("removes exact selected NodeId rather than copying values or deleting duplicate siblings", () => {
    const { finalState } = runToEnd(
      { values: [7, 3, 7, 9], kind: "doubly", selectedNodeId: "N3" },
      "selected-node",
    )
    const ll = finalState.linkedListState!
    expect(ll.orderedNodeIds).toEqual(["N1", "N2", "N4"])
    expect(ll.releasedNodes.map((r) => r.id)).toEqual(["N3"])
    expect(ll.list.nodes.N3).toBeUndefined()
  })

  it("shows detached node in detached lane before simulated release", () => {
    const { outcome } = runToEnd({ values: [10, 20, 30], kind: "singly" }, "head")
    const detachIdx = outcome.trace.events.findIndex((e) => e.type === "linkedList.nodeDetached")
    const releaseIdx = outcome.trace.events.findIndex((e) => e.type === "linkedList.nodeReleased")
    expect(detachIdx).toBeGreaterThan(0)
    expect(releaseIdx).toBeGreaterThan(detachIdx)

    const between = reconstructStateAtStep(
      outcome.trace,
      applyUniversalEvent,
      detachIdx + 1,
    ).state
    expect(Object.keys(between.linkedListState!.detachedNodes)).toEqual(["N1"])

    const afterRelease = reconstructStateAtStep(
      outcome.trace,
      applyUniversalEvent,
      releaseIdx + 1,
    ).state
    expect(Object.keys(afterRelease.linkedListState!.detachedNodes)).toHaveLength(0)
    expect(afterRelease.linkedListState!.releasedNodes.map((r) => r.id)).toEqual(["N1"])
  })

  it("rejects out-of-range indices and missing selected identities before mutating", () => {
    expect(
      generateExecutionTrace(
        linkedListDeletionAlgorithm,
        { values: [10, 20], kind: "singly", deleteIndex: 2 },
        { variant: "index" },
      ).ok,
    ).toBe(false)
    expect(
      generateExecutionTrace(
        linkedListDeletionAlgorithm,
        { values: [], kind: "singly", deleteIndex: 0 },
        { variant: "index" },
      ).ok,
    ).toBe(false)
    expect(
      generateExecutionTrace(
        linkedListDeletionAlgorithm,
        { values: [10, 20], kind: "singly", selectedNodeId: "MISSING" },
        { variant: "selected-node" },
      ).ok,
    ).toBe(false)
  })

  it("satisfies randomized property tests vs array oracle for delete-all", () => {
    for (let trial = 0; trial < 20; trial++) {
      const kind = ALL_KINDS[trial % ALL_KINDS.length]!
      const values = Array.from({ length: (trial % 8) + 1 }, (_, i) => ((i + trial) % 3) * 5)
      const target = (trial % 3) * 5
      const { finalState } = runToEnd({ values, kind, target, seed: 2000 + trial }, "all-values")
      const expected = values.filter((v) => v !== target)
      const ll = finalState.linkedListState!
      expect(ll.result).toMatchObject({
        finalValues: expected,
        finalSize: expected.length,
        removedCount: values.length - expected.length,
      })
      expect(validateLinkedListState(ll.list).ok).toBe(true)
    }
  })
})
