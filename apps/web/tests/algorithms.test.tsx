// @vitest-environment jsdom
import {
  applyUniversalEvent,
  bubbleSortAlgorithm,
  bucketSortAlgorithm,
  cocktailShakerSortAlgorithm,
  combSortAlgorithm,
  countingSortAlgorithm,
  createDefaultAlgorithmRegistry,
  createInitialArrayState,
  generateExecutionTrace,
  heapSortAlgorithm,
  insertionSortAlgorithm,
  mergeSortAlgorithm,
  quickSortAlgorithm,
  radixSortAlgorithm,
  selectionSortAlgorithm,
  shellSortAlgorithm,
} from "@rabit/algorithm-engine"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MetricsCards } from "@/features/algorithms/components/metrics-cards"
import { PlaybackControls } from "@/features/algorithms/components/playback-controls"
import { SourceCodePanel } from "@/features/algorithms/components/source-code-panel"
import { VisualizationCanvas } from "@/features/algorithms/components/visualization-canvas"
import { ArrayBarRenderer } from "@/features/algorithms/components/renderers/array-bar-renderer"
import { ArrayCellRenderer } from "@/features/algorithms/components/renderers/array-cell-renderer"
import { CandidateHistoryRenderer } from "@/features/algorithms/components/renderers/candidate-history-renderer"
import { PassMatrixRenderer } from "@/features/algorithms/components/renderers/pass-matrix-renderer"
import { PassIndicator } from "@/features/algorithms/bubble-sort/components/pass-indicator"
import { InsertionHistoryRenderer } from "@/features/algorithms/insertion-sort/components/insertion-history"
import { InsertionSortChallenge } from "@/features/algorithms/insertion-sort/components/insertion-sort-challenge"
import { InsertionProgressPanel } from "@/features/algorithms/insertion-sort/components/shift-indicator"
import { LevelOverviewRenderer } from "@/features/algorithms/merge-sort/components/level-overview"
import { MergeStatusPanel } from "@/features/algorithms/merge-sort/components/memory-inspector"
import { MergeSortChallenge } from "@/features/algorithms/merge-sort/components/merge-sort-challenge"
import { MergeWorkspaceRenderer } from "@/features/algorithms/merge-sort/components/merge-workspace"
import { CallStackRenderer } from "@/features/algorithms/merge-sort/components/recursion-stack"
import { RecursionTreeRenderer } from "@/features/algorithms/merge-sort/components/recursion-tree"
import { PartitionRegionsRenderer } from "@/features/algorithms/quick-sort/components/partition-canvas"
import { QuickSortStatusPanel } from "@/features/algorithms/quick-sort/components/partition-summary"
import { PivotStrategyComparison } from "@/features/algorithms/quick-sort/components/pivot-strategy-comparison"
import { QuickSortChallenge } from "@/features/algorithms/quick-sort/components/quick-sort-challenge"
import { HeapCanvas } from "@/features/algorithms/heap-sort/components/heap-canvas"
import { HeapComplexityExplorer } from "@/features/algorithms/heap-sort/components/heap-complexity-explorer"
import { HeapMemoryRenderer, HeapPropertyInspector, HeapStatusPanel } from "@/features/algorithms/heap-sort/components/heap-inspectors"
import { HeapSortChallenge } from "@/features/algorithms/heap-sort/components/heap-sort-challenge"
import { CountingComplexityExplorer } from "@/features/algorithms/counting-sort/components/counting-complexity-explorer"
import { CountingMemoryRenderer, CountingStatusPanel } from "@/features/algorithms/counting-sort/components/counting-inspectors"
import { CountingPipelineCanvas } from "@/features/algorithms/counting-sort/components/counting-pipeline-canvas"
import { CountingSortChallenge } from "@/features/algorithms/counting-sort/components/counting-sort-challenge"
import { RadixComplexityExplorer } from "@/features/algorithms/radix-sort/components/radix-complexity-explorer"
import { RadixMemoryRenderer, RadixStatusPanel } from "@/features/algorithms/radix-sort/components/radix-inspectors"
import { RadixPipelineCanvas } from "@/features/algorithms/radix-sort/components/radix-pipeline-canvas"
import { RadixSortChallenge } from "@/features/algorithms/radix-sort/components/radix-sort-challenge"
import { BucketMemoryRenderer, BucketStatusPanel } from "@/features/algorithms/bucket-sort/components/bucket-inspectors"
import { BucketPipelineCanvas } from "@/features/algorithms/bucket-sort/components/bucket-pipeline-canvas"
import { BucketSortChallenge } from "@/features/algorithms/bucket-sort/components/bucket-sort-challenge"
import { BucketDistributionExplorer } from "@/features/algorithms/bucket-sort/components/distribution-explorer"
import { CrossAlgorithmComparison } from "@/features/algorithms/selection-sort/components/cross-algorithm-comparison"
import { MinimumCandidatePanel } from "@/features/algorithms/selection-sort/components/minimum-candidate-panel"
import { GapSequenceComparisonPanel } from "@/features/algorithms/shell-sort/components/gap-sequence-comparison"
import { ShellComplexityExplorer } from "@/features/algorithms/shell-sort/components/shell-complexity-explorer"
import { ShellSortChallenge } from "@/features/algorithms/shell-sort/components/shell-sort-challenge"
import {
  ShellMemoryRenderer,
  ShellSortVisualization,
  ShellStatusPanel,
} from "@/features/algorithms/shell-sort/components/shell-sort-visualization"
import { CocktailSortChallenge } from "@/features/algorithms/cocktail-shaker-sort/components/cocktail-challenge"
import { CocktailComplexityExplorer } from "@/features/algorithms/cocktail-shaker-sort/components/cocktail-complexity-explorer"
import {
  CocktailMemoryRenderer,
  CocktailSortVisualization,
  CocktailStatusPanel,
} from "@/features/algorithms/cocktail-shaker-sort/components/cocktail-visualization"
import { TurtleDemonstrationPanel } from "@/features/algorithms/cocktail-shaker-sort/components/turtle-demonstration"
import { CombSortChallenge } from "@/features/algorithms/comb-sort/components/comb-challenge"
import { CombComplexityExplorer } from "@/features/algorithms/comb-sort/components/comb-complexity-explorer"
import {
  CombMemoryRenderer,
  CombSortVisualization,
  CombStatusPanel,
} from "@/features/algorithms/comb-sort/components/comb-visualization"
import { ShrinkFactorComparisonPanel } from "@/features/algorithms/comb-sort/components/shrink-factor-comparison"

vi.mock("next/navigation", () => ({
  usePathname: () => "/algorithms/sorting/bubble-sort",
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
})

function openComparisonTotals(container: HTMLElement) {
  const comparison = within(container)
  fireEvent.click(
    comparison.getByRole("button", { name: "Run totals and trade-offs" }),
  )
  return within(
    comparison.getByRole("region", {
      name: "Operation totals for the selected algorithms",
    }),
  )
}

describe("Phase 20.0 & 20.1.01 Algorithm Renderers & Bubble Sort Components", () => {
  it("renders the committed array for Radix, Counting, and Bucket Sort", () => {
    const radixSample = [170, 45, 75, 90, 802, 24, 2, 66]
    const cases = [
      { algorithm: radixSortAlgorithm, values: radixSample },
      { algorithm: countingSortAlgorithm, values: [4, -2, 2, 4, 0, 1] },
      { algorithm: bucketSortAlgorithm, values: radixSample },
    ]
    for (const { algorithm, values } of cases) {
      const sorted = [...values].sort((a, b) => a - b)
      const outcome = generateExecutionTrace(algorithm, { values })
      expect(outcome.ok, algorithm.id).toBe(true)
      if (!outcome.ok) continue

      const { container, unmount } = render(
        <ArrayCellRenderer compact state={outcome.trace.finalState} />,
      )
      const cells = within(container).getAllByRole("listitem")
      expect(cells.map((cell) => cell.getAttribute("aria-label"))).toEqual(
        sorted.map((value, index) => `Index ${index}, value ${value}, settled`),
      )
      unmount()
    }
  })

  it("renders ArrayBarRenderer cleanly with negative, zero, and duplicate values using stable IDs", () => {
    const initial = createInitialArrayState([-24, 0, 42, 42, -5])
    render(<ArrayBarRenderer state={initial} />)

    expect(
      screen.getByRole("img", { name: /Array bar chart with 5 items/i }),
    ).toBeTruthy()
    expect(screen.getByText(/-24 #0/)).toBeTruthy()
    expect(screen.getByText(/0 #1/)).toBeTruthy()
    expect(screen.getAllByText(/42 #\d/)).toHaveLength(2)
  })

  it("renders ArrayCellRenderer with comparison connector and pointer labels cleanly", () => {
    const out = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [5, 1, 4, 2, 8] },
      { variant: "optimized" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    let state = out.trace.initialState
    for (const evt of out.trace.events) {
      state = applyUniversalEvent(state, evt)
      if (evt.type === "comparison.resolved") break
    }

    render(<ArrayCellRenderer state={state} />)
    expect(
      screen.getByRole("list", { name: /Array memory cells/i }),
    ).toBeTruthy()
    expect(screen.getByTestId("comparison-pill").textContent).toContain(
      "Swap required",
    )
  })

  it("renders PassMatrixRenderer and PassIndicator early-exit summary from canonical Bubble Sort events", () => {
    const out = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [5, 1, 4, 2, 8] },
      { variant: "optimized" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const finalState = out.trace.finalState
    const onSeek = vi.fn()
    render(<PassMatrixRenderer state={finalState} onSeekStep={onSeek} />)
    expect(
      screen.getByRole("region", { name: /Pass completion matrix/i }),
    ).toBeTruthy()
    expect(screen.getByText("Pass 1")).toBeTruthy()
    expect(screen.getByText("Pass 3")).toBeTruthy()

    render(
      <PassIndicator state={finalState} initialValues={[5, 1, 4, 2, 8]} />,
    )
    expect(screen.getByTestId("early-exit-banner").textContent).toContain(
      "No swaps were required in pass 3",
    )
  })

  it("registers bubble-sort, selection-sort, and insertion-sort in production registry and renders declared metrics accurately", () => {
    const prodRegistry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      prodRegistry.listProductionByCategory("sorting").map((a) => a.id),
    ).toEqual([
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
      "heap-sort",
      "counting-sort",
      "radix-sort",
      "bucket-sort",
      "shell-sort",
      "cocktail-shaker-sort",
      "comb-sort",
    ])

    const initial = createInitialArrayState([10, 20, 30])
    initial.metrics.comparisons = 9
    initial.metrics.swaps = 4

    render(
      <MetricsCards
        metricKeys={["comparisons", "swaps"]}
        metrics={initial.metrics}
      />,
    )
    expect(screen.getByTestId("metric-comparisons").textContent).toBe("9")
    expect(screen.getByTestId("metric-swaps").textContent).toBe("4")
  })

  it("renders Selection Sort sorted prefix, long-distance swap arc, CandidateHistoryRenderer, and MinimumCandidatePanel", () => {
    const out = generateExecutionTrace(selectionSortAlgorithm, {
      values: [64, 25, 12, 22, 11],
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    // Step right to first long-distance swap (0 <-> 4)
    let stateAtSwap = out.trace.initialState
    for (const evt of out.trace.events) {
      stateAtSwap = applyUniversalEvent(stateAtSwap, evt)
      if (evt.type === "element.swap") break
    }

    const { unmount } = render(<ArrayBarRenderer state={stateAtSwap} />)
    expect(screen.getByTestId("swap-path-overlay")).toBeTruthy()
    unmount()

    render(
      <>
        <CandidateHistoryRenderer state={out.trace.finalState} />
        <MinimumCandidatePanel state={out.trace.finalState} />
      </>,
    )
    expect(
      screen.getByRole("region", { name: /Minimum candidate history timeline/i }),
    ).toBeTruthy()
    expect(screen.getByTestId("selection-completion-banner").textContent).toContain(
      "Completed 10 comparisons, 3 swaps",
    )
  })

  it("mounts VisualizationCanvas full-window mode into document.body portal with body scroll lock and fullscreenControls", () => {
    function Harness() {
      const [viewport, setViewport] = useState({
        zoom: 1,
        panX: 0,
        panY: 0,
        fullscreen: false,
      })
      return (
        <VisualizationCanvas
          title="Selection Sort"
          rendererLabel="Array bars"
          stepLabel="Step 0 / 12"
          speed={1}
          reducedMotion
          viewport={viewport}
          onChangeViewport={setViewport}
          onToggleFullscreen={() =>
            setViewport((v) => ({ ...v, fullscreen: !v.fullscreen }))
          }
          textualSummary="64, 25"
          fullscreenControls={<button type="button">Play</button>}
        >
          <div>Canvas body</div>
        </VisualizationCanvas>
      )
    }

    const { container } = render(<Harness />)
    fireEvent.click(screen.getByRole("button", { name: "Enter visualization fullscreen" }))

    const dialog = screen.getByRole("dialog", { name: "Selection Sort visualization canvas" })
    expect(dialog.parentElement).toBe(document.body)
    expect(dialog.getAttribute("data-fullscreen")).toBe("true")
    expect(document.body.style.overflow).toBe("hidden")
    expect(screen.getByRole("button", { name: "Play" })).toBeTruthy()
    expect(container.querySelector("[data-fullscreen='true']")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Exit visualization fullscreen" }))
    expect(document.body.style.overflow).toBe("")
  })

  it("renders SourceCodePanel mobile code options menu and mounts fullscreen portal with Escape handling", () => {
    const { container } = render(
      <SourceCodePanel
        definitions={selectionSortAlgorithm.sourceCode}
        selectedLanguage="pseudocode"
        onChangeLanguage={vi.fn()}
      />,
    )

    expect(screen.getByRole("button", { name: "Code options" })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Fullscreen source code" }))

    const dialog = screen.getByRole("dialog", { name: "Synchronized source code" })
    expect(dialog.parentElement).toBe(document.body)
    expect(dialog.getAttribute("data-fullscreen")).toBe("true")
    expect(document.body.style.overflow).toBe("hidden")
    expect(container.querySelector("[data-fullscreen='true']")).toBeNull()

    fireEvent.keyDown(window, { key: "Escape" })
    expect(document.body.style.overflow).toBe("")
  })

  it("deduplicates closely spaced timeline markers cleanly in PlaybackControls", () => {
    const out = generateExecutionTrace(selectionSortAlgorithm, {
      values: [64, 25, 12, 22, 11, 45, 7, 30],
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const onSeek = vi.fn()
    render(
      <PlaybackControls
        status="paused"
        currentStep={0}
        totalSteps={out.trace.events.length}
        speed={1}
        pauseAtCheckpoints={false}
        supportsReverse={true}
        checkpoints={out.trace.checkpoints}
        events={out.trace.events}
        onPlayPause={vi.fn()}
        onRestart={vi.fn()}
        onStepBackward={vi.fn()}
        onStepForward={vi.fn()}
        onJumpToStart={vi.fn()}
        onJumpToEnd={vi.fn()}
        onJumpCheckpoint={vi.fn()}
        onSeek={onSeek}
        onChangeSpeed={vi.fn()}
        onTogglePauseAtCheckpoints={vi.fn()}
      />,
    )

    const markerRegion = screen.getByLabelText("Semantic timeline markers")
    const dots = Array.from(markerRegion.querySelectorAll<HTMLButtonElement>("button.rabit-timeline-dot"))
    expect(dots.length).toBeGreaterThanOrEqual(5)

    const pcts = dots.map((dot) => parseFloat(dot.style.left))
    for (let i = 1; i < pcts.length; i++) {
      expect(pcts[i]! - pcts[i - 1]!).toBeGreaterThanOrEqual(2.59)
    }

    fireEvent.click(dots[0]!)
    expect(onSeek).toHaveBeenCalledTimes(1)
  })

  it("renders Insertion Sort FloatingKey, EmptySlot, InsertionHistoryRenderer, PassMatrixRenderer, and InsertionProgressPanel cleanly", () => {
    const out = generateExecutionTrace(insertionSortAlgorithm, {
      values: [5, 2, 4, 6, 1, 3],
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    // Step right to first key extraction
    let stateAtExtract = out.trace.initialState
    for (const evt of out.trace.events) {
      stateAtExtract = applyUniversalEvent(stateAtExtract, evt)
      if (evt.type === "key.extracted") break
    }

    const { unmount } = render(<ArrayCellRenderer state={stateAtExtract} />)
    expect(screen.getByTestId("floating-key-card").textContent).toContain("2")
    expect(screen.getByTestId("insertion-empty-slot")).toBeTruthy()
    unmount()

    const { unmount: unmountBars } = render(<ArrayBarRenderer state={stateAtExtract} />)
    expect(screen.getByTestId("floating-key-card")).toBeTruthy()
    expect(screen.getByTestId("insertion-empty-slot-bar")).toBeTruthy()
    unmountBars()

    const onSeek = vi.fn()
    render(
      <>
        <InsertionHistoryRenderer state={out.trace.finalState} onSeekStep={onSeek} />
        <PassMatrixRenderer state={out.trace.finalState} onSeekStep={onSeek} />
        <InsertionProgressPanel
          state={out.trace.finalState}
          initialValues={[5, 2, 4, 6, 1, 3]}
          onSeekStep={onSeek}
        />
      </>,
    )

    expect(screen.getByRole("region", { name: /Insertion history timeline/i })).toBeTruthy()
    expect(screen.getByTestId("insertion-completion-banner").textContent).toContain(
      "12 comparisons, 9 shifts (= 9 initial inversions), 5 insertions, and 14 total writes",
    )

    fireEvent.click(screen.getByRole("button", { name: /Playing-card hand/i }))
    expect(screen.getByRole("region", { name: /Playing-card insertion analogy/i })).toBeTruthy()
  })

  it("compares Bubble Sort, Selection Sort, and Insertion Sort using identical Section 04 nearly-sorted input", () => {
    const input = [1, 2, 3, 4, 5, 7, 6, 8, 9, 10, 11, 12]
    const { container } = render(
      <>
        <CrossAlgorithmComparison
          values={input}
          defaultLeftAlgorithm="insertion-sort"
          defaultRightAlgorithm="bubble-optimized"
        />
        <InsertionSortChallenge />
      </>,
    )

    const totals = openComparisonTotals(container)
    expect(totals.getByRole("columnheader", { name: "Insertion Sort" })).toBeTruthy()
    expect(totals.getByRole("columnheader", { name: "Optimized Bubble Sort" })).toBeTruthy()
    expect(totals.getByRole("row", { name: "Comparisons 12 21" })).toBeTruthy()
    expect(totals.getByRole("row", { name: "Main writes 12 2" })).toBeTruthy()

    // Verify Pass 2 prediction challenge validation against canonical trace
    fireEvent.change(screen.getByLabelText("Pass 2 shift count guess"), {
      target: { value: "1" },
    })
    fireEvent.change(screen.getByLabelText("Pass 2 predicted slot 1"), {
      target: { value: "4" },
    })
    fireEvent.change(screen.getByLabelText("Pass 2 predicted slot 2"), {
      target: { value: "5" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify prediction" }))
    expect(screen.getByText(/Exact match! Only 5 \(> 4\) shifts right/i)).toBeTruthy()
  })

  it("renders Merge Sort RecursionTreeRenderer, MergeWorkspaceRenderer, CallStackRenderer, LevelOverviewRenderer, and MergeStatusPanel accurately", () => {
    const out = generateExecutionTrace(mergeSortAlgorithm, {
      values: [38, 27, 43, 3, 9, 82, 10, 15],
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    // Step to first element.selected event inside an active merge
    let stateDuringMerge = out.trace.initialState
    for (const evt of out.trace.events) {
      stateDuringMerge = applyUniversalEvent(stateDuringMerge, evt)
      if (evt.type === "element.selected") break
    }

    const onSeek = vi.fn()
    const { unmount } = render(
      <>
        <RecursionTreeRenderer state={stateDuringMerge} />
        <MergeWorkspaceRenderer state={stateDuringMerge} />
        <CallStackRenderer state={stateDuringMerge} />
      </>,
    )

    expect(screen.getByRole("img", { name: /Merge Sort recursion tree with/i })).toBeTruthy()
    expect(screen.getByRole("region", { name: /Active merge workspace for range/i })).toBeTruthy()
    expect(screen.getByRole("region", { name: /Live call stack frames/i })).toBeTruthy()
    unmount()

    render(
      <>
        <LevelOverviewRenderer state={out.trace.finalState} onSeekStep={onSeek} />
        <MergeStatusPanel
          state={out.trace.finalState}
          initialValues={[38, 27, 43, 3, 9, 82, 10, 15]}
        />
      </>,
    )

    expect(screen.getByRole("region", { name: /Merge Sort level-by-level overview/i })).toBeTruthy()
    expect(screen.getByTestId("merge-completion-banner").textContent).toContain(
      "17 comparisons, 24 main-array writes, 24 aux-buffer writes, 7 merges",
    )
  })

  it("compares Merge Sort vs Insertion Sort and validates Merge Sort midpoint & tie stability challenges", () => {
    const input = [38, 27, 43, 3, 9, 82, 10, 15]
    const insOut = generateExecutionTrace(insertionSortAlgorithm, { values: input })
    expect(insOut.ok).toBe(true)
    if (!insOut.ok) return

    const { container } = render(
      <>
        <CrossAlgorithmComparison
          values={input}
          defaultLeftAlgorithm="merge-sort"
          defaultRightAlgorithm="insertion-sort"
        />
        <MergeSortChallenge />
      </>,
    )

    const totals = openComparisonTotals(container)
    expect(totals.getByRole("row", {
      name: `Comparisons 17 ${insOut.trace.finalMetrics.comparisons}`,
    })).toBeTruthy()
    expect(totals.getByRole("row", {
      name: `Main writes 24 ${insOut.trace.finalMetrics.writes}`,
    })).toBeTruthy()
    expect(totals.getByRole("row", { name: "Aux writes 24 0" })).toBeTruthy()

    // Half-open [2, 9) -> mid = 5
    fireEvent.change(screen.getByLabelText("Midpoint value guess"), {
      target: { value: "5" },
    })
    fireEvent.change(screen.getByLabelText("Left child hi bound"), {
      target: { value: "5" },
    })
    fireEvent.change(screen.getByLabelText("Right child lo bound"), {
      target: { value: "5" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify split" }))
    expect(screen.getByText(/Exact match! mid = 2 \+ floor\(7 \/ 2\) = 5/i)).toBeTruthy()
  })

  it("renders Quick Sort PartitionRegionsRenderer, RecursionTreeRenderer, CallStackRenderer, and QuickSortStatusPanel accurately", () => {
    const out = generateExecutionTrace(
      quickSortAlgorithm,
      { values: [42, 17, 68, 9, 35, 81, 23, 56] },
      { variant: "median-of-three" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    let stateAtCompare = out.trace.initialState
    for (const evt of out.trace.events) {
      stateAtCompare = applyUniversalEvent(stateAtCompare, evt)
      if (evt.type === "element.compare") break
    }

    const { unmount } = render(
      <>
        <PartitionRegionsRenderer state={stateAtCompare} />
        <RecursionTreeRenderer state={stateAtCompare} />
        <CallStackRenderer state={stateAtCompare} />
      </>,
    )

    expect(screen.getByRole("region", { name: /Quick Sort Lomuto partition canvas/i })).toBeTruthy()
    expect(screen.getByTestId("qs-pivot-marker")).toBeTruthy()
    expect(screen.getByTestId("qs-invariant-panel")).toBeTruthy()
    expect(screen.getByTestId("qs-median-candidates")).toBeTruthy()
    expect(screen.getByRole("img", { name: /Merge Sort recursion tree with/i })).toBeTruthy()
    expect(screen.getByRole("region", { name: /Live call stack frames/i })).toBeTruthy()
    unmount()

    render(
      <QuickSortStatusPanel
        state={out.trace.finalState}
        initialValues={[42, 17, 68, 9, 35, 81, 23, 56]}
      />,
    )
    expect(screen.getByTestId("quick-completion-banner").textContent).toContain(
      "Quick Sort (Median of three) finished cleanly",
    )
  })

  it("compares Quick Sort vs Merge Sort, compares all 5 pivot strategies, and validates Quick Sort challenges", () => {
    const input = [42, 17, 68, 9, 35, 81, 23, 56]
    const qsOut = generateExecutionTrace(quickSortAlgorithm, { values: input }, { variant: "last" })
    const msOut = generateExecutionTrace(mergeSortAlgorithm, { values: input })
    expect(qsOut.ok && msOut.ok).toBe(true)
    if (!qsOut.ok || !msOut.ok) return

    const { container } = render(
      <>
        <PivotStrategyComparison initialSize={16} seed={42} />
        <CrossAlgorithmComparison
          values={input}
          defaultLeftAlgorithm="quick-last"
          defaultRightAlgorithm="merge-sort"
        />
        <QuickSortChallenge />
      </>,
    )

    expect(screen.getByTestId("qs-strategy-row-last")).toBeTruthy()
    expect(screen.getByTestId("qs-strategy-row-median-of-three")).toBeTruthy()
    const totals = openComparisonTotals(container)
    expect(totals.getByRole("row", {
      name: `Comparisons ${qsOut.trace.finalMetrics.comparisons} ${msOut.trace.finalMetrics.comparisons}`,
    })).toBeTruthy()
    expect(totals.getByRole("row", {
      name: `Main writes ${qsOut.trace.finalMetrics.writes} ${msOut.trace.finalMetrics.writes}`,
    })).toBeTruthy()

    // Challenge 1: Median of {42, 9, 56} -> 42
    fireEvent.change(screen.getByLabelText("Median-of-three pivot value guess"), {
      target: { value: "42" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify pivot" }))
    expect(screen.getByText(/Exact match! Ordering \{9, 42, 56\} selects first candidate/i)).toBeTruthy()

    // Challenge 2: [8, 3, 7, 2, 5] -> [3, 2, 5, 8, 7], pivot index 2
    fireEvent.click(screen.getByRole("button", { name: "[3, 2, 5, 8, 7]" }))
    fireEvent.change(screen.getByLabelText("Predicted final pivot index"), {
      target: { value: "2" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify partition" }))
    expect(screen.getByText(/Exact match! Swapping 3 and 2 into the left prefix/i)).toBeTruthy()
  })

  it("renders Heap Sort synchronized tree/array canvas, inspectors, complexity explorer, cross comparison, and validates challenges", () => {
    const input = [4, 10, 3, 5, 1]
    const out = generateExecutionTrace(heapSortAlgorithm, { values: input }, { variant: "max" })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const buildDone = out.trace.events.find((e) => e.type === "heap.build_completed")
    expect(buildDone).toBeDefined()

    render(
      <>
        <HeapCanvas state={out.trace.finalState} />
        <HeapStatusPanel state={out.trace.finalState} />
        <HeapPropertyInspector state={out.trace.finalState} />
        <HeapMemoryRenderer state={out.trace.finalState} />
        <HeapComplexityExplorer />
        <CrossAlgorithmComparison
          values={input}
          defaultLeftAlgorithm="heap-max"
          defaultRightAlgorithm="quick-last"
        />
        <HeapSortChallenge />
      </>,
    )

    expect(screen.getByTestId("heap-completion-banner")).toBeTruthy()
    expect(screen.getByTestId("heap-index-explorer")).toBeTruthy()
    expect(screen.getByTestId("heap-complexity-explorer")).toBeTruthy()
    expect(screen.getByTestId("heap-max-min-comparison")).toBeTruthy()

    // Challenge 1: Index formula i = 2 inside size 7 -> parent 0, left 5, right 6
    fireEvent.change(screen.getByLabelText("Heap parent index guess"), { target: { value: "0" } })
    fireEvent.change(screen.getByLabelText("Heap left child index guess"), { target: { value: "5" } })
    fireEvent.change(screen.getByLabelText("Heap right child index guess"), { target: { value: "6" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify indices" }))
    expect(screen.getByText(/Exact match! parent\(2\) = 0, left\(2\) = 5, right\(2\) = 6/i)).toBeTruthy()

    // Challenge 2: [90, 70, 40, 15, 30, 55, 10] violates 40 -> 55
    fireEvent.click(screen.getByRole("button", { name: "Neither (violation present)" }))
    expect(screen.getByText(/Checker flags violating edge \[2\]=40 → \[5\]=55/i)).toBeTruthy()

    // Challenge 3: Sift candidate 17, 9, 35 -> Right child 35
    fireEvent.click(screen.getByRole("button", { name: "Right child (35)" }))
    expect(screen.getByText(/right child \(35\) is promoted to candidate/i)).toBeTruthy()

    // Challenge 4: Post-extraction prediction
    fireEvent.change(screen.getByLabelText("Post-extraction array prediction"), {
      target: { value: "23, 35, 68, 9, 17, 42, 81" },
    })
    fireEvent.change(screen.getByLabelText("Post-extraction heap size guess"), {
      target: { value: "6" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Check extraction" }))
    expect(screen.getByText(/Array is \[23, 35, 68, 9, 17, 42 \| 81\] with active heapSize = 6/i)).toBeTruthy()
  })

  it("renders Counting Sort buffers, histogram, inspectors, complexity explorer, comparison, and validates challenges", () => {
    const input = [-3, 2, -1, 0, -3]
    const out = generateExecutionTrace(countingSortAlgorithm, { values: input }, { variant: "stable-prefix" })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    render(
      <>
        <CountingPipelineCanvas state={out.trace.finalState} mode="full" />
        <CountingStatusPanel state={out.trace.finalState} />
        <CountingMemoryRenderer state={out.trace.finalState} />
        <CountingComplexityExplorer />
        <CrossAlgorithmComparison
          values={[4, 2, 2, 8, 3, 3, 1]}
          defaultLeftAlgorithm="counting-sort"
          defaultRightAlgorithm="merge-sort"
        />
        <CountingSortChallenge />
      </>,
    )

    expect(screen.getByTestId("counting-input-row")).toBeTruthy()
    expect(screen.getByTestId("counting-count-row")).toBeTruthy()
    expect(screen.getByTestId("counting-histogram")).toBeTruthy()
    expect(screen.getByTestId("counting-output-row")).toBeTruthy()
    expect(screen.getByTestId("counting-completion-banner")).toBeTruthy()
    expect(screen.getByTestId("counting-memory-inspector")).toBeTruthy()
    expect(screen.getByTestId("counting-complexity-explorer")).toBeTruthy()

    // Challenge 1: [3, 1, 3, 2, 1] -> [2, 1, 2]
    fireEvent.change(screen.getByLabelText("Frequency array guess"), { target: { value: "2, 1, 2" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify frequencies" }))
    expect(screen.getByText(/Keys \[1, 2, 3\] appear \[2, 1, 2\] times/i)).toBeTruthy()

    // Challenge 2: [2, 1, 3, 0, 2] -> [2, 3, 6, 6, 8]
    fireEvent.change(screen.getByLabelText("Prefix sum array guess"), { target: { value: "2, 3, 6, 6, 8" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify prefix" }))
    expect(screen.getByText(/Running cumulative totals are \[2, 3, 6, 6, 8\]/i)).toBeTruthy()

    // Challenge 3: min = -5, value = -2 -> 3
    fireEvent.change(screen.getByLabelText("Negative offset index guess"), { target: { value: "3" } })
    fireEvent.click(screen.getByRole("button", { name: "Check offset" }))
    expect(screen.getByText(/Exact match! -2 - \(-5\) = 3/i)).toBeTruthy()

    // Challenge 4: countIndex = 2, Output index 4
    fireEvent.change(screen.getByLabelText("Output challenge count index guess"), { target: { value: "2" } })
    fireEvent.click(screen.getByRole("button", { name: "Output index 4" }))
    expect(screen.getByText(/output position = 5 - 1 = 4/i)).toBeTruthy()
  })

  it("renders Radix Sort pipeline, base selector, memory inspector, complexity explorer, and validates challenges", () => {
    const out = generateExecutionTrace(
      radixSortAlgorithm,
      { values: [170, 45, 75, 90, 802, 24, 2, 66] },
      { variant: "base-10" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const onSelectBase = vi.fn()
    render(
      <>
        <RadixPipelineCanvas
          state={out.trace.finalState}
          mode="full"
          onSelectBase={onSelectBase}
        />
        <RadixStatusPanel state={out.trace.finalState} />
        <RadixMemoryRenderer state={out.trace.finalState} />
        <RadixComplexityExplorer />
        <RadixSortChallenge />
      </>,
    )

    expect(screen.getByLabelText("Working array and digit column alignment")).toBeTruthy()
    expect(screen.getByLabelText("Distribution buckets and counting buffer")).toBeTruthy()
    expect(screen.getByLabelText("Output placement buffer")).toBeTruthy()
    expect(screen.getByLabelText("Completed digit pass history")).toBeTruthy()
    expect(screen.getAllByText(/3\/3 passes/i).length).toBeGreaterThanOrEqual(2)

    fireEvent.keyDown(screen.getByRole("button", { name: /^Radix base,/ }), {
      key: "Enter",
    })
    fireEvent.click(screen.getByRole("menuitem", { name: "Hexadecimal (16)" }))
    expect(onSelectBase).toHaveBeenCalledWith("base-16")

    // Challenge 1: 802 digits -> 2, 0, 8
    fireEvent.change(screen.getByLabelText("Units digit exp=1"), { target: { value: "2" } })
    fireEvent.change(screen.getByLabelText("Tens digit exp=10"), { target: { value: "0" } })
    fireEvent.change(screen.getByLabelText("Hundreds digit exp=100"), { target: { value: "8" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify digits" }))
    expect(screen.getByText(/Correct: Units = 2, Tens = 0, Hundreds = 8/i)).toBeTruthy()

    // Challenge 3: max = 255 -> 8 passes in Base 2, 2 passes in Base 16
    fireEvent.change(screen.getByLabelText("Passes in Base 2"), { target: { value: "8" } })
    fireEvent.change(screen.getByLabelText("Passes in Base 16"), { target: { value: "2" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify passes" }))
    expect(screen.getByText(/255 is 11111111 in binary/i)).toBeTruthy()
  })

  it("renders Bucket Sort pipeline, nested local sort inspection, memory inspector, explorer & challenges", () => {
    const out = generateExecutionTrace(
      bucketSortAlgorithm,
      { values: [42, 12, 78, 35, 91, 24, 63, 17], bucketCount: 5 },
      { variant: "buckets-5" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const onSelectVariant = vi.fn()
    render(
      <>
        <BucketPipelineCanvas
          state={out.trace.finalState}
          mode="full"
          onSelectVariant={onSelectVariant}
        />
        <BucketStatusPanel state={out.trace.finalState} />
        <BucketMemoryRenderer state={out.trace.finalState} />
        <BucketDistributionExplorer />
        <BucketSortChallenge />
      </>,
    )

    expect(screen.getByLabelText("Range partition boundaries")).toBeTruthy()
    expect(screen.getByLabelText("Input array and bucket grid")).toBeTruthy()
    expect(screen.getByLabelText("Bucket density histogram")).toBeTruthy()
    expect(screen.getByLabelText("Ordered bucket collection output")).toBeTruthy()
    expect(screen.getByText(/5\/5 buckets sorted/i)).toBeTruthy()

    fireEvent.keyDown(screen.getByRole("button", { name: /^Bucket count,/ }), {
      key: "Enter",
    })
    fireEvent.click(screen.getByRole("menuitem", { name: "8 buckets" }))
    expect(onSelectVariant).toHaveBeenCalledWith("buckets-8")

    // Challenge 1: floor((63-12)*5/80) = 3
    fireEvent.change(screen.getByLabelText("Destination bucket guess"), { target: { value: "3" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify bucket" }))
    expect(screen.getByText(/floor\(255 \/ 80\) = 3 \(Bucket 3\)/i)).toBeTruthy()

    // Challenge 2: [0, 99] k=5 -> Bucket 2 = 40..59
    fireEvent.change(screen.getByLabelText("Bucket 2 lower bound guess"), { target: { value: "40" } })
    fireEvent.change(screen.getByLabelText("Bucket 2 upper bound guess"), { target: { value: "59" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify range" }))
    expect(screen.getByText(/Exact match! Bucket 2 spans 40–59/i)).toBeTruthy()
  })

  it("renders Shell Sort gap timeline, interleaved groups, custom validation, explorer & challenges", () => {
    const out = generateExecutionTrace(
      shellSortAlgorithm,
      { values: [8, 3, 7, 1, 5, 6, 4, 2] },
      { variant: "shell" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const onSelectStrategy = vi.fn()
    const onSeekStep = vi.fn()
    render(
      <>
        <ShellSortVisualization
          state={out.trace.finalState}
          mode="full"
          selectedVariant="custom"
          onSelectStrategy={onSelectStrategy}
          onSeekStep={onSeekStep}
        />
        <ShellStatusPanel state={out.trace.finalState} />
        <ShellMemoryRenderer state={out.trace.finalState} />
        <GapSequenceComparisonPanel values={[8, 3, 7, 1, 5, 6, 4, 2]} />
        <ShellComplexityExplorer initialSize={16} />
        <ShellSortChallenge />
      </>,
    )

    expect(screen.getByTestId("shell-gap-sequence-display").textContent).toBe("[4, 2, 1]")
    expect(screen.getByLabelText("Decreasing gap schedule")).toBeTruthy()
    expect(screen.getByLabelText("Completed gap pass snapshots")).toBeTruthy()
    expect(screen.getByText(/Globally sorted \(1-sorted\)/i)).toBeTruthy()

    const strategy = screen.getByRole("button", { name: /Gap strategy, Custom/ })
    fireEvent.keyDown(strategy, { key: "Enter" })
    fireEvent.click(screen.getByRole("menuitem", { name: "Knuth — 3h + 1" }))
    expect(onSelectStrategy).toHaveBeenCalledWith("knuth")

    fireEvent.keyDown(strategy, { key: "Enter" })
    fireEvent.click(screen.getByRole("menuitem", { name: "Custom — User-defined" }))
    expect(onSelectStrategy).toHaveBeenCalledWith("custom", [4, 2, 1])

    fireEvent.change(screen.getByLabelText("Custom gap sequence"), { target: { value: "4, 2" } })
    fireEvent.click(screen.getByRole("button", { name: "Apply custom gaps" }))
    expect(screen.getByRole("alert")).toBeTruthy()
    expect(onSelectStrategy).toHaveBeenCalledTimes(2)

    // Challenge 1: n=12 Shell first gap -> 6
    fireEvent.change(screen.getByLabelText("First gap guess for n=12"), { target: { value: "6" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify gap" }))
    expect(screen.getByText(/floor\(12 \/ 2\) = 6/i)).toBeTruthy()

    // Challenge 4: [1] -> Insertion Sort equivalence
    fireEvent.change(screen.getByLabelText("Insertion equivalence gap sequence"), { target: { value: "1" } })
    fireEvent.click(screen.getByRole("button", { name: "Check schedule" }))
    expect(screen.getByText(/Gap sequence \[1\] reduces every loop/i)).toBeTruthy()
  })

  it("renders Cocktail Shaker Sort dual boundaries, sweep history, turtle comparison, explorer & challenges", () => {
    const out = generateExecutionTrace(cocktailShakerSortAlgorithm, {
      values: [5, 1, 4, 2, 8],
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const onSeekStep = vi.fn()
    render(
      <>
        <CocktailSortVisualization state={out.trace.finalState} mode="full" onSeekStep={onSeekStep} />
        <CocktailStatusPanel state={out.trace.finalState} />
        <CocktailMemoryRenderer state={out.trace.finalState} />
        <TurtleDemonstrationPanel />
        <CocktailComplexityExplorer initialSize={16} />
        <CocktailSortChallenge />
      </>,
    )

    expect(screen.getAllByLabelText("Completed Cocktail Shaker sweeps").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Forward sweep #3 completed without swaps/i)).toBeTruthy()
    expect(screen.getAllByText(/28/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/18/).length).toBeGreaterThanOrEqual(1)

    // Challenge 2: Backward compare i=4 -> 3, 4
    fireEvent.change(screen.getByLabelText("Backward comparison indices guess"), {
      target: { value: "3, 4" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify pair" }))
    expect(screen.getByText(/Backward loop checks a\[i - 1\] > a\[i\]/i)).toBeTruthy()

    // Challenge 3: Reverse n=10 -> 45, 45, 90
    fireEvent.change(screen.getByLabelText("Reverse n=10 comparisons"), { target: { value: "45" } })
    fireEvent.change(screen.getByLabelText("Reverse n=10 swaps"), { target: { value: "45" } })
    fireEvent.change(screen.getByLabelText("Reverse n=10 writes"), { target: { value: "90" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify bounds" }))
    expect(screen.getByText(/10 \* 9 \/ 2 = 45 comparisons/i)).toBeTruthy()
  })

  it("renders Comb Sort gap timeline, shrink-factor comparison, explorer, memory renderer, and challenges", () => {
    const out = generateExecutionTrace(combSortAlgorithm, {
      values: [8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10],
      shrinkFactor: 1.3,
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const onChangeShrinkFactor = vi.fn()
    const onSeekStep = vi.fn()
    render(
      <>
        <CombSortVisualization
          state={out.trace.finalState}
          mode="full"
          onChangeShrinkFactor={onChangeShrinkFactor}
          onSeekStep={onSeekStep}
        />
        <CombStatusPanel state={out.trace.finalState} />
        <CombMemoryRenderer state={out.trace.finalState} />
        <ShrinkFactorComparisonPanel values={[8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10]} />
        <CombComplexityExplorer initialSize={12} />
        <CombSortChallenge />
      </>,
    )

    expect(screen.getAllByLabelText("Completed Comb Sort passes").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/All adjacent pairs are ordered; sorting is complete/i)).toBeTruthy()
    expect(screen.getByText(/Comparing Executed Passes & Disorder Convergence/i)).toBeTruthy()

    fireEvent.keyDown(screen.getByRole("button", { name: /Shrink factor preset, 1.3/ }), { key: "Enter" })
    fireEvent.click(screen.getByRole("menuitem", { name: "1.5" }))
    expect(onChangeShrinkFactor).toHaveBeenCalledWith(1.5)

    // Challenge 1: floor(12 / 1.3) = 9
    fireEvent.change(screen.getByLabelText("Next gap guess for 12 / 1.3"), {
      target: { value: "9" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify gap" }))
    expect(screen.getByText(/Exact match — floor\(12 \/ 1.3/i)).toBeTruthy()

    // Challenge 2: pair for i=2, gap=4 -> 2, 6
    fireEvent.change(screen.getByLabelText("Compared pair indices for i=2 gap=4"), {
      target: { value: "2, 6" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify indices" }))
  })
})
