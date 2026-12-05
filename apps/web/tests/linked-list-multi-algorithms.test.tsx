// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import {
  applyLinkedListMutationOnce,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  intersectionOfLinkedListsAlgorithm,
  mergeSortedLinkedListsAlgorithm,
  removeNthNodeFromEndAlgorithm,
} from "@rabit/algorithm-engine"
import {
  CapabilityRegistry,
  registerAlgorithmCapabilities,
} from "@rabit/mcp-core"
import { curatedRoadmaps, skillDefinitions } from "@rabit/progression"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import {
  LinkedListIntersectionExplorer,
  LinkedListMultiListKnowledgeChecks,
  LinkedListOperationsComparison,
} from "@/components/mdx/algorithms/linked-list-explorers"
import {
  LinkedListMultiAlgorithmStatusPanel,
  LinkedListTraversalVisualization,
} from "@/features/algorithms/linked-lists/components/linked-list-traversal-visualization"
import { useAlgorithmSessionStore } from "@/features/algorithms/stores/algorithm-session-store"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/algorithms/linked-lists/intersection-of-linked-lists",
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
  store.resetVisualizationOptions("merge-sorted-linked-lists", true)
  store.resetVisualizationOptions("remove-nth-node-from-end", true)
  store.resetVisualizationOptions("intersection-of-linked-lists", true)
})

describe("Phases 20.4.08–20.4.10 — Multi-List, Remove Nth & Y-Intersection UI + Integration", () => {
  it("renders Merge Sorted Linked Lists lanes, recursion stack, copy allocations, and Apply result", () => {
    const out = generateExecutionTrace(
      mergeSortedLinkedListsAlgorithm,
      { valuesA: [1, 3, 5], valuesB: [2, 4, 6], kind: "singly", strategy: "recursive" },
      { variant: "recursive" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const onApply = vi.fn()
    render(
      <>
        <LinkedListTraversalVisualization
          state={out.trace.finalState}
          algorithmId="merge-sorted-linked-lists"
        />
        <LinkedListMultiAlgorithmStatusPanel
          state={out.trace.finalState}
          canApplyResult={true}
          alreadyApplied={false}
          onApplyResult={onApply}
        />
      </>,
    )

    expect(screen.getByTestId("ll-merge-sorted-linked-lists-visualization")).toBeInTheDocument()
    expect(screen.getByTestId("ll-lane-badge-A")).toBeInTheDocument()
    expect(screen.getByTestId("ll-lane-badge-B")).toBeInTheDocument()
    expect(screen.getByTestId("ll-lane-badge-MERGED")).toBeInTheDocument()
    expect(screen.getByTestId("ll-multi-status-panel")).toBeInTheDocument()
    const applyBtn = screen.getByTestId("ll-apply-result-btn")
    expect(applyBtn).toBeEnabled()
    fireEvent.click(applyBtn)
    expect(onApply).toHaveBeenCalledTimes(1)

    const tx = applyLinkedListMutationOnce({
      currentInputVersion: 1,
      traceInputVersion: 1,
      alreadyAppliedVersion: null,
      resultStatus: "merged",
      finalValues: [1, 2, 3, 4, 5, 6],
    })
    expect(tx.applied).toBe(true)
  })

  it("renders Remove Nth Node from End with Fixed-Gap Ruler and Simulated Release History", () => {
    const out = generateExecutionTrace(removeNthNodeFromEndAlgorithm, {
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      requestedN: 2,
      strategy: "one-pass",
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    render(
      <LinkedListTraversalVisualization
        state={out.trace.finalState}
        algorithmId="remove-nth-node-from-end"
      />,
    )

    expect(screen.getByTestId("ll-remove-nth-node-from-end-visualization")).toBeInTheDocument()
    expect(screen.getByTestId("ll-fixed-gap-ruler")).toBeInTheDocument()
    expect(screen.getByTestId("ll-released-history")).toBeInTheDocument()
    expect(screen.getByTestId("ll-kpi-requested-n")).toHaveTextContent("N = 2")
  })

  it("renders Y-shaped Intersection with shared nodes mounted ONCE, head-switch strip, visited set & strictly no Apply button", () => {
    const swOut = generateExecutionTrace(
      intersectionOfLinkedListsAlgorithm,
      {
        prefixA: [4, 1],
        prefixB: [5, 6, 1],
        sharedSuffix: [8, 9],
        kind: "singly",
        strategy: "pointer-switching",
      },
      { variant: "pointer-switching" },
    )
    expect(swOut.ok).toBe(true)
    if (!swOut.ok) return

    render(
      <>
        <LinkedListTraversalVisualization
          state={swOut.trace.finalState}
          algorithmId="intersection-of-linked-lists"
        />
        <LinkedListMultiAlgorithmStatusPanel
          state={swOut.trace.finalState}
          canApplyResult={true}
          onApplyResult={vi.fn()}
        />
      </>,
    )

    expect(screen.getByTestId("ll-intersection-of-linked-lists-visualization")).toBeInTheDocument()
    // Shared node C1 must be rendered strictly ONCE despite belonging to both A and B
    expect(screen.getAllByTestId("ll-node-C1")).toHaveLength(1)
    expect(screen.getByTestId("ll-lane-badge-SHARED")).toBeInTheDocument()
    expect(screen.getByTestId("ll-head-switch-strip")).toBeInTheDocument()
    expect(screen.getByTestId("ll-kpi-intersection")).toHaveTextContent("C1")
    // Read-only invariant: Apply button never renders on intersection
    expect(screen.queryByTestId("ll-apply-result-btn")).toBeNull()

    cleanup()
    const hsOut = generateExecutionTrace(
      intersectionOfLinkedListsAlgorithm,
      {
        prefixA: [4, 1],
        prefixB: [5, 6, 1],
        sharedSuffix: [8, 9],
        kind: "singly",
        strategy: "hash-set",
      },
      { variant: "hash-set" },
    )
    expect(hsOut.ok).toBe(true)
    if (!hsOut.ok) return
    render(
      <LinkedListTraversalVisualization
        state={hsOut.trace.finalState}
        algorithmId="intersection-of-linked-lists"
      />,
    )
    expect(screen.getByTestId("ll-visited-set-inspector")).toBeInTheDocument()
  })

  it("integrates all 3 final Linked List modules cleanly into MDX docs, Search, Progression & MCP", async () => {
    render(
      <>
        <AlgorithmEmbed algorithmId="merge-sorted-linked-lists" preset="linked-list-merge-classic" mode="compact" />
        <LinkedListIntersectionExplorer />
        <LinkedListOperationsComparison />
        <LinkedListMultiListKnowledgeChecks algorithmKind="intersection-of-linked-lists" />
      </>,
    )
    expect(screen.getAllByTestId("linked-list-canvas").length).toBeGreaterThanOrEqual(1)

    const items = buildCoreCommandItems({
      pathname: "/algorithms/linked-lists/intersection-of-linked-lists",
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
    const ids = new Set(items.map((item) => item.id))
    expect(ids.has("cmd:nav:merge-sorted-linked-lists")).toBe(true)
    expect(ids.has("cmd:nav:remove-nth-node-from-end")).toBe(true)
    expect(ids.has("cmd:nav:intersection-of-linked-lists")).toBe(true)

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")!
    expect(algoSkill.articleKeys).toEqual(
      expect.arrayContaining([
        "cs.algorithms.linked-lists.merge-sorted-linked-lists",
        "cs.algorithms.linked-lists.remove-nth-node-from-end",
        "cs.algorithms.linked-lists.intersection-of-linked-lists",
      ]),
    )
    const csfNodes = new Set(
      curatedRoadmaps.find((r) => r.id === "cs-foundations")!.nodes.map((n) => n.id),
    )
    expect(csfNodes.has("csf-merge-sorted-linked-lists")).toBe(true)
    expect(csfNodes.has("csf-remove-nth-node-from-end")).toBe(true)
    expect(csfNodes.has("csf-intersection-of-linked-lists")).toBe(true)

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg, createDefaultAlgorithmRegistry())
    const listTool = capReg.findTool("list_algorithms")!
    const ctx = {
      requestId: "web-ll-multi-test",
      principal: {
        authenticated: true,
        userId: "user-1",
        scopes: ["learning:read"],
        verification: "none" as const,
      },
      request: {
        requestId: "web-ll-multi-test",
        transport: "stdio" as const,
        principal: {
          authenticated: true,
          userId: "user-1",
          scopes: ["learning:read"],
          verification: "none" as const,
        },
        signal: new AbortController().signal,
        startedAt: 0,
      },
    }
    const listOut = (await listTool.handler({}, ctx)) as {
      algorithms: { id: string }[]
    }
    expect(listOut.algorithms.map((a) => a.id)).toEqual(
      expect.arrayContaining([
        "merge-sorted-linked-lists",
        "remove-nth-node-from-end",
        "intersection-of-linked-lists",
      ]),
    )
  })
})
