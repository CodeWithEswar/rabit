"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { Badge, Card, CardContent, Stack } from "@rabit/ui"
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"
import { ArrayCellRenderer } from "../../components/renderers/array-cell-renderer"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { BidirectionalTraversalLane } from "./bidirectional-traversal"
import { DirectionIndicator } from "./direction-indicator"
import { DualBoundaryOverlay } from "./dual-boundary-overlay"
import { EarlyExitInspector } from "./early-exit-inspector"
import { SweepHistoryPanel, SweepMatrixPanel } from "./sweep-history"

export type CocktailCanvasMode = "full" | "traversal" | "matrix" | "sweeps-only"

export function CocktailSortVisualization({
  state,
  mode = "full",
  onSeekStep,
}: {
  state: UniversalVisualizationState
  mode?: CocktailCanvasMode
  onSeekStep?: (stepIndex: number) => void
}) {
  const viewOptions = useResolvedVisualizationOptions("cocktail-shaker-sort")
  const cocktail = state.cocktailState
  if (!cocktail) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Cocktail Shaker Sort to trace alternating forward and backward
        sweeps across shrinking bounds.
      </p>
    )
  }

  return (
    <div className="rabit-sort-pipeline">
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Cocktail Shaker Sort visualization"
      >
        <div className="rabit-sort-stage-heading">
          <h3>Sweep direction and bounds</h3>
        </div>
        <DirectionIndicator cocktailState={cocktail} />

        <DualBoundaryOverlay
          elementCount={state.items.length}
          cocktailState={cocktail}
        />

        {mode !== "matrix" && mode !== "sweeps-only" && (
          <>
            <ArrayBarRenderer
              state={state}
              showComparison={false}
              showIndices={viewOptions.showIndices}
            />
            <ArrayCellRenderer
              state={state}
              compact
              showIndices={viewOptions.showIndices}
              autoScroll={viewOptions.autoScroll}
              renderAfterTrack={(geometry) => (
                <BidirectionalTraversalLane
                  {...geometry}
                  cocktailState={cocktail}
                />
              )}
            />
          </>
        )}
      </section>

      <EarlyExitInspector cocktailState={cocktail} />

      {mode === "matrix" ? (
        <SweepMatrixPanel cocktailState={cocktail} onSeekStep={onSeekStep} />
      ) : mode === "sweeps-only" ? (
        <>
          <SweepHistoryPanel cocktailState={cocktail} onSeekStep={onSeekStep} />
          <SweepMatrixPanel cocktailState={cocktail} onSeekStep={onSeekStep} />
        </>
      ) : (
        <SweepHistoryPanel cocktailState={cocktail} onSeekStep={onSeekStep} />
      )}
    </div>
  )
}

export function CocktailStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const cocktail = state.cocktailState
  if (!cocktail) return null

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
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            <span className="rabit-algo-kicker">Bidirectional status</span>
            <Badge
              tone={
                cocktail.phase === "completed"
                  ? "success"
                  : cocktail.direction === "backward"
                    ? "warning"
                    : "information"
              }
            >
              {cocktail.phase === "completed"
                ? `Done (${cocktail.terminationReason ?? "sorted"})`
                : `${cocktail.direction === "backward" ? "Backward ←" : "Forward →"} · [${cocktail.left}..${cocktail.right}]`}
            </Badge>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Fwd:</span>
              <strong>{cocktail.completedForwardSweeps}</strong>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Bwd:</span>
              <strong>{cocktail.completedBackwardSweeps}</strong>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Reversals:</span>
              <strong>{cocktail.directionReversals}</strong>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Bounds moved:</span>
              <strong>{cocktail.boundaryMovements}</strong>
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function CocktailMemoryRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const cocktail = state.cocktailState
  if (!cocktail) return null

  return (
    <Stack gap={12}>
      <div className="rabit-var-grid">
        <div className="rabit-var-chip">
          <strong>Inclusive bounds [left, right]</strong>
          <span>
            [{cocktail.left}, {cocktail.right}] (len{" "}
            {cocktail.phase === "completed"
              ? 0
              : Math.max(0, cocktail.right - cocktail.left + 1)}
            )
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Direction &amp; pointer i</strong>
          <span>
            {cocktail.direction ?? "idle"} · i = {cocktail.activeI ?? "—"}
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Settled prefix / suffix</strong>
          <span>
            [0..{cocktail.left - 1}] / [{cocktail.right + 1}..
            {state.items.length - 1}]
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Kernel auxiliary space</strong>
          <span>O(1) scalars + swap temp</span>
        </div>
      </div>

      <SweepHistoryPanel cocktailState={cocktail} />
    </Stack>
  )
}
