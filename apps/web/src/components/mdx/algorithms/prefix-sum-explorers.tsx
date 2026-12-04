"use client"

import {
  applyUniversalEvent,
  computeDirectRangeSum,
  computeDirectRectangleSum,
  computePrefixCostEstimate,
  generateExecutionTrace,
  parseNumericArrayText,
  PREFIX_SUM_CLASSIC_MATRIX,
  PREFIX_SUM_CLASSIC_VALUES,
  prefixSumAlgorithm,
  reconstructStateAtStep,
  type PrefixRepresentation,
  type PrefixSubarrayStrategy,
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
import { MatrixPrefixView } from "../../../features/algorithms/arrays/components/matrix-prefix-view"

export function PrefixConstructionExplorer() {
  const [rawArray, setRawArray] = useState(
    PREFIX_SUM_CLASSIC_VALUES.join(", "),
  )
  const [representation, setRepresentation] =
    useState<PrefixRepresentation>("exclusive")
  const [stepIdx, setStepIdx] = useState(0)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 10, integerOnly: true }),
    [rawArray],
  )
  const values = useMemo(
    () =>
      parsed.ok && parsed.values.length > 0
        ? parsed.values
        : [...PREFIX_SUM_CLASSIC_VALUES],
    [parsed],
  )

  const trace = useMemo(() => {
    const out = generateExecutionTrace(
      prefixSumAlgorithm,
      {
        values,
        capacity: Math.max(8, values.length),
        mode: "construction",
        representation,
      },
      { variant: "construction", limits: { maxTraceEvents: 2000 } },
    )
    return out.ok ? out.trace : null
  }, [representation, values])

  const maxStep = Math.max(0, (trace?.events.length ?? 1) - 1)
  const safeStep = Math.min(stepIdx, maxStep)
  const reconstructed = useMemo(() => {
    if (!trace) return null
    return reconstructStateAtStep(trace, applyUniversalEvent, safeStep)
  }, [safeStep, trace])
  const pfx = reconstructed?.state.prefixSumState
  const m = reconstructed?.state.metrics

  return (
    <Card variant="framed" data-testid="prefix-construction-studio" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Interactive Prefix Construction Studio
          </strong>
          <Badge tone="information">
            {representation === "exclusive"
              ? "Exclusive · Length n + 1"
              : "Inclusive · Length n"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <div style={{ flex: "1 1 230px" }}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Input array A (up to 10 integers)
              </Text>
              <Input
                aria-label="Prefix construction input array"
                value={rawArray}
                onChange={(e) => {
                  setRawArray(e.target.value)
                  setStepIdx(0)
                }}
              />
            </div>
            <div style={{ flex: "0 1 200px" }}>
              <SelectField
                label="Representation"
                value={representation}
                onValueChange={(v) => {
                  setRepresentation(v === "inclusive" ? "inclusive" : "exclusive")
                  setStepIdx(0)
                }}
                options={[
                  { value: "exclusive", label: "Exclusive (P[0] = 0)" },
                  { value: "inclusive", label: "Inclusive (P[i] = sum A[0..i])" },
                ]}
              />
            </div>
          </div>

          {!parsed.ok && (
            <InlineMessage variant="warning">
              <span>{parsed.error} — showing fallback sample while editing.</span>
            </InlineMessage>
          )}

          {pfx && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.55rem",
                padding: "0.75rem",
                borderRadius: "var(--radius-sm)",
                background: "var(--surface-recessed)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Original A (length {pfx.logicalLength})
              </Text>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {pfx.input.map((v, idx) => (
                  <div
                    key={`in-${idx}`}
                    style={{
                      minWidth: "2.4rem",
                      padding: "0.35rem 0.5rem",
                      borderRadius: "var(--radius-sm)",
                      border: `1px solid ${pfx.activeInputIndex === idx ? "var(--accent)" : "var(--border-subtle)"}`,
                      background: "var(--surface-raised)",
                      textAlign: "center",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    <div style={{ fontSize: "0.65rem", color: "var(--text-tertiary)" }}>A[{idx}]</div>
                    <div style={{ fontWeight: 700 }}>{v}</div>
                  </div>
                ))}
              </div>

              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)", marginTop: "0.25rem" }}>
                Prefix P ({pfx.prefix.length} slots — uncomputed shown as —)
              </Text>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {pfx.prefix.map((v, idx) => {
                  const isSentinel = representation === "exclusive" && idx === 0
                  return (
                    <div
                      key={`px-${idx}`}
                      style={{
                        minWidth: "2.5rem",
                        padding: "0.35rem 0.5rem",
                        borderRadius: "var(--radius-sm)",
                        border: `1px solid ${pfx.activePrefixIndex === idx ? "var(--accent)" : isSentinel ? "var(--info)" : "var(--border-subtle)"}`,
                        background:
                          v === null
                            ? "var(--surface-muted)"
                            : "var(--surface-raised)",
                        textAlign: "center",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      <div style={{ fontSize: "0.65rem", color: "var(--text-tertiary)" }}>
                        {isSentinel ? "P[0] sentinel" : `P[${idx}]`}
                      </div>
                      <div style={{ fontWeight: 700 }}>{v === null ? "—" : v}</div>
                    </div>
                  )
                })}
              </div>

              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.84rem", marginTop: "0.25rem" }}>
                {pfx.lastOperationDetails?.formula ??
                  pfx.lastOperationDetails?.detail ??
                  "Step through construction to inspect each cumulative write."}
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
            <Button
              size="sm"
              variant="outline"
              disabled={safeStep === 0}
              onClick={() => setStepIdx(0)}
            >
              Restart
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={safeStep === 0}
              onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
            >
              Prev step
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={safeStep >= maxStep}
              onClick={() => setStepIdx((s) => Math.min(maxStep, s + 1))}
            >
              Next step
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={safeStep >= maxStep}
              onClick={() => setStepIdx(maxStep)}
            >
              Jump to end
            </Button>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
              Step {safeStep + 1} / {maxStep + 1}
            </Text>
          </div>

          {m && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.5rem" }}>
              <StatCard label="Input reads" value={m.inputReads} />
              <StatCard label="Prefix reads" value={m.prefixReads} />
              <StatCard label="Additions" value={m.additions} />
              <StatCard label="Prefix writes" value={m.prefixWrites} />
              <StatCard label="Sentinel writes" value={m.sentinelWrites} />
            </div>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function RangeQueryExplorer() {
  const [representation, setRepresentation] =
    useState<PrefixRepresentation>("exclusive")
  const [leftText, setLeftText] = useState("2")
  const [rightText, setRightText] = useState("5")

  const values = PREFIX_SUM_CLASSIC_VALUES
  const left = Math.trunc(Number(leftText) || 0)
  const right = Math.trunc(Number(rightText) || 0)
  const invalid =
    left < 0 || right >= values.length || left > right || !Number.isInteger(left) || !Number.isInteger(right)

  const outcome = useMemo(() => {
    if (invalid) return null
    const out = generateExecutionTrace(
      prefixSumAlgorithm,
      {
        values: [...values],
        capacity: 8,
        mode: "range-query",
        representation,
        query: { id: "q-doc", left, right },
      },
      { variant: "range-query", limits: { maxTraceEvents: 2000 } },
    )
    if (!out.ok) return null
    const pfx = out.trace.finalState.prefixSumState
    return {
      pfx,
      metrics: out.trace.finalState.metrics,
      directSum: computeDirectRangeSum(values, left, right),
    }
  }, [invalid, left, representation, right, values])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Range Query Cancellation Explorer
          </strong>
          <Badge tone={invalid ? "danger" : "success"}>
            {invalid ? "Invalid bounds" : `Query [${left}, ${right}]`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <div style={{ flex: "1 1 180px" }}>
              <SelectField
                label="Prefix convention"
                value={representation}
                onValueChange={(v) =>
                  setRepresentation(v === "inclusive" ? "inclusive" : "exclusive")
                }
                options={[
                  { value: "exclusive", label: "Exclusive: P[R+1] - P[L]" },
                  { value: "inclusive", label: "Inclusive: P[R] - P[L-1]" },
                ]}
              />
            </div>
            <div style={{ flex: "0 1 110px" }}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Left (L)
              </Text>
              <Input
                aria-label="Range query L"
                type="number"
                value={leftText}
                onChange={(e) => setLeftText(e.target.value)}
              />
            </div>
            <div style={{ flex: "0 1 110px" }}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Right (R)
              </Text>
              <Input
                aria-label="Range query R"
                type="number"
                value={rightText}
                onChange={(e) => setRightText(e.target.value)}
              />
            </div>
          </div>

          {invalid && (
            <InlineMessage variant="warning">
              <span>
                Range endpoints must satisfy 0 ≤ L ≤ R &lt; {values.length}. Reversed ranges like [5, 2] are rejected explicitly.
              </span>
            </InlineMessage>
          )}

          {outcome?.pfx && (
            <Stack gap={8}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {values.map((v, idx) => {
                  const inQuery = idx >= left && idx <= right
                  const isCancelled = idx < left
                  return (
                    <div
                      key={`rq-el-${idx}`}
                      style={{
                        minWidth: "2.5rem",
                        padding: "0.35rem 0.5rem",
                        borderRadius: "var(--radius-sm)",
                        border: `1px solid ${inQuery ? "var(--success)" : isCancelled ? "var(--warning)" : "var(--border-subtle)"}`,
                        background: inQuery
                          ? "var(--accent-subtle)"
                          : "var(--surface-recessed)",
                        textAlign: "center",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      <div style={{ fontSize: "0.65rem", color: "var(--text-tertiary)" }}>
                        {isCancelled ? "cancel" : inQuery ? "keep" : `i=${idx}`}
                      </div>
                      <div style={{ fontWeight: 700 }}>{v}</div>
                    </div>
                  )
                })}
              </div>
              <div
                style={{
                  padding: "0.65rem 0.85rem",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--surface-recessed)",
                  border: "1px solid var(--border-subtle)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.86rem",
                }}
              >
                {outcome.pfx.activeQueryResult?.formulaText ??
                  outcome.pfx.lastOperationDetails?.formula ??
                  ""}{" "}
                · Direct oracle sum: {outcome.directSum}
              </div>
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function PreprocessingCostExplorer() {
  const [n, setN] = useState(500)
  const [q, setQ] = useState(50)
  const [avgLen, setAvgLen] = useState(250)
  const [rep, setRep] = useState<PrefixRepresentation>("exclusive")

  const safeAvg = Math.min(n, avgLen)
  const est = computePrefixCostEstimate({
    n,
    q,
    avgQueryLength: safeAvg,
    representation: rep,
  })
  const prefixCheaper = est.prefixArithmeticOps < est.directArithmeticOps

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Break-Even Analyzer: Prefix Sum Θ(n + q) vs. Direct Loop Θ(q · len)
          </strong>
          <Badge tone="information">
            {prefixCheaper ? "Prefix Sum cheaper" : "Direct loop competitive"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.65rem" }}>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.82rem" }}>
              Array length n = <strong>{n}</strong>
              <input
                type="range"
                aria-label="Break-even array length"
                min={10}
                max={2000}
                step={10}
                value={n}
                onChange={(e) => setN(Number(e.target.value))}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.82rem" }}>
              Queries q = <strong>{q}</strong>
              <input
                type="range"
                aria-label="Break-even query count"
                min={1}
                max={200}
                value={q}
                onChange={(e) => setQ(Number(e.target.value))}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.82rem" }}>
              Avg query length = <strong>{safeAvg}</strong>
              <input
                type="range"
                aria-label="Break-even query length"
                min={1}
                max={n}
                value={safeAvg}
                onChange={(e) => setAvgLen(Number(e.target.value))}
              />
            </label>
            <SelectField
              label="Representation"
              value={rep}
              onValueChange={(v) => setRep(v === "inclusive" ? "inclusive" : "exclusive")}
              options={[
                { value: "exclusive", label: "Exclusive (n+1)" },
                { value: "inclusive", label: "Inclusive (n)" },
              ]}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: "0.5rem" }}>
            <StatCard
              label="Prefix Total Ops"
              value={est.prefixArithmeticOps}
              description={`Build ${est.buildAdditions} + Query ${est.querySubtractions}`}
            />
            <StatCard
              label="Direct Loop Ops"
              value={est.directArithmeticOps}
              description={`${q} x ${safeAvg} element reads`}
            />
            <StatCard
              label="Auxiliary Slots"
              value={est.buildPrefixWrites}
              description={rep === "exclusive" ? "n + 1 prefix slots" : "n prefix slots"}
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function SubarraySumExplorer() {
  const [rawArray, setRawArray] = useState("1, 2, 1, 2, 1")
  const [targetKText, setTargetKText] = useState("3")
  const [strategy, setStrategy] =
    useState<PrefixSubarrayStrategy>("optimized-map")

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 10, integerOnly: true }),
    [rawArray],
  )
  const values = useMemo(
    () => (parsed.ok && parsed.values.length > 0 ? parsed.values : [1, 2, 1, 2, 1]),
    [parsed],
  )
  const k = Math.trunc(Number(targetKText) || 0)

  const outcome = useMemo(() => {
    const out = generateExecutionTrace(
      prefixSumAlgorithm,
      {
        values,
        capacity: Math.max(8, values.length),
        mode: "subarray-sum",
        representation: "exclusive",
        targetK: k,
        subarrayStrategy: strategy,
      },
      { variant: "subarray-sum", limits: { maxTraceEvents: 2500 } },
    )
    return out.ok ? out.trace : null
  }, [k, strategy, values])

  const pfx = outcome?.finalState.prefixSumState
  const m = outcome?.finalState.metrics

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            Subarray Sum Equals K — Hash-Map Complement Explorer
          </strong>
          <Badge tone="information">
            {pfx ? `${pfx.totalMatches} matches` : "—"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <div style={{ flex: "1 1 210px" }}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Array (supports negatives & zeroes)
              </Text>
              <Input
                aria-label="Subarray sum array input"
                value={rawArray}
                onChange={(e) => setRawArray(e.target.value)}
              />
            </div>
            <div style={{ flex: "0 1 110px" }}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Target K
              </Text>
              <Input
                aria-label="Subarray sum target K"
                type="number"
                value={targetKText}
                onChange={(e) => setTargetKText(e.target.value)}
              />
            </div>
            <div style={{ flex: "1 1 190px" }}>
              <SelectField
                label="Strategy"
                value={strategy}
                onValueChange={(v) =>
                  setStrategy(
                    v === "quadratic-prefix" ? "quadratic-prefix" : "optimized-map",
                  )
                }
                options={[
                  { value: "optimized-map", label: "Hash-map Θ(n)" },
                  { value: "quadratic-prefix", label: "Quadratic prefix Θ(n²)" },
                ]}
              />
            </div>
          </div>

          {pfx && (
            <Stack gap={8}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                {pfx.frequencyEntries.map(([sumKey, freqVal]) => (
                  <Badge key={sumKey} tone={sumKey === 0 ? "information" : "note"}>
                    {`freq[${sumKey}] = ${freqVal}`}
                  </Badge>
                ))}
              </div>
              <div style={{ fontSize: "0.84rem", fontFamily: "var(--font-mono)" }}>
                Matches: {pfx.matchingRanges.length > 0
                  ? pfx.matchingRanges.map(([s, e]) => `[${s}..${e}]`).join(", ")
                  : "None"}
              </div>
              {m && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: "0.5rem" }}>
                  <StatCard label="Matches" value={m.matchesCounted} />
                  <StatCard label="Match lookups" value={m.frequencyMatchLookups} />
                  <StatCard label="Map updates" value={m.frequencyWrites} />
                  <StatCard label="Distinct keys" value={m.distinctPrefixKeys} />
                </div>
              )}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function MatrixInclusionExclusionExplorer() {
  const [topText, setTopText] = useState("1")
  const [leftText, setLeftText] = useState("1")
  const [bottomText, setBottomText] = useState("2")
  const [rightText, setRightText] = useState("2")

  const matrix = useMemo(() => PREFIX_SUM_CLASSIC_MATRIX.map((r) => [...r]), [])
  const rows = matrix.length
  const cols = matrix[0]?.length ?? 0
  const top = Math.trunc(Number(topText) || 0)
  const left = Math.trunc(Number(leftText) || 0)
  const bottom = Math.trunc(Number(bottomText) || 0)
  const right = Math.trunc(Number(rightText) || 0)
  const invalid =
    top < 0 ||
    left < 0 ||
    bottom >= rows ||
    right >= cols ||
    top > bottom ||
    left > right

  const trace = useMemo(() => {
    if (invalid) return null
    const out = generateExecutionTrace(
      prefixSumAlgorithm,
      {
        values: [],
        capacity: 0,
        mode: "matrix-prefix",
        representation: "exclusive",
        matrix,
        rectangle: { id: "rect-doc", top, left, bottom, right },
      },
      { variant: "matrix-prefix", limits: { maxTraceEvents: 2000 } },
    )
    return out.ok ? out.trace : null
  }, [bottom, invalid, left, matrix, right, top])

  const finalPfx = trace?.finalState.prefixSumState
  const directRectSum = !invalid
    ? computeDirectRectangleSum(matrix, { id: "direct", top, left, bottom, right })
    : null

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            2D Prefix Matrix &amp; Inclusion-Exclusion Explorer
          </strong>
          <Badge tone={invalid ? "danger" : "success"}>
            {invalid
              ? "Invalid rectangle"
              : `Sum = ${finalPfx?.rectangleResult?.sum ?? directRectSum ?? "—"}`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(60px, 1fr))", gap: "0.5rem" }}>
            <div>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>r1</Text>
              <Input aria-label="2D top row r1" type="number" value={topText} onChange={(e) => setTopText(e.target.value)} />
            </div>
            <div>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>c1</Text>
              <Input aria-label="2D left col c1" type="number" value={leftText} onChange={(e) => setLeftText(e.target.value)} />
            </div>
            <div>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>r2</Text>
              <Input aria-label="2D bottom row r2" type="number" value={bottomText} onChange={(e) => setBottomText(e.target.value)} />
            </div>
            <div>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>c2</Text>
              <Input aria-label="2D right col c2" type="number" value={rightText} onChange={(e) => setRightText(e.target.value)} />
            </div>
          </div>

          {invalid && (
            <InlineMessage variant="warning">
              <span>Rectangle coordinates must satisfy 0 ≤ r1 ≤ r2 &lt; {rows} and 0 ≤ c1 ≤ c2 &lt; {cols}.</span>
            </InlineMessage>
          )}

          {finalPfx && (
            <MatrixPrefixView
              matrixInput={finalPfx.matrixInput}
              matrixPrefix={finalPfx.matrixPrefix}
              activeCell={finalPfx.activeMatrixCell}
              activeRectangle={finalPfx.activeRectangle}
              operandCells={finalPfx.matrixOperandCells}
              rectangleResult={finalPfx.rectangleResult}
            />
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function PrefixAlgorithmComparison() {
  const sample = PREFIX_SUM_CLASSIC_VALUES
  const q = { id: "cmp-q", left: 2, right: 5 }
  const excl = generateExecutionTrace(
    prefixSumAlgorithm,
    { values: [...sample], capacity: 8, mode: "range-query", representation: "exclusive", query: q },
    { variant: "range-query" },
  )
  const incl = generateExecutionTrace(
    prefixSumAlgorithm,
    { values: [...sample], capacity: 8, mode: "range-query", representation: "inclusive", query: q },
    { variant: "range-query" },
  )
  const directSum = computeDirectRangeSum(sample, q.left, q.right)

  const em = excl.ok ? excl.trace.finalState.metrics : null
  const im = incl.ok ? incl.trace.finalState.metrics : null

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <strong style={{ fontSize: "0.96rem" }}>
          Prefix Strategy Comparison on [3, 1, 4, 2, 5, 6, 2] · Query [2, 5]
        </strong>
      </CardHeader>
      <CardContent>
        <div className="rabit-algo-matrix-scroll">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-subtle)", textAlign: "left" }}>
                <th style={{ padding: "0.45rem" }}>Approach</th>
                <th style={{ padding: "0.45rem" }}>Answer</th>
                <th style={{ padding: "0.45rem" }}>Build Input Reads</th>
                <th style={{ padding: "0.45rem" }}>Query Reads</th>
                <th style={{ padding: "0.45rem" }}>Aux Slots</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: "0.45rem" }}>Exclusive Prefix P[0]=0</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {excl.ok ? (excl.trace.finalState.prefixSumState?.activeQueryResult?.sum ?? excl.trace.finalState.prefixSumState?.queryHistory[0]?.sum) : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{em?.inputReads ?? "—"}</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{em?.prefixReads ?? "—"}</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{sample.length + 1}</td>
              </tr>
              <tr>
                <td style={{ padding: "0.45rem" }}>Inclusive Prefix</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {incl.ok ? (incl.trace.finalState.prefixSumState?.activeQueryResult?.sum ?? incl.trace.finalState.prefixSumState?.queryHistory[0]?.sum) : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{im?.inputReads ?? "—"}</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{im?.prefixReads ?? "—"}</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{sample.length}</td>
              </tr>
              <tr>
                <td style={{ padding: "0.45rem" }}>Direct Loop</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{directSum}</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>0</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{q.right - q.left + 1}</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>0</td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
