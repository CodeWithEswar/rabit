"use client"

import {
  computeModularCycleMath,
  CYCLE_DETECTION_INVARIANTS,
  CYCLE_DETECTION_KNOWLEDGE_CHECKS,
  CYCLE_REMOVAL_INVARIANTS,
  CYCLE_REMOVAL_KNOWLEDGE_CHECKS,
  FIND_MIDDLE_NODE_INVARIANTS,
  FIND_MIDDLE_NODE_KNOWLEDGE_CHECKS,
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

export function LinkedListPointerMathStatusPanel({
  state,
  canApplyResult,
  alreadyApplied,
  circularConfirmed = false,
  onChangeCircularConfirmed,
  onApplyResult,
  onResetCommitted,
}: {
  state: UniversalVisualizationState
  canApplyResult?: boolean
  alreadyApplied?: boolean
  circularConfirmed?: boolean
  onChangeCircularConfirmed?: (confirmed: boolean) => void
  onApplyResult?: () => void
  onResetCommitted?: () => void
}) {
  const ll = state.linkedListState
  if (
    !ll ||
    (ll.algorithmKind !== "find-middle-node" &&
      ll.algorithmKind !== "cycle-detection" &&
      ll.algorithmKind !== "cycle-removal")
  ) {
    return null
  }

  const m = state.metrics
  const result = ll.result && "operationKind" in ll.result ? ll.result : null
  const isRemoval = ll.algorithmKind === "cycle-removal"
  const needsCircularConfirm =
    isRemoval && Boolean(ll.intentionalCircular) && !alreadyApplied

  const effectiveCanApply =
    Boolean(canApplyResult) &&
    !alreadyApplied &&
    (!needsCircularConfirm || circularConfirmed)

  return (
    <InsetPanel>
      <div className="rabit-ll-status-panel" data-testid="ll-pointer-math-status-panel">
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
            <Badge tone="note">Slow moves: {m.slowPointerMoves}</Badge>
            <Badge tone="note">Fast moves: {m.fastPointerMoves}</Badge>
            <Badge tone="note">Link reads: {m.nextReferenceReads}</Badge>
            <Badge tone="note">Null checks: {m.nullChecks}</Badge>
            {ll.algorithmKind === "cycle-removal" && (
              <Badge tone="note">Link writes: {m.nextReferenceWrites}</Badge>
            )}
            {m.maxVisitedMapSize > 0 && (
              <Badge tone="note">Map entries: {m.maxVisitedMapSize}</Badge>
            )}
          </div>

          {isRemoval && (
            <div className="rabit-algo-row">
              {onApplyResult && (
                <Button
                  size="xs"
                  variant="primary"
                  disabled={!effectiveCanApply}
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
          )}
        </div>

        {needsCircularConfirm && onChangeCircularConfirmed && (
          <label
            className="rabit-ll-checkbox-banner"
            data-testid="ll-circular-confirm-toggle"
          >
            <input
              type="checkbox"
              checked={circularConfirmed}
              onChange={(e) => onChangeCircularConfirmed(e.target.checked)}
            />
            <span>
              <strong>Intentional circular list:</strong> This operation converts the
              circular list into a linear list. Confirm before committing{" "}
              <code>tail.next = null</code>.
            </span>
          </label>
        )}

        <div className="rabit-ll-status-summary">
          {result?.operationKind === "find-middle-node" ? (
            result.middle ? (
              <span>
                <strong>Middle node:</strong> {result.middle.nodeId} (value{" "}
                {result.middle.value}, index {result.middle.index}, policy:{" "}
                <code>{result.policy}</code>, list length n = {ll.list.size}).
              </span>
            ) : (
              <span>
                <strong>No middle node:</strong> {result.failureReason ?? "Empty list (null)"}.
              </span>
            )
          ) : result?.operationKind === "cycle-detection" ? (
            result.hasCycle ? (
              <span>
                <strong>Cycle detected:</strong> entry <code>{result.entryNodeId ?? "pending"}</code>
                {result.prefixLength !== null ? ` · prefix μ = ${result.prefixLength}` : ""}
                {result.cycleLength !== null ? ` · cycle λ = ${result.cycleLength}` : ""}
                {result.meetingNodeId ? ` · rendezvous ${result.meetingNodeId}` : ""}.
              </span>
            ) : (
              <span>
                <strong>No cycle (linear list):</strong> reached <code>null</code> after{" "}
                {m.completedIterations} iteration(s).
              </span>
            )
          ) : result?.operationKind === "cycle-removal" ? (
            result.status === "rejected" ? (
              <span>
                <strong>Rejected:</strong> {result.failureReason}
              </span>
            ) : result.removed ? (
              <span>
                <strong>Cycle removed:</strong> cleared{" "}
                <code>{result.removedEdgeFrom}.next = null</code> (previously{" "}
                <code>{result.removedEdgeTo}</code>); linear order restored with{" "}
                {m.nextReferenceWrites} write and 0 allocs/releases.
              </span>
            ) : (
              <span>
                <strong>Already linear:</strong> no cycle-closing edge found (0 reference writes).
              </span>
            )
          ) : (
            <span>
              Step through execution to inspect live pointer distances and invariant checks.
            </span>
          )}
        </div>
      </div>
    </InsetPanel>
  )
}

export function LinkedListMathematicalPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const ll = state.linkedListState
  const [labMu, setLabMu] = useState(2)
  const [labLambda, setLabLambda] = useState(4)
  const [labStep, setLabStep] = useState(4)

  const labPrediction = useMemo(
    () => computeModularCycleMath(labMu, labLambda),
    [labLambda, labMu],
  )

  const safeStep = Math.min(labStep, labLambda * Math.max(2, Math.ceil((labMu + labLambda) / labLambda) + 2))
  const inCycleAtT = safeStep >= labMu
  const slowOffset = inCycleAtT ? (safeStep - labMu) % labLambda : null
  const fastOffset = inCycleAtT ? (2 * safeStep - labMu) % labLambda : null

  if (!ll || !ll.mathState) return null
  const math = ll.mathState

  return (
    <Card>
      <CardHeader>
        <Text as="h3" variant="card">
          Pointer Progress &amp; Modular Arithmetic Inspector
        </Text>
        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
          Trace values reflect only quantities computed up to the current step; values not yet discovered stay hidden.
        </Text>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-ll-kpi-strip" data-testid="ll-math-live-metrics">
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Slow steps</span>
              <strong className="rabit-ll-kpi-value">{math.slowDistance}</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Fast steps</span>
              <strong className="rabit-ll-kpi-value">{math.fastDistance}</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Relative gap</span>
              <strong className="rabit-ll-kpi-value">{math.relativeDistance}</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Completed iterations</span>
              <strong className="rabit-ll-kpi-value">{math.completedIterations}</strong>
            </div>
            {ll.algorithmKind === "find-middle-node" ? (
              <>
                <div className="rabit-ll-kpi-card">
                  <span className="rabit-ll-kpi-label">Policy / Target index</span>
                  <strong className="rabit-ll-kpi-value">
                    {math.policy ?? ll.middlePolicy ?? "second"}{" "}
                    {(math.targetIndex ?? math.middleIndex) !== null
                      ? `(#${math.targetIndex ?? math.middleIndex})`
                      : "(pending)"}
                  </strong>
                </div>
                {math.measuredCount !== null && (
                  <div className="rabit-ll-kpi-card">
                    <span className="rabit-ll-kpi-label">Pass-1 length n</span>
                    <strong className="rabit-ll-kpi-value">{math.measuredCount}</strong>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="rabit-ll-kpi-card">
                  <span className="rabit-ll-kpi-label">
                    Discovered prefix (<span style={{ textTransform: "none" }}>μ</span>)
                  </span>
                  <strong className="rabit-ll-kpi-value">
                    {math.discoveredPrefixLength ?? "—"}
                  </strong>
                </div>
                <div className="rabit-ll-kpi-card">
                  <span className="rabit-ll-kpi-label">
                    Discovered cycle (<span style={{ textTransform: "none" }}>λ</span>)
                  </span>
                  <strong className="rabit-ll-kpi-value">
                    {math.discoveredCycleLength ?? "—"}
                  </strong>
                </div>
                {math.meetingOffset !== null && (
                  <div className="rabit-ll-kpi-card rabit-ll-kpi-card--wide">
                    <span className="rabit-ll-kpi-label">Rendezvous invariant</span>
                    <strong className="rabit-ll-kpi-value">
                      t = {math.meetingIteration} · offset (t - μ) mod λ = {math.meetingOffset}
                    </strong>
                  </div>
                )}
              </>
            )}
          </div>

          {ll.algorithmKind !== "find-middle-node" && (
            <InsetPanel>
              <Stack gap={8} data-testid="ll-modular-lab">
                <Text variant="caption" style={{ fontWeight: 700 }}>
                  Interactive Modular Arithmetic Lab (μ + k mod λ Sandbox)
                </Text>
                <div className="rabit-ll-lab-controls">
                  <label className="rabit-ll-slider-label">
                    <span>Prefix length μ = {labMu}</span>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      value={labMu}
                      onChange={(e) => setLabMu(Number(e.target.value))}
                    />
                  </label>
                  <label className="rabit-ll-slider-label">
                    <span>Cycle length λ = {labLambda}</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={labLambda}
                      onChange={(e) => setLabLambda(Number(e.target.value))}
                    />
                  </label>
                  <label className="rabit-ll-slider-label">
                    <span>Step t = {safeStep}</span>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      value={safeStep}
                      onChange={(e) => setLabStep(Number(e.target.value))}
                    />
                  </label>
                </div>
                <div className="rabit-ll-status-summary">
                  <span>
                    First meeting occurs at{" "}
                    <strong>
                      t = {labPrediction.firstMeetingIteration}
                    </strong>{" "}
                    (smallest multiple of λ = {labLambda} ≥ μ = {labMu}). At{" "}
                    <code>t = {safeStep}</code>:{" "}
                    {inCycleAtT
                      ? `slow is at offset ${slowOffset} and fast is at offset ${fastOffset} in the cycle; fast caught up ${safeStep} step(s) (2t − t = t${safeStep % labLambda === 0 ? " ≡ 0 (mod λ) → MEETING!" : ` mod ${labLambda} = ${safeStep % labLambda}`}).`
                      : `slow has traveled ${safeStep} < μ = ${labMu} and has not entered the cycle yet.`}
                  </span>
                </div>
              </Stack>
            </InsetPanel>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function LinkedListPointerAnalysisExplanation({
  algorithmKind,
  state,
}: {
  algorithmKind: "find-middle-node" | "cycle-detection" | "cycle-removal"
  state?: UniversalVisualizationState | null
}) {
  const activeKind = state?.linkedListState?.list.kind ?? "singly"
  const invariants =
    algorithmKind === "find-middle-node"
      ? FIND_MIDDLE_NODE_INVARIANTS
      : algorithmKind === "cycle-detection"
        ? CYCLE_DETECTION_INVARIANTS
        : CYCLE_REMOVAL_INVARIANTS

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            {algorithmKind === "find-middle-node"
              ? "Fast/Slow 2× speed invariant & middle policy"
              : algorithmKind === "cycle-detection"
                ? "Floyd's Tortoise & Hare modular rendezvous & Visited Map comparison"
                : "Phase-3 predecessor discovery & single-write cycle repair"}
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Active topology: {activeKind} · Pointer identities compared by NodeId, never by value.
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text>
              {algorithmKind === "find-middle-node"
                ? "Because linked lists lack O(1) indexed access, two-pointer traversal advances fast by two links per one slow link. Explicit 'second' vs 'first' policy removes even-length ambiguity deterministically while remaining Θ(n) time and Θ(1) space."
                : algorithmKind === "cycle-detection"
                  ? "At step t, slow sits at t and fast at 2t. Once both lie inside a cycle of length λ after prefix μ, their distance grows by 1 per iteration and collides at t ≡ 0 (mod λ). Advancing a seeker from head at 1× alongside slow from the meeting point reaches the cycle entry after μ steps."
                  : "After Floyd's algorithm locates the cycle entry, walking around the cycle from entry until current.next === entry finds the closing predecessor without extra memory. Writing predecessor.next = null once preserves every NodeId and simulated address."}
            </Text>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Correctness &amp; topology invariants
          </Text>
        </CardHeader>
        <CardContent>
          <div className="rabit-ll-invariant-list">
            {invariants.map((inv, idx) => (
              <InsetPanel key={`${algorithmKind}-inv-${idx}`}>
                <Text>{inv}</Text>
              </InsetPanel>
            ))}
          </div>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListPointerAnalysisComplexityExplorer() {
  const [nVal, setNVal] = useState(32)
  const [muVal, setMuVal] = useState(8)
  const lambdaVal = Math.max(1, nVal - muVal)

  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Strategy &amp; Space Trade-off Matrix
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            All pointer traversals run in linear time Θ(n) = Θ(μ + λ); space distinguishes Θ(1) Floyd from Θ(n) hash maps.
          </Text>
        </CardHeader>
        <CardContent>
          <div className="rabit-ll-comparison-wrap" data-native-scrollbar="compact">
            <table className="rabit-ll-comparison-table">
              <thead>
                <tr>
                  <th>Algorithm / Strategy</th>
                  <th>Time</th>
                  <th>Extra Space</th>
                  <th>Reference Writes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Find Middle (Fast &amp; Slow)</td>
                  <td>Θ(n) (1 pass)</td>
                  <td>Θ(1)</td>
                  <td>0</td>
                </tr>
                <tr>
                  <td>Find Middle (Two-Pass Count)</td>
                  <td>Θ(n) (~1.5n reads)</td>
                  <td>Θ(1)</td>
                  <td>0</td>
                </tr>
                <tr>
                  <td>Cycle Detection (Floyd)</td>
                  <td>Θ(μ + λ) = O(n)</td>
                  <td>Θ(1)</td>
                  <td>0</td>
                </tr>
                <tr>
                  <td>Cycle Detection (Visited Map)</td>
                  <td>Θ(μ + λ) = O(n)</td>
                  <td>Θ(n) NodeId keys</td>
                  <td>0</td>
                </tr>
                <tr>
                  <td>Cycle Removal (Floyd + Repair)</td>
                  <td>Θ(μ + λ) = O(n)</td>
                  <td>Θ(1)</td>
                  <td>1 (if cyclic), 0 (if linear)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Interactive Bounded Graph Cost Estimator (n = {nVal}, μ = {Math.min(muVal, Math.max(0, nVal - 1))}, λ = {lambdaVal})
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-ll-lab-controls">
              <label className="rabit-ll-slider-label">
                <span>Total nodes (n = {nVal})</span>
                <input
                  type="range"
                  min={2}
                  max={128}
                  value={nVal}
                  onChange={(e) => {
                    const nextN = Number(e.target.value)
                    setNVal(nextN)
                    if (muVal >= nextN) setMuVal(nextN - 1)
                  }}
                />
              </label>
              <label className="rabit-ll-slider-label">
                <span>Prefix (μ = {Math.min(muVal, Math.max(0, nVal - 1))})</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, nVal - 1)}
                  value={Math.min(muVal, Math.max(0, nVal - 1))}
                  onChange={(e) => setMuVal(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="rabit-ll-kpi-strip">
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Find Middle Fast/Slow reads</span>
                <strong className="rabit-ll-kpi-value">≤ {Math.floor((3 * nVal) / 2)}</strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Floyd First Meeting Step</span>
                <strong className="rabit-ll-kpi-value">
                  t = {computeModularCycleMath(Math.min(muVal, nVal - 1), lambdaVal).firstMeetingIteration}
                </strong>
              </div>
              <div className="rabit-ll-kpi-card">
                <span className="rabit-ll-kpi-label">Removal Phase-3 reads</span>
                <strong className="rabit-ll-kpi-value">{lambdaVal} link reads + 1 write</strong>
              </div>
            </div>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListPointerAnalysisChallenge({
  algorithmKind,
}: {
  algorithmKind: "find-middle-node" | "cycle-detection" | "cycle-removal"
}) {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const questions =
    algorithmKind === "find-middle-node"
      ? FIND_MIDDLE_NODE_KNOWLEDGE_CHECKS
      : algorithmKind === "cycle-detection"
        ? CYCLE_DETECTION_KNOWLEDGE_CHECKS
        : CYCLE_REMOVAL_KNOWLEDGE_CHECKS

  return (
    <Stack gap={12}>
      <InlineMessage variant="note">
        Knowledge checks validate Floyd invariants and pointer-identity semantics without awarding duplicate XP.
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
                    <strong>{isCorrect ? "Correct:" : "Review:"}</strong>{" "}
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
