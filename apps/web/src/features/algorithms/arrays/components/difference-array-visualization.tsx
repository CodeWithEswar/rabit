"use client"

import type {
  CoverageResult,
  DifferenceArrayVisualizationState,
  DifferenceComparisonMetrics,
  RangeUpdateHistoryEntry,
  UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, Card, InsetPanel, SelectField, Stack, Text } from "@rabit/ui"
import { useState } from "react"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { MatrixMemoryView } from "./matrix-memory-view"

export interface DifferenceArrayVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "difference-array" | "matrix-grid" | "array-memory"
  onSeekStep?: (stepIndex: number) => void
}

export function DifferenceBufferView({
  difference,
  representation,
  activeIndex,
  activeStartBoundary,
  activeCancelBoundary,
  activeDelta,
  showIndices = true,
  showSentinels = true,
  showBoundaryMarkers = true,
}: {
  difference: readonly (number | null)[]
  representation: "standard" | "padded"
  activeIndex: number | null
  activeStartBoundary: number | null
  activeCancelBoundary: number | null
  activeDelta: number | null
  showIndices?: boolean
  showSentinels?: boolean
  showBoundaryMarkers?: boolean
}) {
  const nLogical =
    representation === "padded" ? Math.max(0, difference.length - 1) : difference.length
  const deltaSign = activeDelta !== null ? (activeDelta >= 0 ? "+" : "") : ""

  return (
    <div style={{ display: "grid", gap: "0.45rem" }}>
      <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <span className="rabit-algo-kicker">
          Difference buffer D ({representation === "padded" ? `n + 1 = ${difference.length}` : `n = ${difference.length}`})
        </span>
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          {activeStartBoundary !== null && activeDelta !== null && (
            <Badge tone={activeDelta >= 0 ? "success" : "warning"}>
              Start L={activeStartBoundary}: {deltaSign}{activeDelta}
            </Badge>
          )}
          {activeCancelBoundary !== null && activeDelta !== null && (
            <Badge tone={-activeDelta >= 0 ? "success" : "warning"}>
              Cancel R+1={activeCancelBoundary}: {-activeDelta >= 0 ? "+" : ""}{-activeDelta}
            </Badge>
          )}
        </div>
      </div>

      <div className="rabit-prefix-cells-scroll">
        <div
          className="rabit-prefix-cells-row"
          role="list"
          aria-label="Difference buffer D"
        >
        {difference.map((val, idx) => {
          const isSentinel = representation === "padded" && idx === nLogical
          if (isSentinel && !showSentinels) return null
          const isStart = showBoundaryMarkers && activeStartBoundary === idx
          const isCancel = showBoundaryMarkers && activeCancelBoundary === idx
          const isActive = activeIndex === idx
          const uncomputed = val === null
          const boundaryTone = isStart
            ? "start"
            : isCancel
              ? "cancel"
              : undefined

          return (
            <div
              key={`diff-cell-${idx}`}
              role="listitem"
              aria-label={`D[${idx}] = ${uncomputed ? "uncomputed" : val}${isSentinel ? " sentinel" : ""}${isStart ? " start boundary" : isCancel ? " cancellation boundary" : ""}`}
              className="rabit-prefix-cell rabit-diff-cell"
              data-active={isActive ? "true" : undefined}
              data-sentinel={isSentinel ? "true" : undefined}
              data-uncomputed={uncomputed ? "true" : undefined}
              data-diff-boundary={boundaryTone}
            >
              {showIndices && (
                <span className="rabit-prefix-cell-idx">
                  {isSentinel ? `D[${idx}]*` : `D[${idx}]`}
                </span>
              )}
              <span className="rabit-prefix-cell-val">
                {uncomputed ? "—" : val}
              </span>
              <span className="rabit-matrix-cell-sub">
                {isStart && activeDelta !== null
                  ? `Start (${deltaSign}${activeDelta})`
                  : isCancel && activeDelta !== null
                    ? `Cancel (${-activeDelta >= 0 ? "+" : ""}${-activeDelta})`
                    : isSentinel
                      ? "Sentinel"
                      : "Diff"}
              </span>
            </div>
          )
        })}
        </div>
      </div>
    </div>
  )
}

export function BoundaryUpdateInspector({
  entries,
  closedSignalSum,
  closedSignalValid,
  representation,
}: {
  entries: readonly RangeUpdateHistoryEntry[]
  closedSignalSum: number | null
  closedSignalValid: boolean | null
  representation: "standard" | "padded"
}) {
  return (
    <InsetPanel data-testid="boundary-update-inspector">
      <Stack gap={8}>
        <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <span className="rabit-algo-kicker">Boundary update history ({entries.length})</span>
          {representation === "padded" && closedSignalSum !== null && (
            <Badge tone={closedSignalValid ? "success" : "danger"}>
              ΣD = {closedSignalSum} {closedSignalValid ? "(Closed signal valid)" : "(Unclosed)"}
            </Badge>
          )}
        </div>

        {entries.length === 0 ? (
          <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
            No range updates committed yet. Updates apply start (+v at L) and cancellation (-v at R+1) boundary writes.
          </Text>
        ) : (
          <div style={{ display: "grid", gap: "0.35rem", overflowX: "auto" }}>
            {entries.map((entry, idx) => (
              <div
                key={`${entry.updateId}-${entry.kind}-${idx}`}
                className="rabit-algo-row"
                style={{
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "0.45rem",
                  padding: "0.35rem 0.55rem",
                  borderRadius: "6px",
                  border: "1px solid var(--border-inner)",
                  background: "var(--surface)",
                  fontSize: "0.8rem",
                }}
              >
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                  <Badge tone={entry.status === "rejected" ? "danger" : entry.status === "noop" ? "note" : "information"}>
                    {entry.kind.toUpperCase()}
                  </Badge>
                  <span>
                    {entry.endpointConvention === "half-open"
                      ? `[${entry.left}, ${entry.right})`
                      : `[${entry.left}, ${entry.right}]`}{" "}
                    ({entry.delta >= 0 ? `+${entry.delta}` : entry.delta})
                  </span>
                </div>
                <span style={{ color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                  {entry.status === "rejected"
                    ? entry.reason
                    : entry.status === "noop"
                      ? "No-op (L = R)"
                      : entry.cancelIndex !== null
                        ? `D[${entry.startIndex}]: ${entry.startBefore}->${entry.startAfter} · D[${entry.cancelIndex}]: ${entry.cancelBefore}->${entry.cancelAfter} (${entry.affectedCount} affected, ${entry.boundaryWrites} writes)`
                        : `D[${entry.startIndex}]: ${entry.startBefore}->${entry.startAfter} (${entry.affectedCount} affected, ${entry.boundaryWrites} write)`}
                </span>
              </div>
            ))}
          </div>
        )}
      </Stack>
    </InsetPanel>
  )
}

export function IntervalCoverageView({
  coverageResult,
}: {
  coverageResult: CoverageResult
}) {
  const maxVal = Math.max(1, coverageResult.maximumOverlap ?? 1)
  return (
    <InsetPanel data-testid="interval-coverage-view">
      <Stack gap={8}>
        <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <span className="rabit-algo-kicker">Interval coverage histogram</span>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            <Badge tone="success">
              Max overlap:{" "}
              {coverageResult.maximumOverlap !== null
                ? coverageResult.maximumOverlap
                : "null (empty)"}
            </Badge>
            {coverageResult.maximizingIndices.length > 0 && (
              <Badge tone="information">
                Peak indices: [{coverageResult.maximizingIndices.join(", ")}]
              </Badge>
            )}
          </div>
        </div>

        {coverageResult.coverage.length === 0 ? (
          <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
            Empty coverage domain; maximum overlap is null.
          </Text>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${coverageResult.coverage.length}, minmax(38px, 1fr))`,
              gap: "0.35rem",
              alignItems: "end",
              minHeight: "96px",
              overflowX: "auto",
            }}
          >
            {coverageResult.coverage.map((count, idx) => {
              const isMax = count === coverageResult.maximumOverlap
              const heightPct = Math.max(12, Math.round((count / maxVal) * 100))
              return (
                <div
                  key={`cov-bar-${idx}`}
                  style={{
                    display: "grid",
                    gap: "0.2rem",
                    justifyItems: "center",
                    alignContent: "end",
                    height: "100%",
                  }}
                >
                  <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>{count}</span>
                  <div
                    style={{
                      width: "100%",
                      height: `${Math.round((heightPct / 100) * 58)}px`,
                      borderRadius: "4px 4px 0 0",
                      background: isMax
                        ? "var(--viz-state-done)"
                        : "var(--accent-primary)",
                      opacity: count === 0 ? 0.22 : 0.9,
                    }}
                  />
                  <span className="rabit-matrix-cell-sub">[{idx}]</span>
                </div>
              )
            })}
          </div>
        )}
      </Stack>
    </InsetPanel>
  )
}

function DifferenceComparisonBanner({
  comparison,
}: {
  comparison: DifferenceComparisonMetrics
}) {
  return (
    <InsetPanel data-testid="difference-direct-comparison-panel">
      <Stack gap={8}>
        <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <span className="rabit-algo-kicker">Direct vs Difference operation counts</span>
          <Badge tone={comparison.outputsMatch ? "success" : "danger"}>
            {comparison.outputsMatch
              ? "Identical final outputs verified"
              : "Output mismatch"}
          </Badge>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
          <Badge tone="warning">
            Direct reads: {comparison.directInputReads}
          </Badge>
          <Badge tone="warning">
            Direct writes: {comparison.directElementWrites}
          </Badge>
          <Badge tone="information">
            Diff build writes: {comparison.differenceConstructionWrites}
          </Badge>
          <Badge tone="information">
            Boundary writes: {comparison.differenceBoundaryWrites}
          </Badge>
          <Badge tone="information">
            Recon writes: {comparison.differenceReconstructionWrites}
          </Badge>
          <Badge tone="success">
            Total diff writes: {comparison.differenceTotalWrites}
          </Badge>
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function DifferenceArrayVisualization({
  state,
  rendererMode = "difference-array",
}: DifferenceArrayVisualizationProps) {
  const diff: DifferenceArrayVisualizationState | null = state.differenceArrayState
  const viewOptions = useResolvedVisualizationOptions("difference-array")
  const isReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

  if (!diff) {
    return (
      <InsetPanel data-testid="difference-array-visualization">
        <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
          Difference Array state unavailable for the current execution.
        </Text>
      </InsetPanel>
    )
  }

  const isMatrixMode =
    rendererMode === "matrix-grid" ||
    diff.mode === "matrix-construction" ||
    diff.mode === "matrix-update" ||
    diff.mode === "matrix-reconstruction"

  return (
    <Stack gap={12} data-testid="difference-array-visualization">
      {/* Header status & active formula */}
      <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          <Badge tone="information">{diff.mode}</Badge>
          {!isMatrixMode && (
            <Badge tone="note">
              {diff.representation === "padded" ? "Padded (n+1)" : "Standard (n)"} ·{" "}
              {diff.endpointConvention}
            </Badge>
          )}
          {diff.reusedSnapshot && <Badge tone="success">Snapshot reused</Badge>}
        </div>
        {diff.metrics.allocatedSlots > 0 && (
          <Badge tone="note">Allocated: {diff.metrics.allocatedSlots} slots</Badge>
        )}
      </div>

      {diff.currentOperation && viewOptions.showFormulas !== false && (
        <InsetPanel data-testid="difference-current-operation">
          <Stack gap={4}>
            <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <span className="rabit-algo-kicker">{diff.currentOperation.label}</span>
              {diff.phase === "update_rejected" && (
                <Badge tone="danger">Rejected (no mutation)</Badge>
              )}
            </div>
            {diff.currentOperation.formula && (
              <code style={{ fontSize: "0.84rem", overflowX: "auto" }}>
                {diff.currentOperation.formula}
              </code>
            )}
            <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
              {diff.currentOperation.detail}
            </Text>
          </Stack>
        </InsetPanel>
      )}

      {isMatrixMode ? (
        <MatrixMemoryView
          matrixInput={diff.matrixInput}
          matrixDifference={diff.matrixDifference}
          matrixOutput={diff.matrixOutput}
          matrixOutputIsCurrent={diff.matrixOutputIsCurrent}
          activeCoord={diff.activeMatrixCoord}
          activeRectangle={diff.activeRectangle}
          cornerMarkers={diff.activeCornerMarkers}
          reconstructOperand={diff.activeMatrixOperand}
          constructOperand={diff.activeMatrixConstructOperand}
          rowZeroSumsValid={diff.matrixRowZeroSumsValid}
          colZeroSumsValid={diff.matrixColZeroSumsValid}
          showCoordinates={viewOptions.showMatrixCoordinates !== false}
          showSentinels={viewOptions.showSentinelEntries !== false}
          showCornerMarkers={viewOptions.showBoundaryMarkers !== false}
          showSelectedRectangle={viewOptions.showSelectedRange !== false}
          showStaleIndicator={viewOptions.showStaleIndicator !== false}
        />
      ) : (
        <Stack gap={12}>
          {/* 1. Original array */}
          {viewOptions.showValues !== false && (
            <div style={{ display: "grid", gap: "0.4rem" }}>
              <span className="rabit-algo-kicker">
                Original array A (n = {diff.logicalLength}, capacity {diff.capacity})
              </span>
              {diff.original.length === 0 ? (
                <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                  Empty array []. Standard D=[], Padded D=[0].
                </Text>
              ) : (
                <div className="rabit-prefix-cells-scroll">
                  <div
                    className="rabit-prefix-cells-row"
                    role="list"
                    aria-label="Original array A"
                  >
                    {diff.original.map((val, idx) => {
                      const inRange =
                        viewOptions.showSelectedRange !== false &&
                        diff.activeRange !== null &&
                        idx >= diff.activeRange[0] &&
                        idx <= diff.activeRange[1]
                      const isRead = diff.activeReadIndices.includes(idx)
                      return (
                        <div
                          key={`orig-${idx}`}
                          role="listitem"
                          className="rabit-prefix-cell"
                          data-active={isRead ? "true" : undefined}
                          data-selected={inRange ? "true" : undefined}
                          style={
                            isReducedMotion
                              ? { transition: "none" }
                              : undefined
                          }
                        >
                          {viewOptions.showIndices !== false && (
                            <span className="rabit-prefix-cell-idx">A[{idx}]</span>
                          )}
                          <span className="rabit-prefix-cell-val">{val}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Difference buffer */}
          <DifferenceBufferView
            difference={diff.difference}
            representation={diff.representation}
            activeIndex={diff.activeIndex}
            activeStartBoundary={diff.activeStartBoundary}
            activeCancelBoundary={diff.activeCancelBoundary}
            activeDelta={diff.activeDelta}
            showIndices={viewOptions.showIndices !== false}
            showSentinels={viewOptions.showSentinelEntries !== false}
            showBoundaryMarkers={viewOptions.showBoundaryMarkers !== false}
          />

          {/* 3. Reconstructed output */}
          <div style={{ display: "grid", gap: "0.4rem" }}>
            <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <span className="rabit-algo-kicker">
                Reconstructed output A&apos;
                {diff.phase === "reconstructing_output"
                  ? ` (running sum = ${diff.runningSum})`
                  : ""}
              </span>
              {viewOptions.showStaleIndicator !== false && (
                <Badge tone={diff.outputIsCurrent ? "success" : "warning"}>
                  {diff.outputIsCurrent
                    ? "Materialized output current"
                    : "Stale output — reconstruction deferred"}
                </Badge>
              )}
            </div>
            {diff.output.length === 0 ? (
              <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                Output: []
              </Text>
            ) : (
              <div className="rabit-prefix-cells-scroll">
                <div
                  className="rabit-prefix-cells-row"
                  role="list"
                  aria-label="Reconstructed output A prime"
                >
                  {diff.output.map((val, idx) => {
                    const isActiveOut =
                      diff.phase === "reconstructing_output" && diff.activeIndex === idx
                    const uncomputed = val === null
                    const changed =
                      diff.outputIsCurrent &&
                      val !== null &&
                      val !== diff.original[idx]
                    return (
                      <div
                        key={`out-${idx}`}
                        role="listitem"
                        className="rabit-prefix-cell"
                        data-active={isActiveOut ? "true" : undefined}
                        data-done={changed ? "true" : undefined}
                        data-uncomputed={uncomputed ? "true" : undefined}
                        data-stale={!diff.outputIsCurrent ? "true" : undefined}
                      >
                        {viewOptions.showIndices !== false && (
                          <span className="rabit-prefix-cell-idx">Out[{idx}]</span>
                        )}
                        <span className="rabit-prefix-cell-val">
                          {uncomputed ? "—" : val}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 4. Boundary update history & Coverage & Direct comparison */}
          <BoundaryUpdateInspector
            entries={diff.updateHistory.entries}
            closedSignalSum={diff.closedSignalSum}
            closedSignalValid={diff.closedSignalValid}
            representation={diff.representation}
          />

          {diff.coverageResult && (
            <IntervalCoverageView coverageResult={diff.coverageResult} />
          )}

          {diff.comparison && (
            <DifferenceComparisonBanner comparison={diff.comparison} />
          )}
        </Stack>
      )}
    </Stack>
  )
}

export function DifferenceArrayStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const diff = state.differenceArrayState
  if (!diff) return null
  return (
    <div
      className="rabit-algo-row"
      style={{ flexWrap: "wrap", gap: "0.45rem" }}
      data-testid="difference-status-panel"
    >
      <Badge tone="note">Input reads: {diff.metrics.inputReads}</Badge>
      <Badge tone="note">Diff reads: {diff.metrics.differenceReads}</Badge>
      <Badge tone="note">Diff writes: {diff.metrics.differenceWrites}</Badge>
      <Badge tone="information">Boundary writes: {diff.metrics.boundaryWrites}</Badge>
      <Badge tone="note">Output writes: {diff.metrics.outputWrites}</Badge>
      <Badge tone="note">Affected elements: {diff.metrics.affectedElements}</Badge>
    </div>
  )
}

export function DifferenceArrayExplanation({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const diff = state.differenceArrayState
  if (!diff) return null
  return (
    <Card data-testid="difference-explanation-card">
      <Stack gap={8}>
        <span className="rabit-algo-kicker">Difference Array Mechanics</span>
        <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Recording an additive update over inclusive [L, R] modifies only the start boundary D[L] += v and cancellation boundary D[R+1] -= v in Θ(1) time. Reconstructing recovers A&apos;[i] = Σ D[0..i] in Θ(n).
        </Text>
      </Stack>
    </Card>
  )
}

export function DifferenceArrayComplexityExplorer() {
  return (
    <Card data-testid="difference-complexity-card">
      <Stack gap={8}>
        <span className="rabit-algo-kicker">Complexity Breakdown</span>
        <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
          1D construction: Θ(n) · Single range update: Θ(1) · Batch of q updates + final reconstruction: Θ(n + q) vs Θ(n + Σkᵢ) direct updates · 2D rectangle update: Θ(1) across 4 corners, Θ(mn) construction &amp; reconstruction.
        </Text>
      </Stack>
    </Card>
  )
}

export function DifferenceArrayChallenge() {
  const [selected, setSelected] = useState("")
  const [checked, setChecked] = useState(false)
  const isCorrect = selected === "b"
  return (
    <Card data-testid="difference-challenge-card">
      <Stack gap={8}>
        <span className="rabit-algo-kicker">Quick Check</span>
        <Text variant="small" style={{ margin: 0 }}>
          Starting from padded D = [2, 2, 2, 2, -8] for A = [2, 4, 6, 8], which two entries change when applying [1, 2] +5?
        </Text>
        <SelectField
          label="Answer"
          aria-label="Difference array quick check answer"
          value={selected}
          onValueChange={(v) => {
            setSelected(v)
            setChecked(true)
          }}
          options={[
            { value: "a", label: "D[1] += 5 and D[2] -= 5" },
            { value: "b", label: "D[1] += 5 and D[3] -= 5" },
            { value: "c", label: "D[0] += 5 and D[3] -= 5" },
          ]}
        />
        {checked && (
          <Badge tone={isCorrect ? "success" : "danger"}>
            {isCorrect
              ? "Correct — inclusive [1, 2] starts at D[1] and cancels at R+1 = 3."
              : "Not quite — cancellation happens at D[R + 1] = D[3], not D[R]."}
          </Badge>
        )}
      </Stack>
    </Card>
  )
}
