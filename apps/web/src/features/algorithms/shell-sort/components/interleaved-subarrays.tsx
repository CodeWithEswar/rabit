"use client"

import {
  buildGapGroupStates,
  type ArrayItemState,
  type ShellSortState,
} from "@rabit/algorithm-engine"
import { Badge } from "@rabit/ui"

const MAX_EXPANDED_GROUPS = 12

export function InterleavedSubarraysPanel({
  shellState,
  slots,
  heldKey,
  holeIndex,
  selectedGroup,
  onSelectGroup,
}: {
  shellState: ShellSortState
  slots: readonly (ArrayItemState | null)[]
  heldKey: ArrayItemState | null
  holeIndex: number | null
  selectedGroup: number | null
  onSelectGroup?: (remainder: number | null) => void
}) {
  const gap = shellState.currentGap
  if (!gap || gap <= 0) {
    return (
      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
        Interleaved congruence groups appear once a gap pass begins.
      </div>
    )
  }

  const slotValues = slots.map(
    (slot, idx) => slot?.value ?? (idx === holeIndex ? heldKey?.value ?? null : null),
  )
  const numericValues = slotValues.map((v) => v ?? 0)
  const groups =
    shellState.groups.length === gap
      ? shellState.groups
      : buildGapGroupStates(numericValues, gap)

  const displayGroups = groups.slice(0, MAX_EXPANDED_GROUPS)
  const hiddenCount = groups.length - displayGroups.length

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.45rem",
        }}
      >
        <span className="rabit-algo-kicker">
          Interleaved subarrays (mod {gap}) · {groups.length} group(s)
        </span>
        <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
          Execution interleaves <code>i = {gap}..{slots.length - 1}</code> across{" "}
          {groups.length === 1 ? "single contiguous group" : `G0..G${groups.length - 1}`}
        </span>
      </div>

      <div className="rabit-shell-groups-grid">
        {displayGroups.map((group) => {
          const isActive = shellState.activeGroup === group.remainder
          const isSelected = selectedGroup === group.remainder
          return (
            <button
              key={group.remainder}
              type="button"
              className="rabit-shell-group-card"
              data-active={isActive ? "true" : undefined}
              data-selected={isSelected ? "true" : undefined}
              data-sorted={group.sorted ? "true" : undefined}
              onClick={() =>
                onSelectGroup?.(isSelected ? null : group.remainder)
              }
            >
              <div className="rabit-shell-group-card-head">
                <strong>
                  G<sub>{group.remainder}</sub>
                </strong>
                <Badge tone={isActive ? "information" : group.sorted ? "success" : undefined}>
                  {isActive ? "Active" : group.sorted ? "Sorted" : "Pending"}
                </Badge>
              </div>
              <div className="rabit-shell-group-cells">
                {group.indices.map((index) => {
                  const slot = slots[index]
                  const isHole = index === holeIndex
                  return (
                    <span
                      key={index}
                      className="rabit-shell-group-chip"
                      data-hole={isHole ? "true" : undefined}
                      data-pointer-i={shellState.outerI === index ? "true" : undefined}
                      data-pointer-j={shellState.scanJ === index ? "true" : undefined}
                    >
                      <small>[{index}]</small>
                      <b>{isHole ? "∅" : slot ? slot.value : "·"}</b>
                    </span>
                  )
                })}
              </div>
            </button>
          )
        })}
      </div>

      {hiddenCount > 0 && (
        <p style={{ margin: 0, fontSize: "0.76rem", color: "var(--text-secondary)" }}>
          Showing first {MAX_EXPANDED_GROUPS} groups ({hiddenCount} additional congruence
          groups with small occupancy follow sequentially modulo {gap}).
        </p>
      )}
    </div>
  )
}
