"use client"

import {
  PIVOT_STRATEGY_METADATA,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"

export function QuickSortStatusPanel({
  state,
  initialValues,
}: {
  state: UniversalVisualizationState
  initialValues: readonly number[]
}) {
  const n = state.items.length
  const activeFrame = state.recursionFrames[state.recursionFrames.length - 1]
  const partition = state.partitionState
  const strategyLabel = state.pivotStrategy
    ? PIVOT_STRATEGY_METADATA[state.pivotStrategy].label
    : "Last element"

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
          gap: "0.6rem",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div className="rabit-algo-row" style={{ flexWrap: "wrap", gap: "0.5rem 0.75rem" }}>
          <span className="rabit-algo-kicker">Partition &amp; stack</span>
          <strong style={{ fontSize: "0.84rem" }}>
            {activeFrame
              ? `${activeFrame.functionName}(${activeFrame.lo}, ${activeFrame.hi})`
              : state.phase === "completed"
                ? "Completed (stack empty)"
                : `Ready (${strategyLabel})`}
          </strong>
          {partition && (
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              pivot={partition.pivotValue} · i={partition.i} · j=
              {partition.scanExhausted ? "done" : partition.j ?? "—"}
            </span>
          )}
        </div>

        <div className="rabit-algo-row" style={{ gap: "0.85rem", fontSize: "0.76rem", flexWrap: "wrap" }}>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Partition cmp: </span>
            <strong>{state.metrics.comparisons}</strong>
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Pivot cmp: </span>
            <strong>{state.metrics.pivotComparisons}</strong>
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Swaps: </span>
            <strong>{state.metrics.swaps}</strong>
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Partitions: </span>
            <strong>{state.metrics.completedPartitions}</strong>
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Stack: </span>
            <strong>{state.recursionFrames.length}</strong> / peak{" "}
            {state.metrics.maxRecursionDepth}
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Finalized: </span>
            <strong>{state.completedIndices.length}</strong> / {n}
          </span>
        </div>
      </div>

      {state.phase === "completed" && (
        <div
          role="status"
          data-testid="quick-completion-banner"
          style={{
            padding: "0.65rem 0.9rem",
            borderRadius: "10px",
            border: "1px solid var(--viz-state-done)",
            background: "color-mix(in srgb, var(--viz-state-done) 10%, var(--surface))",
            fontSize: "0.82rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.25rem",
          }}
        >
          <div>
            <strong>Quick Sort ({strategyLabel}) finished cleanly:</strong> Call stack empty, all{" "}
            {n} positions finalized. Recorded {state.metrics.comparisons} partition comparisons,{" "}
            {state.metrics.pivotComparisons} pivot-selection comparisons, {state.metrics.swaps} physical swaps (
            {state.metrics.writes} main-array writes), {state.metrics.completedPartitions} partitions,{" "}
            {state.metrics.recursiveCalls} recursive calls, peak stack depth {state.metrics.maxRecursionDepth}.
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
            Original: [{initialValues.join(", ")}] → Sorted: [{state.items.map((x) => x.value).join(", ")}]
          </div>
        </div>
      )}
    </div>
  )
}
