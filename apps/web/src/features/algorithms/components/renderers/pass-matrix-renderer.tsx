"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

export function PassMatrixRenderer({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const rows = state.passMatrixRows

  if (rows.length === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Complete at least one pass to inspect pass matrix snapshots.
      </p>
    )
  }

  const hasInsertionRows = rows.some((r) => r.shiftsInPass !== undefined)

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
      aria-label="Pass completion matrix"
    >
      <p
        style={{
          margin: 0,
          fontSize: "0.78rem",
          color: "var(--text-secondary)",
        }}
      >
        Each row records the exact array state emitted at pass completion. Select
        any row to seek directly to that pass checkpoint.
      </p>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontVariantNumeric: "tabular-nums",
          fontSize: "0.82rem",
        }}
      >
        <thead>
          <tr>
            <th style={{ textAlign: "left", padding: "0.35rem 0.5rem", color: "var(--text-secondary)" }}>
              Checkpoint
            </th>
            {rows[0]!.values.map((_, idx) => (
              <th
                key={idx}
                style={{
                  textAlign: "center",
                  padding: "0.35rem 0.45rem",
                  color: "var(--text-secondary)",
                  fontWeight: 500,
                }}
              >
                [{idx}]
              </th>
            ))}
            <th style={{ textAlign: "right", padding: "0.35rem 0.5rem", color: "var(--text-secondary)" }}>
              {hasInsertionRows ? "Pass action" : "Swapped"}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const clickable = typeof onSeekStep === "function"
            return (
              <tr
                key={`${row.passNumber}:${row.stepIndex}`}
                onClick={() => clickable && onSeekStep(row.stepIndex)}
                style={{
                  cursor: clickable ? "pointer" : "default",
                  borderTop: "1px solid var(--border)",
                }}
              >
                <td style={{ padding: "0.42rem 0.5rem", fontWeight: 600 }}>
                  {row.label}
                </td>
                {row.values.map((val, idx) => {
                  const prefixSettled =
                    row.sortedPrefixLength !== undefined &&
                    idx < row.sortedPrefixLength
                  const settled = idx >= row.sortedFromIndex || prefixSettled
                  const isPrefixBoundary =
                    row.sortedPrefixLength !== undefined &&
                    row.sortedPrefixLength > 0 &&
                    row.sortedPrefixLength < row.values.length &&
                    idx === row.sortedPrefixLength - 1
                  return (
                    <td
                      key={idx}
                      style={{
                        textAlign: "center",
                        padding: "0.38rem 0.45rem",
                        fontWeight: settled ? 650 : 500,
                        background: settled
                          ? "color-mix(in srgb, var(--viz-state-done) 14%, transparent)"
                          : undefined,
                        borderLeft:
                          idx === row.sortedFromIndex && row.sortedFromIndex > 0
                            ? "2px dashed var(--viz-state-done)"
                            : undefined,
                        borderRight: isPrefixBoundary
                          ? "2px dashed var(--viz-state-done)"
                          : undefined,
                      }}
                    >
                      {val}
                    </td>
                  )
                })}
                <td
                  style={{
                    textAlign: "right",
                    padding: "0.42rem 0.5rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {row.swapped === null
                    ? "—"
                    : row.shiftsInPass !== undefined
                      ? `key ${row.insertedKey} → [${row.insertionIndex}] (${row.shiftsInPass}sh, ${row.comparisonsInPass ?? 0}cmp)`
                      : row.selectedSwap
                        ? `Swap [${row.selectedSwap[0]} ⇄ ${row.selectedSwap[1]}]`
                        : row.swapped
                          ? "Yes"
                          : row.sortedPrefixLength !== undefined
                            ? "Skipped"
                            : "No (exit)"}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
