"use client"

import {
  formatSimulatedAddress,
  linkedListSupportsPrev,
  type LinkedListActiveReference,
  type LinkedListKind,
  type LinkedListNode,
  type LinkedListNodeVisualStatus,
  type LinkedListPointerState,
  type NodeId,
  type NodeProvenance,
} from "@rabit/algorithm-engine"
import { LinkedListPointerStack } from "./linked-list-pointer-badge"

export interface LinkedListNodeDisplayOptions {
  showNodeIds: boolean
  showValues: boolean
  showSimulatedAddresses: boolean
  showNextReferences: boolean
  showPrevReferences: boolean
  showVisitedNodes: boolean
  showTraversalOrder: boolean
  showSlowPointer?: boolean
  showFastPointer?: boolean
  showMeetingNode?: boolean
  showCycleEntry?: boolean
  showProvenance?: boolean
}

export function resolveNodeVisualStatus(options: {
  nodeId: NodeId
  currentNodeId: NodeId | null
  slowNodeId?: NodeId | null
  fastNodeId?: NodeId | null
  meetingNodeId?: NodeId | null
  entryNodeId?: NodeId | null
  closingNodeId?: NodeId | null
  middleNodeId?: NodeId | null
  intersectionNodeId?: NodeId | null
  provenance?: NodeProvenance
  visitedMapNodeIds?: readonly NodeId[]
  visitedSetIds?: readonly NodeId[]
  visitedNodeIds: readonly NodeId[]
  matchedNodeIds: readonly NodeId[]
  reversedNodeIds?: readonly NodeId[]
  allocatedNodeIds?: readonly NodeId[]
  detachedNodeIds?: readonly NodeId[]
  activeReference: LinkedListActiveReference | null
  unreachableNodeIds: readonly NodeId[]
  errorNodeIds: readonly NodeId[]
  showVisitedNodes: boolean
  showSlowPointer?: boolean
  showFastPointer?: boolean
  showMeetingNode?: boolean
  showCycleEntry?: boolean
}): LinkedListNodeVisualStatus {
  if (options.errorNodeIds.includes(options.nodeId)) return "error"
  if (options.unreachableNodeIds.includes(options.nodeId)) return "unreachable"
  if (options.detachedNodeIds?.includes(options.nodeId)) return "detached"
  if (options.allocatedNodeIds?.includes(options.nodeId)) return "allocated"
  if (options.intersectionNodeId === options.nodeId) return "intersection"
  if (options.middleNodeId === options.nodeId) return "middle"
  if (options.showCycleEntry !== false && options.entryNodeId === options.nodeId) {
    return "cycle-entry"
  }
  if (options.showMeetingNode !== false && options.meetingNodeId === options.nodeId) {
    return "meeting"
  }
  if (options.closingNodeId === options.nodeId) return "cycle-closing"
  if (options.matchedNodeIds.includes(options.nodeId)) {
    if (options.provenance === "A") return "selected-a"
    if (options.provenance === "B") return "selected-b"
    return "matched"
  }
  if (options.activeReference?.fromNodeId === options.nodeId) {
    return "reading-ref"
  }
  if (options.showFastPointer !== false && options.fastNodeId === options.nodeId) {
    return "fast"
  }
  if (options.showSlowPointer !== false && options.slowNodeId === options.nodeId) {
    return "slow"
  }
  if (options.currentNodeId === options.nodeId) return "current"
  if (options.reversedNodeIds?.includes(options.nodeId)) return "reversed"
  if (options.visitedMapNodeIds?.includes(options.nodeId) || options.visitedSetIds?.includes(options.nodeId)) {
    return "visited-map"
  }
  if (options.provenance === "SHARED") return "shared"
  if (options.showVisitedNodes && options.visitedNodeIds.includes(options.nodeId)) {
    return "visited"
  }
  return "default"
}

const STATUS_BADGE_LABELS: Record<LinkedListNodeVisualStatus, string | null> = {
  default: null,
  current: "CURRENT",
  visited: "VISITED",
  "reading-ref": "REF READ",
  matched: "MATCH",
  allocated: "ALLOCATED",
  detached: "DETACHED",
  released: "RELEASED",
  reversed: "REVERSED",
  unreachable: "UNREACHABLE",
  error: "ERROR",
  slow: "SLOW",
  fast: "FAST",
  meeting: "MEETING",
  "cycle-entry": "CYCLE ENTRY",
  "cycle-closing": "CLOSING",
  middle: "MIDDLE",
  "visited-map": "MAPPED",
  "selected-a": "FROM A",
  "selected-b": "FROM B",
  shared: "SHARED",
  intersection: "INTERSECT",
}

export function LinkedListNodeView({
  node,
  kind,
  status,
  provenance,
  visitOrder,
  selected,
  pointers,
  options,
  addressNotation = "hex",
  onSelect,
}: {
  node: LinkedListNode
  kind: LinkedListKind
  status: LinkedListNodeVisualStatus
  provenance?: NodeProvenance
  visitOrder?: number
  selected: boolean
  pointers: readonly LinkedListPointerState[]
  options: LinkedListNodeDisplayOptions
  addressNotation?: "hex" | "decimal"
  onSelect: (nodeId: NodeId) => void
}) {
  const supportsPrev = linkedListSupportsPrev(kind)
  const showPrevCompartment = supportsPrev && options.showPrevReferences
  const showNextCompartment = options.showNextReferences
  const statusText = STATUS_BADGE_LABELS[status]

  const accessibleParts = [
    `Node ${node.id}`,
    options.showValues ? `value ${node.value}` : null,
    options.showSimulatedAddresses
      ? `simulated address ${formatSimulatedAddress(node.simulatedAddress, addressNotation)}`
      : null,
    showPrevCompartment ? `prev ${node.prev ?? "null"}` : null,
    showNextCompartment ? `next ${node.next ?? "null"}` : null,
    statusText ? `state ${statusText.toLowerCase()}` : null,
    visitOrder !== undefined ? `visit order ${visitOrder}` : null,
    pointers.length > 0
      ? `pointers ${pointers.map((p) => p.name).join(" ")}`
      : null,
  ].filter(Boolean)

  return (
    <div className="rabit-ll-node-slot" data-node-id={node.id}>
      <LinkedListPointerStack nodeId={node.id} pointers={pointers} />
      <button
        type="button"
        className="rabit-ll-node-card"
        data-testid={`ll-node-${node.id}`}
        data-status={status}
        data-selected={selected ? "true" : undefined}
        data-kind={kind}
        aria-pressed={selected}
        aria-label={accessibleParts.join(", ")}
        onClick={() => onSelect(node.id)}
      >
        <div className="rabit-ll-node-head">
          {options.showNodeIds ? (
            <span className="rabit-ll-node-id">{node.id}</span>
          ) : (
            <span className="rabit-ll-node-id rabit-ll-node-id--muted">Node</span>
          )}
          <div className="rabit-ll-node-badges">
            {options.showProvenance !== false && provenance && (
              <span
                className="rabit-ll-provenance-pill"
                data-provenance={provenance}
                title={`Origin: ${provenance}`}
              >
                {provenance}
              </span>
            )}
            {options.showTraversalOrder && visitOrder !== undefined && (
              <span
                className="rabit-ll-visit-order"
                title={`Visit order index ${visitOrder}`}
              >
                #{visitOrder}
              </span>
            )}
            {statusText && (
              <span className="rabit-ll-status-pill" data-status={status}>
                {statusText}
              </span>
            )}
          </div>
        </div>

        <div
          className="rabit-ll-node-compartments"
          data-has-prev={showPrevCompartment ? "true" : undefined}
          data-has-next={showNextCompartment ? "true" : undefined}
        >
          {showPrevCompartment && (
            <div className="rabit-ll-field rabit-ll-field--prev">
              <span className="rabit-ll-field-label">prev</span>
              <code className="rabit-ll-field-ref">
                {node.prev ?? "null"}
              </code>
            </div>
          )}

          <div className="rabit-ll-field rabit-ll-field--value">
            <span className="rabit-ll-field-label">value</span>
            <strong className="rabit-ll-field-val">
              {options.showValues ? node.value : "•"}
            </strong>
          </div>

          {showNextCompartment && (
            <div className="rabit-ll-field rabit-ll-field--next">
              <span className="rabit-ll-field-label">next</span>
              <code className="rabit-ll-field-ref">
                {node.next ?? "null"}
              </code>
            </div>
          )}
        </div>

        {options.showSimulatedAddresses && (
          <div
            className="rabit-ll-node-addr"
            data-testid={`ll-addr-${node.id}`}
            title="Simulated noncontiguous educational heap address"
          >
            <span>addr</span>
            <code>
              {formatSimulatedAddress(node.simulatedAddress, addressNotation)}
            </code>
          </div>
        )}
      </button>
    </div>
  )
}
