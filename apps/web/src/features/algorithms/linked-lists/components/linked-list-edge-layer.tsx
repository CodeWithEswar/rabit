"use client"

import {
  isCircularLinkedListKind,
  linkedListSupportsPrev,
  type LinkedListActiveReference,
  type LinkedListState,
  type NodeId,
} from "@rabit/algorithm-engine"

export interface NodeBoxGeometry {
  nodeId: NodeId
  x: number
  y: number
  width: number
  height: number
  row: number
  col: number
}

export type LinkedListLayoutMode =
  | "horizontal"
  | "vertical"
  | "wrapped"
  | "circular"
  | "memory"

interface RenderedEdge {
  key: string
  fromNodeId: NodeId
  toNodeId: NodeId
  field: "next" | "prev"
  path: string
  label?: string
  labelX?: number
  labelY?: number
  isCircularWrap: boolean
  isSelfLoop: boolean
  isActive: boolean
  isCycleClosing?: boolean
  forcedChange?: "create" | "rewire" | "remove"
}

function buildLinearHorizontalOrWrappedPath(
  from: NodeBoxGeometry,
  to: NodeBoxGeometry,
  field: "next" | "prev",
  isCircular: boolean,
): { path: string; isCircularWrap: boolean; labelX: number; labelY: number } {
  const fromCx = from.x + from.width / 2
  const toCx = to.x + to.width / 2
  const forwardLaneOffset = -6
  const backwardLaneOffset = 14

  if (from.row === to.row && Math.abs(to.col - from.col) === 1 && (to.x > from.x || field === "prev")) {
    // Adjacent nodes in same row (forward next or backward prev; backward next routes as a return arc)
    if (to.x > from.x) {
      const y =
        from.y + from.height / 2 + (field === "next" ? forwardLaneOffset : backwardLaneOffset)
      const x1 = from.x + from.width
      const x2 = to.x - 4
      return {
        path: `M ${x1} ${y} L ${x2} ${y}`,
        isCircularWrap: false,
        labelX: (x1 + x2) / 2,
        labelY: y - 6,
      }
    }
    const y =
      from.y + from.height / 2 + (field === "prev" ? backwardLaneOffset : forwardLaneOffset)
    const x1 = from.x
    const x2 = to.x + to.width + 4
    return {
      path: `M ${x1} ${y} L ${x2} ${y}`,
      isCircularWrap: false,
      labelX: (x1 + x2) / 2,
      labelY: y + 14,
    }
  }

  if (!isCircular && field === "next" && from.row !== to.row && to.x > from.x) {
    // Forward diagonal/S-curve across multi-list lanes (Y-intersection convergence or merged rewiring)
    const x1 = from.x + from.width
    const y1 = from.y + from.height * 0.45
    const x2 = to.x - 4
    const y2 = to.y + to.height * 0.45
    const midX = (x1 + x2) / 2
    return {
      path: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
      isCircularWrap: false,
      labelX: midX,
      labelY: (y1 + y2) / 2 - 6,
    }
  }

  if (!isCircular && field === "next" && to.row > from.row) {
    // Wrapped row transition from row end to start of next row
    const x1 = from.x + from.width
    const y1 = from.y + from.height * 0.45
    const x2 = to.x - 4
    const y2 = to.y + from.height * 0.45
    const midY = (from.y + from.height + to.y) / 2
    return {
      path: `M ${x1} ${y1} C ${x1 + 26} ${y1}, ${x1 + 26} ${midY}, ${(x1 + x2) / 2} ${midY} C ${x2 - 26} ${midY}, ${x2 - 26} ${y2}, ${x2} ${y2}`,
      isCircularWrap: false,
      labelX: (x1 + x2) / 2,
      labelY: midY - 6,
    }
  }

  if (!isCircular && field === "prev" && to.row < from.row) {
    const x1 = from.x
    const y1 = from.y + from.height * 0.62
    const x2 = to.x + to.width + 4
    const y2 = to.y + from.height * 0.62
    const midY = (to.y + to.height + from.y) / 2
    return {
      path: `M ${x1} ${y1} C ${x1 - 24} ${y1}, ${x1 - 24} ${midY + 8}, ${(x1 + x2) / 2} ${midY + 8} C ${x2 + 24} ${midY + 8}, ${x2 + 24} ${y2}, ${x2} ${y2}`,
      isCircularWrap: false,
      labelX: (x1 + x2) / 2,
      labelY: midY + 20,
    }
  }

  // Long return edge (e.g. tail -> head or head -> tail circular arc, or vertical skip)
  const arcDepth = field === "next" ? 44 : 62
  const baseBottom = Math.max(from.y + from.height, to.y + to.height) + arcDepth
  const startX = field === "next" ? from.x + from.width * 0.72 : from.x + from.width * 0.28
  const endX = field === "next" ? to.x + to.width * 0.28 : to.x + to.width * 0.72
  const startY = from.y + from.height
  const endY = to.y + to.height + 4
  return {
    path: `M ${startX} ${startY} C ${startX} ${baseBottom}, ${endX} ${baseBottom}, ${endX} ${endY}`,
    isCircularWrap: true,
    labelX: (fromCx + toCx) / 2,
    labelY: baseBottom - 8,
  }
}

function buildVerticalPath(
  from: NodeBoxGeometry,
  to: NodeBoxGeometry,
  field: "next" | "prev",
): { path: string; isCircularWrap: boolean; labelX: number; labelY: number } {
  const xOffset = field === "next" ? -16 : 16
  if (Math.abs(to.row - from.row) === 1 && from.col === to.col) {
    if (to.y > from.y) {
      const x = from.x + from.width / 2 + xOffset
      return {
        path: `M ${x} ${from.y + from.height} L ${x} ${to.y - 4}`,
        isCircularWrap: false,
        labelX: x - 14,
        labelY: (from.y + from.height + to.y) / 2,
      }
    }
    const x = from.x + from.width / 2 + xOffset
    return {
      path: `M ${x} ${from.y} L ${x} ${to.y + to.height + 4}`,
      isCircularWrap: false,
      labelX: x + 16,
      labelY: (to.y + to.height + from.y) / 2,
    }
  }

  // Circular return arc along right gutter in vertical layout
  const sideX = Math.max(from.x + from.width, to.x + to.width) + (field === "next" ? 42 : 66)
  const y1 = from.y + from.height / 2 + (field === "next" ? -6 : 6)
  const y2 = to.y + to.height / 2 + (field === "next" ? -6 : 6)
  return {
    path: `M ${from.x + from.width} ${y1} C ${sideX} ${y1}, ${sideX} ${y2}, ${to.x + to.width + 4} ${y2}`,
    isCircularWrap: true,
    labelX: sideX - 8,
    labelY: (y1 + y2) / 2,
  }
}

function buildCircularRingPath(
  from: NodeBoxGeometry,
  to: NodeBoxGeometry,
  field: "next" | "prev",
  centerX: number,
  centerY: number,
): { path: string; isCircularWrap: boolean; labelX: number; labelY: number } {
  const cx1 = from.x + from.width / 2
  const cy1 = from.y + from.height / 2
  const cx2 = to.x + to.width / 2
  const cy2 = to.y + to.height / 2
  const dx = cx2 - cx1
  const dy = cy2 - cy1
  const len = Math.max(1, Math.hypot(dx, dy))
  const ux = dx / len
  const uy = dy / len

  const startX = cx1 + ux * (from.width * 0.44)
  const startY = cy1 + uy * (from.height * 0.44)
  const endX = cx2 - ux * (to.width * 0.5)
  const endY = cy2 - uy * (to.height * 0.5)

  // Pull curve outward or inward so next (outer clockwise) & prev (inner counter-clockwise) separate
  const midX = (startX + endX) / 2
  const midY = (startY + endY) / 2
  const outX = midX - centerX
  const outY = midY - centerY
  const outLen = Math.max(1, Math.hypot(outX, outY))
  const bend = field === "next" ? 26 : -24
  const ctrlX = midX + (outX / outLen) * bend
  const ctrlY = midY + (outY / outLen) * bend

  return {
    path: `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`,
    isCircularWrap: true,
    labelX: ctrlX,
    labelY: ctrlY,
  }
}

function buildSelfLoopPath(
  box: NodeBoxGeometry,
  field: "next" | "prev",
): { path: string; labelX: number; labelY: number } {
  if (field === "next") {
    const x1 = box.x + box.width
    const y1 = box.y + box.height * 0.35
    const y2 = box.y + box.height * 0.85
    const loopX = x1 + 54
    return {
      path: `M ${x1} ${y1} C ${loopX} ${y1 - 24}, ${loopX} ${y2 + 24}, ${x1 + 4} ${y2}`,
      labelX: loopX + 4,
      labelY: (y1 + y2) / 2,
    }
  }
  const x1 = box.x
  const y1 = box.y + box.height * 0.35
  const y2 = box.y + box.height * 0.85
  const loopX = x1 - 54
  return {
    path: `M ${x1} ${y1} C ${loopX} ${y1 - 24}, ${loopX} ${y2 + 24}, ${x1 - 4} ${y2}`,
    labelX: loopX - 28,
    labelY: (y1 + y2) / 2,
  }
}

export function LinkedListEdgeLayer({
  list,
  geometries,
  layoutMode,
  canvasWidth,
  canvasHeight,
  centerX,
  centerY,
  activeReference,
  cycleClosingNodeId = null,
  showCycleClosingEdge = true,
  removedEdgeFromId = null,
  removedEdgeToId = null,
  showNextReferences,
  showPrevReferences,
}: {
  list: LinkedListState
  geometries: Readonly<Record<NodeId, NodeBoxGeometry>>
  layoutMode: LinkedListLayoutMode
  canvasWidth: number
  canvasHeight: number
  centerX: number
  centerY: number
  activeReference: LinkedListActiveReference | null
  cycleClosingNodeId?: NodeId | null
  showCycleClosingEdge?: boolean
  removedEdgeFromId?: NodeId | null
  removedEdgeToId?: NodeId | null
  showNextReferences: boolean
  showPrevReferences: boolean
}) {
  const supportsPrev = linkedListSupportsPrev(list.kind)
  const circular = isCircularLinkedListKind(list.kind)
  const edges: RenderedEdge[] = []

  // Render strictly from normalized node references — never inferred from adjacency
  for (const node of Object.values(list.nodes)) {
    const fromBox = geometries[node.id]
    if (!fromBox) continue

    if (showNextReferences && node.next !== null) {
      const toBox = geometries[node.next]
      if (toBox) {
        const isActive =
          activeReference?.fromNodeId === node.id && activeReference.field === "next"
        const isClosing = showCycleClosingEdge && cycleClosingNodeId === node.id
        if (node.next === node.id) {
          const loop = buildSelfLoopPath(fromBox, "next")
          edges.push({
            key: `next-${node.id}-${node.next}`,
            fromNodeId: node.id,
            toNodeId: node.next,
            field: "next",
            path: loop.path,
            label: isClosing ? "next → self (cycle)" : "next → self",
            labelX: loop.labelX,
            labelY: loop.labelY,
            isCircularWrap: true,
            isSelfLoop: true,
            isActive,
            isCycleClosing: isClosing,
          })
        } else {
          const routed =
            layoutMode === "circular"
              ? buildCircularRingPath(fromBox, toBox, "next", centerX, centerY)
              : layoutMode === "vertical"
                ? buildVerticalPath(fromBox, toBox, "next")
                : buildLinearHorizontalOrWrappedPath(fromBox, toBox, "next", circular)
          edges.push({
            key: `next-${node.id}-${node.next}`,
            fromNodeId: node.id,
            toNodeId: node.next,
            field: "next",
            path: routed.path,
            label:
              circular && node.id === list.tail && node.next === list.head
                ? "tail.next → head"
                : isClosing
                  ? `${node.id}.next → ${node.next} (cycle)`
                  : undefined,
            labelX: routed.labelX,
            labelY: routed.labelY,
            isCircularWrap: routed.isCircularWrap,
            isSelfLoop: false,
            isActive,
            isCycleClosing: isClosing,
          })
        }
      }
    }

    if (supportsPrev && showPrevReferences && node.prev !== undefined && node.prev !== null) {
      const toBox = geometries[node.prev]
      if (toBox) {
        const isActive =
          activeReference?.fromNodeId === node.id && activeReference.field === "prev"
        if (node.prev === node.id) {
          const loop = buildSelfLoopPath(fromBox, "prev")
          edges.push({
            key: `prev-${node.id}-${node.prev}`,
            fromNodeId: node.id,
            toNodeId: node.prev,
            field: "prev",
            path: loop.path,
            label: "prev → self",
            labelX: loop.labelX,
            labelY: loop.labelY,
            isCircularWrap: true,
            isSelfLoop: true,
            isActive,
          })
        } else {
          const routed =
            layoutMode === "circular"
              ? buildCircularRingPath(fromBox, toBox, "prev", centerX, centerY)
              : layoutMode === "vertical"
                ? buildVerticalPath(fromBox, toBox, "prev")
                : buildLinearHorizontalOrWrappedPath(fromBox, toBox, "prev", circular)
          edges.push({
            key: `prev-${node.id}-${node.prev}`,
            fromNodeId: node.id,
            toNodeId: node.prev,
            field: "prev",
            path: routed.path,
            label:
              circular && node.id === list.head
                ? "head.prev → tail"
                : undefined,
            labelX: routed.labelX,
            labelY: routed.labelY,
            isCircularWrap: routed.isCircularWrap,
            isSelfLoop: false,
            isActive,
          })
        }
      }
    }
  }

  // Render severed cycle edge ghost indicator when cycle removal writes predecessor.next = null
  if (
    showNextReferences &&
    removedEdgeFromId &&
    removedEdgeToId &&
    geometries[removedEdgeFromId] &&
    geometries[removedEdgeToId]
  ) {
    const fromBox = geometries[removedEdgeFromId]!
    const toBox = geometries[removedEdgeToId]!
    if (removedEdgeFromId === removedEdgeToId) {
      const loop = buildSelfLoopPath(fromBox, "next")
      edges.push({
        key: `removed-${removedEdgeFromId}-${removedEdgeToId}`,
        fromNodeId: removedEdgeFromId,
        toNodeId: removedEdgeToId,
        field: "next",
        path: loop.path,
        label: "cycle link removed (→ null)",
        labelX: loop.labelX,
        labelY: loop.labelY,
        isCircularWrap: true,
        isSelfLoop: true,
        isActive: true,
        forcedChange: "remove",
      })
    } else {
      const routed =
        layoutMode === "circular"
          ? buildCircularRingPath(fromBox, toBox, "next", centerX, centerY)
          : layoutMode === "vertical"
            ? buildVerticalPath(fromBox, toBox, "next")
            : buildLinearHorizontalOrWrappedPath(fromBox, toBox, "next", true)
      edges.push({
        key: `removed-${removedEdgeFromId}-${removedEdgeToId}`,
        fromNodeId: removedEdgeFromId,
        toNodeId: removedEdgeToId,
        field: "next",
        path: routed.path,
        label: "cycle link removed (→ null)",
        labelX: routed.labelX,
        labelY: routed.labelY,
        isCircularWrap: routed.isCircularWrap,
        isSelfLoop: false,
        isActive: true,
        forcedChange: "remove",
      })
    }
  }

  return (
    <svg
      className="rabit-ll-edge-svg"
      width={canvasWidth}
      height={canvasHeight}
      viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
      aria-hidden="true"
      data-testid="ll-edge-layer"
    >
      <defs>
        <marker
          id="rabit-ll-arrow-next"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" className="rabit-ll-marker-next" />
        </marker>
        <marker
          id="rabit-ll-arrow-prev"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" className="rabit-ll-marker-prev" />
        </marker>
        <marker
          id="rabit-ll-arrow-active"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7.5"
          markerHeight="7.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" className="rabit-ll-marker-active" />
        </marker>
      </defs>

      {edges.map((edge) => (
        <g
          key={edge.key}
          className="rabit-ll-edge-group"
          data-field={edge.field}
          data-active={edge.isActive ? "true" : undefined}
          data-change={
            edge.forcedChange ??
            (edge.isActive && activeReference?.change ? activeReference.change : undefined)
          }
          data-cycle-closing={edge.isCycleClosing ? "true" : undefined}
          data-circular={edge.isCircularWrap ? "true" : undefined}
          data-self-loop={edge.isSelfLoop ? "true" : undefined}
        >
          <path
            d={edge.path}
            className="rabit-ll-edge-path"
            markerEnd={
              edge.isActive
                ? "url(#rabit-ll-arrow-active)"
                : edge.field === "prev"
                  ? "url(#rabit-ll-arrow-prev)"
                  : "url(#rabit-ll-arrow-next)"
            }
          />
          {edge.label && edge.labelX !== undefined && edge.labelY !== undefined && (
            <text
              x={edge.labelX}
              y={edge.labelY}
              textAnchor="middle"
              className="rabit-ll-edge-label"
            >
              {edge.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}
