"use client"

import {
  applyUniversalEvent,
  computeDirectRangeSum,
  generateExecutionTrace,
  parseNumericArrayText,
  prefixSumAlgorithm,
  reconstructStateAtStep,
  SUFFIX_SUM_CLASSIC_VALUES,
  SUFFIX_SUM_FIVE_VALUES,
  suffixSumAlgorithm,
  type EquilibriumStrategy,
  type EquilibriumTarget,
  type ProductStrategy,
  type SuffixRepresentation,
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

export function SuffixConstructionExplorer() {
  const [rawArray, setRawArray] = useState(
    SUFFIX_SUM_FIVE_VALUES.join(", "),
  )
  const [representation, setRepresentation] =
    useState<SuffixRepresentation>("padded-inclusive")
  const [stepIdx, setStepIdx] = useState(0)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 10, integerOnly: true }),
    [rawArray],
  )
  const values = useMemo(
    () =>
      parsed.ok && parsed.values.length > 0
        ? parsed.values
        : [...SUFFIX_SUM_FIVE_VALUES],
    [parsed],
  )

  const trace = useMemo(() => {
    const out = generateExecutionTrace(
      suffixSumAlgorithm,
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
  const ss = reconstructed?.state.suffixSumState
  const m = reconstructed?.state.metrics

  return (
    <Card
      variant="framed"
      data-testid="suffix-construction-studio"
      style={{ marginBlock: "1rem" }}
    >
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
            Reverse Accumulation Studio (Right → Left)
          </strong>
          <Badge tone="information">
            {representation === "padded-inclusive"
              ? "Padded · S[n] = 0 · len n + 1"
              : representation === "exclusive"
                ? "Exclusive · E[n-1] = 0 · len n"
                : "Inclusive · len n"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <div style={{ flex: "1 1 230px" }}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Custom array A (up to 10 integers)
              </Text>
              <Input
                aria-label="Suffix construction input array"
                value={rawArray}
                onChange={(e) => {
                  setRawArray(e.target.value)
                  setStepIdx(0)
                }}
              />
            </div>
            <div style={{ flex: "0 1 220px" }}>
              <SelectField
                label="Representation"
                value={representation}
                onValueChange={(v) => {
                  setRepresentation(
                    v === "inclusive"
                      ? "inclusive"
                      : v === "exclusive"
                        ? "exclusive"
                        : "padded-inclusive",
                  )
                  setStepIdx(0)
                }}
                options={[
                  { value: "padded-inclusive", label: "Padded inclusive (S[n]=0)" },
                  { value: "inclusive", label: "Inclusive (len n)" },
                  { value: "exclusive", label: "Exclusive (len n)" },
                ]}
              />
            </div>
          </div>

          {!parsed.ok && (
            <InlineMessage variant="warning">
              <span>{parsed.error} — showing fallback sample while editing.</span>
            </InlineMessage>
          )}

          {ss && (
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
                Original A (length {ss.logicalLength})
              </Text>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {ss.input.map((v, idx) => (
                  <div
                    key={`sin-${idx}`}
                    style={{
                      minWidth: "2.4rem",
                      padding: "0.35rem 0.5rem",
                      borderRadius: "var(--radius-sm)",
                      border: `1px solid ${ss.activeInputIndex === idx ? "var(--accent)" : "var(--border-subtle)"}`,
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
                Suffix {representation === "exclusive" ? "E" : "S"} ({ss.suffix.length} slots — uncomputed shown as —)
              </Text>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {ss.suffix.map((v, idx) => {
                  const isSentinel =
                    (representation === "padded-inclusive" && idx === ss.logicalLength) ||
                    (representation === "exclusive" && idx === ss.logicalLength - 1)
                  return (
                    <div
                      key={`sx-${idx}`}
                      style={{
                        minWidth: "2.5rem",
                        padding: "0.35rem 0.5rem",
                        borderRadius: "var(--radius-sm)",
                        border: `1px solid ${ss.activeSuffixIndex === idx ? "var(--accent)" : isSentinel ? "var(--info)" : "var(--border-subtle)"}`,
                        background:
                          v === null
                            ? "var(--surface-muted)"
                            : "var(--surface-raised)",
                        textAlign: "center",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      <div style={{ fontSize: "0.65rem", color: "var(--text-tertiary)" }}>
                        {isSentinel
                          ? representation === "exclusive"
                            ? `E[${idx}] sentinel`
                            : `S[${idx}] sentinel`
                          : representation === "exclusive"
                            ? `E[${idx}]`
                            : `S[${idx}]`}
                      </div>
                      <div style={{ fontWeight: 700 }}>{v === null ? "—" : v}</div>
                    </div>
                  )
                })}
              </div>

              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.84rem", marginTop: "0.25rem" }}>
                {ss.lastOperationDetails?.formula ??
                  ss.lastOperationDetails?.detail ??
                  "Step right-to-left to inspect each reverse addition."}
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
              <StatCard label="Suffix reads" value={m.suffixReads} />
              <StatCard label="Additions" value={m.additions} />
              <StatCard label="Suffix writes" value={m.suffixWrites} />
              <StatCard label="Sentinel writes" value={m.sentinelWrites} />
            </div>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function PrefixSuffixExplorer() {
  const values = SUFFIX_SUM_FIVE_VALUES
  const [boundary, setBoundary] = useState(3)

  const outcome = useMemo(() => {
    const out = generateExecutionTrace(
      suffixSumAlgorithm,
      {
        values: [...values],
        capacity: 8,
        mode: "prefix-suffix",
        splitBoundary: boundary,
      },
      { variant: "prefix-suffix", limits: { maxTraceEvents: 2000 } },
    )
    return out.ok ? out.trace.finalState.suffixSumState : null
  }, [boundary, values])

  const P = (outcome?.prefixCompare ?? []) as number[]
  const S = (outcome?.suffix ?? []) as number[]
  const pk = P[boundary] ?? 0
  const sk = S[boundary] ?? 0
  const total = pk + sk

  return (
    <Card variant="framed" data-testid="prefix-suffix-explorer" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.96rem" }}>
            Prefix–Suffix Disjoint Identity Explorer
          </strong>
          <Badge tone="information">
            P[{boundary}] ({pk}) + S[{boundary}] ({sk}) = {total}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <label style={{ display: "grid", gap: "0.25rem", fontSize: "0.82rem" }}>
            Split boundary k = <strong>{boundary}</strong> (Prefix [0..{boundary - 1}] | Suffix [{boundary}..{values.length - 1}])
            <input
              type="range"
              aria-label="Prefix suffix split boundary k"
              min={0}
              max={values.length}
              value={boundary}
              onChange={(e) => setBoundary(Number(e.target.value))}
            />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.5rem" }}>
            <StatCard label={`P[${boundary}]`} value={pk} description={`Sum A[0..${boundary - 1}]`} />
            <StatCard label={`S[${boundary}]`} value={sk} description={`Sum A[${boundary}..n-1]`} />
            <StatCard label="TotalSum" value={total} description={`P[${boundary}] + S[${boundary}]`} />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {values.map((v, idx) => (
              <div
                key={`psx-${idx}`}
                style={{
                  minWidth: "2.5rem",
                  padding: "0.35rem 0.5rem",
                  borderRadius: "var(--radius-sm)",
                  border: `1px solid ${idx < boundary ? "var(--info)" : "var(--success)"}`,
                  background: "var(--surface-recessed)",
                  textAlign: "center",
                  fontFamily: "var(--font-mono)",
                }}
              >
                <div style={{ fontSize: "0.65rem", color: "var(--text-tertiary)" }}>
                  {idx < boundary ? "prefix" : "suffix"}
                </div>
                <div style={{ fontWeight: 700 }}>{v}</div>
              </div>
            ))}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function EquilibriumExplorer() {
  const [rawArray, setRawArray] = useState("1, 7, 3, 6, 5, 6")
  const [strategy, setStrategy] = useState<EquilibriumStrategy>("optimized")
  const [target, setTarget] = useState<EquilibriumTarget>("all")
  const [pivotIdx, setPivotIdx] = useState(3)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 10, integerOnly: true }),
    [rawArray],
  )
  const values = useMemo(
    () => (parsed.ok && parsed.values.length > 0 ? parsed.values : [1, 7, 3, 6, 5, 6]),
    [parsed],
  )
  const safePivot = Math.min(pivotIdx, values.length - 1)
  const leftSum = values.slice(0, safePivot).reduce((a, b) => a + b, 0)
  const rightSum = values.slice(safePivot + 1).reduce((a, b) => a + b, 0)

  const outcome = useMemo(() => {
    const out = generateExecutionTrace(
      suffixSumAlgorithm,
      {
        values,
        capacity: Math.max(8, values.length),
        mode: "equilibrium-index",
        equilibriumStrategy: strategy,
        equilibriumTarget: target,
      },
      { variant: "equilibrium-index", limits: { maxTraceEvents: 2500 } },
    )
    return out.ok ? out.trace.finalState : null
  }, [strategy, target, values])

  const found = outcome?.suffixSumState?.equilibriumIndices ?? []

  return (
    <Card variant="framed" data-testid="equilibrium-explorer" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.96rem" }}>Equilibrium Index Inspector</strong>
          <Badge tone={found.length > 0 ? "success" : "warning"}>
            Equilibria: [{found.join(", ") || "None"}]
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <div style={{ flex: "1 1 200px" }}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Array values
              </Text>
              <Input
                aria-label="Equilibrium input array"
                value={rawArray}
                onChange={(e) => {
                  setRawArray(e.target.value)
                  setPivotIdx(0)
                }}
              />
            </div>
            <div style={{ flex: "1 1 170px" }}>
              <SelectField
                label="Strategy"
                value={strategy}
                onValueChange={(v) => setStrategy(v === "precomputed" ? "precomputed" : "optimized")}
                options={[
                  { value: "optimized", label: "Optimized O(1) space" },
                  { value: "precomputed", label: "Precomputed P + S" },
                ]}
              />
            </div>
            <div style={{ flex: "0 1 150px" }}>
              <SelectField
                label="Target"
                value={target}
                onValueChange={(v) => setTarget(v === "first" ? "first" : "all")}
                options={[
                  { value: "all", label: "All indices" },
                  { value: "first", label: "First index" },
                ]}
              />
            </div>
          </div>

          <label style={{ display: "grid", gap: "0.25rem", fontSize: "0.82rem" }}>
            Inspect pivot index = <strong>{safePivot}</strong> (A[{safePivot}] = {values[safePivot]} excluded)
            <input
              type="range"
              aria-label="Equilibrium pivot slider"
              min={0}
              max={values.length - 1}
              value={safePivot}
              onChange={(e) => setPivotIdx(Number(e.target.value))}
            />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.5rem" }}>
            <StatCard label="Left sum" value={leftSum} />
            <StatCard label={`Pivot A[${safePivot}]`} value={values[safePivot] ?? 0} />
            <StatCard label="Right sum" value={rightSum} />
          </div>
          {found.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const next = found.find((idx) => idx > safePivot) ?? found[0]!
                setPivotIdx(next)
              }}
            >
              Jump to verified equilibrium ({found[0]})
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function PartitionExplorer() {
  const [rawArray, setRawArray] = useState("3, 1, 4, 2, 5")
  const [boundary, setBoundary] = useState(3)

  const parsed = useMemo(
    () => parseNumericArrayText(rawArray, { maxLength: 10, integerOnly: true }),
    [rawArray],
  )
  const values = useMemo(
    () => (parsed.ok ? parsed.values : [3, 1, 4, 2, 5]),
    [parsed],
  )
  const tooShort = values.length < 2
  const safeK = tooShort ? 1 : Math.min(Math.max(1, boundary), values.length - 1)

  const outcome = useMemo(() => {
    const out = generateExecutionTrace(
      suffixSumAlgorithm,
      {
        values,
        capacity: Math.max(8, values.length),
        mode: "minimum-partition-difference",
      },
      { variant: "minimum-partition-difference", limits: { maxTraceEvents: 2500 } },
    )
    return out.ok ? out.trace.finalState.suffixSumState : null
  }, [values])

  const leftSum = values.slice(0, safeK).reduce((a, b) => a + b, 0)
  const rightSum = values.slice(safeK).reduce((a, b) => a + b, 0)

  return (
    <Card variant="framed" data-testid="partition-explorer" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.96rem" }}>Partition Boundary Studio</strong>
          <Badge tone={tooShort ? "warning" : "success"}>
            {tooShort
              ? "Needs >= 2 elements"
              : `Best diff = ${outcome?.bestPartitionDifference ?? "—"} at k = [${outcome?.bestPartitionBoundaries.join(", ") ?? ""}]`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Custom array (valid splits 1 ≤ k &lt; n)
            </Text>
            <Input
              aria-label="Partition explorer input"
              value={rawArray}
              onChange={(e) => setRawArray(e.target.value)}
            />
          </div>
          {tooShort ? (
            <InlineMessage variant="warning">
              <span>Both left and right partitions must be nonempty, so arrays shorter than 2 elements return null.</span>
            </InlineMessage>
          ) : (
            <>
              <label style={{ display: "grid", gap: "0.25rem", fontSize: "0.82rem" }}>
                Split boundary k = <strong>{safeK}</strong>
                <input
                  type="range"
                  aria-label="Partition boundary slider"
                  min={1}
                  max={values.length - 1}
                  value={safeK}
                  onChange={(e) => setBoundary(Number(e.target.value))}
                />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.5rem" }}>
                <StatCard label="Left sum" value={leftSum} />
                <StatCard label="Right sum" value={rightSum} />
                <StatCard label="|L - R|" value={Math.abs(leftSum - rightSum)} />
              </div>
              {outcome && outcome.bestPartitionBoundaries.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBoundary(outcome.bestPartitionBoundaries[0]!)}
                >
                  Inspect optimal split (k = {outcome.bestPartitionBoundaries[0]})
                </Button>
              )}
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ProductExceptSelfExplorer() {
  const [rawArray, setRawArray] = useState("1, 2, 3, 4")
  const [strategy, setStrategy] = useState<ProductStrategy>("two-buffer")

  const parsed = useMemo(
    () =>
      parseNumericArrayText(rawArray, {
        maxLength: 8,
        minValue: -999,
        maxValue: 999,
        integerOnly: true,
      }),
    [rawArray],
  )
  const values = useMemo(
    () => (parsed.ok ? parsed.values : [1, 2, 3, 4]),
    [parsed],
  )

  const outcome = useMemo(() => {
    const out = generateExecutionTrace(
      suffixSumAlgorithm,
      {
        values,
        capacity: Math.max(4, values.length),
        mode: "product-except-self",
        productStrategy: strategy,
      },
      { variant: "product-except-self", limits: { maxTraceEvents: 2000 } },
    )
    return out.ok ? out.trace.finalState : null
  }, [strategy, values])

  const ss = outcome?.suffixSumState

  return (
    <Card variant="framed" data-testid="product-explorer" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.96rem" }}>Bidirectional Product Except Self Studio</strong>
          <Badge tone="information">
            {strategy === "optimized" ? "In-place output O(1) aux" : "L & R buffers O(n) aux"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <Button size="sm" variant="outline" onClick={() => setRawArray("1, 2, 3, 4")}>Basic</Button>
            <Button size="sm" variant="outline" onClick={() => setRawArray("1, 2, 0, 4")}>One zero</Button>
            <Button size="sm" variant="outline" onClick={() => setRawArray("0, 2, 0, 4")}>Two zeroes</Button>
            <Button size="sm" variant="outline" onClick={() => setRawArray("-1, 2, -3, 4")}>Signed</Button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <div style={{ flex: "1 1 200px" }}>
              <Input
                aria-label="Product except self input"
                value={rawArray}
                onChange={(e) => setRawArray(e.target.value)}
              />
            </div>
            <div style={{ flex: "0 1 210px" }}>
              <SelectField
                label="Strategy"
                value={strategy}
                onValueChange={(v) => setStrategy(v === "optimized" ? "optimized" : "two-buffer")}
                options={[
                  { value: "two-buffer", label: "Two buffers (L & R)" },
                  { value: "optimized", label: "Optimized output reuse" },
                ]}
              />
            </div>
          </div>

          {!parsed.ok && (
            <InlineMessage variant="warning">
              <span>{parsed.error}</span>
            </InlineMessage>
          )}

          {ss && (
            <Stack gap={8}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.84rem" }}>
                Output: [{ss.productOutput.map((v) => v ?? "—").join(", ")}]
              </div>
              {ss.productStrategy === "two-buffer" && (
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                  L (prefix): [{ss.productLeftBuffer.map((v) => v ?? "—").join(", ")}] | R (suffix): [{ss.productRightBuffer.map((v) => v ?? "—").join(", ")}]
                </div>
              )}
              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Multiplications: {ss.productMetrics.totalMultiplications} · Input reads: {ss.productMetrics.inputReads}
              </div>
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function SuffixComparisonWorkspace() {
  const sample = SUFFIX_SUM_CLASSIC_VALUES
  const q = { id: "cmp-sq", left: 2, right: 5 }
  const pfx = generateExecutionTrace(
    prefixSumAlgorithm,
    { values: [...sample], capacity: 8, mode: "range-query", representation: "exclusive", query: q },
    { variant: "range-query" },
  )
  const sfx = generateExecutionTrace(
    suffixSumAlgorithm,
    { values: [...sample], capacity: 8, mode: "range-query", representation: "padded-inclusive", query: q },
    { variant: "range-query" },
  )
  const directSum = computeDirectRangeSum(sample, q.left, q.right)

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <strong style={{ fontSize: "0.96rem" }}>
          Prefix vs. Suffix vs. Direct Range Summation on [3, 1, 4, 2, 5, 6, 2] · [2, 5]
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
                <td style={{ padding: "0.45rem" }}>Prefix Sum (Exclusive)</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {pfx.ok ? pfx.trace.finalState.prefixSumState?.activeQueryResult?.sum : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {pfx.ok ? pfx.trace.finalState.prefixSumState?.constructionMetrics.inputReads : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {pfx.ok ? pfx.trace.finalState.prefixSumState?.queryMetrics.prefixReads : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{sample.length + 1}</td>
              </tr>
              <tr>
                <td style={{ padding: "0.45rem" }}>Suffix Sum (Padded)</td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {sfx.ok ? sfx.trace.finalState.suffixSumState?.activeQueryResult?.sum : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {sfx.ok ? sfx.trace.finalState.suffixSumState?.constructionMetrics.inputReads : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>
                  {sfx.ok ? sfx.trace.finalState.suffixSumState?.queryMetrics.suffixReads : "—"}
                </td>
                <td style={{ padding: "0.45rem", fontFamily: "var(--font-mono)" }}>{sample.length + 1}</td>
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
