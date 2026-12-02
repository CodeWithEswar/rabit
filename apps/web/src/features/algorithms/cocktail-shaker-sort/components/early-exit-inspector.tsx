"use client"

import type { CocktailSortState } from "@rabit/algorithm-engine"
import { InlineMessage } from "@rabit/ui"

export function EarlyExitInspector({
  cocktailState,
}: {
  cocktailState: CocktailSortState
}) {
  const { terminationReason, swappedInSweep, direction, completedSweeps } =
    cocktailState

  if (terminationReason === "no-swaps-forward") {
    return (
      <InlineMessage variant="success" role="status">
        Forward sweep #{completedSweeps} completed without swaps. The active range is already sorted.
      </InlineMessage>
    )
  }

  if (terminationReason === "no-swaps-backward") {
    return (
      <InlineMessage variant="success" role="status">
        Backward sweep #{completedSweeps} completed without swaps. No further traversal is necessary.
      </InlineMessage>
    )
  }

  if (terminationReason === "boundaries-converged") {
    return (
      <InlineMessage variant="success" role="status">
        The left and right boundaries converged cleanly. Every position in the array is settled.
      </InlineMessage>
    )
  }

  if (terminationReason === "trivial-input") {
    return (
      <InlineMessage variant="success" role="status">
        Trivial array length (&le; 1): zero comparisons or sweeps required.
      </InlineMessage>
    )
  }

  return (
    <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
      Current {direction ?? "forward"} sweep flag:{" "}
      <code>swapped = {swappedInSweep ? "true (will contract boundary)" : "false"}</code>
    </div>
  )
}
