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
