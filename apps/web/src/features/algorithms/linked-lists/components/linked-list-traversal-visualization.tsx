"use client"

import {
  computeIllustrativeLinkedListMemory,
  INTERSECTION_INVARIANTS,
  INTERSECTION_KNOWLEDGE_CHECKS,
  LINKED_LIST_KINDS,
  LINKED_LIST_TRAVERSAL_DIRECTIONS,
  LINKED_LIST_TRAVERSAL_INVARIANTS,
  LINKED_LIST_TRAVERSAL_KNOWLEDGE_CHECKS,
  LINKED_LIST_TRAVERSAL_OPERATIONS,
  MERGE_SORTED_INVARIANTS,
  MERGE_SORTED_KNOWLEDGE_CHECKS,
  REMOVE_NTH_INVARIANTS,
  REMOVE_NTH_KNOWLEDGE_CHECKS,
  type LinkedListKind,
  type LinkedListVisualizationState,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { LinkedListCanvas } from "./linked-list-canvas"
import type { LinkedListLayoutMode } from "./linked-list-edge-layer"
import { LinkedListMemoryView } from "./linked-list-memory-view"
import { LinkedListMathematicalPanel } from "./linked-list-pointer-math-panel"

function formatAccumulatorText(ll: LinkedListVisualizationState): string {
  const acc = ll.accumulator
  switch (acc.operation) {
    case "visit":
      return `[${acc.visitedValues.join(", ")}]`
    case "bounded":
      return `${acc.visitedValues.length} / k=${acc.limit} [${acc.visitedValues.join(", ")}]`
    case "sum":
      return `sum = ${acc.sum}`
    case "count":
      return `count = ${acc.count}`
    case "min":
      return acc.minimum === null
        ? "min = null"
        : `min = ${acc.minimum} (${acc.minimumNodeId})`
    case "max":
      return acc.maximum === null
        ? "max = null"
        : `max = ${acc.maximum} (${acc.maximumNodeId})`
    case "average":
      return acc.average !== null
        ? `${Number.isInteger(acc.average) ? acc.average : acc.average.toFixed(2)} (${acc.sum}/${acc.count})`
        : acc.count > 0
          ? `${acc.sum} / ${acc.count}`
          : "avg = null"
    case "frequency":
      return `${acc.frequency} (${acc.matchingNodeIds.join(", ") || "none"})`
    case "first-occurrence":
      return acc.match
        ? `${acc.match.nodeId} (#${acc.match.visitIndex})`
        : ll.result
          ? "null"
          : `target ${acc.target}`
  }
}

export function LinkedListTraversalVisualization({
  state,
  algorithmId,
  rendererMode,
  onSelectTargetNodeId,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  algorithmId?: string
  rendererMode?: "linked-list" | "memory"
  onSelectTargetNodeId?: (nodeId: string | null) => void
  onSeekStep?: (stepIndex: number) => void
}) {
  const ll = state.linkedListState
  const effectiveAlgoId =
    algorithmId ??
    (ll?.algorithmKind === "insertion"
      ? "linked-list-insertion"
      : ll?.algorithmKind === "deletion"
        ? "linked-list-deletion"
        : ll?.algorithmKind === "reversal"
          ? "linked-list-reversal"
          : ll?.algorithmKind === "find-middle-node"
            ? "find-middle-node"
            : ll?.algorithmKind === "cycle-detection"
              ? "cycle-detection"
              : ll?.algorithmKind === "cycle-removal"
                ? "cycle-removal"
                : ll?.algorithmKind === "merge-sorted-linked-lists"
                  ? "merge-sorted-linked-lists"
                  : ll?.algorithmKind === "remove-nth-node-from-end"
                    ? "remove-nth-node-from-end"
                    : ll?.algorithmKind === "intersection-of-linked-lists"
                      ? "intersection-of-linked-lists"
                      : "linked-list-traversal")
  const opts = useResolvedVisualizationOptions(effectiveAlgoId)
  const mutationSummaryText = useMemo(() => {
    if (!ll) return ""
    if (!ll.result) return ll.phaseLabel ?? String(ll.operation)
    if ("operationKind" in ll.result) {
      if (ll.result.operationKind === "insertion") {
        return ll.result.insertedNode
          ? `Inserted ${ll.result.insertedNode.id} (${ll.result.insertedNode.value}) @ #${ll.result.insertedAtPosition}`
          : ll.result.failureReason ?? "Rejected"
      }
      if (ll.result.operationKind === "deletion") {
        return ll.result.removedCount > 0
          ? `Removed ${ll.result.removedCount}: ${ll.result.removedNodes.map((n) => n.id).join(", ")}`
          : ll.result.failureReason ?? "Unchanged"
      }
      if (ll.result.operationKind === "reversal") {
        return `Reversed ${ll.result.reversedCount} node(s) -> [${ll.result.finalValues.join(", ")}]`
      }
      if (ll.result.operationKind === "find-middle-node") {
        return ll.result.middle
          ? `Middle ${ll.result.middle.nodeId} (${ll.result.middle.value}) @ #${ll.result.middle.index}`
          : ll.result.failureReason ?? "null"
      }
      if (ll.result.operationKind === "cycle-detection") {
        return ll.result.hasCycle
          ? `Cycle @ ${ll.result.entryNodeId ?? ll.result.meetingNodeId ?? "?"} (μ=${ll.result.prefixLength ?? "?"}, λ=${ll.result.cycleLength ?? "?"})`
          : "No cycle (linear)"
      }
      if (ll.result.operationKind === "cycle-removal") {
        return ll.result.status === "rejected"
          ? ll.result.failureReason ?? "Rejected"
          : ll.result.removed
            ? `Cleared ${ll.result.removedEdgeFrom}.next = null`
            : "Already linear (0 writes)"
      }
      if (ll.result.operationKind === "merge-sorted-linked-lists") {
        return ll.result.status === "rejected"
          ? ll.result.failureReason
          : `[${ll.result.finalValues.join(", ")}] (${ll.result.reusedNodeCount} reused, ${ll.result.allocatedNodeCount} alloc)`
      }
      if (ll.result.operationKind === "remove-nth-node-from-end") {
        return ll.result.status === "rejected"
          ? ll.result.failureReason
          : `Removed ${ll.result.removedNodeId} (${ll.result.removedValue}) -> [${ll.result.finalValues.join(", ")}]`
      }
      if (ll.result.operationKind === "intersection-of-linked-lists") {
        return ll.result.status === "rejected"
          ? ll.result.failureReason ?? "Rejected"
          : ll.result.intersects
            ? `Shared node ${ll.result.nodeId} (${ll.result.value})`
            : "Disjoint lists (null)"
      }
    }
    return formatAccumulatorText(ll)
  }, [ll])

  if (!ll) return null

  const forcedLayout: LinkedListLayoutMode | undefined =
    rendererMode === "memory" ? "memory" : undefined

  const opMeta = LINKED_LIST_TRAVERSAL_OPERATIONS.find((o) => o.id === ll.operation)
  const dirMeta = LINKED_LIST_TRAVERSAL_DIRECTIONS.find(
    (d) => d.id === ll.direction,
  )

  const isPointerAnalysis =
    ll.algorithmKind === "find-middle-node" ||
    ll.algorithmKind === "cycle-detection" ||
    ll.algorithmKind === "cycle-removal"
  const isMultiAlgorithm =
    ll.algorithmKind === "merge-sorted-linked-lists" ||
    ll.algorithmKind === "remove-nth-node-from-end" ||
    ll.algorithmKind === "intersection-of-linked-lists"
  const isMutation =
    ll.algorithmKind !== "traversal" && !isPointerAnalysis && !isMultiAlgorithm

  return (
    <div
      className="rabit-ll-visualization"
      data-testid={
        isMultiAlgorithm || isPointerAnalysis || isMutation
          ? `ll-${ll.algorithmKind}-visualization`
          : "linked-list-traversal-visualization"
      }
    >
      {isMultiAlgorithm ? (
        <div className="rabit-ll-kpi-strip">
          {ll.algorithmKind === "merge-sorted-linked-lists" ? (
            <>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Comparisons / Reads</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-comparisons">
                  {state.metrics.comparisons} cmp · {state.metrics.nextReferenceReads} reads
                </strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Link writes</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-ref-writes">
                  {state.metrics.nextReferenceWrites}
                </strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Allocations</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-alloc-release">
                  {state.metrics.nodeAllocations}
                </strong>
              </div>
            </>
          ) : ll.algorithmKind === "remove-nth-node-from-end" ? (
            <>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Requested N</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-requested-n">
                  N = {ll.fixedGap?.requestedN ?? "?"}
                </strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Link reads</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-ref-reads">
                  {state.metrics.nextReferenceReads}
                </strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Writes / Releases</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-ref-writes">
                  {state.metrics.nextReferenceWrites}W · {state.metrics.nodeReleases}R
                </strong>
              </div>
            </>
          ) : (
            <>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Identity cmps</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-identity-cmps">
                  {state.metrics.identityComparisons}
                </strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Switches / Reads</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-switches">
                  {state.metrics.headSwitches} sw · {state.metrics.nextReferenceReads} reads
                </strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Intersection</span>
                <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-intersection">
                  {ll.intersectionNodeId ?? (ll.result ? "null" : "pending")}
                </strong>
              </div>
            </>
          )}
          <div className="rabit-ll-kpi-card rabit-ll-kpi-card--wide">
            <span className="rabit-ll-kpi-label">
              {ll.phaseLabel ?? String(ll.operation)}
            </span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-result">
              {mutationSummaryText}
            </strong>
          </div>
        </div>
      ) : isPointerAnalysis ? (
        <div className="rabit-ll-kpi-strip">
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">
              {ll.algorithmKind === "cycle-removal"
                ? "Link writes"
                : "Pointer moves"}
            </span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-pointer-moves">
              {ll.algorithmKind === "cycle-removal"
                ? state.metrics.nextReferenceWrites
                : `${state.metrics.slowPointerMoves}S / ${state.metrics.fastPointerMoves}F`}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">Link reads</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-ref-reads">
              {state.metrics.nextReferenceReads}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">
              {ll.algorithmKind === "find-middle-node"
                ? "Middle node"
                : ll.algorithmKind === "cycle-detection"
                  ? "Cycle entry"
                  : "Removed edge"}
            </span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-primary-node">
              {ll.algorithmKind === "find-middle-node"
                ? ll.middleNodeId ?? "pending"
                : ll.algorithmKind === "cycle-detection"
                  ? ll.entryNodeId ?? ll.meetingNodeId ?? "pending"
                  : ll.removedEdgeFromId
                    ? `${ll.removedEdgeFromId}.next → null`
                    : "none"}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card rabit-ll-kpi-card--wide">
            <span className="rabit-ll-kpi-label">
              {ll.phaseLabel ?? String(ll.operation)}
            </span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-result">
              {mutationSummaryText}
            </strong>
          </div>
        </div>
      ) : isMutation ? (
        <div className="rabit-ll-kpi-strip">
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">Size</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-size">
              {ll.list.size}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">Link writes</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-ref-writes">
              {state.metrics.referenceWrites}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">
              {ll.algorithmKind === "deletion"
                ? "Releases"
                : ll.algorithmKind === "reversal"
                  ? "Link reads"
                  : "Allocs"}
            </span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-alloc-release">
              {ll.algorithmKind === "deletion"
                ? state.metrics.nodeReleases
                : ll.algorithmKind === "reversal"
                  ? state.metrics.referenceReads
                  : state.metrics.nodeAllocations}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card rabit-ll-kpi-card--wide">
            <span className="rabit-ll-kpi-label">{String(ll.operation)}</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-result">
              {mutationSummaryText}
            </strong>
          </div>
        </div>
      ) : (
        <div className="rabit-ll-kpi-strip">
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">Visited</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-visited">
              {ll.visitedNodeIds.length}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">Link reads</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-ref-reads">
              {state.metrics.referenceReads}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card">
            <span className="rabit-ll-kpi-label">Current</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-current">
              {ll.currentNodeId ?? "null"}
            </strong>
          </div>
          <div className="rabit-ll-kpi-card rabit-ll-kpi-card--wide">
            <span className="rabit-ll-kpi-label">{opMeta?.label ?? "Output"}</span>
            <strong className="rabit-ll-kpi-value" data-testid="ll-kpi-result">
              {formatAccumulatorText(ll)}
            </strong>
          </div>
        </div>
      )}

      {forcedLayout === "memory" ? (
        <LinkedListMemoryView
          list={ll.list}
          orderedNodeIds={ll.orderedNodeIds}
          currentNodeId={ll.currentNodeId}
          selectedNodeId={ll.selectedNodeId ?? null}
          visitedNodeIds={ll.visitedNodeIds}
          onSelectNode={(id) => onSelectTargetNodeId?.(id)}
        />
      ) : (
        <LinkedListCanvas
          llState={ll}
          algorithmId={effectiveAlgoId}
          recursionFrames={state.recursionFrames}
          onSelectTargetNodeId={onSelectTargetNodeId}
          onSeekStep={onSeekStep}
        />
      )}

      {isPointerAnalysis && opts.showMathematicalPanel !== false && (
        <LinkedListMathematicalPanel state={state} />
      )}

      {ll.lastOperationDetails && (
        <InsetPanel>
          <div className="rabit-ll-op-banner" data-testid="ll-current-operation">
            <div className="rabit-ll-op-kicker">
              CURRENT OPERATION ·{" "}
              {isMutation ? String(ll.operation) : dirMeta?.label ?? ll.direction}
            </div>
            <strong>{ll.lastOperationDetails.label}</strong>
            <p>{ll.lastOperationDetails.detail}</p>
            {ll.lastOperationDetails.formula && (
              <code className="rabit-ll-op-formula">
                {ll.lastOperationDetails.formula}
              </code>
            )}
          </div>
        </InsetPanel>
      )}
    </div>
  )
}

export function LinkedListTraversalStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const ll = state.linkedListState
  if (!ll) return null
  const m = state.metrics

  return (
    <InsetPanel>
      <div
        className="rabit-ll-status-panel"
        data-testid="ll-traversal-status-panel"
      >
        <div className="rabit-ll-status-row">
          <Badge tone={ll.result ? "success" : "note"}>
            {ll.result ? "Completed" : "Ready / Traversing"}
          </Badge>
          <Badge tone="note">Nodes: {ll.list.size}</Badge>
          <Badge tone="note">Visits: {m.nodesVisited}</Badge>
          <Badge tone="note">Value reads: {m.valueReads}</Badge>
          <Badge tone="note">Ref reads: {m.referenceReads}</Badge>
          <Badge tone="note">Link writes: {m.referenceWrites}</Badge>
        </div>
        <div className="rabit-ll-status-summary">
          <strong>Result:</strong> {formatAccumulatorText(ll)}
        </div>
      </div>
    </InsetPanel>
  )
}

export function LinkedListMultiAlgorithmStatusPanel({
  state,
  canApplyResult,
  alreadyApplied,
  onApplyResult,
  onResetCommitted,
}: {
  state: UniversalVisualizationState
  canApplyResult?: boolean
  alreadyApplied?: boolean
  onApplyResult?: () => void
  onResetCommitted?: () => void
}) {
  const ll = state.linkedListState
  if (
    !ll ||
    (ll.algorithmKind !== "merge-sorted-linked-lists" &&
      ll.algorithmKind !== "remove-nth-node-from-end" &&
      ll.algorithmKind !== "intersection-of-linked-lists")
  ) {
    return null
  }

  const m = state.metrics
  const result = ll.result && "operationKind" in ll.result ? ll.result : null
  const isIntersection = ll.algorithmKind === "intersection-of-linked-lists"

  return (
    <InsetPanel>
      <div className="rabit-ll-status-panel" data-testid="ll-multi-status-panel">
        <div className="rabit-ll-stage-bar">
          <div className="rabit-ll-status-row">
            <Badge
              tone={
                result?.status === "rejected"
                  ? "danger"
                  : result
                    ? "success"
                    : "note"
              }
            >
              {result ? `Status: ${result.status}` : ll.phaseLabel ?? "Ready"}
            </Badge>
            <Badge tone="note">Reads: {m.nextReferenceReads}</Badge>
            <Badge tone="note">Writes: {m.nextReferenceWrites}</Badge>
            {m.valueComparisons > 0 && (
              <Badge tone="note">Value cmp: {m.valueComparisons}</Badge>
            )}
            {m.identityComparisons > 0 && (
              <Badge tone="note">Identity cmp: {m.identityComparisons}</Badge>
            )}
            {m.headSwitches > 0 && (
              <Badge tone="note">Switches: {m.headSwitches}</Badge>
            )}
            {m.nodeAllocations > 0 && (
              <Badge tone="note">Alloc: {m.nodeAllocations}</Badge>
            )}
            {m.nodeReleases > 0 && (
              <Badge tone="note">Released: {m.nodeReleases}</Badge>
            )}
            {isIntersection && <Badge tone="note">Read-only (0 writes)</Badge>}
          </div>

          {!isIntersection && onApplyResult && (
            <div className="rabit-algo-row">
              <Button
                size="xs"
                variant="primary"
                disabled={!canApplyResult || Boolean(alreadyApplied)}
                onClick={onApplyResult}
                data-testid="ll-apply-result-btn"
              >
                {alreadyApplied
                  ? "Result applied"
                  : ll.algorithmKind === "merge-sorted-linked-lists" &&
                      ll.operation === "copy"
                    ? "Apply copy result"
                    : "Apply result"}
              </Button>
              {onResetCommitted && alreadyApplied && (
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={onResetCommitted}
                  data-testid="ll-reset-committed-btn"
                >
                  Re-run
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </InsetPanel>
  )
}

export function LinkedListTraversalExplanation({
  state,
}: {
  state?: UniversalVisualizationState | null
}) {
  const activeKind = state?.linkedListState?.list.kind ?? "singly"
  const activeKindMeta = LINKED_LIST_KINDS.find((k) => k.id === activeKind)

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Pointer-driven traversal across noncontiguous nodes
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Active topology: {activeKindMeta?.label ?? activeKind}
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text>
              Unlike fixed-width arrays that compute element slots via base-plus-offset
              arithmetic (<code>Address(A[i]) = B + i · w</code>), a linked list stores each
              element inside an independent node holding its payload and explicit pointer references.
              Traversal advances strictly by dereferencing pointers (<code>node.next</code> forward
              or <code>node.prev</code> backward when doubly linked), never by array indexing.
            </Text>
            <InlineMessage variant="note">
              Not every real-world linked list implementation maintains <code>tail</code> or{" "}
              <code>size</code> metadata: canonical backward entry from <code>tail</code> in Θ(1)
              assumes maintained tail metadata; without it, reaching the last node takes Θ(n).
            </InlineMessage>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Correctness & termination invariants
          </Text>
        </CardHeader>
        <CardContent>
          <div className="rabit-ll-invariant-list">
            {LINKED_LIST_TRAVERSAL_INVARIANTS.map((inv) => (
              <InsetPanel key={inv.id}>
                <Stack gap={4}>
                  <strong>{inv.title}</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    {inv.summary}
                  </Text>
                  <Text>{inv.clause}</Text>
                </Stack>
              </InsetPanel>
            ))}
          </div>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListTraversalComplexityExplorer() {
  const [kind, setKind] = useState<LinkedListKind>("singly")
  const [nodeCount, setNodeCount] = useState(6)
  const [refBytes, setRefBytes] = useState<4 | 8>(8)
  const [targetK, setTargetK] = useState(3)

  const mem = useMemo(
    () =>
      computeIllustrativeLinkedListMemory(kind, nodeCount, {
        valueBytes: 4,
        referenceBytes: refBytes,
        alignmentBytes: refBytes,
      }),
    [kind, nodeCount, refBytes],
  )

  const demoList = [10, 20, 30, 40, 50, 60]
  const clampedK = Math.max(0, Math.min(demoList.length - 1, targetK))

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Array vs. Linked List comparison
          </Text>
        </CardHeader>
        <CardContent>
          <div className="rabit-ll-comparison-wrap" data-native-scrollbar="compact">
            <table className="rabit-ll-comparison-table">
              <thead>
                <tr>
                  <th>Operation / Property</th>
                  <th>Array</th>
                  <th>Linked List</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Access by index k</td>
                  <td>Θ(1) direct offset B + k·w</td>
                  <td>O(n) / Θ(k + 1) follow k refs</td>
                </tr>
                <tr>
                  <td>Full sequential traversal</td>
                  <td>Θ(n)</td>
                  <td>Θ(n)</td>
                </tr>
                <tr>
                  <td>Logical ordering</td>
                  <td>Indexed contiguous slots</td>
                  <td>Explicit next / prev references</td>
                </tr>
                <tr>
                  <td>Memory layout</td>
                  <td>Contiguous in fixed-width model</td>
                  <td>Not necessarily contiguous</td>
                </tr>
                <tr>
                  <td>Per-element references</td>
                  <td>0 in fixed-width value array</td>
                  <td>1 (singly) or 2 (doubly) refs/node</td>
                </tr>
                <tr>
                  <td>Sequential locality</td>
                  <td>Typically cache-favorable</td>
                  <td>Allocator & placement dependent</td>
                </tr>
              </tbody>
            </table>
          </div>
          <Text variant="caption" style={{ marginTop: "0.75rem", display: "block", color: "var(--text-secondary)" }}>
            Runtime implementations, CPU prefetching, object headers, and allocator locality affect
            real-world timings; linked lists are not universally faster or slower than arrays.
          </Text>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Indexed access explorer (finding kth node)
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Starts at HEAD and follows next exactly k times (reading only destination value).
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-ll-seg" role="group" aria-label="Choose target index k">
              {demoList.map((val, idx) => (
                <Button
                  key={idx}
                  size="xs"
                  variant={clampedK === idx ? "primary" : "outline"}
                  onClick={() => setTargetK(idx)}
                >
                  k = {idx} (N{idx + 1}: {val})
                </Button>
              ))}
            </div>
            <InsetPanel>
              <Stack gap={4}>
                <div>
                  <strong>Path:</strong>{" "}
                  <code>
                    {demoList
                      .slice(0, clampedK + 1)
                      .map((_, i) => `N${i + 1}`)
                      .join(" → ")}
                  </code>
                </div>
                <div>
                  <strong>Linked List cost:</strong> {clampedK} reference reads, 1 destination
                  value read (Time Θ(k + 1) = {clampedK + 1} steps).
                </div>
                <div>
                  <strong>Fixed-width Array A[{clampedK}]:</strong> B + {clampedK}·w in Θ(1)
                  (value = {demoList[clampedK]}).
                </div>
              </Stack>
            </InsetPanel>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Illustrative Node Memory Model calculator
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-ll-calc-controls">
              <div className="rabit-ll-seg" role="group" aria-label="Node kind">
                {(["singly", "doubly"] as const).map((k) => (
                  <Button
                    key={k}
                    size="xs"
                    variant={kind === k ? "primary" : "outline"}
                    onClick={() => setKind(k)}
                  >
                    {k === "singly" ? "Singly (1 ref)" : "Doubly (2 refs)"}
                  </Button>
                ))}
              </div>
              <div className="rabit-ll-seg" role="group" aria-label="Reference width">
                {([4, 8] as const).map((w) => (
                  <Button
                    key={w}
                    size="xs"
                    variant={refBytes === w ? "primary" : "outline"}
                    onClick={() => setRefBytes(w)}
                  >
                    {w}B ref
                  </Button>
                ))}
              </div>
              <label className="rabit-ll-slider-label">
                <span>Nodes: {nodeCount}</span>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={nodeCount}
                  onChange={(e) => setNodeCount(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="rabit-ll-calc-kpis">
              <Badge tone="note">Per node: {mem.bytesPerNode} B</Badge>
              <Badge tone="note">Total node storage: {mem.totalNodeStorageBytes} B</Badge>
              <Badge tone="note">Values: {mem.valueStorageBytes} B</Badge>
              <Badge tone="note">References: {mem.referenceStorageBytes} B</Badge>
              <Badge tone="note">Padding: {mem.paddingStorageBytes} B</Badge>
            </div>
            <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
              {mem.formula} — {mem.disclaimer}
            </Text>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListTraversalChallenge() {
  const [selected, setSelected] = useState<Record<string, number>>({})

  return (
    <Stack gap={12}>
      <InlineMessage variant="note">
        Knowledge checks verify pointer semantics and exact read accounting. Selecting answers
        reveals explanations immediately without awarding duplicate XP.
      </InlineMessage>

      {LINKED_LIST_TRAVERSAL_KNOWLEDGE_CHECKS.map((q, idx) => {
        const chosen = selected[q.id]
        const answered = chosen !== undefined
        const isCorrect = chosen === q.correctIndex

        return (
          <Card key={q.id}>
            <CardHeader>
              <Text as="h4" variant="label">
                Q{idx + 1}. {q.prompt}
              </Text>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div className="rabit-ll-quiz-options">
                  {q.options.map((opt, optIdx) => (
                    <Button
                      key={opt}
                      size="sm"
                      variant={
                        answered && optIdx === q.correctIndex
                          ? "primary"
                          : answered && optIdx === chosen
                            ? "destructive"
                            : "outline"
                      }
                      onClick={() =>
                        setSelected((prev) =>
                          prev[q.id] !== undefined ? prev : { ...prev, [q.id]: optIdx },
                        )
                      }
                    >
                      {opt}
                    </Button>
                  ))}
                </div>
                {answered && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
    </Stack>
  )
}

export function LinkedListMultiAlgorithmExplanation({
  algorithmKind,
}: {
  algorithmKind:
    | "merge-sorted-linked-lists"
    | "remove-nth-node-from-end"
    | "intersection-of-linked-lists"
}) {
  const invariants =
    algorithmKind === "merge-sorted-linked-lists"
      ? MERGE_SORTED_INVARIANTS
      : algorithmKind === "remove-nth-node-from-end"
        ? REMOVE_NTH_INVARIANTS
        : INTERSECTION_INVARIANTS

  const title =
    algorithmKind === "merge-sorted-linked-lists"
      ? "Stable Multi-List Reference Merging (a.value <= b.value)"
      : algorithmKind === "remove-nth-node-from-end"
        ? "Fixed-Gap Sliding Pointer Removal (fastIndex - slowIndex = N)"
        : "Read-Only Reference Identity Intersection (a === b)"

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            {title}
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {invariants.map((item) => (
              <InlineMessage key={item} variant="note">
                {item}
              </InlineMessage>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListMultiAlgorithmComplexityExplorer() {
  const [mVal, setMVal] = useState(4)
  const [nVal, setNVal] = useState(5)
  const [sharedVal, setSharedVal] = useState(2)
  const totalDist = mVal + nVal + sharedVal

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Interactive Multi-List Cost Estimator (p={mVal}, q={nVal}, s={sharedVal})
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-ll-lab-controls">
              <label className="rabit-ll-slider-label">
                <span>List / Prefix A length ({mVal})</span>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={mVal}
                  onChange={(e) => setMVal(Number(e.target.value))}
                />
              </label>
              <label className="rabit-ll-slider-label">
                <span>List / Prefix B length ({nVal})</span>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={nVal}
                  onChange={(e) => setNVal(Number(e.target.value))}
                />
              </label>
              <label className="rabit-ll-slider-label">
                <span>Shared suffix s ({sharedVal})</span>
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={sharedVal}
                  onChange={(e) => setSharedVal(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="rabit-ll-kpi-strip">
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Merge max writes</span>
                <strong className="rabit-ll-kpi-value">{Math.max(0, mVal + nVal - 1)}</strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Remove Nth reads (L={Math.max(1, mVal)}, N=1)</span>
                <strong className="rabit-ll-kpi-value">{2 * Math.max(1, mVal)} reads</strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Switching iterations</span>
                <strong className="rabit-ll-kpi-value">
                  {mVal === nVal ? mVal : totalDist + 1} iters
                </strong>
              </div>
            </div>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListMultiAlgorithmChallenge({
  algorithmKind,
}: {
  algorithmKind:
    | "merge-sorted-linked-lists"
    | "remove-nth-node-from-end"
    | "intersection-of-linked-lists"
}) {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const questions =
    algorithmKind === "merge-sorted-linked-lists"
      ? MERGE_SORTED_KNOWLEDGE_CHECKS
      : algorithmKind === "remove-nth-node-from-end"
        ? REMOVE_NTH_KNOWLEDGE_CHECKS
        : INTERSECTION_KNOWLEDGE_CHECKS

  return (
    <Stack gap={12}>
      <InlineMessage variant="note">
        Knowledge checks verify pointer ownership, stability tie-breaking, and NodeId equality without awarding duplicate XP.
      </InlineMessage>

      {questions.map((q, idx) => {
        const chosen = selected[q.id]
        const answered = chosen !== undefined
        const isCorrect = chosen === q.correctIndex

        return (
          <Card key={q.id}>
            <CardHeader>
              <Text as="h4" variant="subsection">
                Check {idx + 1}: {q.prompt}
              </Text>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div className="rabit-ll-quiz-options">
                  {q.options.map((opt, optIdx) => (
                    <Button
                      key={opt}
                      size="sm"
                      variant={chosen === optIdx ? "primary" : "outline"}
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: optIdx }))}
                    >
                      {optionLabel(opt)}
                    </Button>
                  ))}
                </div>
                {answered && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    <strong>{isCorrect ? "Correct:" : "Review:"}</strong> {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
    </Stack>
  )
}

function optionLabel(text: string): string {
  return text
}
