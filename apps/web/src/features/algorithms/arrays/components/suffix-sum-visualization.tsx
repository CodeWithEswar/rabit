"use client"

import {
  computeSuffixPointUpdateCost,
  SUFFIX_SUM_LEARNING,
  SUFFIX_SUM_SCENARIO_PRESETS,
  type EquilibriumStrategy,
  type EquilibriumTarget,
  type ProductStrategy,
  type RangeQuerySpec,
  type SuffixRepresentation,
  type SuffixSumMode,
  type SuffixSumVisualizationState,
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

function formatBigProductDisplay(raw: string | null): string {
  if (raw === null) return "—"
  if (raw.length <= 12) return raw
  const sign = raw.startsWith("-") ? "-" : ""
  const digits = sign ? raw.slice(1) : raw
  return `${sign}${digits.slice(0, 4)}…${digits.slice(-4)} (${digits.length}d)`
}

function formatPhaseBadge(
  ss: SuffixSumVisualizationState,
): { label: string; tone: "information" | "success" | "warning" } {
  if (ss.result) {
    if (ss.mode === "equilibrium-index") {
      return {
        label: `Equilibria: [${ss.equilibriumIndices.join(", ")}]`,
        tone: "success",
      }
    }
    if (ss.mode === "equal-partition") {
      return {
        label:
          ss.equalPartitionBoundaries.length > 0
            ? `Equal split: k=${ss.equalPartitionBoundaries.join(",")}`
            : "No equal split",
        tone: ss.equalPartitionBoundaries.length > 0 ? "success" : "warning",
      }
    }
    if (ss.mode === "minimum-partition-difference") {
      return {
        label:
          ss.bestPartitionDifference !== null
            ? `Min diff: ${ss.bestPartitionDifference}`
            : "Needs length >= 2",
        tone: ss.bestPartitionDifference !== null ? "success" : "warning",
      }
    }
    if (ss.mode === "product-except-self") {
      return {
        label: `Product ready (${ss.productOutput.length})`,
        tone: "success",
      }
    }
    if (ss.activeQueryResult) {
      return {
        label:
          ss.mode === "suffix-average"
            ? `Avg: ${Number(ss.activeQueryResult.average.toFixed(4))}`
            : `Sum: ${ss.activeQueryResult.sum}`,
        tone: "success",
      }
    }
    return { label: "Completed", tone: "success" }
  }
  return { label: ss.phase.replaceAll("_", " "), tone: "information" }
}

export function SuffixSumVisualization({
  state,
  rendererMode = "memory",
  compact = false,
}: {
  state: UniversalVisualizationState
  rendererMode?: "memory" | "cells"
  onSeekStep?: (stepIndex: number) => void
  compact?: boolean
}) {
  const insideToolbar = useInsideVisualizationCanvasToolbar()
  const viewOptions = useResolvedVisualizationOptions("suffix-sum")
  const ss = state.suffixSumState

  if (!ss) {
    return (
      <InsetPanel data-testid="suffix-sum-visualization">
        <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
          Initializing Suffix Sum state…
        </Text>
      </InsetPanel>
    )
  }

  const badge = formatPhaseBadge(ss)
  const isFrequencyMode = ss.mode === "frequency-suffix"
  const isPrefixSuffix = ss.mode === "prefix-suffix"
  const isEquilibrium = ss.mode === "equilibrium-index"
  const isPartition =
    ss.mode === "equal-partition" || ss.mode === "minimum-partition-difference"
  const isProduct = ss.mode === "product-except-self"
  const repLabel =
    ss.representation === "padded-inclusive"
      ? "Padded inclusive (S[n]=0, len n+1)"
      : ss.representation === "exclusive"
        ? "Exclusive (excludes A[i], len n)"
        : "Inclusive (S[i]=sum A[i..n-1], len n)"

  const selectedLeft = ss.activeQueryResult?.left ?? ss.activeQuery?.left ?? null
  const selectedRight = ss.activeQueryResult?.right ?? ss.activeQuery?.right ?? null
  const computedVals = ss.suffix.filter((v): v is number => v !== null)
  const maxAbsVal = Math.max(1, ...computedVals.map((v) => Math.abs(v)))

  return (
    <div className="rabit-array-viz" data-testid="suffix-sum-visualization">
      <div className="rabit-array-viz-toolbar">
        <div className="rabit-array-stage-meta">
          <Badge tone="information">{ss.mode.replaceAll("-", " ")}</Badge>
          {!isEquilibrium && !isPartition && !isProduct && (
            <Badge tone="note">{repLabel}</Badge>
          )}
          {isEquilibrium && (
            <Badge tone="note">
              {ss.equilibriumStrategy === "optimized"
                ? "Optimized O(1) space"
                : "Precomputed P + S"}
            </Badge>
          )}
          {isProduct && (
            <Badge tone="note">
              {ss.productStrategy === "optimized"
                ? "Output reuse O(1) aux"
                : "Two buffers O(n) aux"}
            </Badge>
          )}
          {viewOptions.showDirection !== false && (
            <Badge tone="note">
              {ss.direction === "reverse" ? "← Right to Left" : "Forward →"}
            </Badge>
          )}
          {ss.reusedSnapshot && (
            <Badge tone="success">Snapshot reused (0 rebuild)</Badge>
          )}
        </div>
        {!insideToolbar && (
          <VisualizationViewOptions algorithmId="suffix-sum" compact={compact} />
        )}
      </div>

      <section
        aria-label="Suffix Sum computational stage"
        className="rabit-prefix-panel"
        data-testid="suffix-stage-panel"
      >
        <header className="rabit-prefix-panel-head">
          <div>
            <strong style={{ fontSize: "0.94rem" }}>
              {isProduct
                ? "Product of Array Except Self (Bounded Exact BigInt)"
                : isEquilibrium
                  ? "Equilibrium Index Inspector (Strictly Left == Strictly Right)"
                  : isPartition
                    ? "Contiguous Two-Part Partition Studio"
                    : isPrefixSuffix
                      ? "Bidirectional Prefix–Suffix Identity Workspace"
                      : isFrequencyMode
                        ? `Frequency Suffix Array (target = ${ss.frequencyTarget ?? 0})`
                        : rendererMode === "cells"
                          ? "Suffix Array Cells"
                          : "Reverse Accumulation & Range Cancellation"}
            </strong>
          </div>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </header>

        <Stack gap={12}>
          {isPrefixSuffix &&
            viewOptions.showPrefixComparison !== false &&
            ss.prefixCompare.length > 0 && (
              <div className="rabit-prefix-row-block">
                <div className="rabit-prefix-row-head">
                  <span className="rabit-algo-kicker">
                    Padded Exclusive Prefix P[0..n]
                  </span>
                  {ss.splitBoundary !== null && (
                    <Badge tone="information">
                      P[{ss.splitBoundary}] = {ss.boundaryPrefixSum}
                    </Badge>
                  )}
                </div>
                <div className="rabit-prefix-cells-scroll">
                  <div className="rabit-prefix-cells-row" role="list" aria-label="Padded prefix array P">
                    {ss.prefixCompare.map((val, idx) => (
                      <div
                        key={`bi-p-${idx}`}
                        role="listitem"
                        className="rabit-prefix-cell"
                        data-sentinel={idx === 0 && val !== null ? "true" : undefined}
                        data-current={ss.splitBoundary === idx ? "true" : undefined}
                        data-compact={compact ? "true" : undefined}
                      >
                        <span className="rabit-prefix-cell-idx">P[{idx}]</span>
                        <span className="rabit-prefix-cell-val">
                          {val === null ? "—" : val}
                        </span>
                        <span className="rabit-prefix-cell-tag">
                          {idx === 0 ? "sentinel" : `sum(0..${idx - 1})`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          {viewOptions.showValues !== false && (
            <div className="rabit-prefix-row-block">
              <div className="rabit-prefix-row-head">
                <span className="rabit-algo-kicker">
                  Original array A (n = {ss.logicalLength}, capacity {ss.capacity})
                </span>
              </div>
              <div className="rabit-prefix-cells-scroll">
                <div className="rabit-prefix-cells-row" role="list" aria-label="Original input array">
                  {ss.input.length === 0 ? (
                    <Text variant="caption" style={{ color: "var(--text-secondary)", margin: 0 }}>
                      Empty logical array (A = [])
                    </Text>
                  ) : (
                    ss.input.map((val, idx) => {
                      const inSelected =
                        selectedLeft !== null &&
                        selectedRight !== null &&
                        idx >= selectedLeft &&
                        idx <= selectedRight
                      const inCancelledSuffix =
                        viewOptions.showCancelledSuffix !== false &&
                        selectedRight !== null &&
                        idx > selectedRight
                      const isCurrent = ss.activeInputIndex === idx
                      const isPivot =
                        isEquilibrium &&
                        viewOptions.showPivot !== false &&
                        ss.equilibriumPivotIndex === idx
                      const isEqFound =
                        isEquilibrium && ss.equilibriumIndices.includes(idx)
                      const isLeftOfEq =
                        isEquilibrium &&
                        ss.equilibriumPivotIndex !== null &&
                        idx < ss.equilibriumPivotIndex
                      const isLeftPartition =
                        (isPartition || isPrefixSuffix) &&
                        (ss.partitionBoundary ?? ss.splitBoundary) !== null &&
                        idx < (ss.partitionBoundary ?? ss.splitBoundary ?? 0)
                      const isMatchVal =
                        isFrequencyMode &&
                        ss.frequencyTarget !== null &&
                        val === ss.frequencyTarget

                      return (
                        <div
                          key={`s-orig-${idx}`}
                          role="listitem"
                          aria-label={`A[${idx}] = ${val}${isPivot ? " pivot" : inSelected ? " inside range" : inCancelledSuffix ? " cancelled trailing suffix" : ""}`}
                          className="rabit-prefix-cell"
                          data-current={isCurrent ? "true" : undefined}
                          data-pivot={isPivot ? "true" : undefined}
                          data-selected={
                            isEqFound || inSelected || isLeftPartition
                              ? "true"
                              : undefined
                          }
                          data-cancelled={
                            inCancelledSuffix ? "true" : undefined
                          }
                          data-match={
                            isMatchVal || isLeftOfEq ? "true" : undefined
                          }
                          data-compact={compact ? "true" : undefined}
                        >
                          {viewOptions.showIndices !== false && (
                            <span className="rabit-prefix-cell-idx">[{idx}]</span>
                          )}
                          <span className="rabit-prefix-cell-val">{val}</span>
                          <span className="rabit-prefix-cell-tag">
                            {isEqFound
                              ? "eq idx"
                              : isPivot
                                ? "pivot"
                                : isLeftOfEq
                                  ? "left"
                                  : inSelected
                                    ? "keep"
                                    : inCancelledSuffix
                                      ? "cancel"
                                      : isLeftPartition
                                        ? "L-part"
                                        : isPartition || isPrefixSuffix
                                          ? "R-part"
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

          {isFrequencyMode && ss.indicator.length > 0 && (
            <div className="rabit-prefix-row-block">
              <div className="rabit-prefix-row-head">
                <span className="rabit-algo-kicker">
                  Indicator row B[i] = (A[i] == {ss.frequencyTarget})
                </span>
              </div>
              <div className="rabit-prefix-cells-scroll">
                <div className="rabit-prefix-cells-row" role="list" aria-label="Indicator row">
                  {ss.indicator.map((bit, idx) => (
                    <div
                      key={`s-ind-${idx}`}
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

          {ss.suffix.length > 0 && (
            <div className="rabit-prefix-row-block">
              <div className="rabit-prefix-row-head">
                <span className="rabit-algo-kicker">
                  {isFrequencyMode
                    ? "Suffix frequency F[0..n]"
                    : ss.representation === "padded-inclusive"
                      ? "Padded suffix S[0..n] (S[n] = 0 sentinel)"
                      : ss.representation === "exclusive"
                        ? "Exclusive suffix E[0..n-1] (E[i] excludes A[i])"
                        : "Inclusive suffix S[0..n-1]"}
                </span>
              </div>
              <div className="rabit-prefix-cells-scroll">
                <div className="rabit-prefix-cells-row" role="list" aria-label="Suffix sum array">
                  {ss.suffix.map((val, idx) => {
                    const isSentinel =
                      (ss.representation === "padded-inclusive" &&
                        idx === ss.logicalLength) ||
                      (ss.representation === "exclusive" &&
                        idx === ss.logicalLength - 1)
                    if (isSentinel && viewOptions.showSentinelEntries === false) {
                      return null
                    }
                    const isActive = ss.activeSuffixIndex === idx
                    const isRightOp = ss.rightOperand?.index === idx
                    const isQueryLeft =
                      ss.activeQueryResult?.leftOperandIndex === idx
                    const isQueryRight =
                      ss.activeQueryResult?.rightOperandIndex === idx
                    const barPct =
                      val === null
                        ? 0
                        : Math.round((Math.abs(val) / maxAbsVal) * 100)

                    return (
                      <div
                        key={`sfx-${idx}`}
                        role="listitem"
                        aria-label={`Suffix slot ${idx} = ${val === null ? "uncomputed" : val}`}
                        className="rabit-prefix-cell"
                        data-uncomputed={val === null ? "true" : undefined}
                        data-sentinel={isSentinel ? "true" : undefined}
                        data-current={
                          isActive || isRightOp || ss.splitBoundary === idx
                            ? "true"
                            : undefined
                        }
                        data-operand-plus={isQueryLeft ? "true" : undefined}
                        data-operand-minus={isQueryRight ? "true" : undefined}
                        data-compact={compact ? "true" : undefined}
                      >
                        {viewOptions.showIndices !== false && (
                          <span className="rabit-prefix-cell-idx">
                            {isSentinel
                              ? ss.representation === "exclusive"
                                ? `E[${idx}] sentinel`
                                : `S[${idx}] sentinel`
                              : ss.representation === "exclusive"
                                ? `E[${idx}]`
                                : `S[${idx}]`}
                          </span>
                        )}
                        <span className="rabit-prefix-cell-val">
                          {val === null ? "—" : val}
                        </span>
                        {viewOptions.showCumulativeBars !== false && val !== null && (
                          <div className="rabit-prefix-bar-track" aria-hidden="true">
                            <div
                              className="rabit-prefix-bar-fill"
                              data-negative={val < 0 ? "true" : undefined}
                              style={{ width: `${Math.max(8, barPct)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {isPrefixSuffix && ss.splitBoundary !== null && (
            <InsetPanel>
              <Stack gap={4}>
                <strong style={{ fontSize: "0.86rem" }}>
                  Disjoint Split Identity at k = {ss.splitBoundary}
                </strong>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.85rem" }}>
                  P[{ss.splitBoundary}] ({ss.boundaryPrefixSum}) + S[{ss.splitBoundary}] (
                  {ss.boundarySuffixSum}) = {ss.boundaryTotalSum}
                </div>
                <Text variant="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Prefix covers [0..{ss.splitBoundary - 1}] and suffix covers [{ss.splitBoundary}..
                  {ss.logicalLength - 1}] with zero element overlap.
                </Text>
              </Stack>
            </InsetPanel>
          )}

          {isEquilibrium && (
            <InsetPanel data-testid="suffix-equilibrium-panel">
              <Stack gap={8}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                  <Badge tone="information">
                    Total sum: {ss.equilibriumTotalSum ?? "—"}
                  </Badge>
                  <Badge tone="note">
                    Left sum: {ss.equilibriumLeftSum ?? "—"}
                  </Badge>
                  <Badge tone="note">
                    Pivot A[{ss.equilibriumPivotIndex ?? "—"}]:{" "}
                    {ss.equilibriumPivotIndex !== null
                      ? ss.input[ss.equilibriumPivotIndex]
                      : "—"}
                  </Badge>
                  <Badge tone="note">
                    Right sum: {ss.equilibriumRightSum ?? "—"}
                  </Badge>
                  <Badge tone={ss.equilibriumMatched ? "success" : "warning"}>
                    {ss.equilibriumMatched === null
                      ? "Scanning"
                      : ss.equilibriumMatched
                        ? "Matched!"
                        : "Not equal"}
                  </Badge>
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.84rem" }}>
                  Verified equilibrium indices: [
                  {ss.equilibriumIndices.join(", ")}]
                </div>
              </Stack>
            </InsetPanel>
          )}

          {isPartition && (
            <InsetPanel data-testid="suffix-partition-panel">
              <Stack gap={8}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                  <Badge tone="information">
                    Boundary k: {ss.partitionBoundary ?? "—"}
                  </Badge>
                  <Badge tone="note">
                    Left sum: {ss.partitionLeftSum ?? "—"}
                  </Badge>
                  <Badge tone="note">
                    Right sum: {ss.partitionRightSum ?? "—"}
                  </Badge>
                  <Badge tone="note">
                    Current |L - R|: {ss.partitionDifference ?? "—"}
                  </Badge>
                  <Badge tone="success">
                    Best diff:{" "}
                    {ss.bestPartitionDifference !== null
                      ? `${ss.bestPartitionDifference} at [${ss.bestPartitionBoundaries.join(", ")}]`
                      : ss.logicalLength < 2
                        ? "No valid 2-part split"
                        : "—"}
                  </Badge>
                </div>
                {viewOptions.showPartitionBoundary !== false &&
                  ss.partitionProfile.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                      {ss.partitionProfile.map((pt) => {
                        const isBest = ss.bestPartitionBoundaries.includes(pt.boundary)
                        return (
                          <div
                            key={`p-pt-${pt.boundary}`}
                            className="rabit-prefix-cell"
                            data-selected={isBest ? "true" : undefined}
                          >
                            <span className="rabit-prefix-cell-idx">k={pt.boundary}</span>
                            <span className="rabit-prefix-cell-val">{pt.difference}</span>
                            <span className="rabit-prefix-cell-tag">
                              {pt.leftSum} vs {pt.rightSum}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )}
              </Stack>
            </InsetPanel>
          )}

          {isProduct && (
            <Stack gap={8} data-testid="suffix-product-panel">
              {viewOptions.showProductAccumulators !== false && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
                  <Badge tone="information">Pass: {ss.productPass}</Badge>
                  <Badge tone="note">
                    Prefix acc: {formatBigProductDisplay(ss.productPrefixAcc)}
                  </Badge>
                  <Badge tone="note">
                    Suffix acc: {formatBigProductDisplay(ss.productSuffixAcc)}
                  </Badge>
                </div>
              )}

              {ss.productStrategy === "two-buffer" && (
                <div className="rabit-prefix-row-block">
                  <div className="rabit-prefix-cells-scroll">
                    <div className="rabit-prefix-cells-row" role="list" aria-label="Exclusive prefix products L">
                      {ss.productLeftBuffer.map((val, idx) => (
                        <div
                          key={`pl-${idx}`}
                          className="rabit-prefix-cell rabit-product-cell"
                          title={val ?? "uncomputed"}
                        >
                          <span className="rabit-prefix-cell-idx">L[{idx}]</span>
                          <span className="rabit-prefix-cell-val">
                            {formatBigProductDisplay(val)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rabit-prefix-cells-scroll" style={{ marginTop: "0.4rem" }}>
                    <div className="rabit-prefix-cells-row" role="list" aria-label="Exclusive suffix products R">
                      {ss.productRightBuffer.map((val, idx) => (
                        <div
                          key={`pr-${idx}`}
                          className="rabit-prefix-cell rabit-product-cell"
                          title={val ?? "uncomputed"}
                        >
                          <span className="rabit-prefix-cell-idx">R[{idx}]</span>
                          <span className="rabit-prefix-cell-val">
                            {formatBigProductDisplay(val)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="rabit-prefix-row-block">
                <div className="rabit-prefix-row-head">
                  <span className="rabit-algo-kicker">
                    Output Product Array B[0..n-1]
                  </span>
                </div>
                <div className="rabit-prefix-cells-scroll">
                  <div className="rabit-prefix-cells-row" role="list" aria-label="Product except self output">
                    {ss.productOutput.map((val, idx) => (
                      <div
                        key={`po-${idx}`}
                        role="listitem"
                        title={val ?? "uncomputed"}
                        className="rabit-prefix-cell rabit-product-cell"
                        data-uncomputed={val === null ? "true" : undefined}
                        data-current={ss.activeInputIndex === idx ? "true" : undefined}
                      >
                        <span className="rabit-prefix-cell-idx">B[{idx}]</span>
                        <span className="rabit-prefix-cell-val">
                          {formatBigProductDisplay(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Stack>
          )}

          {viewOptions.showFormulas !== false && ss.lastOperationDetails && (
            <InsetPanel data-testid="suffix-formula-inspector">
              <Stack gap={4}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
                  <Badge tone="information">{ss.lastOperationDetails.label}</Badge>
                  {ss.lastOperationDetails.formula && (
                    <code style={{ fontFamily: "var(--font-mono)", fontSize: "0.86rem" }}>
                      {ss.lastOperationDetails.formula}
                    </code>
                  )}
                </div>
                <Text variant="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {ss.lastOperationDetails.detail}
                </Text>
              </Stack>
            </InsetPanel>
          )}

          {ss.queryHistory.length > 0 && (
            <div className="rabit-prefix-row-block">
              <div className="rabit-prefix-row-head">
                <span className="rabit-algo-kicker">
                  Completed range queries ({ss.queryHistory.length})
                </span>
              </div>
              <div className="rabit-algo-matrix-scroll">
                <Table label="Executed suffix range queries">
                  <TableHeader>
                    <TableRow>
                      <TableCell header>#</TableCell>
                      <TableCell header>Range</TableCell>
                      <TableCell header>Formula</TableCell>
                      <TableCell header>Sum</TableCell>
                      <TableCell header>Avg</TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ss.queryHistory.map((q, idx) => (
                      <TableRow key={`${q.id}-${idx}`}>
                        <TableCell>#{idx + 1}</TableCell>
                        <TableCell>[{q.left}, {q.right}]</TableCell>
                        <TableCell>{q.formulaText}</TableCell>
                        <TableCell><strong>{q.sum}</strong></TableCell>
                        <TableCell>{Number(q.average.toFixed(4))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {viewOptions.showOperationMetrics !== false && (
            <div className="rabit-prefix-metrics-grid" style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {isProduct ? (
                <>
                  <Badge tone="note">Input reads: {ss.productMetrics.inputReads}</Badge>
                  <Badge tone="note">Out reads/writes: {ss.productMetrics.outputReads}/{ss.productMetrics.outputWrites}</Badge>
                  <Badge tone="note">Multiplications: {ss.productMetrics.totalMultiplications}</Badge>
                </>
              ) : isEquilibrium ? (
                <>
                  <Badge tone="note">Total reads: {ss.equilibriumMetrics.totalPassInputReads}</Badge>
                  <Badge tone="note">Scan reads: {ss.equilibriumMetrics.scanInputReads}</Badge>
                  <Badge tone="note">Comparisons: {ss.equilibriumMetrics.equalityComparisons}</Badge>
                </>
              ) : isPartition ? (
                <>
                  <Badge tone="note">Partitions: {ss.partitionMetrics.partitionsEvaluated}</Badge>
                  <Badge tone="note">Best updates: {ss.partitionMetrics.bestUpdates}</Badge>
                </>
              ) : (
                <>
                  <Badge tone="note">Input reads: {ss.constructionMetrics.inputReads}</Badge>
                  <Badge tone="note">Suffix reads: {ss.constructionMetrics.suffixReads}</Badge>
                  <Badge tone="note">Additions: {ss.constructionMetrics.additions}</Badge>
                  <Badge tone="note">Suffix writes: {ss.constructionMetrics.suffixWrites}</Badge>
                  <Badge tone="note">Query reads/sub: {ss.queryMetrics.suffixReads}/{ss.queryMetrics.subtractions}</Badge>
                </>
              )}
            </div>
          )}
        </Stack>
      </section>
    </div>
  )
}

export function SuffixSumStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const ss = state.suffixSumState
  if (!ss) return null
  return (
    <InsetPanel data-testid="suffix-sum-status-panel">
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
        <Badge tone="information">{ss.mode}</Badge>
        <Badge tone="note">{ss.representation}</Badge>
        <Badge tone="note">
          Build ops: {ss.constructionMetrics.additions} adds · Query ops: {ss.queryMetrics.subtractions} subs
        </Badge>
        {ss.reusedSnapshot && <Badge tone="success">Snapshot reused</Badge>}
      </div>
    </InsetPanel>
  )
}

export function SuffixSumExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (params: {
    mode: SuffixSumMode
    representation: SuffixRepresentation
    values: number[]
    capacity: number
    query?: RangeQuerySpec
    frequencyTarget?: number
    equilibriumStrategy?: EquilibriumStrategy
    equilibriumTarget?: EquilibriumTarget
    productStrategy?: ProductStrategy
  }) => void
}) {
  return (
    <Stack gap={12}>
      <Card variant="framed">
        <CardHeader>
          <strong style={{ fontSize: "1rem" }}>
            Reverse Accumulation &amp; Bidirectional Aggregation
          </strong>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Sentinel-padded suffix arrays set S[n] = 0 and sweep right-to-left via S[i] = A[i] + S[i+1], answering arbitrary ranges in O(1) via S[L] - S[R+1]. Pairing P and S solves equilibrium, partition splits, and division-free Product Except Self.
            </Text>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {SUFFIX_SUM_SCENARIO_PRESETS.slice(0, 8).map((preset) => (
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
                      equilibriumStrategy: preset.equilibriumStrategy,
                      equilibriumTarget: preset.equilibriumTarget,
                      productStrategy: preset.productStrategy,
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

export function SuffixSumComplexityExplorer({
  arrayLength = 7,
}: {
  arrayLength?: number
}) {
  const [n, setN] = useState(Math.max(5, arrayLength))
  const [idx, setIdx] = useState(2)
  const safeIdx = Math.min(n - 1, Math.max(0, idx))
  const cost = computeSuffixPointUpdateCost(n, safeIdx)

  return (
    <Card variant="framed" data-testid="suffix-sum-complexity-explorer">
      <CardHeader>
        <strong style={{ fontSize: "0.96rem" }}>
          Point-Update Cost: Prefix P[i+1..n] vs. Suffix S[0..i]
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.65rem" }}>
            <label style={{ display: "grid", gap: "0.25rem", fontSize: "0.82rem" }}>
              Array length n = <strong>{n}</strong>
              <input
                type="range"
                min={4}
                max={100}
                value={n}
                onChange={(e) => setN(Number(e.target.value))}
              />
            </label>
            <label style={{ display: "grid", gap: "0.25rem", fontSize: "0.82rem" }}>
              Update index i = <strong>{safeIdx}</strong>
              <input
                type="range"
                min={0}
                max={n - 1}
                value={safeIdx}
                onChange={(e) => setIdx(Number(e.target.value))}
              />
            </label>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <Badge tone="information">
              Affected Suffix S[0..{safeIdx}]: {cost.affectedSuffixEntries} entries (Θ(i + 1))
            </Badge>
            <Badge tone="note">
              Affected Prefix P[{safeIdx + 1}..{n}]: {cost.affectedPrefixEntries} entries (Θ(n - i))
            </Badge>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function SuffixSumChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const score = SUFFIX_SUM_LEARNING.knowledgeChecks.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0,
  )

  return (
    <Card variant="framed" data-testid="suffix-sum-challenge">
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
          <strong style={{ fontSize: "0.96rem" }}>Suffix Sum Mastery Check</strong>
          <Badge tone="information">
            Score: {score} / {SUFFIX_SUM_LEARNING.knowledgeChecks.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          {SUFFIX_SUM_LEARNING.knowledgeChecks.map((q) => {
            const picked = answers[q.id]
            return (
              <InsetPanel key={q.id}>
                <Stack gap={8}>
                  <Text variant="small" style={{ margin: 0, fontWeight: 600 }}>
                    {q.prompt}
                  </Text>
                  <div style={{ display: "grid", gap: "0.35rem" }}>
                    {q.options.map((opt, idx) => (
                      <Button
                        key={opt}
                        size="sm"
                        variant={picked === idx ? "primary" : "outline"}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: idx }))
                        }
                      >
                        {opt}
                      </Button>
                    ))}
                  </div>
                  {picked !== undefined && (
                    <Text variant="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
                      {picked === q.correctIndex ? "Correct: " : "Review: "}
                      {q.explanation}
                    </Text>
                  )}
                </Stack>
              </InsetPanel>
            )
          })}
        </Stack>
      </CardContent>
    </Card>
  )
}
