"use client"

import {
  ARRAY_REVERSAL_LEARNING,
  ARRAY_REVERSAL_SCENARIO_PRESETS,
  computeReversalCostEstimate,
  normalizeReversalStrategy,
  slotsToNullableItems,
  type ArrayReversalVisualizationState,
  type ReversalRangeMode,
  type ReversalStrategy,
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
import { CallStackRenderer } from "../../merge-sort/components/recursion-stack"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import {
  ArrayCostExplorer,
  arraySizeOptions,
} from "./array-cost-explorer"
import { ArrayMemoryControls } from "./array-memory-controls"
import { ArrayMemoryView } from "./array-memory-view"

function formatReversalStatusBadge(
  rev: ArrayReversalVisualizationState,
): { label: string; tone: "information" | "success" | "warning" } {
  if (rev.result) {
    return {
      label: `Completed · [${rev.result.reversedArray.join(", ")}]`,
      tone: "success",
    }
  }
  if (rev.pointersMet) {
    return {
      label: `Pointers met @ [${rev.leftPointer}]`,
      tone: "success",
    }
  }
  if (rev.pointersCrossed) {
    return {
      label: `Pointers crossed (${rev.leftPointer} > ${rev.rightPointer})`,
      tone: "information",
    }
  }
  return {
    label: rev.phase.replaceAll("_", " "),
    tone: "information",
  }
}

export function ReversalTempRegisterBar({
  rev,
}: {
  rev: ArrayReversalVisualizationState
}) {
  return (
    <div
      className="rabit-reversal-temp-bar"
      data-testid="reversal-temp-register"
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
        <span className="rabit-algo-kicker">Temporary register</span>
        {rev.tempItem ? (
          <Badge tone="warning">
            temp = {rev.tempItem.value} ({rev.tempItem.id})
          </Badge>
        ) : (
          <Badge tone="note">temp = empty (idle)</Badge>
        )}
        {rev.duplicateSlotIndices.length > 0 && (
          <Badge tone="information">
            Duplicate reference active at [{rev.duplicateSlotIndices.join(", ")}]
          </Badge>
        )}
      </div>
      <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
        {rev.tempItem
          ? "Captured A[left] outside the array before A[left] <- A[right] overwrites the slot."
          : "Holds A[left] in O(1) extra scalar space during three-step in-place exchanges."}
      </span>
    </div>
  )
}

export function ReversalOperationInspector({
  rev,
}: {
  rev: ArrayReversalVisualizationState
}) {
  const op = rev.lastOperationDetails
  const badge = formatReversalStatusBadge(rev)

  return (
    <InsetPanel data-testid="reversal-operation-inspector">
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
          {op?.detail ?? "Ready to execute bidirectional reversal."}
        </Text>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.45rem",
            fontSize: "0.75rem",
            color: "var(--text-secondary)",
          }}
        >
          <Badge tone="note">Strategy: {rev.strategy}</Badge>
          <Badge tone="note">
            Range:{" "}
            {rev.logicalLength === 0
              ? "[]"
              : `[${rev.rangeStart}..${rev.rangeEnd}] (m = ${rev.spanLength})`}
          </Badge>
          <Badge tone="note">
            Swaps: {rev.completedSwaps} / {rev.expectedSwaps}
          </Badge>
          {rev.leftPointer !== null && rev.rightPointer !== null && (
            <Badge tone="note">
              Pointers: L={rev.leftPointer}, R={rev.rightPointer}
            </Badge>
          )}
          <Badge tone="note">
            Finalized: {rev.finalizedIndices.length} / {rev.spanLength}
          </Badge>
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayReversalVisualization({
  state,
  rendererMode = "memory",
  onSeekStep,
  compact = false,
}: {
  state: UniversalVisualizationState
  rendererMode?: "memory" | "cells"
  onSeekStep?: (stepIndex: number) => void
  compact?: boolean
}) {
  const rev = state.arrayReversalState
  const insideToolbar = useInsideVisualizationCanvasToolbar()
  const viewOptions = useResolvedVisualizationOptions("array-reversal")
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [baseAddress, setBaseAddress] = useState(1000)
  const [elementSize, setElementSize] = useState<SimulatedElementSize>(4)
  const [addressFormat, setAddressFormat] = useState<"decimal" | "hex">(
    "decimal",
  )

  if (!rev) return null

  const showAddresses =
    rendererMode === "memory" ? Boolean(viewOptions.showSimulatedAddresses) : false
  const isOutOfPlace = rev.strategy === "out-of-place"
  const isRecursive = rev.strategy === "recursive"
  const activeRangeBounds: readonly [number, number] | null =
    rev.logicalLength > 0 && rev.rangeEnd >= rev.rangeStart
      ? [rev.rangeStart, rev.rangeEnd]
      : null

  return (
    <div
      data-testid="array-reversal-visualization"
      style={{ display: "grid", gap: "0.85rem", width: "100%" }}
    >
      {!insideToolbar && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <VisualizationViewOptions algorithmId="array-reversal" compact />
        </div>
      )}

      <section
        className="rabit-array-stage"
        aria-label="Array reversal memory workspace"
      >
        <header className="rabit-array-stage-header">
          <div className="rabit-array-stage-heading">
            <span className="rabit-algo-kicker">
              {isOutOfPlace
                ? "Out-of-place immutable reversal"
                : isRecursive
                  ? "Recursive two-pointer reversal"
                  : "Bidirectional two-pointer reversal"}
            </span>
            <div className="rabit-array-stage-meta">
              <Badge tone="information">
                {rev.rangeMode.kind === "full"
                  ? "Full range"
                  : `Partial [${rev.rangeStart}..${rev.rangeEnd}]`}
              </Badge>
              <Badge tone="note">Length: {rev.logicalLength}</Badge>
              <Badge tone="note">Capacity: {rev.capacity}</Badge>
              <Badge tone={rev.result ? "success" : "information"}>
                {isOutOfPlace
                  ? `Aux writes: ${state.metrics.auxiliaryWrites} / ${rev.logicalLength}`
                  : `Swaps: ${rev.completedSwaps} / ${rev.expectedSwaps}`}
              </Badge>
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

        {!isOutOfPlace && viewOptions.showTempRegister !== false && (
          <ReversalTempRegisterBar rev={rev} />
        )}

        {(rev.pointersMet || rev.pointersCrossed) && !rev.result && (
          <InlineMessage variant="information">
            {rev.pointersMet
              ? `Pointers met at center index ${rev.leftPointer} — odd-length center element requires 0 swaps.`
              : `Pointers crossed (left = ${rev.leftPointer} > right = ${rev.rightPointer}) — all symmetric pairs completed.`}
          </InlineMessage>
        )}

        {isOutOfPlace && (
          <div
            className="rabit-reversal-dual-buffers"
            data-testid="out-of-place-dual-buffers"
          >
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "0.35rem",
                }}
              >
                <span className="rabit-algo-kicker">
                  Input array A (preserved untouched)
                </span>
                <Badge tone="note">Read-only source</Badge>
              </div>
              <ArrayMemoryView
                items={slotsToNullableItems(rev.storage)}
                logicalLength={rev.logicalLength}
                currentIndex={rev.activeSourceIndex}
                activeRangeBounds={activeRangeBounds}
                selectedIndex={selectedIndex}
                onSelectIndex={setSelectedIndex}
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
                emptyMessage={`Empty logical array inside capacity ${rev.capacity} — 0 reads and 0 copies needed.`}
              />
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "0.35rem",
                }}
              >
                <span className="rabit-algo-kicker">
                  Output buffer B (reflected copy)
                </span>
                <Badge tone="information">
                  {rev.activeOutputIndex !== null && rev.activeSourceIndex !== null
                    ? `B[${rev.activeOutputIndex}] ← A[${rev.activeSourceIndex}]`
                    : `Capacity ${rev.capacity}`}
                </Badge>
              </div>
              <ArrayMemoryView
                items={slotsToNullableItems(rev.outputStorage ?? rev.storage)}
                logicalLength={rev.logicalLength}
                currentIndex={rev.activeOutputIndex}
                completedIndices={rev.finalizedIndices}
                activeRangeBounds={activeRangeBounds}
                showIndices={viewOptions.showIndices}
                showValues={viewOptions.showValues}
                showEmptySlots={viewOptions.showEmptySlots}
                showLogicalBoundary={viewOptions.showLogicalBoundary}
                showCapacityBoundary={viewOptions.showCapacityBoundary}
                showSimulatedAddresses={showAddresses}
                autoScroll={viewOptions.autoScroll}
                baseAddress={baseAddress + rev.capacity * elementSize}
                elementSize={elementSize}
                addressFormat={addressFormat}
                compact={compact}
                emptyMessage={`Output buffer B[${rev.capacity}] empty (n = 0).`}
              />
            </div>
          </div>
        )}

        {!isOutOfPlace && (
          <ArrayMemoryView
            items={slotsToNullableItems(rev.storage)}
            logicalLength={rev.logicalLength}
            completedIndices={
              viewOptions.showFinalizedPairs !== false ? rev.finalizedIndices : []
            }
            duplicateSlotIndices={rev.duplicateSlotIndices}
            leftPointerIndex={
              viewOptions.showLeftRightPointers !== false ? rev.leftPointer : null
            }
            rightPointerIndex={
              viewOptions.showLeftRightPointers !== false ? rev.rightPointer : null
            }
            activePair={rev.activePair}
            centerIndex={rev.centerIndex}
            activeRangeBounds={activeRangeBounds}
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
            showIndices={viewOptions.showIndices}
            showValues={viewOptions.showValues}
            showEmptySlots={viewOptions.showEmptySlots}
            showLeftRightPointers={viewOptions.showLeftRightPointers !== false}
            showSwapArcs={viewOptions.showSwapArcs !== false}
            showLogicalBoundary={viewOptions.showLogicalBoundary}
            showCapacityBoundary={viewOptions.showCapacityBoundary}
            showSimulatedAddresses={showAddresses}
            autoScroll={viewOptions.autoScroll}
            baseAddress={baseAddress}
            elementSize={elementSize}
            addressFormat={addressFormat}
            compact={compact}
            emptyMessage={`Logical length 0 within capacity ${rev.capacity}. Reversal safely performs 0 swaps.`}
          />
        )}

        {isRecursive && viewOptions.showCallStack !== false && (
          <div data-testid="reversal-call-stack-panel">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "0.4rem",
              }}
            >
              <span className="rabit-algo-kicker">Recursive call stack</span>
              <Badge tone="information">
                Calls: {state.metrics.recursiveCalls} · Max depth:{" "}
                {state.metrics.maxRecursionDepth}
              </Badge>
            </div>
            <CallStackRenderer state={state} />
          </div>
        )}

        <ReversalOperationInspector rev={rev} />
      </section>

      {rev.history.length > 0 && onSeekStep && (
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
              <span className="rabit-algo-kicker">Reversal execution timeline</span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Click any milestone to seek trace
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {rev.history.map((entry, idx) => (
                <Button
                  key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                  size="sm"
                  variant="outline"
                  onClick={() => onSeekStep(entry.stepIndex)}
                >
                  #{entry.stepIndex} {entry.operation} ({entry.leftPointer},
                  {entry.rightPointer})
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function ArrayReversalStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const rev = state.arrayReversalState
  if (!rev) return null

  return (
    <InsetPanel data-testid="array-reversal-status">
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
          <span className="rabit-algo-kicker">Reversal telemetry</span>
          <Badge tone={rev.result ? "success" : "information"}>
            {rev.strategy} · C={rev.capacity}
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
            Range:{" "}
            <strong>
              {rev.logicalLength === 0
                ? "[]"
                : `[${rev.rangeStart}..${rev.rangeEnd}]`}
            </strong>
          </div>
          <div>
            Pointers:{" "}
            <strong>
              L={rev.leftPointer ?? "—"}, R={rev.rightPointer ?? "—"}
            </strong>
          </div>
          <div>
            Swaps:{" "}
            <strong>
              {rev.completedSwaps} / {rev.expectedSwaps}
            </strong>
          </div>
          <div>
            Temp register: <strong>{rev.tempItem?.value ?? "idle"}</strong>
          </div>
          <div>
            Reads / Writes:{" "}
            <strong>
              {state.metrics.reads} / {state.metrics.writes}
            </strong>
          </div>
          <div>
            {rev.strategy === "recursive" ? (
              <>
                Calls / Depth:{" "}
                <strong>
                  {state.metrics.recursiveCalls} / {state.metrics.maxRecursionDepth}
                </strong>
              </>
            ) : rev.strategy === "out-of-place" ? (
              <>
                Aux writes: <strong>{state.metrics.auxiliaryWrites}</strong>
              </>
            ) : (
              <>
                Temp assigns: <strong>{state.metrics.tempAssignments}</strong>
              </>
            )}
          </div>
        </div>
        <Text
          variant="small"
          style={{ color: "var(--text-secondary)", margin: 0 }}
        >
          {rev.lastOperationDetails?.detail ?? "Ready to execute array reversal."}
        </Text>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayReversalExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (params: {
    values: number[]
    capacity: number
    strategy: ReversalStrategy
    rangeMode: ReversalRangeMode
  }) => void
}) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <strong>
            Bidirectional Pointers, In-Place Swaps &amp; Range Reflection
          </strong>
          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            Iterative reversal initializes <code>left = start</code> and{" "}
            <code>right = end</code>, exchanges symmetric outer pairs via{" "}
            <code>temp = A[left]</code>, and moves inward until{" "}
            <code>left &gt;= right</code> in <code>⌊m / 2⌋</code> swaps and{" "}
            <code>Θ(1)</code> space. Partial range reversal reuses the identical
            kernel on <code>[start..end]</code> — forming the core primitive for
            triple-reversal Array Rotation.
          </Text>
          {onLoadScenario && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {ARRAY_REVERSAL_SCENARIO_PRESETS.slice(0, 6).map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onLoadScenario({
                      values: [...preset.values],
                      capacity: preset.capacity,
                      strategy: normalizeReversalStrategy(preset.strategy),
                      rangeMode: { ...preset.rangeMode },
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

export function ArrayReversalComplexityExplorer({
  arrayLength = 8,
}: {
  arrayLength?: number
}) {
  const [n, setN] = useState(Math.max(1, arrayLength))
  const [spanMode, setSpanMode] = useState<"full" | "half" | "single">("full")
  const [strategy, setStrategy] = useState<ReversalStrategy>("iterative")

  const spanLength =
    spanMode === "single"
      ? 1
      : spanMode === "half"
        ? Math.max(1, Math.floor(n / 2))
        : n

  const cost = computeReversalCostEstimate({
    length: n,
    spanLength,
    strategy,
    capacity: Math.max(n, 8),
  })

  return (
    <ArrayCostExplorer
      title="Reversal operation & space cost calculator"
      testId="array-reversal-complexity-explorer"
      controls={[
        {
          label: "Length n",
          value: String(n),
          options: arraySizeOptions(arrayLength, [1, 4, 6, 7, 8, 12, 16]),
          onValueChange: (val) => setN(Number(val)),
        },
        {
          label: "Subrange m",
          value: spanMode,
          options: [
            { value: "full", label: `Full (m = ${n})` },
            { value: "half", label: `Middle half (m = ${Math.max(1, Math.floor(n / 2))})` },
            { value: "single", label: "Single element (m = 1)" },
          ],
          onValueChange: (val) =>
            setSpanMode(
              val === "half" ? "half" : val === "single" ? "single" : "full",
            ),
        },
        {
          label: "Strategy",
          value: strategy,
          options: [
            { value: "iterative", label: "Iterative" },
            { value: "recursive", label: "Recursive" },
            { value: "out-of-place", label: "Out-of-place" },
          ],
          onValueChange: (val) => setStrategy(normalizeReversalStrategy(val)),
        },
      ]}
      metrics={[
        {
          label: "Swaps",
          value: String(cost.swaps),
          description:
            strategy === "out-of-place" ? "0 swaps (copy)" : "⌊m / 2⌋ exchanges",
        },
        {
          label: "Reads / Writes / Aux",
          value: [cost.reads, cost.writes, cost.auxWrites].join(" / "),
          description:
            strategy === "out-of-place"
              ? "n reads, n B[] writes"
              : "2 reads + 2 writes per swap",
        },
        {
          label: "Auxiliary Space",
          value: cost.auxiliaryMemoryLabel,
          description:
            strategy === "recursive"
              ? `Depth ${cost.recursionDepth}`
              : strategy === "out-of-place"
                ? "Preserves input A"
                : "True O(1) extra space",
        },
      ]}
    />
  )
}

export function ArrayReversalChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const score = ARRAY_REVERSAL_LEARNING.knowledgeChecks.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={12} data-testid="array-reversal-challenge">
      {ARRAY_REVERSAL_LEARNING.knowledgeChecks.map((q, qIdx) => {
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
        Score: {score} / {ARRAY_REVERSAL_LEARNING.knowledgeChecks.length}
      </Text>
    </Stack>
  )
}
