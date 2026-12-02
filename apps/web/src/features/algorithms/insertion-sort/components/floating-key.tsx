"use client"

import type { ArrayItemState } from "@rabit/algorithm-engine"

/**
 * Floating key badge/card displaying the currently held element outside the array.
 * Preserves element identity and original index across shifts and insertions.
 */
export function FloatingKeyCard({
  heldKey,
  holeIndex,
  insertionIndex,
  showDuplicateTag = false,
}: {
  heldKey: ArrayItemState | null
  holeIndex: number | null
  insertionIndex: number | null
  showDuplicateTag?: boolean
}) {
  if (!heldKey) {
    return (
      <div
        className="rabit-floating-key-lane"
        data-active="false"
        aria-label="Floating key lane (empty)"
      >
        <span className="rabit-floating-key-idle">
          Key buffer ready — the next unsorted element lifts here during each pass
        </span>
      </div>
    )
  }

  const slotStatus =
    insertionIndex !== null
      ? `Target slot [${insertionIndex}]`
      : holeIndex !== null
        ? `Open slot [${holeIndex}]`
        : "Held"

  return (
    <div
      className="rabit-floating-key-lane"
      data-active="true"
      role="status"
      aria-label={`Held key ${heldKey.value}, original index ${heldKey.initialIndex}, ${slotStatus}`}
    >
      <div className="rabit-floating-key-card" data-testid="floating-key-card">
        <span className="rabit-floating-key-badge">KEY</span>
        <span className="rabit-floating-key-val">
          {heldKey.value}
          {showDuplicateTag && (
            <span className="rabit-floating-key-dup">#{heldKey.initialIndex}</span>
          )}
        </span>
        <span className="rabit-floating-key-meta">
          Original index: {heldKey.initialIndex} · {slotStatus}
        </span>
      </div>
    </div>
  )
}
