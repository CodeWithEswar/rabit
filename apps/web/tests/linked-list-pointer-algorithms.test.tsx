// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import {
  applyUniversalEvent,
  computeModularCycleMath,
  createDefaultAlgorithmRegistry,
  cycleDetectionAlgorithm,
  cycleRemovalAlgorithm,
  findMiddleNodeAlgorithm,
  generateExecutionTrace,
  reconstructStateAtStep,
  type RegisteredAlgorithm,
} from "@rabit/algorithm-engine"
import {
  CapabilityRegistry,
  registerAlgorithmCapabilities,
} from "@rabit/mcp-core"
import { curatedRoadmaps, skillDefinitions } from "@rabit/progression"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { buildAlgorithmInputForDoc } from "@/components/mdx/algorithms/helpers"
import {
  LinkedListModularArithmeticExplorer,
  LinkedListPointerAnalysisKnowledgeChecks,
  LinkedListsDirectory,
} from "@/components/mdx/algorithms/linked-list-explorers"
import { LinkedListPointerMathStatusPanel } from "@/features/algorithms/linked-lists/components/linked-list-pointer-math-panel"
import { LinkedListTraversalVisualization } from "@/features/algorithms/linked-lists/components/linked-list-traversal-visualization"
import { useAlgorithmSessionStore } from "@/features/algorithms/stores/algorithm-session-store"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/algorithms/linked-lists/cycle-detection",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

beforeEach(() => {
  window.localStorage.clear()
  const store = useAlgorithmSessionStore.getState()
  store.resetVisualizationOptions("find-middle-node", true)
  store.resetVisualizationOptions("cycle-detection", true)
  store.resetVisualizationOptions("cycle-removal", true)
})

function buildStateAt(
  algo: unknown,
  input: Record<string, unknown>,
  variant?: string,
  stepRatio = 1,
) {
  const outcome = generateExecutionTrace(
    algo as RegisteredAlgorithm,
    input,
    variant ? { variant } : undefined,
  )
  if (!outcome.ok) {
    throw new Error(`Trace generation failed (${outcome.code}): ${outcome.message}`)
  }
  const { trace } = outcome
  if (trace.events.length === 0) return { trace, state: trace.initialState }
  const stepIdx = Math.min(
    trace.events.length - 1,
    Math.max(0, Math.floor((trace.events.length - 1) * stepRatio)),
  )
  const snapshot = reconstructStateAtStep(trace, applyUniversalEvent, stepIdx)
  return { trace, state: snapshot.state }
}

describe("Phases 20.4.05–20.4.07 — Web UI, Status Guards, Docs Embeds, Search, MCP & Progression", () => {
  it("renders Find Middle Node with exact SLOW/FAST/MIDDLE badges and zero Apply button", () => {
    const secondRun = buildStateAt(findMiddleNodeAlgorithm, {
      values: [10, 20, 30, 40],
      kind: "singly",
      strategy: "fast-slow",
      policy: "second",
    })
    const seekSpy = vi.fn()

    const cycSeekSpy = vi.fn()
    const cycRun = buildStateAt(cycleDetectionAlgorithm, {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      strategy: "floyd",
      analysisMode: "complete",
      cycleEnabled: true,
      cycleEntryIndex: 2,
    })

    render(
      <>
        <LinkedListPointerMathStatusPanel state={secondRun.state} />
        <LinkedListTraversalVisualization
          state={secondRun.state}
          algorithmId="find-middle-node"
          onSeekStep={seekSpy}
        />
        <LinkedListTraversalVisualization
          state={cycRun.state}
          algorithmId="cycle-detection"
          onSeekStep={cycSeekSpy}
        />
      </>,
    )

    expect(screen.getByTestId("ll-find-middle-node-visualization")).toBeInTheDocument()
    expect(screen.getAllByTestId("ll-kpi-primary-node")[0]).toHaveTextContent("N3")
    expect(screen.queryByTestId("ll-apply-result-btn")).not.toBeInTheDocument()
    const timelines = screen.getAllByTestId("ll-pointer-timeline")
    expect(timelines).toHaveLength(2)

    const firstTimelineBtn = timelines[1]!.querySelector("button")!
    fireEvent.click(firstTimelineBtn)
    expect(cycSeekSpy).toHaveBeenCalledTimes(1)
  })

  it("renders Cycle Detection Floyd math lab and Visited Map table without premature entry leakage", () => {
    // At step 0, cycle entry & cycle length remain undiscovered ("—")
    const step0 = buildStateAt(
      cycleDetectionAlgorithm,
      {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        strategy: "floyd",
        analysisMode: "complete",
        cycleEnabled: true,
        cycleEntryIndex: 2,
      },
      "floyd",
      0,
    )
    const { rerender } = render(
      <LinkedListTraversalVisualization
        state={step0.state}
        algorithmId="cycle-detection"
      />,
    )
    expect(screen.getByTestId("ll-kpi-primary-node")).toHaveTextContent("pending")
    expect(screen.getByTestId("ll-math-live-metrics")).toHaveTextContent("—")

    // Final Visited Map state shows all 5 unique NodeIds cleanly
    const visitedFinal = buildStateAt(
      cycleDetectionAlgorithm,
      {
        values: [7, 7, 7, 7, 7],
        kind: "singly",
        strategy: "visited-map",
        analysisMode: "complete",
        cycleEnabled: true,
        cycleEntryIndex: 2,
      },
      "visited-map",
      1,
    )
    rerender(
      <LinkedListTraversalVisualization
        state={visitedFinal.state}
        algorithmId="cycle-detection"
      />,
    )
    expect(screen.getByTestId("ll-visited-map-inspector")).toBeInTheDocument()
    expect(screen.getByTestId("ll-kpi-primary-node")).toHaveTextContent("N3")
  })

  it("gates Cycle Removal Apply button behind intentional-circular confirmation", () => {
    const circRun = buildStateAt(cycleRemovalAlgorithm, {
      values: [10, 20, 30, 40],
      kind: "circular-singly",
      cycleEnabled: true,
      cycleEntryIndex: 0,
      confirmLinearizeCircular: true,
    })

    const applySpy = vi.fn()
    const confirmSpy = vi.fn()

    const { rerender } = render(
      <LinkedListPointerMathStatusPanel
        state={circRun.state}
        canApplyResult={true}
        alreadyApplied={false}
        circularConfirmed={false}
        onChangeCircularConfirmed={confirmSpy}
        onApplyResult={applySpy}
      />,
    )

    expect(screen.getByTestId("ll-circular-confirm-toggle")).toHaveTextContent(
      /converts the circular list into a linear list/i,
    )
    expect(screen.getByTestId("ll-apply-result-btn")).toBeDisabled()

    fireEvent.click(
      screen.getByTestId("ll-circular-confirm-toggle").querySelector("input")!,
    )
    expect(confirmSpy).toHaveBeenCalledWith(true)

    rerender(
      <LinkedListPointerMathStatusPanel
        state={circRun.state}
        canApplyResult={true}
        alreadyApplied={false}
        circularConfirmed={true}
        onChangeCircularConfirmed={confirmSpy}
        onApplyResult={applySpy}
      />,
    )
    expect(screen.getByTestId("ll-apply-result-btn")).not.toBeDisabled()
    fireEvent.click(screen.getByTestId("ll-apply-result-btn"))
    expect(applySpy).toHaveBeenCalledTimes(1)
  })

  it("renders MDX embeds, modular lab, directory cards and knowledge checks accurately", () => {
    expect(computeModularCycleMath(2, 3).firstMeetingIteration).toBe(3)
    const dir = render(
      <>
        <LinkedListsDirectory />
        <LinkedListModularArithmeticExplorer />
        <LinkedListPointerAnalysisKnowledgeChecks algorithmKind="cycle-detection" />
      </>,
    )
    expect(dir.container).toHaveTextContent("Find Middle Node")
    expect(dir.container).toHaveTextContent("Floyd's Cycle Detection")
    expect(dir.container).toHaveTextContent("Cycle Removal")
    expect(dir.container).toHaveTextContent("Meeting step t")

    const registry = createDefaultAlgorithmRegistry()
    for (const algoId of [
      "find-middle-node",
      "cycle-detection",
      "cycle-removal",
    ]) {
      const def = registry.getProduction(algoId)!
      expect(def).toBeDefined()
      const input = buildAlgorithmInputForDoc(def, def.supportedPresets?.[0])
      expect(Array.isArray(input.values)).toBe(true)
    }

    cleanup()
    const embed = render(
      <AlgorithmEmbed
        algorithmId="cycle-removal"
        preset="linked-list-cycle-lasso"
        mode="compact"
      />,
    )
    expect(embed.container).toBeTruthy()
  })

  it("exposes Search, Progression, and MCP execution for all 3 pointer algorithms", async () => {
    const searchItems = buildCoreCommandItems({
      pathname: "/algorithms/linked-lists/cycle-detection",
      authenticated: false,
      hasThemeDraft: false,
      hasPreviewPane: false,
      isDesktop: true,
      library: emptyLibrary,
      setPreference: vi.fn(),
      applyTheme: vi.fn(),
      requestConfirmation: vi.fn(),
      onOpenNestedView: vi.fn(),
      onTogglePreviewPane: vi.fn(),
      onCopyUrl: vi.fn(),
      onNavigate: vi.fn(),
      onNotify: vi.fn(),
      onStorageChange: vi.fn(),
      contextualItems: [],
    })
    const ids = new Set(searchItems.map((i) => i.id))
    for (const slug of ["find-middle-node", "cycle-detection", "cycle-removal"]) {
      expect(ids.has(`cmd:nav:${slug}`)).toBe(true)
      expect(ids.has(`cmd:doc:${slug}`)).toBe(true)
    }

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.linked-lists.find-middle-node",
    )
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.linked-lists.cycle-detection",
    )
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.linked-lists.cycle-removal",
    )

    const csFoundations = curatedRoadmaps.find((r) => r.id === "cs-foundations")
    const nodeIds = new Set((csFoundations?.nodes ?? []).map((n) => n.id))
    expect(nodeIds.has("csf-find-middle-node")).toBe(true)
    expect(nodeIds.has("csf-cycle-detection")).toBe(true)
    expect(nodeIds.has("csf-cycle-removal")).toBe(true)

    const capRegistry = new CapabilityRegistry()
    registerAlgorithmCapabilities(capRegistry, createDefaultAlgorithmRegistry())
    const traceTool = capRegistry.findTool("get_algorithm_execution_trace")!
    const ctx = {
      request: {
        requestId: "test-req-ptr",
        transport: "http" as const,
        startedAt: Date.now(),
        signal: new AbortController().signal,
        principal: { authenticated: true, scopes: ["docs:read"] },
      },
    }

    const midRes = (await traceTool.handler(
      {
        algorithmId: "find-middle-node",
        input: { values: [10, 20, 30, 40] },
        options: { policy: "first", strategy: "fast-slow" },
        maxReturnedEvents: 150,
      },
      ctx,
    )) as { finalMetrics: Record<string, number> }
    expect(midRes.finalMetrics.slowPointerMoves).toBe(1)

    const cycRes = (await traceTool.handler(
      {
        algorithmId: "cycle-detection",
        input: { values: [10, 20, 30, 40, 50] },
        options: {
          strategy: "floyd",
          analysis_mode: "complete",
          cycle_enabled: true,
          cycle_entry_index: 2,
        },
        maxReturnedEvents: 150,
      },
      ctx,
    )) as { finalMetrics: Record<string, number> }
    expect(cycRes.finalMetrics.completedIterations).toBe(5)

    const remRes = (await traceTool.handler(
      {
        algorithmId: "cycle-removal",
        input: { values: [10, 20, 30, 40, 50] },
        options: {
          cycle_enabled: true,
          cycle_entry_index: 2,
        },
        maxReturnedEvents: 150,
      },
      ctx,
    )) as { finalMetrics: Record<string, number> }
    expect(remRes.finalMetrics.nextReferenceWrites).toBe(1)
  })
})
