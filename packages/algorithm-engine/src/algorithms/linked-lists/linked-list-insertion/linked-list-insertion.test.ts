import { describe, expect, it } from "vitest"
import {
  applyLinkedListMutationOnce,
  applyUniversalEvent,
  createInitialArrayState,
  generateExecutionTrace,
  LinkedListKind,
  linkedListInsertionAlgorithm,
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
  input: Parameters<typeof linkedListInsertionAlgorithm.createInitialState>[0],
  variant?: string,
) {
  const outcome = generateExecutionTrace(linkedListInsertionAlgorithm, input, { variant })
  expect(outcome.ok).toBe(true)
  if (!outcome.ok) throw new Error(outcome.message)
  const initial = linkedListInsertionAlgorithm.createInitialState(
    input,
    input.seed ?? outcome.trace.events[0]?.stepIndex !== undefined ? input.seed : undefined,
    variant,
  )
  const finalState = reconstructStateAtStep(
    outcome.trace,
    applyUniversalEvent,
    outcome.trace.events.length,
  ).state
  return { outcome, initial, finalState }
}

describe("Linked List Insertion (Phase 20.4.02)", () => {
  it("runs canonical fixtures A-F with exact values, sizes, and valid invariants", () => {
    for (const kind of ALL_KINDS) {
      const headRun = runToEnd({ values: [10, 20, 30, 40], kind, insertValue: 5 }, "head")
      const headLl = headRun.finalState.linkedListState!
      expect(headLl.result).toMatchObject({
        operationKind: "insertion",
        status: "inserted",
        finalValues: [5, 10, 20, 30, 40],
        finalSize: 5,
      })
      expect(validateLinkedListState(headLl.list).ok).toBe(true)
      expect(headLl.operationMetrics.nodeAllocations).toBe(1)

      const tailRun = runToEnd({ values: [10, 20, 30, 40], kind, insertValue: 50 }, "tail")
      expect(tailRun.finalState.linkedListState!.result).toMatchObject({
        finalValues: [10, 20, 30, 40, 50],
        finalSize: 5,
      })
      expect(validateLinkedListState(tailRun.finalState.linkedListState!.list).ok).toBe(true)

      const idxRun = runToEnd(
        { values: [10, 20, 30, 40], kind, insertValue: 25, insertIndex: 2 },
        "index",
      )
      expect(idxRun.finalState.linkedListState!.result).toMatchObject({
        finalValues: [10, 20, 25, 30, 40],
        finalSize: 5,
      })

      const emptyRun = runToEnd({ values: [], kind, insertValue: 42, insertIndex: 0 }, "index")
      const emptyLl = emptyRun.finalState.linkedListState!
      expect(emptyLl.result).toMatchObject({
        finalValues: [42],
        finalSize: 1,
      })
      expect(validateLinkedListState(emptyLl.list).ok).toBe(true)

      const afterVal = runToEnd(
        { values: [7, 3, 7, 9], kind, insertValue: 8, target: 7 },
        "after-value",
      )
      expect(afterVal.finalState.linkedListState!.result).toMatchObject({
        finalValues: [7, 8, 3, 7, 9],
        finalSize: 5,
      })
    }

    for (const linearKind of ["singly", "doubly"] as const) {
      const sortedRun = runToEnd(
        { values: [10, 20, 20, 30], kind: linearKind, insertValue: 20 },
        "sorted",
      )
      const ll = sortedRun.finalState.linkedListState!
      expect(ll.result).toMatchObject({
        finalValues: [10, 20, 20, 20, 30],
        finalSize: 5,
      })
      expect(ll.orderedNodeIds[0]).toBe("N1")
      expect(ll.orderedNodeIds[1]).toBe("N2")
      expect(ll.orderedNodeIds[2]).toBe("N3")
      expect(ll.orderedNodeIds[3]).not.toBe("N2")
      expect(ll.orderedNodeIds[3]).not.toBe("N3")
      expect(ll.orderedNodeIds[4]).toBe("N4")
    }
  })

  it("preserves existing NodeIds and simulatedAddresses cleanly across insertions", () => {
    const { initial, finalState } = runToEnd(
      { values: [-5, 0, 15], kind: "doubly", insertValue: 9, selectedNodeId: "N2", seed: 777 },
      "before-node",
    )
    const initNodes = initial.linkedListState!.list.nodes
    const finalNodes = finalState.linkedListState!.list.nodes

    for (const [id, node] of Object.entries(initNodes)) {
      expect(finalNodes[id]?.simulatedAddress).toBe(node.simulatedAddress)
      expect(finalNodes[id]?.value).toBe(node.value)
    }
    expect(finalState.linkedListState!.result).toMatchObject({
      finalValues: [-5, 9, 0, 15],
      finalSize: 4,
    })
  })

  it("rejects full 128-node list before allocation and rejects invalid parameters", () => {
    const full = Array.from({ length: 128 }, (_, i) => i)
    expect(
      generateExecutionTrace(
        linkedListInsertionAlgorithm,
        { values: full, kind: "singly", insertValue: 1 },
        { variant: "head" },
      ).ok,
    ).toBe(false)

    expect(
      generateExecutionTrace(
        linkedListInsertionAlgorithm,
        { values: [1, 2, 3], kind: "singly", insertValue: 9, insertIndex: 4 },
        { variant: "index" },
      ).ok,
    ).toBe(false)

    expect(
      generateExecutionTrace(
        linkedListInsertionAlgorithm,
        { values: [1, 2, 3], kind: "singly", insertValue: 9, insertIndex: -1 },
        { variant: "index" },
      ).ok,
    ).toBe(false)

    expect(
      generateExecutionTrace(
        linkedListInsertionAlgorithm,
        { values: [30, 10, 20], kind: "singly", insertValue: 15 },
        { variant: "sorted" },
      ).ok,
    ).toBe(false)

    expect(
      generateExecutionTrace(
        linkedListInsertionAlgorithm,
        { values: [10, 20], kind: "singly", insertValue: 15, selectedNodeId: "N99" },
        { variant: "after-node" },
      ).ok,
    ).toBe(false)
  })

  it("allocates new node in Allocation Lane before connecting and supports deterministic seek/apply-once", () => {
    const { outcome } = runToEnd(
      { values: [10, 20, 30], kind: "singly", insertValue: 25, insertIndex: 1, seed: 42 },
      "index",
    )
    const allocIndex = outcome.trace.events.findIndex((e) => e.type === "linkedList.nodeAllocated")
    expect(allocIndex).toBeGreaterThan(0)
    const midState = reconstructStateAtStep(
      outcome.trace,
      applyUniversalEvent,
      allocIndex + 1,
    ).state
    expect(Object.keys(midState.linkedListState!.allocatedNodes)).toHaveLength(1)
    const endState = reconstructStateAtStep(
      outcome.trace,
      applyUniversalEvent,
      outcome.trace.events.length,
    ).state
    expect(Object.keys(endState.linkedListState!.allocatedNodes)).toHaveLength(0)

    expect(createInitialArrayState([10, 20, 30]).linkedListState).toBeNull()

    const apply1 = applyLinkedListMutationOnce({
      currentInputVersion: 1,
      traceInputVersion: 1,
      alreadyAppliedVersion: null,
      resultStatus: "inserted",
      finalValues: [10, 25, 20, 30],
    })
    expect(apply1.applied).toBe(true)

    const duplicateApply = applyLinkedListMutationOnce({
      currentInputVersion: 1,
      traceInputVersion: 1,
      alreadyAppliedVersion: 1,
      resultStatus: "inserted",
      finalValues: [10, 25, 20, 30],
    })
    expect(duplicateApply.applied).toBe(false)
  })

  it("satisfies randomized property tests vs array oracle across all 4 topologies", () => {
    for (let trial = 0; trial < 20; trial++) {
      const kind = ALL_KINDS[trial % ALL_KINDS.length]!
      const values = Array.from({ length: trial % 7 }, (_, i) => (i * 7 - trial) % 50)
      const idx = trial % (values.length + 1)
      const val = trial * 11 - 33
      const { finalState } = runToEnd(
        { values, kind, insertValue: val, insertIndex: idx, seed: 1000 + trial },
        "index",
      )
      const expected = [...values]
      expected.splice(idx, 0, val)
      const ll = finalState.linkedListState!
      expect(ll.result).toMatchObject({
        finalSize: values.length + 1,
        finalValues: expected,
      })
      expect(validateLinkedListState(ll.list).ok).toBe(true)
    }
  })
})
