// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  BINARY_SEARCH_CLASSIC_TARGET,
  BINARY_SEARCH_CLASSIC_VALUES,
  binarySearchAlgorithm,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  getAlgorithmPaths,
  getBinarySearchSourceCode,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { AlgorithmStepper } from "@/components/mdx/algorithms/algorithm-stepper"
import { LowerUpperBoundDocsExplorer } from "@/components/mdx/algorithms/search-explorers"
import { BinarySearchChallenge } from "@/features/algorithms/binary-search/components/binary-search-challenge"
import { BinarySearchComplexityExplorer } from "@/features/algorithms/binary-search/components/binary-search-complexity-explorer"
import { BinarySearchVisualization } from "@/features/algorithms/binary-search/components/binary-search-visualization"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(cleanup)

describe("Phase 20.2.02 — Binary Search Web, Docs, Search & UI Integration", () => {
  it("registers binary-search in searching category with canonical routes and mode-specific source", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toEqual([
      "linear-search",
      "binary-search",
      "jump-search",
      "interpolation-search",
      "exponential-search",
      "fibonacci-search",
      "ternary-search",
      "hash-based-search",
    ])

    const paths = getAlgorithmPaths("binary-search", "searching")
    expect(paths.visualizationPath).toBe("/algorithms/searching/binary-search")
    expect(paths.documentationPath).toBe(
      "/docs/algorithms/searching/binary-search",
    )

    expect(
      getBinarySearchSourceCode("standard", "recursive")[1]?.source.includes(
        "recursiveBinarySearch",
      ),
    ).toBe(true)
    expect(
      getBinarySearchSourceCode("lower-bound", "iterative")[1]?.source.includes(
        "while (low < high)",
      ),
    ).toBe(true)
  })

  it("exposes Binary Search commands and boundary aliases in Global Search / Command Center", () => {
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
    for (const id of [
      "cmd:nav:binary-search",
      "cmd:doc:binary-search",
      "cmd:nav:binary-search-first",
      "cmd:nav:binary-search-last",
      "cmd:nav:binary-search-lower-bound",
      "cmd:nav:binary-search-upper-bound",
      "cmd:nav:compare-linear-binary",
    ]) {
      expect(
        items.some((item) => item.id === id),
        id,
      ).toBe(true)
    }
  })

  it("renders BinarySearchVisualization for standard, recursive stack, and half-open upper-bound states", () => {
    const stdRes = generateExecutionTrace(binarySearchAlgorithm, {
      values: [...BINARY_SEARCH_CLASSIC_VALUES],
      target: BINARY_SEARCH_CLASSIC_TARGET,
      mode: "standard",
      implementation: "recursive",
    })
    expect(stdRes.ok).toBe(true)
    if (!stdRes.ok) return

    let state = stdRes.trace.initialState
    for (const evt of stdRes.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    render(<BinarySearchVisualization state={state} />)
    expect(
      screen.getByTestId("binary-search-visualization"),
    ).toBeInTheDocument()
    expect(screen.getByText(/Found at \[6\]/)).toBeInTheDocument()
    expect(screen.getByTestId("binary-search-call-stack")).toBeInTheDocument()

    expect(screen.queryByRole("checkbox")).toBeNull()
    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show indices/ }),
    ).toHaveAttribute("aria-checked", "true")
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show eliminated/ }),
    ).toHaveAttribute("aria-checked", "true")
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Show Binary Search legend and details",
      }),
    )
    expect(screen.getByText("Midpoint (mid)")).toBeInTheDocument()
    expect(screen.getByText("Match / Candidate")).toBeInTheDocument()
    expect(screen.getByText("Eliminated (elim)")).toBeInTheDocument()

    // Upper-bound past end -> exclusive high sentinel and insertion index n
    const ubRes = generateExecutionTrace(binarySearchAlgorithm, {
      values: [3, 7, 12],
      target: 20,
      mode: "upper-bound",
      implementation: "iterative",
    })
    expect(ubRes.ok).toBe(true)
    if (!ubRes.ok) return
    let ubState = ubRes.trace.initialState
    for (const evt of ubRes.trace.events) {
      ubState = applyUniversalEvent(ubState, evt)
    }
    cleanup()
    render(<BinarySearchVisualization state={ubState} />)
    expect(screen.getByTestId("bs-insertion-marker")).toHaveTextContent(
      "Insertion index: [3] (after last element)",
    )
  })

  it("renders Complexity Explorer, Lower/Upper Bound Explorer, Linear Comparison & Challenge", () => {
    render(<BinarySearchComplexityExplorer initialSize={1024} />)
    expect(
      screen.getByTestId("binary-search-complexity-explorer"),
    ).toBeInTheDocument()
    expect(screen.getByText("11 probes")).toBeInTheDocument()

    render(<LowerUpperBoundDocsExplorer />)
    expect(screen.getByTestId("lower-upper-bound-explorer")).toBeInTheDocument()
    expect(screen.queryByText("Half-open [LB, UB)")).toBeNull()
    fireEvent.click(
      screen.getByRole("button", { name: "Explain lower and upper bounds" }),
    )
    expect(
      screen.getByText("Half-open [LB, UB) insertion bounds"),
    ).toBeInTheDocument()
    expect(screen.getByText("4 − 1 = 3")).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: "Target preset" }),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: "Select value 9 at index 5" }),
    )
    expect(screen.getByText("6 − 5 = 1")).toBeInTheDocument()

    render(<SearchAlgorithmComparison />)
    expect(
      screen.getByTestId("search-algorithm-comparison"),
    ).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText("Comparison sorted array"), {
      target: { value: "8, 3, 12" },
    })
    expect(
      screen.getByRole("button", { name: "Sort ascending" }),
    ).toBeInTheDocument()

    render(<BinarySearchChallenge />)
    fireEvent.change(screen.getByLabelText("Max probes for n=1024"), {
      target: { value: "11" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify bound" }))
    expect(
      screen.getByText(/floor\(log2\(1024\)\) \+ 1 = 10 \+ 1 = 11/),
    ).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="binary-search"
        walkthroughId="interval-halving"
      />,
    )
    expect(
      screen.getByText(/Binary Search — Guided Semantic Walkthrough/),
    ).toBeInTheDocument()

    render(<AlgorithmEmbed algorithmId="binary-search" mode="compact" />)
    expect(
      screen.getByText(/Binary Search — Live Interactive Trace/),
    ).toBeInTheDocument()
  })
})
