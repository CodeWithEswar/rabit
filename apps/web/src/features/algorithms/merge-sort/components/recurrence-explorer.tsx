"use client"

import { computeTheoreticalMergeSortMetrics } from "@rabit/algorithm-engine"
import { MarkdownRenderer } from "@rabit/content"
import { Slider } from "@rabit/ui"
import { useState } from "react"

const RECURRENCE_MD = String.raw`### Recurrence & exact structural analysis

For top-down half-open Merge Sort on an array of length $n$:

$$T(n) = T\bigl(\lfloor n / 2 \rfloor\bigr) + T\bigl(\lceil n / 2 \rceil\bigr) + \Theta(n), \qquad T(0) = T(1) = \Theta(1)$$

- **Power-of-two specialization ($n = 2^k$)**: $T(n) = 2T(n/2) + \Theta(n) \implies T(n) = \Theta(n \log n)$ across best, average, and worst cases.
- **Odd-length splits**: Splitting $[lo, hi)$ at $\text{mid} = lo + \lfloor(hi - lo)/2\rfloor$ gives left size $\lfloor n/2 \rfloor$ and right size $\lceil n/2 \rceil$, so no subtree has artificial padding.
- **Structural tree counts ($n \ge 1$)**: leaf base cases $= n$, internal merges $= n - 1$, total recursive calls $= 2n - 1$, peak active stack frames $= \lceil \log_2 n \rceil + 1$.
- **Exact operation formulas ($n = 2^k$)**: main-array writes $= n \log_2 n$, auxiliary-buffer writes $= n \log_2 n$, best comparisons $= \frac{n}{2}\log_2 n$, worst comparisons $= n\lceil \log_2 n \rceil - 2^{\lceil \log_2 n \rceil} + 1$.`

export function MergeSortRecurrenceExplorer({
  initialSize = 16,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(
    Math.max(2, Math.min(128, Math.floor(initialSize))),
  )
  const metrics = computeTheoreticalMergeSortMetrics(size)

  // Growth chart points from n = 4 to 128 (pure mathematical functions, not ms)
  const sampleNs = [4, 16, 32, 48, 64, 80, 96, 112, 128]
  const chartW = 540
  const chartH = 190
  const padL = 44
  const padR = 16
  const padT = 16
  const padB = 28
  const innerW = chartW - padL - padR
  const innerH = chartH - padT - padB
  const maxY = 128 * 128 // 16384

  const toPt = (nVal: number, yVal: number) => {
    const x = padL + ((nVal - 4) / (128 - 4)) * innerW
    const y = padT + innerH - (yVal / maxY) * innerH
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }

  const quadPoints = sampleNs.map((nv) => toPt(nv, nv * nv)).join(" ")
  const nLogNPoints = sampleNs
    .map((nv) => toPt(nv, nv * Math.log2(nv)))
    .join(" ")
  const linPoints = sampleNs.map((nv) => toPt(nv, nv)).join(" ")
  const currentX = padL + ((Math.max(4, size) - 4) / (128 - 4)) * innerW

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          data-testid="merge-recurrence-explorer"
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          <div className="rabit-algo-header-bar">
            <div>
              <span className="rabit-algo-kicker">
                Recurrence &amp; structural explorer
              </span>
              <h2 className="rabit-algo-title" style={{ marginTop: "0.15rem" }}>
                Input size: {metrics.n} elements
              </h2>
            </div>
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              Mathematical counts &amp; logical slots (not measured bytes or ms)
            </span>
          </div>

          <Slider
            label="Merge Sort recurrence explorer array size"
            min={2}
            max={128}
            step={1}
            value={[size]}
            onValueChange={(next) => {
              if (next[0] !== undefined) setSize(next[0])
            }}
          />

          <div className="rabit-algo-metrics-grid">
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Recursive calls</span>
              <span className="rabit-algo-metric-val" data-testid="rec-calls-val">
                {metrics.recursiveCalls.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                2n - 1 ({metrics.leafCalls} leaves + {metrics.internalNodes} splits)
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Completed merges</span>
              <span className="rabit-algo-metric-val">
                {metrics.completedMerges.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                n - 1 internal merge steps
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Peak stack / height</span>
              <span className="rabit-algo-metric-val">
                {metrics.maxStackFrames}
              </span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                Tree height {metrics.treeHeight} (⌈log₂ n⌉ + 1 frames)
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Peak auxiliary slots</span>
              <span className="rabit-algo-metric-val">
                {metrics.peakAuxiliarySlots.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                Active root merge buffer slots
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Main &amp; Aux writes</span>
              <span className="rabit-algo-metric-val">
                {metrics.mainArrayWrites.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                {metrics.mainArrayWrites} main + {metrics.auxiliaryBufferWrites} aux
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Comparisons (best / worst)</span>
              <span className="rabit-algo-metric-val">
                {metrics.bestComparisons} / {metrics.worstComparisons}
              </span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                Both strictly Θ(n log n)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Growth curve chart */}
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
        >
          <div className="rabit-algo-header-bar">
            <div>
              <span className="rabit-algo-kicker">Complexity growth comparison</span>
              <h2 className="rabit-algo-title" style={{ marginTop: "0.15rem" }}>
                Merge Sort (n log₂ n) vs quadratic sorts (n²)
              </h2>
            </div>
            <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
              Mathematical growth curves only (not measured execution time)
            </span>
          </div>

          <div className="rabit-algo-row" style={{ fontSize: "0.75rem", flexWrap: "wrap", gap: "0.6rem" }}>
            <span style={{ color: "var(--viz-state-shift, #f59e0b)", fontWeight: 600 }}>
              ● Quadratic — n² (Bubble / Selection / Insertion worst)
            </span>
            <span style={{ color: "var(--viz-state-key, #8b5cf6)", fontWeight: 600 }}>
              ● Merge Sort — n log₂ n
            </span>
            <span style={{ color: "var(--viz-state-done, #22c55e)", fontWeight: 600 }}>
              ● Linear — n
            </span>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            role="img"
            aria-label="Growth comparison chart plotting n squared, n log2 n, and linear n"
            style={{ width: "100%", height: "auto", maxHeight: "240px" }}
          >
            <line x1={padL} y1={padT} x2={padL} y2={chartH - padB} stroke="var(--border)" />
            <line x1={padL} y1={chartH - padB} x2={chartW - padR} y2={chartH - padB} stroke="var(--border)" />

            <line
              x1={currentX}
              y1={padT}
              x2={currentX}
              y2={chartH - padB}
              stroke="var(--border-strong)"
              strokeDasharray="3 3"
            />

            <polyline
              fill="none"
              stroke="var(--viz-state-shift, #f59e0b)"
              strokeWidth={2}
              points={quadPoints}
            />
            <polyline
              fill="none"
              stroke="var(--viz-state-key, #8b5cf6)"
              strokeWidth={2.5}
              points={nLogNPoints}
            />
            <polyline
              fill="none"
              stroke="var(--viz-state-done, #22c55e)"
              strokeWidth={1.75}
              points={linPoints}
            />

            <text x={padL - 6} y={padT + 8} textAnchor="end" fontSize={9.5} fill="var(--text-secondary)">
              16.4K
            </text>
            <text x={padL - 6} y={chartH - padB} textAnchor="end" fontSize={9.5} fill="var(--text-secondary)">
              0
            </text>
            <text x={padL} y={chartH - 8} textAnchor="start" fontSize={9.5} fill="var(--text-secondary)">
              n=4
            </text>
            <text x={chartW - padR} y={chartH - 8} textAnchor="end" fontSize={9.5} fill="var(--text-secondary)">
              n=128
            </text>
          </svg>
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
