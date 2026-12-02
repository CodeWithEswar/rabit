"use client"

import { computeInversionCount, type UniversalVisualizationState } from "@rabit/algorithm-engine"
import { Button } from "@rabit/ui"
import { useState } from "react"

/**
 * Displays live Insertion Sort pass progress, sorted-so-far vs unprocessed boundary,
 * optional monochrome Playing-Card view, clickable insertion history pills, and completion summary.
 */
export function InsertionProgressPanel({
  state,
  initialValues,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  initialValues: readonly number[]
  onSeekStep?: (stepIndex: number) => void
}) {
  const [showCardsView, setShowCardsView] = useState(false)
  const n = state.slots.length > 0 ? state.slots.length : state.items.length
  const maxPasses = state.totalPossiblePasses
  const iVar = state.variables["i"]?.value
  const jVar = state.variables["j"]?.value
  const recentInsertions = state.insertionHistory.slice(-4).reverse()
  const initialInversions = computeInversionCount(initialValues)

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
          <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
            {typeof iVar === "number" && state.phase !== "completed"
              ? `Processing element ${iVar + 1} of ${n}`
              : `Sorted so far: ${state.sortedPrefixLength}/${n}`}
          </span>
        </div>

        <div className="rabit-algo-row" style={{ gap: "0.65rem", fontSize: "0.78rem" }}>
          <span data-testid="insertion-key-indicator">
            <span style={{ color: "var(--text-secondary)" }}>Held key: </span>
            {state.heldKey ? (
              <strong style={{ color: "var(--viz-state-key, var(--foreground))", fontVariantNumeric: "tabular-nums" }}>
                {state.heldKey.value} (hole [{state.holeIndex ?? "—"}])
              </strong>
            ) : (
              <span style={{ color: "var(--text-secondary)" }}>none</span>
            )}
          </span>
          {state.currentPass > 0 && state.phase !== "completed" && (
            <span style={{ color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
              i={typeof iVar === "number" ? iVar : state.currentPass}
              {typeof jVar === "number" ? ` · j=${jVar}` : ""}
            </span>
          )}
          <Button
            size="sm"
            variant={showCardsView ? "primary" : "outline"}
            onClick={() => setShowCardsView((v) => !v)}
          >
            {showCardsView ? "Hide playing cards" : "Playing-card hand"}
          </Button>
        </div>
      </div>

      {/* Monochrome playing-card intuition derived from exact canonical slots & heldKey */}
      {showCardsView && n > 0 && (
        <div
          className="rabit-algo-surface"
          role="region"
          aria-label="Playing-card insertion analogy"
          style={{
            padding: "0.75rem 0.9rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.6rem",
          }}
        >
          <div className="rabit-algo-header-bar">
            <span className="rabit-algo-kicker">
              Playing-card analogy · Sorted hand vs held card
            </span>
            <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
              Cards already arranged shift right as you scan left for your held card&apos;s spot
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "0.45rem",
            }}
          >
            {(state.slots.length > 0 ? state.slots : state.items).map((slot, idx) => {
              const inPrefix = idx < state.sortedPrefixLength
              if (!slot) {
                return (
                  <div
                    key={`card-hole-${idx}`}
                    style={{
                      width: "44px",
                      height: "62px",
                      borderRadius: "8px",
                      border: "1.5px dashed var(--viz-state-shift, var(--border-strong))",
                      background: "var(--surface)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.62rem",
                      color: "var(--text-secondary)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <span>SLOT</span>
                    <span>[{idx}]</span>
                  </div>
                )
              }
              return (
                <div
                  key={`card-${slot.id}`}
                  style={{
                    width: "44px",
                    height: "62px",
                    borderRadius: "8px",
                    border: inPrefix
                      ? "1.5px solid var(--viz-state-done)"
                      : "1px solid var(--border)",
                    background: inPrefix
                      ? "color-mix(in srgb, var(--viz-state-done) 10%, var(--surface-elevated))"
                      : "var(--surface-elevated)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.3rem 0.25rem",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  <span style={{ fontSize: "0.58rem", color: "var(--text-secondary)" }}>
                    {inPrefix ? "HAND" : `[${idx}]`}
                  </span>
                  <strong style={{ fontSize: "0.95rem" }}>{slot.value}</strong>
                  <span style={{ fontSize: "0.56rem", color: "var(--text-secondary)" }}>
                    #{slot.initialIndex}
                  </span>
                </div>
              )
            })}

            {state.heldKey && (
              <div
                style={{
                  marginLeft: "0.35rem",
                  paddingLeft: "0.65rem",
                  borderLeft: "1px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.45rem",
                }}
              >
                <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                  In hand:
                </span>
                <div
                  style={{
                    width: "48px",
                    height: "64px",
                    borderRadius: "8px",
                    border: "2px solid var(--viz-state-key, var(--primary))",
                    background: "color-mix(in srgb, var(--viz-state-key, var(--primary)) 14%, var(--surface-elevated))",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.3rem",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  <span style={{ fontSize: "0.58rem", fontWeight: 700 }}>KEY</span>
                  <strong style={{ fontSize: "1rem" }}>{state.heldKey.value}</strong>
                  <span style={{ fontSize: "0.56rem", color: "var(--text-secondary)" }}>
                    #{state.heldKey.initialIndex}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {recentInsertions.length > 0 && (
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
            Completed insertions ({state.insertionHistory.length})
          </span>
          {recentInsertions.map((entry) => (
            <button
              key={`${entry.passNumber}:${entry.stepIndex}`}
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
            >
              P{entry.passNumber}: {entry.keyValue} [{entry.originalPassIndex}→{entry.insertionIndex}] ({entry.shifts}sh)
            </button>
          ))}
        </div>
      )}

      {state.phase === "completed" && (
        <div
          role="status"
          data-testid="insertion-completion-banner"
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
            <strong>Sorted prefix expanded across all {n} elements:</strong> No held key or open slot remains. Completed{" "}
            {state.metrics.comparisons} comparisons, {state.metrics.shifts} shifts (= {initialInversions} initial inversions),{" "}
            {state.metrics.insertions} insertions, and {state.metrics.writes} total writes.
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
            Original: [{initialValues.join(", ")}] → Sorted: [{state.items.map((x) => x.value).join(", ")}]
          </div>
        </div>
      )}
    </div>
  )
}
