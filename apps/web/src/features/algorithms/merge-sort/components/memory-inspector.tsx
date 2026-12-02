"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

/**
 * Displays live recursion depth, active half-open range/midpoint,
 * logical auxiliary buffer memory counters, compact live merge buffers,
 * and final completion summary.
 */
export function MergeStatusPanel({
  state,
  initialValues,
}: {
  state: UniversalVisualizationState
  initialValues: readonly number[]
}) {
  const n = state.items.length
  const activeFrame = state.recursionFrames[state.recursionFrames.length - 1]
  const merge = state.mergeState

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
          <span className="rabit-algo-kicker">Recursion &amp; memory</span>
          <strong style={{ fontSize: "0.84rem" }}>
            {activeFrame
              ? `${activeFrame.functionName}(${activeFrame.lo}, ${activeFrame.hi})`
              : state.phase === "completed"
                ? "Completed (stack empty)"
                : "Ready (depth 0)"}
          </strong>
          {state.activeMidpoint !== null && state.activeRangeBounds && (
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              mid = {state.activeMidpoint} → [{state.activeRangeBounds[0]}, {state.activeMidpoint}) + [
              {state.activeMidpoint}, {state.activeRangeBounds[1]})
            </span>
          )}
        </div>

        <div className="rabit-algo-row" style={{ gap: "0.7rem", fontSize: "0.76rem", flexWrap: "wrap" }}>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Stack: </span>
            <strong>{state.recursionFrames.length}</strong> / peak {state.metrics.maxRecursionDepth}
          </span>
          <span title="Logical temporary element slots currently allocated (not physical JS heap bytes)">
            <span style={{ color: "var(--text-secondary)" }}>Aux slots: </span>
            <strong>{state.currentAuxiliarySlots}</strong> (peak {state.peakAuxiliarySlots})
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Merges: </span>
            <strong>{state.metrics.completedMerges}</strong> / {Math.max(0, n - 1)}
          </span>
        </div>
      </div>

      {/* Compact inline auxiliary buffer strip when merging in another canvas mode */}
      {merge && (
        <div
          className="rabit-algo-surface"
          data-testid="compact-aux-memory-strip"
          style={{
            padding: "0.55rem 0.9rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            fontSize: "0.76rem",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.45rem" }}>
            <span className="rabit-algo-kicker">Active merge [{merge.lo}, {merge.hi})</span>
            <span className="rabit-algo-meta-chip">
              L[{merge.i}/{merge.leftBuffer.length}]: [{merge.leftBuffer.map((x) => x.value).join(", ")}]
            </span>
            <span className="rabit-algo-meta-chip">
              R[{merge.j}/{merge.rightBuffer.length}]: [{merge.rightBuffer.map((x) => x.value).join(", ")}]
            </span>
          </div>
          <span style={{ color: "var(--text-secondary)" }}>
            Writing a[k={merge.k}] · Main writes: {state.metrics.writes} · Aux writes: {state.metrics.auxiliaryWrites}
          </span>
        </div>
      )}

      {state.phase === "completed" && (
        <div
          role="status"
          data-testid="merge-completion-banner"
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
            <strong>Root call returned cleanly:</strong> Call stack empty, auxiliary buffers released ({state.currentAuxiliarySlots} active slots). Executed{" "}
            {state.metrics.comparisons} comparisons, {state.metrics.writes} main-array writes, {state.metrics.auxiliaryWrites} aux-buffer writes,{" "}
            {state.metrics.completedMerges} merges, {state.metrics.recursiveCalls} recursive calls ({state.metrics.baseCases} base cases), peak stack {state.metrics.maxRecursionDepth}, peak aux slots {state.peakAuxiliarySlots}.
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
            Original: [{initialValues.join(", ")}] → Sorted: [{state.items.map((x) => x.value).join(", ")}]
          </div>
        </div>
      )}
    </div>
  )
}
