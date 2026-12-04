"use client"

import {
  ARRAY_REVERSAL_CLASSIC_VALUES,
  arrayReversalAlgorithm,
  computeReversalCostEstimate,
  createOccupiedStorage,
  generateExecutionTrace,
  parseNumericArrayText,
  reconstructStateAtStep,
  applyUniversalEvent,
  reverseRangeKernel,
  type ReversalStrategy,
  type ExecutionEvent,
  type ExecutionEventDraft,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  Input,
  SelectField,
  Stack,
  StatCard,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"
import { CallStackRenderer } from "../../../features/algorithms/merge-sort/components/recursion-stack"

export function ReversalSwapExplorer() {
  const [rawArray, setRawArray] = useState("10, 20, 30, 40, 50, 60")
  const [strategy, setStrategy] = useState<ReversalStrategy>("iterative")
  const [rangeKind, setRangeKind] = useState<"full" | "partial">("full")
  const [startText, setStartText] = useState("1")
  const [endText, setEndText] = useState("4")
  const [stepCursor, setStepCursor] = useState(4)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 14, integerOnly: true }),
    [rawArray],
  )

  const traceOutcome = useMemo(() => {
    if (!parsed.ok || parsed.values.length === 0) return null
    const n = parsed.values.length
    const s = Math.max(0, Math.min(n - 1, Math.trunc(Number(startText) || 0)))
    const e = Math.max(s, Math.min(n - 1, Math.trunc(Number(endText) || n - 1)))
    return generateExecutionTrace(arrayReversalAlgorithm, {
      values: parsed.values,
      capacity: Math.max(n, 6),
      strategy,
      rangeMode: rangeKind === "partial" ? { kind: "partial", start: s, end: e } : { kind: "full" },
    })
  }, [parsed, strategy, rangeKind, startText, endText])

  const events = traceOutcome && traceOutcome.ok ? traceOutcome.trace.events : []
  const clampedStep = events.length === 0 ? 0 : Math.min(stepCursor, events.length - 1)
  const snapshot = useMemo(() => {
    if (!traceOutcome || !traceOutcome.ok) return null
    return reconstructStateAtStep(traceOutcome.trace, applyUniversalEvent, clampedStep)
  }, [traceOutcome, clampedStep])

  const rev = snapshot?.state.arrayReversalState
  const metrics = snapshot?.state.metrics

  return (
    <Card variant="framed" data-testid="reversal-swap-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Interactive Swap, Temp Register &amp; Range Reversal Explorer
          </strong>
          {rev && (
            <Badge tone={rev.result ? "success" : "information"}>
              {rev.phase.replaceAll("_", " ")} · Step {clampedStep + 1}/{events.length}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-memory-config-bar">
            <label className="rabit-memory-config-field" style={{ flex: "1 1 190px" }}>
              <span>Array values</span>
              <Input
                value={rawArray}
                onChange={(e) => {
                  setRawArray(e.target.value)
                  setStepCursor(0)
                }}
                aria-label="Reversal explorer values"
              />
            </label>
            <div className="rabit-memory-config-field">
              <span>Strategy</span>
              <SelectField
                label="Reversal strategy"
                value={strategy}
                valueLabel={strategy}
                options={[
                  { value: "iterative", label: "Iterative" },
                  { value: "recursive", label: "Recursive" },
                  { value: "out-of-place", label: "Out-of-place" },
                ]}
                onValueChange={(v) => {
                  setStrategy(v as ReversalStrategy)
                  setStepCursor(0)
                }}
              />
            </div>
            <div className="rabit-memory-config-field">
              <span>Range</span>
              <SelectField
                label="Reversal range"
                value={rangeKind}
                valueLabel={rangeKind === "full" ? "Full" : "Partial"}
                options={[
                  { value: "full", label: "Full" },
                  { value: "partial", label: "Partial [start..end]" },
                ]}
                onValueChange={(v) => {
                  setRangeKind(v === "partial" ? "partial" : "full")
                  setStepCursor(0)
                }}
              />
            </div>
            {rangeKind === "partial" && (
              <>
                <label className="rabit-memory-config-field">
                  <span>Start</span>
                  <Input
                    type="number"
                    value={startText}
                    onChange={(e) => setStartText(e.target.value)}
                    aria-label="Reversal explorer start"
                  />
                </label>
                <label className="rabit-memory-config-field">
                  <span>End</span>
                  <Input
                    type="number"
                    value={endText}
                    onChange={(e) => setEndText(e.target.value)}
                    aria-label="Reversal explorer end"
                  />
                </label>
              </>
            )}
          </div>

          {!parsed.ok && <InlineMessage variant="warning">{parsed.error}</InlineMessage>}

          {rev && metrics && (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                {(rev.strategy === "out-of-place" && rev.outputStorage
                  ? rev.outputStorage
                  : rev.storage
                )
                  .slice(0, rev.logicalLength)
                  .map((slot, idx) => {
                    const isLeft = idx === rev.leftPointer
                    const isRight = idx === rev.rightPointer
                    const isCenter = idx === rev.centerIndex
                    const isOutside = idx < rev.rangeStart || idx > rev.rangeEnd
                    const isFinalized = rev.finalizedIndices.includes(idx)
                    return (
                      <div
                        key={`rev-exp-${idx}`}
                        style={{
                          minWidth: "54px",
                          padding: "0.45rem 0.5rem",
                          borderRadius: "8px",
                          border:
                            isLeft || isRight
                              ? "2px solid var(--viz-state-active)"
                              : isFinalized || isCenter
                                ? "1.5px solid var(--viz-state-done)"
                                : "1px solid var(--border)",
                          opacity: isOutside ? 0.5 : 1,
                          textAlign: "center",
                          background: "var(--surface)",
                        }}
                      >
                        <div style={{ fontSize: "0.66rem", color: "var(--text-secondary)" }}>
                          [{idx}] {isLeft && isRight ? "L=R" : isLeft ? "L" : isRight ? "R" : ""}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                          {slot.kind === "occupied" ? slot.element.value : "∅"}
                        </div>
                        <div style={{ fontSize: "0.62rem", color: "var(--text-secondary)" }}>
                          {slot.kind === "occupied" ? slot.element.id : "empty"}
                        </div>
                      </div>
                    )
                  })}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
                <Badge tone={rev.tempItem ? "warning" : "note"}>
                  temp = {rev.tempItem ? `${rev.tempItem.value} (${rev.tempItem.id})` : "idle"}
                </Badge>
                <Badge tone="note">Swaps: {metrics.swaps}</Badge>
                <Badge tone="note">Reads: {metrics.reads}</Badge>
                <Badge tone="note">Writes: {metrics.writes}</Badge>
                <Badge tone="note">Aux writes: {metrics.auxiliaryWrites}</Badge>
              </div>

              <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                {rev.lastOperationDetails?.detail ?? "Ready to step through reversal trace."}
              </Text>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={clampedStep <= 0}
                  onClick={() => setStepCursor((c) => Math.max(0, c - 1))}
                >
                  Previous step
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={clampedStep >= events.length - 1}
                  onClick={() => setStepCursor((c) => Math.min(events.length - 1, c + 1))}
                >
                  Next step
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStepCursor(Math.max(0, events.length - 1))}
                >
                  Jump to completion
                </Button>
              </div>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ReversalMathExplorer() {
  const [n, setN] = useState(7)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(6)

  const clampedStart = Math.max(0, Math.min(n - 1, start))
  const clampedEnd = Math.max(clampedStart, Math.min(n - 1, end))
  const m = clampedEnd - clampedStart + 1
  const estIter = computeReversalCostEstimate({
    length: n,
    spanLength: m,
    strategy: "iterative",
    capacity: n,
  })
  const isOdd = m % 2 === 1
  const centerIdx = isOdd ? Math.floor((clampedStart + clampedEnd) / 2) : null

  return (
    <Card variant="framed" data-testid="reversal-math-explorer">
      <CardHeader>
        <strong style={{ fontSize: "0.95rem" }}>
          Exact Swap Count, Memory Access &amp; Odd-Center Parity Analyzer
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-memory-config-bar">
            <label className="rabit-memory-config-field">
              <span>Array length n (1..32)</span>
              <Input
                type="number"
                min={1}
                max={32}
                value={String(n)}
                onChange={(e) => {
                  const nextN = Math.max(1, Math.min(32, Math.trunc(Number(e.target.value) || 1)))
                  setN(nextN)
                  setStart(0)
                  setEnd(nextN - 1)
                }}
                aria-label="Math explorer array length"
              />
            </label>
            <label className="rabit-memory-config-field">
              <span>Range start</span>
              <Input
                type="number"
                min={0}
                max={n - 1}
                value={String(clampedStart)}
                onChange={(e) => setStart(Math.trunc(Number(e.target.value) || 0))}
                aria-label="Math explorer range start"
              />
            </label>
            <label className="rabit-memory-config-field">
              <span>Range end</span>
              <Input
                type="number"
                min={clampedStart}
                max={n - 1}
                value={String(clampedEnd)}
                onChange={(e) => setEnd(Math.trunc(Number(e.target.value) || 0))}
                aria-label="Math explorer range end"
              />
            </label>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
              gap: "0.5rem",
            }}
          >
            <StatCard
              label="Subrange m"
              value={String(m)}
              description={`${clampedEnd} - ${clampedStart} + 1 (${isOdd ? "odd" : "even"})`}
            />
            <StatCard
              label="Swaps ⌊m / 2⌋"
              value={String(estIter.swaps)}
              description="Distinct pairs exchanged"
            />
            <StatCard
              label="Reads / Writes"
              value={`${estIter.reads} / ${estIter.writes}`}
              description="2 reads + 2 writes / swap"
            />
            <StatCard
              label="Center behavior"
              value={centerIdx !== null ? `Fixed @ [${centerIdx}]` : "Pointers cross"}
              description={
                centerIdx !== null
                  ? "L == R meets at middle; 0 swaps"
                  : "L > R after last pair"
              }
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function SymmetricMappingExplorer() {
  const [start, setStart] = useState(2)
  const [end, setEnd] = useState(5)
  const [selectedI, setSelectedI] = useState(3)
  const sample = [...ARRAY_REVERSAL_CLASSIC_VALUES]
  const validStart = Math.max(0, Math.min(sample.length - 1, start))
  const validEnd = Math.max(validStart, Math.min(sample.length - 1, end))
  const mirrored =
    selectedI >= validStart && selectedI <= validEnd
      ? validStart + validEnd - selectedI
      : selectedI

  return (
    <Card variant="framed" data-testid="symmetric-mapping-explorer">
      <CardHeader>
        <strong style={{ fontSize: "0.95rem" }}>
          Symmetric Reflection Map: src = start + end - i
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-memory-config-bar">
            <label className="rabit-memory-config-field">
              <span>Range start</span>
              <Input
                type="number"
                min={0}
                max={sample.length - 1}
                value={String(validStart)}
                onChange={(e) => setStart(Math.trunc(Number(e.target.value) || 0))}
                aria-label="Symmetric mapping start"
              />
            </label>
            <label className="rabit-memory-config-field">
              <span>Range end</span>
              <Input
                type="number"
                min={validStart}
                max={sample.length - 1}
                value={String(validEnd)}
                onChange={(e) => setEnd(Math.trunc(Number(e.target.value) || 0))}
                aria-label="Symmetric mapping end"
              />
            </label>
            <div className="rabit-memory-formula-chip">
              <code>
                {selectedI >= validStart && selectedI <= validEnd
                  ? `mirror(${selectedI}) = ${validStart} + ${validEnd} - ${selectedI} = ${mirrored}`
                  : `outside [${validStart}..${validEnd}] -> fixed ${selectedI}`}
              </code>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {sample.map((val, idx) => {
              const inRange = idx >= validStart && idx <= validEnd
              const isSelected = idx === selectedI
              const isPartner = idx === mirrored
              return (
                <button
                  key={`sym-${idx}`}
                  type="button"
                  onClick={() => setSelectedI(idx)}
                  style={{
                    minWidth: "54px",
                    padding: "0.45rem 0.5rem",
                    borderRadius: "8px",
                    cursor: "pointer",
                    border: isSelected
                      ? "2px solid var(--viz-state-active)"
                      : isPartner
                        ? "2px solid var(--viz-state-done)"
                        : "1px solid var(--border)",
                    opacity: inRange ? 1 : 0.45,
                    background: "var(--surface)",
                  }}
                >
                  <div style={{ fontSize: "0.66rem", color: "var(--text-secondary)" }}>
                    i={idx}
                  </div>
                  <div style={{ fontWeight: 700 }}>{val}</div>
                </button>
              )
            })}
          </div>
          <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
            Click any cell to inspect its reflection partner inside [{validStart}..{validEnd}]. Applying reflection twice computes{" "}
            <code>start + end - (start + end - i) = i</code>.
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ReversalRecursionExplorer() {
  const [rawArray, setRawArray] = useState("10, 20, 30, 40, 50")
  const [stepCursor, setStepCursor] = useState(5)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 10, integerOnly: true }),
    [rawArray],
  )

  const traceOutcome = useMemo(() => {
    if (!parsed.ok) return null
    return generateExecutionTrace(arrayReversalAlgorithm, {
      values: parsed.values,
      capacity: Math.max(parsed.values.length, 4),
      strategy: "recursive",
      rangeMode: { kind: "full" },
    })
  }, [parsed])

  const events = traceOutcome && traceOutcome.ok ? traceOutcome.trace.events : []
  const clampedStep = events.length === 0 ? 0 : Math.min(stepCursor, events.length - 1)
  const snapshot = useMemo(() => {
    if (!traceOutcome || !traceOutcome.ok) return null
    return reconstructStateAtStep(traceOutcome.trace, applyUniversalEvent, clampedStep)
  }, [traceOutcome, clampedStep])

  return (
    <Card variant="framed" data-testid="reversal-recursion-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Recursive Call-Stack Frame &amp; Base-Case Explorer
          </strong>
          {snapshot && (
            <Badge tone="information">
              Active frames: {snapshot.state.recursionFrames.length} · Peak depth:{" "}
              {snapshot.state.metrics.maxRecursionDepth}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-memory-config-bar">
            <label className="rabit-memory-config-field" style={{ flex: "1 1 200px" }}>
              <span>Array values</span>
              <Input
                value={rawArray}
                onChange={(e) => {
                  setRawArray(e.target.value)
                  setStepCursor(0)
                }}
                aria-label="Recursion explorer array"
              />
            </label>
            <div style={{ display: "flex", gap: "0.4rem", alignItems: "flex-end" }}>
              <Button
                size="sm"
                variant="secondary"
                disabled={clampedStep <= 0}
                onClick={() => setStepCursor((c) => Math.max(0, c - 1))}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={clampedStep >= events.length - 1}
                onClick={() => setStepCursor((c) => Math.min(events.length - 1, c + 1))}
              >
                Next
              </Button>
            </div>
          </div>

          {snapshot && <CallStackRenderer state={snapshot.state} />}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ReversalStrategyComparison() {
  const [rawArray, setRawArray] = useState("10, 20, 30, 40, 50, 60, 70")
  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 16, integerOnly: true }),
    [rawArray],
  )

  const runs = useMemo(() => {
    if (!parsed.ok) return null
    const strategies: ReversalStrategy[] = ["iterative", "recursive", "out-of-place"]
    return strategies.map((strategy) => {
      const res = generateExecutionTrace(arrayReversalAlgorithm, {
        values: parsed.values,
        capacity: Math.max(parsed.values.length, 4),
        strategy,
        rangeMode: { kind: "full" },
      })
      if (!res.ok) return null
      return {
        strategy,
        metrics: res.trace.finalState.metrics,
        rev: res.trace.finalState.arrayReversalState,
      }
    })
  }, [parsed])

  return (
    <Card variant="framed" data-testid="reversal-strategy-comparison">
      <CardHeader>
        <strong style={{ fontSize: "0.95rem" }}>
          Three-Strategy Execution Comparison (Live Traces)
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <label className="rabit-memory-config-field">
            <span>Input array</span>
            <Input
              value={rawArray}
              onChange={(e) => setRawArray(e.target.value)}
              aria-label="Strategy comparison array"
            />
          </label>
          {runs && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "0.4rem" }}>Strategy</th>
                    <th style={{ padding: "0.4rem" }}>Swaps</th>
                    <th style={{ padding: "0.4rem" }}>Reads</th>
                    <th style={{ padding: "0.4rem" }}>Writes</th>
                    <th style={{ padding: "0.4rem" }}>Aux Writes</th>
                    <th style={{ padding: "0.4rem" }}>Stack Depth</th>
                    <th style={{ padding: "0.4rem" }}>Input A Preserved?</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((row) =>
                    row ? (
                      <tr key={row.strategy} style={{ borderBottom: "1px solid var(--border-inner)" }}>
                        <td style={{ padding: "0.4rem", fontWeight: 600 }}>{row.strategy}</td>
                        <td style={{ padding: "0.4rem" }}>{row.metrics.swaps}</td>
                        <td style={{ padding: "0.4rem" }}>{row.metrics.reads}</td>
                        <td style={{ padding: "0.4rem" }}>{row.metrics.writes}</td>
                        <td style={{ padding: "0.4rem" }}>{row.metrics.auxiliaryWrites}</td>
                        <td style={{ padding: "0.4rem" }}>{row.metrics.maxRecursionDepth}</td>
                        <td style={{ padding: "0.4rem" }}>
                          {row.strategy === "out-of-place" ? "Yes (immutable A)" : "No (in-place)"}
                        </td>
                      </tr>
                    ) : null,
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

const DOUBLE_REVERSAL_SAMPLE = [4, 7, 4, 9, 2]
const MISTAKES_DEMO_INPUT = [10, 20, 30, 40, 50]

export function DoubleReversalDemo() {
  const [stage, setStage] = useState<0 | 1 | 2>(0)

  const snapshots = useMemo(() => {
    const slots = createOccupiedStorage(DOUBLE_REVERSAL_SAMPLE, 5, "el")
    const capture = () =>
      slots.map((s) =>
        s.kind === "occupied"
          ? { id: s.element.id, value: s.element.value }
          : null,
      )
    const s0 = capture()
    const noopCtx = {
      record: (d: ExecutionEventDraft) =>
        ({ ...d, stepIndex: 0, timestampMs: 0 }) as unknown as ExecutionEvent,
    }
    for (const _ of reverseRangeKernel({
      slots,
      logicalLength: 5,
      start: 0,
      end: 4,
      strategy: "iterative",
      context: noopCtx as never,
    })) {
      void _
    }
    const s1 = capture()
    for (const _ of reverseRangeKernel({
      slots,
      logicalLength: 5,
      start: 0,
      end: 4,
      strategy: "iterative",
      context: noopCtx as never,
    })) {
      void _
    }
    const s2 = capture()
    return [s0, s1, s2] as const
  }, [])

  const current = snapshots[stage]

  return (
    <Card variant="framed" data-testid="double-reversal-demo">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Involution Proof: reverse(reverse(A)) = A (Including Duplicate Identities!)
          </strong>
          <Badge tone={stage === 2 ? "success" : "information"}>
            {stage === 0 ? "Original A" : stage === 1 ? "After 1st reverse" : "After 2nd reverse (restored)"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {current.map((item, idx) => (
              <div
                key={`dbl-${idx}`}
                style={{
                  minWidth: "60px",
                  padding: "0.45rem 0.55rem",
                  borderRadius: "8px",
                  border:
                    stage === 2
                      ? "1.5px solid var(--viz-state-done)"
                      : "1px solid var(--border)",
                  textAlign: "center",
                  background: "var(--surface)",
                }}
              >
                <div style={{ fontSize: "0.66rem", color: "var(--text-secondary)" }}>[{idx}]</div>
                <div style={{ fontWeight: 700 }}>{item?.value}</div>
                <div style={{ fontSize: "0.64rem", color: "var(--viz-state-active)" }}>
                  {item?.id}
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={stage === 0 ? "primary" : "outline"}
              onClick={() => setStage(0)}
            >
              0. Original [4(el-0), 7, 4(el-2), 9, 2]
            </Button>
            <Button
              size="sm"
              variant={stage === 1 ? "primary" : "outline"}
              onClick={() => setStage(1)}
            >
              1. First reverse()
            </Button>
            <Button
              size="sm"
              variant={stage === 2 ? "primary" : "outline"}
              onClick={() => setStage(2)}
            >
              2. Second reverse()
            </Button>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ReversalMistakesDemo() {
  const [bugKind, setBugKind] = useState<"missing-temp" | "full-loop" | "self-swap">(
    "missing-temp",
  )

  const result = useMemo(() => {
    const arr = [...MISTAKES_DEMO_INPUT]
    if (bugKind === "missing-temp") {
      let l = 0
      let r = arr.length - 1
      while (l < r) {
        arr[l] = arr[r]!
        arr[r] = arr[l]! // bug: lost original arr[l]
        l++
        r--
      }
      return {
        output: arr,
        diagnosis:
          "Writing A[left] = A[right] without temp destroys original A[left], turning [10,20,30,40,50] into mirrored palindrome [50,40,30,40,50].",
      }
    }
    if (bugKind === "full-loop") {
      for (let i = 0; i < arr.length; i++) {
        const j = arr.length - 1 - i
        const t = arr[i]!
        arr[i] = arr[j]!
        arr[j] = t
      }
      return {
        output: arr,
        diagnosis:
          "Iterating i from 0 to n - 1 swaps every pair twice, completely undoing the reversal and returning unchanged [10,20,30,40,50].",
      }
    }
    return {
      output: [...MISTAKES_DEMO_INPUT].reverse(),
      diagnosis:
        "Using condition left <= right executes a redundant self-swap when left == right == 2 (A[2] <-> A[2]), wasting 2 reads, 2 writes, and 1 temp assignment.",
    }
  }, [bugKind])

  return (
    <Card variant="framed" data-testid="reversal-mistakes-demo">
      <CardHeader>
        <strong style={{ fontSize: "0.95rem" }}>
          Common Implementation Pitfalls (Interactive Failure Tracer)
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={bugKind === "missing-temp" ? "primary" : "secondary"}
              onClick={() => setBugKind("missing-temp")}
            >
              Missing temp variable
            </Button>
            <Button
              size="sm"
              variant={bugKind === "full-loop" ? "primary" : "secondary"}
              onClick={() => setBugKind("full-loop")}
            >
              Swapping full 0..n-1 loop
            </Button>
            <Button
              size="sm"
              variant={bugKind === "self-swap" ? "primary" : "secondary"}
              onClick={() => setBugKind("self-swap")}
            >
              left &lt;= right self-swap
            </Button>
          </div>
          <InlineMessage variant="warning">
            Input [{MISTAKES_DEMO_INPUT.join(", ")}] produced [{result.output.join(", ")}] — {result.diagnosis}
          </InlineMessage>
        </Stack>
      </CardContent>
    </Card>
  )
}
