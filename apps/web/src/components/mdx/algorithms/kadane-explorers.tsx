"use client"

import {
  applyUniversalEvent,
  computeCandidateSubarrayCount,
  computeCubicOperationCount,
  computeKadaneElementReads,
  computeQuadraticOperationCount,
  evaluateObjectiveTransition,
  formatKadaneRange,
  generateExecutionTrace,
  kadaneAlgorithm,
  type KadaneInput,
  type KadaneVariant,
  type KadaneVisualizationState,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Stack, Text } from "@rabit/ui"
import { useEffect, useMemo, useState } from "react"
import { DPStateTable } from "@/features/algorithms/arrays/components/dp-state-table"

function useKadaneTrace(input: Partial<KadaneInput>) {
  const computed = useMemo(() => {
    const out = generateExecutionTrace(kadaneAlgorithm, input)
    if (!out.ok) {
      return {
        states: [] as UniversalVisualizationState[],
        totalSteps: 0,
      }
    }
    const states: UniversalVisualizationState[] = [out.trace.initialState]
    let cur = out.trace.initialState
    for (const ev of out.trace.events) {
      cur = applyUniversalEvent(cur, ev)
      states.push(cur)
    }
    return {
      states,
      totalSteps: states.length,
    }
  }, [input])

  const [stepIdx, setStepIdx] = useState(0)
  const boundedStep =
    computed.totalSteps > 0 ? Math.min(stepIdx, computed.totalSteps - 1) : 0
  const state = computed.states[boundedStep]
  const kd = state?.kadaneState as KadaneVisualizationState | undefined
  const finalKd = computed.states[computed.totalSteps - 1]?.kadaneState as
    | KadaneVisualizationState
    | undefined

  return {
    totalSteps: computed.totalSteps,
    stepIdx: boundedStep,
    setStepIdx,
    state,
    kd,
    finalKd,
  }
}

export function KadaneRecurrenceExplorer() {
  const [objective, setObjective] = useState<"maximum" | "minimum">("maximum")
  const [prevCurrent, setPrevCurrent] = useState(-2)
  const [incoming, setIncoming] = useState(4)

  const outcome = evaluateObjectiveTransition(
    objective,
    incoming,
    prevCurrent,
    1,
    3,
  )

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={objective === "maximum" ? "primary" : "outline"}
              onClick={() => setObjective("maximum")}
            >
              Maximum (dp)
            </Button>
            <Button
              size="sm"
              variant={objective === "minimum" ? "primary" : "outline"}
              onClick={() => setObjective("minimum")}
            >
              Minimum (dpMin)
            </Button>
          </div>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPrevCurrent(-5)
                setIncoming(4)
              }}
            >
              Harmful prefix (-5, 4)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPrevCurrent(0)
                setIncoming(2)
              }}
            >
              Equal tie (0, 2)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPrevCurrent(5)
                setIncoming(1)
              }}
            >
              Helpful prefix (5, 1)
            </Button>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ display: "flex", gap: "0.35rem", alignItems: "center", fontSize: "0.85rem" }}>
            <strong>Previous sum:</strong>
            <Button size="sm" variant="outline" onClick={() => setPrevCurrent((v) => v - 1)}>
              -
            </Button>
            <code>{prevCurrent}</code>
            <Button size="sm" variant="outline" onClick={() => setPrevCurrent((v) => v + 1)}>
              +
            </Button>
          </label>
          <label style={{ display: "flex", gap: "0.35rem", alignItems: "center", fontSize: "0.85rem" }}>
            <strong>Incoming A[i]:</strong>
            <Button size="sm" variant="outline" onClick={() => setIncoming((v) => v - 1)}>
              -
            </Button>
            <code>{incoming}</code>
            <Button size="sm" variant="outline" onClick={() => setIncoming((v) => v + 1)}>
              +
            </Button>
          </label>
        </div>

        <InsetPanel style={{ padding: "0.75rem" }}>
          <Stack gap={8}>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <Badge tone={outcome.decision === "restart" ? "success" : "note"}>
                Restart = {outcome.restartCandidate}
              </Badge>
              <Badge tone={outcome.decision === "extend" ? "success" : "note"}>
                Extend = {prevCurrent} + ({incoming}) = {outcome.extendCandidate}
              </Badge>
              <Badge tone="information">
                Next = {outcome.nextCurrent} ({outcome.decision})
              </Badge>
            </div>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              {outcome.reason}
            </Text>
          </Stack>
        </InsetPanel>
      </div>
    </Card>
  )
}

export function KadaneDpTableExplorer() {
  const [mode, setMode] = useState<"maximum-subarray" | "minimum-subarray">("maximum-subarray")
  const [playing, setPlaying] = useState(false)

  const input = useMemo<Partial<KadaneInput>>(
    () => ({
      mode,
      variant: "dp-table",
      values:
        mode === "maximum-subarray"
          ? [-2, 1, -3, 4, -1, 2, 1, -5, 4]
          : [3, -4, 2, -3, -1, 7, -5],
    }),
    [mode],
  )
  const { totalSteps, stepIdx, setStepIdx, kd } = useKadaneTrace(input)

  useEffect(() => {
    if (!playing || stepIdx >= totalSteps - 1) return
    const timer = setTimeout(() => {
      setStepIdx((s) => {
        const next = Math.min(totalSteps - 1, s + 1)
        if (next >= totalSteps - 1) {
          setPlaying(false)
        }
        return next
      })
    }, 550)
    return () => clearTimeout(timer)
  }, [playing, stepIdx, totalSteps, setStepIdx])

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={mode === "maximum-subarray" ? "primary" : "outline"}
              onClick={() => {
                setPlaying(false)
                setMode("maximum-subarray")
                setStepIdx(0)
              }}
            >
              Classic Max DP Table
            </Button>
            <Button
              size="sm"
              variant={mode === "minimum-subarray" ? "primary" : "outline"}
              onClick={() => {
                setPlaying(false)
                setMode("minimum-subarray")
                setStepIdx(0)
              }}
            >
              Minimum DP Table
            </Button>
          </div>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", alignItems: "center" }}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                setStepIdx(0)
              }}
              disabled={stepIdx === 0}
            >
              Reset
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? "Pause" : "Autoplay"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                setStepIdx((i) => Math.max(0, i - 1))
              }}
              disabled={stepIdx === 0}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setPlaying(false)
                setStepIdx((i) => Math.min(totalSteps - 1, i + 1))
              }}
              disabled={stepIdx >= totalSteps - 1}
            >
              Next step
            </Button>
            <Badge tone="note">
              Step {stepIdx + 1} / {Math.max(1, totalSteps)}
            </Badge>
          </div>
        </div>

        {kd && (
          <Stack gap={12}>
            <DPStateTable
              values={kd.values}
              dpTable={kd.dpTable}
              startsTable={kd.startsTable}
              activeIndex={kd.activeIndex}
              dependencyIndex={kd.dependencyIndex}
              bestRange={kd.bestRange}
            />
            <InsetPanel style={{ padding: "0.75rem" }}>
              <Text variant="body" style={{ fontSize: "0.875rem" }}>
                <strong>{kd.lastOperationDetails?.title}:</strong>{" "}
                {kd.lastOperationDetails?.detail}
              </Text>
              <Text variant="body" style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                DP writes: {kd.metrics.dpWrites} · Start writes: {kd.metrics.startTableWrites} ·
                Global best: {kd.bestSum ?? "—"} at {formatKadaneRange(kd.bestRange)}
              </Text>
            </InsetPanel>
          </Stack>
        )}
      </div>
    </Card>
  )
}

export function KadaneCircularExplorer() {
  const [preset, setPreset] = useState<"wrap" | "complement" | "negative" | "tie">("complement")
  const [viewMode, setViewMode] = useState<"circular" | "linear">("circular")

  const input = useMemo<Partial<KadaneInput>>(() => {
    const map: Record<typeof preset, number[]> = {
      wrap: [5, -3, 5],
      complement: [8, -1, -3, 8],
      negative: [-3, -2, -5],
      tie: [3, -2, 2, -3],
    }
    return {
      mode: viewMode === "circular" ? "maximum-circular-subarray" : "maximum-subarray",
      values: map[preset],
    }
  }, [preset, viewMode])

  const { finalKd } = useKadaneTrace(input)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={preset === "complement" ? "primary" : "outline"}
              onClick={() => setPreset("complement")}
            >
              [8, -1, -3, 8]
            </Button>
            <Button
              size="sm"
              variant={preset === "wrap" ? "primary" : "outline"}
              onClick={() => setPreset("wrap")}
            >
              [5, -3, 5]
            </Button>
            <Button
              size="sm"
              variant={preset === "negative" ? "primary" : "outline"}
              onClick={() => setPreset("negative")}
            >
              [-3, -2, -5]
            </Button>
            <Button
              size="sm"
              variant={preset === "tie" ? "primary" : "outline"}
              onClick={() => setPreset("tie")}
            >
              [3, -2, 2, -3]
            </Button>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setViewMode((v) => (v === "circular" ? "linear" : "circular"))}
          >
            Mode: {viewMode}
          </Button>
        </div>

        {finalKd && (
          <InsetPanel style={{ padding: "0.75rem" }}>
            {viewMode === "circular" && finalKd.circularState ? (
              <Stack gap={8}>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <Badge tone="note">Total T = {finalKd.circularState.totalSum}</Badge>
                  <Badge tone="information">Linear M = {finalKd.circularState.linearMaxSum}</Badge>
                  <Badge tone="warning">
                    Excluded min m = {finalKd.circularState.linearMinSum} (
                    {formatKadaneRange(finalKd.circularState.excludedRange)})
                  </Badge>
                  <Badge
                    tone={finalKd.circularState.complementRejected ? "danger" : "success"}
                  >
                    {finalKd.circularState.complementRejected
                      ? "Complement rejected (empty)"
                      : `T - m = ${finalKd.circularState.complementSum}`}
                  </Badge>
                </div>
                <Text variant="body" style={{ fontSize: "0.875rem" }}>
                  <strong>Result:</strong> sum = {finalKd.circularResult?.sum}, segments ={" "}
                  {finalKd.circularResult?.segments.map((s) => formatKadaneRange(s)).join(" -> ")}
                  , wraps = {String(finalKd.circularResult?.wraps)}
                </Text>
              </Stack>
            ) : (
              <Text variant="body" style={{ fontSize: "0.875rem" }}>
                <strong>Linear Maximum:</strong> sum = {finalKd.linearResult?.sum} at{" "}
                {formatKadaneRange(finalKd.linearResult ?? null)}
              </Text>
            )}
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function KadaneComplexityExplorer() {
  const [n, setN] = useState(16)
  const cubicReads = computeCubicOperationCount(n)
  const quadReads = computeQuadraticOperationCount(n)
  const candCount = computeCandidateSubarrayCount(n)
  const kadaneReads = computeKadaneElementReads(n)
  const maxLog = Math.log10(Math.max(10, cubicReads))

  const rows = [
    { label: "Cubic Brute Force n(n+1)(n+2)/6", ops: cubicReads, bound: "Θ(n³)" },
    { label: "Quadratic Accumulation n(n+1)/2", ops: quadReads, bound: "Θ(n²)" },
    { label: "Canonical Kadane (linear reads)", ops: kadaneReads, bound: "Θ(n)" },
  ]

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Exact Theoretical Element Reads (log₁₀ scale)</strong>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            {[5, 10, 16, 32, 64, 128].map((val) => (
              <Button
                key={val}
                size="sm"
                variant={n === val ? "primary" : "outline"}
                onClick={() => setN(val)}
              >
                n = {val}
              </Button>
            ))}
          </div>
        </div>
        <Text variant="body" style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          Nonempty candidates: <code>{n}({n}+1)/2 = {candCount.toLocaleString()}</code>
        </Text>
        <div style={{ display: "grid", gap: "0.5rem" }}>
          {rows.map((r) => {
            const pct = Math.max(4, (Math.log10(Math.max(1, r.ops)) / maxLog) * 100)
            return (
              <InsetPanel key={r.label} style={{ padding: "0.6rem 0.8rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", gap: "0.4rem", flexWrap: "wrap" }}>
                  <strong>{r.label}</strong>
                  <span>
                    <Badge tone="note">{r.bound}</Badge> <code>{r.ops.toLocaleString()}</code> reads
                  </span>
                </div>
                <div style={{ marginTop: "0.35rem", height: "8px", borderRadius: "4px", background: "var(--bg-canvas)" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${pct}%`,
                      borderRadius: "4px",
                      background: "var(--accent-primary)",
                    }}
                  />
                </div>
              </InsetPanel>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

export function KadaneMemoryExplorer() {
  const classicOut = generateExecutionTrace(kadaneAlgorithm, {
    values: [-2, 1, -3, 4, -1, 2, 1, -5, 4],
    variant: "space-optimized",
  })
  const kd = classicOut.ok
    ? (classicOut.trace.finalState.kadaneState as KadaneVisualizationState)
    : undefined

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.7rem" }}>
        <strong>Kernel Workspace: Θ(n) DP Table vs Θ(1) Scalar State</strong>
        <div style={{ display: "grid", gap: "0.55rem", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <InsetPanel style={{ padding: "0.75rem" }}>
            <Stack gap={8}>
              <Badge tone="warning">DP Table · Θ(n)</Badge>
              <Text variant="body" style={{ fontSize: "0.85rem" }}>
                2 × n logical array slots (<code>dp[0..n-1]</code> and{" "}
                <code>starts[0..n-1]</code>) plus scalar trackers.
              </Text>
            </Stack>
          </InsetPanel>
          <InsetPanel style={{ padding: "0.75rem" }}>
            <Stack gap={8}>
              <Badge tone="success">Space-Optimized · Θ(1)</Badge>
              <Text variant="body" style={{ fontSize: "0.85rem" }}>
                Five principal scalar variables regardless of n:{" "}
                <code>currentSum={kd?.currentSum ?? 5}</code>,{" "}
                <code>curStart={kd?.currentRange?.start ?? 3}</code>,{" "}
                <code>bestSum={kd?.bestSum ?? 6}</code>,{" "}
                <code>best=[{kd?.bestRange?.start ?? 3},{kd?.bestRange?.endExclusive ?? 7})</code>.
              </Text>
              <Text variant="body" style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                Educational trace history belongs strictly to trace presentation, never kernel memory.
              </Text>
            </Stack>
          </InsetPanel>
        </div>
      </div>
    </Card>
  )
}

const KADANE_COMPARISON_VARIANTS: Array<{ id: KadaneVariant; label: string }> = [
  { id: "cubic-brute-force", label: "Cubic Θ(n³)" },
  { id: "quadratic-brute-force", label: "Quadratic Θ(n²)" },
  { id: "divide-and-conquer", label: "Divide & Conquer Θ(n log n)" },
  { id: "dp-table", label: "DP Table Θ(n)" },
  { id: "space-optimized", label: "Space-Optimized Kadane Θ(n)" },
  { id: "prefix-minimum", label: "Prefix-Minimum Θ(n)" },
]

export function KadaneComparisonWorkspace() {
  const sample = useMemo(() => [-2, 1, -3, 4, -1, 2, 1, -5, 4], [])

  const results = useMemo(
    () =>
      KADANE_COMPARISON_VARIANTS.map((v) => {
        const out = generateExecutionTrace(kadaneAlgorithm, {
          mode: "maximum-subarray",
          variant: v.id,
          values: sample,
        })
        const kd = out.ok
          ? (out.trace.finalState.kadaneState as KadaneVisualizationState)
          : undefined
        return {
          ...v,
          kd,
        }
      }),
    [sample],
  )

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.65rem" }}>
        <strong>Measured Comparison on [-2, 1, -3, 4, -1, 2, 1, -5, 4] (n = 9)</strong>
        <div style={{ overflowX: "auto" }}>
          <table className="rabit-tp-candidate-table">
            <thead>
              <tr>
                <th>Approach</th>
                <th>Reads</th>
                <th>Adds/Subs</th>
                <th>Comparisons</th>
                <th>Max Depth</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id}>
                  <td>{r.label}</td>
                  <td>{r.kd?.metrics.elementReads ?? "—"}</td>
                  <td>
                    {(r.kd?.metrics.additions ?? 0) + (r.kd?.metrics.subtractions ?? 0)}
                  </td>
                  <td>
                    {(r.kd?.metrics.transitionComparisons ?? 0) +
                      (r.kd?.metrics.globalBestComparisons ?? 0)}
                  </td>
                  <td>{r.kd?.metrics.peakRecursionDepth ?? 0}</td>
                  <td>
                    {r.kd?.linearResult
                      ? `${r.kd.linearResult.sum} @ ${formatKadaneRange(r.kd.linearResult)}`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  )
}
