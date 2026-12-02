// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  getAlgorithmPaths,
  getLinearSearchSourceCode,
  LINEAR_SEARCH_CLASSIC_TARGET,
  LINEAR_SEARCH_CLASSIC_VALUES,
  linearSearchAlgorithm,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { ExecutionTraceTable } from "@/components/mdx/algorithms/execution-trace-table"
import { AlgorithmKnowledgeCheck } from "@/components/mdx/algorithms/knowledge-check"
import {
  DuplicateOccurrenceDocsExplorer,
  SearchPositionExplorer,
} from "@/components/mdx/algorithms/search-explorers"
import { LinearSearchChallenge } from "@/features/algorithms/linear-search/components/linear-search-challenge"
import { LinearSearchComplexityExplorer } from "@/features/algorithms/linear-search/components/linear-search-complexity-explorer"
import { LinearSearchVisualization } from "@/features/algorithms/linear-search/components/linear-search-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

afterEach(cleanup)

describe("Phase 20.2.01 — Linear Search Web, Docs & Search Integration", () => {
  it("registers linear-search in searching category with canonical routes and 3 source modes", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    const searching = registry.listProductionByCategory("searching")
    expect(searching.map((a) => a.id)).toContain("linear-search")

    const paths = getAlgorithmPaths("linear-search", "searching")
    expect(paths.visualizationPath).toBe("/algorithms/searching/linear-search")
    expect(paths.documentationPath).toBe(
      "/docs/algorithms/searching/linear-search",
    )

    expect(
      getLinearSearchSourceCode("first")[1]?.source.includes("return i"),
    ).toBe(true)
    expect(
      getLinearSearchSourceCode("all")[1]?.source.includes("matches.push"),
    ).toBe(true)
  })

  it("exposes Searching and Linear Search aliases and commands in Global Search", () => {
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
    const nav = items.find((item) => item.id === "cmd:nav:linear-search")
    expect(nav).toBeDefined()
    expect(nav?.href).toBe("/algorithms/searching/linear-search")
    expect(nav?.aliases).toEqual(
      expect.arrayContaining([
        "Linear Search",
        "Sequential Search",
        "Linear Scan",
      ]),
    )
    expect(items.some((i) => i.id === "cmd:doc:linear-search")).toBe(true)
    expect(items.some((i) => i.id === "cmd:nav:searching")).toBe(true)
  })

  it("renders LinearSearchVisualization from executed trace state with comparison inspector and result badge", () => {
    const traceRes = generateExecutionTrace(linearSearchAlgorithm, {
      values: [...LINEAR_SEARCH_CLASSIC_VALUES],
      target: LINEAR_SEARCH_CLASSIC_TARGET,
      mode: "first",
    })
    expect(traceRes.ok).toBe(true)
    if (!traceRes.ok) return

    let state = traceRes.trace.initialState
    for (const evt of traceRes.trace.events) {
      state = applyUniversalEvent(state, evt)
    }

    render(<LinearSearchVisualization state={state} />)
    expect(
      screen.getByTestId("linear-search-visualization"),
    ).toBeInTheDocument()
    expect(screen.getByText(/Found at index \[3\]/)).toBeInTheDocument()
  })

  it("renders LinearSearchComplexityExplorer and DuplicateOccurrenceDocsExplorer interactively", () => {
    render(<LinearSearchComplexityExplorer initialSize={10} />)
    expect(
      screen.getByTestId("linear-search-complexity-explorer"),
    ).toBeInTheDocument()
    expect(screen.getByText("10 cmps")).toBeInTheDocument()

    render(<DuplicateOccurrenceDocsExplorer />)
    expect(
      screen.getByTestId("duplicate-occurrence-explorer"),
    ).toBeInTheDocument()
    expect(screen.queryByText("Live comparison")).toBeNull()
    fireEvent.click(
      screen.getByRole("button", {
        name: "Explain duplicate occurrence comparison",
      }),
    )
    expect(
      screen.getByText("Live occurrence mode comparison"),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: "Target preset" }),
    ).toBeInTheDocument()
    expect(screen.getByText("[1, 3, 5]")).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: "Select value 21 at index 4" }),
    )
    expect(screen.getByRole("table")).toHaveTextContent("[4]")
  })

  it("renders SearchPositionExplorer, LinearSearchChallenge, and AlgorithmEmbed for linear-search", () => {
    render(<SearchPositionExplorer />)
    expect(
      screen.getByRole("combobox", { name: "Target position case" }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Target absent/i }))
    expect(screen.getByText(/Not found \(-1\)/)).toBeInTheDocument()

    render(<LinearSearchChallenge />)
    const input = screen.getByLabelText("Absent target comparisons for n=25")
    fireEvent.change(input, { target: { value: "25" } })
    fireEvent.click(screen.getByRole("button", { name: "Check count" }))
    expect(screen.getByText(/Exact match/)).toBeInTheDocument()

    render(<AlgorithmEmbed algorithmId="linear-search" mode="compact" />)
    expect(
      screen.getByText(/Linear Search — Live Interactive Trace/),
    ).toBeInTheDocument()
  })

  it("renders ExecutionTraceTable with dedicated trace-table column wrapping class", () => {
    const { container } = render(
      <ExecutionTraceTable algorithmId="linear-search" />,
    )
    expect(
      screen.getByText(/Linear Search — Key Trace Checkpoints/),
    ).toBeInTheDocument()
    expect(
      container.querySelector(
        ".rabit-algo-matrix-table.rabit-algo-trace-table",
      ),
    ).toBeTruthy()
  })

  it("renders multi-question MDX KnowledgeCheck cards used in searching docs", () => {
    render(
      <AlgorithmKnowledgeCheck
        questions={[
          {
            id: "ls-doc-q1",
            prompt:
              "Which precondition is required before running Linear Search?",
            options: ["Sorted input", "No ordering precondition"],
            correctIndex: 1,
            explanation: "Linear Search checks slots sequentially.",
          },
          {
            id: "ls-doc-q2",
            prompt: "How many comparisons on absent target for n = 5?",
            options: ["1", "5"],
            correctIndex: 1,
            explanation: "All 5 elements must be checked.",
          },
        ]}
      />,
    )

    expect(
      screen.getByText(
        /Which precondition is required before running Linear Search\?/,
      ),
    ).toBeInTheDocument()
    const checkBtn = screen.getByRole("button", { name: "Check answers" })
    expect(checkBtn).toBeDisabled()

    fireEvent.click(
      screen.getByRole("button", { name: "No ordering precondition" }),
    )
    fireEvent.click(screen.getByRole("button", { name: "5" }))
    expect(checkBtn).toBeEnabled()

    fireEvent.click(checkBtn)
    expect(screen.getByText("Score: 2 / 2")).toBeInTheDocument()
    expect(
      screen.getByText("Linear Search checks slots sequentially."),
    ).toBeInTheDocument()
  })
})
