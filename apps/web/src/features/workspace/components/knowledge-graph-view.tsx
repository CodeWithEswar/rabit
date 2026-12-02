"use client"

import { Button, SelectField } from "@rabit/ui"
import type {
  NotebookRecord,
  PersonalGraphNode,
  PersonalKnowledgeGraph,
} from "@rabit/workspace"
import Link from "next/link"
import { useMemo, useState } from "react"
import { WorkspaceShell } from "./workspace-shell"

export function KnowledgeGraphView({
  graph,
  notebooks,
}: {
  graph: PersonalKnowledgeGraph
  notebooks: NotebookRecord[]
}) {
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [selectedNode, setSelectedNode] = useState<PersonalGraphNode | null>(
    null,
  )
  const [zoom, setZoom] = useState(1)

  const visibleNodes = useMemo(
    () =>
      graph.nodes.filter((n) => typeFilter === "all" || n.type === typeFilter),
    [graph.nodes, typeFilter],
  )

  const nodePositions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>()
    const count = Math.max(1, visibleNodes.length)
    const cx = 400
    const cy = 220
    const rx = 280
    const ry = 165
    visibleNodes.forEach((node, idx) => {
      const angle = (idx / count) * Math.PI * 2
      const ring = node.type === "notebook" || node.type === "collection" ? 0.55 : 1
      map.set(node.id, {
        x: Math.round(cx + Math.cos(angle) * rx * ring),
        y: Math.round(cy + Math.sin(angle) * ry * ring),
      })
    })
    return map
  }, [visibleNodes])

  const visibleEdges = useMemo(
    () =>
      graph.edges.filter(
        (e) => nodePositions.has(e.source) && nodePositions.has(e.target),
      ),
    [graph.edges, nodePositions],
  )

  return (
    <WorkspaceShell
      title="Knowledge graph"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Knowledge graph" },
      ]}
      notebooks={notebooks}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-hero">
            <div>
              <h1 className="rabit-ws-title">Personal knowledge graph</h1>
              <p className="rabit-ws-subtitle">
                {visibleNodes.length} nodes · {visibleEdges.length} links
                {graph.truncated ? " (capped at 120 nodes)" : ""}
              </p>
            </div>
            <div className="rabit-ws-pill-row">
              <SelectField
                label="Filter node types"
                value={typeFilter}
                onValueChange={setTypeFilter}
                options={[
                  { value: "all", label: "All node types" },
                  { value: "note", label: "Notes" },
                  { value: "article", label: "Articles" },
                  { value: "notebook", label: "Notebooks" },
                  { value: "collection", label: "Collections" },
                ]}
              />
              <Button
                variant="outline"
                onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
              >
                -
              </Button>
              <Button variant="outline" onClick={() => setZoom(1)}>
                Reset
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setZoom((z) => Math.min(2, z + 0.15))}
              >
                +
              </Button>
            </div>
          </div>
        </div>

        <div className="rabit-ws-two-col">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-graph-canvas">
              {visibleNodes.length === 0 ? (
                <div style={{ padding: "2rem" }}>
                  <p className="rabit-ws-subtitle">
                    Create notes with [[article:...]] or [[note:...]] links to
                    populate your knowledge graph.
                  </p>
                </div>
              ) : (
                <svg
                  viewBox="0 0 800 440"
                  width="100%"
                  height="100%"
                  role="img"
                  aria-label="Personal knowledge graph visualization"
                >
                  <g transform={`translate(400,220) scale(${zoom}) translate(-400,-220)`}>
                    {visibleEdges.map((edge) => {
                      const a = nodePositions.get(edge.source)
                      const b = nodePositions.get(edge.target)
                      if (!a || !b) return null
                      return (
                        <line
                          key={edge.id}
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke="currentColor"
                          strokeOpacity={0.22}
                          strokeWidth={1.25}
                        />
                      )
                    })}
                    {visibleNodes.map((node) => {
                      const pos = nodePositions.get(node.id)
                      if (!pos) return null
                      const active = selectedNode?.id === node.id
                      return (
                        <g
                          key={node.id}
                          transform={`translate(${pos.x},${pos.y})`}
                          onClick={() => setSelectedNode(node)}
                          style={{ cursor: "pointer" }}
                        >
                          <circle
                            r={active ? 10 : 7}
                            fill="currentColor"
                            fillOpacity={active ? 0.95 : 0.72}
                          />
                          <text
                            y={-12}
                            textAnchor="middle"
                            fill="currentColor"
                            fontSize={10}
                          >
                            {node.label.slice(0, 24)}
                          </text>
                        </g>
                      )
                    })}
                  </g>
                </svg>
              )}
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <h2 className="rabit-ws-section-title">
                {selectedNode ? selectedNode.label : "Accessible node directory"}
              </h2>
              {selectedNode ? (
                <>
                  <p className="rabit-ws-subtitle">
                    Type: {selectedNode.type} · Connections: {selectedNode.degree}
                  </p>
                  <Link href={selectedNode.href} className="rabit-ws-pill">
                    Open {selectedNode.type}
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedNode(null)}
                  >
                    Show all nodes
                  </Button>
                </>
              ) : (
                <div className="rabit-ws-list">
                  {visibleNodes.slice(0, 15).map((node) => (
                    <Link
                      key={node.id}
                      href={node.href}
                      className="rabit-ws-row-card"
                    >
                      <div className="rabit-ws-row-meta">
                        <strong>{node.label}</strong>
                        <small>
                          {node.type} · {node.degree} link(s)
                        </small>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  )
}
