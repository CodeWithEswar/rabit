"use client"

import {
  computeIllustrativeLinkedListMemory,
  formatSimulatedAddress,
  linkedListSupportsPrev,
  type LinkedListNode,
  type LinkedListState,
  type NodeId,
} from "@rabit/algorithm-engine"
import { Badge, Button, InlineMessage, InsetPanel } from "@rabit/ui"
import { useMemo, useState } from "react"

export function LinkedListMemoryView({
  list,
  orderedNodeIds,
  currentNodeId,
  selectedNodeId,
  visitedNodeIds,
  onSelectNode,
}: {
  list: LinkedListState
  orderedNodeIds: readonly NodeId[]
  currentNodeId: NodeId | null
  selectedNodeId: NodeId | null
  visitedNodeIds: readonly NodeId[]
  onSelectNode: (nodeId: NodeId) => void
}) {
  const [notation, setNotation] = useState<"hex" | "decimal">("hex")
  const [refBytes, setRefBytes] = useState<4 | 8>(8)

  const model = useMemo(
    () =>
      computeIllustrativeLinkedListMemory(list.kind, list.size, {
        valueBytes: 4,
        referenceBytes: refBytes,
        alignmentBytes: refBytes,
      }),
    [list.kind, list.size, refBytes],
  )

  const sortedNodes = useMemo(() => {
    const entries: LinkedListNode[] = Object.values(list.nodes)
    return entries.sort((a, b) => a.simulatedAddress - b.simulatedAddress)
  }, [list.nodes])

  const addressSpanBytes = useMemo(() => {
    if (sortedNodes.length <= 1) return model.totalNodeStorageBytes
    const first = sortedNodes[0]!.simulatedAddress
    const last = sortedNodes[sortedNodes.length - 1]!.simulatedAddress
    return last - first + model.bytesPerNode
  }, [model.bytesPerNode, model.totalNodeStorageBytes, sortedNodes])

  const supportsPrev = linkedListSupportsPrev(list.kind)

  return (
    <div className="rabit-ll-memory-panel" data-testid="ll-memory-inspector">
      <div className="rabit-ll-memory-toolbar">
        <div className="rabit-ll-memory-stats">
          <Badge tone="note">Nodes: {list.size}</Badge>
          <Badge tone="note">Per node: {model.bytesPerNode} B</Badge>
          <Badge tone="note">Allocated storage: {model.totalNodeStorageBytes} B</Badge>
          <Badge tone="note">Traversal workspace: Θ(1)</Badge>
        </div>
        <div className="rabit-ll-memory-controls">
          <div className="rabit-ll-seg" role="group" aria-label="Address notation">
            <Button
              size="xs"
              variant={notation === "hex" ? "primary" : "ghost"}
              onClick={() => setNotation("hex")}
            >
              Hex
            </Button>
            <Button
              size="xs"
              variant={notation === "decimal" ? "primary" : "ghost"}
              onClick={() => setNotation("decimal")}
            >
              Decimal
            </Button>
          </div>
          <div className="rabit-ll-seg" role="group" aria-label="Reference field width">
            <Button
              size="xs"
              variant={refBytes === 4 ? "primary" : "ghost"}
              onClick={() => setRefBytes(4)}
            >
              4B ref
            </Button>
            <Button
              size="xs"
              variant={refBytes === 8 ? "primary" : "ghost"}
              onClick={() => setRefBytes(8)}
            >
              8B ref
            </Button>
          </div>
        </div>
      </div>

      <InsetPanel>
        <div className="rabit-ll-memory-formula">
          <strong>Illustrative node layout:</strong> {model.formula}
          {sortedNodes.length > 1 && (
            <span className="rabit-ll-memory-span">
              Address span: {addressSpanBytes} B (gaps between noncontiguous blocks do not count as allocated list storage)
            </span>
          )}
        </div>
      </InsetPanel>

      {sortedNodes.length === 0 ? (
        <InlineMessage variant="note">
          Empty linked list (`head = null`, `tail = null`): 0 allocated nodes, 0 B node storage.
        </InlineMessage>
      ) : (
        <div className="rabit-ll-memory-slots">
          {sortedNodes.map((node, index) => {
            const prevAddrNode = index > 0 ? sortedNodes[index - 1]! : null
            const gapBytes = prevAddrNode
              ? Math.max(
                  0,
                  node.simulatedAddress -
                    (prevAddrNode.simulatedAddress + model.bytesPerNode),
                )
              : 0
            const logicalIdx = orderedNodeIds.indexOf(node.id)
            const isCurrent = currentNodeId === node.id
            const isVisited = visitedNodeIds.includes(node.id)
            const isSelected = selectedNodeId === node.id

            return (
              <div key={node.id} className="rabit-ll-memory-entry-group">
                {gapBytes > 0 && (
                  <div
                    className="rabit-ll-memory-gap"
                    title="Unallocated address space gap between nodes"
                  >
                    <span>+{gapBytes} B address gap (not list storage)</span>
                  </div>
                )}
                <button
                  type="button"
                  className="rabit-ll-memory-row"
                  data-testid={`ll-mem-node-${node.id}`}
                  data-current={isCurrent ? "true" : undefined}
                  data-selected={isSelected ? "true" : undefined}
                  data-visited={isVisited ? "true" : undefined}
                  onClick={() => onSelectNode(node.id)}
                >
                  <code className="rabit-ll-memory-addr">
                    {formatSimulatedAddress(node.simulatedAddress, notation)}
                  </code>
                  <span className="rabit-ll-memory-id">{node.id}</span>
                  <span className="rabit-ll-memory-val">val: {node.value}</span>
                  <code className="rabit-ll-memory-refs">
                    {supportsPrev ? `prev:${node.prev ?? "null"} · ` : ""}
                    next:{node.next ?? "null"}
                  </code>
                  <span className="rabit-ll-memory-tags">
                    {list.head === node.id && <Badge tone="note">HEAD</Badge>}
                    {list.tail === node.id && <Badge tone="note">TAIL</Badge>}
                    {logicalIdx >= 0 && (
                      <span className="rabit-ll-memory-order">step #{logicalIdx}</span>
                    )}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      )}

      <p className="rabit-ll-memory-disclaimer">{model.disclaimer}</p>
    </div>
  )
}
