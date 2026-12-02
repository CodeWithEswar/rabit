"use client"

import {
  buildValidHeapArray,
  computeTheoreticalHeapSortMetrics,
  generateExecutionTrace,
  generatePresetArray,
  HEAP_VS_QUICK_VS_MERGE_ROWS,
  heapSortAlgorithm,
  type HeapMode,
} from "@rabit/algorithm-engine"
import { Button, Slider } from "@rabit/ui"
import katex from "katex"
import "katex/dist/katex.min.css"
import { useMemo, useState } from "react"

type ArrangementId = "random" | "ascending" | "descending" | "all-equal"

export function HeapComplexityExplorer() {
  const [n, setN] = useState(32)
  const [arrangement, setArrangement] = useState<ArrangementId>("random")
  const [selectedMode, setSelectedMode] = useState<HeapMode>("max")

  const sampleInput = useMemo(
    () =>
      generatePresetArray({
        preset: arrangement,
        length: n,
        minValue: 4,
        maxValue: 96,
        seed: 42,
      }),
    [arrangement, n],
  )

  const activeRun = useMemo(() => {
    const out = generateExecutionTrace(
      heapSortAlgorithm,
      { values: sampleInput },
      { seed: 42, variant: selectedMode },
    )
    if (!out.ok) return null
    const hs = out.trace.finalState.heapState
    return {
      comparisons: out.trace.finalState.metrics.comparisons,
      swaps: out.trace.finalState.metrics.swaps,
      writes: out.trace.finalState.metrics.writes,
      buildComparisons: hs?.constructionComparisons ?? 0,
      buildSwaps: hs?.constructionSwaps ?? 0,
      extractComparisons: hs?.extractionComparisons ?? 0,
      extractSwaps: hs?.extractionSwaps ?? 0,
      maxSiftDepth: hs?.maxSiftDepth ?? 0,
      outputPreview: out.trace.finalState.items.slice(0, 8).map((i) => i.value),
    }
  }, [sampleInput, selectedMode])

  const dualModeComparison = useMemo(() => {
    const base = sampleInput
    const runMode = (mode: HeapMode) => {
      const out = generateExecutionTrace(heapSortAlgorithm, { values: base }, { seed: 42, variant: mode })
      if (!out.ok) return null
      const constructed = buildValidHeapArray(base, mode)
      return {
        mode,
        rootValue: constructed[0] ?? null,
        constructedPreview: constructed.slice(0, 7),
        comparisons: out.trace.finalState.metrics.comparisons,
        swaps: out.trace.finalState.metrics.swaps,
        writes: out.trace.finalState.metrics.writes,
        outputPreview: out.trace.finalState.items.slice(0, 7).map((i) => i.value),
      }
    }
    return {
      max: runMode("max"),
      min: runMode("min"),
    }
  }, [sampleInput])

  const theoretical = useMemo(
    () => computeTheoreticalHeapSortMetrics(n, selectedMode),
    [n, selectedMode],
  )

  const floydMathHtml = useMemo(
    () =>
      katex.renderToString(
        String.raw`W_{\text{build}}(n)=\sum_{h=0}^{\lfloor \log_2 n\rfloor}\left\lceil\frac{n}{2^{h+1}}\right\rceil\cdot \mathcal{O}(h)=\mathcal{O}(n)`,
        { throwOnError: false, displayMode: true },
      ),
    [],
  )

  const totalCmp = activeRun?.comparisons || 1
  const buildCmpPct = activeRun ? (activeRun.buildComparisons / totalCmp) * 100 : 0
  const totalSwaps = activeRun?.swaps || 1
  const buildSwpPct = activeRun ? (activeRun.buildSwaps / totalSwaps) * 100 : 0

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Interactive complexity & construction vs extraction cost explorer */}
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
          data-testid="heap-complexity-explorer"
        >
          <div className="rabit-algo-header-bar">
            <div className="rabit-algo-title-block">
              <span className="rabit-algo-kicker">Interactive complexity explorer</span>
              <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
                Floyd construction cost vs extraction &amp; restoration cost (seed 42)
              </h3>
            </div>
            <div className="rabit-algo-row">
              {(["max", "min"] as const).map((m) => (
                <Button
                  key={m}
                  size="sm"
                  variant={selectedMode === m ? "primary" : "outline"}
                  onClick={() => setSelectedMode(m)}
                >
                  {m === "max" ? "Max heap (asc)" : "Min heap (desc)"}
                </Button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
            }}
          >
            <div className="rabit-algo-row">
              {(
                [
                  { id: "random", label: "Seeded random" },
                  { id: "ascending", label: "Ascending" },
                  { id: "descending", label: "Descending" },
                  { id: "all-equal", label: "All equal" },
                ] as const
              ).map((item) => (
                <Button
                  key={item.id}
                  size="sm"
                  variant={arrangement === item.id ? "primary" : "outline"}
                  onClick={() => setArrangement(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
                fontSize: "0.8rem",
                fontVariantNumeric: "tabular-nums",
                minWidth: "180px",
                flex: "1 1 200px",
                maxWidth: "260px",
              }}
            >
              <span style={{ whiteSpace: "nowrap" }}>n = {n}</span>
              <Slider
                label="Heap Sort input size slider"
                min={4}
                max={96}
                step={2}
                value={[n]}
                onValueChange={(next) => {
                  if (next[0] !== undefined) setN(next[0])
                }}
              />
            </div>
          </div>

          {activeRun && (
            <>
              <div className="rabit-algo-metrics-grid">
                <div className="rabit-algo-metric-card">
                  <span className="rabit-algo-kicker">Total comparisons</span>
                  <span className="rabit-algo-metric-val">{activeRun.comparisons}</span>
                  <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
                    {activeRun.buildComparisons} build + {activeRun.extractComparisons} extract
                  </span>
                </div>
                <div className="rabit-algo-metric-card">
                  <span className="rabit-algo-kicker">Physical swaps</span>
                  <span className="rabit-algo-metric-val">{activeRun.swaps}</span>
                  <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
                    {activeRun.buildSwaps} build + {activeRun.extractSwaps} extract
                  </span>
                </div>
                <div className="rabit-algo-metric-card">
                  <span className="rabit-algo-kicker">Max sift depth</span>
                  <span className="rabit-algo-metric-val">{activeRun.maxSiftDepth}</span>
                  <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
                    Tree height ⌊log₂({n})⌋ = {theoretical.heapHeight}
                  </span>
                </div>
                <div className="rabit-algo-metric-card">
                  <span className="rabit-algo-kicker">Main-array writes</span>
                  <span className="rabit-algo-metric-val">{activeRun.writes}</span>
                  <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
                    2 writes per swap
                  </span>
                </div>
              </div>

              {/* Phase split bars */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem" }}>
                    <span>Element comparisons</span>
                    <span>
                      Construction {activeRun.buildComparisons} vs Extraction/restore{" "}
                      {activeRun.extractComparisons}
                    </span>
                  </div>
                  <div
                    style={{
                      height: "12px",
                      borderRadius: "999px",
                      background: "var(--surface-elevated)",
                      overflow: "hidden",
                      display: "flex",
                    }}
                  >
                    <div
                      style={{
                        width: `${buildCmpPct}%`,
                        background: "var(--viz-state-key, #8b5cf6)",
                      }}
                    />
                    <div
                      style={{
                        width: `${100 - buildCmpPct}%`,
                        background: "var(--viz-state-active, #3b82f6)",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem" }}>
                    <span>Physical swaps</span>
                    <span>
                      Construction {activeRun.buildSwaps} vs Extraction/restore {activeRun.extractSwaps}
                    </span>
                  </div>
                  <div
                    style={{
                      height: "12px",
                      borderRadius: "999px",
                      background: "var(--surface-elevated)",
                      overflow: "hidden",
                      display: "flex",
                    }}
                  >
                    <div
                      style={{
                        width: `${buildSwpPct}%`,
                        background: "var(--viz-state-key, #8b5cf6)",
                      }}
                    />
                    <div
                      style={{
                        width: `${100 - buildSwpPct}%`,
                        background: "var(--viz-state-shift, #f59e0b)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Floyd linear construction theorem */}
          <div className="rabit-qs-panel-card">
            <span className="rabit-algo-kicker">Floyd bottom-up O(n) construction proof</span>
            <div dangerouslySetInnerHTML={{ __html: floydMathHtml }} />
            <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              For n = {n}: {theoretical.internalNodeCount} internal node(s) vs {theoretical.leafCount}{" "}
              leaf node(s) (0 sift cost). Theoretical construction bound ~{" "}
              {theoretical.constructionLinearUpperBound} ops vs full worst-case ~{" "}
              {theoretical.worstCaseComparisonsEstimate} comparisons.
            </p>
          </div>
        </div>
      </div>

      {/* Max-Heap vs Min-Heap Live Comparison */}
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
          data-testid="heap-max-min-comparison"
        >
          <span className="rabit-algo-kicker">Identical input comparison · Max-heap vs Min-heap</span>
          <div
            style={{
              display: "grid",
              gap: "0.75rem",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
            }}
          >
            {[dualModeComparison.max, dualModeComparison.min].map(
              (entry) =>
                entry && (
                  <div key={entry.mode} className="rabit-qs-panel-card">
                    <strong style={{ fontSize: "0.9rem" }}>
                      {entry.mode === "max" ? "Max heap (ascending)" : "Min heap (descending)"}
                    </strong>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                      Heap root: <strong>{entry.rootValue}</strong> · Cmp:{" "}
                      <strong>{entry.comparisons}</strong> · Swaps: <strong>{entry.swaps}</strong>
                    </div>
                    <div style={{ fontSize: "0.76rem", fontFamily: "var(--font-mono)" }}>
                      Heap[0..]: [{entry.constructedPreview.join(", ")}
                      {n > 7 ? ", …" : ""}]
                    </div>
                    <div style={{ fontSize: "0.76rem", fontFamily: "var(--font-mono)" }}>
                      Sorted: [{entry.outputPreview.join(", ")}
                      {n > 7 ? ", …" : ""}]
                    </div>
                  </div>
                ),
            )}
          </div>
        </div>
      </div>

      {/* Heap Sort vs Quick Sort vs Merge Sort Comparison Matrix */}
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}
        >
          <span className="rabit-algo-kicker">Heap Sort vs Quick Sort vs Merge Sort</span>
          <div style={{ width: "100%", overflowX: "auto" }}>
            <table className="rabit-algo-complexity-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Heap Sort</th>
                  <th>Quick Sort</th>
                  <th>Merge Sort</th>
                </tr>
              </thead>
              <tbody>
                {HEAP_VS_QUICK_VS_MERGE_ROWS.map((row) => (
                  <tr key={row.property}>
                    <td>{row.property}</td>
                    <td>
                      <strong>{row.heapSort}</strong>
                    </td>
                    <td>{row.quickSort}</td>
                    <td>{row.mergeSort}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, fontSize: "0.74rem", color: "var(--text-secondary)" }}>
            *Quick Sort average bounds assume well-balanced pivots. Space complexity excludes
            visualization traces and defensive input copies.
          </p>
        </div>
      </div>
    </div>
  )
}
