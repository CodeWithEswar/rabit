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
