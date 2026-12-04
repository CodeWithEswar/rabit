"use client"

import {
  computeSimulatedAddress,
  SIMULATED_ELEMENT_SIZES,
  type ArrayItemState,
  type SimulatedElementSize,
  type TraversalDirection,
} from "@rabit/algorithm-engine"
import { Badge, InsetPanel, Text } from "@rabit/ui"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { resolveUniqueItemKeys } from "../../components/renderers/render-keys"

export type ArrayMemoryCellRole =
  | "current"
  | "visited"
  | "complete"
  | "skipped"
  | "match"
  | "empty"
  | "unvisited"

export interface ArrayMemoryViewProps {
  items: readonly (ArrayItemState | null)[]
  currentIndex?: number | null
  nextIndex?: number | null
  visitedIndices?: readonly number[]
  completedIndices?: readonly number[]
  skippedIndices?: readonly number[]
  matchedIndices?: readonly number[]
  highlightMinIndex?: number | null
  highlightMaxIndex?: number | null
  logicalLength?: number
  sourceIndex?: number | null
  destinationIndex?: number | null
  readIndex?: number | null
  writeIndex?: number | null
  retainedPrefixLength?: number | null
  clearedIndices?: readonly number[]
  targetInsertionIndex?: number | null
  shiftedIndices?: readonly number[]
  duplicateSlotIndices?: readonly number[]
  showEmptySlots?: boolean
  showShiftPaths?: boolean
  showReadWritePointers?: boolean
  showRetainedPrefix?: boolean
  showLogicalBoundary?: boolean
  showCapacityBoundary?: boolean
  showLegend?: boolean
  capacityExceeded?: boolean
  leftPointerIndex?: number | null
  rightPointerIndex?: number | null
  activePair?: readonly [number, number] | null
  centerIndex?: number | null
  activeRangeBounds?: readonly [number, number] | null
  showLeftRightPointers?: boolean
  showSwapArcs?: boolean
  swapLabel?: string
  direction?: TraversalDirection
  stride?: number
  pointerLabel?: string
  showIndices?: boolean
  showValues?: boolean
  showTraversalPath?: boolean
  showVisitedElements?: boolean
  showSkippedElements?: boolean
  showSimulatedAddresses?: boolean
  autoScroll?: boolean
  baseAddress?: number
  elementSize?: SimulatedElementSize
  addressFormat?: "decimal" | "hex"
  compact?: boolean
  selectedIndex?: number | null
  onSelectIndex?: (index: number) => void
  emptyMessage?: string
}

const ROLE_LABELS: Record<ArrayMemoryCellRole, string> = {
  current: "Current",
  visited: "Visited",
  complete: "Complete",
  skipped: "Skipped",
  match: "Match",
  empty: "Empty",
  unvisited: "Unvisited",
}

const ROLE_TAGS: Record<ArrayMemoryCellRole, string> = {
  current: "active",
  visited: "visited",
  complete: "done",
  skipped: "skip",
  match: "match",
  empty: "empty",
  unvisited: "idle",
}

function getBaseStepWidthPx(compact: boolean, showAddresses: boolean): number {
  if (compact) return showAddresses ? 78 : 72
  return showAddresses ? 92 : 84
}

export function ArrayMemoryView({
  items,
  currentIndex = null,
  nextIndex = null,
  visitedIndices = [],
  completedIndices = [],
  skippedIndices = [],
  matchedIndices = [],
  highlightMinIndex = null,
  highlightMaxIndex = null,
  logicalLength,
  sourceIndex = null,
  destinationIndex = null,
  readIndex = null,
  writeIndex = null,
  retainedPrefixLength = null,
  clearedIndices = [],
  targetInsertionIndex = null,
  shiftedIndices = [],
  duplicateSlotIndices = [],
  showEmptySlots = true,
  showShiftPaths = true,
  showReadWritePointers = false,
  showRetainedPrefix = false,
  showLogicalBoundary = false,
  showCapacityBoundary = false,
  showLegend = true,
  capacityExceeded = false,
  leftPointerIndex = null,
  rightPointerIndex = null,
  activePair = null,
  centerIndex = null,
  activeRangeBounds = null,
  showLeftRightPointers = false,
  showSwapArcs = false,
  swapLabel,
  direction = "forward",
  stride = 1,
  pointerLabel = "i",
  showIndices = true,
  showValues = true,
  showTraversalPath = true,
  showVisitedElements = true,
  showSkippedElements = true,
  showSimulatedAddresses = false,
  autoScroll = false,
  baseAddress = 4096,
  elementSize = 4,
  addressFormat = "decimal",
  compact = false,
  selectedIndex: controlledSelectedIndex,
  onSelectIndex,
  emptyMessage = "Empty array [] — zero allocated elements, zero reads, zero writes.",
}: ArrayMemoryViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const arrowMarkerId = useId()
  const [uncontrolledSelected, setUncontrolledSelected] = useState<
    number | null
  >(null)

  const selectedIndex =
    controlledSelectedIndex !== undefined
      ? controlledSelectedIndex
      : uncontrolledSelected

  const handleSelect = (idx: number) => {
    setUncontrolledSelected(idx)
    onSelectIndex?.(idx)
  }

  const visibleEntries = useMemo(() => {
    const out: { item: ArrayItemState | null; idx: number }[] = []
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx] ?? null
      const withinLogical =
        logicalLength === undefined ? item !== null : idx < logicalLength
      const isMutationActive =
        idx === sourceIndex ||
        idx === destinationIndex ||
        idx === targetInsertionIndex ||
        item !== null
      if (!showEmptySlots && !withinLogical && !isMutationActive) {
        continue
      }
      out.push({ item, idx })
    }
    return out
  }, [
    destinationIndex,
    items,
    logicalLength,
    showEmptySlots,
    sourceIndex,
    targetInsertionIndex,
  ])

  const slotKeys = resolveUniqueItemKeys(items)
  const visitedSet = useMemo(() => new Set(visitedIndices), [visitedIndices])
  const completedSet = useMemo(
    () => new Set(completedIndices),
    [completedIndices],
  )
  const skippedSet = useMemo(() => new Set(skippedIndices), [skippedIndices])
  const matchedSet = useMemo(() => new Set(matchedIndices), [matchedIndices])
  const shiftedSet = useMemo(() => new Set(shiftedIndices), [shiftedIndices])
  const clearedSet = useMemo(() => new Set(clearedIndices), [clearedIndices])
  const duplicateSet = useMemo(
    () => new Set(duplicateSlotIndices),
    [duplicateSlotIndices],
  )

  const hasDuplicates = useMemo(() => {
    const counts = new Map<number, number>()
    for (const item of items) {
      if (!item) continue
      counts.set(item.value, (counts.get(item.value) ?? 0) + 1)
    }
    return Array.from(counts.values()).some((c) => c > 1)
  }, [items])

  const stepWidthPx = getBaseStepWidthPx(compact, showSimulatedAddresses)

  useEffect(() => {
    if (!autoScroll || currentIndex === null) return
    const container = scrollRef.current
    if (!container || typeof container.scrollTo !== "function") return
    const targetLeft = Math.max(
      0,
      currentIndex * stepWidthPx - container.clientWidth / 2 + stepWidthPx / 2,
    )
    container.scrollTo({ left: targetLeft, behavior: "smooth" })
  }, [autoScroll, currentIndex, stepWidthPx])

  if (items.length === 0) {
    return (
      <InsetPanel data-testid="array-memory-empty">
        <Text
          as="p"
          variant="small"
          style={{ margin: 0, color: "var(--text-secondary)" }}
        >
          {emptyMessage}
        </Text>
      </InsetPanel>
    )
  }

  const inspectedIndex =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < items.length
      ? selectedIndex
      : currentIndex !== null && currentIndex >= 0 && currentIndex < items.length
        ? currentIndex
        : null

  const inspectedItem =
    inspectedIndex !== null ? (items[inspectedIndex] ?? null) : null

  const resolveCellRole = (
    idx: number,
    item: ArrayItemState | null,
  ): ArrayMemoryCellRole => {
    if (
      idx === currentIndex ||
      idx === sourceIndex ||
      idx === destinationIndex ||
      (activePair !== null && (idx === activePair[0] || idx === activePair[1]))
    ) {
      return "current"
    }
    if (matchedSet.has(idx) || idx === targetInsertionIndex) return "match"
    if (completedSet.has(idx) || idx === centerIndex) return "complete"
    if (item === null) return "empty"
    if (showVisitedElements && (visitedSet.has(idx) || shiftedSet.has(idx))) {
      return "visited"
    }
    if (showSkippedElements && skippedSet.has(idx)) return "skipped"
    return "unvisited"
  }

  const showShiftOverlay =
    showShiftPaths &&
    sourceIndex !== null &&
    destinationIndex !== null &&
    sourceIndex !== destinationIndex &&
    sourceIndex >= 0 &&
    destinationIndex >= 0

  const showSwapOverlay =
    showSwapArcs &&
    activePair !== null &&
    activePair[0] !== activePair[1] &&
    activePair[0] >= 0 &&
    activePair[1] >= 0 &&
    activePair[0] < items.length &&
    activePair[1] < items.length

  const showJumpOverlay =
    showShiftOverlay ||
    showSwapOverlay ||
    (showTraversalPath &&
      stride > 1 &&
      currentIndex !== null &&
      nextIndex !== null &&
      currentIndex !== nextIndex &&
      currentIndex >= 0 &&
      nextIndex >= 0 &&
      currentIndex < items.length &&
      nextIndex < items.length)

  const overlayStartIdx = showShiftOverlay
    ? sourceIndex!
    : showSwapOverlay
      ? activePair![0]
      : (currentIndex ?? 0)
  const overlayEndIdx = showShiftOverlay
    ? destinationIndex!
    : showSwapOverlay
      ? activePair![1]
      : (nextIndex ?? 0)
  const visPosMap = new Map(visibleEntries.map((entry, visPos) => [entry.idx, visPos]))
  const startVisPos = visPosMap.get(overlayStartIdx) ?? overlayStartIdx
  const endVisPos = visPosMap.get(overlayEndIdx) ?? overlayEndIdx

  const totalTrackWidth = Math.max(1, visibleEntries.length) * stepWidthPx
  const fromX = startVisPos * stepWidthPx + stepWidthPx / 2
  const toX = endVisPos * stepWidthPx + stepWidthPx / 2
  const midX = (fromX + toX) / 2
  const arcPeakY = 6

  return (
    <div
      className="rabit-memory-view"
      data-testid="array-memory-view"
      data-direction={direction}
      data-stride={stride}
      data-capacity-exceeded={capacityExceeded ? "true" : undefined}
    >
      {showLegend && (
        <div className="rabit-search-legend" aria-label="Memory cell states">
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="unvisited"
              aria-hidden="true"
            />
            <span>{logicalLength !== undefined ? "Occupied" : "Unvisited"}</span>
          </span>
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="current"
              aria-hidden="true"
            />
            <span>Current (active)</span>
          </span>
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="visited"
              aria-hidden="true"
            />
            <span>{logicalLength !== undefined ? "Shifted" : "Visited"}</span>
          </span>
          {logicalLength !== undefined && showEmptySlots && (
            <span className="rabit-search-legend-item">
              <span
                className="rabit-search-swatch"
                data-kind="skipped"
                aria-hidden="true"
              />
              <span>Empty slot (∅)</span>
            </span>
          )}
          {stride > 1 && showSkippedElements && logicalLength === undefined && (
            <span className="rabit-search-legend-item">
              <span
                className="rabit-search-swatch"
                data-kind="skipped"
                aria-hidden="true"
              />
              <span>Skipped (stride {stride})</span>
            </span>
          )}
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="match"
              aria-hidden="true"
            />
            <span>
              {logicalLength !== undefined
                ? "Target / Match / Done"
                : "Candidate / Match / Done"}
            </span>
          </span>
        </div>
      )}

      {(showLogicalBoundary || showCapacityBoundary) &&
        logicalLength !== undefined && (
          <div className="rabit-memory-boundary-strip">
            {showLogicalBoundary && (
              <Badge tone="information">
                Logical [0..{Math.max(0, logicalLength - 1)}] · Length {logicalLength}
              </Badge>
            )}
            {showCapacityBoundary && (
              <Badge tone={capacityExceeded ? "warning" : "note"}>
                Capacity {items.length} · Available {Math.max(0, items.length - logicalLength)}
              </Badge>
            )}
          </div>
        )}

      <div
        ref={scrollRef}
        className="rabit-memory-scroll"
        data-compact={compact ? "true" : undefined}
      >
        <div
          className="rabit-memory-track"
          style={{
            minWidth: `${totalTrackWidth}px`,
            gridTemplateColumns: `repeat(${Math.max(1, visibleEntries.length)}, ${stepWidthPx}px)`,
          }}
          role="list"
          aria-label="Contiguous array memory track"
        >
          {showJumpOverlay && (
            <svg
              className="rabit-memory-jump-svg"
              width={totalTrackWidth}
              height={32}
              viewBox={`0 0 ${totalTrackWidth} 32`}
              aria-hidden="true"
              style={{ gridColumn: "1 / -1" }}
            >
              <defs>
                <marker
                  id={arrowMarkerId}
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon
                    points="0 0, 7 3.5, 0 7"
                    fill="var(--viz-state-active)"
                  />
                </marker>
              </defs>
              <path
                d={`M ${fromX} 28 Q ${midX} ${arcPeakY} ${toX} 28`}
                fill="none"
                stroke="var(--viz-state-active)"
                strokeWidth="2"
                strokeDasharray="4 3"
                markerEnd={`url(#${arrowMarkerId})`}
              />
              <text
                x={midX}
                y={12}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="var(--viz-state-active)"
              >
                {showShiftOverlay
                  ? `copy A[${destinationIndex}]←A[${sourceIndex}]`
                  : showSwapOverlay
                    ? (swapLabel ?? `swap A[${activePair![0]}]↔A[${activePair![1]}]`)
                    : direction === "reverse"
                      ? `-${stride}`
                      : `+${stride}`}
              </text>
            </svg>
          )}

          {visibleEntries.map(({ item, idx }) => {
            const role = resolveCellRole(idx, item)
            const isCurrent = idx === currentIndex
            const isSource = idx === sourceIndex
            const isDest = idx === destinationIndex
            const isReadPtr = showReadWritePointers && idx === readIndex
            const isWritePtr = showReadWritePointers && idx === writeIndex
            const isLeftPtr =
              showLeftRightPointers &&
              leftPointerIndex !== null &&
              idx === leftPointerIndex
            const isRightPtr =
              showLeftRightPointers &&
              rightPointerIndex !== null &&
              idx === rightPointerIndex
            const isCenter = centerIndex !== null && idx === centerIndex
            const isActivePairSlot =
              activePair !== null &&
              (idx === activePair[0] || idx === activePair[1])
            const isOutsideRange =
              activeRangeBounds !== null &&
              item !== null &&
              (idx < activeRangeBounds[0] || idx > activeRangeBounds[1])
            const isRetained =
              showRetainedPrefix &&
              retainedPrefixLength !== null &&
              idx < retainedPrefixLength &&
              item !== null
            const isCleared = item === null && clearedSet.has(idx)
            const isTarget = idx === targetInsertionIndex
            const isNext = showTraversalPath && idx === nextIndex
            const isMin = idx === highlightMinIndex
            const isMax = idx === highlightMaxIndex
            const isSelected = idx === inspectedIndex
            const isLogicalEnd =
              showLogicalBoundary &&
              logicalLength !== undefined &&
              idx === logicalLength - 1 &&
              logicalLength < items.length
            const simAddress = computeSimulatedAddress({
              baseAddress,
              index: idx,
              elementSize,
            })

            const subTags: string[] = []
            if (isMin) subTags.push("min")
            if (isMax) subTags.push("max")
            if (isTarget) subTags.push("target")
            if (isRetained) subTags.push("retained")
            if (duplicateSet.has(idx) && item) subTags.push("dup ref")
            if (matchedSet.has(idx) && !isMin && !isMax && !isTarget) {
              subTags.push("match")
            }

            return (
              <div
                key={slotKeys[idx] ?? `slot-${idx}`}
                className="rabit-memory-slot"
                data-logical-end={isLogicalEnd ? "true" : undefined}
                role="listitem"
              >
                <div className="rabit-memory-pointer-row">
                  {isLeftPtr && isRightPtr && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="complete"
                      data-pointer-kind="left-right"
                      title={`Left and Right pointers meet at [${idx}]`}
                    >
                      L=R
                    </span>
                  )}
                  {isLeftPtr && !isRightPtr && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="primary"
                      data-pointer-kind="left"
                      title={`Left pointer L = [${idx}]`}
                    >
                      ↓ L
                    </span>
                  )}
                  {isRightPtr && !isLeftPtr && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="secondary"
                      data-pointer-kind="right"
                      title={`Right pointer R = [${idx}]`}
                    >
                      ↓ R
                    </span>
                  )}
                  {isCenter && !(isLeftPtr && isRightPtr) && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="complete"
                      title={`Fixed center index [${idx}]`}
                    >
                      Center
                    </span>
                  )}
                  {isReadPtr && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="secondary"
                      data-pointer-kind="read"
                      title={`Read pointer R = [${idx}]`}
                    >
                      R [{idx}]
                    </span>
                  )}
                  {isWritePtr && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="primary"
                      data-pointer-kind="write"
                      title={`Write pointer W = [${idx}]`}
                    >
                      W [{idx}]
                    </span>
                  )}
                  {!isReadPtr && isSource && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="secondary"
                      title={`Source index [${idx}]`}
                    >
                      src [{idx}]
                    </span>
                  )}
                  {!isWritePtr && isDest && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="primary"
                      title={`Destination index [${idx}]`}
                    >
                      dst [{idx}]
                    </span>
                  )}
                  {!isSource && !isDest && isCurrent && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="primary"
                      title={`Active pointer ${pointerLabel} = ${idx}`}
                    >
                      ↓ {pointerLabel}
                    </span>
                  )}
                  {!isCurrent && !isSource && !isDest && isNext && (
                    <span
                      className="rabit-cell-pointer-chip"
                      data-role="boundary"
                      title={`Next index [${idx}]`}
                    >
                      {direction === "reverse" ? "← next" : "next →"}
                    </span>
                  )}
                  {subTags.map((tag) => (
                    <span key={tag} className="rabit-memory-badge-mini">
                      {tag}
                    </span>
                  ))}
                </div>

                {showIndices && (
                  <span className="rabit-cell-index">[{idx}]</span>
                )}

                <button
                  type="button"
                  className="rabit-memory-cell-btn"
                  data-role={role}
                  data-retained={isRetained ? "true" : undefined}
                  data-cleared={isCleared ? "true" : undefined}
                  data-outside-range={isOutsideRange ? "true" : undefined}
                  data-active-pair={isActivePairSlot ? "true" : undefined}
                  data-center={isCenter ? "true" : undefined}
                  data-selected={isSelected ? "true" : undefined}
                  aria-pressed={isSelected}
                  aria-label={`Index ${idx}, ${item ? `value ${item.value}` : "empty"}, ${ROLE_LABELS[role]}${
                    showSimulatedAddresses
                      ? `, simulated address ${addressFormat === "hex" ? simAddress.hex : simAddress.decimal}`
                      : ""
                  }`}
                  onClick={() => handleSelect(idx)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" && idx + 1 < items.length) {
                      e.preventDefault()
                      handleSelect(idx + 1)
                    } else if (e.key === "ArrowLeft" && idx - 1 >= 0) {
                      e.preventDefault()
                      handleSelect(idx - 1)
                    }
                  }}
                >
                  <span className="rabit-memory-cell-value">
                    {!item ? "∅" : showValues ? item.value : "•"}
                  </span>
                  {item && (hasDuplicates || duplicateSet.has(idx)) && showValues && (
                    <span className="rabit-memory-cell-dup">
                      {item.id}
                    </span>
                  )}
                  <span className="rabit-cell-op-tag">
                    {isCleared ? "cleared" : ROLE_TAGS[role]}
                  </span>
                </button>

                {showSimulatedAddresses && (
                  <span
                    className="rabit-memory-address-chip"
                    data-testid={`sim-addr-${idx}`}
                    title={`Simulated address = ${baseAddress} + ${idx} × ${elementSize} = ${simAddress.decimal} (${simAddress.hex})`}
                  >
                    {addressFormat === "hex"
                      ? simAddress.hex
                      : simAddress.decimal}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {inspectedIndex !== null && (
        <div
          className="rabit-memory-slot-readout"
          data-testid="array-memory-slot-inspector"
        >
          <div className="rabit-memory-slot-readout-row">
            <Badge tone={inspectedIndex === currentIndex ? "information" : "note"}>
              Slot A[{inspectedIndex}]
            </Badge>
            <span>
              Value:{" "}
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {inspectedItem ? inspectedItem.value : "empty (∅)"}
              </strong>
            </span>
            <span>
              State:{" "}
              <strong>
                {ROLE_LABELS[resolveCellRole(inspectedIndex, inspectedItem)]}
              </strong>
            </span>
            <span>
              Simulated Addr ({SIMULATED_ELEMENT_SIZES.includes(elementSize) ? `${elementSize}B` : `${elementSize}B`}):{" "}
              <code style={{ fontVariantNumeric: "tabular-nums" }}>
                {baseAddress} + {inspectedIndex} × {elementSize} ={" "}
                {
                  computeSimulatedAddress({
                    baseAddress,
                    index: inspectedIndex,
                    elementSize,
                  }).decimal
                }{" "}
                (
                {
                  computeSimulatedAddress({
                    baseAddress,
                    index: inspectedIndex,
                    elementSize,
                  }).hex
                }
                )
              </code>
            </span>
          </div>
          {showSimulatedAddresses && (
            <p className="rabit-memory-disclaimer">
              Illustrative simulated linear addresses for learning byte offsets —
              JavaScript engines store Arrays using dynamic objects and element
              references rather than fixed C-style structs.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
