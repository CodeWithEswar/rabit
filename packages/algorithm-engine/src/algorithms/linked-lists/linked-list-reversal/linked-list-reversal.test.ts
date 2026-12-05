import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  LinkedListKind,
  linkedListReversalAlgorithm,
  reconstructStateAtStep,
  validateLinkedListState,
} from "../../../index"

const KIND_AND_MODE: ReadonlyArray<
  readonly [
    LinkedListKind,
    "iterative-singly" | "recursive-singly" | "iterative-doubly" | "circular-singly" | "circular-doubly",
  ]
> = [
  ["singly", "iterative-singly"],
  ["singly", "recursive-singly"],
  ["doubly", "iterative-doubly"],
  ["circular-singly", "circular-singly"],
  ["circular-doubly", "circular-doubly"],
]

function runToEnd(
  input: Parameters<typeof linkedListReversalAlgorithm.createInitialState>[0],
  variant?: string,
) {
  const outcome = generateExecutionTrace(linkedListReversalAlgorithm, input, { variant })
  expect(outcome.ok).toBe(true)
  if (!outcome.ok) throw new Error(outcome.message)
  const finalState = reconstructStateAtStep(
    outcome.trace,
    applyUniversalEvent,
    outcome.trace.events.length,
  ).state
  return { outcome, finalState }
}

describe("Linked List Reversal (Phase 20.4.04)", () => {
  it("runs canonical fixtures A-G across iterative, recursive, doubly, circular, and sublist", () => {
    for (const [kind, mode] of KIND_AND_MODE) {
      const fA = runToEnd({ values: [10, 20, 30, 40], kind }, mode)
      const llA = fA.finalState.linkedListState!
      expect(llA.result).toMatchObject({
        finalValues: [40, 30, 20, 10],
        finalOrderedNodeIds: ["N4", "N3", "N2", "N1"],
        finalSize: 4,
      })
      expect(validateLinkedListState(llA.list).ok).toBe(true)

      const fB = runToEnd({ values: [], kind }, mode)
      expect(fB.finalState.linkedListState!.result).toMatchObject({
        finalValues: [],
        finalSize: 0,
        status: "noop",
      })

      const fC = runToEnd({ values: [42], kind }, mode)
      expect(fC.finalState.linkedListState!.result).toMatchObject({
        finalValues: [42],
        finalSize: 1,
      })
      expect(validateLinkedListState(fC.finalState.linkedListState!.list).ok).toBe(true)

      const fD = runToEnd({ values: [7, 3, 7, 9], kind }, mode)
      expect(fD.finalState.linkedListState!.result).toMatchObject({
        finalValues: [9, 7, 3, 7],
        finalOrderedNodeIds: ["N4", "N3", "N2", "N1"],
      })
    }

    const subE = runToEnd(
      { values: [10, 20, 30, 40, 50, 60], kind: "singly", sublistStart: 1, sublistEnd: 5 },
      "sublist",
    )
    expect(subE.finalState.linkedListState!.result).toMatchObject({
      finalValues: [10, 50, 40, 30, 20, 60],
      finalOrderedNodeIds: ["N1", "N5", "N4", "N3", "N2", "N6"],
    })
    expect(validateLinkedListState(subE.finalState.linkedListState!.list).ok).toBe(true)

    const subF = runToEnd(
      { values: [10, 20, 30, 40], kind: "singly", sublistStart: 0, sublistEnd: 4 },
      "sublist",
    )
    expect(subF.finalState.linkedListState!.result).toMatchObject({
      finalValues: [40, 30, 20, 10],
    })

    const subG = runToEnd(
      { values: [10, 20, 30, 40], kind: "singly", sublistStart: 2, sublistEnd: 2 },
      "sublist",
    )
    expect(subG.finalState.linkedListState!.result).toMatchObject({
      finalValues: [10, 20, 30, 40],
      status: "noop",
    })
  })

  it("matches exact documented metrics for singly iterative, doubly iterative, and recursive call stack", () => {
    const singly = runToEnd({ values: [1, 2, 3, 4, 5], kind: "singly" }, "iterative-singly")
    expect(singly.finalState.metrics.nodesVisited).toBe(5)
    expect(singly.finalState.metrics.nextReferenceReads).toBe(5)
    expect(singly.finalState.metrics.nextReferenceWrites).toBe(5)
    expect(singly.finalState.metrics.nodeAllocations).toBe(0)
    expect(singly.finalState.metrics.nodeReleases).toBe(0)

    const doubly = runToEnd({ values: [1, 2, 3, 4], kind: "doubly" }, "iterative-doubly")
    expect(doubly.finalState.metrics.nodesVisited).toBe(4)
    expect(doubly.finalState.metrics.nextReferenceReads).toBe(4)
    expect(doubly.finalState.metrics.prevReferenceReads).toBe(4)
    expect(doubly.finalState.metrics.nextReferenceWrites).toBe(4)
    expect(doubly.finalState.metrics.prevReferenceWrites).toBe(4)
    expect(doubly.finalState.metrics.nodeAllocations).toBe(0)
    expect(doubly.finalState.metrics.nodeReleases).toBe(0)

    const recursive = runToEnd({ values: [10, 20, 30, 40], kind: "singly" }, "recursive-singly")
    expect(recursive.finalState.metrics.recursiveCalls).toBe(4)
    expect(recursive.finalState.metrics.maxRecursionDepth).toBe(4)
    expect(Object.keys(recursive.finalState.recursionNodes).length).toBe(4)
    const baseStep =
      recursive.outcome.trace.events.findIndex((e) => e.type === "recursion.base_case")
    const baseState = reconstructStateAtStep(
      recursive.outcome.trace,
      applyUniversalEvent,
      baseStep,
    ).state
    expect(baseState.recursionFrames.length).toBe(4)
    expect(recursive.finalState.recursionFrames.length).toBe(0)
  })

  it("rejects incompatible mode/topology pairings and invalid sublist ranges", () => {
    expect(
      generateExecutionTrace(
        linkedListReversalAlgorithm,
        { values: [1, 2, 3], kind: "doubly" },
        { variant: "recursive-singly" },
      ).ok,
    ).toBe(false)
    expect(
      generateExecutionTrace(
        linkedListReversalAlgorithm,
        { values: [1, 2, 3], kind: "circular-singly" },
        { variant: "sublist" },
      ).ok,
    ).toBe(false)
    expect(
      generateExecutionTrace(
        linkedListReversalAlgorithm,
        { values: [1, 2, 3], kind: "singly", sublistStart: 3, sublistEnd: 1 },
        { variant: "sublist" },
      ).ok,
    ).toBe(false)
  })

  it("satisfies double-reversal involution property across randomized lists", () => {
    for (let trial = 0; trial < 15; trial++) {
      const [kind, mode] = KIND_AND_MODE[trial % KIND_AND_MODE.length]!
      const values = Array.from({ length: trial % 7 }, (_, i) => i * 5 - 10)
      const first = runToEnd({ values, kind, seed: 3000 + trial }, mode)
      const reversedVals = (
        first.finalState.linkedListState!.result as { finalValues: number[] }
      ).finalValues
      expect(reversedVals).toEqual([...values].reverse())

      const second = runToEnd({ values: reversedVals, kind, seed: 3000 + trial }, mode)
      expect(
        (second.finalState.linkedListState!.result as { finalValues: number[] }).finalValues,
      ).toEqual(values)
    }
  })
})
