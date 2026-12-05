"use client"

import {
  formatSimulatedAddress,
  LINKED_LIST_DELETION_INVARIANTS,
  LINKED_LIST_DELETION_KNOWLEDGE_CHECKS,
  LINKED_LIST_INSERTION_INVARIANTS,
  LINKED_LIST_INSERTION_KNOWLEDGE_CHECKS,
  LINKED_LIST_REVERSAL_INVARIANTS,
  LINKED_LIST_REVERSAL_KNOWLEDGE_CHECKS,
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

export function LinkedListMutationStatusPanel({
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
  if (!ll || ll.algorithmKind === "traversal") return null

  const m = state.metrics
  const result = ll.result && "operationKind" in ll.result ? ll.result : null
  const statusTone =
    result?.status === "rejected"
      ? "danger"
      : result
        ? "success"
        : "note"

  return (
    <InsetPanel>
      <div className="rabit-ll-status-panel" data-testid="ll-mutation-status-panel">
        <div className="rabit-ll-stage-bar">
          <div className="rabit-ll-status-row">
            <Badge tone={statusTone}>
              {result ? `Status: ${result.status}` : ll.phaseLabel ?? "Ready"}
            </Badge>
            <Badge tone="note">Final size: {ll.list.size}</Badge>
            <Badge tone="note">Allocs: {m.nodeAllocations}</Badge>
            <Badge tone="note">Releases: {m.nodeReleases}</Badge>
            <Badge tone="note">Link writes: {m.referenceWrites}</Badge>
            <Badge tone="note">Link reads: {m.referenceReads}</Badge>
            {m.recursiveCalls > 0 && (
              <Badge tone="note">Max stack depth: {m.maxRecursionDepth}</Badge>
            )}
          </div>

          <div className="rabit-algo-row">
            {onApplyResult && (
              <Button
                size="xs"
                variant="primary"
                disabled={!canApplyResult || alreadyApplied}
                onClick={onApplyResult}
                data-testid="ll-apply-result-btn"
              >
                {alreadyApplied ? "Applied to input" : "Apply result"}
              </Button>
            )}
            {onResetCommitted && (
              <Button
                size="xs"
                variant="outline"
                onClick={onResetCommitted}
                data-testid="ll-reset-committed-btn"
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        <div className="rabit-ll-status-summary">
          {result ? (
            result.operationKind === "insertion" ? (
              result.insertedNode ? (
                <span>
                  <strong>Inserted:</strong> {result.insertedNode.id} (value{" "}
                  {result.insertedNode.value},{" "}
                  {formatSimulatedAddress(result.insertedNode.simulatedAddress)}) at position{" "}
                  {result.insertedAtPosition}. Head: <code>{result.finalHead ?? "null"}</code> · Tail:{" "}
                  <code>{result.finalTail ?? "null"}</code>.
                </span>
              ) : (
                <span>
                  <strong>Rejected:</strong> {result.failureReason}
                </span>
              )
            ) : result.operationKind === "deletion" ? (
              result.removedCount > 0 ? (
                <span>
                  <strong>Removed ({result.removedCount}):</strong>{" "}
                  {result.removedNodes
                    .map(
                      (r) =>
                        `${r.id} (${r.value}@${formatSimulatedAddress(r.simulatedAddress)})`,
                    )
                    .join(", ")}
                  . Surviving: [{result.finalValues.join(", ")}].
                </span>
              ) : (
                <span>
                  <strong>No nodes removed:</strong> {result.failureReason}
                </span>
              )
            ) : result.operationKind === "reversal" ? (
              <span>
                <strong>Reversed ({result.reversedCount} node(s)):</strong> [
                {result.finalValues.join(", ")}]. Head:{" "}
                <code>{result.finalHead ?? "null"}</code> · Tail:{" "}
                <code>{result.finalTail ?? "null"}</code>.
              </span>
            ) : null
          ) : (
            <span>
              Transaction preview: run trace to final step, then choose{" "}
              <strong>Apply result</strong> to commit into the active list input.
            </span>
          )}
        </div>
      </div>
    </InsetPanel>
  )
}

export function LinkedListMutationExplanation({
  algorithmKind,
  state,
}: {
  algorithmKind: "insertion" | "deletion" | "reversal"
  state?: UniversalVisualizationState | null
}) {
  const activeKind = state?.linkedListState?.list.kind ?? "singly"
  const invariants =
    algorithmKind === "insertion"
      ? LINKED_LIST_INSERTION_INVARIANTS
      : algorithmKind === "deletion"
        ? LINKED_LIST_DELETION_INVARIANTS
        : LINKED_LIST_REVERSAL_INVARIANTS

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            {algorithmKind === "insertion"
              ? "Reference-preserving node allocation & splicing"
              : algorithmKind === "deletion"
                ? "Safe pointer detachment & simulated memory release"
                : "In-place reference direction reversal"}
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Active topology: {activeKind} · Transactional working copy preserves committed input until Apply Result.
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text>
              {algorithmKind === "insertion"
                ? "Linked list insertion allocates 1 fresh NodeId without disturbing existing identities or addresses. Always connect newNode.next to its successor before overwriting predecessor.next so no suffix becomes unreachable."
                : algorithmKind === "deletion"
                  ? "Canonical deletion saves target.next, reconnects predecessor (and successor.prev if doubly linked), moves the unlinked node into the detached lane, decrements size, and records simulated release—without copying values from neighbor nodes."
                  : "Canonical reversal preserves every original NodeId and simulated address with zero allocations and zero releases by saving next before rewiring current.next toward previous (or swapping originalPrev and originalNext in doubly linked nodes)."}
            </Text>
            <InlineMessage variant="note">
              Runtime memory note: C uses explicit malloc/free and C++ smart pointers destroy unreachable owners deterministically, whereas JavaScript, Python, and Java unlink references and rely on asynchronous GC / refcounting cleanup.
            </InlineMessage>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Correctness & topology invariants
          </Text>
        </CardHeader>
        <CardContent>
          <div className="rabit-ll-invariant-list">
            {invariants.map((inv) => (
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

export function LinkedListMutationComplexityExplorer() {
  const [nVal, setNVal] = useState(32)
  const chartPoints = useMemo(() => [1, 16, 32, 48, 64, 96, 128], [])
  const maxOps = 128 * 4 // Doubly reversal reads+writes = 4n = 512

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Singly vs. Doubly Linked Mutation Complexity
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Assumes validated input and maintained head and tail metadata.
          </Text>
        </CardHeader>
        <CardContent>
          <div className="rabit-ll-comparison-wrap" data-native-scrollbar="compact">
            <table className="rabit-ll-comparison-table">
              <thead>
                <tr>
                  <th>Operation</th>
                  <th>Singly Linked</th>
                  <th>Doubly Linked</th>
                  <th>Kernel Workspace</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Insert head / tail</td>
                  <td>Θ(1) / Θ(1)*</td>
                  <td>Θ(1) / Θ(1)</td>
                  <td>Θ(1) (+1 node)</td>
                </tr>
                <tr>
                  <td>Insert after / before known node</td>
                  <td>Θ(1) / O(n)</td>
                  <td>Θ(1) / Θ(1)</td>
                  <td>Θ(1) (+1 node)</td>
                </tr>
                <tr>
                  <td>Delete head / tail</td>
                  <td>Θ(1) / Θ(n)</td>
                  <td>Θ(1) / Θ(1)</td>
                  <td>Θ(1) (-1 node)</td>
                </tr>
                <tr>
                  <td>Delete known node / all matches</td>
                  <td>O(n) / Θ(n)</td>
                  <td>Θ(1) / Θ(n)</td>
                  <td>Θ(1)</td>
                </tr>
                <tr>
                  <td>Iterative reversal</td>
                  <td>Θ(n) (n reads + n writes)</td>
                  <td>Θ(n) (2n reads + 2n writes)</td>
                  <td>Θ(1) (0 allocs)</td>
                </tr>
                <tr>
                  <td>Recursive singly reversal</td>
                  <td>Θ(n)</td>
                  <td>— (linear singly)</td>
                  <td>Θ(n) call stack</td>
                </tr>
              </tbody>
            </table>
          </div>
          <Text
            variant="caption"
            style={{ color: "var(--text-secondary)", marginTop: "0.6rem", display: "block" }}
          >
            * Tail insertion is Θ(1) only when tail metadata is maintained; without tail, locating tail requires Θ(n).
          </Text>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Reference-operation scaling (Reads + Writes)
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Inspect exact kernel reference counts at n = {nVal}.
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <label className="rabit-ll-slider-label">
              <span>Nodes (n = {nVal})</span>
              <input
                type="range"
                min={1}
                max={128}
                value={nVal}
                onChange={(e) => setNVal(Number(e.target.value))}
              />
            </label>

            <div className="rabit-ll-kpi-strip">
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Head insert / delete</span>
                <strong className="rabit-ll-kpi-value">≤ 2 ops</strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Singly reversal</span>
                <strong className="rabit-ll-kpi-value">{2 * nVal} ref ops (n + n)</strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Doubly reversal</span>
                <strong className="rabit-ll-kpi-value">{4 * nVal} ref ops (2n + 2n)</strong>
              </div>
            </div>

            <svg
              viewBox="0 0 560 150"
              className="rabit-ll-scaling-svg"
              aria-label="Reference operation growth chart comparing constant vs singly vs doubly reversal"
            >
              <line x1="40" y1="120" x2="540" y2="120" stroke="var(--border)" strokeWidth="1" />
              <line x1="40" y1="15" x2="40" y2="120" stroke="var(--border)" strokeWidth="1" />
              {/* Constant line (y ~ 118) */}
              <polyline
                fill="none"
                stroke="var(--viz-state-done, #10b981)"
                strokeWidth="2"
                points={chartPoints
                  .map((x) => `${40 + (x / 128) * 490},${120 - (2 / maxOps) * 100}`)
                  .join(" ")}
              />
              {/* Singly reversal 2n */}
              <polyline
                fill="none"
                stroke="var(--viz-state-key, #3b82f6)"
                strokeWidth="2.2"
                points={chartPoints
                  .map((x) => `${40 + (x / 128) * 490},${120 - ((2 * x) / maxOps) * 100}`)
                  .join(" ")}
              />
              {/* Doubly reversal 4n */}
              <polyline
                fill="none"
                stroke="var(--viz-state-compare, #0ea5e9)"
                strokeWidth="2.2"
                strokeDasharray="5 3"
                points={chartPoints
                  .map((x) => `${40 + (x / 128) * 490},${120 - ((4 * x) / maxOps) * 100}`)
                  .join(" ")}
              />
              <circle
                cx={40 + (nVal / 128) * 490}
                cy={120 - ((2 * nVal) / maxOps) * 100}
                r="4"
                fill="var(--viz-state-key, #3b82f6)"
              />
              <circle
                cx={40 + (nVal / 128) * 490}
                cy={120 - ((4 * nVal) / maxOps) * 100}
                r="4"
                fill="var(--viz-state-compare, #0ea5e9)"
              />
            </svg>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListMutationChallenge({
  algorithmKind,
}: {
  algorithmKind: "insertion" | "deletion" | "reversal"
}) {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const questions =
    algorithmKind === "insertion"
      ? LINKED_LIST_INSERTION_KNOWLEDGE_CHECKS
      : algorithmKind === "deletion"
        ? LINKED_LIST_DELETION_KNOWLEDGE_CHECKS
        : LINKED_LIST_REVERSAL_KNOWLEDGE_CHECKS

  return (
    <Stack gap={12}>
      <InlineMessage variant="note">
        Knowledge checks validate pointer invariants and memory semantics without awarding duplicate XP.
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
                  {q.options.map((option, optIdx) => (
                    <Button
                      key={option}
                      size="sm"
                      variant={chosen === optIdx ? "primary" : "outline"}
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: optIdx }))}
                    >
                      {option}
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
