"use client"

import type {
  ArrayItemState,
  RotationCycleInfo,
  RotationDirection,
} from "@rabit/algorithm-engine"
import { Badge, InsetPanel, Text } from "@rabit/ui"
import { useId, useMemo, useState } from "react"

export interface CircularArrayViewProps {
  items: readonly (ArrayItemState | null)[]
  logicalLength: number
  direction: RotationDirection
  requestedDistance: number
  normalizedDistance: number
  effectiveLeftDistance: number
  sourceIndex?: number | null
  destinationIndex?: number | null
  activePair?: readonly [number, number] | null
  activeSegment?: readonly [number, number] | null
  finalizedIndices?: readonly number[]
  cycles?: readonly RotationCycleInfo[]
  activeCycle?: number | null
  completedCycles?: readonly number[]
  showIndices?: boolean
  showValues?: boolean
  showElementIds?: boolean
  showDirection?: boolean
  showCyclePaths?: boolean
  showMovementArrows?: boolean
  showWraparoundPaths?: boolean
  showSegmentHighlight?: boolean
  showFinalizedElements?: boolean
  emptyMessage?: string
}

const CYCLE_TONE_VARS = [
  "var(--viz-state-active)",
  "var(--viz-state-key)",
  "var(--viz-state-done)",
  "var(--viz-state-compare)",
] as const

export function CircularArrayView({
  items,
  logicalLength,
  direction,
  requestedDistance,
  normalizedDistance,
  effectiveLeftDistance,
  sourceIndex = null,
  destinationIndex = null,
  activePair = null,
  activeSegment = null,
  finalizedIndices = [],
  cycles = [],
  activeCycle = null,
  completedCycles = [],
  showIndices = true,
  showValues = true,
  showElementIds = true,
  showDirection = true,
  showCyclePaths = true,
  showMovementArrows = true,
  showWraparoundPaths = true,
  showSegmentHighlight = true,
  showFinalizedElements = true,
  emptyMessage = "Empty logical array (n = 0). Circular ring contains 0 positions.",
}: CircularArrayViewProps) {
  const markerId = useId().replace(/:/g, "")
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [showAllCycles, setShowAllCycles] = useState(true)

  const logicalItems = useMemo(
    () => items.slice(0, logicalLength),
    [items, logicalLength],
  )
  const finalizedSet = useMemo(
    () => new Set(finalizedIndices),
    [finalizedIndices],
  )
  const completedCycleSet = useMemo(
    () => new Set(completedCycles),
    [completedCycles],
  )

  const cycleByNode = useMemo(() => {
    const map = new Map<number, number>()
    for (const cycle of cycles) {
      for (const idx of cycle.sequence) {
        if (!map.has(idx)) map.set(idx, cycle.cycleIndex)
      }
    }
    return map
  }, [cycles])

  if (logicalLength === 0) {
    return (
      <div className="rabit-circular-view" data-testid="circular-array-view">
        <InsetPanel>
          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            {emptyMessage}
          </Text>
        </InsetPanel>
      </div>
    )
  }

  const isDense = logicalLength > 20
  const svgSize = isDense ? 460 : 380
  const cx = svgSize / 2
  const cy = svgSize / 2
  const radius =
    logicalLength <= 4
      ? 105
      : logicalLength <= 10
        ? 124
        : logicalLength <= 16
          ? 142
          : 170
  const outerLabelRadius = radius + (isDense ? 24 : 30)
  const nodeRadius =
    logicalLength <= 8 ? 22 : logicalLength <= 14 ? 18 : logicalLength <= 24 ? 13 : 9

  const coords = Array.from({ length: logicalLength }, (_, i) => {
    const theta = -Math.PI / 2 + (2 * Math.PI * i) / logicalLength
    return {
      i,
      x: cx + radius * Math.cos(theta),
      y: cy + radius * Math.sin(theta),
      lx: cx + outerLabelRadius * Math.cos(theta),
      ly: cy + outerLabelRadius * Math.sin(theta),
    }
  })

  const inspectedIndex =
    selectedIndex !== null && selectedIndex < logicalLength
      ? selectedIndex
      : destinationIndex ?? sourceIndex ?? 0
  const inspectedItem = logicalItems[inspectedIndex] ?? null

  const hasMoveArrow =
    showMovementArrows &&
    sourceIndex !== null &&
    destinationIndex !== null &&
    sourceIndex !== destinationIndex &&
    sourceIndex >= 0 &&
    destinationIndex >= 0 &&
    sourceIndex < logicalLength &&
    destinationIndex < logicalLength

  const hasSwapChord =
    showMovementArrows &&
    activePair !== null &&
    activePair[0] !== activePair[1] &&
    activePair[0] >= 0 &&
    activePair[1] >= 0 &&
    activePair[0] < logicalLength &&
    activePair[1] < logicalLength

  const isWrapMove =
    showWraparoundPaths &&
    hasMoveArrow &&
    ((direction === "left" && sourceIndex! < destinationIndex!) ||
      (direction === "right" && sourceIndex! > destinationIndex!) ||
      sourceIndex! > destinationIndex!)

  return (
    <div
      className="rabit-circular-view"
      data-testid="circular-array-view"
      data-dense={isDense ? "true" : undefined}
      data-direction={direction}
    >
      <div className="rabit-circular-toolbar">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
          <Badge tone="information">
            {direction === "left" ? "↺ Left rotation" : "↻ Right rotation"}
          </Badge>
          <Badge tone="note">
            req = {requestedDistance}, k = {normalizedDistance}, d ={" "}
            {effectiveLeftDistance}
          </Badge>
        </div>
        {cycles.length > 0 && (
          <button
            type="button"
            className="rabit-circular-cycle-toggle"
            onClick={() => setShowAllCycles((prev) => !prev)}
          >
            {showAllCycles ? "Focus active cycle" : "Show all cycles"}
          </button>
        )}
      </div>

      <div className="rabit-circular-canvas-grid">
        <svg
          className="rabit-circular-svg"
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          role="img"
          aria-label={`Circular array ring of ${logicalLength} logical slots (${direction} rotation by ${normalizedDistance})`}
        >
          <defs>
            <marker
              id={`circ-arrow-${markerId}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--viz-state-active)" />
            </marker>
            <marker
              id={`circ-cycle-${markerId}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--viz-state-key)" />
            </marker>
          </defs>

          {/* Base circular index track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />

          {/* Direction guide arc in center */}
          {showDirection && logicalLength > 1 && (
            <g aria-hidden="true">
              <path
                d={
                  direction === "left"
                    ? `M ${cx + 34} ${cy - 18} A 38 38 0 0 0 ${cx - 34} ${cy - 18}`
                    : `M ${cx - 34} ${cy - 18} A 38 38 0 0 1 ${cx + 34} ${cy - 18}`
                }
                fill="none"
                stroke="var(--viz-state-active)"
                strokeWidth={2}
                markerEnd={`url(#circ-arrow-${markerId})`}
              />
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize={12}
                fontWeight={700}
              >
                {direction === "left" ? `↺ Left ${normalizedDistance}` : `↻ Right ${normalizedDistance}`}
              </text>
              <text
                x={cx}
                y={cy + 20}
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize={10}
              >
                d = {effectiveLeftDistance} · n = {logicalLength}
              </text>
            </g>
          )}

          {/* Disjoint juggling cycle polygons */}
          {showCyclePaths &&
            cycles.map((cycle) => {
              const isCurrent = activeCycle === cycle.cycleIndex
              if (!showAllCycles && !isCurrent && activeCycle !== null) {
                return null
              }
              const colorVar =
                CYCLE_TONE_VARS[(cycle.cycleIndex - 1) % CYCLE_TONE_VARS.length]!
              const isDone = completedCycleSet.has(cycle.cycleIndex)
              return (
                <g key={`cycle-path-${cycle.cycleIndex}`} opacity={isCurrent || isDone ? 0.9 : 0.42}>
                  {cycle.sequence.slice(0, -1).map((fromIdx, stepIdx) => {
                    const toIdx = cycle.sequence[stepIdx + 1]!
                    const p1 = coords[fromIdx]
                    const p2 = coords[toIdx]
                    if (!p1 || !p2) return null
                    return (
                      <line
                        key={`edge-${cycle.cycleIndex}-${stepIdx}`}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={colorVar}
                        strokeWidth={isCurrent ? 2.25 : 1.4}
                        strokeDasharray={isDone ? undefined : "5 3"}
                        markerEnd={
                          isCurrent ? `url(#circ-cycle-${markerId})` : undefined
                        }
                      />
                    )
                  })}
                </g>
              )
            })}

          {/* Active reversal segment chord / arc highlight */}
          {showSegmentHighlight &&
            activeSegment &&
            activeSegment[0] < activeSegment[1] && (
              <g>
                {Array.from(
                  { length: activeSegment[1] - activeSegment[0] + 1 },
                  (_, offset) => activeSegment[0] + offset,
                ).map((idx) => {
                  const pt = coords[idx]
                  if (!pt) return null
                  return (
                    <circle
                      key={`seg-${idx}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={nodeRadius + 5}
                      fill="none"
                      stroke="var(--viz-state-key)"
                      strokeWidth={1.6}
                      strokeDasharray="3 2"
                    />
                  )
                })}
              </g>
            )}

          {/* Active swap chord */}
          {hasSwapChord && coords[activePair![0]] && coords[activePair![1]] && (
            <line
              x1={coords[activePair![0]]!.x}
              y1={coords[activePair![0]]!.y}
              x2={coords[activePair![1]]!.x}
              y2={coords[activePair![1]]!.y}
              stroke="var(--viz-state-active)"
              strokeWidth={2.5}
              markerStart={`url(#circ-arrow-${markerId})`}
              markerEnd={`url(#circ-arrow-${markerId})`}
            />
          )}

          {/* Active source -> destination movement chord */}
          {hasMoveArrow && coords[sourceIndex!] && coords[destinationIndex!] && (
            <path
              d={`M ${coords[sourceIndex!]!.x} ${coords[sourceIndex!]!.y} Q ${cx} ${cy} ${coords[destinationIndex!]!.x} ${coords[destinationIndex!]!.y}`}
              fill="none"
              stroke="var(--viz-state-active)"
              strokeWidth={2.5}
              strokeDasharray={isWrapMove ? "6 3" : undefined}
              markerEnd={`url(#circ-arrow-${markerId})`}
            />
          )}

          {/* Fixed outer index anchors & interactive slot nodes */}
          {coords.map(({ i, x, y, lx, ly }) => {
            const item = logicalItems[i]
            const isSource = sourceIndex === i
            const isDest = destinationIndex === i
            const isPair =
              activePair !== null && (activePair[0] === i || activePair[1] === i)
            const isDone =
              showFinalizedElements && finalizedSet.has(i)
            const cycleId = cycleByNode.get(i)
            const isInActiveCycle =
              cycleId !== undefined && activeCycle === cycleId
            const isSelected = inspectedIndex === i

            const stroke =
              isSource || isDest || isPair
                ? "var(--viz-state-active)"
                : isDone
                  ? "var(--viz-state-done)"
                  : isInActiveCycle
                    ? "var(--viz-state-key)"
                    : "var(--border-strong)"

            const fill =
              isSource || isDest || isPair
                ? "color-mix(in srgb, var(--viz-state-active) 18%, var(--surface))"
                : isDone
                  ? "color-mix(in srgb, var(--viz-state-done) 14%, var(--surface))"
                  : "var(--surface)"

            return (
              <g
                key={`circ-slot-${i}`}
                role="button"
                tabIndex={0}
                aria-label={`Slot ${i}: ${item ? `value ${item.value} (${item.id})` : "empty"}${cycleId ? `, Cycle ${cycleId}` : ""}`}
                onClick={() => setSelectedIndex(i)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") {
                    e.preventDefault()
                    setSelectedIndex((i + 1) % logicalLength)
                  } else if (e.key === "ArrowLeft") {
                    e.preventDefault()
                    setSelectedIndex((i - 1 + logicalLength) % logicalLength)
                  } else if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    setSelectedIndex(i)
                  }
                }}
                style={{ cursor: "pointer" }}
              >
                {/* Stationary outer slot index label */}
                {showIndices && (
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize={isDense ? 9 : 11}
                    fontWeight={600}
                  >
                    [{i}]
                  </text>
                )}

                <circle
                  cx={x}
                  cy={y}
                  r={nodeRadius}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || isSource || isDest ? 2.5 : 1.5}
                />

                {!isDense && showValues && item && (
                  <text
                    x={x}
                    y={showElementIds ? y - 1 : y + 4}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize={String(item.value).length > 3 ? 10 : 12}
                    fontWeight={700}
                  >
                    {item.value}
                  </text>
                )}

                {!isDense && showElementIds && item && (
                  <text
                    x={x}
                    y={y + 11}
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize={8}
                  >
                    {item.id}
                  </text>
                )}
              </g>
            )
          })}
        </svg>

        <div className="rabit-circular-readout-panel">
          <div className="rabit-algo-kicker">Circular slot inspector</div>
          <div style={{ display: "grid", gap: "0.35rem", fontSize: "0.8rem" }}>
            <div>
              Fixed index: <strong>[{inspectedIndex}]</strong>
            </div>
            <div>
              Current value:{" "}
              <strong>{inspectedItem ? inspectedItem.value : "empty"}</strong>
            </div>
            {showElementIds && inspectedItem && (
              <div>
                Element ID: <code>{inspectedItem.id}</code> (origin [
                {inspectedItem.initialIndex}])
              </div>
            )}
            {cycleByNode.has(inspectedIndex) && (
              <div>
                Cycle membership:{" "}
                <Badge tone="information">
                  Cycle {cycleByNode.get(inspectedIndex)}
                </Badge>
              </div>
            )}
            {(sourceIndex !== null || destinationIndex !== null) && (
              <div>
                Transfer:{" "}
                <strong>
                  src [{sourceIndex ?? "—"}] → dst [{destinationIndex ?? "—"}]
                  {isWrapMove ? " (wraparound)" : ""}
                </strong>
              </div>
            )}
          </div>

          {cycles.length > 0 && (
            <div style={{ display: "grid", gap: "0.35rem", marginTop: "0.4rem" }}>
              <span className="rabit-algo-kicker">Cycle decomposition</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                {cycles.map((c) => (
                  <Badge
                    key={`badge-cycle-${c.cycleIndex}`}
                    tone={
                      completedCycleSet.has(c.cycleIndex)
                        ? "success"
                        : activeCycle === c.cycleIndex
                          ? "warning"
                          : "note"
                    }
                  >
                    C{c.cycleIndex}: {c.sequence.join("→")} ({c.length})
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
