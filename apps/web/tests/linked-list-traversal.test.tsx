// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import {
  applyLinkedListMutationOnce,
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  linkedListDeletionAlgorithm,
  linkedListInsertionAlgorithm,
  linkedListReversalAlgorithm,
  linkedListTraversalAlgorithm,
  reconstructStateAtStep,
  type RegisteredAlgorithm,
} from "@rabit/algorithm-engine"
import {
  CapabilityRegistry,
  registerAlgorithmCapabilities,
} from "@rabit/mcp-core"
import {
  curatedRoadmaps,
  skillDefinitions,
} from "@rabit/progression"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { buildAlgorithmInputForDoc } from "@/components/mdx/algorithms/helpers"
import {
  LinkedListMemoryCalculator,
  LinkedListMutationKnowledgeChecks,
  LinkedListOperationsComparison,
} from "@/components/mdx/algorithms/linked-list-explorers"
import { LinkedListCanvas } from "@/features/algorithms/linked-lists/components/linked-list-canvas"
import { LinkedListMemoryView } from "@/features/algorithms/linked-lists/components/linked-list-memory-view"
import {
  LinkedListMutationStatusPanel,
} from "@/features/algorithms/linked-lists/components/linked-list-mutations-visualization"
import { LinkedListNodeInspector } from "@/features/algorithms/linked-lists/components/linked-list-node-inspector"
import { LinkedListTraversalVisualization } from "@/features/algorithms/linked-lists/components/linked-list-traversal-visualization"
import { useAlgorithmSessionStore } from "@/features/algorithms/stores/algorithm-session-store"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/algorithms/linked-lists/linked-list-traversal",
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
  store.resetVisualizationOptions("linked-list-traversal", true)
  store.resetVisualizationOptions("linked-list-insertion", true)
  store.resetVisualizationOptions("linked-list-deletion", true)
  store.resetVisualizationOptions("linked-list-reversal", true)
})

function buildLinkedListStateAt(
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

describe("Linked List Visualization Engine, Mutation Panels & Integrations", () => {
  it("renders LinkedListTraversalVisualization across all 4 topologies with KPIs and circular indicators", () => {
    const kinds = [
      "singly",
      "doubly",
      "circular-singly",
      "circular-doubly",
    ] as const

    for (const kind of kinds) {
      const outcome = generateExecutionTrace(linkedListTraversalAlgorithm, {
        values: [10, 20, 30],
        kind,
        direction: "forward",
      })
      expect(outcome.ok, kind).toBe(true)
      if (!outcome.ok) continue

      const { unmount } = render(
        <LinkedListTraversalVisualization
          state={outcome.trace.finalState}
          algorithmId="linked-list-traversal"
        />,
      )
      expect(screen.getByTestId("ll-kpi-visited").textContent).toBe("3")
      expect(screen.getByTestId("ll-kpi-current").textContent).toBe("null")
      expect(screen.getByTestId("ll-kind-badge").textContent).toBe(kind)
      expect(screen.getByTestId("ll-node-N1")).toBeInTheDocument()
      expect(screen.getByTestId("ll-node-N2")).toBeInTheDocument()
      expect(screen.getByTestId("ll-node-N3")).toBeInTheDocument()
      if (kind.startsWith("circular")) {
        expect(screen.getByText("Cycle returned to start")).toBeInTheDocument()
      }
      unmount()
    }
  })

  it("navigates node references interactively in LinkedListNodeInspector and supports Memory View toggles", () => {
    const outcome = generateExecutionTrace(linkedListTraversalAlgorithm, {
      values: [14, 27, 42],
      kind: "doubly",
      direction: "forward",
    })
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return

    const ll = outcome.trace.finalState.linkedListState!
    const onSelectNode = vi.fn()
    const { rerender } = render(
      <LinkedListNodeInspector
        llState={ll}
        selectedNodeId="N1"
        onSelectNode={onSelectNode}
      />,
    )

    const inspector = screen.getByTestId("ll-node-inspector")
    expect(within(inspector).getByText("Node N1")).toBeInTheDocument()
    fireEvent.click(within(inspector).getByRole("button", { name: "Inspect N2" }))
    expect(onSelectNode).toHaveBeenCalledWith("N2")

    rerender(
      <LinkedListNodeInspector
        llState={ll}
        selectedNodeId="N2"
        onSelectNode={onSelectNode}
      />,
    )
    expect(within(inspector).getByText("Node N2")).toBeInTheDocument()
    fireEvent.click(within(inspector).getByRole("button", { name: "Inspect N1" }))
    expect(onSelectNode).toHaveBeenLastCalledWith("N1")
    fireEvent.click(within(inspector).getByRole("button", { name: "Follow current" }))
    expect(onSelectNode).toHaveBeenLastCalledWith(null)

    render(
      <LinkedListMemoryView
        list={ll.list}
        orderedNodeIds={ll.orderedNodeIds}
        currentNodeId="N2"
        selectedNodeId="N2"
        visitedNodeIds={ll.visitedNodeIds}
        onSelectNode={onSelectNode}
      />,
    )
    const memView = screen.getByTestId("ll-memory-inspector")
    expect(
      within(memView).getByText(
        (_text, el) => el?.tagName === "SPAN" && el.textContent === "Per node: 24 B",
      ),
    ).toBeInTheDocument()
    fireEvent.click(within(memView).getByRole("button", { name: "4B ref" }))
    expect(
      within(memView).getByText(
        (_text, el) => el?.tagName === "SPAN" && el.textContent === "Per node: 12 B",
      ),
    ).toBeInTheDocument()
    fireEvent.click(within(memView).getByRole("button", { name: "Decimal" }))
    expect(
      within(memView).getByText(String(ll.list.nodes["N1"]!.simulatedAddress)),
    ).toBeInTheDocument()
  })

  it("renders Allocation Lane during Insertion and respects VisualizationViewOptions visibility toggles", () => {
    const outcome = generateExecutionTrace(
      linkedListInsertionAlgorithm,
      {
        values: [10, 20, 30],
        kind: "singly",
        mode: "tail",
        insertValue: 40,
      },
      { variant: "tail" },
    )
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return

    const allocStepIndex = outcome.trace.events.findIndex(
      (evt) => evt.type === "linkedList.nodeAllocated",
    )
    expect(allocStepIndex).toBeGreaterThanOrEqual(0)
    const { state: midState } = reconstructStateAtStep(
      outcome.trace,
      applyUniversalEvent,
      allocStepIndex,
    )
    expect(Object.keys(midState.linkedListState?.allocatedNodes ?? {})).toHaveLength(1)

    const { unmount } = render(
      <LinkedListCanvas
        llState={midState.linkedListState!}
        algorithmId="linked-list-insertion"
        recursionFrames={midState.recursionFrames}
      />,
    )
    expect(screen.getByTestId("ll-allocation-lane")).toBeInTheDocument()

    act(() => {
      useAlgorithmSessionStore
        .getState()
        .setVisualizationOption("linked-list-insertion", "showAllocationLane", false)
    })
    expect(screen.queryByTestId("ll-allocation-lane")).not.toBeInTheDocument()
    unmount()
  })

  it("renders Detached Lane & Released History during Deletion and Recursion Stack during Recursive Reversal", () => {
    const delOutcome = generateExecutionTrace(
      linkedListDeletionAlgorithm,
      {
        values: [10, 20, 30],
        kind: "doubly",
        mode: "head",
      },
      { variant: "head" },
    )
    expect(delOutcome.ok).toBe(true)
    if (!delOutcome.ok) return

    const detachIdx = delOutcome.trace.events.findIndex(
      (evt) => evt.type === "linkedList.nodeDetached",
    )
    expect(detachIdx).toBeGreaterThanOrEqual(0)
    const { state: detachedState } = reconstructStateAtStep(
      delOutcome.trace,
      applyUniversalEvent,
      detachIdx,
    )

    const { rerender, unmount } = render(
      <LinkedListCanvas
        llState={detachedState.linkedListState!}
        algorithmId="linked-list-deletion"
        recursionFrames={detachedState.recursionFrames}
      />,
    )
    expect(screen.getByTestId("ll-detached-lane")).toBeInTheDocument()

    rerender(
      <LinkedListCanvas
        llState={delOutcome.trace.finalState.linkedListState!}
        algorithmId="linked-list-deletion"
        recursionFrames={delOutcome.trace.finalState.recursionFrames}
      />,
    )
    expect(screen.getByTestId("ll-released-history")).toBeInTheDocument()
    unmount()

    const { state: recState } = buildLinkedListStateAt(
      linkedListReversalAlgorithm,
      {
        values: [10, 20, 30, 40],
        kind: "singly",
        mode: "recursive-singly",
      },
      "recursive-singly",
      0.55,
    )
    expect(recState.recursionFrames.length).toBeGreaterThan(0)
    render(
      <LinkedListCanvas
        llState={recState.linkedListState!}
        algorithmId="linked-list-reversal"
        recursionFrames={recState.recursionFrames}
      />,
    )
    expect(screen.getByTestId("ll-recursion-stack")).toBeInTheDocument()
  })

  it("enforces transactional Apply Result once and rejects duplicate or stale commits", () => {
    const outcome = generateExecutionTrace(
      linkedListInsertionAlgorithm,
      { values: [10, 20], kind: "singly", mode: "head", insertValue: 5 },
      { variant: "head" },
    )
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return

    const onApply = vi.fn()
    const onReset = vi.fn()
    const { rerender } = render(
      <LinkedListMutationStatusPanel
        state={outcome.trace.finalState}
        canApplyResult
        alreadyApplied={false}
        onApplyResult={onApply}
        onResetCommitted={onReset}
      />,
    )

    const applyBtn = screen.getByTestId("ll-apply-result-btn")
    expect(applyBtn).not.toBeDisabled()
    fireEvent.click(applyBtn)
    expect(onApply).toHaveBeenCalledTimes(1)

    rerender(
      <LinkedListMutationStatusPanel
        state={outcome.trace.finalState}
        canApplyResult
        alreadyApplied
        onApplyResult={onApply}
        onResetCommitted={onReset}
      />,
    )
    expect(screen.getByTestId("ll-apply-result-btn")).toBeDisabled()
    expect(screen.getByTestId("ll-apply-result-btn")).toHaveTextContent(
      "Applied to input",
    )
    fireEvent.click(screen.getByTestId("ll-reset-committed-btn"))
    expect(onReset).toHaveBeenCalledTimes(1)

    const firstCommit = applyLinkedListMutationOnce({
      currentInputVersion: 1,
      traceInputVersion: 1,
      alreadyAppliedVersion: null,
      resultStatus: "inserted",
      finalValues: [5, 10, 20],
    })
    expect(firstCommit.applied).toBe(true)
    expect(firstCommit.committedVersion).toBe(2)

    const duplicateCommit = applyLinkedListMutationOnce({
      currentInputVersion: 1,
      traceInputVersion: 1,
      alreadyAppliedVersion: 1,
      resultStatus: "inserted",
      finalValues: [5, 10, 20],
    })
    expect(duplicateCommit.applied).toBe(false)

    const staleCommit = applyLinkedListMutationOnce({
      currentInputVersion: 2,
      traceInputVersion: 1,
      alreadyAppliedVersion: null,
      resultStatus: "inserted",
      finalValues: [5, 10, 20],
    })
    expect(staleCommit.applied).toBe(false)

    const rejectedCommit = applyLinkedListMutationOnce({
      currentInputVersion: 1,
      traceInputVersion: 1,
      alreadyAppliedVersion: null,
      resultStatus: "rejected",
      finalValues: [10, 20],
    })
    expect(rejectedCommit.applied).toBe(false)
  })

  it("renders MDX doc explorers, knowledge checks, and embedded visualizers cleanly", () => {
    const registry = createDefaultAlgorithmRegistry()
    for (const algoId of [
      "linked-list-traversal",
      "linked-list-insertion",
      "linked-list-deletion",
      "linked-list-reversal",
    ] as const) {
      const def = registry.getProduction(algoId)
      expect(def).toBeDefined()
      const docInput = buildAlgorithmInputForDoc(def!, undefined)
      expect(Array.isArray(docInput.values)).toBe(true)

      const { unmount } = render(<AlgorithmEmbed algorithmId={algoId} mode="compact" />)
      expect(screen.getAllByTestId("linked-list-canvas").length).toBeGreaterThanOrEqual(1)
      unmount()
    }

    render(<LinkedListMemoryCalculator />)
    expect(
      screen.getByText("Illustrative Node Memory Layout Calculator"),
    ).toBeInTheDocument()

    render(<LinkedListOperationsComparison />)
    expect(
      screen.getByText("Linked List Operations Comparison (Singly vs. Doubly)"),
    ).toBeInTheDocument()

    render(<LinkedListMutationKnowledgeChecks algorithmKind="insertion" />)
    expect(screen.getByText(/Check 1:/i)).toBeInTheDocument()
    const buttons = screen.getAllByRole("button")
    fireEvent.click(buttons[buttons.length - 1]!)
    expect(screen.getByText(/^(Correct:|Review:)$/i)).toBeInTheDocument()
  })

  it("integrates all 4 linked-list modules cleanly into Search, Progression & MCP", async () => {
    const searchItems = buildCoreCommandItems({
      pathname: "/algorithms/linked-lists/linked-list-traversal",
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
    expect(ids.has("cmd:nav:linked-list-traversal")).toBe(true)
    expect(ids.has("cmd:nav:linked-list-insertion")).toBe(true)
    expect(ids.has("cmd:nav:linked-list-deletion")).toBe(true)
    expect(ids.has("cmd:nav:linked-list-reversal")).toBe(true)
    expect(ids.has("cmd:doc:linked-lists-overview")).toBe(true)
    expect(ids.has("cmd:doc:linked-list-traversal")).toBe(true)
    expect(ids.has("cmd:doc:linked-list-insertion")).toBe(true)
    expect(ids.has("cmd:doc:linked-list-deletion")).toBe(true)
    expect(ids.has("cmd:doc:linked-list-reversal")).toBe(true)

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.linked-lists.linked-list-traversal",
    )
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.linked-lists.linked-list-insertion",
    )
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.linked-lists.linked-list-deletion",
    )
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.linked-lists.linked-list-reversal",
    )

    const csFoundations = curatedRoadmaps.find((r) => r.id === "cs-foundations")
    const nodeIds = new Set((csFoundations?.nodes ?? []).map((n) => n.id))
    expect(nodeIds.has("csf-linked-list-traversal")).toBe(true)
    expect(nodeIds.has("csf-linked-list-insertion")).toBe(true)
    expect(nodeIds.has("csf-linked-list-deletion")).toBe(true)
    expect(nodeIds.has("csf-linked-list-reversal")).toBe(true)

    const capRegistry = new CapabilityRegistry()
    registerAlgorithmCapabilities(capRegistry, createDefaultAlgorithmRegistry())
    const traceTool = capRegistry.findTool("get_algorithm_execution_trace")
    expect(traceTool).toBeDefined()

    const ctx = {
      request: {
        requestId: "test-req-1",
        transport: "http" as const,
        startedAt: Date.now(),
        signal: new AbortController().signal,
        principal: { authenticated: true, scopes: ["docs:read"] },
      },
    }

    const insRes = (await traceTool!.handler(
      {
        algorithmId: "linked-list-insertion",
        input: { values: [10, 20, 30] },
        options: { kind: "doubly", mode: "tail", insert_value: 40 },
        maxReturnedEvents: 150,
      },
      ctx,
    )) as { algorithmId: string; finalMetrics: Record<string, number> }
    expect(insRes.algorithmId).toBe("linked-list-insertion")
    expect(insRes.finalMetrics.nodeAllocations).toBe(1)

    const delRes = (await traceTool!.handler(
      {
        algorithmId: "linked-list-deletion",
        input: { values: [10, 20, 30] },
        options: { kind: "singly", mode: "first-value", target: 20 },
        maxReturnedEvents: 150,
      },
      ctx,
    )) as { algorithmId: string; finalMetrics: Record<string, number> }
    expect(delRes.algorithmId).toBe("linked-list-deletion")
    expect(delRes.finalMetrics.nodeReleases).toBe(1)

    const revRes = (await traceTool!.handler(
      {
        algorithmId: "linked-list-reversal",
        input: { values: [10, 20, 30, 40] },
        options: { kind: "singly", mode: "recursive-singly" },
        maxReturnedEvents: 150,
      },
      ctx,
    )) as { algorithmId: string; finalMetrics: Record<string, number> }
    expect(revRes.algorithmId).toBe("linked-list-reversal")
    expect(revRes.finalMetrics.recursiveCalls).toBe(4)
  })
})
