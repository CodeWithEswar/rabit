"use client"

import {
  PIVOT_STRATEGY_METADATA,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"

const PHASE_LABELS: Record<string, string> = {
  "selecting-pivot": "Selecting pivot",
  "relocating-pivot": "Relocating pivot",
  scanning: "Scanning partition",
  comparing: "Comparing a[j] <= pivot",
  swapping: "Swapping into left partition",
  "placing-pivot": "Finalizing pivot placement",
  completed: "Partition complete",
}

export function PartitionRegionsRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const items = state.items
  const count = items.length

  if (count === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Empty array [] — nothing to partition or sort.
      </p>
    )
  }

  const partition = state.partitionState
  const completedSet = new Set(state.completedIndices)
  const compareSet = new Set(state.comparingIndices ?? [])
  const swapSet = new Set(state.swappingIndices ?? [])
  const latestDone =
    state.completedPartitions[state.completedPartitions.length - 1]
  const invariant = state.lastPartitionInvariant

  const strategyMeta = state.pivotStrategy
    ? PIVOT_STRATEGY_METADATA[state.pivotStrategy]
    : null

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: "0.85rem",
      }}
      role="region"
      aria-label="Quick Sort Lomuto partition canvas"
    >
      {/* Active partition engine header */}
      <div className="rabit-qs-engine-strip">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
          <span className="rabit-algo-kicker">
            {state.pivotStrategy === "three-way"
              ? "Partition engine · Three-way (DNF)"
              : "Partition engine · Lomuto"}
          </span>
          {strategyMeta && (
            <span className="rabit-algo-meta-chip">
              Pivot: {strategyMeta.label}
            </span>
          )}
          {partition && (
            <span className="rabit-algo-meta-chip" data-testid="qs-phase-chip">
              {PHASE_LABELS[partition.phase] ?? partition.phase}
            </span>
          )}
        </div>

        <div className="rabit-qs-live-pointers">
          <span>
            Range:{" "}
            <strong>
              {partition
                ? `[${partition.lo}, ${partition.hi})`
                : state.activeRangeBounds
                  ? `[${state.activeRangeBounds[0]}, ${state.activeRangeBounds[1]})`
                  : state.phase === "completed"
                    ? "All finalized"
                    : `[0, ${count})`}
            </strong>
          </span>
          <span>
            Pivot: <strong>{partition ? partition.pivotValue : latestDone ? latestDone.pivotValue : "—"}</strong>
          </span>
          <span>
            Boundary i: <strong>{partition ? partition.i : "—"}</strong>
          </span>
          <span>
            Scan j:{" "}
            <strong>
              {partition
                ? partition.scanExhausted
                  ? "exhausted"
                  : partition.j ?? "—"
                : "—"}
            </strong>
          </span>
        </div>
      </div>

      {/* Median-of-three candidate card when inspecting candidates */}
      {partition &&
        partition.strategy === "median-of-three" &&
        partition.candidates.length > 0 && (
          <div
            className="rabit-qs-candidates-strip"
            data-testid="qs-median-candidates"
          >
            <span className="rabit-algo-kicker">Median-of-three candidates</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
              {partition.candidates.map((cand) => {
                const isSelected = cand.index === partition.selectedCandidateIndex
                return (
                  <span
                    key={`${cand.role}-${cand.index}`}
                    className="rabit-algo-meta-chip"
                    style={{
                      borderColor: isSelected
                        ? "var(--viz-state-key, #8b5cf6)"
                        : undefined,
                      color: isSelected ? "var(--foreground)" : undefined,
                      fontWeight: isSelected ? 700 : 500,
                    }}
                  >
                    {cand.role} [{cand.index}]: {cand.value}
                    {isSelected ? " · selected" : ""}
                  </span>
                )
              })}
            </div>
            {state.lastPivotComparisonNote && (
              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                {state.lastPivotComparisonNote}
              </span>
            )}
          </div>
        )}

      {/* Comparison decision badge */}
      {state.lastComparisonOutcome?.mode === "quick" && (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <span
            data-testid="qs-comparison-pill"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              padding: "0.25rem 0.7rem",
              borderRadius: "999px",
              border: `1px solid ${
                state.lastComparisonOutcome.swapRequired
                  ? "var(--viz-state-shift, #f59e0b)"
                  : "var(--viz-state-active, #3b82f6)"
              }`,
              background: "var(--surface)",
              fontSize: "0.76rem",
              fontWeight: 650,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {state.lastComparisonOutcome.leftValue} ≤{" "}
            {state.lastComparisonOutcome.rightValue} →{" "}
            {state.lastComparisonOutcome.swapRequired ? "True (≤ pivot)" : "False (> pivot)"}
          </span>
        </div>
      )}

      {/* Working array with dynamic region highlights & persistent element identities */}
      <div style={{ width: "100%", overflowX: "auto", paddingBottom: "0.35rem" }}>
        <div
          style={{
            display: "flex",
            gap: "0.45rem",
            minWidth: "max-content",
            marginInline: "auto",
            padding: "0.4rem 0.25rem",
          }}
        >
          {items.map((item, idx) => {
            const isFinalized = completedSet.has(idx)
            const inActiveRange = partition
              ? idx >= partition.lo && idx < partition.hi
              : state.activeRangeBounds
                ? idx >= state.activeRangeBounds[0] &&
                  idx < state.activeRangeBounds[1]
                : false
            const isPivot =
              partition !== null && item.id === partition.pivotElementId
            const isComparing = compareSet.has(idx)
            const isSwapping = swapSet.has(idx)
            const isBoundarySlot = partition !== null && idx === partition.i
            const isScanSlot =
              partition !== null && !partition.scanExhausted && idx === partition.j

            let regionKind:
              | "finalized"
              | "pivot"
              | "left"
              | "right"
              | "unprocessed"
              | "inactive" = "inactive"
            let regionLabel = "Inactive"

            if (isFinalized && (!partition || partition.finalizedPivotIndex === idx || !inActiveRange)) {
              regionKind = "finalized"
              regionLabel = "Finalized"
            } else if (isPivot) {
              regionKind = "pivot"
              regionLabel = "PIVOT"
            } else if (partition && inActiveRange) {
              if (partition.finalizedPivotIndex !== null) {
                if (idx < partition.finalizedPivotIndex) {
                  regionKind = "left"
                  regionLabel = "≤ pivot"
                } else {
                  regionKind = "right"
                  regionLabel = "> pivot"
                }
              } else {
                const scanEnd = partition.scanExhausted
                  ? partition.hi - 1
                  : Math.max(partition.i, partition.j ?? partition.i)
                if (idx < partition.i) {
                  regionKind = "left"
                  regionLabel = "≤ pivot"
                } else if (idx < scanEnd) {
                  regionKind = "right"
                  regionLabel = "> pivot"
                } else {
                  regionKind = "unprocessed"
                  regionLabel = "Unseen"
                }
              }
            }

            return (
              <div
                key={item.id}
                className="rabit-qs-cell-col"
                data-region={regionKind}
                data-comparing={isComparing ? "true" : undefined}
                data-swapping={isSwapping ? "true" : undefined}
              >
                <div className="rabit-qs-region-tag" aria-hidden={isPivot ? "true" : undefined}>
                  {isPivot ? "\u00a0" : regionLabel}
                </div>
                <div
                  className="rabit-qs-cell-box"
                  aria-label={`Index ${idx}, value ${item.value}, element #${item.initialIndex}, region ${regionLabel}`}
                >
                  {isPivot && (
                    <span className="rabit-qs-pivot-badge" data-testid="qs-pivot-marker">
                      PIVOT
                    </span>
                  )}
                  <span style={{ fontSize: "0.96rem", fontWeight: 700 }}>
                    {item.value}
                  </span>
                  <span style={{ fontSize: "0.64rem", opacity: 0.65 }}>
                    #{item.initialIndex}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: "0.68rem",
                    fontFamily: "var(--font-mono)",
                    color: "var(--text-secondary)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  [{idx}]
                </div>
                <div className="rabit-qs-ptr-slot">
                  {isBoundarySlot && (
                    <span className="rabit-qs-ptr-badge" data-role="boundary">
                      i
                    </span>
                  )}
                  {isScanSlot && (
                    <span className="rabit-qs-ptr-badge" data-role="scan">
                      j
                    </span>
                  )}
                  {isPivot && !isBoundarySlot && !isScanSlot && (
                    <span className="rabit-qs-ptr-badge" data-role="pivot">
                      p
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Region Legend */}
      <div className="rabit-qs-legend">
        <span className="rabit-qs-legend-pill" data-region="left">
          Left [lo, i): values ≤ pivot
        </span>
        <span className="rabit-qs-legend-pill" data-region="right">
          Right [i, j): values &gt; pivot
        </span>
        <span className="rabit-qs-legend-pill" data-region="unprocessed">
          Unprocessed [j, hi - 1)
        </span>
        <span className="rabit-qs-legend-pill" data-region="pivot">
          Pivot element
        </span>
        <span className="rabit-qs-legend-pill" data-region="finalized">
          Finalized sorted position
        </span>
      </div>

      {/* Live Invariant & Partition Balance Bar */}
      <div className="rabit-qs-bottom-grid">
        <div className="rabit-qs-panel-card" data-testid="qs-invariant-panel">
          <span className="rabit-algo-kicker">Partition invariant check</span>
          {invariant ? (
            <>
              <div style={{ fontSize: "0.78rem", color: "var(--foreground)", lineHeight: 1.45 }}>
                {invariant.message}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", fontSize: "0.7rem" }}>
                <span className="rabit-algo-meta-chip">
                  {invariant.leftPartitionOk ? "✓" : "✕"} Left ≤ pivot
                </span>
                <span className="rabit-algo-meta-chip">
                  {invariant.rightPartitionOk ? "✓" : "✕"} Right &gt; pivot
                </span>
                <span className="rabit-algo-meta-chip">
                  {invariant.pivotIdentityPreserved ? "✓" : "✕"} Pivot ID kept
                </span>
              </div>
            </>
          ) : (
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              Step forward into pivot scan or boundary updates to verify the live Lomuto loop invariant.
            </span>
          )}
        </div>

        <div className="rabit-qs-panel-card" data-testid="qs-balance-panel">
          <span className="rabit-algo-kicker">
            Structural partition balance {latestDone ? `(${latestDone.lo}..${latestDone.hi - 1})` : ""}
          </span>
          {latestDone ? (
            <>
              <div
                style={{
                  display: "flex",
                  height: "12px",
                  borderRadius: "999px",
                  overflow: "hidden",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                }}
              >
                <div
                  style={{
                    width: `${
                      latestDone.leftSize + latestDone.rightSize > 0
                        ? (latestDone.leftSize /
                            (latestDone.leftSize + latestDone.rightSize)) *
                          100
                        : 50
                    }%`,
                    background: "var(--viz-state-shift, #f59e0b)",
                    opacity: 0.78,
                  }}
                />
                <div
                  style={{
                    flex: 1,
                    background: "var(--viz-state-active, #3b82f6)",
                    opacity: 0.65,
                  }}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  gap: "0.4rem",
                  fontSize: "0.74rem",
                  color: "var(--text-secondary)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <span>
                  Left [{latestDone.lo}, {latestDone.pivotIndex}): {latestDone.leftSize}
                </span>
                <span>
                  Pivot [{latestDone.pivotIndex}] = {latestDone.pivotValue}
                </span>
                <span>
                  Right [{latestDone.pivotIndex + 1}, {latestDone.hi}): {latestDone.rightSize}
                </span>
                <strong>Balance {latestDone.balanceScore.toFixed(2)}</strong>
              </div>
              <span style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                Structural balance indicator (not a measured runtime score).
              </span>
            </>
          ) : (
            <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              Shows left vs right child range proportions once the first pivot locks in.
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
