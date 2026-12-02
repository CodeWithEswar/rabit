"use client"

import { isIndicesSorted, type ArrayItemState, type ShellSortState } from "@rabit/algorithm-engine"
import { Badge, InsetPanel, Stack } from "@rabit/ui"

export function GapGroupInspector({
  shellState,
  slots,
  heldKey,
  holeIndex,
  selectedGroup,
}: {
  shellState: ShellSortState
  slots: readonly (ArrayItemState | null)[]
  heldKey: ArrayItemState | null
  holeIndex: number | null
  selectedGroup: number | null
}) {
  const targetRemainder = selectedGroup ?? shellState.activeGroup ?? 0
  const gap = shellState.currentGap
  const group = shellState.groups[targetRemainder]

  if (!gap || !group) {
    return null
  }

  const groupValues = group.indices.map((idx) => {
    const slot = slots[idx]
    if (slot) return slot.value
    if (idx === holeIndex && heldKey) return heldKey.value
    return 0
  })
  const sortedNow = isIndicesSorted(
    slots.map((s, idx) => s?.value ?? (idx === holeIndex && heldKey ? heldKey.value : 0)),
    group.indices,
  )

  return (
    <InsetPanel>
      <Stack gap={8}>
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
            Group inspector · G<sub>{group.remainder}</sub> (indices ≡ {group.remainder} mod {gap})
          </span>
          <Badge tone={sortedNow ? "success" : "information"}>
            {sortedNow ? "Subarray sorted ✓" : "In progress"}
          </Badge>
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            fontSize: "0.8rem",
            color: "var(--text-secondary)",
          }}
        >
          <span>
            Indices: <code>[{group.indices.join(", ")}]</code>
          </span>
          <span>
            Values: <code>[{groupValues.join(", ")}]</code>
          </span>
          <span>
            Length: <strong>{group.indices.length}</strong>
          </span>
        </div>
      </Stack>
    </InsetPanel>
  )
}
