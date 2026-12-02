"use client"

import {
  computeDistributionStatistics,
  EQUAL_BOUNDARIES_EXPLANATION,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  HelpTooltip,
  InlineMessage,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useEffect, useMemo, useRef } from "react"
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { InterpolationDistributionGraph } from "./interpolation-distribution-graph"
import { InterpolationFormulaInspector } from "./interpolation-formula-inspector"

interface InterpolationSearchVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "bars"
  onSeekStep?: (stepIndex: number) => void
}

function getPhaseLabel(phase: string): string {
  switch (phase) {
    case "checking-range":
      return "Range validation"
    case "checking-boundaries":
      return "Boundary check"
    case "estimating-position":
      return "Estimating position"
    case "probing":
      return "Probing estimate"
    case "updating-boundaries":
      return "Updating boundaries"
    case "continuing-first-occurrence":
      return "Narrowing left (first occurrence)"
    case "completed":
      return "Execution complete"
    default:
      return "Ready"
  }
}

export function InterpolationSearchVisualization({
  state,
  rendererMode = "cells",
}: InterpolationSearchVisualizationProps) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const {
    showDistributionGraph,
    showEstimationLines,
    showEliminated,
    showIndices,
    autoScroll: autoScrollActive,
  } = useResolvedVisualizationOptions("interpolation-search")

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const cellRefs = useRef<Record<number, HTMLDivElement | null>>({})

  const interp = state.interpolationSearchState
  const n = state.items.length
  const values = useMemo(
    () => state.items.map((item) => item.value),
    [state.items],
  )
  const activeFocusIndex = interp?.position ?? interp?.low ?? null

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

  if (!interp) {
    return (
      <InsetPanel>
        <Text variant="small">
          Initializing Interpolation Search visualization state.
        </Text>
      </InsetPanel>
    )
  }

  const eliminatedSet = new Set(interp.eliminatedIndices)
  const probedSet = new Set(interp.probedIndices)
  const rangeText =
    interp.low !== null && interp.high !== null
      ? `[${interp.low}, ${interp.high}]`
      : "[]"
  const activeCount =
    interp.low !== null && interp.high !== null && interp.high >= interp.low
      ? interp.high - interp.low + 1
      : 0

  return (
    <Stack gap={12} data-testid="interpolation-search-visualization">
      <div className="rabit-search-toolbar-row">
        <div className="rabit-search-toolbar-summary">
          <strong>{getPhaseLabel(interp.phase)}</strong>
          <span>{interp.mode === "first-occurrence" ? "First occurrence" : "Any match"}</span>
          {interp.result && (
            <strong data-result={interp.result.found ? "found" : undefined}>
              {interp.result.found ? `Found at [${interp.result.index}]` : "Not found (-1)"}
            </strong>
          )}
          <span>Target: <strong>{interp.target}</strong></span>
          <span>Range <code>{rangeText}</code> ({activeCount})</span>
        </div>

        <div className="rabit-bs-stage-actions">
          {!insideCanvasToolbar && (
            <VisualizationViewOptions algorithmId="interpolation-search" />
          )}
          <HelpTooltip
            title="Interpolation Search legend & states"
            description="Semantic colors and labels for active bounds, formula estimation, provisional candidates, and matches."
            label="Show Interpolation Search legend and details"
            side="bottom"
            align="end"
            className="rabit-bs-help-btn"
          >
            <div
              className="rabit-bs-help-legend"
              aria-label="Interpolation Search state legend"
            >
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="current"
                  aria-hidden="true"
                />
                <div>
                  <strong>low &amp; high (Blue)</strong>
                  <span>Active search interval boundary endpoints</span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="pivot"
                  aria-hidden="true"
                />
                <div>
                  <strong>pos (Violet)</strong>
                  <span>Estimated probe position from value interpolation</span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="provisional"
                  aria-hidden="true"
                />
                <div>
                  <strong>Provisional match (Cyan)</strong>
                  <span>
                    Best recorded index while first-occurrence shrinks left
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
                  <strong>Final match (Emerald)</strong>
                  <span>Confirmed result satisfying active search policy</span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="rejected"
                  aria-hidden="true"
                />
                <div>
                  <strong>Eliminated (Muted)</strong>
                  <span>Discarded prefix or suffix impossible for target</span>
                </div>
              </div>
            </div>
          </HelpTooltip>
        </div>
      </div>

      {/* Stationary horizontal scrollable array track with low / pos / high pointers */}
      {rendererMode === "bars" ? (
        <ArrayBarRenderer state={state} showIndices={showIndices} />
      ) : (
        <InsetPanel>
          {n === 0 ? (
            <div
              style={{ padding: "0.75rem", textAlign: "center" }}
              data-testid="interp-empty-banner"
            >
              <Text variant="small">
                Empty array ([]): Interpolation Search returns -1 with 0
                iterations and 0 reads.
              </Text>
            </div>
          ) : (
            <div className="rabit-js-scroll-viewport" ref={scrollRef}>
              <div
                className="rabit-interp-cell-grid"
                style={{
                  gridTemplateColumns: `repeat(${n}, minmax(3.25rem, 1fr))`,
                }}
              >
                {values.map((val, idx) => {
                  const isLow = interp.low === idx
                  const isHigh = interp.high === idx
                  const isPos = interp.position === idx
                  const isEliminated = eliminatedSet.has(idx)
                  const isFinalMatch =
                    interp.result?.found && interp.result.index === idx
                  const isProvisional =
                    interp.bestMatchIndex === idx && !isFinalMatch
                  const inActiveRange =
                    interp.low !== null &&
                    interp.high !== null &&
                    idx >= interp.low &&
                    idx <= interp.high

                  const pointerTags: string[] = []
                  if (isLow) pointerTags.push("low")
                  if (isPos) pointerTags.push("pos")
                  if (isHigh) pointerTags.push("high")

                  return (
                    <div
                      key={`interp-cell-${idx}`}
                      ref={(el) => {
                        cellRefs.current[idx] = el
                      }}
                      className="rabit-interp-cell"
                      data-testid={`interp-cell-${idx}`}
                      data-in-range={inActiveRange ? "true" : "false"}
                      data-eliminated={
                        isEliminated && showEliminated ? "true" : "false"
                      }
                      data-probe={isPos ? "true" : "false"}
                      data-provisional={isProvisional ? "true" : "false"}
                      data-final-match={isFinalMatch ? "true" : "false"}
                      data-probed={probedSet.has(idx) ? "true" : "false"}
                    >
                      <div
                        className="rabit-interp-pointer-row"
                        aria-hidden={pointerTags.length === 0}
                      >
                        {pointerTags.map((tag) => (
                          <span
                            key={tag}
                            className="rabit-interp-pointer-tag"
                            data-role={tag}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span className="rabit-interp-cell-val">{val}</span>
                      {showIndices && (
                        <span className="rabit-interp-cell-idx">[{idx}]</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </InsetPanel>
      )}

      {/* Synchronized SVG Distribution Graph */}
      {showDistributionGraph && (
        <InterpolationDistributionGraph
          values={values}
          state={interp}
          showEstimationLines={showEstimationLines}
          showEliminated={showEliminated}
        />
      )}

      {/* Live KaTeX Formula Substitution Stage Inspector */}
      <InterpolationFormulaInspector
        formula={interp.formula}
        target={interp.target}
      />

      {/* Active Comparison / Equal-Boundary Summary */}
      {interp.activeComparison && (
        <InsetPanel data-testid="interp-active-comparison">
          <Text variant="small" style={{ fontFamily: "var(--font-mono)" }}>
            Check: <code>{interp.activeComparison.value}</code>{" "}
            <strong>{interp.activeComparison.operator}</strong>{" "}
            <code>{interp.activeComparison.target}</code> →{" "}
            <strong>{interp.activeComparison.passed ? "true" : "false"}</strong>
          </Text>
        </InsetPanel>
      )}
    </Stack>
  )
}

export function InterpolationSearchStatusPanel({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const interp = state.interpolationSearchState
  const values = useMemo(
    () => state.items.map((item) => item.value),
    [state.items],
  )
  const stats = useMemo(() => computeDistributionStatistics(values), [values])

  if (!interp) return null

  return (
    <Stack gap={8} data-testid="interpolation-status-panel">
      <InterpolationFormulaInspector
        formula={interp.formula}
        target={interp.target}
        compact
      />

      {interp.terminationReason === "equal-boundaries" && (
        <InlineMessage variant="warning">
          {EQUAL_BOUNDARIES_EXPLANATION}
        </InlineMessage>
      )}

      {/* Real Distribution Inspector */}
      <InsetPanel data-testid="interp-distribution-stats">
        <Stack gap={8}>
          <span className="rabit-algo-kicker">Distribution inspector</span>
          <div className="rabit-interp-stats-grid">
            <div>
              <span>Length</span>
              <strong>{stats.length}</strong>
            </div>
            <div>
              <span>Min / Max</span>
              <strong>
                {stats.min !== null ? `${stats.min} .. ${stats.max}` : "n/a"}
              </strong>
            </div>
            <div>
              <span>Value range</span>
              <strong>{stats.range !== null ? stats.range : "n/a"}</strong>
            </div>
            <div>
              <span>Unique keys</span>
              <strong>{stats.uniqueCount}</strong>
            </div>
            <div>
              <span>Min / Max gap</span>
              <strong>
                {stats.minGap !== null
                  ? `${stats.minGap} / ${stats.maxGap}`
                  : "n/a"}
              </strong>
            </div>
            <div>
              <span>Mean gap</span>
              <strong>
                {stats.meanGap !== null ? stats.meanGap.toFixed(2) : "n/a"}
              </strong>
            </div>
          </div>
        </Stack>
      </InsetPanel>

      {/* Iteration History */}
      {interp.history.length > 0 && (
        <InsetPanel data-testid="interp-history-panel">
          <Stack gap={8}>
            <span className="rabit-algo-kicker">
              Iteration execution history
            </span>
            <div className="rabit-interp-history-list">
              {interp.history.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="rabit-interp-history-row"
                  onClick={() => onSeekStep?.(entry.stepIndex)}
                >
                  <span className="rabit-interp-history-head">
                    <strong>Iteration {entry.iteration}</strong>
                    <code>
                      [{entry.low}, {entry.high}]
                    </code>
                  </span>
                  <span className="rabit-interp-history-meta">
                    {entry.comparisonText} · {entry.outcomeText}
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
