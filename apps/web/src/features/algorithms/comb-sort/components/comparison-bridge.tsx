"use client"

import type { CombSortState } from "@rabit/algorithm-engine"
import type { ArrayTrackGeometry } from "../../components/renderers/array-cell-renderer"

export function CombComparisonBridge({
  elementCount,
  combState,
  slotStepPx,
  cellCenterPx,
  trackWidth: width,
}: ArrayTrackGeometry & {
  combState: CombSortState
}) {
  const pair = combState.swappingIndices ?? combState.comparingIndices
  if (elementCount <= 1 || !pair || combState.phase === "completed") {
    return null
  }

  const [leftIdx, rightIdx] = pair
  const height = 56
  const x1 = leftIdx * slotStepPx + cellCenterPx
  const x2 = rightIdx * slotStepPx + cellCenterPx
  const baselineY = height - 4
  const ctrlY = 12
  const isSwap = combState.swappingIndices !== null
  const color = isSwap
    ? "var(--viz-state-swap, #f59e0b)"
    : "var(--viz-state-key, #8b5cf6)"
  const distance = rightIdx - leftIdx

  return (
    <div
      className="rabit-comb-bridge-wrap"
      aria-label={`Comparison bridge connecting index ${leftIdx} and index ${rightIdx}, gap ${distance}`}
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
          isSwap
            ? `Long-distance swap bridge between ${leftIdx} and ${rightIdx} across distance ${distance}`
            : `Comparison bridge between ${leftIdx} and ${rightIdx} across gap ${distance}`
        }
      >
        <path
          d={`M ${x1} ${baselineY} L ${x1} ${ctrlY + 10} L ${x2} ${ctrlY + 10} L ${x2} ${baselineY}`}
          fill="none"
          stroke={color}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <circle cx={x1} cy={baselineY - 2} r={3.5} fill={color} />
        <circle cx={x2} cy={baselineY - 2} r={3.5} fill={color} />
        <text
          x={Math.min(width - 30, Math.max(30, (x1 + x2) / 2))}
          y={ctrlY + 4}
          textAnchor="middle"
          fontSize="11"
          fontWeight={700}
          fill={color}
        >
          {isSwap ? "Swap" : `Gap ${distance}`}
        </text>
      </svg>
    </div>
  )
}

export function CombGapRuler({
  elementCount,
  combState,
  slotStepPx,
  cellCenterPx,
  trackWidth: width,
}: ArrayTrackGeometry & {
  combState: CombSortState
}) {
  const pair = combState.swappingIndices ?? combState.comparingIndices
  if (elementCount <= 1 || combState.phase === "completed") {
    return null
  }

  const leftIdx = pair ? pair[0] : 0
  const rightIdx = pair ? pair[1] : Math.min(elementCount - 1, Math.max(0, combState.gap))
  const x1 = leftIdx * slotStepPx + cellCenterPx
  const x2 = rightIdx * slotStepPx + cellCenterPx
  const dist = Math.max(0, rightIdx - leftIdx)

  return (
    <div
      className="rabit-comb-ruler-wrap"
      aria-label={`Gap distance ruler from ${leftIdx} to ${rightIdx} spanning ${dist} slots`}
    >
      <svg
        viewBox={`0 0 ${width} 28`}
        width={width}
        height={28}
        style={{
          display: "block",
          width: `${width}px`,
          height: "28px",
        }}
        role="img"
        aria-label={`Distance ruler j - i = ${dist}`}
      >
        <line
          x1={x1}
          y1={10}
          x2={x2}
          y2={10}
          stroke="var(--border-strong, #52525b)"
          strokeWidth={1.8}
        />
        <line x1={x1} y1={4} x2={x1} y2={16} stroke="var(--viz-state-key, #8b5cf6)" strokeWidth={2} />
        <line x1={x2} y1={4} x2={x2} y2={16} stroke="var(--viz-state-key, #8b5cf6)" strokeWidth={2} />
        <text
          x={Math.min(width - 30, Math.max(30, (x1 + x2) / 2))}
          y={25}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight={600}
          fill="var(--text-secondary)"
        >
          j − i = {dist}
        </text>
      </svg>
    </div>
  )
}
