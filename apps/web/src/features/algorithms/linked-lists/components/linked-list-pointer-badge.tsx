"use client"

import type {
  LinkedListPointerState,
  NodeId,
} from "@rabit/algorithm-engine"

const POINTER_ORDER: readonly string[] = [
  "CURRENT",
  "HEAD",
  "HEAD A",
  "HEAD B",
  "MERGED HEAD",
  "MERGED TAIL",
  "POINTER A",
  "POINTER B",
  "TAIL",
  "SLOW",
  "FAST",
  "SEEKER",
  "MEETING",
  "ENTRY",
  "PREDECESSOR",
  "MIDDLE",
  "INTERSECTION",
  "COUNTER A",
  "COUNTER B",
  "PREVIOUS",
  "NEXT",
  "TARGET",
  "SUCCESSOR",
  "NEW",
  "TEMP",
]

export function sortLinkedListPointers(
  pointers: readonly LinkedListPointerState[],
): LinkedListPointerState[] {
  return [...pointers].sort((a, b) => {
    const idxA = POINTER_ORDER.indexOf(a.name)
    const idxB = POINTER_ORDER.indexOf(b.name)
    if (idxA !== -1 && idxB !== -1) return idxA - idxB
    if (idxA !== -1) return -1
    if (idxB !== -1) return 1
    return a.name.localeCompare(b.name)
  })
}

export function LinkedListPointerStack({
  nodeId,
  pointers,
}: {
  nodeId: NodeId
  pointers: readonly LinkedListPointerState[]
}) {
  const ordered = sortLinkedListPointers(pointers)
  if (ordered.length === 0) return null

  return (
    <div
      className="rabit-ll-pointer-stack"
      data-testid={`ll-pointers-${nodeId}`}
      aria-label={`Pointers at ${nodeId}: ${ordered.map((p) => p.name).join(", ")}`}
    >
      {ordered.map((ptr) => (
        <span
          key={ptr.name}
          className="rabit-ll-pointer-chip"
          data-role={ptr.role}
          data-name={ptr.name}
        >
          {ptr.name}
        </span>
      ))}
      <span className="rabit-ll-pointer-stem" aria-hidden="true" />
    </div>
  )
}

export function LinkedListNullPointerStrip({
  nullPointers,
}: {
  nullPointers: readonly LinkedListPointerState[]
}) {
  const ordered = sortLinkedListPointers(nullPointers)
  if (ordered.length === 0) return null

  return (
    <div
      className="rabit-ll-null-pointers"
      data-testid="ll-null-pointers"
      aria-label="Null pointers"
    >
      {ordered.map((ptr) => (
        <span
          key={ptr.name}
          className="rabit-ll-null-pointer-pill"
          data-role={ptr.role}
        >
          <strong>{ptr.name}</strong>
          <span aria-hidden="true">→</span>
          <code>null</code>
        </span>
      ))}
    </div>
  )
}
