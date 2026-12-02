"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { getLinearSearchModeMeta } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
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
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

export function LinearSearchVisualization({
  state,
  rendererMode = "cells",
  onSeekStep,
}: {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "bars"
  onSeekStep?: (stepIndex: number) => void
}) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const { showIndices, showComparison, autoScroll } =
    useResolvedVisualizationOptions("linear-search")

  const search = state.searchState
  if (!search) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Linear Search to inspect sequential traversal, live comparisons, and
        search outcomes.
      </p>
    )
  }

  const modeMeta = getLinearSearchModeMeta(search.mode)
  const items = state.slots.length > 0 ? state.slots : state.items
  const currentValue =
    search.currentIndex !== null && items[search.currentIndex]
      ? (items[search.currentIndex]?.value ?? null)
      : null

  const resolvedIndex =
    search.result?.mode === "all"
      ? (search.result.indices[0] ?? null)
      : search.result?.found
        ? search.result.index
        : search.latestMatchIndex

  const outcome = state.lastComparisonOutcome
  const latestEntry =
    search.history.length > 0
      ? search.history[search.history.length - 1]
      : undefined
  const resultLabel =
    search.status === "found"
      ? search.mode === "all"
        ? `Found ${search.matchingIndices.length} match${search.matchingIndices.length === 1 ? "" : "es"}`
        : search.mode === "last"
          ? `Final match at index [${resolvedIndex ?? "—"}]`
          : `Found at index [${resolvedIndex ?? "—"}]`
      : search.status === "not-found"
        ? "Not found (-1)"
        : "Scanning sequentially…"

  const resultTone =
    search.status === "found"
      ? "success"
      : search.status === "not-found"
        ? "warning"
        : "note"

  return (
    <div
      className="rabit-sort-pipeline"
      data-testid="linear-search-visualization"
    >
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Linear Search visualization"
      >
        <div className="rabit-sort-stage-heading">
          <h3>{modeMeta.label}</h3>
          <div className="rabit-bs-stage-actions">
            <span>
              Target:{" "}
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {search.target}
              </strong>{" "}
              · {search.visitedIndices.length} / {items.length} checked
            </span>
            {!insideCanvasToolbar && (
              <VisualizationViewOptions algorithmId="linear-search" />
            )}
          </div>
        </div>

        {/* Non-color accessible semantic state legend */}
        <div className="rabit-search-legend" aria-label="Cell state legend">
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="unvisited"
              aria-hidden="true"
            />
            <span>Unvisited</span>
          </span>
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="current"
              aria-hidden="true"
            />
            <span>Checking (check)</span>
          </span>
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="rejected"
              aria-hidden="true"
            />
            <span>Rejected (miss)</span>
          </span>
          <span className="rabit-search-legend-item">
            <span
              className="rabit-search-swatch"
              data-kind="match"
              aria-hidden="true"
            />
            <span>Match ({search.mode === "last" ? "latest" : "match"})</span>
          </span>
        </div>

        {rendererMode === "bars" ? (
          <ArrayBarRenderer
            state={state}
            showIndices={showIndices}
            showComparison={showComparison}
          />
        ) : (
          <ArrayCellRenderer
            state={state}
            showIndices={showIndices}
            showComparison={showComparison}
            autoScroll={autoScroll}
          />
        )}

        {/* Comparison Inspector & Result Summary */}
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
                <span className="rabit-algo-kicker">Comparison inspector</span>
                {outcome?.mode === "search" && (
                  <Badge tone={outcome.searchMatched ? "success" : "warning"}>
                    {outcome.searchMatched ? "True" : "False"}
                  </Badge>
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
                {outcome?.mode === "search"
                  ? `a[${outcome.leftIndex}] == target -> ${outcome.leftValue} == ${search.target} (${outcome.searchMatched ? "match" : "miss"})`
                  : search.currentIndex !== null && currentValue !== null
                    ? `Inspecting i = ${search.currentIndex} (value ${currentValue}) vs target ${search.target}`
                    : latestEntry
                      ? `Last check: a[${latestEntry.index}] == ${search.target} -> ${latestEntry.value} == ${search.target} (${latestEntry.matched ? "match" : "miss"})`
                      : items.length === 0
                        ? "Empty array [] -> immediate return -1"
                        : `Ready to compare a[0..] against target ${search.target}`}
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
                <span className="rabit-algo-kicker">Search result</span>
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
                    Return:{" "}
                  </span>
                  <strong>
                    {search.mode === "all"
                      ? `[${search.matchingIndices.join(", ")}]`
                      : resolvedIndex !== null
                        ? `${resolvedIndex} (pos ${resolvedIndex + 1})`
                        : search.status === "not-found"
                          ? "-1"
                          : "—"}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Comparisons:{" "}
                  </span>
                  <strong>{state.metrics.comparisons}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Visited:{" "}
                  </span>
                  <strong>{state.metrics.visitedElements}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {search.mode === "last" ? "Latest match: " : "Matches: "}
                  </span>
                  <strong>
                    {search.mode === "last"
                      ? search.latestMatchIndex !== null
                        ? `[${search.latestMatchIndex}]`
                        : "none"
                      : state.metrics.matchesFound}
                  </strong>
                </div>
              </div>
            </Stack>
          </InsetPanel>
        </div>
      </section>

      {search.history.length > 0 && (
        <Card variant="framed">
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
              <span className="rabit-algo-kicker">Traversal history</span>
              <span
                style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}
              >
                Click any visited index to seek trace
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              {search.history.map((entry) => (
                <Button
                  key={`${entry.index}-${entry.stepIndex}`}
                  size="sm"
                  variant={entry.matched ? "primary" : "outline"}
                  onClick={() => onSeekStep?.(entry.stepIndex)}
                >
                  [{entry.index}]={entry.value} {entry.matched ? "==" : "!="}{" "}
                  {search.target}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function LinearSearchStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const search = state.searchState
  if (!search) return null
  const modeMeta = getLinearSearchModeMeta(search.mode)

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
            <Badge tone="information">{modeMeta.label}</Badge>
            <span style={{ color: "var(--text-secondary)" }}>
              target = <strong>{search.target}</strong> · i ={" "}
              <strong>{search.currentIndex ?? "done"}</strong> · earlyExit ={" "}
              <strong>{state.metrics.earlyExit ? "yes" : "no"}</strong>
            </span>
          </div>
          <div
            style={{
              fontVariantNumeric: "tabular-nums",
              color: "var(--text-secondary)",
            }}
          >
            Matches:{" "}
            <strong>
              {search.matchingIndices.length > 0
                ? `[${search.matchingIndices.join(", ")}]`
                : "none yet"}
            </strong>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
