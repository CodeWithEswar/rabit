"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { Badge, HelpTooltip, InsetPanel, Stack, Text } from "@rabit/ui"
import { useEffect, useMemo, useRef } from "react"
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

interface ExponentialSearchVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "bars"
  onSeekStep?: (stepIndex: number) => void
}

function getPhaseLabel(phase: string): string {
  switch (phase) {
    case "checking-first-element":
      return "Stage 0 · Initial index 0"
    case "expanding-range":
      return "Stage 1 · Exponential expansion"
    case "discovering-candidate-range":
      return "Range discovered"
    case "binary-search":
      return "Stage 2 · Bounded Binary Search"
    case "completed":
      return "Execution complete"
    default:
      return "Ready"
  }
}

export function ExponentialSearchVisualization({
  state,
  rendererMode = "cells",
}: ExponentialSearchVisualizationProps) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const {
    showExpansionPaths,
    showDoublingSequence,
    showCandidateInterval,
    showBinaryPointers,
    showEliminated,
    showIndices,
    showPhaseIndicator,
    autoScroll: autoScrollActive,
  } = useResolvedVisualizationOptions("exponential-search")

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const cellRefs = useRef<Record<number, HTMLDivElement | null>>({})

  const exp = state.exponentialSearchState
  const n = state.items.length
  const values = useMemo(
    () => state.items.map((item) => item.value),
    [state.items],
  )
  const activeFocusIndex =
    exp?.binaryChild?.mid ??
    exp?.currentBound ??
    (exp?.initialProbeDone ? 0 : null)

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

  const arcSequence = useMemo(() => {
    if (!exp) return []
    return exp.initialProbeDone
      ? [0, ...exp.expansionIndices]
      : exp.expansionIndices
  }, [exp])

  if (!exp) {
    return (
      <InsetPanel>
        <Text variant="small">
          Initializing Exponential Search visualization state.
        </Text>
      </InsetPanel>
    )
  }

  const eliminatedSet = new Set(exp.eliminatedIndices)
  const expansionSet = new Set(exp.expansionIndices)
  const arcWidth = Math.max(100, n * 100)

  return (
    <Stack gap={12} data-testid="exponential-search-visualization">
      <div className="rabit-search-toolbar-row">
        <div className="rabit-search-toolbar-summary">
          {showPhaseIndicator && <strong>{getPhaseLabel(exp.phase)}</strong>}
          <span>{exp.mode === "first-occurrence" ? "First occurrence" : "Any match"}</span>
          {exp.result && (
            <strong data-result={exp.result.found ? "found" : undefined}>
              {exp.result.found ? `Found at [${exp.result.index}]` : "Not found (-1)"}
            </strong>
          )}
          <span>Target: <strong>{exp.target}</strong></span>
          {exp.candidateRange && exp.candidateSize > 0 && (
            <span>Candidate [{exp.candidateRange[0]}, {exp.candidateRange[1]}]</span>
          )}
        </div>

        <div className="rabit-bs-stage-actions">
          {!insideCanvasToolbar && (
            <VisualizationViewOptions algorithmId="exponential-search" />
          )}
          <HelpTooltip
            title="Exponential Search legend & states"
            description="Semantic colors and pointer labels for doubling expansion, candidate interval discovery, and bounded Binary Search."
            label="Show Exponential Search legend and details"
            side="bottom"
            align="end"
            className="rabit-bs-help-btn"
          >
            <div
              className="rabit-bs-help-legend"
              aria-label="Exponential Search state legend"
            >
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="pivot"
                  aria-hidden="true"
                />
                <div>
                  <strong>bound (Violet)</strong>
                  <span>
                    Exponentially doubling probe index (1, 2, 4, 8, ...)
                  </span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="current"
                  aria-hidden="true"
                />
                <div>
                  <strong>Candidate interval [low, high] (Blue)</strong>
                  <span>
                    Narrowed interval searched by bounded Binary Search
                  </span>
                </div>
              </div>
              <div className="rabit-bs-help-row">
                <span
                  className="rabit-search-swatch"
                  data-kind="midpoint"
                  aria-hidden="true"
                />
                <div>
                  <strong>mid (Amber)</strong>
                  <span>Active Binary Search midpoint probe</span>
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
                    Saved candidate while first-occurrence narrows left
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
                  <span>Confirmed target index</span>
                </div>
              </div>
            </div>
          </HelpTooltip>
        </div>
      </div>

      {rendererMode === "bars" ? (
        <ArrayBarRenderer state={state} showIndices={showIndices} />
      ) : (
        <InsetPanel>
          {n === 0 ? (
            <div
              style={{ padding: "0.75rem", textAlign: "center" }}
              data-testid="exp-empty-banner"
            >
              <Text variant="small">
                Empty array ([]): Exponential Search returns -1 with 0 reads.
              </Text>
            </div>
          ) : (
            <div className="rabit-js-scroll-viewport" ref={scrollRef}>
              <div
                className="rabit-js-coordinate-grid"
                style={{
                  gridTemplateColumns: `repeat(${n}, minmax(3.25rem, 1fr))`,
                }}
              >
                {/* SVG Doubling Arc Overlay */}
                {showExpansionPaths && n > 1 && (
                  <div className="rabit-js-arc-layer" aria-hidden="true">
                    <svg
                      className="rabit-js-arc-svg"
                      viewBox={`0 0 ${arcWidth} 56`}
                      preserveAspectRatio="none"
                      data-testid="exp-arc-svg"
                    >
                      <defs>
                        <marker
                          id="rabit-exp-arrow-active"
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="6"
                          markerHeight="6"
                          orient="auto-start-reverse"
                        >
                          <path
                            d="M 0 1.5 L 9 5 L 0 8.5 z"
                            fill="var(--viz-state-pivot, #8b5cf6)"
                          />
                        </marker>
                        <marker
                          id="rabit-exp-arrow-past"
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="5"
                          markerHeight="5"
                          orient="auto-start-reverse"
                        >
                          <path
                            d="M 0 1.5 L 9 5 L 0 8.5 z"
                            fill="var(--text-muted, #71717a)"
                          />
                        </marker>
                      </defs>

                      {arcSequence.slice(1).map((toIdx, hopOffset) => {
                        const fromIdx = arcSequence[hopOffset]!
                        const x1 = fromIdx * 100 + 50
                        const x2 = toIdx * 100 + 50
                        const midX = (x1 + x2) / 2
                        const isLatest =
                          hopOffset === arcSequence.length - 2 &&
                          exp.phase === "expanding-range"
                        return (
                          <path
                            key={`exp-hop-${fromIdx}-${toIdx}`}
                            d={`M ${x1} 50 Q ${midX} 6 ${x2} 50`}
                            fill="none"
                            stroke={
                              isLatest
                                ? "var(--viz-state-pivot, #8b5cf6)"
                                : "var(--text-muted, #71717a)"
                            }
                            strokeWidth={isLatest ? 2.5 : 1.75}
                            strokeDasharray={isLatest ? undefined : "5 4"}
                            opacity={isLatest ? 1 : 0.7}
                            vectorEffect="non-scaling-stroke"
                            markerEnd={
                              isLatest
                                ? "url(#rabit-exp-arrow-active)"
                                : "url(#rabit-exp-arrow-past)"
                            }
                          />
                        )
                      })}
                    </svg>
                  </div>
                )}

                {values.map((val, idx) => {
                  const isBound = exp.currentBound === idx
                  const isExpansion = expansionSet.has(idx)
                  const inCandidate =
                    showCandidateInterval &&
                    exp.candidateRange !== null &&
                    exp.candidateSize > 0 &&
                    idx >= exp.candidateRange[0] &&
                    idx <= exp.candidateRange[1]
                  const inBinaryRange =
                    showBinaryPointers &&
                    exp.binaryChild?.activeRange !== null &&
                    exp.binaryChild?.activeRange !== undefined &&
                    idx >= exp.binaryChild.activeRange[0] &&
                    idx <= exp.binaryChild.activeRange[1]
                  const isMid =
                    showBinaryPointers && exp.binaryChild?.mid === idx
                  const isLow =
                    showBinaryPointers && exp.binaryChild?.low === idx
                  const isHigh =
                    showBinaryPointers && exp.binaryChild?.high === idx
                  const isEliminated = eliminatedSet.has(idx)
                  const isFinalMatch =
                    exp.result?.found && exp.result.index === idx
                  const isProvisional =
                    exp.bestMatchIndex === idx && !isFinalMatch

                  const pointerTags: Array<{ key: string; role: string }> = []
                  if (
                    idx === 0 &&
                    exp.initialProbeDone &&
                    exp.phase === "checking-first-element"
                  ) {
                    pointerTags.push({ key: "a[0]", role: "bound" })
                  }
                  if (isBound && exp.phase === "expanding-range") {
                    pointerTags.push({ key: "bound", role: "pivot" })
                  }
                  if (isLow) pointerTags.push({ key: "low", role: "bound" })
                  if (isMid) pointerTags.push({ key: "mid", role: "mid" })
                  if (isHigh) pointerTags.push({ key: "high", role: "bound" })

                  return (
                    <div
                      key={`exp-cell-${idx}`}
                      ref={(el) => {
                        cellRefs.current[idx] = el
                      }}
                      className="rabit-exp-cell"
                      data-testid={`exp-cell-${idx}`}
                      data-candidate={inCandidate ? "true" : "false"}
                      data-binary-range={inBinaryRange ? "true" : "false"}
                      data-expansion={isExpansion ? "true" : "false"}
                      data-mid={isMid ? "true" : "false"}
                      data-provisional={isProvisional ? "true" : "false"}
                      data-final-match={isFinalMatch ? "true" : "false"}
                      data-eliminated={
                        isEliminated && showEliminated ? "true" : "false"
                      }
                    >
                      <div
                        className="rabit-interp-pointer-row"
                        aria-hidden={pointerTags.length === 0}
                      >
                        {pointerTags.map((tag) => (
                          <span
                            key={tag.key}
                            className="rabit-interp-pointer-tag"
                            data-role={tag.role}
                          >
                            {tag.key}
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

          {exp.outOfBoundsStop && exp.stoppingBound !== null && (
            <div className="rabit-exp-oob-banner" data-testid="exp-oob-banner">
              <Badge tone="warning">
                Stopped at bound {exp.stoppingBound} ≥ n ({n}) · upper clamped
                to {Math.max(0, n - 1)} without out-of-bounds read
              </Badge>
            </div>
          )}
        </InsetPanel>
      )}

      {/* Doubling Sequence Inspector */}
      {showDoublingSequence && exp.expansionHistory.length > 0 && (
        <InsetPanel data-testid="exp-doubling-inspector">
          <Stack gap={8}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.4rem",
              }}
            >
              <span className="rabit-algo-kicker">
                Doubling sequence inspector
              </span>
              {exp.candidateRange && (
                <Badge tone={exp.candidateSize > 0 ? "information" : "note"}>
                  {exp.candidateSize > 0
                    ? `Interval [${exp.candidateRange[0]}, ${exp.candidateRange[1]}] (${exp.candidateSize})`
                    : `Empty interval [${exp.candidateRange[0]}, ${exp.candidateRange[1]}]`}
                </Badge>
              )}
            </div>
            <div className="rabit-exp-doubling-strip">
              {exp.expansionHistory.map((step) => (
                <div
                  key={`doubling-${step.step}`}
                  className="rabit-exp-doubling-chip"
                  data-in-bounds={step.inBounds ? "true" : "false"}
                  data-stop={!step.passedToNext ? "true" : "false"}
                >
                  <span className="rabit-exp-doubling-idx">
                    {step.inBounds
                      ? `idx ${step.bound}`
                      : `bound ${step.bound} ≥ n`}
                  </span>
                  <strong>{step.comparisonText}</strong>
                  <span className="rabit-exp-doubling-next">
                    {step.passedToNext && step.nextBound !== null
                      ? `-> next ${step.nextBound}`
                      : "stop"}
                  </span>
                </div>
              ))}
            </div>
          </Stack>
        </InsetPanel>
      )}
    </Stack>
  )
}

export function ExponentialSearchStatusPanel({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const exp = state.exponentialSearchState
  if (!exp) return null

  return (
    <Stack gap={8} data-testid="exponential-status-panel">
      <InsetPanel>
        <Stack gap={8}>
          <span className="rabit-algo-kicker">
            Stage &amp; interval details
          </span>
          <div className="rabit-interp-stats-grid">
            <div>
              <span>Phase</span>
              <strong>{getPhaseLabel(exp.phase)}</strong>
            </div>
            <div>
              <span>Doublings</span>
              <strong>{exp.doublings}</strong>
            </div>
            <div>
              <span>Stopping bound</span>
              <strong>{exp.stoppingBound ?? "—"}</strong>
            </div>
            <div>
              <span>Candidate [low, high]</span>
              <strong>
                {exp.candidateRange
                  ? `[${exp.candidateRange[0]}, ${exp.candidateRange[1]}]`
                  : "—"}
              </strong>
            </div>
            <div>
              <span>Binary child</span>
              <strong>
                {exp.binaryChild
                  ? `[${exp.binaryChild.low}, ${exp.binaryChild.high}]`
                  : "Inactive"}
              </strong>
            </div>
            <div>
              <span>Unique indices</span>
              <strong>{exp.uniqueInspectedIndices.length}</strong>
            </div>
          </div>
        </Stack>
      </InsetPanel>

      {exp.history.length > 0 && (
        <InsetPanel data-testid="exp-history-panel">
          <Stack gap={8}>
            <span className="rabit-algo-kicker">Stage execution history</span>
            <div className="rabit-interp-history-list">
              {exp.history.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="rabit-interp-history-row"
                  onClick={() => onSeekStep?.(entry.stepIndex)}
                >
                  <span className="rabit-interp-history-head">
                    <strong>{entry.stage}</strong>
                    {entry.index !== null && <code>[{entry.index}]</code>}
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
