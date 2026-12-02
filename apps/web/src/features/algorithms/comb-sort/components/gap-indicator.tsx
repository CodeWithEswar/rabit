"use client"

import type { CombSortState } from "@rabit/algorithm-engine"
import { Badge, InsetPanel } from "@rabit/ui"

export function CombGapIndicator({ combState }: { combState: CombSortState }) {
  const {
    gap,
    initialGap,
    previousGap,
    shrinkFactor,
    phase,
    passIndex,
    lastCalculation,
    i,
    j,
  } = combState

  const isInit = phase === "initialization" && passIndex === 0
  const isCompleted = phase === "completed"

  return (
    <div className="rabit-comb-indicator-grid">
      <InsetPanel>
        <div className="rabit-comb-gap-card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
            <span className="rabit-algo-kicker">
              {isInit ? "Initial gap (unexecuted)" : isCompleted ? "Final gap" : "Current comparison gap"}
            </span>
            <Badge tone={isCompleted ? "success" : gap === 1 ? "warning" : "information"}>
              {isInit
                ? "Init (n)"
                : isCompleted
                  ? "Converged"
                  : gap === 1
                    ? "Gap-1 convergence"
                    : `Pass #${passIndex}`}
            </Badge>
          </div>
          <div className="rabit-comb-gap-big" data-testid="comb-current-gap">
            {gap}
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            {isInit
              ? `gap initialized at n = ${initialGap}; first pass shrinks by ${shrinkFactor}.`
              : isCompleted
                ? `Finished at gap = 1 with zero swaps across ${combState.completedPasses} total passes.`
                : i !== null && j !== null
                  ? `Comparing a[${i}] and a[${j}] (${gap} position${gap === 1 ? "" : "s"} apart).`
                  : `Comparing elements ${gap} position${gap === 1 ? "" : "s"} apart.`}
          </div>
        </div>
      </InsetPanel>

      <InsetPanel>
        <div className="rabit-comb-calc-card">
          <span className="rabit-algo-kicker">Gap reduction calculator</span>
          {lastCalculation ? (
            <div className="rabit-comb-calc-lines">
              <div>
                Previous gap: <strong>{lastCalculation.previousGap}</strong> · Shrink factor:{" "}
                <strong>{lastCalculation.shrinkFactor}</strong>
              </div>
              <div style={{ fontFamily: "var(--studio-font-code, monospace)", fontSize: "0.78rem" }}>
                {lastCalculation.previousGap} / {lastCalculation.shrinkFactor} ={" "}
                {Number.isInteger(lastCalculation.rawQuotient)
                  ? lastCalculation.rawQuotient
                  : lastCalculation.rawQuotient.toFixed(6)}
                {" -> "}floor = {lastCalculation.flooredValue}
                {" -> "}max(1, {lastCalculation.flooredValue}) ={" "}
                <strong>{lastCalculation.nextGap}</strong>
              </div>
              <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                Previous: {previousGap ?? initialGap} &rarr; Executed gap:{" "}
                <strong>{gap}</strong> (reductions: {combState.gapReductions})
              </div>
            </div>
          ) : (
            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              Next calculation: <code>max(1, floor({initialGap} / {shrinkFactor})) = {Math.max(1, Math.floor(initialGap / shrinkFactor))}</code>
            </div>
          )}
        </div>
      </InsetPanel>
    </div>
  )
}
