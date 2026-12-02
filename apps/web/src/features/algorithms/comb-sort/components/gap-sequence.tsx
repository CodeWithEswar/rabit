"use client"

import { computePlannedCombGaps, type CombSortState } from "@rabit/algorithm-engine"

export function CombGapSequenceTimeline({
  elementCount,
  combState,
  onSeekStep,
}: {
  elementCount: number
  combState: CombSortState
  onSeekStep?: (stepIndex: number) => void
}) {
  const { initialGap, executedGaps, gap, phase, passHistory } = combState
  const planned = computePlannedCombGaps(elementCount, combState.shrinkFactor)

  if (elementCount < 2) {
    return (
      <div className="rabit-shell-timeline" aria-label="Empty Comb Sort gap sequence">
        <span className="rabit-algo-kicker">Executed gap sequence</span>
        <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          Trivial input (n &le; 1): 0 passes required.
        </span>
      </div>
    )
  }

  return (
    <div className="rabit-shell-timeline" aria-label="Comb Sort executed gap sequence">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.45rem",
        }}
      >
        <span className="rabit-algo-kicker">
          Executed gap sequence (k = {combState.shrinkFactor})
        </span>
        <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
          Planned reductions: <code>[{planned.join(" -> ")}]</code>
        </span>
      </div>

      <div className="rabit-shell-timeline-track">
        <div className="rabit-shell-timeline-node">
          <span className="rabit-shell-gap-pill" data-status="init">
            <span className="rabit-shell-gap-pill-val">{initialGap}</span>
            <span className="rabit-shell-gap-pill-state">Init</span>
          </span>
          {executedGaps.length > 0 && (
            <span aria-hidden="true" style={{ color: "var(--text-secondary)", fontSize: "0.78rem" }}>
              &rarr;
            </span>
          )}
        </div>

        {executedGaps.map((executedGap, idx) => {
          const isCurrent = phase !== "completed" && idx === executedGaps.length - 1
          const historyRow = passHistory[idx]
          const isConvergenceRepeat = executedGap === 1 && idx > 0 && executedGaps[idx - 1] === 1
          return (
            <div key={`comb-gap-${idx}-${executedGap}`} className="rabit-shell-timeline-node">
              <button
                type="button"
                className="rabit-shell-gap-pill"
                data-status={
                  isCurrent ? "active" : historyRow ? "completed" : "pending"
                }
                disabled={!historyRow || !onSeekStep}
                onClick={() => {
                  if (historyRow && onSeekStep) onSeekStep(historyRow.stepIndex)
                }}
              >
                <span className="rabit-shell-gap-pill-val">{executedGap}</span>
                <span className="rabit-shell-gap-pill-state">
                  {isCurrent
                    ? "Active"
                    : isConvergenceRepeat
                      ? "Gap-1 check"
                      : historyRow
                        ? `Pass ${idx + 1}`
                        : "Queued"}
                </span>
              </button>
              {idx < executedGaps.length - 1 && (
                <span aria-hidden="true" style={{ color: "var(--text-secondary)", fontSize: "0.78rem" }}>
                  &rarr;
                </span>
              )}
            </div>
          )
        })}

        {phase === "initialization" && executedGaps.length === 0 && (
          <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
            Next active pass begins at gap = {gap === initialGap ? planned[0] ?? 1 : gap}
          </span>
        )}
      </div>
    </div>
  )
}
