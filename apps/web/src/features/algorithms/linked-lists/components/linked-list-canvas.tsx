"use client"

import {
  formatSimulatedAddress,
  isCircularLinkedListKind,
  linkedListSupportsPrev,
  type LinkedListPointerState,
  type LinkedListState,
  type LinkedListVisualizationState,
  type NodeId,
  type RecursionFrame,
} from "@rabit/algorithm-engine"
import { Badge, Button, InlineMessage } from "@rabit/ui"
import { useEffect, useMemo, useRef, useState } from "react"
import type { VisualizationOptionId } from "../../config/visualization-options"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import {
  LinkedListEdgeLayer,
  type LinkedListLayoutMode,
  type NodeBoxGeometry,
} from "./linked-list-edge-layer"
import { LinkedListMemoryView } from "./linked-list-memory-view"
import { LinkedListNodeInspector } from "./linked-list-node-inspector"
import {
  LinkedListNodeView,
  resolveNodeVisualStatus,
  type LinkedListNodeDisplayOptions,
} from "./linked-list-node-view"
import { LinkedListNullPointerStrip } from "./linked-list-pointer-badge"

export function LinkedListLegend({
  supportsPrev,
  isCircular,
  hasCycle,
  showPointerStates,
}: {
  supportsPrev: boolean
  isCircular: boolean
  hasCycle?: boolean
  showPointerStates?: boolean
}) {
  return (
    <div className="rabit-ll-legend" data-testid="ll-legend" aria-label="Node state and edge legend">
      <span className="rabit-ll-legend-item">
        <span className="rabit-ll-swatch" data-status="current" aria-hidden="true" />
        Current
      </span>
      <span className="rabit-ll-legend-item">
        <span className="rabit-ll-swatch" data-status="visited" aria-hidden="true" />
        Visited
      </span>
      <span className="rabit-ll-legend-item">
        <span className="rabit-ll-swatch" data-status="reading-ref" aria-hidden="true" />
        Ref read
      </span>
      {showPointerStates ? (
        <>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="slow" aria-hidden="true" />
            Slow (1×)
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="fast" aria-hidden="true" />
            Fast (2×)
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="middle" aria-hidden="true" />
            Middle
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="meeting" aria-hidden="true" />
            Meeting
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="cycle-entry" aria-hidden="true" />
            Cycle entry
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="cycle-closing" aria-hidden="true" />
            Closing node
          </span>
        </>
      ) : (
        <>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="matched" aria-hidden="true" />
            Matched
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="allocated" aria-hidden="true" />
            Allocated
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="detached" aria-hidden="true" />
            Detached
          </span>
          <span className="rabit-ll-legend-item">
            <span className="rabit-ll-swatch" data-status="reversed" aria-hidden="true" />
            Reversed
          </span>
        </>
      )}
      <span className="rabit-ll-legend-item">
        <span className="rabit-ll-line-swatch" data-field="next" aria-hidden="true" />
        next ref
      </span>
      {supportsPrev && (
        <span className="rabit-ll-legend-item">
          <span className="rabit-ll-line-swatch" data-field="prev" aria-hidden="true" />
          prev ref
        </span>
      )}
      <span className="rabit-ll-legend-item">
        <code>
          {isCircular
            ? "tail.next → head"
            : hasCycle
              ? "cycle-closing.next → entry"
              : "tail.next → null"}
        </code>
      </span>
    </div>
  )
}

function getLogicalChainOrder(llState: LinkedListVisualizationState): NodeId[] {
  const { list } = llState
  const order: NodeId[] = []
  const seen = new Set<NodeId>()
  for (const id of llState.orderedNodeIds) {
    if (list.nodes[id] && !llState.allocatedNodes?.[id] && !seen.has(id)) {
      seen.add(id)
      order.push(id)
    }
  }
  let cursor: NodeId | null = list.head
  while (cursor !== null && !seen.has(cursor) && order.length < 130) {
    if (list.nodes[cursor] && !llState.allocatedNodes?.[cursor]) {
      seen.add(cursor)
      order.push(cursor)
    }
    cursor = list.nodes[cursor]?.next ?? null
  }
  for (const id of Object.keys(list.nodes)) {
    if (!seen.has(id) && !llState.allocatedNodes?.[id]) {
      order.push(id)
    }
  }
  return order
}

function walkMultiRootOrder(
  nodes: Readonly<Record<NodeId, LinkedListState["nodes"][string]>>,
  head: NodeId | null,
  allocatedNodes?: Readonly<Record<NodeId, unknown>>,
): NodeId[] {
  const out: NodeId[] = []
  const seen = new Set<NodeId>()
  let cur = head
  while (cur !== null && !seen.has(cur) && out.length < 130) {
    const node = nodes[cur]
    if (!node || allocatedNodes?.[cur]) break
    seen.add(cur)
    out.push(cur)
    cur = node.next
  }
  return out
}

interface MultiListLaneBadge {
  rootId: string
  label: string
  x: number
  y: number
}

function computeMultiListCanvasLayout(
  llState: LinkedListVisualizationState,
  nodeWidth: number,
  nodeHeight: number,
): {
  geometries: Record<NodeId, NodeBoxGeometry>
  renderNodeIds: NodeId[]
  renderListState: LinkedListState
  laneBadges: MultiListLaneBadge[]
  canvasWidth: number
  canvasHeight: number
  centerX: number
  centerY: number
} | null {
  const multi = llState.multiList
  if (!multi) return null
  if (
    llState.algorithmKind !== "intersection-of-linked-lists" &&
    llState.algorithmKind !== "merge-sorted-linked-lists"
  ) {
    return null
  }

  const padX = 112
  const padTop = 64
  const padBottom = 44
  const gapX = 48
  const rowStep = nodeHeight + 76
  const geometries: Record<NodeId, NodeBoxGeometry> = {}
  const laneBadges: MultiListLaneBadge[] = []

  const rootA = multi.roots.A
  const rootB = multi.roots.B

  if (llState.algorithmKind === "intersection-of-linked-lists") {
    const orderA = walkMultiRootOrder(multi.nodes, rootA?.head ?? null)
    const orderB = walkMultiRootOrder(multi.nodes, rootB?.head ?? null)
    const setB = new Set(orderB)
    const sharedIds = orderA.filter((id) => setB.has(id))
    const sharedSet = new Set(sharedIds)
    const exclA = orderA.filter((id) => !sharedSet.has(id))
    const exclB = orderB.filter((id) => !sharedSet.has(id))
    const prefixCols = Math.max(exclA.length, exclB.length)

    laneBadges.push({
      rootId: "A",
      label: `List A (${orderA.length})`,
      x: 10,
      y: padTop + Math.round(nodeHeight / 2) - 12,
    })
    laneBadges.push({
      rootId: "B",
      label: `List B (${orderB.length})`,
      x: 10,
      y: padTop + rowStep + Math.round(nodeHeight / 2) - 12,
    })

    const offsetA = prefixCols - exclA.length
    exclA.forEach((id, i) => {
      const col = offsetA + i
      geometries[id] = {
        nodeId: id,
        x: padX + col * (nodeWidth + gapX),
        y: padTop,
        width: nodeWidth,
        height: nodeHeight,
        row: 0,
        col,
      }
    })

    const offsetB = prefixCols - exclB.length
    exclB.forEach((id, i) => {
      const col = offsetB + i
      geometries[id] = {
        nodeId: id,
        x: padX + col * (nodeWidth + gapX),
        y: padTop + rowStep,
        width: nodeWidth,
        height: nodeHeight,
        row: 1,
        col,
      }
    })

    const sharedY = padTop + Math.round(rowStep / 2)
    if (sharedIds.length > 0) {
      laneBadges.push({
        rootId: "SHARED",
        label: `Shared (${sharedIds.length})`,
        x: padX + prefixCols * (nodeWidth + gapX),
        y: sharedY - 34,
      })
    }
    sharedIds.forEach((id, i) => {
      const col = prefixCols + i
      geometries[id] = {
        nodeId: id,
        x: padX + col * (nodeWidth + gapX),
        y: sharedY,
        width: nodeWidth,
        height: nodeHeight,
        row: 0.5,
        col,
      }
    })

    const renderNodeIds = [...exclA, ...exclB, ...sharedIds]
    const totalCols = Math.max(1, prefixCols + sharedIds.length)
    const width = Math.max(460, padX + totalCols * nodeWidth + Math.max(0, totalCols - 1) * gapX + 86)
    const height = padTop + rowStep + nodeHeight + padBottom

    return {
      geometries,
      renderNodeIds,
      renderListState: {
        kind: "singly",
        head: rootA?.head ?? null,
        tail: rootA?.tail ?? null,
        nodes: { ...multi.nodes },
        size: renderNodeIds.length,
      },
      laneBadges,
      canvasWidth: width,
      canvasHeight: height,
      centerX: width / 2,
      centerY: height / 2,
    }
  }

  // Merge sorted linked lists layout: Row 0 (A remaining), Row 1 (B remaining), Row 2 (Merged output)
  const mergedIds = (llState.mergedOrderIds ?? []).filter(
    (id) => Boolean(multi.nodes[id]) && !llState.allocatedNodes?.[id],
  )
  const mergedSet = new Set(mergedIds)
  const isCopyMode = llState.operation === "copy"
  const rawOrderA = walkMultiRootOrder(multi.nodes, rootA?.head ?? null, llState.allocatedNodes)
  const rawOrderB = walkMultiRootOrder(multi.nodes, rootB?.head ?? null, llState.allocatedNodes)
  const laneA = isCopyMode ? rawOrderA : rawOrderA.filter((id) => !mergedSet.has(id))
  const laneB = isCopyMode ? rawOrderB : rawOrderB.filter((id) => !mergedSet.has(id))

  const hasMergedLane = mergedIds.length > 0
  laneBadges.push({
    rootId: "A",
    label: `List A (${laneA.length})`,
    x: 10,
    y: padTop + Math.round(nodeHeight / 2) - 12,
  })
  laneBadges.push({
    rootId: "B",
    label: `List B (${laneB.length})`,
    x: 10,
    y: padTop + rowStep + Math.round(nodeHeight / 2) - 12,
  })
  if (hasMergedLane) {
    laneBadges.push({
      rootId: "MERGED",
      label: `Merged (${mergedIds.length})`,
      x: 10,
      y: padTop + rowStep * 2 + Math.round(nodeHeight / 2) - 12,
    })
  }

  const placeRow = (ids: readonly NodeId[], rowIndex: number) => {
    ids.forEach((id, col) => {
      geometries[id] = {
        nodeId: id,
        x: padX + col * (nodeWidth + gapX),
        y: padTop + rowIndex * rowStep,
        width: nodeWidth,
        height: nodeHeight,
        row: rowIndex,
        col,
      }
    })
  }
  placeRow(laneA, 0)
  placeRow(laneB, 1)
  placeRow(mergedIds, 2)

  const renderNodeIds = [...laneA, ...laneB, ...mergedIds]
  const totalCols = Math.max(1, laneA.length, laneB.length, mergedIds.length)
  const rowCount = hasMergedLane ? 3 : 2
  const width = Math.max(460, padX + totalCols * nodeWidth + Math.max(0, totalCols - 1) * gapX + 86)
  const height = padTop + (rowCount - 1) * rowStep + nodeHeight + padBottom

  return {
    geometries,
    renderNodeIds,
    renderListState: {
      kind: "singly",
      head: multi.roots.MERGED?.head ?? rootA?.head ?? null,
      tail: multi.roots.MERGED?.tail ?? rootA?.tail ?? null,
      nodes: { ...multi.nodes },
      size: renderNodeIds.length,
    },
    laneBadges,
    canvasWidth: width,
    canvasHeight: height,
    centerX: width / 2,
    centerY: height / 2,
  }
}

function computeCanvasLayout(
  orderedIds: readonly NodeId[],
  layoutMode: LinkedListLayoutMode,
  nodeWidth: number,
  nodeHeight: number,
  isCircular: boolean,
): {
  geometries: Record<NodeId, NodeBoxGeometry>
  canvasWidth: number
  canvasHeight: number
  centerX: number
  centerY: number
} {
  const n = orderedIds.length
  const geometries: Record<NodeId, NodeBoxGeometry> = {}

  if (n === 0) {
    return {
      geometries,
      canvasWidth: 360,
      canvasHeight: 160,
      centerX: 180,
      centerY: 80,
    }
  }

  const padX = isCircular ? 72 : 44
  const padTop = 76
  const padBottom = isCircular ? 78 : 54
  const gapX = 56
  const gapY = 72

  if (layoutMode === "vertical") {
    for (let i = 0; i < n; i++) {
      const id = orderedIds[i]!
      geometries[id] = {
        nodeId: id,
        x: padX + 20,
        y: padTop + i * (nodeHeight + gapY),
        width: nodeWidth,
        height: nodeHeight,
        row: i,
        col: 0,
      }
    }
    const width = Math.max(400, padX * 2 + nodeWidth + 96)
    const height = padTop + n * nodeHeight + Math.max(0, n - 1) * gapY + padBottom
    return {
      geometries,
      canvasWidth: width,
      canvasHeight: height,
      centerX: width / 2,
      centerY: height / 2,
    }
  }

  if (layoutMode === "circular") {
    if (n === 1) {
      const id = orderedIds[0]!
      const width = Math.max(380, nodeWidth + 200)
      const height = nodeHeight + 170
      const x = Math.round((width - nodeWidth) / 2)
      const y = Math.round(padTop + 14)
      geometries[id] = {
        nodeId: id,
        x,
        y,
        width: nodeWidth,
        height: nodeHeight,
        row: 0,
        col: 0,
      }
      return {
        geometries,
        canvasWidth: width,
        canvasHeight: height,
        centerX: width / 2,
        centerY: y + nodeHeight / 2,
      }
    }

    const radius = Math.max(135, Math.min(340, Math.round((n * (nodeWidth + 32)) / (2 * Math.PI))))
    const width = radius * 2 + nodeWidth + 140
    const height = radius * 2 + nodeHeight + 170
    const cx = width / 2
    const cy = height / 2 + 12

    for (let i = 0; i < n; i++) {
      const id = orderedIds[i]!
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n
      const x = Math.round(cx + radius * Math.cos(angle) - nodeWidth / 2)
      const y = Math.round(cy + radius * Math.sin(angle) - nodeHeight / 2)
      geometries[id] = {
        nodeId: id,
        x,
        y,
        width: nodeWidth,
        height: nodeHeight,
        row: 0,
        col: i,
      }
    }
    return {
      geometries,
      canvasWidth: width,
      canvasHeight: height,
      centerX: cx,
      centerY: cy,
    }
  }

  if (layoutMode === "wrapped") {
    const cols = n <= 4 ? n : Math.min(4, Math.ceil(Math.sqrt(n)))
    const rows = Math.ceil(n / cols)
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols)
      const rawCol = i % cols
      // Keep simple left-to-right grid rows with clear return curves
      const col = rawCol
      const id = orderedIds[i]!
      geometries[id] = {
        nodeId: id,
        x: padX + col * (nodeWidth + gapX),
        y: padTop + row * (nodeHeight + gapY + 14),
        width: nodeWidth,
        height: nodeHeight,
        row,
        col,
      }
    }
    const width = padX * 2 + cols * nodeWidth + Math.max(0, cols - 1) * gapX
    const height = padTop + rows * nodeHeight + Math.max(0, rows - 1) * (gapY + 14) + padBottom
    return {
      geometries,
      canvasWidth: width,
      canvasHeight: height,
      centerX: width / 2,
      centerY: height / 2,
    }
  }

  // Horizontal chain
  for (let i = 0; i < n; i++) {
    const id = orderedIds[i]!
    geometries[id] = {
      nodeId: id,
      x: padX + i * (nodeWidth + gapX),
      y: padTop,
      width: nodeWidth,
      height: nodeHeight,
      row: 0,
      col: i,
    }
  }
  const width = Math.max(420, padX * 2 + n * nodeWidth + Math.max(0, n - 1) * gapX + 44)
  const height = padTop + nodeHeight + padBottom + (isCircular ? 36 : 12)
  return {
    geometries,
    canvasWidth: width,
    canvasHeight: height,
    centerX: width / 2,
    centerY: height / 2,
  }
}

export function LinkedListCanvas({
  llState,
  algorithmId = "linked-list-traversal",
  forcedLayoutMode,
  showInspector = true,
  recursionFrames = [],
  onSelectTargetNodeId,
  onSeekStep,
}: {
  llState: LinkedListVisualizationState
  algorithmId?: string
  forcedLayoutMode?: LinkedListLayoutMode
  showInspector?: boolean
  recursionFrames?: readonly RecursionFrame[]
  onSelectTargetNodeId?: (nodeId: NodeId | null) => void
  onSeekStep?: (stepIndex: number) => void
}) {
  const insideToolbar = useInsideVisualizationCanvasToolbar()
  const opts = useResolvedVisualizationOptions(algorithmId)
  const circular = isCircularLinkedListKind(llState.list.kind)
  const hasCycle =
    circular ||
    Boolean(llState.cycleClosingNodeId) ||
    Boolean(llState.removedEdgeFromId)
  const supportsPrev = linkedListSupportsPrev(llState.list.kind)

  const [layoutMode, setLayoutMode] = useState<LinkedListLayoutMode>(() =>
    forcedLayoutMode ?? (opts.showMemoryLayout ? "memory" : circular && llState.list.size <= 10 ? "circular" : "horizontal"),
  )
  const [selectedNodeId, setSelectedNodeId] = useState<NodeId | null>(null)
  const trackScrollRef = useRef<HTMLDivElement | null>(null)

  const effectiveLayout: LinkedListLayoutMode =
    forcedLayoutMode ?? (opts.showMemoryLayout ? "memory" : layoutMode)

  const displayOpts: LinkedListNodeDisplayOptions = {
    showNodeIds: opts.showNodeIds ?? true,
    showValues: opts.showValues ?? true,
    showSimulatedAddresses: opts.showSimulatedAddresses ?? true,
    showNextReferences: opts.showNextReferences ?? true,
    showPrevReferences: supportsPrev && (opts.showPrevReferences ?? true),
    showVisitedNodes: opts.showVisitedNodes ?? true,
    showTraversalOrder: opts.showTraversalOrder ?? true,
    showSlowPointer: opts.showSlowPointer ?? true,
    showFastPointer: opts.showFastPointer ?? true,
    showMeetingNode: opts.showMeetingNode ?? true,
    showCycleEntry: opts.showCycleEntry ?? true,
    showProvenance: opts.showListProvenance ?? true,
  }

  const hiddenOptionIds = useMemo<VisualizationOptionId[]>(() => {
    const hidden: VisualizationOptionId[] = []
    if (!supportsPrev) hidden.push("showPrevReferences")
    if (circular) hidden.push("showNullTerminators")
    return hidden
  }, [circular, supportsPrev])

  const logicalOrder = useMemo(() => getLogicalChainOrder(llState), [llState])

  // Compact vs doubly / multi-list node footprint
  const nodeWidth =
    supportsPrev && displayOpts.showPrevReferences
      ? 186
      : llState.multiList
        ? 184
        : 154
  const nodeHeight = displayOpts.showSimulatedAddresses ? 116 : 92

  const multiLayout = useMemo(
    () =>
      effectiveLayout === "memory"
        ? null
        : computeMultiListCanvasLayout(llState, nodeWidth, nodeHeight),
    [effectiveLayout, llState, nodeHeight, nodeWidth],
  )

  const layout = useMemo(
    () =>
      multiLayout
        ? {
            geometries: multiLayout.geometries,
            canvasWidth: multiLayout.canvasWidth,
            canvasHeight: multiLayout.canvasHeight,
            centerX: multiLayout.centerX,
            centerY: multiLayout.centerY,
          }
        : computeCanvasLayout(
            logicalOrder,
            effectiveLayout,
            nodeWidth,
            nodeHeight,
            hasCycle,
          ),
    [effectiveLayout, hasCycle, logicalOrder, multiLayout, nodeHeight, nodeWidth],
  )

  const renderNodeIds = multiLayout ? multiLayout.renderNodeIds : logicalOrder
  const edgeListState = multiLayout ? multiLayout.renderListState : llState.list
  const isMultiLayout = Boolean(multiLayout)

  const visiblePointersByNode = useMemo(() => {
    const map: Record<NodeId, LinkedListPointerState[]> = {}
    const nullList: LinkedListPointerState[] = []

    for (const ptr of Object.values(llState.pointers)) {
      if (
        (ptr.name === "HEAD" ||
          ptr.name === "HEAD A" ||
          ptr.name === "HEAD B" ||
          ptr.name === "MERGED HEAD") &&
        opts.showHeadPointer === false
      ) {
        continue
      }
      if (
        (ptr.name === "TAIL" || ptr.name === "MERGED TAIL") &&
        opts.showTailPointer === false
      ) {
        continue
      }
      if (
        (ptr.name === "CURRENT" ||
          ptr.name === "POINTER A" ||
          ptr.name === "POINTER B") &&
        opts.showCurrentPointer === false
      ) {
        continue
      }
      if (ptr.name === "SLOW" && opts.showSlowPointer === false) continue
      if (ptr.name === "FAST" && opts.showFastPointer === false) continue
      if (ptr.name === "MEETING" && opts.showMeetingNode === false) continue
      if (ptr.name === "ENTRY" && opts.showCycleEntry === false) continue
      if (
        (ptr.name === "PREVIOUS" ||
          ptr.name === "NEXT" ||
          ptr.name === "SUCCESSOR" ||
          ptr.name === "TARGET" ||
          ptr.name === "NEW" ||
          ptr.name === "COUNTER A" ||
          ptr.name === "COUNTER B") &&
        opts.showTemporaryPointers === false
      ) {
        continue
      }

      if (ptr.targetNodeId === null) {
        if (opts.showNullTerminators !== false) {
          nullList.push(ptr)
        }
        continue
      }
      if (!map[ptr.targetNodeId]) {
        map[ptr.targetNodeId] = []
      }
      map[ptr.targetNodeId]!.push(ptr)
    }

    return { byNode: map, nullList }
  }, [
    llState.pointers,
    opts.showCurrentPointer,
    opts.showCycleEntry,
    opts.showFastPointer,
    opts.showHeadPointer,
    opts.showMeetingNode,
    opts.showNullTerminators,
    opts.showSlowPointer,
    opts.showTailPointer,
    opts.showTemporaryPointers,
  ])

  // Auto-scroll active CURRENT node gently inside local viewport when enabled
  useEffect(() => {
    if (!opts.autoScroll || !llState.currentNodeId || effectiveLayout === "memory") return
    const container = trackScrollRef.current
    if (!container) return
    const activeEl = container.querySelector<HTMLElement>(
      `[data-node-id="${llState.currentNodeId}"]`,
    )
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({
        block: "nearest",
        inline: "center",
        behavior: "smooth",
      })
    }
  }, [effectiveLayout, llState.currentNodeId, opts.autoScroll])

  const textualSummary = useMemo(() => {
    if (llState.list.size === 0) return "HEAD = null, TAIL = null (0 nodes)"
    const chain = logicalOrder
      .map((id) => {
        const n = llState.list.nodes[id]!
        return `${id}(${n.value}@${formatSimulatedAddress(n.simulatedAddress)})`
      })
      .join(supportsPrev ? " ⇄ " : " → ")
    return circular
      ? `${chain} → ${llState.list.head} (circular)`
      : `${supportsPrev ? "null ← " : ""}${chain} → null`
  }, [circular, llState.list, logicalOrder, supportsPrev])

  const activeLayoutButtons: readonly { id: LinkedListLayoutMode; label: string }[] = [
    { id: "horizontal", label: "Chain" },
    { id: "wrapped", label: "Wrapped" },
    { id: "vertical", label: "Vertical" },
    { id: "circular", label: "Ring" },
    { id: "memory", label: "Memory" },
  ]

  return (
    <div className="rabit-ll-canvas" data-testid="linked-list-canvas">
      <div className="rabit-ll-stage-bar">
        <div className="rabit-ll-stage-tags">
          <Badge tone="note" data-testid="ll-kind-badge">
            {llState.list.kind}
          </Badge>
          <Badge tone="note">
            {isMultiLayout && llState.multiList
              ? `${Object.keys(llState.multiList.nodes).length} distinct node${Object.keys(llState.multiList.nodes).length === 1 ? "" : "s"}`
              : `${llState.list.size} ${llState.list.size === 1 ? "node" : "nodes"}`}
          </Badge>
          {llState.phaseLabel && (
            <Badge tone="note" data-testid="ll-phase-badge">
              {llState.phaseLabel}
            </Badge>
          )}
          {llState.cycleCompleted && (
            <Badge tone="success">Cycle returned to start</Badge>
          )}
          {llState.nullReached && <Badge tone="note">Null terminator reached</Badge>}
          {llState.limitReached && <Badge tone="warning">Visit limit k reached</Badge>}
        </div>

        <div className="rabit-ll-stage-controls">
          <div className="rabit-ll-seg" role="group" aria-label="Linked list layout mode">
            {activeLayoutButtons.map((btn) => (
              <Button
                key={btn.id}
                size="xs"
                variant={effectiveLayout === btn.id ? "primary" : "ghost"}
                onClick={() => setLayoutMode(btn.id)}
              >
                {btn.label}
              </Button>
            ))}
          </div>
          {!insideToolbar && (
            <VisualizationViewOptions
              algorithmId={algorithmId}
              hiddenOptionIds={hiddenOptionIds}
            />
          )}
        </div>
      </div>

      {!llState.validation.ok && (
        <InlineMessage variant="danger">
          [{llState.validation.code}] {llState.validation.message}
        </InlineMessage>
      )}

      {effectiveLayout === "memory" ? (
        <LinkedListMemoryView
          list={edgeListState}
          orderedNodeIds={isMultiLayout ? Object.keys(llState.multiList?.nodes ?? {}) : llState.orderedNodeIds}
          currentNodeId={llState.currentNodeId}
          selectedNodeId={selectedNodeId}
          visitedNodeIds={llState.visitedNodeIds}
          onSelectNode={(id) =>
            setSelectedNodeId((prev) => (prev === id ? null : id))
          }
        />
      ) : (isMultiLayout ? renderNodeIds.length === 0 : llState.list.size === 0) ? (
        <div className="rabit-ll-empty-stage" data-testid="ll-empty-stage">
          <LinkedListNullPointerStrip nullPointers={visiblePointersByNode.nullList} />
          <div className="rabit-ll-null-box">
            <strong>Empty Linked List</strong>
            <span>head = null · tail = null · size = 0</span>
          </div>
        </div>
      ) : (
        <div
          ref={trackScrollRef}
          className="rabit-ll-scroll"
          data-layout={effectiveLayout}
          data-native-scrollbar="compact"
          role="region"
          aria-label={`Linked list nodes (${llState.list.kind})`}
        >
          <LinkedListNullPointerStrip nullPointers={visiblePointersByNode.nullList} />

          <div
            className="rabit-ll-plane"
            style={{
              width: layout.canvasWidth,
              height: layout.canvasHeight,
            }}
          >
            {multiLayout?.laneBadges.map((lane) => (
              <span
                key={lane.rootId}
                className="rabit-ll-lane-badge"
                data-root={lane.rootId}
                data-testid={`ll-lane-badge-${lane.rootId}`}
                style={{ left: lane.x, top: lane.y }}
              >
                {lane.label}
              </span>
            ))}

            <LinkedListEdgeLayer
              list={edgeListState}
              geometries={layout.geometries}
              layoutMode={isMultiLayout ? "wrapped" : effectiveLayout}
              canvasWidth={layout.canvasWidth}
              canvasHeight={layout.canvasHeight}
              centerX={layout.centerX}
              centerY={layout.centerY}
              activeReference={llState.activeReference}
              cycleClosingNodeId={llState.cycleClosingNodeId ?? null}
              showCycleClosingEdge={opts.showCycleClosingEdge ?? true}
              removedEdgeFromId={llState.removedEdgeFromId ?? null}
              removedEdgeToId={llState.removedEdgeToId ?? null}
              showNextReferences={displayOpts.showNextReferences}
              showPrevReferences={displayOpts.showPrevReferences}
            />

            {!isMultiLayout && !hasCycle && !llState.cycleClosingNodeId && opts.showNullTerminators !== false && llState.list.tail && (
              (() => {
                const tailGeom = layout.geometries[llState.list.tail]
                if (!tailGeom) return null
                return (
                  <span
                    className="rabit-ll-terminator"
                    data-testid="ll-tail-null-terminator"
                    style={{
                      left:
                        effectiveLayout === "vertical"
                          ? tailGeom.x + tailGeom.width / 2 - 22
                          : tailGeom.x + tailGeom.width + 16,
                      top:
                        effectiveLayout === "vertical"
                          ? tailGeom.y + tailGeom.height + 16
                          : tailGeom.y + tailGeom.height / 2 - 14,
                    }}
                  >
                    → null
                  </span>
                )
              })()
            )}

            {!isMultiLayout && !circular && supportsPrev && opts.showNullTerminators !== false && llState.list.head && (
              (() => {
                const headGeom = layout.geometries[llState.list.head]
                if (!headGeom || effectiveLayout === "vertical") return null
                return (
                  <span
                    className="rabit-ll-terminator rabit-ll-terminator--head"
                    data-testid="ll-head-null-terminator"
                    style={{
                      left: Math.max(4, headGeom.x - 42),
                      top: headGeom.y + headGeom.height / 2 - 14,
                    }}
                  >
                    null ←
                  </span>
                )
              })()
            )}

            {renderNodeIds.map((nodeId) => {
              const node = edgeListState.nodes[nodeId]
              const geom = layout.geometries[nodeId]
              if (!node || !geom) return null
              const provenance = llState.provenanceByNodeId?.[nodeId]
              const status = resolveNodeVisualStatus({
                nodeId,
                currentNodeId: llState.currentNodeId,
                slowNodeId: llState.slowNodeId,
                fastNodeId: llState.fastNodeId,
                meetingNodeId: llState.meetingNodeId,
                entryNodeId: llState.entryNodeId,
                closingNodeId:
                  opts.showCycleClosingEdge !== false ? llState.cycleClosingNodeId : null,
                middleNodeId: llState.middleNodeId,
                intersectionNodeId: llState.intersectionNodeId,
                provenance,
                visitedMapNodeIds: llState.visitedMapEntries?.map((e) => e.nodeId),
                visitedSetIds: llState.visitedSetIds,
                visitedNodeIds: llState.visitedNodeIds,
                matchedNodeIds: llState.matchedNodeIds,
                reversedNodeIds: llState.reversedNodeIds,
                allocatedNodeIds: Object.keys(llState.allocatedNodes ?? {}),
                detachedNodeIds: Object.keys(llState.detachedNodes ?? {}),
                activeReference: llState.activeReference,
                unreachableNodeIds: llState.unreachableNodeIds,
                errorNodeIds: llState.errorNodeIds,
                showVisitedNodes: displayOpts.showVisitedNodes,
                showSlowPointer: displayOpts.showSlowPointer,
                showFastPointer: displayOpts.showFastPointer,
                showMeetingNode: displayOpts.showMeetingNode,
                showCycleEntry: displayOpts.showCycleEntry,
              })
              return (
                <div
                  key={nodeId}
                  className="rabit-ll-node-positioned"
                  style={{
                    left: geom.x,
                    top: geom.y,
                    width: geom.width,
                  }}
                >
                  <LinkedListNodeView
                    node={node}
                    kind={edgeListState.kind}
                    status={status}
                    provenance={provenance}
                    visitOrder={llState.visitedOrderByNodeId[nodeId]}
                    selected={selectedNodeId === nodeId}
                    pointers={visiblePointersByNode.byNode[nodeId] ?? []}
                    options={displayOpts}
                    onSelect={(id) => {
                      const nextSelected = selectedNodeId === id ? null : id
                      setSelectedNodeId(nextSelected)
                      onSelectTargetNodeId?.(nextSelected)
                    }}
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {llState.fixedGap && opts.showFixedGapRuler !== false && (
        <div className="rabit-ll-gap-ruler" data-testid="ll-fixed-gap-ruler">
          <strong>Fixed-Gap Ruler (N = {llState.fixedGap.requestedN})</strong>
          <Badge tone="note">
            SLOW: {llState.fixedGap.slowIndex !== null ? `#${llState.fixedGap.slowIndex}` : "head"}
          </Badge>
          <Badge tone="note">
            FAST:{" "}
            {llState.fixedGap.fastIndex !== null
              ? `#${llState.fixedGap.fastIndex}`
              : llState.fixedGap.phase === "head-removal"
                ? "null"
                : "init"}
          </Badge>
          {llState.fixedGap.currentGap !== null && (
            <Badge tone="success">
              Gap = {llState.fixedGap.currentGap}
            </Badge>
          )}
          <Badge tone="note">Phase: {llState.fixedGap.phase}</Badge>
        </div>
      )}

      {llState.algorithmKind === "intersection-of-linked-lists" &&
        (llState.headSwitchEvents?.length ?? 0) > 0 &&
        opts.showHeadSwitchHighlight !== false && (
          <div className="rabit-ll-switch-strip" data-testid="ll-head-switch-strip">
            <strong>Null-to-Head Switches:</strong>
            {llState.headSwitchEvents!.map((sw) => (
              <Button
                key={`${sw.pointerName}-${sw.stepIndex}`}
                size="xs"
                variant="outline"
                onClick={() => onSeekStep?.(sw.stepIndex)}
                disabled={!onSeekStep}
              >
                {sw.pointerName} → HEAD {sw.toRootId} ({sw.toHeadId ?? "null"}) @ #{sw.stepIndex}
              </Button>
            ))}
          </div>
        )}

      {opts.showAllocationLane !== false &&
        Object.keys(llState.allocatedNodes ?? {}).length > 0 && (
          <div className="rabit-ll-lane" data-testid="ll-allocation-lane">
            <div className="rabit-ll-lane-header">
              <strong>Allocation Lane (Unlinked)</strong>
              <span>Newly allocated node staged before pointer connection</span>
            </div>
            <div className="rabit-ll-lane-items">
              {Object.values(llState.allocatedNodes).map((allocNode) => (
                <div key={allocNode.id} style={{ width: nodeWidth }}>
                  <LinkedListNodeView
                    node={allocNode}
                    kind={llState.list.kind}
                    status="allocated"
                    selected={selectedNodeId === allocNode.id}
                    pointers={visiblePointersByNode.byNode[allocNode.id] ?? []}
                    options={displayOpts}
                    onSelect={(id) => {
                      const nextSelected = selectedNodeId === id ? null : id
                      setSelectedNodeId(nextSelected)
                      onSelectTargetNodeId?.(nextSelected)
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

      {opts.showDetachedNodes !== false &&
        Object.keys(llState.detachedNodes ?? {}).length > 0 && (
          <div className="rabit-ll-lane rabit-ll-lane--detached" data-testid="ll-detached-lane">
            <div className="rabit-ll-lane-header">
              <strong>Detached Nodes</strong>
              <span>Unlinked from list topology; pending simulated memory release</span>
            </div>
            <div className="rabit-ll-lane-items">
              {Object.values(llState.detachedNodes).map((detNode) => (
                <div key={detNode.id} style={{ width: nodeWidth }}>
                  <LinkedListNodeView
                    node={detNode}
                    kind={llState.list.kind}
                    status="detached"
                    selected={false}
                    pointers={[]}
                    options={displayOpts}
                    onSelect={() => {}}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

      {opts.showReleasedHistory !== false &&
        (llState.releasedNodes?.length ?? 0) > 0 && (
          <div className="rabit-ll-lane rabit-ll-lane--released" data-testid="ll-released-history">
            <div className="rabit-ll-lane-header">
              <strong>Simulated Memory Release History</strong>
              <span>
                Educational release log (distinct from asynchronous runtime GC in JS/Python/Java)
              </span>
            </div>
            <div className="rabit-ll-released-chips">
              {llState.releasedNodes.map((rec) => (
                <Badge key={`${rec.id}-${rec.releasedAtStep}`} tone="note">
                  {rec.id} ({rec.value}) · {formatSimulatedAddress(rec.simulatedAddress)} released @ step{" "}
                  {rec.releasedAtStep}
                </Badge>
              ))}
            </div>
          </div>
        )}

      {opts.showRecursionStack !== false &&
        (recursionFrames.length > 0 || llState.operation === "recursive-singly") && (
          <div className="rabit-ll-lane" data-testid="ll-recursion-stack">
            <div className="rabit-ll-lane-header">
              <strong>Recursive Call Stack</strong>
              <span>
                {recursionFrames.length} active frame{recursionFrames.length === 1 ? "" : "s"} · Θ(n) stack space
              </span>
            </div>
            {recursionFrames.length === 0 ? (
              <span className="rabit-ll-inspector-muted">
                Stack empty (step into execution or reach base case to inspect unwinding frames).
              </span>
            ) : (
              <div className="rabit-ll-stack-frames">
                {[...recursionFrames].reverse().map((frame, idx) => (
                  <div
                    key={frame.id}
                    className="rabit-ll-stack-frame"
                    data-active={idx === 0 ? "true" : undefined}
                  >
                    <strong>{frame.functionName}</strong>
                    <span>depth {frame.depth} · {frame.phase}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      {opts.showVisitedSetInspector !== false &&
        (llState.visitedSetIds?.length ?? 0) > 0 && (
          <div className="rabit-ll-lane" data-testid="ll-visited-set-inspector">
            <div className="rabit-ll-lane-header">
              <strong>Visited Identity Set · Θ(m) extra space</strong>
              <span>
                {llState.visitedSetIds!.length} NodeId key
                {llState.visitedSetIds!.length === 1 ? "" : "s"} recorded from List A
              </span>
            </div>
            <div className="rabit-ll-released-chips">
              {llState.visitedSetIds!.map((id) => {
                const n = edgeListState.nodes[id] ?? llState.multiList?.nodes[id]
                return (
                  <Badge
                    key={id}
                    tone={llState.intersectionNodeId === id ? "success" : "note"}
                  >
                    {id} {n ? `(${n.value} @ ${formatSimulatedAddress(n.simulatedAddress)})` : ""}
                  </Badge>
                )
              })}
            </div>
          </div>
        )}

      {opts.showVisitedMapInspector !== false &&
        (llState.visitedMapEntries?.length ?? 0) > 0 && (
          <div className="rabit-ll-lane" data-testid="ll-visited-map-inspector">
            <div className="rabit-ll-lane-header">
              <strong>Visited Node Map · Θ(n) extra space</strong>
              <span>
                {llState.visitedMapEntries!.length} recorded identit
                {llState.visitedMapEntries!.length === 1 ? "y" : "ies"} (values may repeat, keys are NodeIds)
              </span>
            </div>
            <div className="rabit-ll-comparison-wrap" data-native-scrollbar="compact">
              <table className="rabit-ll-comparison-table">
                <thead>
                  <tr>
                    <th>NodeId</th>
                    <th>Index</th>
                    <th>Value</th>
                    <th>Simulated Address</th>
                  </tr>
                </thead>
                <tbody>
                  {(llState.visitedMapEntries ?? []).map((entry) => {
                    const nodeRecord = llState.list.nodes[entry.nodeId]
                    return (
                      <tr
                        key={`${entry.nodeId}-${entry.index}`}
                        data-highlight={entry.nodeId === llState.entryNodeId ? "true" : undefined}
                      >
                        <td>
                          <code>{entry.nodeId}</code>
                        </td>
                        <td>{entry.index}</td>
                        <td>{entry.value}</td>
                        <td>
                          <code>
                            {nodeRecord
                              ? formatSimulatedAddress(nodeRecord.simulatedAddress)
                              : "—"}
                          </code>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {opts.showPointerTrails !== false &&
        ((llState.pointerTimeline?.length ?? 0) > 0 ||
          Object.keys(llState.pointerTrails ?? {}).length > 0) && (
          <div className="rabit-ll-lane" data-testid="ll-pointer-timeline">
            <div className="rabit-ll-lane-header">
              <strong>Pointer Movement Timeline &amp; Trails</strong>
              <span>
                {(llState.pointerTimeline?.length ?? 0) > 0
                  ? "Click any transition to seek trace"
                  : "Chronological node traversal path per pointer"}
                {llState.pointerTrails?.FAST?.length
                  ? ` · Fast path: ${llState.pointerTrails.FAST.join(" → ")}`
                  : ""}
              </span>
            </div>
            {(llState.pointerTimeline?.length ?? 0) > 0 ? (
              <div className="rabit-ll-timeline-strip" data-native-scrollbar="compact">
                {(llState.pointerTimeline ?? []).slice(-24).map((row) => (
                  <button
                    key={`${row.stepIndex}-${row.iteration}-${row.primaryPointerLabel}`}
                    type="button"
                    className="rabit-ll-timeline-pill"
                    data-pointer={row.primaryPointerLabel}
                    onClick={() => onSeekStep?.(row.stepIndex)}
                    disabled={!onSeekStep}
                    title={`Step ${row.stepIndex}: ${row.note}`}
                  >
                    <span className="rabit-ll-timeline-step">#{row.stepIndex}</span>
                    <strong>{row.primaryPointerLabel}</strong>
                    <span>{row.primaryNodeId ?? "null"}</span>
                    {row.secondaryNodeId !== null && (
                      <>
                        <strong>{row.secondaryPointerLabel}</strong>
                        <span>{row.secondaryNodeId}</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="rabit-ll-timeline-strip" data-native-scrollbar="compact">
                {Object.entries(llState.pointerTrails ?? {}).map(([ptrName, trail]) => (
                  <span key={ptrName} className="rabit-ll-timeline-pill" data-pointer={ptrName}>
                    <strong>{ptrName}</strong>
                    <span>{trail.join(" → ") || "empty"}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

      <div className="sr-only" aria-live="off">
        {textualSummary}
      </div>

      {opts.showLegend !== false && (
        <LinkedListLegend
          supportsPrev={supportsPrev}
          isCircular={circular}
          hasCycle={hasCycle}
          showPointerStates={
            llState.algorithmKind === "find-middle-node" ||
            llState.algorithmKind === "cycle-detection" ||
            llState.algorithmKind === "cycle-removal"
          }
        />
      )}

      {showInspector && (
        <LinkedListNodeInspector
          llState={llState}
          selectedNodeId={selectedNodeId}
          onSelectNode={(id) => setSelectedNodeId(id)}
        />
      )}
    </div>
  )
}
