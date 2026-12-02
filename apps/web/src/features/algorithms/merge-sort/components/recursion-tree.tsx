"use client"

import {
  buildStructuralRecursionTree,
  layoutRecursionTree,
  type RecursionNodeState,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Button } from "@rabit/ui"
import { useMemo, useState } from "react"

const STATUS_LABELS: Record<RecursionNodeState["status"], string> = {
  pending: "Pending",
  active: "Active",
  "selecting-pivot": "Selecting pivot",
  partitioning: "Partitioning",
  "pivot-finalized": "Pivot locked",
  waiting: "Waiting",
  merging: "Merging",
  completed: "Sorted",
}

function formatNodeValues(values: readonly number[], lo: number, hi: number): string {
  const len = hi - lo
  if (len === 0) return "[]"
  if (len <= 6) return `[${values.join(", ")}]`
  return `[${values.slice(0, 3).join(", ")}, …, ${values[values.length - 1]}] (${len})`
}

export function RecursionTreeRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const [disclosure, setDisclosure] = useState<"progressive" | "structural">(
    "progressive",
  )
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  const isQuickSort = Boolean(
    state.pivotStrategy !== null ||
      state.recursionRootId?.startsWith("quickSort:") ||
      state.completedPartitions.length > 0,
  )
  const fnName = isQuickSort ? "quickSort" : "mergeSort"

  const structuralNodes = useMemo(() => {
    const rawValues = state.items.map((item) => item.value)
    if (isQuickSort) {
      return state.recursionNodes
    }
    return buildStructuralRecursionTree(rawValues, "mergeSort")
  }, [isQuickSort, state.items, state.recursionNodes])

  const mergedNodes = useMemo(() => {
    if (disclosure === "progressive" || isQuickSort) {
      if (Object.keys(state.recursionNodes).length > 0) {
        return state.recursionNodes
      }
      // Before execution starts, show the root node as pending
      const raw = state.items.map((x) => x.value)
      return {
        [`${fnName}:d0:root:[0,${raw.length})`]: {
          id: `${fnName}:d0:root:[0,${raw.length})`,
          parentId: null,
          childIds: [],
          lo: 0,
          hi: raw.length,
          mid: isQuickSort ? null : raw.length > 1 ? Math.floor(raw.length / 2) : null,
          depth: 0,
          status: "pending" as const,
          values: raw,
          side: "root" as const,
        },
      }
    }

    const out: Record<string, RecursionNodeState> = {}
    for (const [id, sNode] of Object.entries(structuralNodes)) {
      out[id] = state.recursionNodes[id] ?? sNode
    }
    return out
  }, [disclosure, fnName, isQuickSort, state.items, state.recursionNodes, structuralNodes])

  const rootId =
    state.recursionRootId ??
    Object.values(mergedNodes).find((n) => n.parentId === null)?.id ??
    null

  const layout = useMemo(
    () => layoutRecursionTree(mergedNodes, rootId),
    [mergedNodes, rootId],
  )

  const inspectedNode =
    (selectedNodeId && mergedNodes[selectedNodeId]) ||
    (state.activeRecursionFrameId && mergedNodes[state.activeRecursionFrameId]) ||
    (rootId ? mergedNodes[rootId] : undefined)

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}
      >
        <div className="rabit-algo-row" style={{ fontSize: "0.74rem" }}>
          <span className="rabit-recursion-legend-pill" data-status="active">
            Active
          </span>
          <span className="rabit-recursion-legend-pill" data-status="waiting">
            Waiting
          </span>
          <span className="rabit-recursion-legend-pill" data-status="merging">
            Merging
          </span>
          <span className="rabit-recursion-legend-pill" data-status="completed">
            Sorted
          </span>
          <span className="rabit-recursion-legend-pill" data-status="pending">
            Pending
          </span>
        </div>

        <div className="rabit-algo-row">
          <Button
            size="sm"
            variant={disclosure === "progressive" ? "primary" : "outline"}
            onClick={() => setDisclosure("progressive")}
          >
            Progressive calls
          </Button>
          <Button
            size="sm"
            variant={disclosure === "structural" ? "primary" : "outline"}
            onClick={() => setDisclosure("structural")}
          >
            Structural overview
          </Button>
        </div>
      </div>

      {state.activeRangeBounds && state.activeMidpoint !== null && (
        <div
          data-testid="merge-midpoint-banner"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.65rem",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "0.76rem",
            padding: "0.3rem 0.65rem",
            borderRadius: "8px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>
            Range <strong>[{state.activeRangeBounds[0]}, {state.activeRangeBounds[1]})</strong>
          </span>
          <span>·</span>
          <span>
            mid = <strong>{state.activeMidpoint}</strong>
          </span>
          <span>·</span>
          <span style={{ color: "var(--text-secondary)" }}>
            Left [{state.activeRangeBounds[0]}, {state.activeMidpoint}) | Right [{state.activeMidpoint}, {state.activeRangeBounds[1]})
          </span>
        </div>
      )}

      <div style={{ width: "100%", overflowX: "auto" }}>
        <svg
          viewBox={`0 0 ${layout.viewWidth} ${layout.viewHeight}`}
          role="img"
          aria-label={`Merge Sort recursion tree with ${layout.nodes.length} visible call node(s)`}
          style={{
            width: "100%",
            minWidth: Math.min(640, layout.viewWidth),
            height: "auto",
            maxHeight: "420px",
            display: "block",
          }}
        >
          {layout.edges.map((edge) => {
            const targetNode = mergedNodes[edge.toId]
            const activePath =
              targetNode?.status === "active" || targetNode?.status === "merging"
            const completedPath = targetNode?.status === "completed"
            return (
              <line
                key={`${edge.fromId}->${edge.toId}`}
                x1={edge.fromX}
                y1={edge.fromY}
                x2={edge.toX}
                y2={edge.toY}
                stroke={
                  activePath
                    ? "var(--viz-state-key, #8b5cf6)"
                    : completedPath
                      ? "var(--viz-state-done, #22c55e)"
                      : "var(--border-strong, #52525b)"
                }
                strokeWidth={activePath ? 2.25 : 1.4}
                strokeDasharray={targetNode?.status === "pending" ? "4 3" : undefined}
              />
            )
          })}

          {layout.nodes.map((node) => {
            const isSelected = inspectedNode?.id === node.id
            const stroke =
              node.status === "active" || node.status === "selecting-pivot"
                ? "var(--viz-state-key, #8b5cf6)"
                : node.status === "merging" || node.status === "partitioning"
                  ? "var(--viz-state-shift, #f59e0b)"
                  : node.status === "pivot-finalized"
                    ? "var(--viz-state-active, #3b82f6)"
                    : node.status === "completed"
                      ? "var(--viz-state-done, #22c55e)"
                      : "var(--border-strong, #52525b)"
            const fill =
              node.status === "active" || node.status === "selecting-pivot"
                ? "color-mix(in srgb, var(--viz-state-key, #8b5cf6) 15%, var(--surface-elevated, #202024))"
                : node.status === "merging" || node.status === "partitioning"
                  ? "color-mix(in srgb, var(--viz-state-shift, #f59e0b) 15%, var(--surface-elevated, #202024))"
                  : node.status === "pivot-finalized"
                    ? "color-mix(in srgb, var(--viz-state-active, #3b82f6) 14%, var(--surface-elevated, #202024))"
                    : node.status === "completed"
                      ? "color-mix(in srgb, var(--viz-state-done, #22c55e) 12%, var(--surface-elevated, #202024))"
                      : "var(--surface-elevated, #202024)"

            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`${fnName}(${node.lo}, ${node.hi}) depth ${node.depth}, status ${STATUS_LABELS[node.status]}`}
                onClick={() => setSelectedNodeId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    setSelectedNodeId(node.id)
                  }
                }}
                style={{ cursor: "pointer" }}
                transform={`translate(${node.x}, ${node.y})`}
                data-testid={`recursion-node-${node.depth}-${node.lo}-${node.hi}`}
                data-status={node.status}
              >
                <rect
                  x={-node.nodeWidth / 2}
                  y={-24}
                  width={node.nodeWidth}
                  height={48}
                  rx={8}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || node.status === "active" ? 2.25 : 1.3}
                  strokeDasharray={node.status === "pending" ? "4 3" : undefined}
                />
                <text
                  x={0}
                  y={-7}
                  textAnchor="middle"
                  fontSize={9.5}
                  fontWeight={700}
                  fill="var(--foreground)"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  [{node.lo}, {node.hi}) · {STATUS_LABELS[node.status]}
                </text>
                <text
                  x={0}
                  y={11}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="var(--text-secondary)"
                  style={{ fontFamily: "var(--studio-font-code, monospace)" }}
                >
                  {formatNodeValues(node.values, node.lo, node.hi)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {inspectedNode && (
        <div
          data-testid="recursion-node-inspector"
          style={{
            padding: "0.45rem 0.7rem",
            borderRadius: "8px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            fontSize: "0.76rem",
            display: "flex",
            flexWrap: "wrap",
            gap: "0.55rem 0.9rem",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>
            <strong>{fnName}({inspectedNode.lo}, {inspectedNode.hi})</strong>
          </span>
          <span>Range: [{inspectedNode.lo}, {inspectedNode.hi})</span>
          <span>Depth: {inspectedNode.depth}</span>
          <span>Status: {STATUS_LABELS[inspectedNode.status]}</span>
          {inspectedNode.pivotValue !== undefined && inspectedNode.pivotValue !== null ? (
            <span>
              Pivot: {inspectedNode.pivotValue}
              {inspectedNode.finalizedPivotIndex !== undefined &&
              inspectedNode.finalizedPivotIndex !== null
                ? ` -> [${inspectedNode.finalizedPivotIndex}]`
                : ""}
            </span>
          ) : (
            inspectedNode.mid !== null && <span>Midpoint: {inspectedNode.mid}</span>
          )}
          {inspectedNode.balanceScore !== undefined &&
            inspectedNode.balanceScore !== null && (
              <span>Balance: {inspectedNode.balanceScore.toFixed(2)}</span>
            )}
          <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>
            Values: [{inspectedNode.values.join(", ")}]
          </span>
        </div>
      )}
    </div>
  )
}
