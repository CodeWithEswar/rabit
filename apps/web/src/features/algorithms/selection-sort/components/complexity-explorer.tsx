"use client"

import { computeTheoreticalSelectionSortMetrics } from "@rabit/algorithm-engine"
import { MarkdownRenderer } from "@rabit/content"
import { Slider } from "@rabit/ui"
import { useState } from "react"

const SELECTION_COMPLEXITY_MD = String.raw`### Mathematical analysis

For an input array of length $n \ge 2$:

- **Comparison count (best, average, worst)**:
  $$\sum_{i=0}^{n-2} (n - i - 1) = (n - 1) + (n - 2) + \dots + 1 = \frac{n(n - 1)}{2} \in \Theta(n^2)$$
- **Swap count bounds**:
  - **Best case** (already sorted): $0$ swaps ($\min\_index = i$ in every pass).
  - **Worst case**: at most $n - 1$ swaps $\in O(n)$ — strictly linear writes compared to Bubble Sort's $\frac{n(n - 1)}{2} \in O(n^2)$ worst-case swaps.
- **Outer passes**: always $n - 1$ passes because placing $n - 1$ smallest prefixes guarantees the last element $a[n - 1]$ is already largest.
- **Auxiliary space**: $O(1)$ for loop indices $i$, $j$, $\text{minIndex}$, and swap temporary variables in canonical in-place execution (excluding visualization trace history).`

export function SelectionSortComplexityExplorer({
  initialSize = 16,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(
    Math.max(2, Math.min(128, Math.floor(initialSize))),
  )
  const metrics = computeTheoreticalSelectionSortMetrics(size)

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
              Mathematical comparison &amp; swap bounds (non-adaptive)
            </span>
          </div>

          <Slider
            label="Selection Sort complexity explorer array size"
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
              <span className="rabit-algo-kicker">Exact comparisons</span>
              <span className="rabit-algo-metric-val">
                {metrics.comparisons.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Always n(n - 1) / 2 in all cases
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Worst-case swaps</span>
              <span className="rabit-algo-metric-val">
                {metrics.maxSwaps.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                At most n - 1 swaps vs Bubble Sort&apos;s{" "}
                {metrics.bubbleWorstSwaps.toLocaleString()}
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Best-case swaps</span>
              <span className="rabit-algo-metric-val">
                {metrics.minSwaps}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Already sorted (still {metrics.comparisons.toLocaleString()} cmp)
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Outer passes</span>
              <span className="rabit-algo-metric-val">
                {metrics.passes.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Always n - 1 prefix extensions
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="rabit-algo-frame">
        <div className="rabit-algo-surface">
          <MarkdownRenderer source={SELECTION_COMPLEXITY_MD} />
        </div>
      </div>
    </div>
  )
}
