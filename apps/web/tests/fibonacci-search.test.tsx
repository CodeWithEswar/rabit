// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  FIBONACCI_SEARCH_CLASSIC_TARGET,
  FIBONACCI_SEARCH_CLASSIC_VALUES,
  fibonacciSearchAlgorithm,
  generateExecutionTrace,
  getAlgorithmPaths,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { AlgorithmStepper } from "@/components/mdx/algorithms/algorithm-stepper"
import {
  FibonacciPartitionExplorer,
  FibonacciProbeExplorer,
  FibonacciSearchComplexityDocsExplorer,
  FibonacciSequenceExplorer,
} from "@/components/mdx/algorithms/search-explorers"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { FibonacciSearchChallenge } from "@/features/algorithms/fibonacci-search/components/fibonacci-search-challenge"
import { FibonacciSearchVisualization } from "@/features/algorithms/fibonacci-search/components/fibonacci-search-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(cleanup)

describe("Phase 20.2.06 — Fibonacci Search Web, Docs, Search & UI Integration", () => {
  it("registers fibonacci-search with canonical routes and 7-language source", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toContain("fibonacci-search")

    const paths = getAlgorithmPaths("fibonacci-search", "searching")
    expect(paths.visualizationPath).toBe(
      "/algorithms/searching/fibonacci-search",
    )
    expect(paths.documentationPath).toBe(
      "/docs/algorithms/searching/fibonacci-search",
    )
    expect(fibonacciSearchAlgorithm.sourceCode).toHaveLength(7)
  })

  it("exposes Fibonacci Search commands and aliases in Global Search / Command Center", () => {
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
    expect(titles).toContain("Open Fibonacci Search")
    expect(titles).toContain("Read Fibonacci Search documentation")
    expect(titles).toContain("Explore Fibonacci sequence & partitioning")
    expect(titles).toContain("Compare searching algorithms")
  })

  it("renders FibonacciSearchVisualization with offset = -1, clamped probes, and ViewOptions", () => {
    const res = generateExecutionTrace(fibonacciSearchAlgorithm, {
      values: [...FIBONACCI_SEARCH_CLASSIC_VALUES],
      target: FIBONACCI_SEARCH_CLASSIC_TARGET,
      mode: "any-match",
    })
    expect(res.ok).toBe(true)
    if (!res.ok) return

    let state = res.trace.initialState
    const initialRender = render(<FibonacciSearchVisualization state={state} />)
    expect(
      screen.getByTestId("fibonacci-search-visualization"),
    ).toBeInTheDocument()
    expect(screen.getByText(/Offset:/)).toBeInTheDocument()
    initialRender.unmount()

    for (const evt of res.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    render(<FibonacciSearchVisualization state={state} />)
    expect(screen.getByText(/Found at \[6\]/)).toBeInTheDocument()
    expect(screen.getByTestId("fib-sequence-strip")).toBeInTheDocument()
    expect(screen.getByTestId("fib-partition-inspector")).toBeInTheDocument()

    // Ensure no permanent checkbox groups outside View Options
    expect(screen.queryByRole("checkbox")).toBeNull()
    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    expect(
      screen.getByRole("menuitemcheckbox", {
        name: /Show Fibonacci sequence/,
      }),
    ).toHaveAttribute("aria-checked", "true")
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })
  })

  it("renders Sequence/Partition/Probe/Complexity explorers, 6-way Comparison, Stepper, Embed & Challenge", () => {
    render(<FibonacciSequenceExplorer />)
    expect(
      screen.getByTestId("fibonacci-sequence-explorer"),
    ).toBeInTheDocument()

    render(<FibonacciPartitionExplorer />)
    expect(
      screen.getByTestId("fibonacci-partition-explorer"),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Reduce right" }))
    expect(screen.getByText("Right")).toBeInTheDocument()

    render(<FibonacciProbeExplorer />)
    expect(screen.getByTestId("fibonacci-probe-explorer")).toBeInTheDocument()

    render(<FibonacciSearchComplexityDocsExplorer />)
    expect(
      screen.getByTestId("fibonacci-complexity-explorer"),
    ).toBeInTheDocument()

    render(<SearchAlgorithmComparison />)
    expect(
      screen.getByRole("columnheader", { name: "Fibonacci Search" }),
    ).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="fibonacci-search"
        preset="ascending"
        walkthroughId="fibonacci-partitioning"
      />,
    )
    expect(
      screen.getByText(/Fibonacci Search — Guided Semantic Walkthrough/),
    ).toBeInTheDocument()

    render(
      <AlgorithmEmbed
        algorithmId="fibonacci-search"
        preset="ascending"
        mode="guided"
      />,
    )
    expect(
      screen.getByText(/Fibonacci Search — Live Interactive Trace/),
    ).toBeInTheDocument()

    render(<FibonacciSearchChallenge />)
    fireEvent.click(screen.getByRole("button", { name: "13" }))
    fireEvent.click(screen.getByRole("button", { name: "4" }))
    fireEvent.click(
      screen.getByRole("button", { name: "It remains unchanged" }),
    )
    fireEvent.click(screen.getByRole("button", { name: "Theta(log n)" }))
    fireEvent.click(screen.getByRole("button", { name: "Check answers" }))
    expect(screen.getByText("Score: 4/4")).toBeInTheDocument()
  }, 15_000)
})
