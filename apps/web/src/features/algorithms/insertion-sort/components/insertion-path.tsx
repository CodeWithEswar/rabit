"use client"

/**
 * Lightweight SVG overlay showing directional rightward shift arcs
 * or insertion confirmation connectors without distracting motion on reduced-motion devices.
 */
export function InsertionPathOverlay({
  width,
  slotWidth,
  cellCenter,
  shiftIndices,
  insertionIndex,
}: {
  width: number
  slotWidth: number
  cellCenter: number
  shiftIndices: [number, number] | null
  insertionIndex: number | null
}) {
  if (!shiftIndices && insertionIndex === null) return null

  return (
    <svg
      data-testid="insertion-path-overlay"
      width={width}
      height={28}
      style={{
        position: "absolute",
        left: 0,
        top: "-8px",
        pointerEvents: "none",
        overflow: "visible",
      }}
      aria-hidden="true"
    >
      {shiftIndices && (() => {
        const [fromIdx, toIdx] = shiftIndices
        const x1 = fromIdx * slotWidth + cellCenter
        const x2 = toIdx * slotWidth + cellCenter
        const midX = (x1 + x2) / 2
        return (
          <g>
            <path
              d={`M ${x1} 22 Q ${midX} 4 ${x2} 22`}
              fill="none"
              stroke="var(--viz-state-shift)"
              strokeWidth={2}
              strokeDasharray="4 3"
            />
            <polygon
              points={`${x2},24 ${x2 - 5},16 ${x2 + 2},16`}
              fill="var(--viz-state-shift)"
            />
          </g>
        )
      })()}

      {insertionIndex !== null && (() => {
        const x = insertionIndex * slotWidth + cellCenter
        return (
          <g>
            <line
              x1={x}
              y1={0}
              x2={x}
              y2={20}
              stroke="var(--viz-state-key)"
              strokeWidth={2}
              strokeDasharray="3 3"
            />
            <polygon
              points={`${x},24 ${x - 4},17 ${x + 4},17`}
              fill="var(--viz-state-key)"
            />
          </g>
        )
      })()}
    </svg>
  )
}
