// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  EXPONENTIAL_SEARCH_CLASSIC_TARGET,
  EXPONENTIAL_SEARCH_CLASSIC_VALUES,
  exponentialSearchAlgorithm,
  generateExecutionTrace,
  getAlgorithmPaths,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { AlgorithmStepper } from "@/components/mdx/algorithms/algorithm-stepper"
import {
  CandidateRangeExplorer,
  ExpansionSequenceExplorer,
} from "@/components/mdx/algorithms/search-explorers"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { ExponentialSearchChallenge } from "@/features/algorithms/exponential-search/components/exponential-search-challenge"
import { ExponentialSearchVisualization } from "@/features/algorithms/exponential-search/components/exponential-search-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(cleanup)

describe("Phase 20.2.05 — Exponential Search Web, Docs, Search & UI Integration", () => {
  it("registers exponential-search with canonical routes and 7-language source", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toContain("exponential-search")

    const paths = getAlgorithmPaths("exponential-search", "searching")
    expect(paths.visualizationPath).toBe(
      "/algorithms/searching/exponential-search",
    )
    expect(paths.documentationPath).toBe(
      "/docs/algorithms/searching/exponential-search",
    )
    expect(exponentialSearchAlgorithm.sourceCode).toHaveLength(7)
  })

  it("exposes Exponential Search commands and aliases in Global Search / Command Center", () => {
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
    expect(titles).toContain("Open Exponential Search")
    expect(titles).toContain("Read Exponential Search documentation")
    expect(titles).toContain("Explore exponential growth")
    expect(titles).toContain("Compare searching algorithms")
  })

  it("renders ExponentialSearchVisualization with doubling sequence, out-of-bounds clamp, and ViewOptions", () => {
    const res = generateExecutionTrace(exponentialSearchAlgorithm, {
      values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      target: EXPONENTIAL_SEARCH_CLASSIC_TARGET,
      mode: "any-match",
    })
    expect(res.ok).toBe(true)
    if (!res.ok) return

    let state = res.trace.initialState
    for (const evt of res.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    render(<ExponentialSearchVisualization state={state} />)
    expect(
      screen.getByTestId("exponential-search-visualization"),
    ).toBeInTheDocument()
    expect(screen.getByText(/Found at \[6\]/)).toBeInTheDocument()
    expect(screen.getByTestId("exp-doubling-inspector")).toBeInTheDocument()

    // Ensure no permanent checkbox groups outside View Options
    expect(screen.queryByRole("checkbox")).toBeNull()
    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show expansion paths/ }),
    ).toHaveAttribute("aria-checked", "true")
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    // Out-of-bounds stop (target 100 on n=10)
    const oobRes = generateExecutionTrace(exponentialSearchAlgorithm, {
      values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      target: 100,
      mode: "any-match",
    })
    expect(oobRes.ok).toBe(true)
    if (!oobRes.ok) return
    let oobState = oobRes.trace.initialState
    for (const evt of oobRes.trace.events) {
      oobState = applyUniversalEvent(oobState, evt)
    }
    cleanup()
    render(<ExponentialSearchVisualization state={oobState} />)
    expect(screen.getByTestId("exp-oob-banner")).toHaveTextContent(
      /Stopped at bound 16/,
    )
  })

  it("renders ExpansionSequenceExplorer, CandidateRangeExplorer, 5-way Comparison, Stepper, Embed & Challenge", () => {
    render(<ExpansionSequenceExplorer />)
    expect(
      screen.getByTestId("exponential-complexity-explorer"),
    ).toBeInTheDocument()

    render(<CandidateRangeExplorer />)

    render(<SearchAlgorithmComparison />)
    expect(screen.getByText(/Exponential Search/)).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="exponential-search"
        preset="ascending"
        walkthroughId="range-discovery"
      />,
    )
    expect(
      screen.getByText(/Exponential Search — Guided Semantic Walkthrough/),
    ).toBeInTheDocument()

    render(
      <AlgorithmEmbed
        algorithmId="exponential-search"
        preset="ascending"
        mode="guided"
      />,
    )
    expect(
      screen.getByText(/Exponential Search — Live Interactive Trace/),
    ).toBeInTheDocument()

    render(<ExponentialSearchChallenge />)
    fireEvent.click(screen.getByRole("button", { name: "[5, 8] (width 4)" }))
    expect(
      screen.getByText(/Index floor\(8 \/ 2\) = 4 already tested/),
    ).toBeInTheDocument()
  })
})
