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

interface FibonacciSearchVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "bars"
  onSeekStep?: (stepIndex: number) => void
}

function getPhaseLabel(phase: string): string {
  switch (phase) {
    case "generating-fibonacci":
      return "Fibonacci initialization"
    case "initializing-window":
      return "Covering window ready"
    case "calculating-probe":
      return "Calculating probe"
    case "comparing":
      return "Searching"
    case "reducing-window":
      return "Reducing window"
    case "checking-final-candidate":
      return "Final candidate"
    case "completed":
      return "Execution complete"
    default:
      return "Ready"
  }
}

export function FibonacciSearchVisualization({
  state,
  rendererMode = "cells",
  onSeekStep,
}: FibonacciSearchVisualizationProps) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const {
    showFibonacciSequence,
    showFibonacciPartition,
    showOffsetPointer,
    showProbeCalculation,
    showConceptualWindow,
    showPartitionHistory,
    showEliminated,
    showIndices,
    autoScroll: autoScrollActive,
  } = useResolvedVisualizationOptions("fibonacci-search")

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const cellRefs = useRef<Record<number, HTMLDivElement | null>>({})

  const fs = state.fibonacciSearchState
  const n = state.items.length
  const values = useMemo(
    () => state.items.map((item) => item.value),
    [state.items],
  )

  const activeFocusIndex =
    fs?.finalCandidateIndex ??
    fs?.currentProbe?.clampedIndex ??
    (fs && fs.offset >= 0 ? fs.offset : null)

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

  const tripleFormulaHtml = useMemo(() => {
    if (!fs) return ""
    return katex.renderToString(
      String.raw`${fs.fibM2} + ${fs.fibM1} = ${fs.fibM}`,
      { displayMode: false, throwOnError: false, strict: false },
    )
  }, [fs])

  if (!fs) {
    return (
      <InsetPanel>
        <Text variant="small">
          Initializing Fibonacci Search visualization state.
        </Text>
      </InsetPanel>
    )
  }

  const eliminatedSet = new Set(fs.eliminatedIndices)
  const activeProbeIdx = fs.currentProbe?.clampedIndex ?? null
  const totalWindow = Math.max(1, fs.fibM)
  const leftSegmentPct = (fs.fibM2 / totalWindow) * 100
  const rightSegmentPct = Math.max(0, 100 - leftSegmentPct)
  const virtualPaddingCount = Math.max(0, fs.fibM - n)

  return (
    <Stack gap={12} data-testid="fibonacci-search-visualization">
      <div className="rabit-search-toolbar-row">
        <div className="rabit-search-toolbar-summary">
          <strong>{getPhaseLabel(fs.phase)}</strong>
          <span>
            {fs.mode === "first-occurrence" ? "First occurrence" : "Any match"}
          </span>
          {fs.result && (
            <strong data-result={fs.result.found ? "found" : undefined}>
              {fs.result.found
                ? `Found at [${fs.result.index}]`
                : "Not found (-1)"}
            </strong>
          )}
          <span>
            Target: <strong>{fs.target}</strong>
          </span>
          {showOffsetPointer && (
            <span>
              Offset: <strong>{fs.offset}</strong>
            </span>
          )}
          {showFibonacciPartition && (
            <span>
              Window: <strong>{fs.fibM}</strong>
            </span>
          )}
        </div>

        <div className="rabit-bs-stage-actions">
          {!insideCanvasToolbar && (
            <VisualizationViewOptions algorithmId="fibonacci-search" />
          )}
          <HelpTooltip
            title="Fibonacci Search legend & states"
            description="Shows covering Fibonacci sequence generation, F(m-2) | F(m-1) partitioning, excluded prefix offset (including -1), clamped probe calculation, and final offset + 1 check."
            label="Show Fibonacci Search legend and details"
            side="bottom"
            align="end"
            className="rabit-bs-help-btn"
          >
            <div
              className="rabit-bs-help-legend"
              aria-label="Fibonacci Search state legend"
            >
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="pivot"
                  aria-hidden="true"
                />
                <div>
                  <strong>Probe index (i)</strong>
                  <span>Evaluated at min(offset + F(m−2), n − 1)</span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="info"
                  aria-hidden="true"
                />
                <div>
                  <strong>Offset pointer (off) & provisional match</strong>
                  <span>
                    Highest excluded left index from smaller-than probes (starts
                    at −1 outside index 0)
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
                  <strong>Confirmed / Final match</strong>
                  <span>
                    Final match or verified post-loop candidate at offset + 1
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
                  <strong>Eliminated region</strong>
                  <span>Excluded by monotonic order checks</span>
                </div>
              </div>
            </div>
          </HelpTooltip>
        </div>
      </div>

      {/* Generated Fibonacci sequence strip */}
      {showFibonacciSequence && (
        <InsetPanel data-testid="fib-sequence-strip">
          <Stack gap={8}>
            <div className="rabit-bs-stage-head">
              <span className="rabit-algo-kicker">
                Fibonacci initialization sequence
              </span>
              <Badge tone="note">
                Additions: {fs.generationSteps.length} · F(m) = {fs.fibM}
              </Badge>
            </div>
            <div className="rabit-fib-seq-scroll">
              {fs.sequence.map((num, idx) => {
                const isLast = idx === fs.sequence.length - 1
                const isPrev1 = idx === fs.sequence.length - 2
                const isPrev2 = idx === fs.sequence.length - 3
                const isActiveWin = num === fs.fibM && fs.phase !== "ready"
                return (
                  <div
                    key={`fib-seq-${idx}`}
                    className="rabit-fib-seq-node"
                    data-active={
                      isLast && fs.phase === "generating-fibonacci"
                        ? "adding"
                        : isActiveWin
                          ? "window"
                          : isPrev1 || isPrev2
                            ? "operand"
                            : undefined
                    }
                  >
                    <span className="rabit-fib-seq-idx">F({idx})</span>
                    <strong>{num}</strong>
                  </div>
                )
              })}
            </div>
          </Stack>
        </InsetPanel>
      )}

      {/* Fibonacci Triple + Proportional Conceptual Window Bar */}
      {showFibonacciPartition && (
        <InsetPanel data-testid="fib-partition-inspector">
          <Stack gap={8}>
            <div className="rabit-bs-stage-head">
              <span className="rabit-algo-kicker">
                Fibonacci window triple & partition
              </span>
              <span
                className="rabit-fib-triple-eq"
                dangerouslySetInnerHTML={{ __html: tripleFormulaHtml }}
              />
            </div>

            <div className="rabit-fib-triple-grid">
              <div className="rabit-fib-triple-cell">
                <span>F(m−2)</span>
                <strong data-testid="fib-val-m2">{fs.fibM2}</strong>
              </div>
              <div className="rabit-fib-triple-cell">
                <span>F(m−1)</span>
                <strong data-testid="fib-val-m1">{fs.fibM1}</strong>
              </div>
              <div className="rabit-fib-triple-cell" data-primary="true">
                <span>F(m) window</span>
                <strong data-testid="fib-val-m">{fs.fibM}</strong>
              </div>
            </div>

            <div
              className="rabit-fib-partition-bar"
              role="img"
              aria-label={`Conceptual Fibonacci window ${fs.fibM} partitioned into ${fs.fibM2} positions and ${fs.fibM1} positions`}
            >
              <div
                className="rabit-fib-seg rabit-fib-seg--left"
                style={{ width: `${leftSegmentPct}%` }}
              >
                <span>{fs.fibM2} pos</span>
              </div>
              <div
                className="rabit-fib-seg rabit-fib-seg--right"
                style={{ width: `${rightSegmentPct}%` }}
              >
                <span>{fs.fibM1} pos</span>
              </div>
            </div>

            {showConceptualWindow && (
              <div className="rabit-fib-window-caption">
                <span>
                  Actual array indices:{" "}
                  <strong>{n > 0 ? `[0, ${n - 1}]` : "[]"}</strong> ({n} element
                  {n === 1 ? "" : "s"})
                </span>
                {fs.phase !== "ready" && fs.initialFibM > n && n > 0 && (
                  <Badge tone="note">
                    Initial virtual window: +{fs.initialFibM - n} virtual slot
                    {fs.initialFibM - n === 1 ? "" : "s"} beyond n
                  </Badge>
                )}
                {virtualPaddingCount > 0 && (
                  <span data-testid="fib-virtual-note">
                    Conceptual window ({fs.fibM}) exceeds n ({n}) by{" "}
                    {virtualPaddingCount} virtual position
                    {virtualPaddingCount === 1 ? "" : "s"} (never read).
                  </span>
                )}
              </div>
            )}
          </Stack>
        </InsetPanel>
      )}

      {/* Probe calculation & clamping card */}
      {showProbeCalculation && (
        <InsetPanel data-testid="fib-probe-inspector">
          <div className="rabit-bs-stage-head">
            <span className="rabit-algo-kicker">Probe calculation</span>
            {fs.currentProbe?.wasClamped && (
              <Badge tone="warning" data-testid="fib-clamped-badge">
                Clamped {fs.currentProbe.rawIndex} →{" "}
                {fs.currentProbe.clampedIndex}
              </Badge>
            )}
            {fs.lastDirection && (
              <Badge tone="note">
                {fs.lastDirection === "right"
                  ? "Reduce right · Update offset"
                  : fs.lastDirection === "match"
                    ? "Match found"
                    : fs.lastDirection === "left-first-occurrence"
                      ? "Provisional match · Reduce left"
                      : "Reduce left · Offset unchanged"}
              </Badge>
            )}
          </div>

          {fs.currentProbe ? (
            <div className="rabit-fib-probe-grid">
              <div className="rabit-fib-probe-pill">
                <span>Offset</span>
                <strong>{fs.currentProbe.offset}</strong>
              </div>
              <div className="rabit-fib-probe-pill">
                <span>F(m−2)</span>
                <strong>{fs.currentProbe.fibM2}</strong>
              </div>
              <div className="rabit-fib-probe-pill">
                <span>Raw index</span>
                <strong>{fs.currentProbe.rawIndex}</strong>
              </div>
              <div className="rabit-fib-probe-pill">
                <span>Max index</span>
                <strong>{fs.currentProbe.maxIndex}</strong>
              </div>
              <div className="rabit-fib-probe-pill" data-active="true">
                <span>Probe index</span>
                <strong>{fs.currentProbe.clampedIndex}</strong>
              </div>
              <div className="rabit-fib-probe-pill">
                <span>Probe value</span>
                <strong>{fs.currentProbe.value ?? "—"}</strong>
              </div>
              <div className="rabit-fib-probe-pill">
                <span>Target</span>
                <strong>{fs.target}</strong>
              </div>
            </div>
          ) : (
            <Text variant="small" style={{ color: "var(--text-secondary)" }}>
              {n === 0
                ? "Empty array — loop and probe calculation skipped."
                : "Step forward to generate covering Fibonacci numbers and compute the first probe min(offset + F(m−2), n − 1)."}
            </Text>
          )}
        </InsetPanel>
      )}

      {/* Main array visualization */}
      {rendererMode === "bars" ? (
        <ArrayBarRenderer state={state} showIndices={showIndices} />
      ) : (
        <div ref={scrollRef} className="rabit-fib-track-scroll">
          {n === 0 ? (
            <InsetPanel>
              <Text variant="small">
                Empty array [] — returns -1 with 0 additions and 0 reads.
              </Text>
            </InsetPanel>
          ) : (
            <div className="rabit-fib-track-row">
              {/* External offset = -1 slot placed outside cell [0] */}
              {showOffsetPointer && fs.offset === -1 && (
                <div
                  className="rabit-fib-external-offset"
                  data-testid="fib-offset-sentinel"
                  aria-label="Offset equals -1 outside index 0"
                >
                  <span className="rabit-fib-offset-pill">off = −1</span>
                  <span className="rabit-fib-offset-sub">sentinel</span>
                </div>
              )}

              {values.map((val, idx) => {
                const isEliminated = showEliminated && eliminatedSet.has(idx)
                const isFinalMatch =
                  fs.result && fs.result.found && fs.result.index === idx
                const isProvisional = !isFinalMatch && fs.bestMatchIndex === idx
                const isActiveProbe =
                  !isFinalMatch &&
                  (activeProbeIdx === idx || fs.finalCandidateIndex === idx)
                const isOffset = showOffsetPointer && fs.offset === idx
                const inCandidate =
                  fs.activeRange !== null &&
                  idx >= fs.activeRange[0] &&
                  idx <= fs.activeRange[1]

                const role = isFinalMatch
                  ? "match"
                  : isProvisional
                    ? "provisional"
                    : isActiveProbe
                      ? "probe"
                      : isEliminated
                        ? "eliminated"
                        : inCandidate
                          ? "candidate"
                          : undefined

                return (
                  <div
                    key={`fib-cell-${idx}`}
                    ref={(el) => {
                      cellRefs.current[idx] = el
                    }}
                    className="rabit-fib-cell-col"
                  >
                    <div
                      className="rabit-fib-cell-tile"
                      data-role={role}
                      data-testid={`fib-cell-${idx}`}
                    >
                      <span className="rabit-fib-cell-tag">
                        {isFinalMatch
                          ? "match"
                          : isProvisional
                            ? "best"
                            : isActiveProbe
                              ? fs.finalCandidateIndex === idx
                                ? "final"
                                : "probe"
                              : isOffset
                                ? "off"
                                : "\u00A0"}
                      </span>
                      <strong>{val}</strong>
                      {showIndices && (
                        <span className="rabit-fib-cell-idx">[{idx}]</span>
                      )}
                    </div>
                    <div className="rabit-fib-pointer-slot">
                      {isOffset && (
                        <Badge
                          tone="information"
                          data-testid={`fib-off-${idx}`}
                        >
                          off
                        </Badge>
                      )}
                      {activeProbeIdx === idx && (
                        <Badge tone="warning" data-testid={`fib-i-${idx}`}>
                          i
                        </Badge>
                      )}
                    </div>
                  </div>
                )
              })}

              {/* Conceptual virtual positions beyond n - 1 */}
              {showConceptualWindow &&
                showFibonacciPartition &&
                fs.fibM > n &&
                Array.from(
                  { length: Math.min(4, fs.fibM - n) },
                  (_, vOffset) => (
                    <div
                      key={`fib-virtual-${n + vOffset}`}
                      className="rabit-fib-virtual-slot"
                      data-testid={`fib-virtual-${n + vOffset}`}
                      aria-label={`Virtual Fibonacci slot ${n + vOffset}, never inspected`}
                    >
                      <span>Virtual</span>
                      <strong>[{n + vOffset}]</strong>
                    </div>
                  ),
                )}
            </div>
          )}
        </div>
      )}

      {/* Operation explanation banner */}
      {state.lastExplanation && (
        <div className="rabit-fib-op-banner" role="status">
          <Text variant="small" style={{ margin: 0 }}>
            {state.lastExplanation}
          </Text>
        </div>
      )}

      {/* Event-derived interactive Partition History table */}
      {showPartitionHistory && fs.partitionHistory.length > 0 && (
        <InsetPanel data-testid="fib-partition-history">
          <Stack gap={8}>
            <div className="rabit-bs-stage-head">
              <span className="rabit-algo-kicker">Partition history</span>
              <span
                style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}
              >
                Click any row to seek execution to that transition
              </span>
            </div>
            <div className="rabit-fib-table-scroll">
              <Table label="Fibonacci partition step history">
                <TableHeader>
                  <TableRow>
                    <TableCell header>Step</TableCell>
                    <TableCell header>Triple (F(m−2), F(m−1), F(m))</TableCell>
                    <TableCell header>Offset</TableCell>
                    <TableCell header>Direction</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fs.partitionHistory.map((row) => (
                    <TableRow
                      key={row.id}
                      onClick={() => onSeekStep?.(row.stepIndex)}
                      style={{
                        cursor: onSeekStep ? "pointer" : undefined,
                      }}
                    >
                      <TableCell>{row.stepLabel}</TableCell>
                      <TableCell>
                        {row.fibM2}, {row.fibM1}, {row.fibM}
                      </TableCell>
                      <TableCell>{row.offset}</TableCell>
                      <TableCell>
                        {row.direction === "initial"
                          ? "—"
                          : row.direction === "right"
                            ? "Right"
                            : row.direction === "left-first-occurrence"
                              ? "Left (dup match)"
                              : "Left"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Stack>
        </InsetPanel>
      )}
    </Stack>
  )
}

export function FibonacciSearchStatusPanel({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const fs = state.fibonacciSearchState
  if (!fs) return null

  return (
    <Stack gap={12} data-testid="fibonacci-status-panel">
      <div className="rabit-algo-grid-metrics">
        <StatCard label="Offset" value={String(fs.offset)} />
        <StatCard
          label="Probes (reads)"
          value={String(state.metrics.reads ?? 0)}
        />
        <StatCard
          label="Comparisons"
          value={String(state.metrics.comparisons ?? 0)}
        />
        <StatCard label="Fibonacci window" value={String(fs.fibM)} />
        <StatCard
          label="Fib additions"
          value={String(state.metrics.fibonacciAdditions ?? 0)}
        />
        <StatCard
          label="Reductions"
          value={String(state.metrics.windowReductions ?? 0)}
        />
      </div>

      {fs.history.length > 0 && (
        <InsetPanel>
          <Stack gap={8}>
            <span className="rabit-algo-kicker">Execution timeline</span>
            <div className="rabit-interp-history-list">
              {fs.history.slice(-10).map((entry) => (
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
