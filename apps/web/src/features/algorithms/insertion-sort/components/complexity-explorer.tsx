"use client"

import {
  computeInversionCount,
  computeTheoreticalInsertionSortMetrics,
  generateExecutionTrace,
  insertionSortAlgorithm,
  parseNumericArrayText,
} from "@rabit/algorithm-engine"
import { MarkdownRenderer } from "@rabit/content"
import { Button, Input, Slider } from "@rabit/ui"
import { useMemo, useState } from "react"

const INSERTION_COMPLEXITY_MD = String.raw`### Mathematical analysis

Let $n \ge 1$ be the array length, $P = \max(0, n - 1)$ the outer pass count, and $I = |\{(p, q) : 0 \le p < q < n,\; a[p] > a[q]\}|$ the initial inversion count:

- **Exact shift identity**:
  $$\text{Shifts} = I, \qquad \text{Insertions} = P, \qquad \text{Array writes} = I + P$$
- **Best case** (already sorted, $I = 0$): $P = n - 1$ comparisons, $0$ shifts, $n - 1$ insertion writes $\in \Theta(n)$.
- **Worst case** (strictly decreasing distinct elements, $I = \frac{n(n - 1)}{2}$):
  $$\text{Comparisons} = \frac{n(n - 1)}{2}, \qquad \text{Shifts} = \frac{n(n - 1)}{2}, \qquad \text{Writes} = \frac{n(n - 1)}{2} + (n - 1) \in \Theta(n^2)$$
- **Auxiliary space**: $O(1)$ for loop variables ($key$, $i$, $j$) excluding the defensive input copy and visualization trace history.`

export function InsertionSortComplexityExplorer({
  initialSize = 16,
  workspaceValues = [5, 2, 4, 6, 1, 3],
}: {
  initialSize?: number
  workspaceValues?: readonly number[]
}) {
  const [size, setSize] = useState(
    Math.max(2, Math.min(128, Math.floor(initialSize))),
  )
  const metrics = computeTheoreticalInsertionSortMetrics(size)

  const [invDraft, setInvDraft] = useState(() =>
    workspaceValues.length > 0 ? workspaceValues.join(", ") : "5, 2, 4, 6, 1, 3",
  )
  const [invValues, setInvValues] = useState<number[]>(() =>
    workspaceValues.length > 0 ? [...workspaceValues] : [5, 2, 4, 6, 1, 3],
  )
  const [invError, setInvError] = useState<string | null>(null)

  const inversionAnalysis = useMemo(() => {
    const pairs: Array<{ p: number; q: number; a: number; b: number }> = []
    for (let p = 0; p < invValues.length; p++) {
      for (let q = p + 1; q < invValues.length; q++) {
        if (invValues[p]! > invValues[q]!) {
          pairs.push({ p, q, a: invValues[p]!, b: invValues[q]! })
        }
      }
    }
    const out = generateExecutionTrace(insertionSortAlgorithm, { values: invValues })
    const actual = out.ok ? out.trace.finalMetrics : null
    const maxShifts = computeTheoreticalInsertionSortMetrics(invValues.length).maxInversions
    return {
      inversions: computeInversionCount(invValues),
      samplePairs: pairs.slice(0, 12),
      totalPairs: pairs.length,
      maxShifts,
      actual,
    }
  }, [invValues])

  const handleAnalyzeInversions = () => {
    const parsed = parseNumericArrayText(invDraft, {
      minLength: 0,
      maxLength: 32,
      minValue: -999,
      maxValue: 999,
      integerOnly: true,
    })
    if (!parsed.ok) {
      setInvError(parsed.error)
      return
    }
    setInvError(null)
    setInvValues(parsed.values)
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Interactive array-size theoretical scaling explorer */}
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          <div className="rabit-algo-header-bar">
            <div>
              <span className="rabit-algo-kicker">
                Theoretical complexity explorer
              </span>
              <h2 className="rabit-algo-title" style={{ marginTop: "0.15rem" }}>
                Array size: {metrics.n} elements
              </h2>
            </div>
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              Mathematical operation counts (not measured runtime ms)
            </span>
          </div>

          <Slider
            label="Insertion Sort complexity explorer array size"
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
              <span className="rabit-algo-kicker">Best-case comparisons</span>
              <span className="rabit-algo-metric-val">
                {metrics.bestComparisons.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                O(n): 1 comparison per pass (n - 1)
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Worst-case comparisons</span>
              <span className="rabit-algo-metric-val">
                {metrics.worstComparisons.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                n(n - 1) / 2 on reversed distinct input
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Worst-case shifts / max I</span>
              <span className="rabit-algo-metric-val">
                {metrics.worstShifts.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Max possible inversions n(n - 1) / 2
              </span>
            </div>

            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Worst-case writes</span>
              <span className="rabit-algo-metric-val">
                {metrics.worstWrites.toLocaleString()}
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Shifts + {metrics.insertions.toLocaleString()} key insertions
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live inversion-count explorer */}
      <div className="rabit-algo-frame">
        <div
          className="rabit-algo-surface"
          data-testid="inversion-explorer"
          style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}
        >
          <div className="rabit-algo-header-bar">
            <div>
              <span className="rabit-algo-kicker">
                Interactive inversion-count explorer
              </span>
              <h2 className="rabit-algo-title" style={{ marginTop: "0.15rem" }}>
                Shifts always equal initial inversions I
              </h2>
            </div>
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              Pair (p, q) is an inversion whenever p &lt; q and a[p] &gt; a[q]
            </span>
          </div>

          <div className="rabit-algo-input-top">
            <Input
              aria-label="Inversion explorer array input"
              value={invDraft}
              onChange={(e) => setInvDraft(e.target.value)}
            />
            <Button size="sm" variant="primary" onClick={handleAnalyzeInversions}>
              Measure inversions
            </Button>
          </div>
          {invError && (
            <span style={{ fontSize: "0.76rem", color: "var(--destructive, #dc2626)" }}>
              {invError}
            </span>
          )}

          <div className="rabit-algo-metrics-grid">
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Inversion count I</span>
              <span className="rabit-algo-metric-val" data-testid="inversion-count-val">
                {inversionAnalysis.inversions}
              </span>
            </div>
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Actual shifts</span>
              <span className="rabit-algo-metric-val">
                {inversionAnalysis.actual?.shifts ?? 0}
              </span>
            </div>
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Actual comparisons</span>
              <span className="rabit-algo-metric-val">
                {inversionAnalysis.actual?.comparisons ?? 0}
              </span>
            </div>
            <div className="rabit-algo-metric-card">
              <span className="rabit-algo-kicker">Theoretical max shifts</span>
              <span className="rabit-algo-metric-val">
                {inversionAnalysis.maxShifts}
              </span>
            </div>
          </div>

          {inversionAnalysis.totalPairs > 0 ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Inverted pairs:
              </span>
              {inversionAnalysis.samplePairs.map((pair) => (
                <span
                  key={`${pair.p}:${pair.q}`}
                  className="rabit-algo-meta-chip"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  ({pair.a} &gt; {pair.b})
                </span>
              ))}
              {inversionAnalysis.totalPairs > inversionAnalysis.samplePairs.length && (
                <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                  +{inversionAnalysis.totalPairs - inversionAnalysis.samplePairs.length} more
                </span>
              )}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--viz-state-done)" }}>
              Zero inversions — input is already sorted nondecreasingly (0 shifts).
            </p>
          )}
        </div>
      </div>

      <div className="rabit-algo-frame">
        <div className="rabit-algo-surface">
          <MarkdownRenderer source={INSERTION_COMPLEXITY_MD} />
        </div>
      </div>
    </div>
  )
}
