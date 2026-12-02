"use client"

import type { CombSortState } from "@rabit/algorithm-engine"
import { InlineMessage } from "@rabit/ui"

export function CombConvergenceInspector({
  combState,
}: {
  combState: CombSortState
}) {
  const {
    gap,
    swappedInPass,
    completedPasses,
    completedGapOnePasses,
    terminationReason,
    convergenceStatus,
    phase,
  } = combState

  if (terminationReason === "gap-one-no-swaps" || phase === "completed") {
    return (
      <InlineMessage variant="success" role="status">
        Current gap: 1 · Swaps in completed final pass: 0 ({completedGapOnePasses} gap-1 pass
        {completedGapOnePasses === 1 ? "" : "es"}, {completedPasses} total passes). All adjacent
        pairs are ordered; sorting is complete.
      </InlineMessage>
    )
  }

  if (terminationReason === "trivial-input") {
    return (
      <InlineMessage variant="success" role="status">
        Trivial input (n &le; 1): 0 passes required.
      </InlineMessage>
    )
  }

  return (
    <InlineMessage variant={gap === 1 ? "information" : "warning"} role="status">
      Current gap: <strong>{gap}</strong> · Current pass{" "}
      <code>swapped = {swappedInPass ? "true" : "false"}</code>.{" "}
      {convergenceStatus ??
        (gap > 1
          ? "Even zero swaps at gap > 1 requires further reduction down to gap = 1 (no premature settlement)."
          : "Gap = 1 pass active — execution finishes only when an entire gap-1 pass completes with 0 swaps.")}
    </InlineMessage>
  )
}
