"use client"

import {
  computeTheoreticalQuickSortMetrics,
  generateExecutionTrace,
  generatePresetArray,
  PIVOT_STRATEGIES,
  PIVOT_STRATEGY_METADATA,
  QUICK_VS_MERGE_COMPARISON_ROWS,
  quickSortAlgorithm,
  type PivotStrategy,
} from "@rabit/algorithm-engine"
import { MarkdownRenderer } from "@rabit/content"
import { Button, Input, Slider } from "@rabit/ui"
import { useMemo, useState } from "react"

type ArrangementKind = "ascending" | "descending" | "random" | "all-equal"

const RECURRENCE_MD = String.raw`### Recurrence & exact comparison bounds

For canonical Lomuto Quick Sort producing a left partition of size $k$ and a right partition of size $n - k - 1$:

$$T(n) = T(k) + T(n - k - 1) + \Theta(n), \qquad T(0) = T(1) = \Theta(1)$$

- **Balanced partitions ($k \approx n/2$)**: $T(n) \approx 2T(n/2) + \Theta(n) \implies \Theta(n \log n)$ time and $O(\log n)$ stack frames.
- **Degenerate partitions ($k = 0$ or $k = n - 1$)**: $T(n) = T(n - 1) + \Theta(n) \implies \Theta(n^2)$ time and $\Theta(n)$ stack frames.
- **Exact worst-case partition comparisons**: $C(n) = \sum_{m=1}^{n-1} m = \frac{n(n-1)}{2}$ (excluding pivot-selection comparisons).
- **Expected partition comparisons (distinct keys, uniform random pivot)**: $E[C(n)] = 2(n + 1)H_n - 4n$, where $H_n = \sum_{k=1}^{n} \frac{1}{k}$.
- **Space trade-off**: Partitioning swaps in-place using $O(1)$ auxiliary buffer space, while recursive stack frames consume $O(\log n)$ typical and $\Theta(n)$ worst-case memory.`

export function PivotStrategyComparison({
  initialSize = 16,
  seed = 42,
}: {
  initialSize?: number
  seed?: number
}) {
  const [size, setSize] = useState(Math.max(4, Math.min(32, Math.floor(initialSize))))
  const [arrangement, setArrangement] = useState<ArrangementKind>("ascending")
  const [rngSeed, setRngSeed] = useState(seed)

  const inputValues = useMemo(
    () =>
      generatePresetArray({
        preset: arrangement,
        length: size,
        minValue: 4,
        maxValue: 96,
        seed: rngSeed,
      }),
    [arrangement, size, rngSeed],
  )

  const rows = useMemo(() => {
    return PIVOT_STRATEGIES.map((strategy) => {
      const out = generateExecutionTrace(
        quickSortAlgorithm,
        { values: inputValues },
        { variant: strategy, seed: rngSeed },
      )
      if (!out.ok) {
        return {
          strategy,
          label: PIVOT_STRATEGY_METADATA[strategy].label,
          partitionCmp: 0,
          pivotCmp: 0,
          totalCmp: 0,
          swaps: 0,
          writes: 0,
          partitions: 0,
          stackPeak: 0,
          avgBalance: 0,
          finalOutput: [] as number[],
        }
      }
      const m = out.trace.finalMetrics
      const completed = out.trace.finalState.completedPartitions
      const avgBal =
        completed.length > 0
          ? completed.reduce((sum, p) => sum + p.balanceScore, 0) / completed.length
          : 1
      return {
        strategy,
        label: PIVOT_STRATEGY_METADATA[strategy].label,
        partitionCmp: m.comparisons,
        pivotCmp: m.pivotComparisons,
        totalCmp: m.comparisons + m.pivotComparisons,
        swaps: m.swaps,
        writes: m.writes,
        partitions: m.completedPartitions,
        stackPeak: m.maxRecursionDepth,
        avgBalance: avgBal,
        finalOutput: out.trace.finalState.items.map((x) => x.value),
      }
    })
  }, [inputValues, rngSeed])

  const maxTotalCmp = Math.max(1, ...rows.map((r) => r.totalCmp))

  return (
    <div className="rabit-algo-frame">
      <div
        className="rabit-algo-surface"
        style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}
      >
        <div className="rabit-algo-header-bar">
          <div>
            <span className="rabit-algo-kicker">Section 66 · Live strategy comparison</span>
            <h2 className="rabit-algo-title" style={{ marginTop: "0.15rem" }}>
              Identical-input pivot strategy benchmark
            </h2>
          </div>
          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            Executed on identical [{size}] elements · Random seed {rngSeed}
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center", justifyContent: "space-between" }}>
          <div className="rabit-algo-row" style={{ flexWrap: "wrap", gap: "0.4rem" }}>
            {(
              [
                { id: "ascending", label: "Ascending" },
                { id: "descending", label: "Descending" },
                { id: "random", label: "Seeded shuffled" },
                { id: "all-equal", label: "All equal" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                size="sm"
                variant={arrangement === opt.id ? "primary" : "outline"}
                onClick={() => setArrangement(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", fontSize: "0.8rem", minWidth: "180px", flex: "1 1 200px" }}>
              <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>n = {size}</span>
              <Slider
                label="Strategy comparison input size"
                min={4}
                max={32}
                step={1}
                value={[size]}
                onValueChange={(next) => {
                  if (next[0] !== undefined) setSize(next[0])
                }}
              />
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.78rem" }}>
              <span>Seed</span>
              <Input
                aria-label="Strategy comparison seed"
                value={String(rngSeed)}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  if (Number.isInteger(v) && v >= 0 && v <= 999999) {
                    setRngSeed(v)
                  }
                }}
                style={{ width: "74px", textAlign: "center" }}
              />
            </label>
          </div>
        </div>

        {/* Comparison count bar visualization */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          {rows.map((r) => {
            const pPct = (r.partitionCmp / maxTotalCmp) * 100
            const selPct = (r.pivotCmp / maxTotalCmp) * 100
            return (
              <div
                key={r.strategy}
                data-testid={`qs-strategy-row-${r.strategy}`}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(110px, 140px) minmax(0, 1fr) auto",
                  gap: "0.65rem",
                  alignItems: "center",
                  fontSize: "0.78rem",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <strong>{r.label}</strong>
                <div
                  style={{
                    height: "14px",
                    borderRadius: "999px",
                    border: "1px solid var(--border)",
                    background: "var(--surface-recessed, var(--surface))",
                    overflow: "hidden",
                    display: "flex",
                  }}
                >
                  <div
                    style={{
                      width: `${pPct}%`,
                      background: "var(--viz-state-active, #3b82f6)",
                    }}
                    title={`Partition comparisons: ${r.partitionCmp}`}
                  />
                  {r.pivotCmp > 0 && (
                    <div
                      style={{
                        width: `${selPct}%`,
                        background: "var(--viz-state-key, #8b5cf6)",
                      }}
                      title={`Pivot-selection comparisons: ${r.pivotCmp}`}
                    />
                  )}
                </div>
                <span style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                  <strong>{r.totalCmp}</strong> ({r.partitionCmp} + {r.pivotCmp})
                </span>
              </div>
            )
          })}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="rabit-algo-complexity-table">
            <thead>
              <tr>
                <th>Strategy</th>
                <th>Partition cmp</th>
                <th>Pivot-sel cmp</th>
                <th>Total cmp</th>
                <th>Swaps</th>
                <th>Main writes</th>
                <th>Partitions</th>
                <th>Stack peak</th>
                <th>Avg balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.strategy}>
                  <td><strong>{r.label}</strong></td>
                  <td>{r.partitionCmp}</td>
                  <td>{r.pivotCmp}</td>
                  <td>{r.totalCmp}</td>
                  <td>{r.swaps}</td>
                  <td>{r.writes}</td>
                  <td>{r.partitions}</td>
                  <td>{r.stackPeak}</td>
                  <td>{r.avgBalance.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
          All 5 strategies sort identical values cleanly without changing Lomuto partitioning. Note that on{" "}
          <strong>All equal</strong>, two-way <code>&lt;=</code> partitioning degenerates under every pivot strategy
          (including Random and Median-of-three).
        </p>
      </div>
    </div>
  )
}

export function QuickSortComplexityExplorer({
  initialSize = 16,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(
    Math.max(4, Math.min(128, Math.floor(initialSize))),
  )
  const [explorerStrategy, setExplorerStrategy] = useState<PivotStrategy>("median-of-three")
  const [explorerArrangement, setExplorerArrangement] = useState<ArrangementKind>("ascending")

  const theoretical = computeTheoreticalQuickSortMetrics(size)

  const actualTrace = useMemo(() => {
    const arr = generatePresetArray({
      preset: explorerArrangement,
      length: Math.min(48, size),
      minValue: 1,
      maxValue: 99,
      seed: 42,
    })
    const out = generateExecutionTrace(
      quickSortAlgorithm,
      { values: arr },
      { variant: explorerStrategy, seed: 42 },
    )
    return out.ok ? out.trace : null
  }, [explorerArrangement, explorerStrategy, size])

  const sampleNs = [4, 16, 32, 48, 64, 80, 96, 112, 128]
  const chartW = 540
  const chartH = 190
  const padL = 46
  const padR = 16
  const padT = 16
  const padB = 28
  const plotW = chartW - padL - padR
  const plotH = chartH - padT - padB
  const maxVal = (128 * 127) / 2 // 8128 worst-case comparisons at n=128

  const pointFor = (nVal: number, val: number) => {
    const x = padL + ((nVal - 4) / (128 - 4)) * plotW
    const y = padT + plotH - (Math.min(maxVal, val) / maxVal) * plotH
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }

  const worstPath = sampleNs
    .map((nVal) => pointFor(nVal, computeTheoreticalQuickSortMetrics(nVal).worstComparisons))
    .join(" ")
  const expectedPath = sampleNs
    .map((nVal) => pointFor(nVal, computeTheoreticalQuickSortMetrics(nVal).expectedRandomComparisons))
    .join(" ")
  const mergePath = sampleNs
    .map((nVal) => pointFor(nVal, computeTheoreticalQuickSortMetrics(nVal).mergeSortWorstComparisons))
    .join(" ")

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <PivotStrategyComparison initialSize={Math.min(24, Math.max(6, size))} />

      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          <div className="rabit-algo-header-bar">
            <div>
              <span className="rabit-algo-kicker">Section 65 · Recursion depth &amp; theoretical bounds</span>
              <h3 className="rabit-algo-title" style={{ marginTop: "0.15rem" }}>
                Theoretical comparison curves vs bounded execution (n = {size})
              </h3>
            </div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              Mathematical counts only (not runtime ms)
            </span>
          </div>

          <Slider
            label="Quick Sort theoretical array size slider"
            min={4}
            max={128}
            step={1}
            value={[size]}
            onValueChange={(next) => {
              if (next[0] !== undefined) setSize(next[0])
            }}
          />

          <div className="rabit-algo-metrics-grid">
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Worst comparisons</span>
              <div className="rabit-algo-metric-val">
                {theoretical.worstComparisons.toLocaleString()}
              </div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                n(n − 1) / 2
              </span>
            </div>
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Expected randomized</span>
              <div className="rabit-algo-metric-val">
                {theoretical.expectedRandomComparisons.toLocaleString()}
              </div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                2(n + 1)Hₙ − 4n (distinct keys)
              </span>
            </div>
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Merge Sort worst</span>
              <div className="rabit-algo-metric-val">
                {theoretical.mergeSortWorstComparisons.toLocaleString()}
              </div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                Guaranteed Θ(n log n)
              </span>
            </div>
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Stack depth range</span>
              <div className="rabit-algo-metric-val">
                {theoretical.balancedStackDepth}–{theoretical.worstStackDepth}
              </div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                Balanced O(log n) to worst Θ(n)
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
            <span className="rabit-algo-kicker">Actual bounded trace (n = {Math.min(48, size)}):</span>
            {(["last", "middle", "random", "median-of-three"] as const).map((s) => (
              <Button
                key={s}
                size="sm"
                variant={explorerStrategy === s ? "primary" : "outline"}
                onClick={() => setExplorerStrategy(s)}
              >
                {PIVOT_STRATEGY_METADATA[s].label}
              </Button>
            ))}
            {(["ascending", "random", "all-equal"] as const).map((a) => (
              <Button
                key={a}
                size="sm"
                variant={explorerArrangement === a ? "secondary" : "ghost"}
                onClick={() => setExplorerArrangement(a)}
              >
                {a}
              </Button>
            ))}
          </div>

          {actualTrace && (
            <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
              Actual execution ({PIVOT_STRATEGY_METADATA[explorerStrategy].label}, {explorerArrangement}):{" "}
              <strong>{actualTrace.finalMetrics.comparisons}</strong> partition cmp,{" "}
              <strong>{actualTrace.finalMetrics.pivotComparisons}</strong> pivot-sel cmp,{" "}
              <strong>{actualTrace.finalMetrics.swaps}</strong> swaps,{" "}
              <strong>{actualTrace.finalMetrics.completedPartitions}</strong> partitions,{" "}
              <strong>{actualTrace.finalMetrics.recursiveCalls}</strong> calls, peak stack{" "}
              <strong>{actualTrace.finalMetrics.maxRecursionDepth}</strong>.
            </div>
          )}

          {/* SVG growth chart */}
          <div style={{ width: "100%", overflowX: "auto" }}>
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              role="img"
              aria-label="Quick Sort worst-case, expected randomized, and Merge Sort worst-case partition comparison curves"
              style={{ width: "100%", minWidth: "320px", height: "auto" }}
            >
              {[0, 2500, 5000, 7500].map((tick) => {
                const y = padT + plotH - (tick / maxVal) * plotH
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="var(--border)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontSize={9}
                      fill="var(--text-secondary)"
                    >
                      {tick >= 1000 ? `${(tick / 1000).toFixed(1)}k` : tick}
                    </text>
                  </g>
                )
              })}
              <polyline
                fill="none"
                stroke="var(--viz-state-shift, #f59e0b)"
                strokeWidth={2}
                points={worstPath}
              />
              <polyline
                fill="none"
                stroke="var(--viz-state-key, #8b5cf6)"
                strokeWidth={2}
                points={expectedPath}
              />
              <polyline
                fill="none"
                stroke="var(--viz-state-done, #22c55e)"
                strokeWidth={2}
                strokeDasharray="4 3"
                points={mergePath}
              />
              {sampleNs.map((nVal) => {
                const x = padL + ((nVal - 4) / (128 - 4)) * plotW
                return (
                  <text
                    key={nVal}
                    x={x}
                    y={chartH - 8}
                    textAnchor="middle"
                    fontSize={9}
                    fill="var(--text-secondary)"
                  >
                    {nVal}
                  </text>
                )
              })}
            </svg>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.9rem", fontSize: "0.74rem", color: "var(--text-secondary)" }}>
            <span style={{ color: "var(--viz-state-shift, #f59e0b)" }}>— Quick Sort worst Θ(n²)</span>
            <span style={{ color: "var(--viz-state-key, #8b5cf6)" }}>— Randomized Quick Sort expected</span>
            <span style={{ color: "var(--viz-state-done, #22c55e)" }}>-- Merge Sort worst Θ(n log n)</span>
          </div>
        </div>
      </div>

      {/* Quick Sort vs Merge Sort structural table */}
      <div className="rabit-algo-frame">
        <div className="rabit-algo-surface" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <span className="rabit-algo-kicker">Quick Sort vs Merge Sort</span>
          <div style={{ overflowX: "auto" }}>
            <table className="rabit-algo-complexity-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Quick Sort</th>
                  <th>Merge Sort</th>
                </tr>
              </thead>
              <tbody>
                {QUICK_VS_MERGE_COMPARISON_ROWS.map((r) => (
                  <tr key={r.property}>
                    <td><strong>{r.property}</strong></td>
                    <td>{r.quickSort}</td>
                    <td>{r.mergeSort}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rabit-algo-frame">
        <div className="rabit-algo-surface">
          <MarkdownRenderer source={RECURRENCE_MD} />
        </div>
      </div>
    </div>
  )
}
