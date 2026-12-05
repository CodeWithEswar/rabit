import {
  CapabilityRegistry,
  registerAlgorithmCapabilities,
} from "@rabit/mcp-core"
import { describe, expect, it } from "vitest"

describe("Phase 20.1.01 & 20.1.02 Bubble Sort + Selection Sort MCP Tools", () => {
  it("exposes 6 algorithm tools including compare_algorithms once >= 2 algorithms are published while keeping fixtures gated off", async () => {
    const registry = new CapabilityRegistry()
    registerAlgorithmCapabilities(registry)

    const tools = registry.getTools(true)
    expect(tools.map((t) => t.name).sort()).toEqual([
      "compare_algorithms",
      "get_algorithm",
      "get_algorithm_complexity",
      "get_algorithm_execution_trace",
      "get_algorithm_source",
      "list_algorithms",
    ])

    const principal = {
      authenticated: true,
      userId: "user-1",
      scopes: ["learning:read"],
      verification: "none" as const,
    }
    const ctx = {
      requestId: "test-req-1",
      principal,
      request: {
        requestId: "test-req-1",
        transport: "stdio" as const,
        principal,
        signal: new AbortController().signal,
        startedAt: 0,
      },
    }

    const listTool = registry.findTool("list_algorithms")!
    const listOut = (await listTool.handler({}, ctx)) as {
      algorithms: { id: string }[]
    }
    expect(listOut.algorithms.map((a) => a.id)).toEqual([
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
      "heap-sort",
      "counting-sort",
      "radix-sort",
      "bucket-sort",
      "shell-sort",
      "cocktail-shaker-sort",
      "comb-sort",
      "linear-search",
      "binary-search",
      "jump-search",
      "interpolation-search",
      "exponential-search",
      "fibonacci-search",
      "ternary-search",
      "hash-based-search",
      "array-traversal",
      "array-insertion",
      "array-deletion",
      "array-reversal",
      "array-rotation",
      "prefix-sum",
      "suffix-sum",
      "difference-array",
      "two-pointers",
      "sliding-window",
      "kadane",
      "dutch-national-flag",
      "linked-list-traversal",
      "linked-list-insertion",
      "linked-list-deletion",
      "linked-list-reversal",
      "find-middle-node",
      "cycle-detection",
      "cycle-removal",
      "merge-sorted-linked-lists",
      "remove-nth-node-from-end",
      "intersection-of-linked-lists",
    ])

    const traceTool = registry.findTool("get_algorithm_execution_trace")!
    const traceOut = (await traceTool.handler(
      {
        algorithmId: "selection-sort",
        input: { values: [64, 25, 12, 22, 11] },
        maxReturnedEvents: 150,
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        comparisons: number
        swaps: number
        completedPasses: number
        candidateUpdates: number
        skippedSwaps: number
      }
    }

    expect(traceOut.algorithmId).toBe("selection-sort")
    expect(traceOut.finalMetrics.comparisons).toBe(10)
    expect(traceOut.finalMetrics.swaps).toBe(3)
    expect(traceOut.finalMetrics.completedPasses).toBe(4)
    expect(traceOut.finalMetrics.candidateUpdates).toBe(5)
    expect(traceOut.finalMetrics.skippedSwaps).toBe(1)

    const compareTool = registry.findTool("compare_algorithms")!
    const compareOut = (await compareTool.handler(
      {
        leftAlgorithmId: "selection-sort",
        rightAlgorithmId: "bubble-sort",
        input: { values: [64, 25, 12, 22, 11] },
      },
      ctx,
    )) as {
      comparisons: {
        algorithmId: string
        metrics: { comparisons: number; swaps: number }
        finalItems: number[]
      }[]
    }
    expect(compareOut.comparisons).toHaveLength(2)
    expect(compareOut.comparisons[0]?.algorithmId).toBe("selection-sort")
    expect(compareOut.comparisons[0]?.metrics.comparisons).toBe(10)
    expect(compareOut.comparisons[0]?.metrics.swaps).toBe(3)
    expect(compareOut.comparisons[1]?.algorithmId).toBe("bubble-sort")
    expect(compareOut.comparisons[1]?.finalItems).toEqual([11, 12, 22, 25, 64])

    const hashTraceOut = (await traceTool.handler(
      {
        algorithmId: "hash-based-search",
        input: { values: [24, 15, 7, 31], target: 31 },
        options: { strategy: "linear-probing", capacity: 7 },
        maxReturnedEvents: 100,
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: { hashEvaluations: number; bucketInspections: number }
    }
    expect(hashTraceOut.algorithmId).toBe("hash-based-search")
    expect(hashTraceOut.finalMetrics.hashEvaluations).toBe(5)
    expect(hashTraceOut.finalMetrics.bucketInspections).toBeGreaterThanOrEqual(1)

    const traversalOut = (await traceTool.handler(
      {
        algorithmId: "array-traversal",
        input: { values: [4, 2, 4, 7, 4, 9] },
        options: {
          direction: "reverse",
          stride: 2,
          operation: "count-matching",
          target: 4,
        },
        maxReturnedEvents: 100,
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        reads: number
        writes: number
        visitedElements: number
        comparisons: number
      }
    }
    expect(traversalOut.algorithmId).toBe("array-traversal")
    expect(traversalOut.finalMetrics.reads).toBe(3)
    expect(traversalOut.finalMetrics.writes).toBe(0)
    expect(traversalOut.finalMetrics.visitedElements).toBe(3)
    expect(traversalOut.finalMetrics.comparisons).toBe(3)

    const insertionOut = (await traceTool.handler(
      {
        algorithmId: "array-insertion",
        input: { values: [10, 20, 30, 40] },
        options: {
          capacity: 4,
          insertion_index: 2,
          insertion_value: 25,
          storage_mode: "dynamic",
        },
        maxReturnedEvents: 100,
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        relocationCopies: number
        shifts: number
        reads: number
        writes: number
        allocationCount: number
      }
    }
    expect(insertionOut.algorithmId).toBe("array-insertion")
    expect(insertionOut.finalMetrics.allocationCount).toBe(1)
    expect(insertionOut.finalMetrics.relocationCopies).toBe(4)
    expect(insertionOut.finalMetrics.shifts).toBe(2)
    expect(insertionOut.finalMetrics.reads).toBe(6)
    expect(insertionOut.finalMetrics.writes).toBe(7)

    const deletionOut = (await traceTool.handler(
      {
        algorithmId: "array-deletion",
        input: { values: [10, 20, 30, 40, 50] },
        options: {
          capacity: 16,
          deletion_index: 2,
          storage_mode: "dynamic",
          shrink_policy: "quarter-full",
        },
        maxReturnedEvents: 100,
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        shifts: number
        reads: number
        writes: number
        slotClears: number
        relocationCopies: number
        allocationCount: number
      }
    }
    expect(deletionOut.algorithmId).toBe("array-deletion")
    expect(deletionOut.finalMetrics.shifts).toBe(2)
    expect(deletionOut.finalMetrics.reads).toBe(7)
    expect(deletionOut.finalMetrics.writes).toBe(6)
    expect(deletionOut.finalMetrics.slotClears).toBe(1)
    expect(deletionOut.finalMetrics.relocationCopies).toBe(4)
    expect(deletionOut.finalMetrics.allocationCount).toBe(1)

    const reversalOut = (await traceTool.handler(
      {
        algorithmId: "array-reversal",
        input: { values: [10, 20, 30, 40, 50, 60] },
        options: {
          capacity: 8,
          strategy: "iterative",
          range_start: 1,
          range_end: 4,
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        swaps: number
        reads: number
        writes: number
        tempAssignments: number
      }
    }
    expect(reversalOut.algorithmId).toBe("array-reversal")
    expect(reversalOut.finalMetrics.swaps).toBe(2)
    expect(reversalOut.finalMetrics.reads).toBe(4)
    expect(reversalOut.finalMetrics.writes).toBe(4)
    expect(reversalOut.finalMetrics.tempAssignments).toBe(2)

    const rotationOut = (await traceTool.handler(
      {
        algorithmId: "array-rotation",
        input: { values: [10, 20, 30, 40, 50, 60, 70, 80] },
        options: {
          capacity: 8,
          distance: 3,
          direction: "left",
          strategy: "juggling",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        completedCycles: number
        swaps: number
        reads: number
        writes: number
        gcdRemainderOperations: number
      }
    }
    expect(rotationOut.algorithmId).toBe("array-rotation")
    expect(rotationOut.finalMetrics.completedCycles).toBe(1)
    expect(rotationOut.finalMetrics.reads).toBe(8)
    expect(rotationOut.finalMetrics.writes).toBe(8)
    expect(rotationOut.finalMetrics.gcdRemainderOperations).toBe(3)

    const prefixRangeOut = (await traceTool.handler(
      {
        algorithmId: "prefix-sum",
        input: { values: [3, 1, 4, 2, 5, 6, 2] },
        options: {
          mode: "range-query",
          representation: "exclusive",
          capacity: 8,
          query: { left: 2, right: 5 },
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        inputReads: number
        prefixReads: number
        additions: number
        subtractions: number
        prefixWrites: number
        sentinelWrites: number
        rangeQueriesCompleted: number
      }
    }
    expect(prefixRangeOut.algorithmId).toBe("prefix-sum")
    expect(prefixRangeOut.finalMetrics.inputReads).toBe(7)
    expect(prefixRangeOut.finalMetrics.sentinelWrites).toBe(1)
    expect(prefixRangeOut.finalMetrics.prefixWrites).toBe(8)
    expect(prefixRangeOut.finalMetrics.subtractions).toBe(1)
    expect(prefixRangeOut.finalMetrics.rangeQueriesCompleted).toBe(1)

    const prefixSubarrayOut = (await traceTool.handler(
      {
        algorithmId: "prefix-sum",
        input: { values: [1, 2, 1, 2, 1] },
        options: {
          mode: "subarray-sum",
          target_k: 3,
          subarray_strategy: "optimized-map",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: { matchesCounted: number }
    }
    expect(prefixSubarrayOut.algorithmId).toBe("prefix-sum")
    expect(prefixSubarrayOut.finalMetrics.matchesCounted).toBe(4)

    const prefixMatrixOut = (await traceTool.handler(
      {
        algorithmId: "prefix-sum",
        input: { values: [] },
        options: {
          mode: "matrix-prefix",
          matrix: [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
          rectangle: { top: 1, left: 1, bottom: 2, right: 2 },
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: { rangeQueriesCompleted: number; subtractions: number }
    }
    expect(prefixMatrixOut.algorithmId).toBe("prefix-sum")
    expect(prefixMatrixOut.finalMetrics.rangeQueriesCompleted).toBe(1)
    expect(prefixMatrixOut.finalMetrics.subtractions).toBe(11)

    const suffixOut = (await traceTool.handler(
      {
        algorithmId: "suffix-sum",
        input: { values: [3, 1, 4, 2, 5, 6, 2] },
        options: {
          mode: "range-query",
          representation: "padded-inclusive",
          capacity: 8,
          query: { left: 2, right: 5 },
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        inputReads: number
        suffixReads: number
        additions: number
        subtractions: number
        suffixWrites: number
        sentinelWrites: number
        rangeQueriesCompleted: number
      }
    }
    expect(suffixOut.algorithmId).toBe("suffix-sum")
    expect(suffixOut.finalMetrics.inputReads).toBe(7)
    expect(suffixOut.finalMetrics.sentinelWrites).toBe(1)
    expect(suffixOut.finalMetrics.suffixWrites).toBe(8)
    expect(suffixOut.finalMetrics.subtractions).toBe(1)
    expect(suffixOut.finalMetrics.rangeQueriesCompleted).toBe(1)

    const suffixProdOut = (await traceTool.handler(
      {
        algorithmId: "suffix-sum",
        input: { values: [1, 2, 3, 4] },
        options: {
          mode: "product-except-self",
          product_strategy: "optimized",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        inputReads: number
        outputReads: number
        outputWrites: number
        multiplications: number
      }
    }
    expect(suffixProdOut.algorithmId).toBe("suffix-sum")
    expect(suffixProdOut.finalMetrics.inputReads).toBe(8)
    expect(suffixProdOut.finalMetrics.outputReads).toBe(4)
    expect(suffixProdOut.finalMetrics.outputWrites).toBe(8)
    expect(suffixProdOut.finalMetrics.multiplications).toBe(12)

    const diffOut = (await traceTool.handler(
      {
        algorithmId: "difference-array",
        input: { values: [2, 4, 6, 8, 10, 12] },
        options: {
          mode: "single-update",
          representation: "padded",
          updates: [{ id: "mcp-du-1", left: 1, right: 3, delta: 5 }],
          reconstruct_at_end: true,
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        boundaryWrites: number
        outputWrites: number
      }
    }
    expect(diffOut.algorithmId).toBe("difference-array")
    expect(diffOut.finalMetrics.boundaryWrites).toBe(2)
    expect(diffOut.finalMetrics.outputWrites).toBe(6)

    const tpOut = (await traceTool.handler(
      {
        algorithmId: "two-pointers",
        input: { values: [1, 2, 4, 6, 9, 11, 14], target: 13 },
        options: {
          mode: "pair-sum",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        comparisons: number
        matchesFound: number
      }
    }
    expect(tpOut.algorithmId).toBe("two-pointers")
    expect(tpOut.finalMetrics.matchesFound).toBe(1)
    expect(tpOut.finalMetrics.comparisons).toBeGreaterThan(0)

    const swOut = (await traceTool.handler(
      {
        algorithmId: "sliding-window",
        input: { values: [1, 3, -1, -3, 5, 3, 6, 7] },
        options: {
          mode: "sliding-maximum",
          window_size: 3,
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        outputWrites: number
        queueOperations: number
      }
    }
    expect(swOut.algorithmId).toBe("sliding-window")
    expect(swOut.finalMetrics.outputWrites).toBe(6)
    expect(swOut.finalMetrics.queueOperations).toBeGreaterThan(0)

    const kadaneOut = (await traceTool.handler(
      {
        algorithmId: "kadane",
        input: { values: [8, -1, -3, 8] },
        options: {
          mode: "maximum-circular-subarray",
          subarray_policy: "nonempty",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        reads: number
        additions: number
        circularEligibilityChecks: number
        finalCandidateComparisons: number
      }
      finalState?: {
        kadaneState?: {
          circularResult?: {
            sum: number
            wraps: boolean
            segments: Array<{ start: number; endExclusive: number }>
          }
        }
      }
    }
    expect(kadaneOut.algorithmId).toBe("kadane")
    expect(kadaneOut.finalMetrics.reads).toBe(4)
    expect(kadaneOut.finalMetrics.additions).toBe(9)
    expect(kadaneOut.finalMetrics.circularEligibilityChecks).toBe(1)
    expect(kadaneOut.finalMetrics.finalCandidateComparisons).toBe(1)

    const dnfOut = (await traceTool.handler(
      {
        algorithmId: "dutch-national-flag",
        input: { values: [2, 0, 2, 1, 1, 0] },
        options: {
          mode: "sort-three-values",
          dnf_variant: "canonical",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        iterations: number
        physicalSwaps: number
        skippedSelfSwaps: number
        writes: number
      }
    }
    expect(dnfOut.algorithmId).toBe("dutch-national-flag")
    expect(dnfOut.finalMetrics.iterations).toBe(6)
    expect(dnfOut.finalMetrics.physicalSwaps).toBe(2)
    expect(dnfOut.finalMetrics.skippedSelfSwaps).toBe(2)
    expect(dnfOut.finalMetrics.writes).toBe(4)

    const mergeOut = (await traceTool.handler(
      {
        algorithmId: "merge-sorted-linked-lists",
        input: { values: [] },
        options: {
          values_a: [1, 3, 5],
          values_b: [2, 4, 6],
          kind: "singly",
          strategy: "iterative",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: { comparisons: number; nextReferenceWrites: number; nodeAllocations: number }
    }
    expect(mergeOut.algorithmId).toBe("merge-sorted-linked-lists")
    expect(mergeOut.finalMetrics.comparisons).toBe(5)
    expect(mergeOut.finalMetrics.nextReferenceWrites).toBe(5)
    expect(mergeOut.finalMetrics.nodeAllocations).toBe(0)

    const nthOut = (await traceTool.handler(
      {
        algorithmId: "remove-nth-node-from-end",
        input: { values: [10, 20, 30, 40, 50] },
        options: {
          kind: "singly",
          strategy: "one-pass",
          requested_n: 2,
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: { nextReferenceReads: number; nextReferenceWrites: number; nodeReleases: number }
    }
    expect(nthOut.algorithmId).toBe("remove-nth-node-from-end")
    expect(nthOut.finalMetrics.nextReferenceReads).toBe(9)
    expect(nthOut.finalMetrics.nextReferenceWrites).toBe(1)
    expect(nthOut.finalMetrics.nodeReleases).toBe(1)

    const intersectionOut = (await traceTool.handler(
      {
        algorithmId: "intersection-of-linked-lists",
        input: { values: [] },
        options: {
          prefix_a: [4, 1],
          prefix_b: [5, 6, 1],
          shared_suffix: [8, 9],
          kind: "singly",
          strategy: "pointer-switching",
        },
      },
      ctx,
    )) as {
      algorithmId: string
      finalMetrics: {
        identityComparisons: number
        headSwitches: number
        nextReferenceReads: number
        nextReferenceWrites: number
      }
    }
    expect(intersectionOut.algorithmId).toBe("intersection-of-linked-lists")
    expect(intersectionOut.finalMetrics.identityComparisons).toBe(9)
    expect(intersectionOut.finalMetrics.headSwitches).toBe(2)
    expect(intersectionOut.finalMetrics.nextReferenceReads).toBe(14)
    expect(intersectionOut.finalMetrics.nextReferenceWrites).toBe(0)

    // Fixtures must never be executable via MCP production tools
    await expect(
      traceTool.handler(
        {
          algorithmId: "fixture-array-engine-probe",
          input: { values: [42, 78, 26] },
        },
        ctx,
      ),
    ).rejects.toThrow(/not found/i)
  })
})
