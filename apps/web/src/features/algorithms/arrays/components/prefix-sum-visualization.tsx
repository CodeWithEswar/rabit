"use client"

import {
  computePrefixCostEstimate,
  normalizePrefixRepresentation,
  PREFIX_SUM_LEARNING,
  PREFIX_SUM_SCENARIO_PRESETS,
  type PrefixRepresentation,
  type PrefixSumMode,
  type PrefixSumVisualizationState,
  type RangeQuerySpec,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useState } from "react"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import {
  ArrayCostExplorer,
  arraySizeOptions,
} from "./array-cost-explorer"
import { MatrixPrefixView } from "./matrix-prefix-view"

function formatPhaseBadge(
  ps: PrefixSumVisualizationState,
): { label: string; tone: "information" | "success" | "warning" } {
  if (ps.result) {
    if (ps.mode === "subarray-sum") {
      return { label: `Matches: ${ps.totalMatches}`, tone: "success" }
    }
    if (ps.mode === "matrix-prefix" && ps.rectangleResult) {
      return { label: `Rect sum: ${ps.rectangleResult.sum}`, tone: "success" }
    }
    if (ps.activeQueryResult) {
      return {
        label:
          ps.mode === "range-average"
            ? `Avg: ${Number(ps.activeQueryResult.average.toFixed(4))}`
            : `Sum: ${ps.activeQueryResult.sum}`,
        tone: "success",
      }
    }
    return { label: "Completed", tone: "success" }
  }
  return { label: ps.phase.replaceAll("_", " "), tone: "information" }
}

export function PrefixSumVisualization({
  state,
  rendererMode = "memory",
  onSeekStep,
  onSelectQuery,
  compact = false,
}: {
  state: UniversalVisualizationState
  rendererMode?: "memory" | "cells" | "matrix"
  onSeekStep?: (stepIndex: number) => void
  onSelectQuery?: (query: RangeQuerySpec) => void
  compact?: boolean
}) {
  const insideToolbar = useInsideVisualizationCanvasToolbar()
  const viewOptions = useResolvedVisualizationOptions("prefix-sum")
  const ps = state.prefixSumState

  if (!ps) {
    return (
      <InsetPanel data-testid="prefix-sum-visualization">
        <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
          Initializing Prefix Sum state…
        </Text>
      </InsetPanel>
    )
  }

  const badge = formatPhaseBadge(ps)
  const isMatrixMode = ps.mode === "matrix-prefix" || rendererMode === "matrix"
  const isSubarrayMode = ps.mode === "subarray-sum"
  const isFrequencyMode = ps.mode === "frequency-prefix"

  const maxAbsPrefix = Math.max(
    1,
    ...ps.prefix.map((v) => (v === null ? 0 : Math.abs(v))),
  )

  const selectedLeft = ps.activeQuery?.left ?? null
  const selectedRight = ps.activeQuery?.right ?? null

  return (
    <div className="rabit-array-viz" data-testid="prefix-sum-visualization">
      <div className="rabit-array-viz-toolbar">
        <div className="rabit-array-stage-meta">
          <Badge tone="information">{ps.mode.replaceAll("-", " ")}</Badge>
          {!isMatrixMode && !isSubarrayMode && (
            <Badge tone="note">
              {ps.representation === "exclusive"
                ? "Exclusive (P[0]=0, len n+1)"
                : "Inclusive (len n)"}
            </Badge>
          )}
          {ps.reusedSnapshot && (
            <Badge tone="success">Reused cached prefix snapshot</Badge>
          )}
        </div>
        {!insideToolbar && (
          <VisualizationViewOptions algorithmId="prefix-sum" compact />
        )}
      </div>

      <section
        className="rabit-array-stage"
        aria-label="Prefix Sum computation stage"
      >
        <header className="rabit-array-stage-header">
          <div className="rabit-array-stage-heading">
            <span className="rabit-algo-kicker">
              {isMatrixMode
                ? "2D Padded Prefix & Inclusion-Exclusion"
                : isSubarrayMode
                  ? `Subarray Sum Equals K = ${ps.targetK ?? 0} (${ps.subarrayStrategy})`
                  : isFrequencyMode
                    ? `Target Frequency Prefix (t = ${ps.frequencyTarget ?? 0})`
                    : "Cumulative Prefix Array & O(1) Query Cancellation"}
            </span>
          </div>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </header>

        {isMatrixMode ? (
          <MatrixPrefixView
            matrixInput={ps.matrixInput}
            matrixPrefix={ps.matrixPrefix}
            activeCell={ps.activeMatrixCell}
            activeRectangle={ps.activeRectangle}
            operandCells={ps.matrixOperandCells}
            rectangleResult={ps.rectangleResult}
            showCoordinates={viewOptions.showMatrixCoordinates !== false}
            showSentinels={viewOptions.showSentinelEntries !== false}
            showOverlapRegions={viewOptions.showOverlapRegions !== false}
          />
        ) : (
          <Stack gap={12}>
            {viewOptions.showValues !== false && (
              <div className="rabit-prefix-row-block">
                <div className="rabit-prefix-row-head">
                  <span className="rabit-algo-kicker">
                    Original array A (n = {ps.logicalLength}, capacity {ps.capacity})
                  </span>
                  {ps.activeInputIndex !== null && (
                    <Badge tone="warning">Index i = {ps.activeInputIndex}</Badge>
                  )}
                </div>
                <div className="rabit-prefix-cells-scroll">
                  <div
                    className="rabit-prefix-cells-row"
                    role="list"
                    aria-label="Original input array"
                  >
                    {ps.logicalLength === 0 ? (
                      <span
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--text-secondary)",
                          padding: "0.35rem 0",
                        }}
                      >
                        Empty array [] (0 elements)
                      </span>
                    ) : (
                      ps.input.map((val, idx) => {
                        const inSelected =
                          viewOptions.showSelectedRange !== false &&
                          selectedLeft !== null &&
                          selectedRight !== null &&
                          idx >= selectedLeft &&
                          idx <= selectedRight
                        const inCancelled =
                          viewOptions.showCancelledPrefix !== false &&
                          selectedLeft !== null &&
                          idx < selectedLeft
                        const isCurrent = ps.activeInputIndex === idx
                        const isMatchVal =
                          isFrequencyMode &&
                          ps.frequencyTarget !== null &&
                          val === ps.frequencyTarget
                        return (
                          <div
                            key={`orig-${idx}`}
                            role="listitem"
                            aria-label={`A[${idx}] = ${val}${inSelected ? " inside query range" : inCancelled ? " cancelled prefix" : ""}`}
                            className="rabit-prefix-cell"
                            data-current={isCurrent ? "true" : undefined}
                            data-selected={inSelected ? "true" : undefined}
                            data-cancelled={inCancelled ? "true" : undefined}
                            data-match={isMatchVal ? "true" : undefined}
                            data-compact={compact ? "true" : undefined}
                          >
                            {viewOptions.showIndices !== false && (
                              <span className="rabit-prefix-cell-idx">[{idx}]</span>
                            )}
                            <span className="rabit-prefix-cell-val">{val}</span>
                            <span className="rabit-prefix-cell-tag">
                              {inSelected
                                ? "keep"
                                : inCancelled
                                  ? "cancel"
                                  : isMatchVal
                                    ? "match"
                                    : "input"}
                            </span>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {isFrequencyMode && ps.indicator.length > 0 && (
              <div className="rabit-prefix-row-block">
                <div className="rabit-prefix-row-head">
                  <span className="rabit-algo-kicker">
                    Indicator row B[i] = (A[i] == {ps.frequencyTarget})
                  </span>
                </div>
                <div className="rabit-prefix-cells-scroll">
                  <div className="rabit-prefix-cells-row" role="list" aria-label="Indicator row">
                    {ps.indicator.map((bit, idx) => (
                      <div
                        key={`ind-${idx}`}
                        role="listitem"
                        className="rabit-prefix-cell"
                        data-match={bit === 1 ? "true" : undefined}
                        data-uncomputed={bit === null ? "true" : undefined}
                      >
                        <span className="rabit-prefix-cell-idx">B[{idx}]</span>
                        <span className="rabit-prefix-cell-val">
                          {bit === null ? "—" : bit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {ps.prefix.length > 0 && (
              <div className="rabit-prefix-row-block" data-testid="prefix-array-view">
                <div className="rabit-prefix-row-head">
                  <span className="rabit-algo-kicker">
                    {isFrequencyMode
                      ? `Frequency prefix F (len ${ps.prefix.length})`
                      : `${ps.representation === "exclusive" ? "Exclusive" : "Inclusive"} prefix array P (len ${ps.prefix.length})`}
                  </span>
                  {ps.leftOperand && ps.rightOperand && (
                    <Badge tone="information">
                      Operands: P[{ps.rightOperand.index}]={ps.rightOperand.value}, P[
                      {ps.leftOperand.index}]={ps.leftOperand.value}
                    </Badge>
                  )}
                </div>
                <div className="rabit-prefix-cells-scroll">
                  <div
                    className="rabit-prefix-cells-row"
                    role="list"
                    aria-label="Prefix sum array"
                  >
                    {ps.prefix.map((pVal, idx) => {
                      const isSentinel =
                        ps.representation === "exclusive" && idx === 0
                      if (isSentinel && viewOptions.showSentinelEntries === false) {
                        return null
                      }
                      const uncomputed = pVal === null
                      const isRightOp = ps.rightOperand?.index === idx
                      const isLeftOp = ps.leftOperand?.index === idx
                      const isWriting = ps.activePrefixIndex === idx
                      const barPct =
                        uncomputed || maxAbsPrefix === 0
                          ? 0
                          : Math.round((Math.abs(pVal) / maxAbsPrefix) * 100)
                      return (
                        <div
                          key={`pref-${idx}`}
                          role="listitem"
                          aria-label={`P[${idx}] = ${uncomputed ? "uncomputed" : pVal}`}
                          className="rabit-prefix-cell rabit-prefix-cell--prefix"
                          data-sentinel={isSentinel ? "true" : undefined}
                          data-uncomputed={uncomputed ? "true" : undefined}
                          data-right-op={isRightOp ? "true" : undefined}
                          data-left-op={isLeftOp ? "true" : undefined}
                          data-current={isWriting ? "true" : undefined}
                        >
                          {viewOptions.showIndices !== false && (
                            <span className="rabit-prefix-cell-idx">P[{idx}]</span>
                          )}
                          <span className="rabit-prefix-cell-val">
                            {uncomputed ? "—" : pVal}
                          </span>
                          <span className="rabit-prefix-cell-tag">
                            {isSentinel
                              ? "sentinel"
                              : isRightOp
                                ? "+ P[R+1]"
                                : isLeftOp
                                  ? "− cancel"
                                  : uncomputed
                                    ? "pending"
                                    : "built"}
                          </span>
                          {viewOptions.showCumulativeBars && !uncomputed && (
                            <div
                              className="rabit-prefix-mini-bar"
                              aria-hidden="true"
                              style={{ width: `${Math.max(8, barPct)}%` }}
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {isSubarrayMode && (
              <div className="rabit-subarray-studio" data-testid="prefix-frequency-map-view">
                <div className="rabit-subarray-stats">
                  <InsetPanel>
                    <Text variant="caption" style={{ color: "var(--text-secondary)", margin: 0 }}>
                      Running prefix
                    </Text>
                    <strong style={{ fontSize: "1.1rem" }}>
                      {ps.runningSum ?? 0}
                    </strong>
                  </InsetPanel>
                  <InsetPanel>
                    <Text variant="caption" style={{ color: "var(--text-secondary)", margin: 0 }}>
                      Required previous (prefix − K)
                    </Text>
                    <strong style={{ fontSize: "1.1rem" }}>
                      {ps.requiredPrefix ?? "—"}
                    </strong>
                  </InsetPanel>
                  <InsetPanel>
                    <Text variant="caption" style={{ color: "var(--text-secondary)", margin: 0 }}>
                      Matches added / Total
                    </Text>
                    <strong style={{ fontSize: "1.1rem" }}>
                      +{ps.matchesAdded} / {ps.totalMatches}
                    </strong>
                  </InsetPanel>
                </div>

                {viewOptions.showFrequencyMap !== false &&
                  ps.subarrayStrategy === "optimized-map" && (
                    <InsetPanel>
                      <Stack gap={8}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "0.4rem",
                          }}
                        >
                          <span className="rabit-algo-kicker">
                            Frequency map (deterministic sorted keys)
                          </span>
                          <Badge tone="note">
                            Distinct keys: {ps.frequencyEntries.length}
                          </Badge>
                        </div>
                        <div className="rabit-freq-map-grid">
                          {ps.frequencyEntries.length === 0 ? (
                            <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                              Awaiting initial freq[0] = 1 entry…
                            </Text>
                          ) : (
                            ps.frequencyEntries.map(([keyVal, freqCount]) => (
                              <div
                                key={`fmap-${keyVal}`}
                                className="rabit-freq-map-entry"
                                data-highlighted={
                                  ps.requiredPrefix === keyVal ? "true" : undefined
                                }
                              >
                                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                                  Prefix {keyVal}
                                </span>
                                <strong>{freqCount}×</strong>
                              </div>
                            ))
                          )}
                        </div>
                      </Stack>
                    </InsetPanel>
                  )}

                {ps.subarrayRows.length > 0 && (
                  <div className="rabit-algo-matrix-scroll">
                    <Table label="Subarray prefix hash map steps">
                      <TableHeader>
                        <TableRow>
                          <TableCell header>Index</TableCell>
                          <TableCell header>Value</TableCell>
                          <TableCell header>Prefix</TableCell>
                          <TableCell header>Required</TableCell>
                          <TableCell header>Matches</TableCell>
                          <TableCell header>Total</TableCell>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {ps.subarrayRows.map((row) => (
                          <TableRow key={`srow-${row.index}`}>
                            <TableCell>{row.index}</TableCell>
                            <TableCell>{row.value}</TableCell>
                            <TableCell>{row.prefix}</TableCell>
                            <TableCell>{row.required}</TableCell>
                            <TableCell>{row.matchesAdded}</TableCell>
                            <TableCell>
                              <strong>{row.totalMatches}</strong>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </Stack>
        )}

        {viewOptions.showFormulas !== false && (
          <InsetPanel data-testid="prefix-operation-inspector">
            <Stack gap={8}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <span className="rabit-algo-kicker">Mathematical operation inspector</span>
                {ps.activeQueryResult && (
                  <Badge tone="success">
                    Direct check = {ps.activeQueryResult.directVerification}
                  </Badge>
                )}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
                <strong>{ps.lastOperationDetails?.label ?? "Ready"}</strong>
                {ps.lastOperationDetails?.formula && (
                  <code
                    style={{
                      padding: "0.18rem 0.5rem",
                      borderRadius: "6px",
                      background: "var(--surface)",
                      border: "1px solid var(--border-inner)",
                      fontSize: "0.84rem",
                    }}
                  >
                    {ps.lastOperationDetails.formula}
                  </code>
                )}
              </div>
              <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                {ps.lastOperationDetails?.detail ??
                  "Build prefix snapshot or step through queries to observe exact arithmetic operations."}
              </Text>
              {viewOptions.showOperationMetrics !== false && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                  <Badge tone="note">
                    Build: inReads {ps.constructionMetrics.inputReads} · adds{" "}
                    {ps.constructionMetrics.additions} · writes{" "}
                    {ps.constructionMetrics.prefixWrites}
                  </Badge>
                  <Badge tone="information">
                    Query: pReads {ps.queryMetrics.prefixReads} · subs{" "}
                    {ps.queryMetrics.subtractions} · inReads {ps.queryMetrics.inputReads}
                  </Badge>
                  {ps.activeQueryResult && ps.mode === "range-average" && (
                    <Badge tone="success">
                      Average = {ps.activeQueryResult.sum} / {ps.activeQueryResult.length} ={" "}
                      {Number(ps.activeQueryResult.average.toFixed(4))}
                    </Badge>
                  )}
                </div>
              )}
            </Stack>
          </InsetPanel>
        )}

        {ps.queryHistory.length > 0 && (
          <Card variant="framed" data-testid="prefix-query-history-table">
            <CardHeader>
              <span className="rabit-algo-kicker">
                Completed queries ({ps.queryHistory.length})
              </span>
            </CardHeader>
            <CardContent>
              <div className="rabit-algo-matrix-scroll">
                <Table label="Executed prefix range queries">
                  <TableHeader>
                    <TableRow>
                      <TableCell header>Query</TableCell>
                      <TableCell header>Formula</TableCell>
                      <TableCell header>Sum</TableCell>
                      <TableCell header>Length</TableCell>
                      <TableCell header>Average</TableCell>
                      <TableCell header>Direct Verify</TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ps.queryHistory.map((qRes, idx) => (
                      <TableRow key={`${qRes.id}-${idx}`}>
                        <TableCell>
                          {onSelectQuery ? (
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() =>
                                onSelectQuery({
                                  id: qRes.id,
                                  left: qRes.left,
                                  right: qRes.right,
                                })
                              }
                            >
                              [{qRes.left}, {qRes.right}]
                            </Button>
                          ) : (
                            `[${qRes.left}, ${qRes.right}]`
                          )}
                        </TableCell>
                        <TableCell>
                          <code style={{ fontSize: "0.76rem" }}>{qRes.formulaText}</code>
                        </TableCell>
                        <TableCell>
                          <strong>{qRes.sum}</strong>
                        </TableCell>
                        <TableCell>{qRes.length}</TableCell>
                        <TableCell>{Number(qRes.average.toFixed(4))}</TableCell>
                        <TableCell>{qRes.directVerification}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      {ps.history.length > 0 && onSeekStep && (
        <Card variant="framed">
          <CardHeader>
            <span className="rabit-algo-kicker">Prefix step timeline</span>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              {ps.history.slice(0, 60).map((entry, idx) => (
                <Button
                  key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                  size="sm"
                  variant="outline"
                  onClick={() => onSeekStep(entry.stepIndex)}
                >
                  #{entry.stepIndex} {entry.operation}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function PrefixSumStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const ps = state.prefixSumState
  if (!ps) return null

  return (
    <InsetPanel data-testid="prefix-sum-status">
      <Stack gap={8}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.4rem",
          }}
        >
          <span className="rabit-algo-kicker">Prefix telemetry</span>
          <Badge tone={ps.result ? "success" : "information"}>
            {ps.mode} · {ps.representation}
          </Badge>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "0.45rem",
            fontSize: "0.78rem",
          }}
        >
          <div>
            Build reads / writes:{" "}
            <strong>
              {ps.constructionMetrics.inputReads} / {ps.constructionMetrics.prefixWrites}
            </strong>
          </div>
          <div>
            Build adds / subs:{" "}
            <strong>
              {ps.constructionMetrics.additions} / {ps.constructionMetrics.subtractions}
            </strong>
          </div>
          <div>
            Query pReads / subs:{" "}
            <strong>
              {ps.queryMetrics.prefixReads} / {ps.queryMetrics.subtractions}
            </strong>
          </div>
          <div>
            Map keys / matches:{" "}
            <strong>
              {ps.subarrayMetrics.distinctPrefixKeys} / {ps.totalMatches}
            </strong>
          </div>
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function PrefixSumExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (params: {
    mode: PrefixSumMode
    representation: PrefixRepresentation
    values: number[]
    capacity: number
    query?: RangeQuerySpec
    frequencyTarget?: number
    targetK?: number
  }) => void
}) {
  return (
    <Stack gap={12}>
      <Card variant="framed">
        <CardHeader>
          <strong style={{ fontSize: "1rem" }}>
            How Prefix Sum Preprocessing Works
          </strong>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Exclusive prefix sums store a sentinel zero P[0] = 0 so P[i] equals the sum of the first i elements A[0..i-1]. Any contiguous range [L, R] cancels A[0..L-1] in O(1): S(L, R) = P[R + 1] - P[L].
            </Text>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {PREFIX_SUM_SCENARIO_PRESETS.slice(0, 6).map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadScenario?.({
                      mode: preset.mode,
                      representation: preset.representation,
                      values: [...preset.values],
                      capacity: preset.capacity,
                      query: preset.query,
                      frequencyTarget: preset.frequencyTarget,
                      targetK: preset.targetK,
                    })
                  }
                >
                  Load: {preset.label}
                </Button>
              ))}
            </div>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function PrefixSumComplexityExplorer({
  arrayLength = 7,
}: {
  arrayLength?: number
}) {
  const [n, setN] = useState(Math.max(10, arrayLength))
  const [q, setQ] = useState(20)
  const [avgLen, setAvgLen] = useState(50)
  const [rep, setRep] = useState<PrefixRepresentation>("exclusive")

  const safeAvgLen = Math.min(n, avgLen)
  const est = computePrefixCostEstimate({
    n,
    q,
    avgQueryLength: safeAvgLen,
    representation: rep,
  })

  return (
    <ArrayCostExplorer
      title="Preprocessing vs direct summation arithmetic calculator"
      testId="prefix-sum-complexity-explorer"
      controls={[
        {
          label: "Array n",
          value: String(n),
          options: arraySizeOptions(arrayLength, [7, 25, 50, 100, 128]),
          onValueChange: (val) => setN(Number(val)),
        },
        {
          label: "Queries q",
          value: String(q),
          options: [1, 5, 10, 20, 50, 100].map((val) => ({
            value: String(val),
            label: String(val),
          })),
          onValueChange: (val) => setQ(Number(val)),
        },
        {
          label: "Query length",
          value: String(safeAvgLen),
          options: [1, 4, 10, 25, 50, 100]
            .filter((val) => val <= n)
            .map((val) => ({ value: String(val), label: String(val) })),
          onValueChange: (val) => setAvgLen(Number(val)),
        },
        {
          label: "Representation",
          value: rep,
          options: [
            { value: "exclusive", label: "Exclusive (n+1)" },
            { value: "inclusive", label: "Inclusive (n)" },
          ],
          onValueChange: (val) => setRep(normalizePrefixRepresentation(val)),
        },
      ]}
      metrics={[
        {
          label: "Prefix build + query ops",
          value: `${est.prefixArithmeticOps}`,
          description: `${est.buildAdditions} build adds + ${est.querySubtractions} query subs`,
        },
        {
          label: "Direct summation ops",
          value: `${est.directArithmeticOps}`,
          description: `${q} × ${safeAvgLen} element additions`,
        },
        {
          label: "Break-even point",
          value: est.breakEvenQueries,
          description: "Arithmetic model (excludes runtime constant factors)",
        },
      ]}
    />
  )
}

export function PrefixSumChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const score = PREFIX_SUM_LEARNING.knowledgeChecks.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={12} data-testid="prefix-sum-challenge">
      {PREFIX_SUM_LEARNING.knowledgeChecks.map((q, qIdx) => {
        const picked = answers[q.id]
        const isAnswered = picked !== undefined
        const isCorrect = picked === q.correctIndex
        return (
          <Card key={q.id} variant="framed">
            <CardHeader>
              <strong style={{ fontSize: "0.92rem" }}>
                Q{qIdx + 1}. {q.prompt}
              </strong>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div style={{ display: "grid", gap: "0.4rem" }}>
                  {q.options.map((opt, idx) => (
                    <Button
                      key={opt}
                      size="sm"
                      variant={
                        picked === idx
                          ? idx === q.correctIndex
                            ? "primary"
                            : "outline"
                          : "secondary"
                      }
                      style={{ justifyContent: "flex-start", textAlign: "left" }}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: idx }))
                      }
                    >
                      {opt}
                    </Button>
                  ))}
                </div>
                {isAnswered && (
                  <Text
                    variant="small"
                    style={{
                      margin: 0,
                      color: isCorrect ? "var(--viz-state-done)" : "var(--viz-state-active)",
                    }}
                  >
                    {isCorrect ? "Correct — " : "Review — "}
                    {q.explanation}
                  </Text>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
      <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
        Score: {score} / {PREFIX_SUM_LEARNING.knowledgeChecks.length}
      </Text>
    </Stack>
  )
}
