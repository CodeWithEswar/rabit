"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

export function MinimumCandidatePanel({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const n = state.items.length
  const maxPasses = state.totalPossiblePasses
  const completedPasses = state.completedPasses
  const minItem =
    state.minIndex !== null ? state.items[state.minIndex] : undefined
  const targetVar = state.variables["i"]?.value
  const targetIndex =
    typeof targetVar === "number" ? targetVar : Math.max(0, state.currentPass - 1)
  const scanVar = state.variables["j"]?.value
  const recentCandidateEvents = state.candidateHistory.slice(-4).reverse()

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
        }}
      >
        <div className="rabit-algo-row">
          <span className="rabit-algo-kicker">Pass progress</span>
          <strong style={{ fontSize: "0.85rem", fontVariantNumeric: "tabular-nums" }}>
            {state.currentPass > 0
              ? `Pass ${state.currentPass} of ${maxPasses}`
              : maxPasses > 0
                ? `0 of ${maxPasses} passes`
                : "0 passes required"}
          </strong>
          <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            Completed: {completedPasses} · Sorted prefix:{" "}
            {state.sortedPrefixLength}/{n}
          </span>
        </div>

        <div className="rabit-algo-row" style={{ gap: "0.75rem", fontSize: "0.78rem" }}>
          <span data-testid="selection-min-indicator">
            <span style={{ color: "var(--text-secondary)" }}>Candidate: </span>
            {state.minIndex !== null && minItem !== undefined ? (
              <strong style={{ color: "var(--viz-state-write)", fontVariantNumeric: "tabular-nums" }}>
                minIndex = {state.minIndex} (val {minItem.value})
              </strong>
            ) : (
              <span style={{ color: "var(--text-secondary)" }}>—</span>
            )}
          </span>
          {state.currentPass > 0 && state.phase !== "completed" && (
            <span style={{ color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
              i={targetIndex}
              {typeof scanVar === "number" ? ` · j=${scanVar}` : ""}
            </span>
          )}
        </div>
      </div>

      {recentCandidateEvents.length > 0 && (
        <div
          className="rabit-algo-surface"
          style={{
            padding: "0.55rem 0.9rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.45rem",
          }}
        >
          <span className="rabit-algo-kicker" style={{ marginRight: "0.25rem" }}>
            Candidate updates ({state.candidateUpdatesCount})
          </span>
          {recentCandidateEvents.map((entry) => (
            <button
              key={`${entry.stepIndex}:${entry.kind}:${entry.candidateIndex}`}
              type="button"
              onClick={() => onSeekStep?.(entry.stepIndex)}
              disabled={!onSeekStep}
              style={{
                border: "1px solid var(--border)",
                borderRadius: "999px",
                padding: "0.2rem 0.55rem",
                fontSize: "0.72rem",
                background: "var(--surface)",
                color: "var(--foreground)",
                cursor: onSeekStep ? "pointer" : "default",
                fontVariantNumeric: "tabular-nums",
              }}
              title={entry.note}
            >
              P{entry.passNumber}: {entry.kind} min={entry.candidateIndex} ({entry.candidateValue})
            </button>
          ))}
        </div>
      )}

      {state.phase === "completed" && (
        <div
          role="status"
          data-testid="selection-completion-banner"
          style={{
            padding: "0.65rem 0.9rem",
            borderRadius: "10px",
            border: "1px solid var(--viz-state-done)",
            background: "color-mix(in srgb, var(--viz-state-done) 10%, var(--surface))",
            fontSize: "0.82rem",
          }}
        >
          <strong>Sorted prefix covers all {n} elements:</strong> Completed{" "}
          {state.metrics.comparisons} comparisons, {state.metrics.swaps} swaps (
          {state.metrics.skippedSwaps} self-swaps skipped), and{" "}
          {state.metrics.candidateUpdates} candidate updates.
        </div>
      )}
    </div>
  )
}
