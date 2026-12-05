import type { AlgorithmRegistry } from "../registry/algorithm-registry"
import type { UniversalVisualizationState } from "../core/contracts"
import { generateExecutionTrace } from "../core/trace-builder"
import type { AlgorithmFixture } from "./arrays-manifest"

export const LINKED_LIST_ALGORITHM_FIXTURES: readonly AlgorithmFixture[] = [
  {
    algorithmId: "linked-list-traversal",
    fixtureId: "ll-traversal-singly-forward",
    algorithmVersion: "1.0.0",
    title: "Forward full visit on singly [10, 20, 30, 40, 50]",
    input: {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      direction: "forward",
      operation: "visit",
    },
    expectedResult: {
      values: [10, 20, 30, 40, 50],
    },
    expectedMetrics: {
      visitedElements: 5,
      valueReads: 5,
      referenceReads: 5,
      referenceWrites: 0,
    },
  },
  {
    algorithmId: "linked-list-insertion",
    fixtureId: "ll-insertion-index-2",
    algorithmVersion: "1.0.0",
    title: "Indexed interior insertion [10, 20, 30, 40] @ 2 <- 25",
    input: {
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "index",
      insertValue: 25,
      insertIndex: 2,
    },
    expectedResult: {
      values: [10, 20, 25, 30, 40],
    },
    expectedMetrics: {
      nodeAllocations: 1,
    },
  },
  {
    algorithmId: "linked-list-deletion",
    fixtureId: "ll-deletion-index-2",
    algorithmVersion: "1.0.0",
    title: "Indexed deletion [10, 20, 30, 40] @ 2 -> [10, 20, 40]",
    input: {
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "index",
      deleteIndex: 2,
    },
    expectedResult: {
      values: [10, 20, 40],
    },
    expectedMetrics: {
      nodeReleases: 1,
    },
  },
  {
    algorithmId: "linked-list-reversal",
    fixtureId: "ll-reversal-iterative-singly",
    algorithmVersion: "1.0.0",
    title: "Iterative 3-pointer reversal [10, 20, 30, 40] -> [40, 30, 20, 10]",
    input: {
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "iterative-singly",
    },
    expectedResult: {
      values: [40, 30, 20, 10],
    },
    expectedMetrics: {
      nodeAllocations: 0,
      nodeReleases: 0,
    },
  },
  {
    algorithmId: "find-middle-node",
    fixtureId: "ll-middle-odd-5",
    algorithmVersion: "1.0.0",
    title: "Fast/Slow middle node on odd [10, 20, 30, 40, 50] -> N3 (30)",
    input: {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      policy: "second",
      strategy: "fast-slow",
    },
    expectedResult: {
      values: [10, 20, 30, 40, 50],
    },
    expectedMetrics: {
      referenceWrites: 0,
      nodeAllocations: 0,
    },
  },
  {
    algorithmId: "cycle-detection",
    fixtureId: "ll-cycle-lasso-floyd",
    algorithmVersion: "1.0.0",
    title: "Floyd cycle detection lasso [10, 20, 30, 40, 50], entry 2 (mu=2, lambda=3)",
    input: {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 2,
      strategy: "floyd",
      analysisMode: "complete",
    },
    expectedResult: {
      cycleDetected: true,
    },
    expectedMetrics: {
      referenceWrites: 0,
    },
  },
  {
    algorithmId: "cycle-removal",
    fixtureId: "ll-cycle-removal-lasso",
    algorithmVersion: "1.0.0",
    title: "Floyd 3-phase cycle repair breaking closing back-edge in 1 write",
    input: {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 2,
    },
    expectedResult: {
      values: [10, 20, 30, 40, 50],
    },
    expectedMetrics: {
      referenceWrites: 1,
      nodeAllocations: 0,
      nodeReleases: 0,
    },
  },
  {
    algorithmId: "merge-sorted-linked-lists",
    fixtureId: "ll-merge-sorted-classic",
    algorithmVersion: "1.0.0",
    title: "Stable merge of A [1, 3, 5, 7] and B [2, 4, 6, 8] -> [1..8]",
    input: {
      valuesA: [1, 3, 5, 7],
      valuesB: [2, 4, 6, 8],
      strategy: "iterative",
    },
    expectedResult: {
      values: [1, 2, 3, 4, 5, 6, 7, 8],
    },
    expectedMetrics: {
      nodeAllocations: 0,
      nodeReleases: 0,
    },
  },
  {
    algorithmId: "remove-nth-node-from-end",
    fixtureId: "ll-remove-nth-classic",
    algorithmVersion: "1.0.0",
    title: "One-pass fixed-gap N=2 removal on [10, 20, 30, 40, 50] -> [10, 20, 30, 50]",
    input: {
      values: [10, 20, 30, 40, 50],
      requestedN: 2,
      strategy: "one-pass",
    },
    expectedResult: {
      values: [10, 20, 30, 50],
    },
    expectedMetrics: {
      nodeReleases: 1,
    },
  },
  {
    algorithmId: "intersection-of-linked-lists",
    fixtureId: "ll-intersection-unequal-y",
    algorithmVersion: "1.0.0",
    title: "Pointer-switching intersection on A[4,1] + B[5,6,1] -> C[8,9]",
    input: {
      prefixA: [4, 1],
      prefixB: [5, 6, 1],
      sharedSuffix: [8, 9],
      strategy: "pointer-switching",
    },
    expectedResult: {
      intersected: true,
    },
    expectedMetrics: {
      referenceWrites: 0,
    },
  },
] as const

function extractOrderedLinkedListValues(
  state: UniversalVisualizationState,
): number[] {
  const ll = state.linkedListState
  if (ll) {
    if (ll.mergedOrderIds && ll.mergedOrderIds.length > 0 && ll.multiList?.nodes) {
      return ll.mergedOrderIds
        .map((id) => ll.multiList?.nodes[id]?.value)
        .filter((v): v is number => typeof v === "number")
    }
    const list = ll.list
    const out: number[] = []
    const visited = new Set<string>()
    let cur = list.head
    while (cur && !visited.has(cur) && out.length < list.size + 4) {
      const node = list.nodes[cur]
      if (!node) break
      visited.add(cur)
      out.push(node.value)
      cur = node.next
    }
    return out
  }
  return state.items.map((item) => item.value)
}

export function validateLinkedListFixturesManifest(
  registry: AlgorithmRegistry,
): { ok: true; verifiedCount: number } | { ok: false; errors: string[] } {
  const errors: string[] = []
  for (const fixture of LINKED_LIST_ALGORITHM_FIXTURES) {
    const def = registry.getProduction(fixture.algorithmId)
    if (!def) {
      errors.push(
        `Missing algorithm definition for fixture "${fixture.fixtureId}" (${fixture.algorithmId}).`,
      )
      continue
    }
    const out = generateExecutionTrace(def, fixture.input, {
      limits: { maxTraceEvents: 8000 },
    })
    if (!out.ok) {
      errors.push(`Trace execution failed for "${fixture.fixtureId}": ${out.message}`)
      continue
    }
    const exp = fixture.expectedResult as Record<string, unknown>
    if (Array.isArray(exp.values)) {
      const actualValues = extractOrderedLinkedListValues(out.trace.finalState)
      const expectedStr = JSON.stringify(exp.values)
      const actualStr = JSON.stringify(actualValues)
      if (expectedStr !== actualStr) {
        errors.push(
          `Fixture "${fixture.fixtureId}" values mismatch: expected ${expectedStr}, got ${actualStr}.`,
        )
      }
    }
    if (typeof exp.cycleDetected === "boolean") {
      const detected = Boolean(
        out.trace.finalState.linkedListState?.meetingNodeId ||
          out.trace.finalState.linkedListState?.entryNodeId,
      )
      if (detected !== exp.cycleDetected) {
        errors.push(
          `Fixture "${fixture.fixtureId}" cycleDetected mismatch: expected ${exp.cycleDetected}, got ${detected}.`,
        )
      }
    }
    if (typeof exp.intersected === "boolean") {
      const inter = out.trace.finalState.linkedListState?.intersectionNodeId ?? null
      const actualIntersected = inter !== null
      if (actualIntersected !== exp.intersected) {
        errors.push(
          `Fixture "${fixture.fixtureId}" intersected mismatch: expected ${exp.intersected}, got ${actualIntersected}.`,
        )
      }
    }
    if (fixture.expectedMetrics) {
      const m = out.trace.finalMetrics as Record<string, number>
      for (const [k, v] of Object.entries(fixture.expectedMetrics)) {
        if (m[k] !== v) {
          errors.push(
            `Fixture "${fixture.fixtureId}" metric "${k}" mismatch: expected ${v}, got ${m[k]}.`,
          )
        }
      }
    }
  }
  return errors.length === 0
    ? { ok: true, verifiedCount: LINKED_LIST_ALGORITHM_FIXTURES.length }
    : { ok: false, errors }
}
