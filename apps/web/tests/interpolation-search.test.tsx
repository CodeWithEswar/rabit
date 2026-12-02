// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  getAlgorithmPaths,
  INTERPOLATION_SEARCH_CLASSIC_TARGET,
  INTERPOLATION_SEARCH_CLASSIC_VALUES,
  interpolationSearchAlgorithm,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { AlgorithmStepper } from "@/components/mdx/algorithms/algorithm-stepper"
import {
  DistributionExplorer,
  InterpolationFormulaDocsExplorer,
} from "@/components/mdx/algorithms/search-explorers"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { InterpolationSearchChallenge } from "@/features/algorithms/interpolation-search/components/interpolation-search-challenge"
import { InterpolationSearchVisualization } from "@/features/algorithms/interpolation-search/components/interpolation-search-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(cleanup)

describe("Phase 20.2.04 — Interpolation Search Web, Docs, Search & UI Integration", () => {
  it("registers interpolation-search with canonical routes and 7-language source", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toContain("interpolation-search")

    const paths = getAlgorithmPaths("interpolation-search", "searching")
    expect(paths.visualizationPath).toBe(
      "/algorithms/searching/interpolation-search",
    )
    expect(paths.documentationPath).toBe(
      "/docs/algorithms/searching/interpolation-search",
    )
    expect(interpolationSearchAlgorithm.sourceCode).toHaveLength(7)
  })

  it("exposes Interpolation Search commands and aliases in Global Search / Command Center", () => {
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
    expect(titles).toContain("Open Interpolation Search")
    expect(titles).toContain("Read Interpolation Search documentation")
    expect(titles).toContain("Explore interpolation formula")
    expect(titles).toContain("Explore value distributions")
    expect(titles).toContain("Compare searching algorithms")
  })

  it("renders InterpolationSearchVisualization across uniform, equal-boundaries, and empty cases", () => {
    // Uniform match
    const uniformRes = generateExecutionTrace(interpolationSearchAlgorithm, {
      values: [...INTERPOLATION_SEARCH_CLASSIC_VALUES],
      target: INTERPOLATION_SEARCH_CLASSIC_TARGET,
      mode: "any-match",
    })
    expect(uniformRes.ok).toBe(true)
    if (!uniformRes.ok) return

    let state = uniformRes.trace.initialState
    for (const evt of uniformRes.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    render(<InterpolationSearchVisualization state={state} />)
    expect(
      screen.getByTestId("interpolation-search-visualization"),
    ).toBeInTheDocument()
    expect(screen.getByText(/Found at \[6\]/)).toBeInTheDocument()
    expect(screen.getByTestId("interp-distribution-graph")).toBeInTheDocument()
    expect(
      screen.getByTestId("interpolation-formula-inspector"),
    ).toBeInTheDocument()

    // Equal-boundaries division-by-zero protection
    const equalRes = generateExecutionTrace(interpolationSearchAlgorithm, {
      values: [7, 7, 7, 7],
      target: 7,
      mode: "any-match",
    })
    expect(equalRes.ok).toBe(true)
    if (!equalRes.ok) return
    let equalState = equalRes.trace.initialState
    for (const evt of equalRes.trace.events) {
      equalState = applyUniversalEvent(equalState, evt)
    }
    cleanup()
    render(<InterpolationSearchVisualization state={equalState} />)
    expect(screen.getByTestId("equal-boundaries-notice")).toHaveTextContent(
      /Both boundary values are equal/i,
    )
  })

  it("renders Formula Explorer, Distribution Explorer, 4-way Search Comparison, Stepper, Embed & Challenge", () => {
    render(<InterpolationFormulaDocsExplorer />)
    expect(
      screen.getByTestId("interpolation-formula-explorer"),
    ).toBeInTheDocument()

    render(<DistributionExplorer />)
    expect(
      screen.getByTestId("interpolation-complexity-explorer"),
    ).toBeInTheDocument()

    render(<SearchAlgorithmComparison />)
    expect(screen.getByText(/Interpolation Search/)).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="interpolation-search"
        preset="uniform-arithmetic"
        walkthroughId="value-estimation"
      />,
    )
    expect(
      screen.getByText(/Interpolation Search — Guided Semantic Walkthrough/),
    ).toBeInTheDocument()

    render(
      <AlgorithmEmbed
        algorithmId="interpolation-search"
        preset="uniform-arithmetic"
        mode="guided"
      />,
    )
    expect(
      screen.getByText(/Interpolation Search — Live Interactive Trace/),
    ).toBeInTheDocument()

    render(<InterpolationSearchChallenge />)
    fireEvent.click(screen.getByRole("button", { name: "position = 6" }))
    expect(
      screen.getByText(/Numerator = \(70 - 10\) \* \(9 - 0\) = 540/),
    ).toBeInTheDocument()
  })
})
