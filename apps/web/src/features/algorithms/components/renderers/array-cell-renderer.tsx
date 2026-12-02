"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { useEffect, useRef, type ReactNode } from "react"
import { FloatingKeyCard } from "../../insertion-sort/components/floating-key"
import { InsertionPathOverlay } from "../../insertion-sort/components/insertion-path"
import { InsertionSlotCell } from "../../insertion-sort/components/insertion-slot"
import { resolveUniqueItemKeys } from "./render-keys"

export type ArrayTrackGeometry = {
  elementCount: number
  slotStepPx: number
  cellCenterPx: number
  trackWidth: number
}

export function ArrayCellRenderer({
  state,
  compact = false,
  showIndices = true,
  showEliminated = true,
  showComparison = true,
  autoScroll = false,
  renderBeforeTrack,
  renderAfterTrack,
}: {
  state: UniversalVisualizationState
  compact?: boolean
  showIndices?: boolean
  showEliminated?: boolean
  showComparison?: boolean
  autoScroll?: boolean
  renderBeforeTrack?: (geometry: ArrayTrackGeometry) => ReactNode
  renderAfterTrack?: (geometry: ArrayTrackGeometry) => ReactNode
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const slots =
    state.radixState?.working ??
    (state.supportsKeyExtraction || state.holeIndex !== null
      ? state.slots
      : state.items)
  const slotKeys = resolveUniqueItemKeys(slots)

  const focusIndex =
    state.searchState?.currentIndex ??
    state.binarySearchState?.mid ??
    state.comparingIndices?.[0] ??
    state.writingIndex ??
    state.readingIndex ??
    state.activeIndices?.[0] ??
    null

  const slotStepPxComputed = compact ? 74 : 84

  useEffect(() => {
    if (!autoScroll || focusIndex === null) return
    const container = scrollRef.current
    if (!container || typeof container.scrollTo !== "function") return
    const centerPx = focusIndex * slotStepPxComputed + slotStepPxComputed / 2
    const targetLeft = Math.max(0, centerPx - container.clientWidth / 2)
    container.scrollTo({
      left: targetLeft,
      behavior: "smooth",
    })
  }, [autoScroll, focusIndex, slotStepPxComputed])

  if (slots.length === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Empty array [] — nothing to compare, shift, or swap.
      </p>
    )
  }

  const compareSet = new Set(state.comparingIndices ?? [])
  const swapSet = new Set(state.swappingIndices ?? [])
  const shiftSet = new Set(state.activeShiftIndices ?? [])
  const activeSet = new Set(state.activeIndices)
  const completedSet = new Set(state.completedIndices)

  const allValues = [
    ...slots
      .filter((s): s is NonNullable<typeof s> => s !== null)
      .map((item) => item.value),
    ...(state.heldKey ? [state.heldKey.value] : []),
  ]
  const valueFreq = new Map<number, number>()
  for (const val of allValues) {
    valueFreq.set(val, (valueFreq.get(val) ?? 0) + 1)
  }
  const hasDuplicates = Array.from(valueFreq.values()).some((c) => c > 1)

  const pointerByIndex = new Map<
    number,
    { name: string; role: "primary" | "secondary" | "pivot" | "boundary" }[]
  >()
  for (const ptr of Object.values(state.pointers)) {
    const existing = pointerByIndex.get(ptr.index) ?? []
    existing.push({ name: ptr.name, role: ptr.role })
    pointerByIndex.set(ptr.index, existing)
  }

  const slotStepPx = compact ? 40 : 64
  const cellCenterPx = compact ? 17 : 28
  const trackWidth = slots.length * slotStepPx - (compact ? 6 : 0)
  const geometry = {
    elementCount: slots.length,
    slotStepPx,
    cellCenterPx,
    trackWidth,
  }
  const isCandidateMode =
    state.minIndex !== null || state.candidateHistory.length > 0
  const isInsertionOutcome = state.lastComparisonOutcome?.mode === "insertion"
  const isShellOutcome = state.lastComparisonOutcome?.mode === "shell"
  const isMergeOutcome = state.lastComparisonOutcome?.mode === "merge"
  const isQuickOutcome = state.lastComparisonOutcome?.mode === "quick"
  const isHeapOutcome = state.lastComparisonOutcome?.mode === "heap"
  const isSearchOutcome = state.lastComparisonOutcome?.mode === "search"
  const searchState = state.searchState
  const binarySearchState = state.binarySearchState
  const jumpSearchState = state.jumpSearchState
  const showFloatingKeyLane = Boolean(
    state.supportsKeyExtraction ||
    state.heldKey !== null ||
    state.holeIndex !== null ||
    state.insertionHistory.length > 0,
  )

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
      }}
    >
      {showFloatingKeyLane && (
        <FloatingKeyCard
          heldKey={state.heldKey}
          holeIndex={state.holeIndex}
          insertionIndex={state.insertionIndex}
          showDuplicateTag={hasDuplicates}
        />
      )}

      {showComparison && state.lastComparisonOutcome && (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <span
            data-testid="comparison-pill"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.22rem 0.65rem",
              borderRadius: "999px",
              border: "1px solid var(--viz-state-compare)",
              background: "var(--surface)",
              fontSize: "0.75rem",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <span>
              {isSearchOutcome ? (
                `${state.lastComparisonOutcome.leftValue} ${
                  state.lastComparisonOutcome.searchMatched ? "==" : "!="
                } ${state.lastComparisonOutcome.rightValue}`
              ) : (
                <>
                  {state.lastComparisonOutcome.leftValue}{" "}
                  {isMergeOutcome
                    ? state.lastComparisonOutcome.isTie
                      ? "=="
                      : state.lastComparisonOutcome.selectedSource === "left"
                        ? "≤"
                        : ">"
                    : isQuickOutcome
                      ? state.lastComparisonOutcome.swapRequired
                        ? "≤"
                        : ">"
                      : isHeapOutcome
                        ? state.heapMode === "min"
                          ? state.lastComparisonOutcome.swapRequired
                            ? "<"
                            : "≥"
                          : state.lastComparisonOutcome.swapRequired
                            ? ">"
                            : "≤"
                        : isCandidateMode
                          ? state.lastComparisonOutcome.swapRequired
                            ? "<"
                            : "≥"
                          : state.lastComparisonOutcome.swapRequired
                            ? ">"
                            : "≤"}{" "}
                  {state.lastComparisonOutcome.rightValue}
                </>
              )}
            </span>
            <span style={{ color: "var(--text-secondary)" }}>·</span>
            <span>
              {isSearchOutcome
                ? state.lastComparisonOutcome.searchMatched
                  ? `Match at [${state.lastComparisonOutcome.leftIndex}]`
                  : "Mismatch · advance"
                : isMergeOutcome
                  ? state.lastComparisonOutcome.isTie
                    ? "Tie · Choose left (stable)"
                    : `Select ${
                        state.lastComparisonOutcome.selectedSource === "left"
                          ? `${state.lastComparisonOutcome.leftValue} (left)`
                          : `${state.lastComparisonOutcome.rightValue} (right)`
                      }`
                  : isQuickOutcome
                    ? state.lastComparisonOutcome.swapRequired
                      ? "Move ≤ pivot left"
                      : "Keep > pivot right"
                    : isHeapOutcome
                      ? state.lastComparisonOutcome.swapRequired
                        ? "Promote child candidate"
                        : "Keep incumbent best"
                      : isShellOutcome
                        ? state.lastComparisonOutcome.swapRequired
                          ? `Shift ${state.lastComparisonOutcome.leftValue} -> [${state.lastComparisonOutcome.rightIndex}]`
                          : `Place held key at [${state.lastComparisonOutcome.rightIndex}]`
                        : isInsertionOutcome
                          ? state.lastComparisonOutcome.swapRequired
                            ? `Shift ${state.lastComparisonOutcome.leftValue} right`
                            : `Insert at slot [${state.lastComparisonOutcome.rightIndex}]`
                          : isCandidateMode
                            ? state.lastComparisonOutcome.swapRequired
                              ? "Update minIndex"
                              : "Keep candidate"
                            : state.lastComparisonOutcome.swapRequired
                              ? "Swap required"
                              : "Already in order"}
            </span>
          </span>
        </div>
      )}

      <div
        ref={scrollRef}
        className="rabit-array-cells-scroll"
        data-density={compact ? "compact" : undefined}
        data-native-scrollbar="compact"
        role={compact ? "region" : undefined}
        aria-label={compact ? "Array visualization" : undefined}
        tabIndex={compact ? 0 : undefined}
      >
        <div className="rabit-array-cells-track">
          {renderBeforeTrack?.(geometry)}
          <div
            className="rabit-array-cells-row"
            role="list"
            aria-label={`Array memory cells (${slots.length} slots)`}
            style={{
              width: `${trackWidth}px`,
              minHeight: compact ? "96px" : "126px",
            }}
          >
            {state.sortedFromIndex > 0 &&
              state.sortedFromIndex < slots.length && (
                <div
                  aria-label={`Sorted boundary before index ${state.sortedFromIndex}`}
                  style={{
                    position: "absolute",
                    left: `${state.sortedFromIndex * slotStepPx - 4}px`,
                    top: "12px",
                    bottom: "14px",
                    width: "2px",
                    borderLeft: "2px dashed var(--viz-state-done)",
                    pointerEvents: "none",
                  }}
                />
              )}
            {state.sortedPrefixLength > 0 &&
              state.sortedPrefixLength < slots.length && (
                <div
                  data-testid="sorted-prefix-cell-divider"
                  aria-label={`Sorted prefix boundary after index ${state.sortedPrefixLength - 1}`}
                  style={{
                    position: "absolute",
                    left: `${state.sortedPrefixLength * slotStepPx - 4}px`,
                    top: "12px",
                    bottom: "14px",
                    width: "2px",
                    borderLeft: "2px dashed var(--viz-state-done)",
                    pointerEvents: "none",
                  }}
                />
              )}
            {state.swappingIndices &&
              Math.abs(state.swappingIndices[1] - state.swappingIndices[0]) >
                1 && (
                <svg
                  data-testid="swap-path-cell-overlay"
                  width={trackWidth}
                  height={24}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: "-6px",
                    pointerEvents: "none",
                    overflow: "visible",
                  }}
                >
                  {(() => {
                    const [l, r] = state.swappingIndices!
                    const x1 = l * slotStepPx + cellCenterPx
                    const x2 = r * slotStepPx + cellCenterPx
                    const midX = (x1 + x2) / 2
                    return (
                      <path
                        d={`M ${x1} 20 Q ${midX} 2 ${x2} 20`}
                        fill="none"
                        stroke="var(--viz-state-swap)"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                      />
                    )
                  })()}
                </svg>
              )}

            <InsertionPathOverlay
              width={trackWidth}
              slotWidth={slotStepPx}
              cellCenter={cellCenterPx}
              shiftIndices={state.activeShiftIndices}
              insertionIndex={state.insertionIndex}
            />

            {slots.map((item, idx) => {
              if (!item) {
                return (
                  <InsertionSlotCell
                    key={`hole-${idx}`}
                    index={idx}
                    isTargetSlot={state.insertionIndex === idx}
                    leftPx={idx * slotStepPx}
                  />
                )
              }

              const isSwap = swapSet.has(idx)
              const isShift = shiftSet.has(idx) && state.writingIndex === idx
              const isCompare = compareSet.has(idx)
              const isWrite = state.writingIndex === idx
              const isRead = state.readingIndex === idx
              const isActive = activeSet.has(idx)
              const isMinCandidate = state.minIndex === idx
              const isDone =
                completedSet.has(idx) ||
                idx >= state.sortedFromIndex ||
                idx < state.sortedPrefixLength

              const isBinaryFinalMatch = Boolean(
                binarySearchState &&
                binarySearchState.matchingIndices.includes(idx) &&
                (binarySearchState.status === "found" ||
                  binarySearchState.mode === "all"),
              )
              const isBinaryCandidate = Boolean(
                binarySearchState &&
                binarySearchState.candidateIndex === idx &&
                !isBinaryFinalMatch,
              )
              const isBinaryMid = Boolean(
                binarySearchState && binarySearchState.mid === idx,
              )
              const isBinaryEliminated = Boolean(
                binarySearchState &&
                binarySearchState.eliminatedIndices.includes(idx) &&
                !isBinaryFinalMatch &&
                !isBinaryCandidate,
              )
              const isBinaryActive = Boolean(
                binarySearchState &&
                (binarySearchState.convention === "inclusive"
                  ? idx >= binarySearchState.low &&
                    idx <= binarySearchState.high
                  : idx >= binarySearchState.low &&
                    idx < binarySearchState.high),
              )

              const isSearchMatch = Boolean(
                searchState &&
                (searchState.latestMatchIndex === idx ||
                  searchState.matchingIndices.includes(idx)),
              )
              const isSearchRejected = Boolean(
                searchState && searchState.rejectedIndices.includes(idx),
              )
              const isSearchVisited = Boolean(
                searchState && searchState.visitedIndices.includes(idx),
              )
              const isSearchCurrent = Boolean(
                searchState && searchState.currentIndex === idx,
              )

              const op = binarySearchState
                ? isBinaryFinalMatch
                  ? "match"
                  : isBinaryCandidate
                    ? "candidate"
                    : isBinaryMid
                      ? "compare"
                      : isBinaryEliminated
                        ? "eliminated"
                        : isBinaryActive
                          ? "active"
                          : undefined
                : searchState
                  ? isSearchMatch
                    ? "match"
                    : isSearchRejected
                      ? "rejected"
                      : isSearchCurrent || isRead
                        ? "read"
                        : isSearchVisited || isActive
                          ? "visited"
                          : undefined
                  : isSwap
                    ? "swap"
                    : isShift
                      ? "shift"
                      : isWrite || isMinCandidate
                        ? "write"
                        : isCompare
                          ? "compare"
                          : isRead
                            ? "read"
                            : isActive
                              ? "active"
                              : undefined

              const opLabel = binarySearchState
                ? isBinaryFinalMatch
                  ? "match"
                  : isBinaryCandidate
                    ? "cand"
                    : isBinaryMid
                      ? "mid"
                      : isBinaryEliminated
                        ? showEliminated
                          ? "elim"
                          : undefined
                        : undefined
                : searchState
                  ? isSearchMatch
                    ? searchState.mode === "last" &&
                      searchState.latestMatchIndex === idx
                      ? "latest"
                      : "match"
                    : isSearchRejected
                      ? "miss"
                      : isSearchCurrent || isRead
                        ? "check"
                        : isSearchVisited
                          ? "seen"
                          : undefined
                  : isSwap
                    ? "swap"
                    : isShift
                      ? "shift"
                      : isMinCandidate
                        ? "min"
                        : isWrite
                          ? "write"
                          : isCompare
                            ? "cmp"
                            : isRead
                              ? "read"
                              : isDone
                                ? "settled"
                                : undefined

              const pointers = pointerByIndex.get(idx) ?? []
              // Separate crossing swap paths vertically above & below track cleanly
              const swapArcY =
                isSwap && state.swappingIndices
                  ? idx === state.swappingIndices[0]
                    ? -10
                    : 10
                  : 0

              return (
                <div
                  key={slotKeys[idx] ?? item.id}
                  role="listitem"
                  aria-label={`Index ${idx}, value ${item.value}${opLabel ? `, ${opLabel}` : ""}`}
                  className="rabit-cell-item"
                  data-op={op}
                  data-hide-eliminated={
                    isBinaryEliminated && !showEliminated ? "true" : undefined
                  }
                  data-completed={isDone ? "true" : undefined}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: "10px",
                    transform: `translate(${idx * slotStepPx}px, ${swapArcY}px)`,
                  }}
                >
                  {showIndices && (
                    <span className="rabit-cell-index">[{idx}]</span>
                  )}
                  <div className="rabit-cell-box">
                    <span>{item.value}</span>
                    {hasDuplicates && (
                      <span
                        style={{
                          fontSize: "0.62rem",
                          color: "var(--text-secondary)",
                          fontWeight: 500,
                        }}
                      >
                        #{item.initialIndex}
                      </span>
                    )}
                    {opLabel && (
                      <span className="rabit-cell-op-tag" title={opLabel}>
                        {compact && opLabel === "settled" ? "done" : opLabel}
                      </span>
                    )}
                  </div>
                  {pointers.length > 0 && (
                    <div className="rabit-cell-pointer-stack">
                      {pointers.map((ptr) => (
                        <span
                          key={`${idx}-${ptr.name}`}
                          className="rabit-cell-pointer-chip"
                          data-role={ptr.role}
                          title={`${ptr.name} = ${idx}`}
                        >
                          ↑ {ptr.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {renderAfterTrack?.(geometry)}
          {!searchState && !binarySearchState && !jumpSearchState && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.75rem",
                fontSize: "0.74rem",
                color: "var(--viz-text-label)",
                paddingLeft: "0.15rem",
              }}
            >
              {state.sortedPrefixLength > 0 && (
                <span style={{ color: "var(--viz-state-done)" }}>
                  {showFloatingKeyLane ? "Sorted so far" : "Sorted prefix"}:
                  [0..{state.sortedPrefixLength - 1}]
                </span>
              )}
              {state.sortedPrefixLength > 0 &&
                state.sortedPrefixLength < slots.length && (
                  <span>
                    {showFloatingKeyLane ? "Unprocessed" : "Unsorted suffix"}: [
                    {state.sortedPrefixLength}..{slots.length - 1}]
                  </span>
                )}
              {state.sortedPrefixLength === 0 && state.sortedFromIndex > 0 && (
                <span>Unsorted region: [0..{state.sortedFromIndex - 1}]</span>
              )}
              {state.sortedPrefixLength === 0 &&
                state.sortedFromIndex < slots.length && (
                  <span style={{ color: "var(--viz-state-done)" }}>
                    Sorted suffix: [{state.sortedFromIndex}..{slots.length - 1}]
                  </span>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
