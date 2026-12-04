"use client"

import {
  applyUniversalEvent,
  formatHalfOpenRange,
  generateExecutionTrace,
  getSlidingWindowPhaseLabel,
  slidingWindowAlgorithm,
  type SlidingWindowInput,
  type SlidingWindowMode,
  type SlidingWindowVisualizationState,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Stack, Text } from "@rabit/ui"
import { useMemo, useState } from "react"

function useTraceNavigator(input: Partial<SlidingWindowInput>) {
  const computed = useMemo(() => {
    const out = generateExecutionTrace(slidingWindowAlgorithm, input)
    if (!out.ok) {
      return {
        states: [] as UniversalVisualizationState[],
        descriptions: [] as string[],
        totalSteps: 0,
      }
    }
    const states: UniversalVisualizationState[] = [out.trace.initialState]
    const descriptions: string[] = ["Initial execution state"]
    let cur = out.trace.initialState
    for (const ev of out.trace.events) {
      cur = applyUniversalEvent(cur, ev)
      states.push(cur)
      descriptions.push(
        "message" in ev && typeof ev.message === "string" ? ev.message : ev.type,
      )
    }
    return {
      states,
      descriptions,
      totalSteps: states.length,
    }
  }, [input])

  const [stepIdx, setStepIdx] = useState(0)
  const boundedStep =
    computed.totalSteps > 0 ? Math.min(stepIdx, computed.totalSteps - 1) : 0
  const currentState = computed.states[boundedStep]
  const sw = currentState?.slidingWindowState as
    | SlidingWindowVisualizationState
    | undefined

  return {
    totalSteps: computed.totalSteps,
    stepIdx: boundedStep,
    setStepIdx,
    description: computed.descriptions[boundedStep] ?? "",
    sw,
  }
}

function TraceStepHeader({
  stepIdx,
  totalSteps,
  onPrev,
  onNext,
  onReset,
}: {
  stepIdx: number
  totalSteps: number
  onPrev: () => void
  onNext: () => void
  onReset: () => void
}) {
  return (
    <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
      <Button size="sm" variant="outline" onClick={onReset} disabled={stepIdx === 0}>
        Reset
      </Button>
      <Button size="sm" variant="outline" onClick={onPrev} disabled={stepIdx === 0}>
        Prev
      </Button>
      <Button
        size="sm"
        variant="primary"
        onClick={onNext}
        disabled={stepIdx >= totalSteps - 1}
      >
        Next step
      </Button>
      <Badge tone="note">
        Step {stepIdx + 1} / {Math.max(1, totalSteps)}
      </Badge>
    </div>
  )
}

export function SwRollingSumExplorer() {
  const [mode, setMode] = useState<
    "maximum-fixed-sum" | "minimum-fixed-sum" | "maximum-average"
  >("maximum-fixed-sum")
  const input = useMemo<Partial<SlidingWindowInput>>(
    () => ({
      mode,
      values: [2, 1, 5, 1, 3, 2],
      windowSize: 3,
    }),
    [mode],
  )
  const { totalSteps, stepIdx, setStepIdx, description, sw } = useTraceNavigator(input)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div
          style={{
            display: "flex",
            gap: "0.45rem",
            flexWrap: "wrap",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={mode === "maximum-fixed-sum" ? "primary" : "outline"}
              onClick={() => {
                setMode("maximum-fixed-sum")
                setStepIdx(0)
              }}
            >
              Max fixed sum
            </Button>
            <Button
              size="sm"
              variant={mode === "minimum-fixed-sum" ? "primary" : "outline"}
              onClick={() => {
                setMode("minimum-fixed-sum")
                setStepIdx(0)
              }}
            >
              Min fixed sum
            </Button>
            <Button
              size="sm"
              variant={mode === "maximum-average" ? "primary" : "outline"}
              onClick={() => {
                setMode("maximum-average")
                setStepIdx(0)
              }}
            >
              Max average (single division)
            </Button>
          </div>

          <TraceStepHeader
            stepIdx={stepIdx}
            totalSteps={totalSteps}
            onReset={() => setStepIdx(0)}
            onPrev={() => setStepIdx((i) => Math.max(0, i - 1))}
            onNext={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
          />
        </div>

        {sw && (
          <Stack gap={12}>
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {sw.values.map((val, idx) => {
                const inWindow =
                  idx >= sw.activeRange.start && idx < sw.activeRange.endExclusive
                const isIncoming = sw.incomingIndex === idx
                const isOutgoing = sw.outgoingIndex === idx
                return (
                  <div
                    key={idx}
                    className={[
                      "rabit-sw-cell",
                      inWindow ? "is-window" : "",
                      isIncoming ? "is-incoming" : "",
                      isOutgoing ? "is-outgoing" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={{
                      minWidth: "46px",
                      padding: "0.45rem 0.55rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-default)",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{val}</div>
                    <div style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>
                      [{idx}]
                    </div>
                  </div>
                )
              })}
            </div>

            <InsetPanel style={{ padding: "0.75rem" }}>
              <Stack gap={8}>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <Badge tone="information">{getSlidingWindowPhaseLabel(sw.phase)}</Badge>
                  <Badge tone="note">Active {formatHalfOpenRange(sw.activeRange)}</Badge>
                  {sw.bestRange && (
                    <Badge tone="success">Best {formatHalfOpenRange(sw.bestRange)}</Badge>
                  )}
                </div>
                <Text variant="body" style={{ fontSize: "0.875rem" }}>
                  <strong>{sw.lastOperationDetails?.title ?? description}</strong>
                  {sw.lastOperationDetails?.formula
                    ? ` · ${sw.lastOperationDetails.formula}`
                    : ""}
                </Text>
                <Text
                  variant="body"
                  style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
                >
                  Reads: {sw.metrics.elementReads} · Additions: {sw.metrics.additions} ·
                  Subtractions: {sw.metrics.subtractions} · Divisions:{" "}
                  {sw.metrics.divisions} · Current sum: {sw.currentSum ?? "—"} · Best:{" "}
                  {sw.bestSum ?? "—"}
                </Text>
              </Stack>
            </InsetPanel>
          </Stack>
        )}
      </div>
    </Card>
  )
}

export function SwVariableWindowExplorer() {
  const [preset, setPreset] = useState<"min-subarray" | "max-ones" | "unique-jump">(
    "min-subarray",
  )

  const input = useMemo<Partial<SlidingWindowInput>>(() => {
    if (preset === "min-subarray") {
      return {
        mode: "minimum-subarray-sum",
        values: [2, 3, 1, 2, 4, 3],
        targetSum: 7,
      }
    }
    if (preset === "max-ones") {
      return {
        mode: "maximum-consecutive-ones",
        values: [1, 1, 0, 0, 1, 1, 1, 0, 1],
        budgetK: 2,
      }
    }
    return {
      mode: "longest-unique-substring",
      variant: "last-seen-jump",
      textInput: "abcabcbb",
    }
  }, [preset])

  const { totalSteps, stepIdx, setStepIdx, description, sw } = useTraceNavigator(input)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div
          style={{
            display: "flex",
            gap: "0.45rem",
            flexWrap: "wrap",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={preset === "min-subarray" ? "primary" : "outline"}
              onClick={() => {
                setPreset("min-subarray")
                setStepIdx(0)
              }}
            >
              Min Subarray (&ge; 7)
            </Button>
            <Button
              size="sm"
              variant={preset === "max-ones" ? "primary" : "outline"}
              onClick={() => {
                setPreset("max-ones")
                setStepIdx(0)
              }}
            >
              Max Consecutive Ones (K=2)
            </Button>
            <Button
              size="sm"
              variant={preset === "unique-jump" ? "primary" : "outline"}
              onClick={() => {
                setPreset("unique-jump")
                setStepIdx(0)
              }}
            >
              Unique Substring (Jump)
            </Button>
          </div>

          <TraceStepHeader
            stepIdx={stepIdx}
            totalSteps={totalSteps}
            onReset={() => setStepIdx(0)}
            onPrev={() => setStepIdx((i) => Math.max(0, i - 1))}
            onNext={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
          />
        </div>

        {sw && (
          <Stack gap={12}>
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {(sw.isTextMode ? sw.symbols : sw.values).map((item, idx) => {
                const inWindow =
                  idx >= sw.activeRange.start && idx < sw.activeRange.endExclusive
                return (
                  <div
                    key={idx}
                    className={["rabit-sw-cell", inWindow ? "is-window" : ""]
                      .filter(Boolean)
                      .join(" ")}
                    style={{
                      minWidth: "40px",
                      padding: "0.4rem 0.5rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-default)",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{String(item)}</div>
                    <div style={{ fontSize: "0.7rem", color: "var(--text-tertiary)" }}>
                      [{idx}]
                    </div>
                  </div>
                )
              })}
            </div>

            <InsetPanel style={{ padding: "0.75rem" }}>
              <Text variant="body" style={{ fontSize: "0.875rem" }}>
                <strong>{getSlidingWindowPhaseLabel(sw.phase)}:</strong>{" "}
                {sw.lastOperationDetails?.detail ?? description}
              </Text>
              <Text
                variant="body"
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                Window {formatHalfOpenRange(sw.activeRange)} · Expansions:{" "}
                {sw.metrics.windowExpansions} · Contractions: {sw.metrics.windowContractions}{" "}
                · Best: {sw.bestRange ? formatHalfOpenRange(sw.bestRange) : "—"}
              </Text>
            </InsetPanel>
          </Stack>
        )}
      </div>
    </Card>
  )
}

export function SwFrequencyExplorer() {
  const [variant, setVariant] = useState<"exact-frequency" | "historical-max">(
    "historical-max",
  )
  const [mode, setMode] = useState<
    "character-replacement" | "at-most-k-distinct" | "exactly-k-distinct"
  >("character-replacement")

  const input = useMemo<Partial<SlidingWindowInput>>(() => {
    if (mode === "character-replacement") {
      return {
        mode: "character-replacement",
        variant,
        textInput: "AABABBA",
        budgetK: 1,
      }
    }
    return {
      mode,
      textInput: "araaci",
      distinctLimit: 2,
    }
  }, [mode, variant])

  const { totalSteps, stepIdx, setStepIdx, sw } = useTraceNavigator(input)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div
          style={{
            display: "flex",
            gap: "0.45rem",
            flexWrap: "wrap",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={mode === "character-replacement" ? "primary" : "outline"}
              onClick={() => {
                setMode("character-replacement")
                setStepIdx(0)
              }}
            >
              Character replacement
            </Button>
            <Button
              size="sm"
              variant={mode === "at-most-k-distinct" ? "primary" : "outline"}
              onClick={() => {
                setMode("at-most-k-distinct")
                setStepIdx(0)
              }}
            >
              At most K distinct
            </Button>
            <Button
              size="sm"
              variant={mode === "exactly-k-distinct" ? "primary" : "outline"}
              onClick={() => {
                setMode("exactly-k-distinct")
                setStepIdx(0)
              }}
            >
              Exactly K distinct
            </Button>
            {mode === "character-replacement" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setVariant((v) =>
                    v === "historical-max" ? "exact-frequency" : "historical-max",
                  )
                  setStepIdx(0)
                }}
              >
                Variant: {variant}
              </Button>
            )}
          </div>

          <TraceStepHeader
            stepIdx={stepIdx}
            totalSteps={totalSteps}
            onReset={() => setStepIdx(0)}
            onPrev={() => setStepIdx((i) => Math.max(0, i - 1))}
            onNext={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
          />
        </div>

        {sw && (
          <Stack gap={12}>
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {sw.frequencies.length === 0 ? (
                <Badge tone="note">Frequency map empty</Badge>
              ) : (
                sw.frequencies.map((entry) => (
                  <Badge key={entry.key} tone="information">
                    {entry.key}: {entry.count}
                  </Badge>
                ))
              )}
            </div>
            <InsetPanel style={{ padding: "0.75rem" }}>
              <Text variant="body" style={{ fontSize: "0.875rem" }}>
                <strong>{sw.lastOperationDetails?.title}</strong> ·{" "}
                {sw.lastOperationDetails?.formula}
              </Text>
              <Text
                variant="body"
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                Window {formatHalfOpenRange(sw.activeRange)} · Historical max freq:{" "}
                {sw.historicalMaxFrequency ?? "—"} · Actual max freq:{" "}
                {sw.actualMaxFrequency ?? "—"} · Live keys: {sw.frequencies.length} (peak{" "}
                {sw.metrics.peakLiveFrequencyKeys})
              </Text>
            </InsetPanel>
          </Stack>
        )}
      </div>
    </Card>
  )
}

export function SwMinWindowExplorer() {
  const [mode, setMode] = useState<
    "minimum-window-substring" | "permutation-in-string" | "find-anagrams"
  >("minimum-window-substring")

  const input = useMemo<Partial<SlidingWindowInput>>(() => {
    if (mode === "minimum-window-substring") {
      return {
        mode,
        textInput: "ADOBECODEBANC",
        patternInput: "ABC",
      }
    }
    if (mode === "permutation-in-string") {
      return {
        mode,
        textInput: "eidbaooo",
        patternInput: "ab",
      }
    }
    return {
      mode,
      textInput: "cbaebabacd",
      patternInput: "abc",
    }
  }, [mode])

  const { totalSteps, stepIdx, setStepIdx, sw } = useTraceNavigator(input)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div
          style={{
            display: "flex",
            gap: "0.45rem",
            flexWrap: "wrap",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={mode === "minimum-window-substring" ? "primary" : "outline"}
              onClick={() => {
                setMode("minimum-window-substring")
                setStepIdx(0)
              }}
            >
              Min Window Substring
            </Button>
            <Button
              size="sm"
              variant={mode === "permutation-in-string" ? "primary" : "outline"}
              onClick={() => {
                setMode("permutation-in-string")
                setStepIdx(0)
              }}
            >
              Permutation in String
            </Button>
            <Button
              size="sm"
              variant={mode === "find-anagrams" ? "primary" : "outline"}
              onClick={() => {
                setMode("find-anagrams")
                setStepIdx(0)
              }}
            >
              Find All Anagrams
            </Button>
          </div>

          <TraceStepHeader
            stepIdx={stepIdx}
            totalSteps={totalSteps}
            onReset={() => setStepIdx(0)}
            onPrev={() => setStepIdx((i) => Math.max(0, i - 1))}
            onNext={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
          />
        </div>

        {sw && (
          <InsetPanel style={{ padding: "0.75rem" }}>
            <Stack gap={8}>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                <Badge tone="information">
                  Satisfied {sw.satisfiedKinds ?? 0} / {sw.requiredKinds ?? 0}
                </Badge>
                <Badge tone="note">Window {formatHalfOpenRange(sw.activeRange)}</Badge>
                {sw.result?.bestSubstring && (
                  <Badge tone="success">Best &quot;{sw.result.bestSubstring}&quot;</Badge>
                )}
              </div>
              <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                {sw.frequencies.map((entry) => (
                  <Badge
                    key={entry.key}
                    tone={
                      entry.status === "satisfied" || entry.status === "excess"
                        ? "success"
                        : "warning"
                    }
                  >
                    {entry.key}: {entry.count}/{entry.required ?? 0}
                  </Badge>
                ))}
              </div>
              <Text
                variant="body"
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                {sw.lastOperationDetails?.detail}
              </Text>
            </Stack>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function SwDequeExplorer() {
  const [mode, setMode] = useState<"sliding-maximum" | "sliding-minimum">(
    "sliding-maximum",
  )
  const input = useMemo<Partial<SlidingWindowInput>>(
    () => ({
      mode,
      values: [1, 3, -1, -3, 5, 3, 6, 7],
      windowSize: 3,
    }),
    [mode],
  )
  const { totalSteps, stepIdx, setStepIdx, sw } = useTraceNavigator(input)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div
          style={{
            display: "flex",
            gap: "0.45rem",
            flexWrap: "wrap",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={mode === "sliding-maximum" ? "primary" : "outline"}
              onClick={() => {
                setMode("sliding-maximum")
                setStepIdx(0)
              }}
            >
              Sliding Window Maximum
            </Button>
            <Button
              size="sm"
              variant={mode === "sliding-minimum" ? "primary" : "outline"}
              onClick={() => {
                setMode("sliding-minimum")
                setStepIdx(0)
              }}
            >
              Sliding Window Minimum
            </Button>
          </div>

          <TraceStepHeader
            stepIdx={stepIdx}
            totalSteps={totalSteps}
            onReset={() => setStepIdx(0)}
            onPrev={() => setStepIdx((i) => Math.max(0, i - 1))}
            onNext={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
          />
        </div>

        {sw && (
          <Stack gap={12}>
            <div
              style={{
                display: "flex",
                gap: "0.4rem",
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <Badge tone="note">Front &rarr; Back (capacity {sw.dequeCapacity})</Badge>
              {sw.dequeEntries.map((entry) => (
                <div key={entry.index} className="rabit-sw-deque-node" data-role={entry.role}>
                  <span className="rabit-sw-deque-idx">[{entry.index}]</span>
                  <strong>{entry.value}</strong>
                </div>
              ))}
            </div>
            <InsetPanel style={{ padding: "0.75rem" }}>
              <Text variant="body" style={{ fontSize: "0.875rem" }}>
                <strong>{sw.lastOperationDetails?.title}</strong> ·{" "}
                {sw.lastOperationDetails?.formula}
              </Text>
              <Text
                variant="body"
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                Pushes: {sw.metrics.dequePushes} · Front pops: {sw.metrics.dequeFrontPops} ·
                Back pops: {sw.metrics.dequeBackPops} · Dominance comparisons:{" "}
                {sw.metrics.dominanceComparisons} · Peak deque length:{" "}
                {sw.metrics.peakDequeLength} · Outputs:{" "}
                {sw.windowOutputs.map((v) => v ?? "null").join(", ") || "—"}
              </Text>
            </InsetPanel>
          </Stack>
        )}
      </div>
    </Card>
  )
}

export function SwComplexityExplorer() {
  const rows: Array<{
    label: string
    input: Partial<SlidingWindowInput>
    time: string
    space: string
  }> = useMemo(
    () => [
      {
        label: "Fixed Rolling Sum (k = 3, n = 6)",
        input: { mode: "maximum-fixed-sum", values: [2, 1, 5, 1, 3, 2], windowSize: 3 },
        time: "Θ(n)",
        space: "Θ(1)",
      },
      {
        label: "Variable Contraction (Sum >= 7)",
        input: {
          mode: "minimum-subarray-sum",
          values: [2, 3, 1, 2, 4, 3],
          targetSum: 7,
        },
        time: "Θ(n)",
        space: "Θ(1)",
      },
      {
        label: "Min Window Substring",
        input: {
          mode: "minimum-window-substring",
          textInput: "ADOBECODEBANC",
          patternInput: "ABC",
        },
        time: "Θ(|S| + |T|)",
        space: "Θ(|Σ|)",
      },
      {
        label: "Monotonic Deque Max (k = 3, n = 8)",
        input: {
          mode: "sliding-maximum",
          values: [1, 3, -1, -3, 5, 3, 6, 7],
          windowSize: 3,
        },
        time: "Θ(n)",
        space: "Θ(k)",
      },
    ],
    [],
  )

  const measured = useMemo(
    () =>
      rows.map((row) => {
        const out = generateExecutionTrace(slidingWindowAlgorithm, row.input)
        const sw = out.ok
          ? (out.trace.finalState.slidingWindowState as SlidingWindowVisualizationState)
          : undefined
        return {
          ...row,
          events: out.ok ? out.trace.events.length : 0,
          reads: sw ? sw.metrics.elementReads + sw.metrics.characterReads : 0,
          dequeOps: sw
            ? sw.metrics.dequePushes + sw.metrics.dequeFrontPops + sw.metrics.dequeBackPops
            : 0,
          expansionsContractions: sw
            ? sw.metrics.windowExpansions + sw.metrics.windowContractions
            : 0,
        }
      }),
    [rows],
  )

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.65rem" }}>
        <strong>Measured Amortized Operations Across Families</strong>
        <div style={{ display: "grid", gap: "0.45rem" }}>
          {measured.map((item) => (
            <InsetPanel key={item.label} style={{ padding: "0.65rem 0.8rem" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                <strong>{item.label}</strong>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  <Badge tone="information">{item.time}</Badge>
                  <Badge tone="note">{item.space}</Badge>
                </div>
              </div>
              <Text
                variant="body"
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                Trace events: {item.events} · Sequence reads: {item.reads} ·
                Expand/contract ops: {item.expansionsContractions} · Deque ops:{" "}
                {item.dequeOps}
              </Text>
            </InsetPanel>
          ))}
        </div>
      </div>
    </Card>
  )
}

export function SwComparisonWorkspace() {
  const [selectedMode, setSelectedMode] = useState<SlidingWindowMode>("maximum-fixed-sum")

  const rows: Array<{
    mode: SlidingWindowMode
    family: string
    monotonicity: string
    whenToChoose: string
  }> = [
    {
      mode: "maximum-fixed-sum",
      family: "Sliding Window (Fixed)",
      monotonicity: "Exact width k; S(i+1) = S(i) - A[i] + A[i+k]",
      whenToChoose: "All contiguous windows of fixed length k",
    },
    {
      mode: "minimum-subarray-sum",
      family: "Variable Positive Window",
      monotonicity: "Non-negative values guarantee expanding never shrinks sum",
      whenToChoose: "Shortest/longest subarray under monotone positive/binary predicate",
    },
    {
      mode: "minimum-window-substring",
      family: "Frequency Coverage Window",
      monotonicity:
        "satisfiedKinds rises on expand and stays valid until required char drops",
      whenToChoose: "Smallest substring containing multiplicity of pattern T",
    },
    {
      mode: "sliding-maximum",
      family: "Monotonic Deque Window",
      monotonicity: "Indices ordered strictly by recency and monotonically by value",
      whenToChoose: "Non-invertible max/min over moving fixed width k",
    },
  ]

  const current = rows.find((r) => r.mode === selectedMode) ?? rows[0]!

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {rows.map((row) => (
            <Button
              key={row.mode}
              size="sm"
              variant={row.mode === selectedMode ? "primary" : "outline"}
              onClick={() => setSelectedMode(row.mode)}
            >
              {row.family}
            </Button>
          ))}
        </div>

        <InsetPanel style={{ padding: "0.75rem" }}>
          <Stack gap={8}>
            <strong>{current.family}</strong>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              <strong>Why linear time holds:</strong> {current.monotonicity}
            </Text>
            <Text
              variant="body"
              style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
            >
              <strong>Reach for it when:</strong> {current.whenToChoose} — contrast with
              Prefix Sum for arbitrary offline ranges and Two Pointers on sorted pairs.
            </Text>
          </Stack>
        </InsetPanel>
      </div>
    </Card>
  )
}
