"use client"

import { getGapConnectionEdges, type ShellSortState } from "@rabit/algorithm-engine"
import type { ArrayTrackGeometry } from "../../components/renderers/array-cell-renderer"

const GROUP_STROKE_PALETTE = [
  "var(--viz-state-active, #3b82f6)",
  "var(--viz-state-key, #8b5cf6)",
  "var(--viz-state-sorted, #10b981)",
  "var(--viz-state-swap, #f59e0b)",
  "var(--accent-secondary, #06b6d4)",
]

export function GapConnectionOverlay({
  elementCount,
  shellState,
  slotStepPx,
  cellCenterPx,
  trackWidth: width,
}: ArrayTrackGeometry & {
  shellState: ShellSortState
}) {
  const gap = shellState.currentGap
  if (elementCount <= 1 || !gap || gap >= elementCount) {
    return null
  }

  const height = 54
  const baselineY = height - 4

  const edges = getGapConnectionEdges(elementCount, gap)
  const visibleEdges =
    shellState.activeGroup !== null
      ? edges.filter((e) => e.remainder === shellState.activeGroup)
      : edges.slice(0, 24)

  const activeLeft =
    shellState.shiftFrom ?? shellState.compareLeftIndex
  const activeRight =
    shellState.shiftTo ?? shellState.compareRightIndex
  const isShift = shellState.shiftFrom !== null && shellState.shiftTo !== null

  return (
    <div
      className="rabit-shell-arc-wrap"
      aria-label={`Gap connection overlay for stride h = ${gap}`}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{
          display: "block",
          width: `${width}px`,
          height: `${height}px`,
        }}
        role="img"
        aria-label={
          activeLeft !== null && activeRight !== null
            ? `Stride ${gap} · ${isShift ? "shift" : "compare"} indices ${activeLeft} and ${activeRight}`
            : `Stride ${gap} arcs between j - ${gap} and j`
        }
      >
        {visibleEdges.map((edge) => {
          const x1 = edge.from * slotStepPx + cellCenterPx
          const x2 = edge.to * slotStepPx + cellCenterPx
          const midX = (x1 + x2) / 2
          const spanRatio = Math.min(1, Math.max(0.25, (x2 - x1) / Math.max(slotStepPx, 1) / Math.max(1, elementCount - 1)))
          const ctrlY = Math.max(10, baselineY - (20 + spanRatio * 26))
          const isHighlighted =
            activeLeft !== null &&
            activeRight !== null &&
            ((edge.from === activeLeft && edge.to === activeRight) ||
              (edge.from === activeRight && edge.to === activeLeft))
          const color = isHighlighted
            ? isShift
              ? "var(--viz-state-shift, var(--viz-state-swap, #f59e0b))"
              : "var(--viz-state-compare, #ec4899)"
            : GROUP_STROKE_PALETTE[edge.remainder % GROUP_STROKE_PALETTE.length]!

          return (
            <path
              key={`${edge.from}-${edge.to}`}
              d={`M ${x1} ${baselineY} Q ${midX} ${ctrlY} ${x2} ${baselineY}`}
              fill="none"
              stroke={color}
              strokeWidth={isHighlighted ? 2.6 : 1.4}
              strokeOpacity={isHighlighted ? 0.96 : 0.42}
              strokeDasharray={isHighlighted ? undefined : "4 3"}
            />
          )
        })}

        {activeLeft !== null && activeRight !== null && (
          <g>
            {(() => {
              const x1 = activeLeft * slotStepPx + cellCenterPx
              const x2 = activeRight * slotStepPx + cellCenterPx
              const labelX = Math.min(width - 30, Math.max(30, (x1 + x2) / 2))
              return (
                <text
                  x={labelX}
                  y={11}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={700}
                  fill={
                    isShift
                      ? "var(--viz-state-shift, var(--viz-state-swap, #f59e0b))"
                      : "var(--viz-state-compare, #ec4899)"
                  }
                >
                  {isShift ? `Shift +${gap}` : `Gap ${gap}`}
                </text>
              )
            })()}
          </g>
        )}
      </svg>
    </div>
  )
}
