"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

export function PassIndicator({
  state,
  initialValues,
}: {
  state: UniversalVisualizationState
  initialValues: readonly number[]
}) {
  const isOptimized = state.variant !== "standard"
  const n = state.items.length
  const maxPasses = state.totalPossiblePasses
  const completedPasses = state.completedPasses
  const standardCmp = n <= 1 ? 0 : (n * (n - 1)) / 2
  const savedCmp = Math.max(0, standardCmp - state.metrics.comparisons)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
      <div
        className="rabit-algo-surface"
        style={{
          padding: "0.65rem 0.9rem",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}
      >
        <div className="rabit-algo-row">
          <span className="rabit-algo-kicker">Pass progress</span>
          <strong style={{ fontSize: "0.85rem", fontVariantNumeric: "tabular-nums" }}>
            {state.currentPass > 0
              ? `Pass ${state.currentPass} of ${isOptimized ? `at most ${maxPasses}` : maxPasses}`
              : maxPasses > 0
                ? `0 of ${isOptimized ? `at most ${maxPasses}` : maxPasses} passes`
                : "0 passes required"}
          </strong>
          <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            Completed: {completedPasses} · Sorted suffix:{" "}
            {n - state.sortedFromIndex}/{n}
          </span>
        </div>

        {isOptimized && (
          <span
            style={{
              fontSize: "0.75rem",
              color: "var(--text-secondary)",
            }}
          >
            {state.swappedInPass === null
              ? "Early-exit enabled"
              : state.swappedInPass
                ? "swapped = true (continues)"
                : "swapped = false (no swaps yet)"}
          </span>
        )}
      </div>

      {isOptimized && state.earlyExited && (
        <div
          role="status"
          data-testid="early-exit-banner"
          style={{
            padding: "0.65rem 0.9rem",
            borderRadius: "10px",
            border: "1px solid var(--viz-state-done)",
            background: "color-mix(in srgb, var(--viz-state-done) 10%, var(--surface))",
            fontSize: "0.82rem",
          }}
        >
          <strong>Early termination triggered:</strong> No swaps were required
          in pass {completedPasses}. The array is already sorted, so the
          remaining passes can be skipped.
        </div>
      )}

      {state.phase === "completed" && (
        <div
          className="rabit-algo-surface"
          data-testid="completion-summary-banner"
          style={{
            padding: "0.75rem 0.95rem",
            borderColor: "var(--viz-state-done)",
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
            fontSize: "0.82rem",
          }}
        >
          <div className="rabit-algo-row" style={{ justifyContent: "space-between" }}>
            <strong style={{ color: "var(--viz-state-done)" }}>
              Execution summary
            </strong>
            <span style={{ color: "var(--text-secondary)" }}>
              Variant: {isOptimized ? "Optimized (early exit)" : "Standard"}
            </span>
          </div>
          <div className="rabit-algo-row" style={{ gap: "1rem" }}>
            <span>
              Input: <code>[{initialValues.join(", ")}]</code>
            </span>
            <span>
              Sorted:{" "}
              <code>[{state.items.map((x) => x.value).join(", ")}]</code>
            </span>
          </div>
          <div className="rabit-algo-row" style={{ gap: "1rem", color: "var(--text-secondary)" }}>
            <span>Comparisons: {state.metrics.comparisons}</span>
            <span>Swaps: {state.metrics.swaps}</span>
            <span>Completed passes: {completedPasses}</span>
            {isOptimized && standardCmp > 0 && (
              <span>
                Comparisons saved vs standard: <strong>{savedCmp}</strong>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
