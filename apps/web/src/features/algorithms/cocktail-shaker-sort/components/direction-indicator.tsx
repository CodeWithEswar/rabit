"use client"

import type { CocktailSortState } from "@rabit/algorithm-engine"
import { Badge } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"

export function DirectionIndicator({
  cocktailState,
}: {
  cocktailState: CocktailSortState
}) {
  const { direction, phase, sweepIndex, cycleIndex, swappedInSweep } =
    cocktailState

  const isBackward = direction === "backward"
  const isCompleted = phase === "completed"
  const isReversing = phase === "reversing"

  return (
    <div
      className="rabit-cocktail-direction-card"
      data-direction={direction ?? "idle"}
      data-phase={phase}
      role="status"
      aria-label={
        isCompleted
          ? "Cocktail Shaker Sort completed"
          : isBackward
            ? "Backward sweep: Right to Left, moving minimum toward the left"
            : "Forward sweep: Left to Right, moving maximum toward the right"
      }
    >
      <div className="rabit-cocktail-direction-main">
        <span className="rabit-cocktail-direction-icon" aria-hidden="true">
          <Icon
            name={isBackward ? "arrow-left" : "arrow"}
            size={18}
          />
        </span>
        <div>
          <div className="rabit-cocktail-direction-title">
            {isCompleted
              ? "EXECUTION COMPLETED"
              : isReversing
                ? isBackward
                  ? "DIRECTION REVERSAL · NOW BACKWARD"
                  : "DIRECTION REVERSAL · NOW FORWARD"
                : isBackward
                  ? "BACKWARD SWEEP · Right → Left"
                  : "FORWARD SWEEP · Left → Right"}
          </div>
          <div className="rabit-cocktail-direction-sub">
            {isCompleted
              ? "All active boundaries converged or passed with zero swaps."
              : isBackward
                ? "Moving minimum active value toward the left boundary (operator stays a[i - 1] > a[i])."
                : "Moving maximum active value toward the right boundary (operator stays a[i] > a[i + 1])."}
          </div>
        </div>
      </div>

      <div className="rabit-cocktail-direction-badges">
        <Badge tone={isCompleted ? "success" : "information"}>
          Sweep #{Math.max(0, sweepIndex)} · Cycle #{Math.max(0, cycleIndex)}
        </Badge>
        <Badge tone={swappedInSweep ? "warning" : undefined}>
          swapped = {swappedInSweep ? "true" : "false"}
        </Badge>
      </div>
    </div>
  )
}
