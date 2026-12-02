"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { FloatingKeyCard } from "../../insertion-sort/components/floating-key"
import { resolveUniqueItemKeys } from "./render-keys"

export function ArrayBarRenderer({
  state,
  showComparison = true,
  showIndices = true,
}: {
  state: UniversalVisualizationState
  showComparison?: boolean
  showIndices?: boolean
}) {
  const slots = state.slots.length > 0 ? state.slots : state.items
  const slotKeys = resolveUniqueItemKeys(slots)
  const count = slots.length

  if (count === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Empty array [] — nothing to compare, shift, or swap.
      </p>
    )
  }

  const allValues = [
    ...slots
      .filter((s): s is NonNullable<typeof s> => s !== null)
      .map((i) => i.value),
    ...(state.heldKey ? [state.heldKey.value] : []),
  ]
  const minVal = Math.min(0, ...allValues)
  const maxVal = Math.max(0, ...allValues)
  const rawSpan = maxVal - minVal
  const span = rawSpan === 0 ? Math.max(1, Math.abs(maxVal) || 10) : rawSpan

  // Detect duplicate values across visible slots and heldKey
  const valueFreq = new Map<number, number>()
  for (const val of allValues) {
    valueFreq.set(val, (valueFreq.get(val) ?? 0) + 1)
  }
  const hasDuplicates = Array.from(valueFreq.values()).some((c) => c > 1)

  const showFloatingKeyLane = Boolean(
    state.supportsKeyExtraction ||
    state.heldKey !== null ||
    state.holeIndex !== null ||
    state.insertionHistory.length > 0,
  )

  const viewWidth = Math.max(420, Math.min(960, count * 60))
  const svgHeight = 278
  const topPad = 32
  const bottomPad = 72
  const plotHeight = svgHeight - topPad - bottomPad
  const zeroY =
    rawSpan === 0
      ? maxVal < 0
        ? topPad
        : topPad + plotHeight
      : topPad + (maxVal / span) * plotHeight

  const slotWidth = viewWidth / count
  const barWidth = Math.max(6, Math.min(44, slotWidth * 0.68))

  const compareSet = new Set(state.comparingIndices ?? [])
  const swapSet = new Set(state.swappingIndices ?? [])
  const shiftSet = new Set(state.activeShiftIndices ?? [])
  const activeSet = new Set(state.activeIndices)
  const completedSet = new Set(state.completedIndices)

  const pointerByIndex = new Map<number, string[]>()
  for (const ptr of Object.values(state.pointers)) {
    const existing = pointerByIndex.get(ptr.index) ?? []
    existing.push(ptr.name)
    pointerByIndex.set(ptr.index, existing)
  }

  const sortedBoundaryX =
    state.sortedFromIndex > 0 && state.sortedFromIndex < count
      ? state.sortedFromIndex * slotWidth
      : null
  const sortedPrefixBoundaryX =
    state.sortedPrefixLength > 0 && state.sortedPrefixLength < count
      ? state.sortedPrefixLength * slotWidth
      : null
  const isCandidateMode =
    state.minIndex !== null || state.candidateHistory.length > 0
  const isInsertionOutcome = state.lastComparisonOutcome?.mode === "insertion"
  const isMergeOutcome = state.lastComparisonOutcome?.mode === "merge"
  const isQuickOutcome = state.lastComparisonOutcome?.mode === "quick"
  const isHeapOutcome = state.lastComparisonOutcome?.mode === "heap"
  const isSearchOutcome = state.lastComparisonOutcome?.mode === "search"
  const searchState = state.searchState
  const binarySearchState = state.binarySearchState
  const jumpSearchState = state.jumpSearchState

  return (
    <div className="rabit-array-bars-wrap">
      {showFloatingKeyLane && (
        <FloatingKeyCard
          heldKey={state.heldKey}
          holeIndex={state.holeIndex}
          insertionIndex={state.insertionIndex}
          showDuplicateTag={hasDuplicates}
        />
      )}

      {showComparison && state.lastComparisonOutcome && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
          }}
        >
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

      <svg
        viewBox={`0 0 ${viewWidth} ${svgHeight}`}
        className="rabit-array-bars-svg"
        role="img"
        aria-label={`Array bar chart with ${count} items`}
      >
        {/* Zero baseline */}
        <line
          x1={4}
          y1={zeroY}
          x2={viewWidth - 4}
          y2={zeroY}
          stroke="var(--border-strong, #414147)"
          strokeWidth={1.25}
          strokeDasharray={minVal < 0 ? "4 3" : undefined}
        />

        {/* Sorted suffix vertical boundary */}
        {!searchState &&
          !binarySearchState &&
          !jumpSearchState &&
          sortedBoundaryX !== null && (
            <g>
              <line
                x1={sortedBoundaryX}
                y1={8}
                x2={sortedBoundaryX}
                y2={svgHeight - 24}
                stroke="var(--viz-state-done)"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              <text
                x={Math.min(viewWidth - 28, sortedBoundaryX + 6)}
                y={16}
                fontSize={9.5}
                fontWeight={650}
                fill="var(--viz-state-done)"
              >
                Sorted suffix →
              </text>
            </g>
          )}

        {/* Sorted prefix vertical boundary (left-to-right growth) */}
        {!searchState &&
          !binarySearchState &&
          !jumpSearchState &&
          sortedPrefixBoundaryX !== null && (
            <g data-testid="sorted-prefix-boundary">
              <line
                x1={sortedPrefixBoundaryX}
                y1={8}
                x2={sortedPrefixBoundaryX}
                y2={svgHeight - 24}
                stroke="var(--viz-state-done)"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              <text
                x={sortedPrefixBoundaryX < 92 ? 6 : sortedPrefixBoundaryX - 6}
                y={16}
                textAnchor={sortedPrefixBoundaryX < 92 ? "start" : "end"}
                fontSize={9.5}
                fontWeight={650}
                fill="var(--viz-state-done)"
              >
                {sortedPrefixBoundaryX < 92
                  ? showFloatingKeyLane
                    ? "Sorted so far"
                    : "Sorted prefix"
                  : showFloatingKeyLane
                    ? "← Sorted so far"
                    : "← Sorted prefix"}
              </text>
            </g>
          )}

        {/* Rightward shift arc overlay */}
        {state.activeShiftIndices && (
          <g
            data-testid="shift-path-svg-overlay"
            style={{ pointerEvents: "none" }}
          >
            {(() => {
              const [fromIdx, toIdx] = state.activeShiftIndices!
              const x1 = fromIdx * slotWidth + slotWidth / 2
              const x2 = toIdx * slotWidth + slotWidth / 2
              const midX = (x1 + x2) / 2
              return (
                <path
                  d={`M ${x1} 30 Q ${midX} 8 ${x2} 30`}
                  fill="none"
                  stroke="var(--viz-state-shift)"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              )
            })()}
          </g>
        )}

        {/* Confirmed insertion destination path overlay */}
        {state.insertionIndex !== null && (
          <g
            data-testid="insertion-path-svg-overlay"
            style={{ pointerEvents: "none" }}
          >
            {(() => {
              const destX = state.insertionIndex! * slotWidth + slotWidth / 2
              return (
                <g>
                  <line
                    x1={destX}
                    y1={4}
                    x2={destX}
                    y2={30}
                    stroke="var(--viz-state-key)"
                    strokeWidth={2}
                    strokeDasharray="3 3"
                  />
                  <polygon
                    points={`${destX},34 ${destX - 4},26 ${destX + 4},26`}
                    fill="var(--viz-state-key)"
                  />
                </g>
              )
            })()}
          </g>
        )}

        {/* Long-distance swap trajectory arc overlay */}
        {state.swappingIndices &&
          Math.abs(state.swappingIndices[1] - state.swappingIndices[0]) > 1 && (
            <g
              data-testid="swap-path-overlay"
              style={{ pointerEvents: "none" }}
            >
              {(() => {
                const [leftIdx, rightIdx] = state.swappingIndices!
                const x1 = leftIdx * slotWidth + slotWidth / 2
                const x2 = rightIdx * slotWidth + slotWidth / 2
                const midX = (x1 + x2) / 2
                return (
                  <path
                    d={`M ${x1} 30 Q ${midX} 6 ${x2} 30`}
                    fill="none"
                    stroke="var(--viz-state-swap)"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                )
              })()}
            </g>
          )}

        {/* Active range brackets */}
        {Object.values(state.ranges).map((range) => {
          const x1 = range.start * slotWidth + 4
          const x2 = (range.end + 1) * slotWidth - 4
          return (
            <g key={range.id}>
              <rect
                x={x1}
                y={svgHeight - 17}
                width={Math.max(8, x2 - x1)}
                height={4}
                rx={2}
                fill="var(--viz-state-range)"
              />
              <text
                x={(x1 + x2) / 2}
                y={svgHeight - 3}
                textAnchor="middle"
                fontSize={10}
                fill="var(--viz-text-label)"
              >
                {range.label}
              </text>
            </g>
          )
        })}

        {/* Bars rendered keyed by stable item.id across conceptual slots */}
        {slots.map((item, idx) => {
          const centerX = idx * slotWidth + slotWidth / 2
          const pointers = pointerByIndex.get(idx) ?? []
          const compactLabels = count <= 28

          if (!item) {
            const isTargetSlot = state.insertionIndex === idx
            const holeHeight = Math.max(42, plotHeight * 0.48)
            const holeY = zeroY - holeHeight
            return (
              <g
                key={`hole-${idx}`}
                data-testid="insertion-empty-slot-bar"
                className="rabit-bar-group"
                style={{
                  transform: `translate(${centerX}px, 0px)`,
                }}
              >
                <rect
                  x={-barWidth / 2}
                  y={holeY}
                  width={barWidth}
                  height={holeHeight}
                  rx={Math.min(6, barWidth / 3)}
                  fill="var(--viz-state-slot)"
                  stroke={
                    isTargetSlot
                      ? "var(--viz-state-key)"
                      : "var(--border-strong, #71717a)"
                  }
                  strokeWidth={isTargetSlot ? 2 : 1.5}
                  strokeDasharray="5 4"
                />
                {compactLabels && (
                  <text
                    x={0}
                    y={holeY + holeHeight / 2 + 3}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={700}
                    fill={
                      isTargetSlot
                        ? "var(--viz-state-key)"
                        : "var(--viz-text-label)"
                    }
                  >
                    {isTargetSlot ? "INSERT" : "EMPTY"}
                  </text>
                )}
                {compactLabels && showIndices && (
                  <text
                    x={0}
                    y={svgHeight - 44}
                    textAnchor="middle"
                    fontSize={10}
                    fill="var(--viz-text-label)"
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    [{idx}]
                  </text>
                )}
                {pointers.length > 0 && (
                  <text
                    x={0}
                    y={svgHeight - 28}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={700}
                    fill="var(--viz-state-pointer)"
                  >
                    ↑ {pointers.join(",")}
                  </text>
                )}
              </g>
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

          let fill = "var(--viz-el-bg)"
          let stroke = "var(--viz-el-border)"
          let opBadge = ""

          if (binarySearchState) {
            const isMatch =
              binarySearchState.matchingIndices.includes(idx) &&
              (binarySearchState.status === "found" ||
                binarySearchState.mode === "all")
            const isCand = binarySearchState.candidateIndex === idx && !isMatch
            const isMid = binarySearchState.mid === idx
            const isElim =
              binarySearchState.eliminatedIndices.includes(idx) &&
              !isMatch &&
              !isCand
            if (isMatch) {
              fill = "var(--viz-state-done)"
              stroke = "var(--viz-state-done)"
              opBadge = "✓"
            } else if (isCand) {
              fill =
                "color-mix(in srgb, var(--viz-state-done) 45%, var(--viz-el-bg))"
              stroke = "var(--viz-state-done)"
              opBadge = "★"
            } else if (isMid) {
              fill = "var(--viz-state-compare)"
              stroke = "var(--viz-state-compare)"
              opBadge = "MID"
            } else if (isElim) {
              fill = "var(--surface-sunken, var(--viz-el-bg))"
              stroke = "var(--border)"
              opBadge = "×"
            } else if (isRead || isActive) {
              fill = "var(--viz-state-active)"
              stroke = "var(--viz-state-active)"
              opBadge = "●"
            }
          } else if (searchState) {
            const isSearchMatch =
              searchState.latestMatchIndex === idx ||
              searchState.matchingIndices.includes(idx)
            const isSearchRejected = searchState.rejectedIndices.includes(idx)
            const isSearchCurrent = searchState.currentIndex === idx
            if (isSearchMatch) {
              fill = "var(--viz-state-done)"
              stroke = "var(--viz-state-done)"
              opBadge = "✓"
            } else if (isSearchRejected) {
              fill = "var(--viz-el-bg)"
              stroke = "var(--border-strong)"
              opBadge = "×"
            } else if (isSearchCurrent || isRead || isActive) {
              fill = "var(--viz-state-compare)"
              stroke = "var(--viz-state-compare)"
              opBadge = "?"
            }
          } else if (isSwap) {
            fill = "var(--viz-state-swap)"
            stroke = "var(--viz-state-swap)"
            opBadge = "⇄"
          } else if (isShift) {
            fill = "var(--viz-state-shift)"
            stroke = "var(--viz-state-shift)"
            opBadge = "→"
          } else if (isWrite) {
            fill = "var(--viz-state-write)"
            stroke = "var(--viz-state-write)"
            opBadge = "✎"
          } else if (isCompare) {
            fill = "var(--viz-state-compare)"
            stroke = "var(--viz-state-compare)"
            opBadge = isMinCandidate ? "MIN" : "⇔"
          } else if (isMinCandidate) {
            fill = "var(--viz-state-write)"
            stroke = "var(--viz-state-write)"
            opBadge = "★MIN"
          } else if (isRead || isActive) {
            fill = "var(--viz-state-active)"
            stroke = "var(--viz-state-active)"
            opBadge = "●"
          } else if (isDone) {
            fill = "var(--viz-state-done)"
            stroke = "var(--viz-state-done)"
            opBadge = "✓"
          }

          const rawBarHeight =
            rawSpan === 0
              ? item.value === 0
                ? 8
                : plotHeight * 0.62
              : (Math.abs(item.value) / span) * plotHeight
          const barHeight = Math.max(8, rawBarHeight)
          const barY = item.value >= 0 ? zeroY - barHeight : zeroY
          const swapLiftY =
            isSwap && state.swappingIndices
              ? idx === state.swappingIndices[0]
                ? -4
                : 4
              : 0
          const labelY =
            item.value >= 0
              ? Math.max(15, barY - 6)
              : Math.min(svgHeight - 42, barY + barHeight + 13)

          return (
            <g
              key={slotKeys[idx] ?? item.id}
              className="rabit-bar-group"
              style={{
                transform: `translate(${centerX}px, ${swapLiftY}px)`,
              }}
            >
              <rect
                x={-barWidth / 2}
                y={barY}
                width={barWidth}
                height={barHeight}
                rx={Math.min(6, barWidth / 3)}
                fill={fill}
                fillOpacity={
                  isSwap ||
                  isCompare ||
                  isWrite ||
                  isMinCandidate ||
                  isRead ||
                  isActive ||
                  isDone
                    ? 0.88
                    : 0.92
                }
                stroke={stroke}
                strokeWidth={isMinCandidate ? 2.25 : 1.5}
                className="rabit-bar-rect"
              />

              {compactLabels && (
                <text
                  x={0}
                  y={labelY}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={650}
                  fill="var(--foreground)"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {opBadge ? `${opBadge} ` : ""}
                  {item.value}
                  {hasDuplicates ? ` #${item.initialIndex}` : ""}
                </text>
              )}

              {compactLabels && showIndices && (
                <text
                  x={0}
                  y={svgHeight - 44}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--viz-text-label)"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  [{idx}]
                </text>
              )}

              {pointers.length > 0 && (
                <text
                  x={0}
                  y={svgHeight - 28}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={700}
                  fill="var(--viz-state-pointer)"
                >
                  ↑ {pointers.join(",")}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
