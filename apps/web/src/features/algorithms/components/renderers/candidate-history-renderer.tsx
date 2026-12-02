"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

const KIND_LABELS: Record<string, string> = {
  initialized: "Init candidate",
  updated: "Candidate updated",
  retained: "Retained",
  selected: "Confirmed min",
  swapped: "Swapped",
  skipped: "Swap skipped",
}

export function CandidateHistoryRenderer({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const entries = state.candidateHistory

  if (entries.length === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: 0 }}>
        Step through execution to inspect minimum-candidate initialization, updates, confirmations, and swaps.
      </p>
    )
  }

  return (
    <div
      style={{
        width: "100%",
        overflowX: "auto",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
      }}
      role="region"
      aria-label="Minimum candidate history timeline"
    >
      <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--text-secondary)" }}>
        Click any candidate event row to seek directly to that execution step.
      </p>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontVariantNumeric: "tabular-nums",
          fontSize: "0.8rem",
        }}
      >
        <thead>
          <tr>
            <th style={{ textAlign: "left", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Pass
            </th>
            <th style={{ textAlign: "left", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Event
            </th>
            <th style={{ textAlign: "left", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Candidate
            </th>
            <th style={{ textAlign: "left", padding: "0.35rem 0.5rem", color: "var(--text-secondary)" }}>
              Detail
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const clickable = typeof onSeekStep === "function"
            const isUpdate = entry.kind === "updated"
            const isSwap = entry.kind === "swapped"
            return (
              <tr
                key={`${entry.stepIndex}:${entry.kind}:${entry.candidateIndex}`}
                onClick={() => clickable && onSeekStep(entry.stepIndex)}
                style={{
                  cursor: clickable ? "pointer" : "default",
                  borderTop: "1px solid var(--border)",
                  background: isSwap
                    ? "color-mix(in srgb, var(--viz-state-swap) 10%, transparent)"
                    : isUpdate
                      ? "color-mix(in srgb, var(--viz-state-write) 10%, transparent)"
                      : undefined,
                }}
              >
                <td style={{ padding: "0.38rem 0.5rem", fontWeight: 600, whiteSpace: "nowrap" }}>
                  Pass {entry.passNumber}
                </td>
                <td style={{ padding: "0.38rem 0.5rem", whiteSpace: "nowrap" }}>
                  <span
                    style={{
                      fontWeight: 600,
                      color: isSwap
                        ? "var(--viz-state-swap)"
                        : isUpdate
                          ? "var(--viz-state-write)"
                          : "var(--foreground)",
                    }}
                  >
                    {KIND_LABELS[entry.kind] ?? entry.kind}
                  </span>
                </td>
                <td style={{ padding: "0.38rem 0.5rem", fontFamily: "var(--font-mono)", whiteSpace: "nowrap" }}>
                  a[{entry.candidateIndex}] = {entry.candidateValue}
                </td>
                <td style={{ padding: "0.38rem 0.5rem", color: "var(--text-secondary)" }}>
                  {entry.note}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
