"use client"

import { Button, Card, CardContent, CardHeader, Cluster, Stack, Text } from "@rabit/ui"
import { useState } from "react"

export interface StaticTreeNode {
  id: string
  label: string
  sublabel?: string
  active?: boolean
  children?: readonly StaticTreeNode[]
}

interface PositionedNode {
  node: StaticTreeNode
  x: number
  y: number
  parentX?: number
  parentY?: number
}

function layoutTree(node: StaticTreeNode, depth = 0, xMin = 40, xMax = 680): PositionedNode[] {
  const x = (xMin + xMax) / 2
  const y = 38 + depth * 74
  const items: PositionedNode[] = [{ node, x, y }]
  const children = node.children ?? []
  if (children.length > 0) {
    const span = (xMax - xMin) / children.length
    children.forEach((child, idx) => {
      const childLayout = layoutTree(child, depth + 1, xMin + idx * span, xMin + (idx + 1) * span)
      if (childLayout[0]) {
        childLayout[0].parentX = x
        childLayout[0].parentY = y
      }
      items.push(...childLayout)
    })
  }
  return items
}

export function AlgorithmTree({
  title,
  root,
}: {
  title: string
  root: StaticTreeNode
}) {
  const [zoom, setZoom] = useState(1)
  const nodes = layoutTree(root)
  const maxY = Math.max(...nodes.map((n) => n.y)) + 48

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>{title}</strong>
          <Cluster gap={8}>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
            >
              -
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setZoom(1)}>
              Fit ({Math.round(zoom * 100)}%)
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            >
              +
            </Button>
          </Cluster>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={8}>
          <div style={{ overflowX: "auto" }}>
            <svg
              role="img"
              aria-label={`${title} tree diagram`}
              viewBox={`0 0 720 ${maxY}`}
              style={{
                width: `${zoom * 100}%`,
                minWidth: 460,
                height: "auto",
                display: "block",
              }}
            >
              {nodes.map((item) =>
                item.parentX !== undefined && item.parentY !== undefined ? (
                  <line
                    key={`edge-${item.node.id}`}
                    x1={item.parentX}
                    y1={item.parentY + 18}
                    x2={item.x}
                    y2={item.y - 18}
                    stroke="var(--border-strong, #52525b)"
                    strokeWidth={1.5}
                  />
                ) : null,
              )}
              {nodes.map((item) => (
                <g key={item.node.id}>
                  <rect
                    x={item.x - 64}
                    y={item.y - 18}
                    width={128}
                    height={36}
                    rx={8}
                    fill={
                      item.node.active
                        ? "color-mix(in srgb, #3b82f6 18%, var(--surface))"
                        : "var(--surface)"
                    }
                    stroke={
                      item.node.active
                        ? "var(--viz-state-active, #3b82f6)"
                        : "var(--border-strong)"
                    }
                    strokeWidth={item.node.active ? 2 : 1.2}
                  />
                  <text
                    x={item.x}
                    y={item.y + (item.node.sublabel ? -1 : 4)}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="600"
                    fill="var(--foreground)"
                  >
                    {item.node.label}
                  </text>
                  {item.node.sublabel && (
                    <text
                      x={item.x}
                      y={item.y + 12}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--text-secondary)"
                    >
                      {item.node.sublabel}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>
          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Root node: <strong>{root.label}</strong> ({nodes.length} tree nodes rendered).
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
