"use client"

import type { CocktailSortState } from "@rabit/algorithm-engine"
import type { ArrayTrackGeometry } from "../../components/renderers/array-cell-renderer"

export function BidirectionalTraversalLane({
  elementCount,
  cocktailState,
  slotStepPx,
  cellCenterPx,
  trackWidth: totalWidth,
}: ArrayTrackGeometry & {
  cocktailState: CocktailSortState
}) {
  if (elementCount <= 1 || cocktailState.phase === "completed") {
    return null
  }

  const { left, right, direction, comparingIndices, swappingIndices } =
    cocktailState
  if (left >= right) return null

  const height = 42
  const startX = left * slotStepPx + cellCenterPx
  const endX = right * slotStepPx + cellCenterPx
  const lineY = 22
  const isBackward = direction === "backward"
  const highlightPair = swappingIndices ?? comparingIndices

  return (
    <div
      className="rabit-cocktail-lane-wrap"
      aria-label={`Traversal lane across active range ${left} to ${right}`}
    >
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        width={totalWidth}
        height={height}
        style={{
          display: "block",
          width: `${totalWidth}px`,
          height: `${height}px`,
        }}
        role="img"
        aria-label={
          isBackward
            ? `Backward sweep arrow from index ${right} to ${left}`
            : `Forward sweep arrow from index ${left} to ${right}`
        }
      >
        {/* Active range guide track */}
        <line
          x1={startX}
          y1={lineY}
          x2={endX}
          y2={lineY}
          stroke={
            isBackward
              ? "var(--viz-state-key, #8b5cf6)"
              : "var(--viz-state-active, #3b82f6)"
          }
          strokeWidth={2.2}
          strokeDasharray="5 4"
        />

        {/* Boundary end ticks */}
        <line x1={startX} y1={12} x2={startX} y2={32} stroke="var(--viz-state-sorted, #10b981)" strokeWidth={2} />
        <line x1={endX} y1={12} x2={endX} y2={32} stroke="var(--viz-state-sorted, #10b981)" strokeWidth={2} />

        {/* Direction arrowhead */}
        {isBackward ? (
          <polygon
            points={`${startX},${lineY} ${startX + 9},${lineY - 5} ${startX + 9},${lineY + 5}`}
            fill="var(--viz-state-key, #8b5cf6)"
          />
        ) : (
          <polygon
            points={`${endX},${lineY} ${endX - 9},${lineY - 5} ${endX - 9},${lineY + 5}`}
            fill="var(--viz-state-active, #3b82f6)"
          />
        )}

        {/* Active comparison / swap bridge inside lane */}
        {highlightPair && (
          <rect
            x={highlightPair[0] * slotStepPx + 6}
            y={lineY - 6}
            width={Math.max(12, (highlightPair[1] - highlightPair[0] + 1) * slotStepPx - 12)}
            height={12}
            rx={6}
            fill={
              swappingIndices
                ? "var(--viz-state-swap, #f59e0b)"
                : "var(--viz-state-compare, #ec4899)"
            }
            fillOpacity={0.35}
          />
        )}

        <text
          x={Math.min(totalWidth - 32, Math.max(32, (startX + endX) / 2))}
          y={11}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight={600}
          fill="var(--text-secondary)"
        >
          {isBackward ? "← Backward" : "Forward →"}
        </text>
      </svg>
    </div>
  )
}
