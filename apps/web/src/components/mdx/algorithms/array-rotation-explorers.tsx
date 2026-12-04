"use client"

import {
  applyUniversalEvent,
  ARRAY_ROTATION_CLASSIC_VALUES,
  arrayRotationAlgorithm,
  computeGcd,
  computeRotationCostEstimate,
  computeRotationCycles,
  generateExecutionTrace,
  mapDestinationToSource,
  mapSourceToDestination,
  normalizeRotationParameters,
  parseNumericArrayText,
  reconstructStateAtStep,
  slotsToNullableItems,
  type RotationDirection,
  type RotationStrategy,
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
import { CircularArrayView } from "../../../features/algorithms/arrays/components/circular-array-view"

export function RotationMappingExplorer() {
  const [rawArray, setRawArray] = useState(
    ARRAY_ROTATION_CLASSIC_VALUES.join(", "),
  )
  const [direction, setDirection] = useState<RotationDirection>("left")
  const [distanceText, setDistanceText] = useState("3")
  const [selectedSlot, setSelectedSlot] = useState<number>(0)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 12, integerOnly: true }),
    [rawArray],
  )
  const values = useMemo(
    () => (parsed.ok && parsed.values.length > 0 ? parsed.values : [10, 20, 30, 40, 50, 60, 70, 80]),
    [parsed],
  )
  const rawDist = Math.trunc(Number(distanceText) || 0)
  const norm = useMemo(
    () =>
      normalizeRotationParameters({
        length: values.length,
        distance: rawDist,
        direction,
      }),
    [values.length, rawDist, direction],
  )
  const safeSlot = Math.min(Math.max(0, selectedSlot), values.length - 1)
  const destIdx = mapSourceToDestination(
    safeSlot,
    values.length,
    norm.effectiveLeftDistance,
    "left",
  )
  const rotatedValues = useMemo(
    () =>
      values.map((_, i) => {
        const src = mapDestinationToSource(
          i,
          values.length,
          norm.effectiveLeftDistance,
          "left",
        )
        return values[src] ?? 0
      }),
    [values, norm.effectiveLeftDistance],
  )
  const cycleSummary = useMemo(
    () => computeRotationCycles(values.length, norm.effectiveLeftDistance),
    [values.length, norm.effectiveLeftDistance],
  )

  return (
    <Card variant="framed" data-testid="rotation-mapping-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Interactive Circular Mapping &amp; Normalization Explorer
          </strong>
          <Badge tone={norm.isNoOp ? "warning" : "information"}>
            {direction} · req {rawDist} · k = {norm.normalizedDistance} · left d ={" "}
            {norm.effectiveLeftDistance}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "flex-end" }}>
            <label style={{ flex: "1 1 200px", display: "grid", gap: "0.25rem", fontSize: "0.8rem" }}>
              <span style={{ color: "var(--text-secondary)" }}>Array values (max 12)</span>
              <Input
                value={rawArray}
                onChange={(e) => setRawArray(e.target.value)}
                aria-label="Rotation mapping array values"
              />
            </label>
            <div style={{ display: "grid", gap: "0.25rem", minWidth: "130px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Direction</span>
              <SelectField
                label="Rotation mapping direction"
                value={direction}
                valueLabel={direction === "left" ? "Left" : "Right"}
                options={[
                  { value: "left", label: "Left" },
                  { value: "right", label: "Right" },
                ]}
                onValueChange={(v) => setDirection(v === "right" ? "right" : "left")}
              />
            </div>
            <label style={{ width: "110px", display: "grid", gap: "0.25rem", fontSize: "0.8rem" }}>
              <span style={{ color: "var(--text-secondary)" }}>Distance</span>
              <Input
                type="number"
                value={distanceText}
                onChange={(e) => setDistanceText(e.target.value)}
                aria-label="Rotation mapping distance"
              />
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>Inspect source index:</span>
            {values.map((val, idx) => (
              <Button
                key={`map-slot-${idx}`}
                size="xs"
                variant={safeSlot === idx ? "primary" : "outline"}
                onClick={() => setSelectedSlot(idx)}
              >
                [{idx}] {val}
              </Button>
            ))}
          </div>

          <CircularArrayView
            items={values.map((val, idx) => ({
              id: `map-${idx}`,
              value: val,
              initialIndex: idx,
            }))}
            logicalLength={values.length}
            direction={direction}
            requestedDistance={rawDist}
            normalizedDistance={norm.normalizedDistance}
            effectiveLeftDistance={norm.effectiveLeftDistance}
            sourceIndex={safeSlot}
            destinationIndex={destIdx}
            cycles={cycleSummary.cycles}
            showMovementArrows={!norm.isNoOp}
            showDirection={true}
            showCyclePaths={cycleSummary.cycles.length > 0}
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "0.55rem",
            }}
          >
            <StatCard
              label="Normalization"
              value={`k = ((${rawDist} % ${values.length}) + ${values.length}) % ${values.length} = ${norm.normalizedDistance}`}
            />
            <StatCard
              label={`Selected source A[${safeSlot}] = ${values[safeSlot]}`}
              value={`dest = (${safeSlot} - ${norm.effectiveLeftDistance} + ${values.length}) mod ${values.length} = ${destIdx}`}
            />
            <StatCard
              label="Rotated result"
              value={`[${rotatedValues.join(", ")}]`}
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ReversalPhaseExplorer() {
  const [direction, setDirection] = useState<RotationDirection>("left")
  const [distance, setDistance] = useState(3)
  const [phaseIdx, setPhaseIdx] = useState<0 | 1 | 2>(2)
  const base = ARRAY_ROTATION_CLASSIC_VALUES
  const n = base.length

  const traceOutcome = useMemo(
    () =>
      generateExecutionTrace(arrayRotationAlgorithm, {
        values: base,
        capacity: n,
        distance,
        direction,
        strategy: "reversal",
      }),
    [base, n, distance, direction],
  )

  const snapshotsByPhase = useMemo(() => {
    const phases: {
      title: string
      range: string
      afterArray: number[]
    }[] = []
    if (!traceOutcome.ok) return phases
    const d = normalizeRotationParameters({
      length: n,
      distance,
      direction,
    }).effectiveLeftDistance
    const k = distance % n
    const specs =
      d === 0
        ? []
        : direction === "left"
          ? [
              { title: "Phase 1: Reverse first k elements", range: `[0 .. ${k - 1}]` },
              { title: "Phase 2: Reverse remaining n − k elements", range: `[${k} .. ${n - 1}]` },
              { title: "Phase 3: Reverse entire array", range: `[0 .. ${n - 1}]` },
            ]
          : [
              { title: "Phase 1: Reverse entire array", range: `[0 .. ${n - 1}]` },
              { title: "Phase 2: Reverse first k elements", range: `[0 .. ${k - 1}]` },
              { title: "Phase 3: Reverse remaining n − k elements", range: `[${k} .. ${n - 1}]` },
            ]
    const evs = traceOutcome.trace.events
    const completedIndices: number[] = []
    for (let i = 0; i < evs.length; i++) {
      if (evs[i]?.type === "rotation.phase.completed") {
        completedIndices.push(i)
      }
    }
    for (let p = 0; p < specs.length; p++) {
      const eventIndex = completedIndices[p] ?? evs.length - 1
      const snap = reconstructStateAtStep(traceOutcome.trace, applyUniversalEvent, eventIndex)
      const items = snap.state.arrayRotationState
        ? slotsToNullableItems(snap.state.arrayRotationState.storage)
            .slice(0, n)
            .map((it) => it?.value ?? 0)
        : [...base]
      phases.push({
        title: specs[p]!.title,
        range: specs[p]!.range,
        afterArray: items,
      })
    }
    return phases
  }, [traceOutcome, base, n, distance, direction])

  const selectedPhase = snapshotsByPhase[phaseIdx] ?? snapshotsByPhase[0]

  return (
    <Card variant="framed" data-testid="reversal-phase-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Three-Reversal Phase Breakdown Explorer
          </strong>
          <Badge tone="information">
            {direction === "left" ? "rev(0,k-1) → rev(k,n-1) → rev(0,n-1)" : "rev(0,n-1) → rev(0,k-1) → rev(k,n-1)"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
            <Button
              size="sm"
              variant={direction === "left" ? "primary" : "outline"}
              onClick={() => setDirection("left")}
            >
              Left rotation
            </Button>
            <Button
              size="sm"
              variant={direction === "right" ? "primary" : "outline"}
              onClick={() => setDirection("right")}
            >
              Right rotation
            </Button>
            {[1, 2, 3, 5].map((k) => (
              <Button
                key={`rev-k-${k}`}
                size="sm"
                variant={distance === k ? "primary" : "ghost"}
                onClick={() => setDistance(k)}
              >
                k = {k}
              </Button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.6rem" }}>
            {snapshotsByPhase.map((ph, idx) => (
              <button
                key={ph.title}
                type="button"
                onClick={() => setPhaseIdx(idx as 0 | 1 | 2)}
                style={{
                  textAlign: "left",
                  padding: "0.7rem",
                  borderRadius: "10px",
                  border:
                    phaseIdx === idx
                      ? "1px solid var(--accent-primary)"
                      : "1px solid var(--border)",
                  background:
                    phaseIdx === idx
                      ? "color-mix(in srgb, var(--accent-primary) 10%, transparent)"
                      : "var(--surface-recessed)",
                  cursor: "pointer",
                  display: "grid",
                  gap: "0.3rem",
                }}
              >
                <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                  {ph.title} · {ph.range}
                </span>
                <code style={{ fontSize: "0.82rem", color: "var(--foreground)" }}>
                  [{ph.afterArray.join(", ")}]
                </code>
              </button>
            ))}
          </div>

          {selectedPhase && (
            <InlineMessage variant="information" title={`${selectedPhase.title} on ${selectedPhase.range}`}>
              Result after phase: <code>[{selectedPhase.afterArray.join(", ")}]</code>. Total reversals combine into O(n) time and Θ(1) extra space.
            </InlineMessage>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function GcdCycleExplorer() {
  const [nText, setNText] = useState("8")
  const [dText, setDText] = useState("2")
  const [selectedCycle, setSelectedCycle] = useState(0)

  const n = Math.max(2, Math.min(16, Math.trunc(Number(nText) || 8)))
  const rawD = Math.max(0, Math.trunc(Number(dText) || 2))
  const d = rawD % n
  const gcd = d === 0 ? n : computeGcd(n, d)
  const cycleSummary = useMemo(() => computeRotationCycles(n, d), [n, d])
  const cycleList = cycleSummary.cycles
  const clampedCycle = Math.min(selectedCycle, Math.max(0, cycleList.length - 1))

  const gcdSteps = useMemo(() => {
    const steps: { dividend: number; divisor: number; q: number; r: number }[] = []
    if (d === 0) return steps
    let a = n
    let b = d
    while (b !== 0) {
      const q = Math.floor(a / b)
      const r = a % b
      steps.push({ dividend: a, divisor: b, q, r })
      a = b
      b = r
    }
    return steps
  }, [n, d])

  return (
    <Card variant="framed" data-testid="gcd-cycle-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Euclidean GCD &amp; Cyclic Orbit Explorer
          </strong>
          <Badge tone="information">
            gcd({n}, {d}) = {gcd} {d > 0 ? `cycles` : "(no-op)"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <label style={{ width: "120px", display: "grid", gap: "0.25rem", fontSize: "0.8rem" }}>
              <span style={{ color: "var(--text-secondary)" }}>Length n (2..16)</span>
              <Input
                type="number"
                min={2}
                max={16}
                value={nText}
                onChange={(e) => setNText(e.target.value)}
                aria-label="GCD array length"
              />
            </label>
            <label style={{ width: "120px", display: "grid", gap: "0.25rem", fontSize: "0.8rem" }}>
              <span style={{ color: "var(--text-secondary)" }}>Shift d</span>
              <Input
                type="number"
                min={0}
                value={dText}
                onChange={(e) => setDText(e.target.value)}
                aria-label="GCD shift distance"
              />
            </label>
            <div style={{ display: "flex", gap: "0.35rem", alignItems: "flex-end", flexWrap: "wrap" }}>
              {[
                { label: "n=8, d=2 (2 cycles)", n: "8", d: "2" },
                { label: "n=8, d=3 (1 cycle)", n: "8", d: "3" },
                { label: "n=9, d=3 (3 cycles)", n: "9", d: "3" },
              ].map((p) => (
                <Button
                  key={p.label}
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setNText(p.n)
                    setDText(p.d)
                    setSelectedCycle(0)
                  }}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          {gcdSteps.length > 0 && (
            <div style={{ display: "grid", gap: "0.35rem" }}>
              {gcdSteps.map((s, idx) => (
                <div key={`euc-${idx}`} className="rabit-gcd-step-row">
                  <span>Step {idx + 1}</span>
                  <span>
                    {s.dividend} = {s.q} × {s.divisor} + {s.r}
                  </span>
                  <span>r = {s.r}</span>
                </div>
              ))}
            </div>
          )}

          {cycleList.length > 0 && (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {cycleList.map((c, idx) => (
                  <Button
                    key={`cyc-${c.cycleIndex}`}
                    size="sm"
                    variant={clampedCycle === idx ? "primary" : "outline"}
                    onClick={() => setSelectedCycle(idx)}
                  >
                    Cycle {c.cycleIndex}: [{c.sequence.join(" → ")}]
                  </Button>
                ))}
              </div>

              <CircularArrayView
                items={Array.from({ length: n }, (_, i) => ({
                  id: `gcd-${i}`,
                  value: (i + 1) * 10,
                  initialIndex: i,
                }))}
                logicalLength={n}
                direction="left"
                requestedDistance={rawD}
                normalizedDistance={d}
                effectiveLeftDistance={d}
                activePair={
                  cycleList[clampedCycle]?.sequence &&
                  cycleList[clampedCycle]!.sequence.length >= 2
                    ? [
                        cycleList[clampedCycle]!.sequence[0]!,
                        cycleList[clampedCycle]!.sequence[1]!,
                      ]
                    : null
                }
                cycles={cycleList}
                activeCycle={cycleList[clampedCycle]?.cycleIndex ?? null}
                showCyclePaths={true}
                showMovementArrows={false}
              />
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function RotationOperationExplorer() {
  const [rawArray, setRawArray] = useState("10, 20, 30, 40, 50, 60, 70, 80")
  const [strategy, setStrategy] = useState<RotationStrategy>("reversal")
  const [direction, setDirection] = useState<RotationDirection>("left")
  const [distance, setDistance] = useState(3)
  const [stepCursor, setStepCursor] = useState(4)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 14, integerOnly: true }),
    [rawArray],
  )
  const values = useMemo(
    () => (parsed.ok && parsed.values.length > 0 ? parsed.values : [...ARRAY_ROTATION_CLASSIC_VALUES]),
    [parsed],
  )

  const traceOutcome = useMemo(
    () =>
      generateExecutionTrace(arrayRotationAlgorithm, {
        values,
        capacity: Math.max(values.length, 8),
        distance,
        direction,
        strategy,
      }),
    [values, distance, direction, strategy],
  )

  const events = traceOutcome.ok ? traceOutcome.trace.events : []
  const clampedStep = events.length === 0 ? 0 : Math.min(stepCursor, events.length - 1)
  const snapshot = useMemo(() => {
    if (!traceOutcome.ok) return null
    return reconstructStateAtStep(traceOutcome.trace, applyUniversalEvent, clampedStep)
  }, [traceOutcome, clampedStep])

  const rot = snapshot?.state.arrayRotationState
  const metrics = snapshot?.state.metrics

  return (
    <Card variant="framed" data-testid="rotation-operation-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Live Strategy Step Explorer
          </strong>
          <Badge tone="information">
            Step {events.length === 0 ? 0 : clampedStep + 1} / {events.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "flex-end" }}>
            <label style={{ flex: "1 1 190px", display: "grid", gap: "0.25rem", fontSize: "0.8rem" }}>
              <span style={{ color: "var(--text-secondary)" }}>Array values</span>
              <Input
                value={rawArray}
                onChange={(e) => {
                  setRawArray(e.target.value)
                  setStepCursor(0)
                }}
                aria-label="Operation explorer array"
              />
            </label>
            <div style={{ display: "grid", gap: "0.25rem", minWidth: "155px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Strategy</span>
              <SelectField
                label="Rotation explorer strategy"
                value={strategy}
                valueLabel={strategy}
                options={[
                  { value: "reversal", label: "Three-reversal" },
                  { value: "juggling", label: "Juggling (GCD)" },
                  { value: "auxiliary-buffer", label: "Auxiliary buffer" },
                  { value: "repeated-shift", label: "Repeated single shift" },
                ]}
                onValueChange={(v) => {
                  setStrategy(v as RotationStrategy)
                  setStepCursor(0)
                }}
              />
            </div>
            <div style={{ display: "grid", gap: "0.25rem", minWidth: "110px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Direction</span>
              <SelectField
                label="Rotation explorer direction"
                value={direction}
                valueLabel={direction}
                options={[
                  { value: "left", label: "left" },
                  { value: "right", label: "right" },
                ]}
                onValueChange={(v) => {
                  setDirection(v === "right" ? "right" : "left")
                  setStepCursor(0)
                }}
              />
            </div>
            <label style={{ width: "90px", display: "grid", gap: "0.25rem", fontSize: "0.8rem" }}>
              <span style={{ color: "var(--text-secondary)" }}>Distance</span>
              <Input
                type="number"
                value={String(distance)}
                onChange={(e) => {
                  setDistance(Math.trunc(Number(e.target.value) || 0))
                  setStepCursor(0)
                }}
                aria-label="Operation explorer distance"
              />
            </label>
          </div>

          {rot && (
            <>
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={clampedStep <= 0}
                  onClick={() => setStepCursor((c) => Math.max(0, c - 1))}
                >
                  Prev step
                </Button>
                <Button
                  size="xs"
                  variant="primary"
                  disabled={clampedStep >= events.length - 1}
                  onClick={() => setStepCursor((c) => Math.min(events.length - 1, c + 1))}
                >
                  Next step
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setStepCursor(Math.max(0, events.length - 1))}
                >
                  Jump to end
                </Button>
                <Text variant="caption" style={{ color: "var(--text-secondary)", margin: 0 }}>
                  {rot.lastOperationDetails?.label}: {rot.lastOperationDetails?.detail}
                </Text>
              </div>

              <CircularArrayView
                items={slotsToNullableItems(
                  rot.strategy === "auxiliary-buffer" && rot.output
                    ? rot.output
                    : rot.storage,
                )}
                logicalLength={rot.logicalLength}
                direction={rot.direction}
                requestedDistance={rot.requestedDistance}
                normalizedDistance={rot.normalizedDistance}
                effectiveLeftDistance={rot.effectiveLeftDistance}
                sourceIndex={rot.sourceIndex}
                destinationIndex={rot.destinationIndex}
                activePair={rot.activePair}
                activeSegment={rot.activeSegment}
                finalizedIndices={rot.finalizedIndices}
                cycles={
                  rot.effectiveLeftDistance > 0
                    ? computeRotationCycles(
                        rot.logicalLength,
                        rot.effectiveLeftDistance,
                      ).cycles
                    : []
                }
                activeCycle={rot.activeCycle}
                completedCycles={rot.completedCycles}
                showCyclePaths={strategy === "juggling"}
                showDirection={true}
                showMovementArrows={true}
              />

              {metrics && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
                    gap: "0.45rem",
                  }}
                >
                  <StatCard label="Reads" value={String(metrics.reads)} />
                  <StatCard label="Writes" value={String(metrics.writes)} />
                  <StatCard label="Swaps" value={String(metrics.swaps)} />
                  <StatCard label="Temp saves" value={String(metrics.tempAssignments)} />
                  <StatCard label="Cycles" value={String(metrics.completedCycles)} />
                  <StatCard label="Aux writes" value={String(metrics.auxiliaryWrites)} />
                </div>
              )}
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

const ROTATION_COMPARISON_STRATEGIES: readonly {
  id: RotationStrategy
  label: string
  space: string
}[] = [
  { id: "reversal", label: "Three-Reversal", space: "Θ(1) in-place" },
  { id: "juggling", label: "GCD Juggling", space: "Θ(1) in-place" },
  { id: "auxiliary-buffer", label: "Auxiliary Buffer", space: "Θ(n) buffer B" },
  { id: "repeated-shift", label: "Repeated Single Shift", space: "Θ(1) in-place" },
]

export function RotationStrategyComparison() {
  const [n, setN] = useState(8)
  const [d, setD] = useState(3)

  const rows = useMemo(
    () =>
      ROTATION_COMPARISON_STRATEGIES.map((s) => ({
        ...s,
        est: computeRotationCostEstimate({
          length: n,
          distance: d,
          direction: "left",
          strategy: s.id,
          capacity: Math.max(n, 8),
        }),
      })),
    [n, d],
  )

  return (
    <Card variant="framed" data-testid="rotation-strategy-comparison">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Rotation Strategy Cost Comparison
          </strong>
          <Badge tone="information">
            n = {n} · k = {d} · gcd = {computeGcd(n, d % n)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {[8, 16, 32, 64].map((size) => (
              <Button
                key={`cmp-n-${size}`}
                size="xs"
                variant={n === size ? "primary" : "outline"}
                onClick={() => setN(size)}
              >
                n = {size}
              </Button>
            ))}
            {[1, 3, 5, 12].map((k) => (
              <Button
                key={`cmp-d-${k}`}
                size="xs"
                variant={d === k ? "primary" : "ghost"}
                onClick={() => setD(k)}
              >
                k = {k}
              </Button>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
              gap: "0.55rem",
            }}
          >
            {rows.map((r) => (
              <div
                key={r.id}
                style={{
                  padding: "0.7rem",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  background: "var(--surface-recessed)",
                  display: "grid",
                  gap: "0.25rem",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <strong style={{ fontSize: "0.86rem" }}>{r.label}</strong>
                <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                  {r.space} · gcd({n}, {r.est.d})={r.est.gcd}
                </span>
                <span style={{ fontSize: "0.78rem" }}>
                  Reads: <strong>{r.est.reads}</strong> · Writes:{" "}
                  <strong>{r.id === "auxiliary-buffer" ? r.est.outputWrites : r.est.writes}</strong>
                </span>
                <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                  Swaps: {r.est.swaps} · Cycles: {r.est.cycles} · Aux B:{" "}
                  {r.est.outputWrites}
                </span>
              </div>
            ))}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function InverseRotationDemo() {
  const [distance, setDistance] = useState(3)
  const values = ARRAY_ROTATION_CLASSIC_VALUES
  const n = values.length
  const k = ((distance % n) + n) % n
  const complement = (n - k) % n

  const rotateArray = (arr: readonly number[], dist: number, dir: RotationDirection) => {
    const norm = normalizeRotationParameters({
      length: arr.length,
      distance: dist,
      direction: dir,
    })
    return arr.map((_, i) => {
      const src = mapDestinationToSource(
        i,
        arr.length,
        norm.effectiveLeftDistance,
        "left",
      )
      return arr[src] ?? 0
    })
  }

  const leftByK = rotateArray(values, distance, "left")
  const rightComplement = rotateArray(values, complement, "right")
  const roundTrip = rotateArray(leftByK, distance, "right")

  return (
    <Card variant="framed" data-testid="inverse-rotation-demo">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Equivalence &amp; Inverse Rotation Proof Demo
          </strong>
          <Badge tone="success">Round-trip exact: A == inv(rot(A))</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {[1, 3, -3, 11].map((dVal) => (
              <Button
                key={`inv-${dVal}`}
                size="xs"
                variant={distance === dVal ? "primary" : "outline"}
                onClick={() => setDistance(dVal)}
              >
                distance = {dVal}
              </Button>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "0.55rem",
            }}
          >
            <StatCard label="Original A" value={`[${values.join(", ")}]`} />
            <StatCard
              label={`rotate(A, ${distance}, left) (k=${k})`}
              value={`[${leftByK.join(", ")}]`}
            />
            <StatCard
              label={`rotate(A, ${complement}, right)`}
              value={`[${rightComplement.join(", ")}]`}
            />
            <StatCard
              label={`rotate(left, ${distance}, right)`}
              value={`[${roundTrip.join(", ")}]`}
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function RotationMistakesDemo() {
  const [mistakeId, setMistakeId] = useState<
    "negative-mod" | "single-cycle-juggling" | "reversal-order"
  >("negative-mod")

  const details: Record<
    typeof mistakeId,
    {
      title: string
      brokenFormula: string
      fixedFormula: string
      exampleInput: string
      brokenOutput: string
      fixedOutput: string
    }
  > = {
    "negative-mod": {
      title: "Signed remainder trap: (-3) % 8 === -3 in JS/C/Java",
      brokenFormula: "const k = distance % n // returns -3 -> out-of-bounds index!",
      fixedFormula: "const k = ((distance % n) + n) % n // returns 5",
      exampleInput: "A = [10, 20, 30, 40, 50, 60, 70, 80], distance = -3, left",
      brokenOutput: "A[-3] = undefined / runtime crash",
      fixedOutput: "[60, 70, 80, 10, 20, 30, 40, 50] (left by 5 ≡ right by 3)",
    },
    "single-cycle-juggling": {
      title: "Missing gcd(n, d) outer loop in Juggling",
      brokenFormula: "Only run cycle starting at index 0 when gcd(8, 2) = 2",
      fixedFormula: "Iterate outer start c = 0 .. gcd(n, d) - 1 across all cycles",
      exampleInput: "A = [10, 20, 30, 40, 50, 60, 70, 80], left distance = 2",
      brokenOutput: "[30, 20, 50, 40, 70, 60, 10, 80] (odd indices frozen!)",
      fixedOutput: "[30, 40, 50, 60, 70, 80, 10, 20] (both cycles rotated)",
    },
    "reversal-order": {
      title: "Reversing [0..k-1] before full reversal on RIGHT rotation",
      brokenFormula: "rev(0, k-1), rev(k, n-1), rev(0, n-1) computes LEFT rotation!",
      fixedFormula: "Convert right k -> left d = (n - k) % n (or rev full array first)",
      exampleInput: "A = [10, 20, 30, 40, 50, 60, 70, 80], right distance = 3",
      brokenOutput: "[40, 50, 60, 70, 80, 10, 20, 30] (actually rotated left!)",
      fixedOutput: "[60, 70, 80, 10, 20, 30, 40, 50] (correct right rotation)",
    },
  }

  const active = details[mistakeId]

  return (
    <Card variant="framed" data-testid="rotation-mistakes-demo">
      <CardHeader>
        <strong style={{ fontSize: "0.96rem" }}>
          Common Array Rotation Bugs Debugger
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <Button
              size="xs"
              variant={mistakeId === "negative-mod" ? "primary" : "outline"}
              onClick={() => setMistakeId("negative-mod")}
            >
              Negative modulo %
            </Button>
            <Button
              size="xs"
              variant={mistakeId === "single-cycle-juggling" ? "primary" : "outline"}
              onClick={() => setMistakeId("single-cycle-juggling")}
            >
              Missing GCD cycles
            </Button>
            <Button
              size="xs"
              variant={mistakeId === "reversal-order" ? "primary" : "outline"}
              onClick={() => setMistakeId("reversal-order")}
            >
              Reversal phase order
            </Button>
          </div>

          <InlineMessage variant="warning" title={active.title}>
            <span style={{ display: "block", marginBottom: "0.25rem" }}>
              <strong>Input:</strong> <code>{active.exampleInput}</code>
            </span>
            <span style={{ display: "block", marginBottom: "0.25rem" }}>
              <strong>Buggy code:</strong> <code>{active.brokenFormula}</code> →{" "}
              <code>{active.brokenOutput}</code>
            </span>
            <span style={{ display: "block" }}>
              <strong>Fix:</strong> <code>{active.fixedFormula}</code> →{" "}
              <code>{active.fixedOutput}</code>
            </span>
          </InlineMessage>
        </Stack>
      </CardContent>
    </Card>
  )
}
