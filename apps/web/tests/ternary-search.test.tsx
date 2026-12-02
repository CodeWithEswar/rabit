// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  getAlgorithmPaths,
  TERNARY_SEARCH_CLASSIC_TARGET,
  TERNARY_SEARCH_CLASSIC_VALUES,
  ternarySearchAlgorithm,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { AlgorithmStepper } from "@/components/mdx/algorithms/algorithm-stepper"
import {
  TernaryMidpointExplorer,
  TernaryPartitionExplorer,
  TernarySearchComplexityDocsExplorer,
} from "@/components/mdx/algorithms/search-explorers"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { TernarySearchChallenge } from "@/features/algorithms/ternary-search/components/ternary-search-challenge"
import { TernarySearchVisualization } from "@/features/algorithms/ternary-search/components/ternary-search-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(cleanup)

describe("Phase 20.2.07 — Ternary Search Web, Docs, Search & UI Integration", () => {
  it("registers ternary-search with canonical routes and 7-language source", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toContain("ternary-search")

    const paths = getAlgorithmPaths("ternary-search", "searching")
    expect(paths.visualizationPath).toBe("/algorithms/searching/ternary-search")
    expect(paths.documentationPath).toBe(
      "/docs/algorithms/searching/ternary-search",
    )
    expect(ternarySearchAlgorithm.sourceCode).toHaveLength(7)
  })

  it("exposes Ternary Search commands and aliases in Global Search / Command Center", () => {
    const items = buildCoreCommandItems({
      pathname: "/algorithms",
      authenticated: false,
      hasThemeDraft: false,
      hasPreviewPane: false,
      isDesktop: true,
      library: {
        saved: [],
        defaultPresetId: "paper",
        customThemes: [],
      } as unknown as ThemeLibrary,
      setPreference: () => {},
      applyTheme: () => {},
      requestConfirmation: () => {},
      onOpenNestedView: () => {},
      onTogglePreviewPane: () => {},
      onCopyUrl: () => {},
      onNavigate: () => {},
      onNotify: () => {},
      onStorageChange: () => {},
      contextualItems: [],
    })
    const titles = items.map((i) => i.title)
    expect(titles).toContain("Open Ternary Search")
    expect(titles).toContain("Read Ternary Search documentation")
    expect(titles).toContain("Explore ternary partitions")
    expect(titles).toContain("Compare searching algorithms")
  })

  it("renders TernarySearchVisualization with dual midpoints, coinciding guard, and ViewOptions", () => {
    const res = generateExecutionTrace(ternarySearchAlgorithm, {
      values: [...TERNARY_SEARCH_CLASSIC_VALUES],
      target: TERNARY_SEARCH_CLASSIC_TARGET,
      mode: "any-match",
    })
    expect(res.ok).toBe(true)
    if (!res.ok) return

    let state = res.trace.initialState
    for (const evt of res.trace.events) {
      state = applyUniversalEvent(state, evt)
    }

    render(<TernarySearchVisualization state={state} />)
    expect(
      screen.getByTestId("ternary-search-visualization"),
    ).toBeInTheDocument()
    expect(screen.getByText(/Found at \[7\]/)).toBeInTheDocument()
    expect(screen.getByTestId("ts-boundary-inspector")).toBeInTheDocument()
    expect(screen.getByTestId("ts-partition-bar-panel")).toBeInTheDocument()
    expect(screen.getByTestId("ts-partition-history")).toBeInTheDocument()

    // Ensure no permanent checkboxes outside View Options dropdown
    expect(screen.queryByRole("checkbox")).toBeNull()
    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show first midpoint/ }),
    ).toHaveAttribute("aria-checked", "true")
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    // Coinciding singleton [42] -> target 50
    const singleRes = generateExecutionTrace(ternarySearchAlgorithm, {
      values: [42],
      target: 50,
      mode: "any-match",
    })
    expect(singleRes.ok).toBe(true)
    if (!singleRes.ok) return
    let sState = singleRes.trace.initialState
    for (const evt of singleRes.trace.events) {
      sState = applyUniversalEvent(sState, evt)
    }
    cleanup()
    render(<TernarySearchVisualization state={sState} />)
    expect(screen.getByTestId("ts-coincide-badge")).toHaveTextContent(
      /Coinciding midpoints M1 = M2 = \[0\]/,
    )
  })

  it("renders Midpoint/Partition/Complexity explorers, 7-way Comparison, Stepper, Embed & Challenge", () => {
    render(<TernaryMidpointExplorer />)
    expect(screen.getByTestId("ternary-midpoint-explorer")).toBeInTheDocument()

    render(<TernaryPartitionExplorer />)
    expect(screen.getByTestId("ternary-partition-explorer")).toBeInTheDocument()

    render(<TernarySearchComplexityDocsExplorer />)
    expect(
      screen.getByTestId("ternary-complexity-explorer"),
    ).toBeInTheDocument()

    render(<SearchAlgorithmComparison />)
    expect(
      screen.getByRole("columnheader", { name: "Ternary Search" }),
    ).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="ternary-search"
        preset="ascending"
        walkthroughId="ternary-partitioning"
      />,
    )
    expect(
      screen.getByText(/Ternary Search — Guided Semantic Walkthrough/),
    ).toBeInTheDocument()

    render(
      <AlgorithmEmbed
        algorithmId="ternary-search"
        preset="ascending"
        mode="guided"
      />,
    )
    expect(
      screen.getByText(/Ternary Search — Live Interactive Trace/),
    ).toBeInTheDocument()

    render(<TernarySearchChallenge />)
    fireEvent.click(screen.getByRole("button", { name: "3 and 6" }))
    fireEvent.click(
      screen.getByRole("button", { name: "low becomes mid2 + 1" }),
    )
    fireEvent.click(screen.getByRole("button", { name: "Theta(log n)" }))
    fireEvent.click(
      screen.getByRole("button", {
        name: "No, because operation counts and comparison costs differ",
      }),
    )
    fireEvent.click(screen.getByRole("button", { name: "Check answers" }))
    expect(screen.getByText("Score: 4/4")).toBeInTheDocument()
  }, 15_000)
})
