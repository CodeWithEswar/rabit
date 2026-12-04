"use client"

import {
  buildMatrixDifference,
  buildPaddedDifference,
  buildStandardDifference,
  differenceArrayAlgorithm,
  directRangeAdd,
  directRectangleAdd,
  generateExecutionTrace,
  reconstructFromDifference,
  reconstructMatrix,
  rectangleAdd,
  resolveRangeEndpoints,
  summarizeCoverage,
  validateRectangleSpec,
  verifyClosedSignalInvariant,
  type DifferenceRepresentation,
  type EndpointConvention,
  type RangeUpdateSpec,
  type RectangleUpdateSpec,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  InsetPanel,
  SelectField,
  Stack,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

function parseIntList(raw: string, maxLen = 12): number[] {
  return raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isSafeInteger(n) && n >= -999 && n <= 999)
    .slice(0, maxLen)
}

export function DifferenceConstructionExplorer({
  initialValues = [2, 4, 6, 8, 10, 12],
}: {
  initialValues?: readonly number[]
}) {
  const [text, setText] = useState(initialValues.join(", "))
  const [representation, setRepresentation] =
    useState<DifferenceRepresentation>("padded")
  const [stepCursor, setStepCursor] = useState(0)
  const [showReconstructed, setShowReconstructed] = useState(false)

  const values = useMemo(() => parseIntList(text, 12), [text])
  const outcome = useMemo(() => {
    const out = generateExecutionTrace(differenceArrayAlgorithm, {
      mode: "construction",
      representation,
      endpointConvention: "inclusive",
      values,
      deferredReconstruction: true,
      reconstructAtEnd: false,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    return out.ok ? out.trace : null
  }, [values, representation])

  const diff = useMemo(
    () =>
      representation === "padded"
        ? buildPaddedDifference(values)
        : buildStandardDifference(values),
    [values, representation],
  )
  const reconstructed = useMemo(
    () => reconstructFromDifference(diff, values.length),
    [diff, values.length],
  )
  const closed = useMemo(
    () =>
      representation === "padded" ? verifyClosedSignalInvariant(diff) : null,
    [diff, representation],
  )

  const maxStep = Math.max(0, diff.length - 1)
  const clampedCursor = Math.min(stepCursor, maxStep)

  const n = values.length
  const metrics =
    n === 0
      ? {
          reads: 0,
          subtractions: 0,
          negations: 0,
          writes: representation === "padded" ? 1 : 0,
        }
      : representation === "padded"
        ? { reads: 2 * n, subtractions: n - 1, negations: 1, writes: n + 1 }
        : { reads: 2 * n - 1, subtractions: n - 1, negations: 0, writes: n }

  const activeFormula = useMemo(() => {
    if (diff.length === 0) return "D = [] (empty standard buffer)"
    if (clampedCursor === 0 && n === 0) return "D[0] = 0 (empty closed sentinel)"
    if (clampedCursor === 0) return `D[0] = A[0] = ${values[0]}`
    if (representation === "padded" && clampedCursor === n) {
      return `D[${n}] = 0 - A[${n - 1}] = -(${values[n - 1]}) = ${diff[n]}`
    }
    return `D[${clampedCursor}] = A[${clampedCursor}] (${values[clampedCursor]}) - A[${clampedCursor - 1}] (${values[clampedCursor - 1]}) = ${diff[clampedCursor]}`
  }, [clampedCursor, diff, n, representation, values])

  return (
    <Card className="my-5" data-testid="mdx-diff-construction-explorer">
      <CardHeader>
        <strong className="text-base font-semibold">Interactive Difference Construction Explorer</strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "end" }}>
            <label style={{ display: "grid", gap: "0.25rem", flex: "1 1 220px" }}>
              <span className="rabit-algo-kicker">Array A (comma-separated)</span>
              <Input
                aria-label="Construction array input"
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  setStepCursor(0)
                }}
              />
            </label>
            <div style={{ display: "grid", gap: "0.25rem", minWidth: "220px" }}>
              <span className="rabit-algo-kicker">Representation</span>
              <SelectField
                label="Representation"
                aria-label="Construction difference representation"
                value={representation}
                onValueChange={(v) => {
                  setRepresentation(v === "standard" ? "standard" : "padded")
                  setStepCursor(0)
                }}
                options={[
                  { value: "padded", label: "Sentinel-padded (n + 1, ΣD = 0)" },
                  { value: "standard", label: "Standard (n length)" },
                ]}
              />
            </div>
          </div>

          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}>
                <span className="rabit-algo-kicker">Step formula</span>
                {closed && (
                  <Badge tone={closed.valid ? "success" : "danger"}>
                    ΣD = {closed.sum}
                  </Badge>
                )}
              </div>
              <code style={{ fontSize: "0.85rem" }}>{activeFormula}</code>
              {outcome && (
                <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Engine trace length: {outcome.events.length} events
                </Text>
              )}
            </Stack>
          </InsetPanel>

          <div style={{ display: "grid", gap: "0.5rem" }}>
            <span className="rabit-algo-kicker">Original array A</span>
            <div className="rabit-prefix-cells-row">
              {values.length === 0 ? (
                <Badge tone="note">Empty []</Badge>
              ) : (
                values.map((v, i) => (
                  <div
                    key={`exp-a-${i}`}
                    className="rabit-prefix-cell"
                    data-active={
                      clampedCursor === i ||
                      (clampedCursor > 0 && clampedCursor - 1 === i) ||
                      (representation === "padded" && clampedCursor === n && i === n - 1)
                        ? "true"
                        : undefined
                    }
                  >
                    <span className="rabit-prefix-cell-idx">A[{i}]</span>
                    <span className="rabit-prefix-cell-val">{v}</span>
                  </div>
                ))
              )}
            </div>

            <span className="rabit-algo-kicker">Difference buffer D</span>
            <div className="rabit-prefix-cells-row">
              {diff.length === 0 ? (
                <Badge tone="note">Empty []</Badge>
              ) : (
                diff.map((dVal, idx) => {
                  const computed = idx <= clampedCursor
                  const isSentinel = representation === "padded" && idx === n
                  return (
                    <div
                      key={`exp-d-${idx}`}
                      className="rabit-prefix-cell"
                      data-active={idx === clampedCursor ? "true" : undefined}
                      data-sentinel={isSentinel ? "true" : undefined}
                      data-uncomputed={!computed ? "true" : undefined}
                    >
                      <span className="rabit-prefix-cell-idx">
                        {isSentinel ? `D[${idx}]*` : `D[${idx}]`}
                      </span>
                      <span className="rabit-prefix-cell-val">
                        {computed ? dVal : "—"}
                      </span>
                    </div>
                  )
                })
              )}
            </div>

            {showReconstructed && (
              <>
                <span className="rabit-algo-kicker">Prefix reconstruction A&apos;</span>
                <div className="rabit-prefix-cells-row">
                  {reconstructed.map((val, i) => (
                    <div key={`exp-rec-${i}`} className="rabit-prefix-cell" data-done="true">
                      <span className="rabit-prefix-cell-idx">Out[{i}]</span>
                      <span className="rabit-prefix-cell-val">{val}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
            <Button
              size="sm"
              variant="outline"
              disabled={clampedCursor <= 0}
              onClick={() => setStepCursor((s) => Math.max(0, s - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={clampedCursor >= maxStep}
              onClick={() => setStepCursor((s) => Math.min(maxStep, s + 1))}
            >
              Next ({clampedCursor + 1}/{Math.max(1, diff.length)})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowReconstructed((v) => !v)}
            >
              {showReconstructed ? "Hide reconstruction" : "Reconstruct from D"}
            </Button>
            <Badge tone="note">Reads: {metrics.reads}</Badge>
            <Badge tone="note">Subs: {metrics.subtractions}</Badge>
            <Badge tone="note">Negations: {metrics.negations}</Badge>
            <Badge tone="information">Writes: {metrics.writes}</Badge>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function BoundaryUpdateExplorer({
  initialValues = [2, 4, 6, 8, 10, 12],
}: {
  initialValues?: readonly number[]
}) {
  const [text, setText] = useState(initialValues.join(", "))
  const [leftText, setLeftText] = useState("1")
  const [rightText, setRightText] = useState("3")
  const [deltaText, setDeltaText] = useState("5")
  const [convention, setConvention] = useState<EndpointConvention>("inclusive")
  const [appliedDelta, setAppliedDelta] = useState<{
    left: number
    right: number
    delta: number
  } | null>({ left: 1, right: 3, delta: 5 })
  const [reconstructedOn, setReconstructedOn] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const values = useMemo(() => parseIntList(text, 12), [text])
  const initialDiff = useMemo(() => buildPaddedDifference(values), [values])

  const { workingDiff, output, startIdx, cancelIdx } = useMemo(() => {
    const d = [...initialDiff]
    if (!appliedDelta || values.length === 0) {
      return {
        workingDiff: d,
        output: [...values],
        startIdx: null,
        cancelIdx: null,
      }
    }
    const resolved = resolveRangeEndpoints({
      left: appliedDelta.left,
      right: appliedDelta.right,
      logicalLength: values.length,
      convention,
    })
    if (!resolved.valid || resolved.isNoop) {
      return {
        workingDiff: d,
        output: [...values],
        startIdx: null,
        cancelIdx: null,
      }
    }
    d[resolved.startIndex] = d[resolved.startIndex]! + appliedDelta.delta
    d[resolved.cancelSlotIndex] =
      d[resolved.cancelSlotIndex]! - appliedDelta.delta
    return {
      workingDiff: d,
      output: reconstructedOn
        ? reconstructFromDifference(d, values.length)
        : [...values],
      startIdx: resolved.startIndex,
      cancelIdx: resolved.cancelSlotIndex,
    }
  }, [appliedDelta, convention, initialDiff, reconstructedOn, values])

  const handleApply = () => {
    const l = Math.trunc(Number(leftText))
    const r = Math.trunc(Number(rightText))
    const v = Math.trunc(Number(deltaText))
    const check = resolveRangeEndpoints({
      left: l,
      right: r,
      logicalLength: values.length,
      convention,
    })
    if (!check.valid) {
      setErrorMsg(check.reason)
      return
    }
    if (!Number.isSafeInteger(v) || v < -999 || v > 999) {
      setErrorMsg("Delta must be an integer between -999 and 999.")
      return
    }
    setErrorMsg(null)
    setAppliedDelta({ left: l, right: r, delta: v })
    setReconstructedOn(false)
  }

  return (
    <Card className="my-5" data-testid="mdx-boundary-update-explorer">
      <CardHeader>
        <strong className="text-base font-semibold">Boundary Update Studio</strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "grid", gap: "0.65rem", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
            <label style={{ display: "grid", gap: "0.2rem", gridColumn: "1 / -1" }}>
              <span className="rabit-algo-kicker">Original array A</span>
              <Input
                aria-label="Boundary explorer array"
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  setAppliedDelta(null)
                }}
              />
            </label>
            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Left (L)</span>
              <Input
                type="number"
                aria-label="Boundary explorer left L"
                value={leftText}
                onChange={(e) => setLeftText(e.target.value)}
              />
            </label>
            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Right (R)</span>
              <Input
                type="number"
                aria-label="Boundary explorer right R"
                value={rightText}
                onChange={(e) => setRightText(e.target.value)}
              />
            </label>
            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Delta (v)</span>
              <Input
                type="number"
                aria-label="Boundary explorer delta v"
                value={deltaText}
                onChange={(e) => setDeltaText(e.target.value)}
              />
            </label>
            <div style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Convention</span>
              <SelectField
                label="Convention"
                aria-label="Boundary explorer convention"
                value={convention}
                onValueChange={(v) =>
                  setConvention(v === "half-open" ? "half-open" : "inclusive")
                }
                options={[
                  { value: "inclusive", label: "Inclusive [L, R]" },
                  { value: "half-open", label: "Half-open [L, R)" },
                ]}
              />
            </div>
          </div>

          {errorMsg && <Badge tone="danger">{errorMsg}</Badge>}

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            <Button size="sm" onClick={handleApply}>
              Apply boundary update Θ(1)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReconstructedOn(true)}
            >
              Reconstruct Θ(n)
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAppliedDelta(null)
                setReconstructedOn(true)
                setErrorMsg(null)
              }}
            >
              Reset
            </Button>
          </div>

          <div style={{ display: "grid", gap: "0.45rem" }}>
            <span className="rabit-algo-kicker">Initial Difference D</span>
            <div className="rabit-prefix-cells-row">
              {initialDiff.map((v, i) => (
                <div key={`init-d-${i}`} className="rabit-prefix-cell">
                  <span className="rabit-prefix-cell-idx">D₀[{i}]</span>
                  <span className="rabit-prefix-cell-val">{v}</span>
                </div>
              ))}
            </div>

            <span className="rabit-algo-kicker">
              Working Difference D&apos; {startIdx !== null ? `(D[${startIdx}] & D[${cancelIdx}] updated)` : ""}
            </span>
            <div className="rabit-prefix-cells-row">
              {workingDiff.map((v, i) => (
                <div
                  key={`work-d-${i}`}
                  className="rabit-prefix-cell rabit-diff-cell"
                  data-diff-boundary={
                    i === startIdx ? "start" : i === cancelIdx ? "cancel" : undefined
                  }
                  data-sentinel={i === values.length ? "true" : undefined}
                >
                  <span className="rabit-prefix-cell-idx">D&apos;[{i}]</span>
                  <span className="rabit-prefix-cell-val">{v}</span>
                </div>
              ))}
            </div>

            <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <span className="rabit-algo-kicker">Reconstructed Output A&apos;</span>
              <Badge tone={reconstructedOn || !appliedDelta ? "success" : "warning"}>
                {reconstructedOn || !appliedDelta
                  ? "Output current"
                  : "Stale output — reconstruction deferred"}
              </Badge>
            </div>
            <div className="rabit-prefix-cells-row">
              {output.map((v, i) => (
                <div
                  key={`work-out-${i}`}
                  className="rabit-prefix-cell"
                  data-stale={appliedDelta && !reconstructedOn ? "true" : undefined}
                  data-done={reconstructedOn && v !== values[i] ? "true" : undefined}
                >
                  <span className="rabit-prefix-cell-idx">A&apos;[{i}]</span>
                  <span className="rabit-prefix-cell-val">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function BatchUpdateExplorer() {
  const [values] = useState([0, 0, 0, 0, 0, 0])
  const [updates, setUpdates] = useState<RangeUpdateSpec[]>([
    { id: "b1", left: 1, right: 3, delta: 5, enabled: true },
    { id: "b2", left: 2, right: 5, delta: 2, enabled: true },
    { id: "b3", left: 0, right: 2, delta: -1, enabled: true },
  ])

  const { diff, reconstructed, directWrites, diffBoundaryWrites } = useMemo(() => {
    const d = buildPaddedDifference(values)
    const direct = [...values]
    let dWrites = 0
    let bWrites = 0
    for (const u of updates) {
      if (u.enabled === false) continue
      if (u.left < 0 || u.right >= values.length || u.left > u.right) continue
      d[u.left] = d[u.left]! + u.delta
      d[u.right + 1] = d[u.right + 1]! - u.delta
      bWrites += 2
      dWrites += directRangeAdd(direct, u.left, u.right, u.delta).writes
    }
    return {
      diff: d,
      reconstructed: reconstructFromDifference(d, values.length),
      directWrites: dWrites,
      diffBoundaryWrites: bWrites,
    }
  }, [updates, values])

  return (
    <Card className="my-5" data-testid="mdx-batch-update-explorer">
      <CardHeader>
        <strong className="text-base font-semibold">Batch Superposition &amp; Overlap Explorer</strong>
      </CardHeader>
      <CardContent>
        <Stack gap={8}>
          <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Toggle operations on/off to inspect additive superposition D_final = D₀ + ΣΔDᵢ on baseline [0,0,0,0,0,0].
          </Text>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {updates.map((u, idx) => (
              <Button
                key={u.id}
                size="sm"
                variant={u.enabled === false ? "ghost" : "outline"}
                onClick={() =>
                  setUpdates((prev) =>
                    prev.map((it, i) =>
                      i === idx ? { ...it, enabled: it.enabled === false } : it,
                    ),
                  )
                }
              >
                {u.enabled === false ? "Off:" : "On:"} [{u.left},{u.right}]{" "}
                {u.delta >= 0 ? `+${u.delta}` : u.delta}
              </Button>
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            <Badge tone="information">Boundary writes: {diffBoundaryWrites}</Badge>
            <Badge tone="warning">Direct update writes: {directWrites}</Badge>
            <Badge tone="success">
              Combined D = [{diff.join(", ")}]
            </Badge>
            <Badge tone="success">
              Output A&apos; = [{reconstructed.join(", ")}]
            </Badge>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function IntervalCoverageExplorer() {
  const domainLength = 7
  const [intervals, setIntervals] = useState<RangeUpdateSpec[]>([
    { id: "c1", left: 1, right: 3, delta: 1 },
    { id: "c2", left: 2, right: 5, delta: 1 },
    { id: "c3", left: 4, right: 6, delta: 1 },
  ])
  const [newLeft, setNewLeft] = useState("0")
  const [newRight, setNewRight] = useState("2")

  const { diff, coverage } = useMemo(() => {
    const d = buildPaddedDifference(new Array(domainLength).fill(0))
    for (const iv of intervals) {
      if (iv.left >= 0 && iv.right < domainLength && iv.left <= iv.right) {
        d[iv.left] = d[iv.left]! + 1
        d[iv.right + 1] = d[iv.right + 1]! - 1
      }
    }
    const recon = reconstructFromDifference(d, domainLength)
    return { diff: d, coverage: summarizeCoverage(recon) }
  }, [intervals])

  return (
    <Card className="my-5" data-testid="mdx-interval-coverage-explorer">
      <CardHeader>
        <strong className="text-base font-semibold">Interval Coverage &amp; Maximum Overlap Explorer</strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "end" }}>
            <label style={{ display: "grid", gap: "0.2rem", width: "76px" }}>
              <span className="rabit-algo-kicker">L</span>
              <Input
                type="number"
                min={0}
                max={domainLength - 1}
                value={newLeft}
                onChange={(e) => setNewLeft(e.target.value)}
              />
            </label>
            <label style={{ display: "grid", gap: "0.2rem", width: "76px" }}>
              <span className="rabit-algo-kicker">R</span>
              <Input
                type="number"
                min={0}
                max={domainLength - 1}
                value={newRight}
                onChange={(e) => setNewRight(e.target.value)}
              />
            </label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const l = Math.trunc(Number(newLeft))
                const r = Math.trunc(Number(newRight))
                if (l >= 0 && r < domainLength && l <= r) {
                  setIntervals((prev) => [
                    ...prev,
                    { id: `iv-${Date.now()}`, left: l, right: r, delta: 1 },
                  ])
                }
              }}
            >
              + Add interval
            </Button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {intervals.map((iv, idx) => (
              <Button
                key={iv.id}
                size="xs"
                variant="outline"
                onClick={() =>
                  setIntervals((prev) => prev.filter((_, i) => i !== idx))
                }
              >
                [{iv.left}, {iv.right}] ×
              </Button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            <Badge tone="note">D = [{diff.join(", ")}]</Badge>
            <Badge tone="information">
              Coverage = [{coverage.coverage.join(", ")}]
            </Badge>
            <Badge tone="success">
              Max overlap = {coverage.maximumOverlap} at [
              {coverage.maximizingIndices.join(", ")}]
            </Badge>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function RectangleUpdateExplorer() {
  const baseMatrix = useMemo(
    () => [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ],
    [],
  )
  const [r1, setR1] = useState(0)
  const [c1, setC1] = useState(1)
  const [r2, setR2] = useState(1)
  const [c2, setC2] = useState(2)
  const [delta, setDelta] = useState(5)

  const rect: RectangleUpdateSpec = useMemo(
    () => ({
      id: "mdx-rect",
      r1,
      c1,
      r2,
      c2,
      delta,
    }),
    [r1, c1, r2, c2, delta],
  )
  const rectValid = validateRectangleSpec({ rectangle: rect, rows: 3, cols: 3 })

  const { diffMatrix, reconstructed, directMatrix } = useMemo(() => {
    const d = buildMatrixDifference(baseMatrix)
    const dir = baseMatrix.map((row) => [...row])
    if (rectValid.valid) {
      rectangleAdd(d, rect)
      directRectangleAdd(dir, rect)
    }
    return {
      diffMatrix: d,
      reconstructed: reconstructMatrix(d, 3, 3),
      directMatrix: dir,
    }
  }, [baseMatrix, rect, rectValid.valid])

  const matchesDirect =
    JSON.stringify(reconstructed) === JSON.stringify(directMatrix)

  return (
    <Card className="my-5" data-testid="mdx-rectangle-update-explorer">
      <CardHeader>
        <strong className="text-base font-semibold">Interactive 2D Rectangle Update Studio (3 × 3)</strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "grid", gap: "0.5rem", gridTemplateColumns: "repeat(auto-fit, minmax(90px, 1fr))" }}>
            {[
              { label: "Top r1", value: r1, set: setR1, max: 2 },
              { label: "Left c1", value: c1, set: setC1, max: 2 },
              { label: "Bot r2", value: r2, set: setR2, max: 2 },
              { label: "Right c2", value: c2, set: setC2, max: 2 },
            ].map((item) => (
              <label key={item.label} style={{ display: "grid", gap: "0.2rem" }}>
                <span className="rabit-algo-kicker">{item.label}</span>
                <Input
                  type="number"
                  min={0}
                  max={item.max}
                  value={String(item.value)}
                  onChange={(e) =>
                    item.set(Math.max(0, Math.min(item.max, Math.trunc(Number(e.target.value) || 0))))
                  }
                />
              </label>
            ))}
            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Delta v</span>
              <Input
                type="number"
                value={String(delta)}
                onChange={(e) => setDelta(Math.trunc(Number(e.target.value) || 0))}
              />
            </label>
          </div>

          {!rectValid.valid ? (
            <Badge tone="danger">{rectValid.reason}</Badge>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              <Badge tone="success">D[{r1}][{c1}] += {delta}</Badge>
              <Badge tone="warning">D[{r1}][{c2 + 1}] -= {delta}</Badge>
              <Badge tone="warning">D[{r2 + 1}][{c1}] -= {delta}</Badge>
              <Badge tone="success">D[{r2 + 1}][{c2 + 1}] += {delta}</Badge>
              <Badge tone={matchesDirect ? "success" : "danger"}>
                Direct oracle match: {matchesDirect ? "Yes" : "No"}
              </Badge>
            </div>
          )}

          <div style={{ display: "grid", gap: "0.65rem", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            <InsetPanel>
              <span className="rabit-algo-kicker">Padded Difference D (4 × 4)</span>
              <div style={{ display: "grid", gap: "0.25rem", marginTop: "0.4rem", fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                {diffMatrix.map((row, r) => (
                  <div key={`mdr-${r}`}>[{row.join(", ")}]</div>
                ))}
              </div>
            </InsetPanel>
            <InsetPanel>
              <span className="rabit-algo-kicker">Reconstructed Matrix A&apos; (3 × 3)</span>
              <div style={{ display: "grid", gap: "0.25rem", marginTop: "0.4rem", fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                {reconstructed.map((row, r) => (
                  <div key={`mor-${r}`}>[{row.join(", ")}]</div>
                ))}
              </div>
            </InsetPanel>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function DifferenceComparisonWorkspace() {
  const [n, setN] = useState(1000)
  const [q, setQ] = useState(100)
  const [pct, setPct] = useState(100)

  const avgK = Math.max(1, Math.round((n * pct) / 100))
  const directWrites = q * avgK
  const diffBoundaryWrites = 2 * q
  const diffTotalWrites = n + 1 + 2 * q + n
  const ratio =
    diffTotalWrites > 0 ? (directWrites / diffTotalWrites).toFixed(2) : "1.00"

  return (
    <Card className="my-5" data-testid="mdx-difference-comparison-workspace">
      <CardHeader>
        <strong className="text-base font-semibold">Range Update vs Direct Operation-Count Model</strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "grid", gap: "0.65rem", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Array size n: {n}</span>
              <input
                type="range"
                min={10}
                max={2000}
                step={10}
                value={n}
                onChange={(e) => setN(Number(e.target.value))}
              />
            </label>
            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Updates q: {q}</span>
              <input
                type="range"
                min={1}
                max={500}
                step={1}
                value={q}
                onChange={(e) => setQ(Number(e.target.value))}
              />
            </label>
            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="rabit-algo-kicker">Mean range %: {pct}%</span>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={pct}
                onChange={(e) => setPct(Number(e.target.value))}
              />
            </label>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            <Badge tone="warning">
              Direct writes (Σkᵢ): {directWrites.toLocaleString()}
            </Badge>
            <Badge tone="information">
              Diff boundary writes (2q): {diffBoundaryWrites.toLocaleString()}
            </Badge>
            <Badge tone="success">
              Complete diff workload (n+1+2q+n): {diffTotalWrites.toLocaleString()}
            </Badge>
            <Badge tone={directWrites > diffTotalWrites ? "success" : "note"}>
              {directWrites > diffTotalWrites
                ? `${ratio}× fewer total writes`
                : "Single small update favors direct"}
            </Badge>
          </div>
          <Text variant="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Theoretical element-write count model comparing direct range mutations against padded Difference Array construction + batched boundary writes + final reconstruction (not a wall-clock runtime benchmark).
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
