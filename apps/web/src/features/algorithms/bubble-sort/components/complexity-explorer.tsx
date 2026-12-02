"use client"

import { computeTheoreticalBubbleSortMetrics } from "@rabit/algorithm-engine"
import { MarkdownRenderer } from "@rabit/content"
import { Slider } from "@rabit/ui"
import { useState } from "react"

const COMPLEXITY_MATH_MD = String.raw`### Mathematical analysis

For an input of length $n \ge 2$:

- **Standard comparisons**: $\sum_{i=0}^{n-2}(n - i - 1) = \frac{n(n - 1)}{2} \in O(n^2)$
- **Optimized best case** (already sorted): $n - 1 \in O(n)$ comparisons and $0$ swaps
- **Worst case** (strictly descending): $\frac{n(n - 1)}{2}$ comparisons and $\frac{n(n - 1)}{2}$ swaps
- **Swap invariant**: Total adjacent swaps always equal the initial **inversion count** $|\{(i, j) \mid i < j \text{ and } a[i] > a[j]\}|$
- **Auxiliary space**: $O(1)$ for the canonical in-place sorting algorithm (excluding defensive copies and visualization trace storage).`

export function BubbleSortComplexityExplorer({
  initialSize = 16,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(
    Math.max(2, Math.min(128, Math.floor(initialSize))),
  )
  const metrics = computeTheoreticalBubbleSortMetrics(size)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          <div className="rabit-algo-header-bar">
            <div>
              <span className="rabit-algo-kicker">
                Theoretical operation explorer
              </span>
              <h2 className="rabit-algo-title" style={{ marginTop: "0.15rem" }}>
                Array size: {metrics.n} elements
              </h2>
            </div>
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              Mathematical comparison counts (not runtime ms benchmarks)
            </span>
          </div>

          <Slider
            label="Complexity explorer array size"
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
              <span className="rabit-algo-kicker">Standard Bubble Sort</span>
              <span className="rabit-algo-metric-val">
                {metrics.standardComparisons.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Always n(n - 1) / 2 comparisons
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Optimized — worst case</span>
              <span className="rabit-algo-metric-val">
                {metrics.optimizedWorstComparisons.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Strictly descending input
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Optimized — best case</span>
              <span className="rabit-algo-metric-val">
                {metrics.optimizedBestComparisons.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Already sorted (n - 1)
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Best-case savings</span>
              <span className="rabit-algo-metric-val">
                {metrics.potentialBestSavingsPct}%
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Fewer comparisons vs standard
              </span>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.84rem",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "0.45rem" }}>Property</th>
                  <th style={{ textAlign: "left", padding: "0.45rem" }}>Standard</th>
                  <th style={{ textAlign: "left", padding: "0.45rem" }}>Optimized</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.45rem" }}>Best time</td>
                  <td style={{ padding: "0.45rem" }}><code>O(n²)</code></td>
                  <td style={{ padding: "0.45rem" }}><code>O(n)</code></td>
                </tr>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.45rem" }}>Average time</td>
                  <td style={{ padding: "0.45rem" }}><code>O(n²)</code></td>
                  <td style={{ padding: "0.45rem" }}><code>O(n²)</code></td>
                </tr>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.45rem" }}>Worst time</td>
                  <td style={{ padding: "0.45rem" }}><code>O(n²)</code></td>
                  <td style={{ padding: "0.45rem" }}><code>O(n²)</code></td>
                </tr>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.45rem" }}>Auxiliary space (algorithm)</td>
                  <td style={{ padding: "0.45rem" }}><code>O(1)</code></td>
                  <td style={{ padding: "0.45rem" }}><code>O(1)</code></td>
                </tr>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.45rem" }}>Stable / In-place</td>
                  <td style={{ padding: "0.45rem" }}>Yes / Yes</td>
                  <td style={{ padding: "0.45rem" }}>Yes / Yes</td>
                </tr>
                <tr>
                  <td style={{ padding: "0.45rem" }}>Adaptive (early exit)</td>
                  <td style={{ padding: "0.45rem" }}>No</td>
                  <td style={{ padding: "0.45rem" }}>Yes</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rabit-algo-frame">
        <div className="rabit-algo-surface">
          <MarkdownRenderer source={COMPLEXITY_MATH_MD} />
        </div>
      </div>
    </div>
  )
}
