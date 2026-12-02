"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import {
  Badge,
  HelpTooltip,
  InsetPanel,
  Stack,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import katex from "katex"
import "katex/dist/katex.min.css"
import { useEffect, useMemo, useRef } from "react"
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

interface TernarySearchVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "bars"
  onSeekStep?: (stepIndex: number) => void
}

function getPhaseLabel(phase: string): string {
  switch (phase) {
    case "calculating-midpoints":
      return "Calculating midpoints"
    case "checking-first-midpoint":
      return "Checking M1"
    case "checking-second-midpoint":
      return "Checking M2"
    case "selecting-partition":
      return "Selecting partition"
    case "updating-boundaries":
      return "Updating boundaries"
    case "recording-match":
      return "Provisional match"
    case "completed":
      return "Execution complete"
    default:
      return "Ready"
  }
}

export function TernarySearchVisualization({
  state,
  rendererMode = "cells",
  onSeekStep,
}: TernarySearchVisualizationProps) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const {
    showFirstMidpoint,
    showSecondMidpoint,
    showLowHighPointers,
    showPartitionBoundaries,
    showPartitionLabels,
    showEliminated,
    showIndices,
    showComparisonPaths,
    showPartitionHistory,
    autoScroll: autoScrollActive,
  } = useResolvedVisualizationOptions("ternary-search")

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const cellRefs = useRef<Record<number, HTMLDivElement | null>>({})

  const ts = state.ternarySearchState
  const n = state.items.length
  const values = useMemo(
    () => state.items.map((item) => item.value),
    [state.items],
  )

  const activeFocusIndex = ts?.activeProbeIndex ?? ts?.mid1 ?? null

  useEffect(() => {
    if (!autoScrollActive || activeFocusIndex === null) return
    const targetEl = cellRefs.current[activeFocusIndex]
    const container = scrollRef.current
    if (!targetEl || !container) return
    const cRect = container.getBoundingClientRect()
    const tRect = targetEl.getBoundingClientRect()
    const delta = tRect.left - cRect.left - cRect.width / 2 + tRect.width / 2
    container.scrollTo({
      left: Math.max(0, container.scrollLeft + delta),
      behavior: "smooth",
    })
  }, [activeFocusIndex, autoScrollActive])

  const formulaHtml = useMemo(() => {
    if (!ts || ts.third === null || ts.mid1 === null || ts.mid2 === null) {
      return ""
    }
    return katex.renderToString(
      String.raw`\text{third}=\left\lfloor\frac{${ts.high}-${ts.low}}{3}\right\rfloor=${ts.third},\quad M_1=${ts.mid1},\quad M_2=${ts.mid2}`,
      { displayMode: false, throwOnError: false, strict: false },
    )
  }, [ts])

  if (!ts) {
    return (
      <InsetPanel>
        <Text variant="small">
          Initializing Ternary Search visualization state.
        </Text>
      </InsetPanel>
    )
  }

  const remaining = Math.max(0, ts.high - ts.low + 1)
  const eliminatedSet = new Set(ts.eliminatedIndices)
  const totalPartSpan = Math.max(
    1,
    ts.partitions.leftCount +
      ts.partitions.middleCount +
      ts.partitions.rightCount,
  )
  const leftPct = (ts.partitions.leftCount / totalPartSpan) * 100
  const midPct = (ts.partitions.middleCount / totalPartSpan) * 100
  const rightPct = (ts.partitions.rightCount / totalPartSpan) * 100

  return (
    <Stack gap={12} data-testid="ternary-search-visualization">
      <div className="rabit-search-toolbar-row">
        <div className="rabit-search-toolbar-summary">
          <strong>{getPhaseLabel(ts.phase)}</strong>
          <span>
            {ts.mode === "first-occurrence" ? "First occurrence" : "Any match"}
          </span>
          {ts.result && (
            <strong data-result={ts.result.found ? "found" : undefined}>
              {ts.result.found
                ? `Found at [${ts.result.index}]`
                : "Not found (-1)"}
            </strong>
          )}
          <span>
            Target: <strong>{ts.target}</strong>
          </span>
          {showLowHighPointers && (
            <span>
              Bounds:{" "}
              <strong>{n === 0 ? "[]" : `[${ts.low}, ${ts.high}]`}</strong> (
              {remaining} rem)
            </span>
          )}
        </div>

        <div className="rabit-bs-stage-actions">
          {!insideCanvasToolbar && (
            <VisualizationViewOptions algorithmId="ternary-search" />
          )}
          <HelpTooltip
            title="Ternary Search semantic legend"
            description="Tracks inclusive Low/High boundaries, dual midpoints M1 (violet) & M2 (amber), active probe, three-way candidate regions, provisional first-occurrence match (cyan), confirmed match (emerald), and eliminated intervals."
            label="Show Ternary Search legend and details"
            side="bottom"
            align="end"
            className="rabit-bs-help-btn"
          >
            <div
              className="rabit-bs-help-legend"
              aria-label="Ternary Search state legend"
            >
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="pivot"
                  aria-hidden="true"
                />
                <div>
                  <strong>First midpoint (M1)</strong>
                  <span>Evaluated at low + floor((high - low) / 3)</span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="compare"
                  aria-hidden="true"
                />
                <div>
                  <strong>Second midpoint (M2)</strong>
                  <span>
                    Evaluated at high - floor((high - low) / 3) when M1 != M2
                  </span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="info"
                  aria-hidden="true"
                />
                <div>
                  <strong>Low / High & provisional match</strong>
                  <span>
                    Candidate endpoints or earlier duplicate candidate
                  </span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="match"
                  aria-hidden="true"
                />
                <div>
                  <strong>Confirmed match</strong>
                  <span>
                    Final matching index located by exact value comparison
                  </span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="eliminated"
                  aria-hidden="true"
                />
                <div>
                  <strong>Eliminated partition</strong>
                  <span>Indices excluded from remaining candidates</span>
                </div>
              </div>
            </div>
          </HelpTooltip>
        </div>
      </div>

      {/* Boundary & midpoint calculation inspector */}
      {showLowHighPointers && (
        <InsetPanel data-testid="ts-boundary-inspector">
          <Stack gap={8}>
            <div className="rabit-bs-stage-head">
              <span className="rabit-algo-kicker">
                Dual midpoint & boundary state
              </span>
              {formulaHtml ? (
                <span
                  className="rabit-fib-triple-eq"
                  dangerouslySetInnerHTML={{ __html: formulaHtml }}
                />
              ) : (
                <Badge tone="note">
                  {n === 0 ? "Empty array" : `Iteration ${ts.iteration}`}
                </Badge>
              )}
            </div>

            <div className="rabit-ts-bound-grid">
              <div className="rabit-ts-bound-cell">
                <span>Low</span>
                <strong data-testid="ts-val-low">
                  {n === 0 ? "—" : ts.low}
                </strong>
              </div>
              <div className="rabit-ts-bound-cell" data-role="mid1">
                <span>Mid 1 (M1)</span>
                <strong data-testid="ts-val-mid1">
                  {ts.mid1 !== null
                    ? `${ts.mid1}${ts.cachedValue1 !== null ? ` (${ts.cachedValue1})` : ""}`
                    : "—"}
                </strong>
              </div>
              <div className="rabit-ts-bound-cell" data-role="mid2">
                <span>Mid 2 (M2)</span>
                <strong data-testid="ts-val-mid2">
                  {ts.mid2 !== null
                    ? `${ts.mid2}${ts.cachedValue2 !== null ? ` (${ts.cachedValue2})` : ts.midpointsCoincide ? " (= M1)" : ""}`
                    : "—"}
                </strong>
              </div>
              <div className="rabit-ts-bound-cell">
                <span>High</span>
                <strong data-testid="ts-val-high">
                  {n === 0 ? "—" : ts.high}
                </strong>
              </div>
              <div className="rabit-ts-bound-cell" data-primary="true">
                <span>Remaining</span>
                <strong data-testid="ts-val-rem">{remaining}</strong>
              </div>
            </div>

            {ts.midpointsCoincide && ts.mid1 !== null && (
              <Badge tone="warning" data-testid="ts-coincide-badge">
                Coinciding midpoints M1 = M2 = [{ts.mid1}] — inspected once
                without duplicate read
              </Badge>
            )}
          </Stack>
        </InsetPanel>
      )}

      {/* Three-way proportional partition bar */}
      {showPartitionBoundaries && n > 0 && (
        <InsetPanel data-testid="ts-partition-bar-panel">
          <Stack gap={8}>
            <div className="rabit-bs-stage-head">
              <span className="rabit-algo-kicker">
                {ts.isFirstOccurrenceContinuation
                  ? "First-occurrence continuation interval"
                  : "Three-way candidate partitioning"}
              </span>
              {showPartitionLabels && (
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {ts.isFirstOccurrenceContinuation
                    ? `Retained preceding candidates [${ts.low}, ${ts.high}] (${remaining})`
                    : ts.mid1 !== null && ts.mid2 !== null
                      ? `Excluded M1=[${ts.mid1}] & M2=[${ts.mid2}]`
                      : `Initial candidate interval [0, ${n - 1}]`}
                </span>
              )}
            </div>

            {ts.isFirstOccurrenceContinuation ? (
              <div
                className="rabit-ts-cont-bar"
                data-testid="ts-first-occ-bar"
                role="img"
                aria-label={`First-occurrence continuation interval [${ts.low}, ${ts.high}] with ${remaining} remaining elements`}
              >
                <span>
                  Retained preceding interval [{ts.low}, {ts.high}] ·{" "}
                  {remaining} candidate
                  {remaining === 1 ? "" : "s"}
                </span>
              </div>
            ) : (
              <>
                <div
                  className="rabit-ts-partition-bar"
                  role="img"
                  aria-label={`Three-way partition counts: Left ${ts.partitions.leftCount}, Middle ${ts.partitions.middleCount}, Right ${ts.partitions.rightCount}`}
                >
                  {ts.partitions.leftCount > 0 && (
                    <div
                      className="rabit-ts-seg rabit-ts-seg--left"
                      style={{ width: `${leftPct}%` }}
                    >
                      {showPartitionLabels && (
                        <span>
                          L [{ts.partitions.left![0]}..{ts.partitions.left![1]}]
                          ({ts.partitions.leftCount})
                        </span>
                      )}
                    </div>
                  )}
                  {ts.partitions.middleCount > 0 && (
                    <div
                      className="rabit-ts-seg rabit-ts-seg--mid"
                      style={{ width: `${midPct}%` }}
                    >
                      {showPartitionLabels && (
                        <span>
                          M [{ts.partitions.middle![0]}..
                          {ts.partitions.middle![1]}] (
                          {ts.partitions.middleCount})
                        </span>
                      )}
                    </div>
                  )}
                  {ts.partitions.rightCount > 0 && (
                    <div
                      className="rabit-ts-seg rabit-ts-seg--right"
                      style={{ width: `${rightPct}%` }}
                    >
                      {showPartitionLabels && (
                        <span>
                          R [{ts.partitions.right![0]}..
                          {ts.partitions.right![1]}] ({ts.partitions.rightCount}
                          )
                        </span>
                      )}
                    </div>
                  )}
                  {ts.partitions.leftCount === 0 &&
                    ts.partitions.middleCount === 0 &&
                    ts.partitions.rightCount === 0 && (
                      <div
                        className="rabit-ts-seg rabit-ts-seg--empty"
                        style={{ width: "100%" }}
                      >
                        <span>
                          {ts.mid1 === null
                            ? "Run trace or step forward to compute dual midpoints M1 and M2"
                            : "No remaining sub-intervals (0 candidates beyond midpoints)"}
                        </span>
                      </div>
                    )}
                </div>

                {showPartitionLabels && ts.mid1 !== null && (
                  <div className="rabit-ts-interval-summary">
                    <span>
                      Left:{" "}
                      <strong>
                        {ts.partitions.left
                          ? `[${ts.partitions.left[0]}, ${ts.partitions.left[1]}] (${ts.partitions.leftCount})`
                          : "empty"}
                      </strong>
                    </span>
                    <span>
                      Middle:{" "}
                      <strong>
                        {ts.partitions.middle
                          ? `[${ts.partitions.middle[0]}, ${ts.partitions.middle[1]}] (${ts.partitions.middleCount})`
                          : "empty"}
                      </strong>
                    </span>
                    <span>
                      Right:{" "}
                      <strong>
                        {ts.partitions.right
                          ? `[${ts.partitions.right[0]}, ${ts.partitions.right[1]}] (${ts.partitions.rightCount})`
                          : "empty"}
                      </strong>
                    </span>
                  </div>
                )}
              </>
            )}
          </Stack>
        </InsetPanel>
      )}

      {/* Comparison path strip */}
      {showComparisonPaths && ts.comparisonPaths.length > 0 && (
        <InsetPanel data-testid="ts-comparison-paths">
          <Stack gap={8}>
            <span className="rabit-algo-kicker">Comparison path</span>
            <div className="rabit-ts-path-list">
              {ts.comparisonPaths.slice(-6).map((cp) => (
                <Badge
                  key={cp.id}
                  tone={cp.outcome === "equal" ? "success" : "note"}
                >
                  It.{cp.iteration} {cp.role.toUpperCase()} a[{cp.index}]=
                  {cp.value}{" "}
                  {cp.outcome === "equal"
                    ? "==="
                    : cp.outcome === "less"
                      ? "<"
                      : ">"}{" "}
                  {ts.target}
                </Badge>
              ))}
            </div>
          </Stack>
        </InsetPanel>
      )}

      {/* Stationary Array visualization */}
      {rendererMode === "bars" ? (
        <ArrayBarRenderer state={state} showIndices={showIndices} />
      ) : (
        <div ref={scrollRef} className="rabit-ts-track-scroll">
          {n === 0 ? (
            <InsetPanel>
              <Text variant="small">
                Empty array [] — terminates immediately with result -1 (0 reads,
                0 comparisons).
              </Text>
            </InsetPanel>
          ) : (
            <div className="rabit-ts-track-row">
              {values.map((val, idx) => {
                const isEliminated = showEliminated && eliminatedSet.has(idx)
                const isFinalMatch =
                  ts.result !== null &&
                  ts.result.found &&
                  ts.result.index === idx
                const isProvisional =
                  !isFinalMatch && ts.provisionalMatchIndex === idx
                const isM1 = showFirstMidpoint && ts.mid1 === idx
                const isM2 = showSecondMidpoint && ts.mid2 === idx
                const isCoincide = isM1 && isM2
                const isActiveProbe = ts.activeProbeIndex === idx
                const isLow =
                  showLowHighPointers && ts.low === idx && ts.low <= ts.high
                const isHigh =
                  showLowHighPointers && ts.high === idx && ts.low <= ts.high
                const inCandidate =
                  ts.activeRange !== null &&
                  idx >= ts.activeRange[0] &&
                  idx <= ts.activeRange[1]

                const role = isFinalMatch
                  ? "match"
                  : isProvisional
                    ? "provisional"
                    : isActiveProbe
                      ? "active"
                      : isCoincide
                        ? "coincide"
                        : isM1
                          ? "mid1"
                          : isM2
                            ? "mid2"
                            : isEliminated
                              ? "eliminated"
                              : inCandidate
                                ? "candidate"
                                : undefined

                return (
                  <div
                    key={`ts-cell-${idx}`}
                    ref={(el) => {
                      cellRefs.current[idx] = el
                    }}
                    className="rabit-ts-cell-col"
                  >
                    <div
                      className="rabit-ts-cell-tile"
                      data-role={role}
                      data-testid={`ts-cell-${idx}`}
                    >
                      <span className="rabit-ts-cell-tag">
                        {isFinalMatch
                          ? "match"
                          : isProvisional
                            ? "best"
                            : isCoincide
                              ? "M1=M2"
                              : isM1
                                ? "M1"
                                : isM2
                                  ? "M2"
                                  : isEliminated
                                    ? "excl"
                                    : inCandidate
                                      ? "cand"
                                      : "\u00A0"}
                      </span>
                      <strong>{val}</strong>
                      {showIndices && (
                        <span className="rabit-ts-cell-idx">[{idx}]</span>
                      )}
                    </div>

                    <div className="rabit-ts-pointer-slot">
                      {isLow && isHigh ? (
                        <Badge tone="information" data-testid={`ts-lh-${idx}`}>
                          L=H
                        </Badge>
                      ) : (
                        <>
                          {isLow && (
                            <Badge
                              tone="information"
                              data-testid={`ts-low-${idx}`}
                            >
                              L
                            </Badge>
                          )}
                          {isHigh && (
                            <Badge
                              tone="information"
                              data-testid={`ts-high-${idx}`}
                            >
                              H
                            </Badge>
                          )}
                        </>
                      )}
                      {isCoincide ? (
                        <Badge tone="warning" data-testid={`ts-m1m2-${idx}`}>
                          M1=M2
                        </Badge>
                      ) : (
                        <>
                          {isM1 && (
                            <Badge tone="note" data-testid={`ts-m1-${idx}`}>
                              M1
                            </Badge>
                          )}
                          {isM2 && (
                            <Badge tone="warning" data-testid={`ts-m2-${idx}`}>
                              M2
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Operation explanation banner */}
      {state.lastExplanation && (
        <div className="rabit-ts-op-banner" role="status">
          <Text variant="small" style={{ margin: 0 }}>
            {state.lastExplanation}
          </Text>
        </div>
      )}

      {/* Event-derived interactive Partition History table */}
      {showPartitionHistory && ts.partitionHistory.length > 0 && (
        <InsetPanel data-testid="ts-partition-history">
          <Stack gap={8}>
            <div className="rabit-bs-stage-head">
              <span className="rabit-algo-kicker">Partition history</span>
              <span
                style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}
              >
                Click any row to seek execution to that iteration
              </span>
            </div>
            <Table label="Ternary partition history">
              <TableHeader>
                <TableRow>
                  <TableCell header>Iteration</TableCell>
                  <TableCell header>Low</TableCell>
                  <TableCell header>High</TableCell>
                  <TableCell header>M1</TableCell>
                  <TableCell header>M2</TableCell>
                  <TableCell header>Decision</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ts.partitionHistory.map((row) => (
                  <TableRow
                    key={row.id}
                    onClick={() => onSeekStep?.(row.stepIndex)}
                    style={{
                      cursor: onSeekStep ? "pointer" : undefined,
                    }}
                  >
                    <TableCell>{row.iteration}</TableCell>
                    <TableCell>{row.low}</TableCell>
                    <TableCell>{row.high}</TableCell>
                    <TableCell>{row.mid1}</TableCell>
                    <TableCell>{row.mid2}</TableCell>
                    <TableCell>
                      <Badge
                        tone={
                          row.decision === "Match"
                            ? "success"
                            : row.decision === "Continue left"
                              ? "information"
                              : "note"
                        }
                      >
                        {row.decision}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Stack>
        </InsetPanel>
      )}
    </Stack>
  )
}

export function TernarySearchStatusPanel({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const ts = state.ternarySearchState
  if (!ts) return null

  const remaining = Math.max(0, ts.high - ts.low + 1)

  return (
    <Stack gap={12} data-testid="ternary-status-panel">
      <div className="rabit-algo-grid-metrics">
        <StatCard
          label="Iterations"
          value={String(state.metrics.iterations ?? 0)}
        />
        <StatCard
          label="Element reads"
          value={String(state.metrics.reads ?? 0)}
        />
        <StatCard
          label="Equality cmp"
          value={String(state.metrics.equalityComparisons ?? 0)}
        />
        <StatCard
          label="Ordering cmp"
          value={String(state.metrics.orderingComparisons ?? 0)}
        />
        <StatCard
          label="Total comparisons"
          value={String(state.metrics.comparisons ?? 0)}
        />
        <StatCard label="Remaining" value={String(remaining)} />
      </div>

      {ts.history.length > 0 && (
        <InsetPanel>
          <Stack gap={8}>
            <span className="rabit-algo-kicker">Execution timeline</span>
            <div className="rabit-interp-history-list">
              {ts.history.slice(-12).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="rabit-interp-history-row"
                  onClick={() => onSeekStep?.(entry.stepIndex)}
                >
                  <span className="rabit-interp-history-head">
                    <strong>{entry.stage}</strong>
                    <span>Step {entry.stepIndex + 1}</span>
                  </span>
                  <span className="rabit-interp-history-meta">
                    {entry.summary}
                  </span>
                </button>
              ))}
            </div>
          </Stack>
        </InsetPanel>
      )}
    </Stack>
  )
}
