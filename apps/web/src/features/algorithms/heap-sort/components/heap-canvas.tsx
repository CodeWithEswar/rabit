"use client"

import {
  heapHeight,
  heapLastInternalIndex,
  heapLeftChildIndex,
  heapModeOperator,
  heapNodeDepth,
  heapNodeLevelPosition,
  heapParentIndex,
  heapRightChildIndex,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Button } from "@rabit/ui"
import { useState } from "react"

interface PositionedHeapNode {
  index: number
  value: number
  id: string
  initialIndex: number
  depth: number
  posInLevel: number
  x: number
  y: number
}

const PHASE_LABELS: Record<string, string> = {
  ready: "Ready",
  "building-heap": "Bottom-up Floyd construction",
  "heap-built": "Heap valid — ready to extract",
  "extracting-root": "Extracting root -> suffix",
  "restoring-heap": "Restoring heap via sift-down",
  completed: "All positions finalized",
}

function getNodeRoleMeta(
  idx: number,
  state: UniversalVisualizationState,
): {
  kind:
    | "extracting"
    | "swapping"
    | "candidate"
    | "parent"
    | "left"
    | "right"
    | "comparing"
    | "restored"
    | "finalized"
    | "default"
  label: string
} {
  const heap = state.heapState
  const completedSet = new Set(state.completedIndices)
  const swapSet = new Set(state.swappingIndices ?? [])
  const compareSet = new Set(state.comparingIndices ?? [])

  if (completedSet.has(idx)) {
    return { kind: "finalized", label: "SORTED" }
  }
  if (heap?.phase === "extracting-root" && (idx === 0 || idx === heap.extractionIndex)) {
    return { kind: "extracting", label: idx === 0 ? "ROOT→END" : "END SLOT" }
  }
  if (swapSet.has(idx)) {
    return { kind: "swapping", label: "SWAP" }
  }
  if (
    heap &&
    heap.candidateIndex !== null &&
    heap.candidateIndex === idx &&
    heap.candidateIndex !== heap.rootIndex
  ) {
    return { kind: "candidate", label: "BEST" }
  }
  if (heap && heap.rootIndex === idx) {
    return { kind: "parent", label: "PARENT" }
  }
  if (heap && heap.leftChildIndex === idx) {
    return { kind: "left", label: compareSet.has(idx) ? "CMP L" : "LEFT" }
  }
  if (heap && heap.rightChildIndex === idx) {
    return { kind: "right", label: compareSet.has(idx) ? "CMP R" : "RIGHT" }
  }
  if (compareSet.has(idx)) {
    return { kind: "comparing", label: "CMP" }
  }
  if (heap && heap.restoredSubtreeRoots.includes(idx)) {
    return { kind: "restored", label: "RESTORED" }
  }
  return { kind: "default", label: idx === 0 ? "ROOT" : "" }
}

export function HeapCanvas({
  state,
  showSynchronizedArray = true,
}: {
  state: UniversalVisualizationState
  showSynchronizedArray?: boolean
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const [treeZoom, setTreeZoom] = useState<number>(1)

  const items = state.items
  const n = items.length

  if (n === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Empty array [] — nothing to build or extract.
      </p>
    )
  }

  const heap = state.heapState
  const mode = heap?.mode ?? state.heapMode ?? "max"
  const heapSize = heap ? heap.heapSize : n
  const activeCount = Math.max(0, Math.min(n, heapSize))
  const height = heapHeight(activeCount)
  const levelCount = activeCount > 0 ? Math.floor(Math.log2(activeCount)) + 1 : 0
  const maxNodesBottom = Math.max(1, 2 ** Math.max(0, levelCount - 1))

  const valueFreq = new Map<number, number>()
  for (const item of items) {
    valueFreq.set(item.value, (valueFreq.get(item.value) ?? 0) + 1)
  }
  const hasDuplicates = Array.from(valueFreq.values()).some((c) => c > 1)

  const svgWidth = Math.max(540, Math.min(1120, maxNodesBottom * 74 + 64))
  const rowGap = activeCount > 15 ? 70 : 78
  const topPad = 42
  const svgHeight = Math.max(170, topPad + Math.max(1, levelCount) * rowGap + 24)
  const nodeRadius = activeCount > 15 ? 19 : 23

  const nodes: PositionedHeapNode[] = []
  const nodeMap = new Map<number, PositionedHeapNode>()
  for (let i = 0; i < activeCount; i++) {
    const depth = heapNodeDepth(i)
    const posInLevel = heapNodeLevelPosition(i)
    const slotsInLevel = 2 ** depth
    const x = ((posInLevel + 0.5) / slotsInLevel) * (svgWidth - 48) + 24
    const y = topPad + depth * rowGap
    const item = items[i]!
    const positioned: PositionedHeapNode = {
      index: i,
      value: item.value,
      id: item.id,
      initialIndex: item.initialIndex,
      depth,
      posInLevel,
      x,
      y,
    }
    nodes.push(positioned)
    nodeMap.set(i, positioned)
  }

  const siftEdges = new Set<string>()
  const siftPath = heap?.siftPath ?? []
  for (let k = 0; k + 1 < siftPath.length; k++) {
    siftEdges.add(`${siftPath[k]}-${siftPath[k + 1]}`)
  }

  const inspectedIdx =
    hoveredIdx ??
    selectedIdx ??
    heap?.rootIndex ??
    (activeCount > 0 ? 0 : null)
  const inspectedValid =
    inspectedIdx !== null && inspectedIdx >= 0 && inspectedIdx < activeCount
  const inspectedParent = inspectedValid ? heapParentIndex(inspectedIdx) : null
  const inspectedLeft = inspectedValid ? heapLeftChildIndex(inspectedIdx) : null
  const inspectedRight = inspectedValid ? heapRightChildIndex(inspectedIdx) : null
  const inspectedRelatedSet = new Set<number>(
    [
      inspectedValid ? inspectedIdx : null,
      inspectedParent,
      inspectedLeft !== null && inspectedLeft < activeCount ? inspectedLeft : null,
      inspectedRight !== null && inspectedRight < activeCount ? inspectedRight : null,
    ].filter((v): v is number => v !== null),
  )

  const compareSet = new Set(state.comparingIndices ?? [])
  const swapSet = new Set(state.swappingIndices ?? [])
  const opSym = heapModeOperator(mode)

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
      }}
      role="region"
      aria-label="Heap Sort binary heap and synchronized array workspace"
    >
      {/* Top phase & candidate engine bar */}
      <div className="rabit-qs-engine-strip">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
          <span className="rabit-algo-kicker">Heap engine · Floyd + iterative sift</span>
          <span className="rabit-algo-meta-chip">
            Mode: {mode === "max" ? "Max-heap (ascending)" : "Min-heap (descending)"}
          </span>
          {heap && (
            <span className="rabit-algo-meta-chip" data-testid="heap-phase-chip">
              {PHASE_LABELS[heap.phase] ?? heap.phase}
            </span>
          )}
        </div>

        <div className="rabit-qs-live-pointers">
          <span>
            Active heap: <strong>[0, {activeCount})</strong>
          </span>
          <span>
            Height: <strong>{height !== null ? height : "—"}</strong>
          </span>
          <span>
            Internal built:{" "}
            <strong>
              {heap ? `${heap.processedInternalNodes}/${heap.totalInternalNodes}` : "0/0"}
            </strong>
          </span>
          {heap && heap.siftPath.length > 1 && (
            <span data-testid="heap-sift-path">
              Path: <strong>{heap.siftPath.join(" → ")}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Live parent / child / candidate & comparison strip */}
      <div className="rabit-heap-live-strip" data-testid="heap-candidate-strip">
        <div className="rabit-heap-slot-readout">
          <span className="rabit-algo-kicker">Parent</span>
          <strong>
            {heap?.rootIndex !== null && heap?.rootIndex !== undefined
              ? `[${heap.rootIndex}] = ${items[heap.rootIndex]?.value ?? "—"}`
              : "—"}
          </strong>
        </div>
        <div className="rabit-heap-slot-readout">
          <span className="rabit-algo-kicker">Left (2i+1)</span>
          <strong>
            {heap?.leftChildIndex !== null && heap?.leftChildIndex !== undefined
              ? `[${heap.leftChildIndex}] = ${items[heap.leftChildIndex]?.value ?? "—"}`
              : "Not present"}
          </strong>
        </div>
        <div className="rabit-heap-slot-readout">
          <span className="rabit-algo-kicker">Right (2i+2)</span>
          <strong>
            {heap?.rightChildIndex !== null && heap?.rightChildIndex !== undefined
              ? `[${heap.rightChildIndex}] = ${items[heap.rightChildIndex]?.value ?? "—"}`
              : "Not present"}
          </strong>
        </div>
        <div className="rabit-heap-slot-readout" data-highlight="candidate">
          <span className="rabit-algo-kicker">Candidate</span>
          <strong>
            {heap?.candidateIndex !== null && heap?.candidateIndex !== undefined
              ? `[${heap.candidateIndex}] = ${items[heap.candidateIndex]?.value ?? "—"}`
              : "—"}
          </strong>
        </div>
      </div>

      {heap?.lastComparisonNote && (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <span className="rabit-heap-comparison-pill" data-testid="heap-comparison-pill">
            {heap.lastComparisonNote}
          </span>
        </div>
      )}

      {/* Binary Heap SVG Canvas */}
      <div className="rabit-heap-tree-panel">
        <div className="rabit-heap-tree-toolbar">
          <span className="rabit-algo-kicker">
            Complete binary tree ({activeCount} active node{activeCount === 1 ? "" : "s"} · level-order)
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Zoom out heap tree"
              onClick={() => setTreeZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            >
              -
            </Button>
            <span style={{ fontSize: "0.72rem", fontVariantNumeric: "tabular-nums" }}>
              {Math.round(treeZoom * 100)}%
            </span>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Zoom in heap tree"
              onClick={() => setTreeZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            >
              +
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setTreeZoom(1)}
            >
              Fit
            </Button>
          </div>
        </div>

        {activeCount > 0 ? (
          <div style={{ width: "100%", overflowX: "auto", paddingBottom: "0.25rem" }}>
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              style={{
                width: `${Math.round(treeZoom * 100)}%`,
                minWidth: `${Math.min(svgWidth, 540)}px`,
                height: "auto",
                maxHeight: "340px",
                display: "block",
                marginInline: "auto",
              }}
              role="img"
              aria-label={`Complete binary ${mode}-heap with ${activeCount} active elements`}
            >
              {/* Parent -> child edges (strictly within [0, heapSize)) */}
              {nodes.map((node) => {
                if (node.index === 0) return null
                const pIdx = heapParentIndex(node.index)
                if (pIdx === null) return null
                const parent = nodeMap.get(pIdx)
                if (!parent) return null

                const edgeKey = `${parent.index}-${node.index}`
                const isComparingEdge =
                  compareSet.has(parent.index) && compareSet.has(node.index)
                const isSwapEdge =
                  swapSet.has(parent.index) && swapSet.has(node.index)
                const isCandidateEdge =
                  heap?.rootIndex === parent.index && heap?.candidateIndex === node.index
                const isSiftEdge = siftEdges.has(edgeKey)
                const isSelectedRelation =
                  inspectedIdx === parent.index || inspectedIdx === node.index

                let stroke = "var(--border-strong, #52525b)"
                let strokeWidth = 1.6
                if (isSwapEdge || isCandidateEdge) {
                  stroke = "var(--viz-state-shift, #f59e0b)"
                  strokeWidth = 3
                } else if (isComparingEdge) {
                  stroke = "var(--viz-state-active, #3b82f6)"
                  strokeWidth = 2.6
                } else if (isSiftEdge) {
                  stroke = "var(--viz-state-key, #8b5cf6)"
                  strokeWidth = 2.4
                } else if (isSelectedRelation) {
                  stroke = "var(--foreground)"
                  strokeWidth = 2.2
                }

                return (
                  <line
                    key={edgeKey}
                    x1={parent.x}
                    y1={parent.y}
                    x2={node.x}
                    y2={node.y}
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    strokeDasharray={isSiftEdge ? "5 3" : undefined}
                  />
                )
              })}

              {/* Active heap tree nodes */}
              {nodes.map((node) => {
                const role = getNodeRoleMeta(node.index, state)
                const isInspected = inspectedIdx === node.index
                const isRelated = inspectedRelatedSet.has(node.index)

                let fill = "var(--viz-el-bg, #202024)"
                let stroke = "var(--viz-el-border, #52525b)"
                if (role.kind === "extracting" || role.kind === "swapping" || role.kind === "candidate") {
                  fill = "color-mix(in srgb, var(--viz-state-shift, #f59e0b) 20%, var(--surface))"
                  stroke = "var(--viz-state-shift, #f59e0b)"
                } else if (role.kind === "parent") {
                  fill = "color-mix(in srgb, var(--viz-state-key, #8b5cf6) 22%, var(--surface))"
                  stroke = "var(--viz-state-key, #8b5cf6)"
                } else if (role.kind === "left" || role.kind === "right" || role.kind === "comparing") {
                  fill = "color-mix(in srgb, var(--viz-state-active, #3b82f6) 20%, var(--surface))"
                  stroke = "var(--viz-state-active, #3b82f6)"
                } else if (role.kind === "restored") {
                  fill = "color-mix(in srgb, var(--viz-state-done, #22c55e) 15%, var(--surface))"
                  stroke = "var(--viz-state-done, #22c55e)"
                }

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    style={{ cursor: "pointer" }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Heap node index ${node.index}, value ${node.value}, identity #${node.initialIndex}${role.label ? `, state ${role.label}` : ""}`}
                    onClick={() =>
                      setSelectedIdx((cur) => (cur === node.index ? null : node.index))
                    }
                    onMouseEnter={() => setHoveredIdx(node.index)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        setSelectedIdx((cur) => (cur === node.index ? null : node.index))
                      }
                    }}
                  >
                    {role.label && (
                      <text
                        x={0}
                        y={-nodeRadius - 6}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill={stroke}
                      >
                        {role.label}
                      </text>
                    )}
                    <circle
                      r={nodeRadius}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isInspected || role.kind !== "default" ? 2.5 : isRelated ? 2 : 1.5}
                      strokeDasharray={role.kind === "left" || role.kind === "right" ? "4 2" : undefined}
                    />
                    <text
                      x={0}
                      y={hasDuplicates ? 2 : 4}
                      textAnchor="middle"
                      fontSize={activeCount > 15 ? "11" : "13"}
                      fontWeight="700"
                      fill="var(--foreground)"
                    >
                      {node.value}
                    </text>
                    {hasDuplicates && (
                      <text
                        x={0}
                        y={13}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="600"
                        fill="var(--text-secondary)"
                      >
                        #{node.initialIndex}
                      </text>
                    )}
                    <text
                      x={0}
                      y={nodeRadius + 13}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="var(--text-secondary)"
                    >
                      [{node.index}]
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        ) : (
          <div
            style={{
              padding: "1rem",
              textAlign: "center",
              fontSize: "0.84rem",
              color: "var(--viz-state-done)",
              fontWeight: 600,
            }}
          >
            Active heap [0, 0) is empty — all {n} element(s) settled in sorted suffix [0, {n}).
          </div>
        )}

        <p
          style={{
            margin: "0.35rem 0 0",
            fontSize: "0.74rem",
            color: "var(--text-secondary)",
          }}
        >
          Note: A binary {mode}-heap constrains parent-child order (a[parent]{" "}
          {mode === "max" ? "≥" : "≤"} child), not left-to-right BST ordering. Last internal node:{" "}
          <code>⌊{n}/2⌋ - 1 = {heapLastInternalIndex(n)}</code>.
        </p>
      </div>

      {/* Synchronized contiguous working array + dynamic boundary */}
      {showSynchronizedArray && (
        <div className="rabit-heap-array-section">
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
              Synchronized array · Active heap [0, {activeCount}) | Sorted suffix [{activeCount}, {n})
            </span>
            <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
              Click or hover any cell to inspect parent / child indices
            </span>
          </div>

          <div style={{ width: "100%", overflowX: "auto", paddingBottom: "0.3rem" }}>
            <div className="rabit-heap-array-row" data-testid="heap-sync-array">
              {items.map((item, idx) => {
                const role = getNodeRoleMeta(idx, state)
                const isBoundaryLeft = activeCount > 0 && activeCount < n && idx === activeCount
                const isLeafInActive = idx >= Math.floor(activeCount / 2) && idx < activeCount
                const isInspected = inspectedIdx === idx
                const isRelated = inspectedRelatedSet.has(idx)

                return (
                  <div
                    key={item.id}
                    className="rabit-heap-cell-col"
                    data-boundary-start={isBoundaryLeft ? "true" : undefined}
                  >
                    <span className="rabit-qs-region-tag">
                      {role.label || (isLeafInActive ? "LEAF" : "HEAP")}
                    </span>
                    <button
                      type="button"
                      className="rabit-heap-array-cell"
                      data-role={role.kind}
                      data-inspected={isInspected ? "true" : undefined}
                      data-related={isRelated && !isInspected ? "true" : undefined}
                      onClick={() => setSelectedIdx((cur) => (cur === idx ? null : idx))}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      aria-label={`Array slot ${idx}, value ${item.value}, element #${item.initialIndex}, ${idx < activeCount ? "active heap" : "finalized sorted suffix"}`}
                    >
                      <span style={{ fontSize: "0.94rem", fontWeight: 700 }}>
                        {item.value}
                      </span>
                      <span style={{ fontSize: "0.64rem", opacity: 0.65 }}>
                        #{item.initialIndex}
                      </span>
                    </button>
                    <span style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                      [{idx}]
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rabit-heap-boundary-legend">
            <span>
              <strong>Active heap</strong>: indices [0, {activeCount}) ({activeCount} item
              {activeCount === 1 ? "" : "s"})
            </span>
            <span>|</span>
            <span>
              <strong>Sorted suffix</strong>: indices [{activeCount}, {n}) ({n - activeCount} finalized{" "}
              {mode === "max" ? "ascending" : "descending"})
            </span>
            <span>· Rule: a[parent] {opSym}= a[child]</span>
          </div>
        </div>
      )}

      {/* Interactive Index Calculator */}
      <div className="rabit-heap-index-explorer" data-testid="heap-index-explorer">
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
            Heap index explorer (click any node/cell to inspect)
          </span>
          <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
            0-based formulas: parent = ⌊(i−1)/2⌋ · left = 2i+1 · right = 2i+2
          </span>
        </div>

        {inspectedValid && inspectedIdx !== null ? (
          <div className="rabit-heap-index-metrics">
            <div className="rabit-heap-index-stat">
              <span>Selected index</span>
              <strong>[{inspectedIdx}]</strong>
            </div>
            <div className="rabit-heap-index-stat">
              <span>Value</span>
              <strong>{items[inspectedIdx]?.value}</strong>
            </div>
            <div className="rabit-heap-index-stat">
              <span>Parent index</span>
              <strong>{inspectedParent !== null ? `[${inspectedParent}]` : "Root (none)"}</strong>
            </div>
            <div className="rabit-heap-index-stat">
              <span>Left child</span>
              <strong>
                {inspectedLeft !== null
                  ? inspectedLeft < activeCount
                    ? `[${inspectedLeft}] (${items[inspectedLeft]?.value})`
                    : `[${inspectedLeft}] outside heap`
                  : "—"}
              </strong>
            </div>
            <div className="rabit-heap-index-stat">
              <span>Right child</span>
              <strong>
                {inspectedRight !== null
                  ? inspectedRight < activeCount
                    ? `[${inspectedRight}] (${items[inspectedRight]?.value})`
                    : `[${inspectedRight}] outside heap`
                  : "—"}
              </strong>
            </div>
            <div className="rabit-heap-index-stat">
              <span>Depth / slot</span>
              <strong>
                d={heapNodeDepth(inspectedIdx)} · pos {heapNodeLevelPosition(inspectedIdx)}
              </strong>
            </div>
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            Select any active heap slot in [0, {activeCount}) to inspect its tree coordinates and neighbor links.
          </p>
        )}
      </div>
    </div>
  )
}
