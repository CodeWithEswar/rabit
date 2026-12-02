// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  getAlgorithmPaths,
  JUMP_SEARCH_CLASSIC_TARGET,
  JUMP_SEARCH_CLASSIC_VALUES,
  jumpSearchAlgorithm,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { JumpSearchComplexityDocsExplorer } from "@/components/mdx/algorithms/search-explorers"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { JumpSearchChallenge } from "@/features/algorithms/jump-search/components/jump-search-challenge"
import { JumpSearchVisualization } from "@/features/algorithms/jump-search/components/jump-search-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(cleanup)

describe("Phase 20.2.03 — Jump Search Web, Docs, Search & UI Integration", () => {
  it("registers jump-search in searching category with canonical routes and 7-language source", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    expect(registry.listProductionByCategory("searching").map((a) => a.id)).toContain(
      "jump-search",
    )

    const paths = getAlgorithmPaths("jump-search", "searching")
    expect(paths.visualizationPath).toBe("/algorithms/searching/jump-search")
    expect(paths.documentationPath).toBe("/docs/algorithms/searching/jump-search")
    expect(jumpSearchAlgorithm.sourceCode).toHaveLength(7)
  })

  it("exposes Jump Search commands and aliases in Global Search / Command Center", () => {
    const items = buildCoreCommandItems({
      pathname: "/algorithms",
      authenticated: false,
      hasThemeDraft: false,
      hasPreviewPane: false,
      isDesktop: true,
      library: { saved: [], defaultPresetId: "paper", customThemes: [] } as unknown as ThemeLibrary,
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
    expect(titles).toContain("Open Jump Search")
    expect(titles).toContain("Read Jump Search documentation")
    expect(titles).toContain("Explore jump size (Jump Search)")
  })

  it("renders JumpSearchVisualization, JumpSearchComplexityDocsExplorer, 3-way Comparison, and Challenge", () => {
    const outcome = generateExecutionTrace(jumpSearchAlgorithm, {
      values: [...JUMP_SEARCH_CLASSIC_VALUES],
      target: JUMP_SEARCH_CLASSIC_TARGET,
      strategy: "automatic",
    })
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return

    let state = outcome.trace.initialState
    for (const evt of outcome.trace.events) {
      state = applyUniversalEvent(state, evt)
    }

    render(<JumpSearchVisualization state={state} />)
    expect(screen.getByTestId("jump-search-visualization")).toBeInTheDocument()
    expect(screen.getByText(/Found at \[6\]/)).toBeInTheDocument()

    render(<AlgorithmEmbed algorithmId="jump-search" preset="classic" mode="guided" />)
    render(<JumpSearchComplexityDocsExplorer />)
    expect(screen.getByTestId("jump-search-complexity-explorer")).toBeInTheDocument()

    render(<SearchAlgorithmComparison />)
    expect(screen.getByRole("columnheader", { name: "Jump Search" })).toBeInTheDocument()

    render(<JumpSearchChallenge />)
    fireEvent.click(screen.getByRole("button", { name: "Block 2 — indices [6, 9)" }))
  })
})
