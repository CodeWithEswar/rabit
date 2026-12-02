"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

/**
 * Compact table timeline derived exclusively from completed key-insertion events.
 * Clicking any completed pass row seeks directly to that execution checkpoint.
 */
export function InsertionHistoryRenderer({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const entries = state.insertionHistory

  if (entries.length === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: 0 }}>
        Step through execution to record each extracted key, shift count, and final insertion position.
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
      aria-label="Insertion history timeline"
    >
      <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--text-secondary)" }}>
        Chronological log of completed insertions up to the current step. Click any row to seek to that insertion.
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
              Key
            </th>
            <th style={{ textAlign: "left", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Move
            </th>
            <th style={{ textAlign: "right", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Cmp
            </th>
            <th style={{ textAlign: "right", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Shifts
            </th>
            <th style={{ textAlign: "right", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Writes
            </th>
            <th style={{ textAlign: "left", padding: "0.35rem 0.5rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              Prefix after pass
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const clickable = typeof onSeekStep === "function"
            const prefixSlice = entry.snapshot.slice(0, entry.passNumber + 1)
            return (
              <tr
                key={`${entry.passNumber}:${entry.stepIndex}`}
                onClick={() => clickable && onSeekStep(entry.stepIndex)}
                style={{
                  cursor: clickable ? "pointer" : "default",
                  borderTop: "1px solid var(--border)",
                  background:
                    entry.shifts > 0
                      ? "color-mix(in srgb, var(--viz-state-shift) 8%, transparent)"
                      : undefined,
                }}
              >
                <td style={{ padding: "0.38rem 0.5rem", fontWeight: 600, whiteSpace: "nowrap" }}>
                  Pass {entry.passNumber}
                </td>
                <td style={{ padding: "0.38rem 0.5rem", fontWeight: 650, color: "var(--viz-state-key, var(--foreground))", whiteSpace: "nowrap" }}>
                  {entry.keyValue} #{entry.keyInitialIndex}
                </td>
                <td style={{ padding: "0.38rem 0.5rem", fontFamily: "var(--font-mono)", whiteSpace: "nowrap" }}>
                  [{entry.originalPassIndex}] → [{entry.insertionIndex}]
                </td>
                <td style={{ padding: "0.38rem 0.5rem", textAlign: "right" }}>
                  {entry.comparisons}
                </td>
                <td style={{ padding: "0.38rem 0.5rem", textAlign: "right", fontWeight: entry.shifts > 0 ? 650 : 400 }}>
                  {entry.shifts}
                </td>
                <td style={{ padding: "0.38rem 0.5rem", textAlign: "right" }}>
                  {entry.writes}
                </td>
                <td style={{ padding: "0.38rem 0.5rem", fontFamily: "var(--font-mono)", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                  [{prefixSlice.join(", ")}]
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
