"use client"

/**
 * Conceptual empty insertion slot rendered in place of the extracted key
 * and shifted left as elements move right.
 */
export function InsertionSlotCell({
  index,
  isTargetSlot,
  leftPx,
  topPx = 10,
}: {
  index: number
  isTargetSlot: boolean
  leftPx: number
  topPx?: number
}) {
  return (
    <div
      role="listitem"
      data-testid="insertion-empty-slot"
      aria-label={
        isTargetSlot
          ? `Insertion destination slot [${index}], empty`
          : `Empty slot [${index}]`
      }
      className="rabit-cell-item rabit-insertion-slot"
      data-target={isTargetSlot ? "true" : undefined}
      style={{
        position: "absolute",
        left: 0,
        top: `${topPx}px`,
        transform: `translate(${leftPx}px, 0px)`,
      }}
    >
      <span className="rabit-cell-index">[{index}]</span>
      <div className="rabit-insertion-slot-box">
        <span className="rabit-insertion-slot-label">
          {isTargetSlot ? "INSERT" : "EMPTY"}
        </span>
        <span className="rabit-insertion-slot-sub">
          {isTargetSlot ? `slot [${index}]` : "hole"}
        </span>
      </div>
    </div>
  )
}
