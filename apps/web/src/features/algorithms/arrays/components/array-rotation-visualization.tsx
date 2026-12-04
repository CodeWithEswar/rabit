"use client"

import {
  ARRAY_ROTATION_LEARNING,
  ARRAY_ROTATION_SCENARIO_PRESETS,
  computeRotationCostEstimate,
  computeRotationCycles,
  normalizeRotationDirection,
  normalizeRotationStrategy,
  slotsToNullableItems,
  type ArrayRotationVisualizationState,
  type RotationDirection,
  type RotationStrategy,
  type SimulatedElementSize,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useState } from "react"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import {
  ArrayCostExplorer,
  arraySizeOptions,
} from "./array-cost-explorer"
import { ArrayMemoryControls } from "./array-memory-controls"
import { ArrayMemoryView } from "./array-memory-view"
import { CircularArrayView } from "./circular-array-view"

function formatRotationStatusBadge(
  rot: ArrayRotationVisualizationState,
): { label: string; tone: "information" | "success" | "warning" } {
  if (rot.result?.status === "no-op") {
    return {
      label: `No-op (${rot.result.noOpReason})`,
      tone: "information",
    }
  }
  if (rot.result) {
    return {
      label: `Rotated · [${rot.result.rotatedArray.join(", ")}]`,
      tone: "success",
    }
  }
  return {
    label: rot.phase.replaceAll("_", " "),
    tone: "information",
  }
}

export function RotationGcdInspector({
  rot,
}: {
  rot: ArrayRotationVisualizationState
}) {
  const gcdState = rot.gcdState

  return (
    <InsetPanel data-testid="rotation-gcd-inspector">
      <Stack gap={8}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <span className="rabit-algo-kicker">
            Euclidean GCD &amp; cycle decomposition
          </span>
          <Badge tone={gcdState?.completed ? "success" : "information"}>
            {gcdState
              ? gcdState.completed
                ? `GCD(${gcdState.initialA}, ${gcdState.initialB}) = ${gcdState.result}`
                : `a = ${gcdState.currentA}, b = ${gcdState.currentB}`
              : `Pending GCD(${rot.logicalLength}, ${rot.effectiveLeftDistance})`}
          </Badge>
        </div>

        <div className="rabit-gcd-steps">
          {!gcdState || gcdState.steps.length === 0 ? (
            <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
              Awaiting first Euclidean remainder step…
            </Text>
          ) : (
            gcdState.steps.map((s) => (
              <div key={`gcd-step-${s.step}`} className="rabit-gcd-step-row">
                <code>
                  {s.dividend} = {s.quotient} × {s.divisor} + {s.remainder}
                </code>
                <span style={{ color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                  rem = {s.remainder}
                </span>
              </div>
            ))
          )}
        </div>

        {gcdState?.completed && gcdState.result !== null && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            <Badge tone="note">Cycles: {gcdState.result}</Badge>
            <Badge tone="note">
              Elements per cycle: {Math.floor(rot.logicalLength / Math.max(1, gcdState.result))}
            </Badge>
            <Badge tone="note">
              Completed cycles: {rot.completedCycles.length} / {gcdState.result}
            </Badge>
          </div>
        )}
      </Stack>
    </InsetPanel>
  )
}

export function RotationReversalPhasesInspector({
  rot,
  onSeekStep,
}: {
  rot: ArrayRotationVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  if (rot.strategy !== "reversal") return null

  const planned =
    rot.direction === "left"
      ? [
          {
            num: 1,
            title: "Reverse first segment",
            range: `[0..${Math.max(0, rot.normalizedDistance - 1)}]`,
          },
          {
            num: 2,
            title: "Reverse remaining segment",
            range: `[${rot.normalizedDistance}..${Math.max(0, rot.logicalLength - 1)}]`,
          },
          {
            num: 3,
            title: "Reverse entire array",
            range: `[0..${Math.max(0, rot.logicalLength - 1)}]`,
          },
        ]
      : [
          {
            num: 1,
            title: "Reverse entire array",
            range: `[0..${Math.max(0, rot.logicalLength - 1)}]`,
          },
          {
            num: 2,
            title: "Reverse first segment",
            range: `[0..${Math.max(0, rot.normalizedDistance - 1)}]`,
          },
          {
            num: 3,
            title: "Reverse remaining segment",
            range: `[${rot.normalizedDistance}..${Math.max(0, rot.logicalLength - 1)}]`,
          },
        ]

  return (
    <InsetPanel data-testid="rotation-reversal-phases">
      <Stack gap={8}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <span className="rabit-algo-kicker">Three-reversal phases</span>
          <Badge tone="note">
            Phase{" "}
            {rot.activeReversalPhaseIndex !== null
              ? `${rot.activeReversalPhaseIndex + 1} / 3`
              : "0 / 3"}
          </Badge>
        </div>

        <div className="rabit-rotation-phases-grid">
          {planned.map((spec) => {
            const recorded = rot.reversalPhases.find(
              (p) => p.phaseNumber === spec.num,
            )
            const isActive = rot.activeReversalPhaseIndex === spec.num - 1
            return (
              <div
                key={`rot-phase-${spec.num}`}
                className="rabit-rotation-phase-card"
                data-active={isActive ? "true" : undefined}
                data-completed={recorded?.completed ? "true" : undefined}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.4rem",
                  }}
                >
                  <strong>
                    0{spec.num} · {spec.title}
                  </strong>
                  <Badge
                    tone={
                      recorded?.completed
                        ? "success"
                        : isActive
                          ? "warning"
                          : "note"
                    }
                  >
                    reverse {spec.range}
                  </Badge>
                </div>
                {recorded && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "0.74rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <span>
                      Swaps: {recorded.swaps} · Reads: {recorded.reads} · Writes:{" "}
                      {recorded.writes}
                    </span>
                    {onSeekStep && (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => onSeekStep(recorded.startEventIndex)}
                      >
                        Seek phase
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function RotationOperationInspector({
  state,
  rot,
}: {
  state: UniversalVisualizationState
  rot: ArrayRotationVisualizationState
}) {
  const [copied, setCopied] = useState(false)
  const op = rot.lastOperationDetails
  const badge = formatRotationStatusBadge(rot)

  return (
    <InsetPanel data-testid="rotation-operation-inspector">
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
          <span className="rabit-algo-kicker">Current operation</span>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.65rem",
            flexWrap: "wrap",
          }}
        >
          <strong>{op?.label ?? "Initialized"}</strong>
          {op?.formula && (
            <code
              style={{
                padding: "0.18rem 0.5rem",
                borderRadius: "6px",
                background: "var(--surface-recessed)",
                border: "1px solid var(--border-inner)",
                fontSize: "0.84rem",
              }}
            >
              {op.formula}
            </code>
          )}
        </div>

        <Text
          as="p"
          variant="small"
          style={{ margin: 0, color: "var(--text-secondary)" }}
        >
          {op?.detail ?? "Ready to run array rotation."}
        </Text>

        {rot.result && (
          <div
            data-testid="rotation-result-summary"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.45rem",
              alignItems: "center",
            }}
          >
            <Badge tone="note">Req: {rot.requestedDistance}</Badge>
            <Badge tone="note">Norm k: {rot.normalizedDistance}</Badge>
            <Badge tone="note">Eff left d: {rot.effectiveLeftDistance}</Badge>
            <Badge tone="note">
              Mutates input: {rot.result.mutatesInput ? "Yes" : "No"}
            </Badge>
            <Badge tone="note">Reads: {state.metrics.reads}</Badge>
            <Badge tone="note">
              {rot.strategy === "auxiliary-buffer"
                ? `Output writes: ${state.metrics.outputWrites}`
                : `Writes: ${state.metrics.writes}`}
            </Badge>
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                void navigator.clipboard?.writeText(
                  JSON.stringify(rot.result!.rotatedArray),
                )
                setCopied(true)
                window.setTimeout(() => setCopied(false), 1500)
              }}
            >
              {copied ? "Copied!" : "Copy result"}
            </Button>
          </div>
        )}
      </Stack>
    </InsetPanel>
  )
}

export function ArrayRotationVisualization({
  state,
  rendererMode = "circular",
  onSeekStep,
  compact = false,
}: {
  state: UniversalVisualizationState
  rendererMode?: "circular" | "memory" | "cells"
  onSeekStep?: (stepIndex: number) => void
  compact?: boolean
}) {
  const rot = state.arrayRotationState
  const insideToolbar = useInsideVisualizationCanvasToolbar()
  const viewOptions = useResolvedVisualizationOptions("array-rotation")
  const [surfaceLayout, setSurfaceLayout] = useState<
    "circular" | "linear" | "split"
  >(rendererMode === "circular" ? "split" : "linear")
  const [baseAddress, setBaseAddress] = useState(1000)
  const [elementSize, setElementSize] = useState<SimulatedElementSize>(4)
  const [addressFormat, setAddressFormat] = useState<"decimal" | "hex">(
    "decimal",
  )

  if (!rot) return null

  const showAddresses =
    rendererMode === "memory" || surfaceLayout !== "circular"
      ? Boolean(viewOptions.showSimulatedAddresses)
      : false
  const theoreticalCycles =
    rot.cycleSequence.length > 0
      ? rot.cycleSequence
      : rot.strategy === "juggling" &&
          rot.logicalLength >= 2 &&
          rot.effectiveLeftDistance > 0
        ? computeRotationCycles(rot.logicalLength, rot.effectiveLeftDistance).cycles
        : []

  const effectiveLayout =
    rendererMode === "circular" ? surfaceLayout : "linear"

  return (
    <div
      data-testid="array-rotation-visualization"
      style={{ display: "grid", gap: "0.85rem", width: "100%" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem",
        }}
      >
        {rendererMode === "circular" && (
          <div
            style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}
            role="group"
            aria-label="Rotation view layout"
          >
            {(["circular", "linear", "split"] as const).map((mode) => (
              <Button
                key={mode}
                size="xs"
                variant={surfaceLayout === mode ? "primary" : "outline"}
                aria-pressed={surfaceLayout === mode}
                onClick={() => setSurfaceLayout(mode)}
              >
                {mode === "circular"
                  ? "Circular"
                  : mode === "linear"
                    ? "Linear"
                    : "Split view"}
              </Button>
            ))}
          </div>
        )}
        {!insideToolbar && (
          <VisualizationViewOptions algorithmId="array-rotation" compact />
        )}
      </div>

      <section
        className="rabit-array-stage"
        aria-label="Array rotation workspace"
      >
        <header className="rabit-array-stage-header">
          <div className="rabit-array-stage-heading">
            <span className="rabit-algo-kicker">
              Cyclic rotation · {rot.strategy.replaceAll("-", " ")}
            </span>
            <div className="rabit-array-stage-meta">
              <Badge tone="information">
                {rot.direction === "left" ? "Left" : "Right"} req=
                {rot.requestedDistance} (k={rot.normalizedDistance})
              </Badge>
              <Badge tone="note">Length: {rot.logicalLength}</Badge>
              <Badge tone="note">Capacity: {rot.capacity}</Badge>
              <Badge tone="note">Eff left d: {rot.effectiveLeftDistance}</Badge>
            </div>
          </div>

          {showAddresses && (
            <ArrayMemoryControls
              baseAddress={baseAddress}
              elementSize={elementSize}
              addressFormat={addressFormat}
              onBaseAddressChange={setBaseAddress}
              onElementSizeChange={setElementSize}
              onAddressFormatChange={setAddressFormat}
            />
          )}
        </header>

        {viewOptions.showTempRegister !== false &&
          rot.strategy !== "auxiliary-buffer" && (
            <div
              className="rabit-reversal-temp-bar"
              data-testid="rotation-temp-register"
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                <span className="rabit-algo-kicker">Temporary register</span>
                {rot.temporary ? (
                  <Badge tone="warning">
                    temp = {rot.temporary.value} ({rot.temporary.id})
                  </Badge>
                ) : (
                  <Badge tone="note">temp = idle</Badge>
                )}
                {rot.currentShiftNumber !== null && (
                  <Badge tone="information">
                    Shift {rot.currentShiftNumber} / {rot.normalizedDistance}
                  </Badge>
                )}
              </div>
              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                O(1) temporary slot preserving displaced values during in-place moves.
              </span>
            </div>
          )}

        <div
          className={
            effectiveLayout === "split" ? "rabit-circular-split" : undefined
          }
          style={{ display: "grid", gap: "0.85rem" }}
        >
          {(effectiveLayout === "circular" || effectiveLayout === "split") && (
            <CircularArrayView
              items={slotsToNullableItems(
                rot.strategy === "auxiliary-buffer" && rot.output
                  ? rot.output
                  : rot.storage,
              )}
              logicalLength={rot.logicalLength}
              direction={rot.direction}
              requestedDistance={rot.requestedDistance}
              normalizedDistance={rot.normalizedDistance}
              effectiveLeftDistance={rot.effectiveLeftDistance}
              sourceIndex={rot.sourceIndex}
              destinationIndex={rot.destinationIndex}
              activePair={rot.activePair}
              activeSegment={rot.activeSegment}
              finalizedIndices={rot.finalizedIndices}
              cycles={theoreticalCycles}
              activeCycle={rot.activeCycle}
              completedCycles={rot.completedCycles}
              showIndices={viewOptions.showIndices}
              showValues={viewOptions.showValues}
              showElementIds={viewOptions.showElementIds !== false}
              showDirection={viewOptions.showDirection !== false}
              showCyclePaths={viewOptions.showCyclePaths !== false}
              showMovementArrows={viewOptions.showMovementArrows !== false}
              showWraparoundPaths={viewOptions.showWraparoundPaths !== false}
              showSegmentHighlight={viewOptions.showReversalSegments !== false}
              showFinalizedElements={viewOptions.showFinalizedElements !== false}
            />
          )}

          {(effectiveLayout === "linear" || effectiveLayout === "split") && (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              {rot.strategy === "auxiliary-buffer" &&
              viewOptions.showOutputBuffer !== false ? (
                <div className="rabit-reversal-dual-buffers">
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "0.35rem",
                      }}
                    >
                      <span className="rabit-algo-kicker">
                        Input array A (preserved untouched)
                      </span>
                      <Badge tone="note">Source</Badge>
                    </div>
                    <ArrayMemoryView
                      items={slotsToNullableItems(rot.storage)}
                      logicalLength={rot.logicalLength}
                      currentIndex={rot.sourceIndex}
                      showIndices={viewOptions.showIndices}
                      showValues={viewOptions.showValues}
                      showEmptySlots={viewOptions.showEmptySlots}
                      showLogicalBoundary={viewOptions.showLogicalBoundary}
                      showCapacityBoundary={viewOptions.showCapacityBoundary}
                      showSimulatedAddresses={showAddresses}
                      autoScroll={viewOptions.autoScroll}
                      baseAddress={baseAddress}
                      elementSize={elementSize}
                      addressFormat={addressFormat}
                      compact={compact}
                    />
                  </div>
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "0.35rem",
                      }}
                    >
                      <span className="rabit-algo-kicker">
                        Output buffer B (capacity {rot.capacity})
                      </span>
                      <Badge tone="information">
                        Writes: {state.metrics.outputWrites} / {rot.logicalLength}
                      </Badge>
                    </div>
                    <ArrayMemoryView
                      items={slotsToNullableItems(rot.output ?? rot.storage)}
                      logicalLength={rot.logicalLength}
                      currentIndex={rot.destinationIndex}
                      completedIndices={
                        viewOptions.showFinalizedElements !== false
                          ? rot.finalizedIndices
                          : []
                      }
                      showIndices={viewOptions.showIndices}
                      showValues={viewOptions.showValues}
                      showEmptySlots={viewOptions.showEmptySlots}
                      showLogicalBoundary={viewOptions.showLogicalBoundary}
                      showCapacityBoundary={viewOptions.showCapacityBoundary}
                      showSimulatedAddresses={showAddresses}
                      autoScroll={viewOptions.autoScroll}
                      baseAddress={baseAddress + rot.capacity * elementSize}
                      elementSize={elementSize}
                      addressFormat={addressFormat}
                      compact={compact}
                    />
                  </div>
                </div>
              ) : (
                <ArrayMemoryView
                  items={slotsToNullableItems(rot.storage)}
                  logicalLength={rot.logicalLength}
                  sourceIndex={rot.sourceIndex}
                  destinationIndex={rot.destinationIndex}
                  completedIndices={
                    viewOptions.showFinalizedElements !== false
                      ? rot.finalizedIndices
                      : []
                  }
                  duplicateSlotIndices={rot.duplicateSlotIndices}
                  leftPointerIndex={rot.left}
                  rightPointerIndex={rot.right}
                  activePair={rot.activePair}
                  activeRangeBounds={
                    viewOptions.showReversalSegments !== false
                      ? rot.activeSegment
                      : null
                  }
                  showLeftRightPointers={rot.strategy === "reversal"}
                  showSwapArcs={rot.strategy === "reversal"}
                  showIndices={viewOptions.showIndices}
                  showValues={viewOptions.showValues}
                  showEmptySlots={viewOptions.showEmptySlots}
                  showShiftPaths={viewOptions.showMovementArrows !== false}
                  showLogicalBoundary={viewOptions.showLogicalBoundary}
                  showCapacityBoundary={viewOptions.showCapacityBoundary}
                  showSimulatedAddresses={showAddresses}
                  autoScroll={viewOptions.autoScroll}
                  baseAddress={baseAddress}
                  elementSize={elementSize}
                  addressFormat={addressFormat}
                  compact={compact}
                />
              )}
            </div>
          )}
        </div>

        {rot.strategy === "reversal" && (
          <RotationReversalPhasesInspector rot={rot} onSeekStep={onSeekStep} />
        )}

        {rot.strategy === "juggling" &&
          viewOptions.showGcdInspector !== false && (
            <RotationGcdInspector rot={rot} />
          )}

        <RotationOperationInspector state={state} rot={rot} />
      </section>

      {rot.history.length > 0 && onSeekStep && (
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
              <span className="rabit-algo-kicker">Rotation timeline</span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Click any phase or step to seek trace
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {rot.history.slice(0, 60).map((entry, idx) => (
                <Button
                  key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                  size="sm"
                  variant="outline"
                  onClick={() => onSeekStep(entry.stepIndex)}
                >
                  #{entry.stepIndex} {entry.operation}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function ArrayRotationStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const rot = state.arrayRotationState
  if (!rot) return null

  return (
    <InsetPanel data-testid="array-rotation-status">
      <Stack gap={8}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.4rem",
            flexWrap: "wrap",
          }}
        >
          <span className="rabit-algo-kicker">Rotation telemetry</span>
          <Badge tone={rot.result ? "success" : "information"}>
            {rot.strategy} · {rot.direction} k={rot.normalizedDistance}
          </Badge>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "0.45rem",
            fontSize: "0.78rem",
          }}
        >
          <div>
            Req / Norm k:{" "}
            <strong>
              {rot.requestedDistance} / {rot.normalizedDistance}
            </strong>
          </div>
          <div>
            Eff left d: <strong>{rot.effectiveLeftDistance}</strong>
          </div>
          <div>
            Reads / Writes:{" "}
            <strong>
              {state.metrics.reads} /{" "}
              {rot.strategy === "auxiliary-buffer"
                ? state.metrics.outputWrites
                : state.metrics.writes}
            </strong>
          </div>
          <div>
            Swaps / Temp:{" "}
            <strong>
              {state.metrics.swaps} / {state.metrics.tempAssignments}
            </strong>
          </div>
          {rot.strategy === "juggling" && (
            <>
              <div>
                GCD(n, d): <strong>{rot.gcdResult ?? "pending"}</strong>
              </div>
              <div>
                Cycles:{" "}
                <strong>
                  {state.metrics.completedCycles} / {rot.gcdResult ?? "?"}
                </strong>
              </div>
            </>
          )}
          {rot.strategy === "reversal" && (
            <div>
              Phases:{" "}
              <strong>{state.metrics.reversalPhases} / 3</strong>
            </div>
          )}
        </div>
        <Text
          variant="small"
          style={{ color: "var(--text-secondary)", margin: 0 }}
        >
          {rot.lastOperationDetails?.detail ?? "Ready to trace cyclic array rotation."}
        </Text>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayRotationExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (params: {
    values: number[]
    capacity: number
    distance: number
    direction: RotationDirection
    strategy: RotationStrategy
  }) => void
}) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <strong>
            Modular Normalization, Three Reversals &amp; Euclidean GCD Juggling
          </strong>
          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            Array rotation normalizes signed distance into{" "}
            <code>k = ((dist % n) + n) % n</code>. Left rotation splits{" "}
            <code>A = XY</code> and executes <code>R(X)R(Y) → R(R(X)R(Y)) = YX</code>{" "}
            using the shared reversal kernel in <code>Θ(n)</code> time and{" "}
            <code>Θ(1)</code> space, while Juggling decomposes indices into{" "}
            <code>gcd(n, d)</code> disjoint cycles using only <code>n</code> total array writes.
          </Text>
          {onLoadScenario && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {ARRAY_ROTATION_SCENARIO_PRESETS.slice(0, 6).map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onLoadScenario({
                      values: [...preset.values],
                      capacity: preset.capacity,
                      distance: preset.distance,
                      direction: normalizeRotationDirection(preset.direction),
                      strategy: normalizeRotationStrategy(preset.strategy),
                    })
                  }
                >
                  Load: {preset.label}
                </Button>
              ))}
            </div>
          )}
        </Stack>
      </InsetPanel>
    </Stack>
  )
}

export function ArrayRotationComplexityExplorer({
  arrayLength = 8,
}: {
  arrayLength?: number
}) {
  const [n, setN] = useState(Math.max(1, arrayLength))
  const [k, setK] = useState(Math.min(3, Math.max(0, arrayLength - 1)))
  const [direction, setDirection] = useState<RotationDirection>("left")
  const [strategy, setStrategy] = useState<RotationStrategy>("reversal")

  const est = computeRotationCostEstimate({
    length: n,
    distance: k,
    direction,
    strategy,
    capacity: Math.max(n, 8),
  })

  return (
    <ArrayCostExplorer
      title="Rotation exact operation & cycle calculator"
      testId="array-rotation-complexity-explorer"
      controls={[
        {
          label: "Length n",
          value: String(n),
          options: arraySizeOptions(arrayLength, [4, 6, 7, 8, 12, 16]),
          onValueChange: (val) => setN(Number(val)),
        },
        {
          label: "Distance",
          value: String(k),
          options: [0, 1, 2, 3, 4, 8, 11, -2].map((dist) => ({
            value: String(dist),
            label: String(dist),
          })),
          onValueChange: (val) => setK(Number(val)),
        },
        {
          label: "Direction",
          value: direction,
          options: [
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
          ],
          onValueChange: (val) => setDirection(normalizeRotationDirection(val)),
        },
        {
          label: "Strategy",
          value: strategy,
          options: [
            { value: "reversal", label: "Three reversals" },
            { value: "juggling", label: "Juggling (GCD)" },
            { value: "auxiliary-buffer", label: "Auxiliary buffer" },
            { value: "repeated-shift", label: "Repeated shifting" },
          ],
          onValueChange: (val) => setStrategy(normalizeRotationStrategy(val)),
        },
      ]}
      metrics={[
        {
          label: "Reads / Writes",
          value: `${est.reads} / ${strategy === "auxiliary-buffer" ? est.outputWrites : est.writes}`,
          description: est.isNoOp
            ? "No-op (0 ops)"
            : strategy === "reversal"
              ? `${est.swaps} swaps`
              : strategy === "juggling"
                ? `${est.cycles} cycles`
                : strategy === "repeated-shift"
                  ? `${est.shifts} shifts`
                  : "Buffer writes",
        },
        {
          label: "Normalized k / d",
          value: `${est.k} / ${est.d}`,
          description: `GCD(n, d) = ${est.gcd} · len ${est.cycleLength}`,
        },
        {
          label: "Auxiliary Space",
          value: est.auxiliaryMemoryLabel,
          description:
            strategy === "auxiliary-buffer"
              ? "Preserves input A"
              : "In-place O(1)",
        },
      ]}
    />
  )
}

export function ArrayRotationChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const score = ARRAY_ROTATION_LEARNING.knowledgeChecks.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={12} data-testid="array-rotation-challenge">
      {ARRAY_ROTATION_LEARNING.knowledgeChecks.map((q, qIdx) => {
        const picked = answers[q.id]
        const isAnswered = picked !== undefined
        const isCorrect = picked === q.correctIndex
        return (
          <Card key={q.id} variant="framed">
            <CardHeader>
              <strong style={{ fontSize: "0.9rem" }}>
                Check {qIdx + 1}: {q.prompt}
              </strong>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div style={{ display: "grid", gap: "0.4rem" }}>
                  {q.options.map((opt, idx) => (
                    <Button
                      key={opt}
                      size="sm"
                      variant={
                        picked === idx
                          ? idx === q.correctIndex
                            ? "primary"
                            : "outline"
                          : "secondary"
                      }
                      style={{ justifyContent: "flex-start", textAlign: "left" }}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: idx }))
                      }
                    >
                      {opt}
                    </Button>
                  ))}
                </div>
                {isAnswered && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    {isCorrect ? "Correct — " : "Review — "}
                    {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
      <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
        Score: {score} / {ARRAY_ROTATION_LEARNING.knowledgeChecks.length}
      </Text>
    </Stack>
  )
}
