import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  computeIllustrativeLinkedListMemory,
  createDefaultAlgorithmRegistry,
  createLinkedListState,
  createSeededLinkedListAllocator,
  formatSimulatedAddress,
  generateExecutionTrace,
  reconstructStateAtStep,
  validateLinkedListState,
} from "../../../index"
import type { LinkedListState } from "../../../structures/linked-list/types"
import { computeReferenceLinkedListTraversal } from "./reference"
import { linkedListTraversalAlgorithm } from "./definition"

describe("Phase 20.4.01 — Linked List Shared Architecture & Traversal Engine", () => {
  it("registers Linked List Traversal in production registry with all 7 source languages", () => {
    const registry = createDefaultAlgorithmRegistry()
    const registered = registry.getProduction("linked-list-traversal")
    expect(registered).toBeDefined()
    expect(registered?.category).toBe("linked-lists")
    expect(registered?.rendererId).toBe("linked-list")
    expect(registered?.difficulty).toBe("beginner")
    expect(registered?.sourceCode.map((s) => s.language)).toEqual([
      "pseudocode",
      "typescript",
      "javascript",
      "python",
      "c",
      "cpp",
      "java",
    ])
  })

  it("allocates deterministic noncontiguous aligned simulated addresses with stable node IDs", () => {
    const first = createLinkedListState({
      values: [7, 3, 7, 9, 7],
      kind: "singly",
      seed: 1337,
    })
    const second = createLinkedListState({
      values: [7, 3, 7, 9, 7],
      kind: "singly",
      seed: 1337,
    })
    expect(first.orderedNodeIds).toEqual(["N1", "N2", "N3", "N4", "N5"])
    expect(first.state.nodes.N1?.simulatedAddress).toBe(
      second.state.nodes.N1?.simulatedAddress,
    )
    const addrs = first.orderedNodeIds.map(
      (id) => first.state.nodes[id]!.simulatedAddress,
    )
    expect(new Set(addrs).size).toBe(5)
    for (const addr of addrs) {
      expect(addr % 8).toBe(0)
      expect(formatSimulatedAddress(addr, "hex")).toMatch(/^0x[0-9A-F]{4,}$/)
    }
    // Noncontiguous guarantee: addresses are not strictly monotone by logical index
    const isSorted = addrs.every((v, i) => i === 0 || addrs[i - 1]! < v)
    expect(isSorted).toBe(false)

    // Duplicate values keep distinct IDs and addresses
    expect(first.state.nodes.N1?.value).toBe(7)
    expect(first.state.nodes.N3?.value).toBe(7)
    expect(first.state.nodes.N5?.value).toBe(7)
    expect(first.state.nodes.N1?.id).not.toBe(first.state.nodes.N3?.id)

    const alloc = createSeededLinkedListAllocator({ seed: 99 })
    const a1 = alloc.allocate("A", "singly")
    const a2 = alloc.allocate("B", "doubly")
    expect(a1.bytesAllocated).toBe(16)
    expect(a2.bytesAllocated).toBe(24)
    expect(computeIllustrativeLinkedListMemory("singly", 6).totalNodeStorageBytes).toBe(96)
    expect(computeIllustrativeLinkedListMemory("doubly", 6).totalNodeStorageBytes).toBe(144)
  })

  it("rejects dangling references, accidental cycles, unreachable nodes, active prev in singly, and broken reciprocity", () => {
    const valid = createLinkedListState({ values: [10, 20, 30], kind: "singly" }).state
    expect(validateLinkedListState(valid).ok).toBe(true)

    const dangling: LinkedListState = {
      ...valid,
      nodes: {
        ...valid.nodes,
        N2: { ...valid.nodes.N2!, next: "N999" },
      },
    }
    expect(validateLinkedListState(dangling)).toMatchObject({
      ok: false,
      code: "DANGLING_REFERENCE",
    })

    const linearCycle: LinkedListState = {
      ...valid,
      nodes: {
        ...valid.nodes,
        N2: { ...valid.nodes.N2!, next: "N1" },
      },
    }
    expect(validateLinkedListState(linearCycle)).toMatchObject({
      ok: false,
      code: "UNEXPECTED_CYCLE",
    })

    const unreachable: LinkedListState = {
      ...valid,
      size: 4,
      nodes: {
        ...valid.nodes,
        ORPHAN: {
          id: "ORPHAN",
          value: 99,
          next: null,
          simulatedAddress: 0x3000,
        },
      },
    }
    expect(validateLinkedListState(unreachable)).toMatchObject({
      ok: false,
      code: "UNREACHABLE_NODE",
      unreachableNodeIds: ["ORPHAN"],
    })

    const singlyWithPrev: LinkedListState = {
      ...valid,
      nodes: {
        ...valid.nodes,
        N2: { ...valid.nodes.N2!, prev: "N1" },
      },
    }
    expect(validateLinkedListState(singlyWithPrev)).toMatchObject({
      ok: false,
      code: "UNSUPPORTED_PREV_REFERENCE",
    })

    const doubly = createLinkedListState({ values: [10, 20, 30], kind: "doubly" }).state
    const brokenReciprocal: LinkedListState = {
      ...doubly,
      nodes: {
        ...doubly.nodes,
        N2: { ...doubly.nodes.N2!, prev: "N3" },
      },
    }
    expect(validateLinkedListState(brokenReciprocal)).toMatchObject({
      ok: false,
      code: "BROKEN_RECIPROCAL_REFERENCE",
    })

    const circularSingly = createLinkedListState({
      values: [10, 20, 30],
      kind: "circular-singly",
    }).state
    const nullInCircular: LinkedListState = {
      ...circularSingly,
      nodes: {
        ...circularSingly.nodes,
        N3: { ...circularSingly.nodes.N3!, next: null },
      },
    }
    expect(validateLinkedListState(nullInCircular)).toMatchObject({
      ok: false,
      code: "INVALID_TAIL_NEXT",
    })
  })

  it("rejects backward traversal on singly and circular-singly lists", () => {
    const out = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [10, 20, 30],
      kind: "singly",
      direction: "backward",
      operation: "visit",
    })
    expect(out.ok).toBe(false)
  })

  it("matches deterministic fixtures A through F with exact kernel metric accounting", () => {
    // Fixture A: [12, 7, 25, 9, 18, 4] forward & backward doubly
    const fixAForward = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [12, 7, 25, 9, 18, 4],
      kind: "doubly",
      direction: "forward",
      operation: "sum",
    })
    expect(fixAForward.ok).toBe(true)
    if (fixAForward.ok) {
      const m = fixAForward.trace.finalMetrics
      expect(m.nodesVisited).toBe(6)
      expect(m.nodeLookups).toBe(6)
      expect(m.valueReads).toBe(6)
      expect(m.referenceReads).toBe(6)
      expect(m.nextReferenceReads).toBe(6)
      expect(m.prevReferenceReads).toBe(0)
      expect(m.pointerAssignments).toBe(7)
      expect(m.accumulatorAdditions).toBe(6)
      expect(m.nodeAllocations).toBe(0)
      expect(m.nodeReleases).toBe(0)
      expect(m.referenceWrites).toBe(0)
      expect(fixAForward.trace.finalState.linkedListState?.result).toMatchObject({
        operation: "sum",
        sum: 75,
        visitedValues: [12, 7, 25, 9, 18, 4],
      })
    }

    const fixABackward = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [12, 7, 25, 9, 18, 4],
      kind: "doubly",
      direction: "backward",
      operation: "average",
    })
    expect(fixABackward.ok).toBe(true)
    if (fixABackward.ok) {
      const m = fixABackward.trace.finalMetrics
      expect(m.nodesVisited).toBe(6)
      expect(m.prevReferenceReads).toBe(6)
      expect(m.nextReferenceReads).toBe(0)
      expect(m.divisions).toBe(1)
      expect(fixABackward.trace.finalState.linkedListState?.result).toMatchObject({
        operation: "average",
        average: 12.5,
        sum: 75,
        count: 6,
        visitedValues: [4, 18, 9, 25, 7, 12],
      })
    }

    // Fixture B: [7, 3, 7, 9, 7], target=7
    const fixBFreq = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [7, 3, 7, 9, 7],
      kind: "singly",
      direction: "forward",
      operation: "frequency",
      target: 7,
    })
    expect(fixBFreq.ok).toBe(true)
    if (fixBFreq.ok) {
      expect(fixBFreq.trace.finalState.linkedListState?.result).toMatchObject({
        operation: "frequency",
        frequency: 3,
        matchingNodeIds: ["N1", "N3", "N5"],
      })
    }

    const fixBFirstFwd = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [7, 3, 7, 9, 7],
      kind: "doubly",
      direction: "forward",
      operation: "first-occurrence",
      target: 7,
    })
    expect(fixBFirstFwd.ok).toBe(true)
    if (fixBFirstFwd.ok) {
      expect(fixBFirstFwd.trace.finalMetrics.nodesVisited).toBe(1)
      expect(fixBFirstFwd.trace.finalMetrics.valueReads).toBe(1)
      expect(fixBFirstFwd.trace.finalMetrics.comparisons).toBe(1)
      expect(fixBFirstFwd.trace.finalMetrics.referenceReads).toBe(0)
      expect(fixBFirstFwd.trace.finalState.linkedListState?.result).toMatchObject({
        match: { nodeId: "N1", value: 7, visitIndex: 0 },
      })
    }

    const fixBFirstBack = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [7, 3, 7, 9, 7],
      kind: "doubly",
      direction: "backward",
      operation: "first-occurrence",
      target: 7,
    })
    expect(fixBFirstBack.ok).toBe(true)
    if (fixBFirstBack.ok) {
      expect(fixBFirstBack.trace.finalMetrics.nodesVisited).toBe(1)
      expect(fixBFirstBack.trace.finalMetrics.referenceReads).toBe(0)
      expect(fixBFirstBack.trace.finalState.linkedListState?.result).toMatchObject({
        match: { nodeId: "N5", value: 7, visitIndex: 0 },
      })
    }

    // Fixture C: [10, 20, 30, 40, 50], bounded k=3 and k=0
    const fixCK3 = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      direction: "forward",
      operation: "bounded",
      visitLimit: 3,
    })
    expect(fixCK3.ok).toBe(true)
    if (fixCK3.ok) {
      expect(fixCK3.trace.finalMetrics.nodesVisited).toBe(3)
      expect(fixCK3.trace.finalMetrics.valueReads).toBe(3)
      expect(fixCK3.trace.finalMetrics.referenceReads).toBe(2)
      expect(fixCK3.trace.finalState.linkedListState?.result).toMatchObject({
        visitedValues: [10, 20, 30],
        terminationReason: "visit-limit",
      })
    }

    const fixCK0 = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      direction: "forward",
      operation: "bounded",
      visitLimit: 0,
    })
    expect(fixCK0.ok).toBe(true)
    if (fixCK0.ok) {
      expect(fixCK0.trace.finalMetrics.nodesVisited).toBe(0)
      expect(fixCK0.trace.finalMetrics.valueReads).toBe(0)
      expect(fixCK0.trace.finalMetrics.referenceReads).toBe(0)
      expect(fixCK0.trace.finalMetrics.pointerAssignments).toBe(1)
    }

    // Fixture D: circular singly [10, 20, 30, 40]
    const fixD = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [10, 20, 30, 40],
      kind: "circular-singly",
      direction: "forward",
      operation: "sum",
    })
    expect(fixD.ok).toBe(true)
    if (fixD.ok) {
      expect(fixD.trace.finalMetrics.nodesVisited).toBe(4)
      expect(fixD.trace.finalMetrics.referenceReads).toBe(4)
      expect(fixD.trace.finalState.linkedListState?.result).toMatchObject({
        visitedValues: [10, 20, 30, 40],
        sum: 100,
        terminationReason: "start-returned",
      })
    }

    // Fixture E: empty [] across operations
    const fixECount = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [],
      kind: "singly",
      direction: "forward",
      operation: "count",
    })
    expect(fixECount.ok).toBe(true)
    if (fixECount.ok) {
      expect(fixECount.trace.finalMetrics.nodesVisited).toBe(0)
      expect(fixECount.trace.finalMetrics.valueReads).toBe(0)
      expect(fixECount.trace.finalMetrics.referenceReads).toBe(0)
      expect(fixECount.trace.finalMetrics.pointerAssignments).toBe(1)
      expect(fixECount.trace.finalState.linkedListState?.result).toMatchObject({
        count: 0,
        terminationReason: "empty",
      })
    }

    // Fixture F: circular singleton [42] in both circular-singly and circular-doubly
    for (const kind of ["circular-singly", "circular-doubly"] as const) {
      const fixF = generateExecutionTrace(linkedListTraversalAlgorithm, {
        values: [42],
        kind,
        direction: kind === "circular-doubly" ? "backward" : "forward",
        operation: "visit",
      })
      expect(fixF.ok).toBe(true)
      if (fixF.ok) {
        expect(fixF.trace.finalMetrics.nodesVisited).toBe(1)
        expect(fixF.trace.finalMetrics.valueReads).toBe(1)
        expect(fixF.trace.finalMetrics.referenceReads).toBe(1)
        expect(fixF.trace.finalState.linkedListState?.result).toMatchObject({
          visitedValues: [42],
          terminationReason: "start-returned",
        })
      }
    }
  })

  it("verifies count mode reads zero values, min/max never seed at 0, and oracle + checkpoint replay parity hold", () => {
    // Pure count mode: valueReads === 0
    const countTrace = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [-10, -2, -30],
      kind: "singly",
      direction: "forward",
      operation: "count",
    })
    expect(countTrace.ok).toBe(true)
    if (countTrace.ok) {
      expect(countTrace.trace.finalMetrics.valueReads).toBe(0)
      expect(countTrace.trace.finalMetrics.countIncrements).toBe(3)
    }

    // All-negative max & all-positive min: never assume 0
    const allNegMax = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [-15, -4, -9],
      kind: "singly",
      direction: "forward",
      operation: "max",
    })
    expect(allNegMax.ok).toBe(true)
    if (allNegMax.ok) {
      expect(allNegMax.trace.finalMetrics.comparisons).toBe(2)
      expect(allNegMax.trace.finalState.linkedListState?.result).toMatchObject({
        maximum: -4,
        maximumNodeId: "N2",
      })
    }

    // Oracle parity across all 4 kinds and all 9 operations
    const sampleValues = [4, -2, 8, -5, 0]
    const operations = [
      "visit",
      "sum",
      "count",
      "min",
      "max",
      "average",
      "frequency",
      "first-occurrence",
      "bounded",
    ] as const
    for (const kind of ["singly", "doubly", "circular-singly", "circular-doubly"] as const) {
      const list = createLinkedListState({ values: sampleValues, kind }).state
      const dir = kind === "doubly" || kind === "circular-doubly" ? "backward" : "forward"
      for (const operation of operations) {
        const oracle = computeReferenceLinkedListTraversal(list, {
          direction: dir,
          operation,
          target: -2,
          visitLimit: 3,
        })
        const traced = generateExecutionTrace(linkedListTraversalAlgorithm, {
          values: sampleValues,
          kind,
          direction: dir,
          operation,
          target: -2,
          visitLimit: 3,
        })
        expect(traced.ok).toBe(true)
        if (!traced.ok) continue
        expect(traced.trace.finalState.linkedListState?.result).toEqual(oracle.result)
        expect(traced.trace.finalMetrics.nodesVisited).toBe(oracle.metrics.nodesVisited)
        expect(traced.trace.finalMetrics.valueReads).toBe(oracle.metrics.valueReads)
        expect(traced.trace.finalMetrics.referenceReads).toBe(oracle.metrics.referenceReads)
        expect(traced.trace.finalMetrics.comparisons).toBe(oracle.metrics.comparisons)

        // Verify deterministic seek reconstruction at every step matches linear applyUniversalEvent
        let linear = traced.trace.initialState
        for (let step = 0; step < traced.trace.events.length; step++) {
          linear = applyUniversalEvent(linear, traced.trace.events[step]!)
          const reconstructed = reconstructStateAtStep(
            traced.trace,
            applyUniversalEvent,
            step,
          )
          expect(reconstructed.state.linkedListState?.visitedNodeIds).toEqual(
            linear.linkedListState?.visitedNodeIds,
          )
          expect(reconstructed.state.linkedListState?.currentNodeId).toEqual(
            linear.linkedListState?.currentNodeId,
          )
          expect(reconstructed.state.metrics).toEqual(linear.metrics)
        }
      }
    }
  })
})
