"use client"

import {
  formatSimulatedAddress,
  linkedListSupportsPrev,
  type LinkedListVisualizationState,
  type NodeId,
} from "@rabit/algorithm-engine"
import { Badge, Button, InsetPanel } from "@rabit/ui"
import { sortLinkedListPointers } from "./linked-list-pointer-badge"

export function LinkedListNodeInspector({
  llState,
  selectedNodeId,
  onSelectNode,
}: {
  llState: LinkedListVisualizationState
  selectedNodeId: NodeId | null
  onSelectNode: (nodeId: NodeId | null) => void
}) {
  const { list } = llState
  const targetId = selectedNodeId ?? llState.currentNodeId ?? list.head
  const node = targetId ? (list.nodes[targetId] ?? llState.multiList?.nodes[targetId]) : undefined

  if (!node) {
    return (
      <InsetPanel>
        <div
          className="rabit-ll-inspector-empty"
          data-testid="ll-node-inspector"
        >
          <span>No node selected (empty list or pointer at null).</span>
        </div>
      </InsetPanel>
    )
  }

  const supportsPrev = linkedListSupportsPrev(list.kind)
  const isHead = list.head === node.id
  const isTail = list.tail === node.id
  const isVisited = llState.visitedNodeIds.includes(node.id)
  const visitOrder = llState.visitedOrderByNodeId[node.id]
  const boundPointers = sortLinkedListPointers(
    Object.values(llState.pointers).filter((p) => p.targetNodeId === node.id),
  )

  return (
    <InsetPanel>
      <div className="rabit-ll-inspector" data-testid="ll-node-inspector">
        <div className="rabit-ll-inspector-header">
          <div className="rabit-ll-inspector-title">
            <strong>Node {node.id}</strong>
            {selectedNodeId && (
              <Badge tone="note">Pinned</Badge>
            )}
            {boundPointers.map((ptr) => (
              <Badge key={ptr.name} tone={ptr.role === "current" ? "success" : "note"}>
                {ptr.name}
              </Badge>
            ))}
          </div>
          {selectedNodeId && (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => onSelectNode(null)}
            >
              Follow current
            </Button>
          )}
        </div>

        <dl className="rabit-ll-inspector-grid">
          <div>
            <dt>Node identity</dt>
            <dd>
              <code>{node.id}</code>
            </dd>
          </div>
          <div>
            <dt>Value</dt>
            <dd>
              <strong>{node.value}</strong>
            </dd>
          </div>
          <div>
            <dt>Simulated address</dt>
            <dd>
              <code>{formatSimulatedAddress(node.simulatedAddress, "hex")}</code>{" "}
              <span className="rabit-ll-inspector-muted">
                ({node.simulatedAddress})
              </span>
            </dd>
          </div>
          <div>
            <dt>Next reference</dt>
            <dd>
              {node.next ? (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => onSelectNode(node.next)}
                >
                  Inspect {node.next}
                </Button>
              ) : (
                <code>null</code>
              )}
            </dd>
          </div>
          {supportsPrev && (
            <div>
              <dt>Previous reference</dt>
              <dd>
                {node.prev ? (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => onSelectNode(node.prev ?? null)}
                  >
                    Inspect {node.prev}
                  </Button>
                ) : (
                  <code>null</code>
                )}
              </dd>
            </div>
          )}
          <div>
            <dt>Head / Tail role</dt>
            <dd>
              {isHead && isTail
                ? "Head & Tail (singleton)"
                : isHead
                  ? "Head"
                  : isTail
                    ? "Tail"
                    : "Interior node"}
            </dd>
          </div>
          <div>
            <dt>Visited status</dt>
            <dd>
              {isVisited
                ? `Visited (order #${visitOrder ?? 0})`
                : llState.currentNodeId === node.id
                  ? "Active cursor"
                  : "Unvisited"}
            </dd>
          </div>
        </dl>
      </div>
    </InsetPanel>
  )
}
