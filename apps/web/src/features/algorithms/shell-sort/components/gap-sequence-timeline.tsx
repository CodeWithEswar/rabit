"use client"

import type { ShellSortState } from "@rabit/algorithm-engine"

export function GapSequenceTimeline({
  shellState,
  onSeekStep,
}: {
  shellState: ShellSortState
  onSeekStep?: (stepIndex: number) => void
}) {
  const { gapSequence, completedGaps, currentGap, passHistory, phase } = shellState

  if (gapSequence.length === 0) {
    return (
      <div className="rabit-shell-timeline" aria-label="Empty gap sequence">
        <span className="rabit-algo-kicker">Gap timeline</span>
        <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          No gap passes required for n &le; 1.
        </span>
      </div>
    )
  }

  return (
    <div className="rabit-shell-timeline" aria-label="Decreasing gap schedule">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.45rem",
        }}
      >
        <span className="rabit-algo-kicker">Gap reduction schedule</span>
        <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
          {phase === "completed"
            ? "All gap passes verified"
            : currentGap !== null
              ? `Active stride h = ${currentGap}`
              : "Ready to execute"}
        </span>
      </div>

      <div className="rabit-shell-timeline-track">
        {gapSequence.map((gap, idx) => {
          const isCompleted = completedGaps.includes(gap)
          const isCurrent = phase !== "completed" && currentGap === gap
          const historyRow = passHistory.find((entry) => entry.gap === gap)
          return (
            <div key={`${gap}-${idx}`} className="rabit-shell-timeline-node">
              <button
                type="button"
                className="rabit-shell-gap-pill"
                data-status={
                  isCurrent ? "active" : isCompleted ? "completed" : "pending"
                }
                disabled={!historyRow || !onSeekStep}
                title={
                  historyRow
                    ? `Jump to completion of h = ${gap} (${historyRow.comparisons} cmp, ${historyRow.shifts} shifts)`
                    : `Gap pass h = ${gap}`
                }
                onClick={() => {
                  if (historyRow && onSeekStep) {
                    onSeekStep(historyRow.stepIndex)
                  }
                }}
              >
                <span className="rabit-shell-gap-pill-val">h = {gap}</span>
                <span className="rabit-shell-gap-pill-state">
                  {isCurrent
                    ? "Active"
                    : isCompleted
                      ? "✓ h-sorted"
                      : `Pass ${idx + 1}`}
                </span>
              </button>
              {idx < gapSequence.length - 1 && (
                <span
                  aria-hidden="true"
                  style={{ color: "var(--text-secondary)", fontSize: "0.78rem" }}
                >
                  &rarr;
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
