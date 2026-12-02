"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { getBinarySearchModeMeta } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  HelpTooltip,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"
import { ArrayCellRenderer } from "../../components/renderers/array-cell-renderer"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { CallStackRenderer } from "../../merge-sort/components/recursion-stack"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

export function BinarySearchVisualization({
  state,
  rendererMode = "cells",
  onSeekStep,
}: {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "bars"
  onSeekStep?: (stepIndex: number) => void
}) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const { showIndices, showEliminated, autoScroll } =
    useResolvedVisualizationOptions("binary-search")

  const bs = state.binarySearchState
  if (!bs) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Binary Search to trace range elimination, midpoint calculation, and
        pointer updates.
      </p>
    )
  }

  const modeMeta = getBinarySearchModeMeta(bs.mode)
  const totalCount = state.items.length
  const reductionPct =
    bs.initialCount > 0
      ? Math.round((bs.eliminatedCount / bs.initialCount) * 100)
      : 0
  const activePct =
    bs.initialCount > 0
      ? Math.max(0, Math.min(100, (bs.remainingCount / bs.initialCount) * 100))
      : 0

  const result = bs.result
  const resultLabel =
    result && "insertionIndex" in result
      ? `Insertion index ${result.insertionIndex}`
      : result && result.mode === "all"
        ? result.found
          ? `Range [${result.firstIndex}..${result.lastIndex}] (${result.indices.length})`
          : "Not found ([])"
        : result && result.found
          ? `Found at [${result.index}]`
          : bs.status === "not-found"
            ? "Not found (-1)"
            : bs.candidateIndex !== null
              ? `Candidate [${bs.candidateIndex}] · narrowing`
              : "Halving range…"

  const resultTone =
    bs.status === "found" || bs.status === "insertion-found"
      ? "success"
      : bs.status === "not-found"
        ? "warning"
        : bs.status === "matched"
          ? "information"
          : "note"

  const rangeString =
    bs.convention === "inclusive"
      ? `[${bs.low}, ${bs.high}]`
      : `[${bs.low}, ${bs.high})`

  const latestHistory =
    bs.history.length > 0 ? bs.history[bs.history.length - 1] : undefined

  return (
    <div
      className="rabit-sort-pipeline"
      data-testid="binary-search-visualization"
    >
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Binary Search visualization"
      >
        <div className="rabit-bs-stage-head">
          <div className="rabit-bs-stage-title">
            <h3>
              {modeMeta.label} ·{" "}
              {bs.implementation === "recursive" ? "Recursive" : "Iterative"}
            </h3>
            <span className="rabit-bs-stage-meta">
              Target:{" "}
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {bs.target}
              </strong>{" "}
              · Range <code>{rangeString}</code> ({bs.convention})
            </span>
          </div>
          <div className="rabit-bs-stage-actions">
            {!insideCanvasToolbar && (
              <VisualizationViewOptions algorithmId="binary-search" />
            )}
            <HelpTooltip
              title="Binary Search legend & details"
              description="How the midpoint probe, active search bounds, and discarded slots are shown."
              label="Show Binary Search legend and details"
              side="bottom"
              align="end"
              className="rabit-bs-help-btn"
            >
              <div
                className="rabit-bs-help-legend"
                aria-label="Binary Search element state legend"
              >
                <div className="rabit-bs-help-row">
                  <span
                    className="rabit-search-swatch"
                    data-kind="current"
                    aria-hidden="true"
                  />
                  <div>
                    <strong>Midpoint (mid)</strong>
                    <span>Current element compared against target</span>
                  </div>
                </div>
                <div className="rabit-bs-help-row">
                  <span
                    className="rabit-search-swatch"
                    data-kind="match"
                    aria-hidden="true"
                  />
                  <div>
                    <strong>Match / Candidate</strong>
                    <span>Target found or active candidate boundary</span>
                  </div>
                </div>
                <div className="rabit-bs-help-row">
                  <span
                    className="rabit-search-swatch"
                    data-kind="rejected"
                    aria-hidden="true"
                  />
                  <div>
                    <strong>Eliminated (elim)</strong>
                    <span>Discarded outside range {rangeString}</span>
                  </div>
                </div>
              </div>
            </HelpTooltip>
          </div>
        </div>

        {rendererMode === "bars" ? (
          <ArrayBarRenderer state={state} showIndices={showIndices} />
        ) : (
          <ArrayCellRenderer
            state={state}
            showIndices={showIndices}
            showEliminated={showEliminated}
            autoScroll={autoScroll}
            renderAfterTrack={() => (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "0.5rem",
                  marginTop: "0.2rem",
                  fontSize: "0.74rem",
                }}
              >
                <span style={{ color: "var(--text-secondary)" }}>
                  Bounds: <code>low = {bs.low}</code> ·{" "}
                  <code>
                    high = {bs.high}
                    {bs.convention === "half-open" ? " (excl)" : ""}
                  </code>
                </span>
                {bs.convention === "half-open" && bs.high === totalCount && (
                  <Badge tone="information">
                    Exclusive high = {totalCount} (after end)
                  </Badge>
                )}
                {bs.insertionIndex !== null && (
                  <span
                    className="rabit-insertion-marker"
                    data-testid="bs-insertion-marker"
                  >
                    ↓ Insertion index: [{bs.insertionIndex}]
                    {bs.insertionIndex === totalCount
                      ? " (after last element)"
                      : bs.insertionIndex === 0
                        ? " (before first element)"
                        : ` (between [${bs.insertionIndex - 1}] & [${bs.insertionIndex}])`}
                  </span>
                )}
              </div>
            )}
          />
        )}

        {/* Search-space reduction meter */}
        <InsetPanel>
          <Stack gap={8}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                fontSize: "0.78rem",
              }}
            >
              <span className="rabit-algo-kicker">Search-space reduction</span>
              <span
                style={{
                  fontVariantNumeric: "tabular-nums",
                  color: "var(--text-secondary)",
                }}
              >
                Remaining <strong>{bs.remainingCount}</strong> /{" "}
                {bs.initialCount} · Eliminated{" "}
                <strong>{bs.eliminatedCount}</strong> ({reductionPct}%)
              </span>
            </div>
            <div className="rabit-bs-reduction-bar" aria-hidden="true">
              <div
                className="rabit-bs-reduction-active"
                style={{ width: `${activePct}%` }}
              />
            </div>
          </Stack>
        </InsetPanel>

        {/* Midpoint Calculation Inspector & Result Panel */}
        <div className="rabit-search-inspector-grid">
          <InsetPanel>
            <Stack gap={8}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                <span className="rabit-algo-kicker">
                  Midpoint calculation inspector
                </span>
                {bs.mid !== null && (
                  <Badge tone="information">mid = {bs.mid}</Badge>
                )}
              </div>
              <Text
                as="p"
                variant="small"
                style={{
                  margin: 0,
                  fontFamily: "var(--studio-font-code, monospace)",
                  fontWeight: 600,
                }}
              >
                {bs.mid !== null
                  ? `mid = ${bs.low} + floor((${bs.high} - ${bs.low}) / 2) = ${bs.mid} -> a[${bs.mid}] = ${bs.midValue}`
                  : latestHistory
                    ? `Last probe: mid = ${latestHistory.low} + floor((${latestHistory.high} - ${latestHistory.low}) / 2) = ${latestHistory.mid} (${latestHistory.value})`
                    : totalCount === 0
                      ? "Empty array (n = 0) -> no midpoint calculation required"
                      : `Initial bounds: ${rangeString} -> ready to probe target ${bs.target}`}
              </Text>
              <Text
                variant="small"
                as="p"
                style={{ margin: 0, color: "var(--text-secondary)" }}
              >
                {state.lastExplanation}
              </Text>
            </Stack>
          </InsetPanel>

          <InsetPanel>
            <Stack gap={8}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                <span className="rabit-algo-kicker">Search outcome</span>
                <Badge tone={resultTone}>{resultLabel}</Badge>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
                  gap: "0.4rem",
                  fontSize: "0.78rem",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Probes:{" "}
                  </span>
                  <strong>{state.metrics.probes}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Value cmps:{" "}
                  </span>
                  <strong>{state.metrics.comparisons}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {bs.mode === "all" ? "Phase 1 / 2 probes: " : "Candidate: "}
                  </span>
                  <strong>
                    {bs.mode === "all"
                      ? `${bs.firstPhaseProbes} / ${bs.lastPhaseProbes}`
                      : bs.candidateIndex !== null
                        ? `[${bs.candidateIndex}]`
                        : "none"}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Return:{" "}
                  </span>
                  <strong>
                    {result && "insertionIndex" in result
                      ? result.insertionIndex
                      : result && result.mode === "all"
                        ? `[${result.indices.join(", ")}]`
                        : result
                          ? result.index
                          : "—"}
                  </strong>
                </div>
              </div>
            </Stack>
          </InsetPanel>
        </div>
      </section>

      {bs.implementation === "recursive" && (
        <Card variant="framed" data-testid="binary-search-call-stack">
          <CardHeader>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                flexWrap: "wrap",
                width: "100%",
              }}
            >
              <span className="rabit-algo-kicker">
                Recursive call stack (single-branch)
              </span>
              <span
                style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}
              >
                Calls: {state.metrics.recursiveCalls} · Peak depth:{" "}
                {state.metrics.maxRecursionDepth}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <CallStackRenderer state={state} />
          </CardContent>
        </Card>
      )}

      {bs.history.length > 0 && (
        <Card variant="framed" data-testid="binary-search-history">
          <CardHeader>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                flexWrap: "wrap",
                width: "100%",
              }}
            >
              <span className="rabit-algo-kicker">
                Range elimination history
              </span>
              <span
                style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}
              >
                Click any probe iteration to seek trace
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {bs.history.map((entry) => {
                const bracket =
                  entry.convention === "inclusive"
                    ? `[${entry.range[0]}, ${entry.range[1]}]`
                    : `[${entry.range[0]}, ${entry.range[1]})`
                return (
                  <Button
                    key={`${entry.iteration}-${entry.stepIndex}`}
                    size="sm"
                    variant={entry.decision === "match" ? "primary" : "outline"}
                    onClick={() => onSeekStep?.(entry.stepIndex)}
                  >
                    #{entry.iteration} {bracket} mid={entry.mid} ({entry.value})
                    · {entry.decision}
                  </Button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function BinarySearchStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const bs = state.binarySearchState
  if (!bs) return null
  const modeMeta = getBinarySearchModeMeta(bs.mode)
  const rangeStr =
    bs.convention === "inclusive"
      ? `[${bs.low}, ${bs.high}]`
      : `[${bs.low}, ${bs.high})`

  return (
    <Card variant="framed">
      <CardContent style={{ padding: "0.75rem 0.9rem" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.6rem",
            fontSize: "0.8rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              flexWrap: "wrap",
            }}
          >
            <Badge tone="information">
              {modeMeta.shortLabel} ({bs.implementation})
            </Badge>
            <span style={{ color: "var(--text-secondary)" }}>
              range = <code>{rangeStr}</code> · target ={" "}
              <strong>{bs.target}</strong> · probes ={" "}
              <strong>{state.metrics.probes}</strong> · eliminated ={" "}
              <strong>{bs.eliminatedCount}</strong>
            </span>
          </div>
          {bs.mode === "all" && (
            <div
              style={{
                fontVariantNumeric: "tabular-nums",
                color: "var(--text-secondary)",
              }}
            >
              Phase 1 (first): <strong>{bs.firstPhaseResult ?? "…"}</strong> ·
              Phase 2 (last): <strong>{bs.lastPhaseResult ?? "…"}</strong>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
