"use client"

import type { EvaluatedRoadmapNode, RoadmapDefinition } from "@rabit/progression"
import { Button } from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import {
  Background,
  BackgroundVariant,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { useEffect, useMemo, useRef } from "react"
import { useAppearance } from "@/hooks/use-appearance"

interface RoadmapFlowNodeData extends Record<string, unknown> {
  roadmapNode: EvaluatedRoadmapNode
  selected: boolean
  related: boolean
  dimmed: boolean
}

type RoadmapFlowNode = Node<RoadmapFlowNodeData, "roadmapTopic">

const NODE_WIDTH = 228
const NODE_SCALE_X = 1.44
const NODE_SCALE_Y = 1.55

const STATE_LABEL: Record<EvaluatedRoadmapNode["state"], string> = {
  completed: "Completed",
  in_progress: "In progress",
  available: "Available",
  locked: "Locked (prereq)",
  optional: "Optional",
}

const STATE_ICON: Record<EvaluatedRoadmapNode["state"], IconName> = {
  completed: "check",
  in_progress: "play",
  available: "book",
  locked: "lock",
  optional: "sparkles",
}

function RoadmapTopicNode({ data }: NodeProps<RoadmapFlowNode>) {
  const { roadmapNode, selected, related, dimmed } = data
  const badgeLabel = roadmapNode.optional
    ? roadmapNode.state === "completed"
      ? "Completed"
      : "Optional"
    : STATE_LABEL[roadmapNode.state]

  return (
    <div
      className="rabit-rf-node"
      data-state={roadmapNode.state}
      data-optional={roadmapNode.optional ? "true" : undefined}
      data-selected={selected ? "true" : undefined}
      data-related={related ? "true" : undefined}
      data-dimmed={dimmed ? "true" : undefined}
    >
      <Handle
        id="target-top"
        type="target"
        position={Position.Top}
        className="rabit-rf-handle"
      />
      <Handle
        id="source-top"
        type="source"
        position={Position.Top}
        className="rabit-rf-handle"
      />
      <Handle
        id="target-left"
        type="target"
        position={Position.Left}
        className="rabit-rf-handle"
      />
      <Handle
        id="source-right"
        type="source"
        position={Position.Right}
        className="rabit-rf-handle"
      />
      <Handle
        id="source-bottom"
        type="source"
        position={Position.Bottom}
        className="rabit-rf-handle"
      />

      <div className="rabit-rf-node-top">
        <span className="rabit-rf-node-state">
          <Icon name={STATE_ICON[roadmapNode.state]} size={12} />
          <span>{badgeLabel}</span>
        </span>
        <span className="rabit-rf-node-meta">
          {roadmapNode.estimatedMinutes}m
        </span>
      </div>

      <div className="rabit-rf-node-title">{roadmapNode.title}</div>

      <div className="rabit-rf-node-foot">
        <span>{roadmapNode.difficulty}</span>
        {roadmapNode.optional ? (
          <span>Enrichment</span>
        ) : (
          <span>
            {roadmapNode.state === "completed" ? "+50 XP earned" : "+50 XP"}
          </span>
        )}
      </div>
    </div>
  )
}

const NODE_TYPES: NodeTypes = {
  roadmapTopic: RoadmapTopicNode,
}

function RoadmapFlowCanvasInner({
  roadmap,
  visibleNodes,
  allNodes,
  selectedNodeId,
  relatedIds,
  activePhaseId,
  onSelectNode,
}: {
  roadmap: RoadmapDefinition
  visibleNodes: readonly EvaluatedRoadmapNode[]
  allNodes: readonly EvaluatedRoadmapNode[]
  selectedNodeId: string
  relatedIds: ReadonlySet<string>
  activePhaseId: string
  onSelectNode: (nodeId: string, openDrawer?: boolean) => void
}) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const nodesInitialized = useNodesInitialized()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const { resolved } = useAppearance()
  const colorMode = resolved === "light" ? "light" : "dark"

  const visibleIdSet = useMemo(
    () => new Set(visibleNodes.map((n) => n.id)),
    [visibleNodes],
  )

  const rfNodes: RoadmapFlowNode[] = useMemo(() => {
    return visibleNodes.map((n) => {
      const isSelected = n.id === selectedNodeId
      const isRelated = relatedIds.has(n.id)
      return {
        id: n.id,
        type: "roadmapTopic",
        position: {
          x: Math.round(n.x * NODE_SCALE_X),
          y: Math.round(n.y * NODE_SCALE_Y),
        },
        selected: isSelected,
        style: { width: NODE_WIDTH },
        data: {
          roadmapNode: n,
          selected: isSelected,
          related: isRelated,
          dimmed: Boolean(selectedNodeId && !isRelated),
        },
      }
    })
  }, [relatedIds, selectedNodeId, visibleNodes])

  const rfEdges: Edge[] = useMemo(() => {
    const nodeMap = new Map(allNodes.map((n) => [n.id, n]))
    const list: Edge[] = []

    for (const edge of roadmap.edges) {
      if (!visibleIdSet.has(edge.fromNodeId) || !visibleIdSet.has(edge.toNodeId)) {
        continue
      }
      const from = nodeMap.get(edge.fromNodeId)
      const to = nodeMap.get(edge.toNodeId)
      if (!from || !to) continue

      const sameRow = Math.abs(from.y - to.y) < 24
      const blockedMiddle =
        sameRow &&
        visibleNodes.some(
          (candidate) =>
            candidate.id !== from.id &&
            candidate.id !== to.id &&
            Math.abs(candidate.y - from.y) < 24 &&
            candidate.x > Math.min(from.x, to.x) &&
            candidate.x < Math.max(from.x, to.x),
        )

      let sourceHandle = "source-bottom"
      let targetHandle = "target-top"
      if (blockedMiddle) {
        sourceHandle = "source-top"
        targetHandle = "target-top"
      } else if (sameRow && to.x >= from.x) {
        sourceHandle = "source-right"
        targetHandle = "target-left"
      }

      const touchesSelected =
        Boolean(selectedNodeId) &&
        (edge.fromNodeId === selectedNodeId || edge.toNodeId === selectedNodeId)
      const activePath =
        touchesSelected &&
        (to.state === "available" ||
          to.state === "in_progress" ||
          to.state === "completed")

      const strokeColor = touchesSelected
        ? "var(--foreground)"
        : "var(--border-strong)"

      list.push({
        id: edge.id,
        source: edge.fromNodeId,
        target: edge.toNodeId,
        sourceHandle,
        targetHandle,
        type: "smoothstep",
        animated: activePath && edge.required,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 15,
          height: 15,
          color: strokeColor,
        },
        style: {
          stroke: strokeColor,
          strokeWidth: touchesSelected ? 2 : 1.35,
          strokeOpacity: touchesSelected ? 0.95 : 0.65,
          strokeDasharray: edge.required ? undefined : "5 4",
        },
      })
    }

    return list
  }, [allNodes, roadmap.edges, selectedNodeId, visibleIdSet, visibleNodes])

  useEffect(() => {
    if (!nodesInitialized) return
    const raf = requestAnimationFrame(() => {
      void fitView({ padding: 0.14, duration: 0 })
    })
    return () => cancelAnimationFrame(raf)
  }, [activePhaseId, fitView, nodesInitialized, roadmap.id, visibleNodes.length])

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => {
      if (nodesInitialized) {
        void fitView({ padding: 0.14, duration: 0 })
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [fitView, nodesInitialized])

  return (
    <div className="rabit-ws-stack">
      <div className="rabit-ws-section-head">
        <span className="rabit-ws-kicker">
          Interactive skill canvas · Pan, pinch, or tap a topic
        </span>
        <div className="rabit-ws-pill-row">
          <Button
            size="sm"
            variant="outline"
            aria-label="Zoom out"
            onClick={() => void zoomOut({ duration: 180 })}
          >
            −
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void fitView({ padding: 0.18, duration: 240 })}
          >
            Fit
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="Zoom in"
            onClick={() => void zoomIn({ duration: 180 })}
          >
            +
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="rabit-rf-canvas"
        role="region"
        aria-label={`${roadmap.title} dependency graph`}
      >
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={NODE_TYPES}
          className={colorMode}
          style={{ colorScheme: colorMode }}
          fitView
          fitViewOptions={{ padding: 0.22 }}
          minZoom={0.32}
          maxZoom={1.75}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          panOnDrag
          zoomOnPinch
          zoomOnScroll={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_event, node) => {
            onSelectNode(node.id, true)
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={18}
            size={1.25}
            color="color-mix(in srgb, var(--foreground) 16%, transparent)"
          />
          <MiniMap
            className="rabit-desktop-only rabit-rf-minimap"
            pannable
            zoomable
            nodeStrokeWidth={2}
            maskColor="color-mix(in srgb, var(--background) 78%, transparent)"
            nodeColor={(n) => {
              const st = (n.data as RoadmapFlowNodeData | undefined)?.roadmapNode
                ?.state
              if (st === "completed" || st === "in_progress") {
                return "var(--foreground)"
              }
              return "var(--border-strong)"
            }}
          />
        </ReactFlow>
      </div>
    </div>
  )
}

export function RoadmapFlowCanvas(props: {
  roadmap: RoadmapDefinition
  visibleNodes: readonly EvaluatedRoadmapNode[]
  allNodes: readonly EvaluatedRoadmapNode[]
  selectedNodeId: string
  relatedIds: ReadonlySet<string>
  activePhaseId: string
  onSelectNode: (nodeId: string, openDrawer?: boolean) => void
}) {
  return (
    <ReactFlowProvider>
      <RoadmapFlowCanvasInner {...props} />
    </ReactFlowProvider>
  )
}
