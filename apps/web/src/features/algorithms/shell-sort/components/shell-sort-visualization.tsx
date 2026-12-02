"use client"

import {
  normalizeGapStrategy,
  type GapSequenceStrategy,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, Card, CardContent, InlineMessage, Stack } from "@rabit/ui"
import { useState } from "react"
import { ArrayCellRenderer } from "../../components/renderers/array-cell-renderer"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { GapConnectionOverlay } from "./gap-connection-overlay"
import { GapGroupInspector } from "./gap-group-inspector"
import { GapPassHistoryPanel } from "./gap-pass-history"
import { GapSequenceSelector } from "./gap-sequence-selector"
import { GapSequenceTimeline } from "./gap-sequence-timeline"
import { InterleavedSubarraysPanel } from "./interleaved-subarrays"

export type ShellCanvasMode = "full" | "connections" | "groups"

export function ShellSortVisualization({
  state,
  mode = "full",
  selectedVariant,
  customGaps,
  onSelectStrategy,
  onApplyCustomGaps,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  mode?: ShellCanvasMode
  selectedVariant?: string
  customGaps?: readonly number[]
  onSelectStrategy?: (strategy: GapSequenceStrategy, gaps?: number[]) => void
  onApplyCustomGaps?: (gaps: number[]) => void
  onSeekStep?: (stepIndex: number) => void
}) {
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null)
  const viewOptions = useResolvedVisualizationOptions("shell-sort")
  const shellState = state.shellState

  if (!shellState) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Shell Sort to inspect diminishing gap passes and interleaved
        remainder groups.
      </p>
    )
  }

  const effectiveStrategy = normalizeGapStrategy(
    selectedVariant ?? shellState.strategy,
  )

  return (
    <div className="rabit-sort-pipeline">
      {mode !== "groups" && (
        <GapSequenceSelector
          shellState={shellState}
          arrayLength={state.items.length}
          selectedVariant={effectiveStrategy}
          customGaps={customGaps}
          onSelectStrategy={onSelectStrategy}
          onApplyCustomGaps={onApplyCustomGaps}
        />
      )}

      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Shell Sort visualization"
      >
        <div className="rabit-sort-stage-heading">
          <h3>
            {mode === "groups" ? "Gap passes" : "Gap-stride visualization"}
          </h3>
          <span>
            {shellState.completedGapPasses}/{shellState.totalGapPasses} passes
            complete
          </span>
        </div>
        <GapSequenceTimeline shellState={shellState} onSeekStep={onSeekStep} />

        <div className="rabit-sort-stage-facts">
          <Badge
            tone={shellState.phase === "completed" ? "success" : "information"}
          >
            <span className="rabit-sort-phase-label">
              {shellState.phase.replaceAll("-", " ")}
            </span>
          </Badge>
          <span className="rabit-algo-meta-chip">
            h = <strong>{shellState.currentGap ?? "—"}</strong>
          </span>
          <span className="rabit-algo-meta-chip">
            i = <strong>{shellState.outerI ?? "—"}</strong>
          </span>
          <span className="rabit-algo-meta-chip">
            j = <strong>{shellState.scanJ ?? "—"}</strong>
          </span>
          <span className="rabit-algo-meta-chip">
            Group:{" "}
            <strong>
              {shellState.activeGroup !== null
                ? `G${shellState.activeGroup}`
                : "—"}
            </strong>
          </span>
          <span className="rabit-algo-meta-chip">
            Pass shifts: <strong>{shellState.currentGapShifts}</strong>
          </span>
          <span className="rabit-algo-meta-chip">
            Total distance: <strong>{shellState.totalShiftDistance}</strong>
          </span>
        </div>

        {shellState.shiftFrom !== null && shellState.shiftTo !== null && (
          <InlineMessage variant="information" role="status">
            Shift [{shellState.shiftFrom}] → [{shellState.shiftTo}] by{" "}
            <strong>h = {shellState.currentGap}</strong>. The hole moves to [
            {shellState.shiftFrom}].
          </InlineMessage>
        )}

        {mode !== "groups" && (
          <ArrayCellRenderer
            state={state}
            compact
            showIndices={viewOptions.showIndices}
            autoScroll={viewOptions.autoScroll}
            renderBeforeTrack={(geometry) => (
              <GapConnectionOverlay {...geometry} shellState={shellState} />
            )}
          />
        )}
      </section>

      <InterleavedSubarraysPanel
        shellState={shellState}
        slots={state.slots}
        heldKey={shellState.heldKey ?? state.heldKey}
        holeIndex={shellState.holeIndex ?? state.holeIndex}
        selectedGroup={selectedGroup}
        onSelectGroup={setSelectedGroup}
      />

      <GapGroupInspector
        shellState={shellState}
        slots={state.slots}
        heldKey={shellState.heldKey ?? state.heldKey}
        holeIndex={shellState.holeIndex ?? state.holeIndex}
        selectedGroup={selectedGroup}
      />

      {mode === "full" && (
        <GapPassHistoryPanel shellState={shellState} onSeekStep={onSeekStep} />
      )}
    </div>
  )
}

export function ShellStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const shell = state.shellState
  if (!shell) return null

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
              Shell gap invariant monitor
            </span>
            <Badge tone={shell.gapSortedVerified ? "success" : "information"}>
              {shell.phase === "completed"
                ? "Globally sorted (1-sorted)"
                : shell.currentGap !== null
                  ? `Active gap h = ${shell.currentGap}`
                  : "Initialized"}
            </Badge>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.3rem" }}>
              <span>Schedule:</span>
              <code>[{shell.gapSequence.join(", ")}]</code>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.3rem" }}>
              <span>Passes done:</span>
              <strong>
                {shell.completedGapPasses}/{shell.totalGapPasses}
              </strong>
            </span>
            <span className="rabit-algo-meta-chip" style={{ gap: "0.3rem" }}>
              <span>Swaps:</span>
              <strong>0</strong>
              <span>(shifts only)</span>
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function ShellMemoryRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const shell = state.shellState
  if (!shell) return null

  return (
    <Stack gap={12}>
      <div className="rabit-var-grid">
        <div className="rabit-var-chip">
          <strong>Held key register</strong>
          <span>
            {state.heldKey
              ? `${state.heldKey.value} (orig #${state.heldKey.initialIndex})`
              : "null"}
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Logical hole index</strong>
          <span>
            {state.holeIndex !== null ? `[${state.holeIndex}]` : "closed"}
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Active pointers</strong>
          <span>
            i = {shell.outerI ?? "—"} · j = {shell.scanJ ?? "—"} · gap ={" "}
            {shell.currentGap ?? "—"}
          </span>
        </div>
        <div className="rabit-var-chip">
          <strong>Auxiliary space</strong>
          <span>Θ(1) · in-place</span>
        </div>
      </div>

      <InterleavedSubarraysPanel
        shellState={shell}
        slots={state.slots}
        heldKey={state.heldKey}
        holeIndex={state.holeIndex}
        selectedGroup={null}
      />
    </Stack>
  )
}
