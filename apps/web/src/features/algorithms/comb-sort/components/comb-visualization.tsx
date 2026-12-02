"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { Badge, Card, CardContent, Stack } from "@rabit/ui"
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"
import { ArrayCellRenderer } from "../../components/renderers/array-cell-renderer"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { CombComparisonBridge, CombGapRuler } from "./comparison-bridge"
import { CombConvergenceInspector } from "./convergence-inspector"
import { CombGapIndicator } from "./gap-indicator"
import { CombPassHistoryPanel } from "./gap-pass-history"
import { CombGapSequenceTimeline } from "./gap-sequence"
import { ShrinkFactorSelector } from "./shrink-factor-selector"

export type CombCanvasMode = "full" | "bridge" | "gaps-only"

export function CombSortVisualization({
  state,
  mode = "full",
  onChangeShrinkFactor,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  mode?: CombCanvasMode
  onChangeShrinkFactor?: (factor: number) => void
  onSeekStep?: (stepIndex: number) => void
}) {
  const viewOptions = useResolvedVisualizationOptions("comb-sort")
  const comb = state.combState
  if (!comb) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Comb Sort to trace dynamic gap reductions, comparison bridges, and
        gap-1 convergence.
      </p>
    )
  }

  return (
    <div className="rabit-sort-pipeline">
      {mode !== "gaps-only" && (
        <ShrinkFactorSelector
          shrinkFactor={comb.shrinkFactor}
          onSelectShrinkFactor={onChangeShrinkFactor}
        />
      )}

      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Comb Sort visualization"
      >
        <div className="rabit-sort-stage-heading">
          <h3>{mode === "gaps-only" ? "Gap passes" : "Gap and comparison"}</h3>
          <span>
            {comb.completedPasses}{" "}
            {comb.completedPasses === 1 ? "pass" : "passes"} complete
          </span>
        </div>
        <CombGapIndicator combState={comb} />
        <CombGapSequenceTimeline
          elementCount={state.items.length}
          combState={comb}
          onSeekStep={onSeekStep}
        />

        {mode === "full" && (
          <ArrayBarRenderer
            state={state}
            showComparison={false}
            showIndices={viewOptions.showIndices}
          />
        )}
        {mode !== "gaps-only" && (
          <ArrayCellRenderer
            state={state}
            compact
            showIndices={viewOptions.showIndices}
            autoScroll={viewOptions.autoScroll}
            renderBeforeTrack={(geometry) => (
              <CombComparisonBridge {...geometry} combState={comb} />
            )}
            renderAfterTrack={(geometry) => (
              <CombGapRuler {...geometry} combState={comb} />
            )}
          />
        )}
      </section>

      <CombConvergenceInspector combState={comb} />

      <CombPassHistoryPanel combState={comb} onSeekStep={onSeekStep} />
    </div>
  )
}

export function CombStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const comb = state.combState
  if (!comb) return null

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
            <span className="rabit-algo-kicker">
              Comb gap convergence monitor
            </span>
            <Badge
              tone={comb.phase === "completed" ? "success" : "information"}
            >
              {comb.phase === "completed"
                ? `Converged at gap 1 (${comb.completedGapOnePasses} gap-1 passes)`
                : `gap = ${comb.gap} · k = ${comb.shrinkFactor}`}
            </Badge>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Reductions:</span>
              <strong>{comb.gapReductions}</strong>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Gap &gt; 1 swaps:</span>
              <strong>{comb.nonAdjacentSwaps}</strong>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Adj swaps:</span>
              <strong>{comb.adjacentSwaps}</strong>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.28rem" }}>
              <span>Total dist:</span>
              <strong>{comb.totalSwapDistance}</strong>
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function CombMemoryRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const comb = state.combState
  if (!comb) return null

  return (
    <Stack gap={12}>
      <div className="rabit-var-grid">
        <div className="rabit-var-chip">
          <strong>Gap &amp; shrink factor</strong>
          <span>
            gap = {comb.gap} (prev {comb.previousGap ?? "—"}) · k ={" "}
            {comb.shrinkFactor}
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Active comparison pair</strong>
          <span>
            {comb.i !== null && comb.j !== null
              ? `i = ${comb.i}, j = ${comb.j} (dist ${comb.j - comb.i})`
              : "idle"}
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Executed gaps</strong>
          <span>[{comb.executedGaps.join(", ")}]</span>
        </div>
        <div className="rabit-var-chip">
          <strong>Kernel auxiliary space</strong>
          <span>O(1) scalars + swap ref</span>
        </div>
      </div>

      <CombPassHistoryPanel combState={comb} />
    </Stack>
  )
}
