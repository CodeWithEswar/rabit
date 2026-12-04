"use client"

import {
  ARRAY_INSERTION_LEARNING,
  ARRAY_INSERTION_SCENARIO_PRESETS,
  computeInsertionCost,
  normalizeStorageMode,
  SIMULATED_ELEMENT_SIZES,
  slotsToNullableItems,
  type ArrayInsertionVisualizationState,
  type ArrayStorageMode,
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
  Input,
  InsetPanel,
  SelectField,
  Stack,
  StatCard,
  Text,
} from "@rabit/ui"
import { useState } from "react"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { ArrayMemoryView } from "./array-memory-view"

function formatInsertionStatusBadge(
  ins: ArrayInsertionVisualizationState,
): { label: string; tone: "information" | "success" | "warning" } {
  if (ins.phase === "CAPACITY_EXCEEDED" || ins.result?.status === "capacity-exceeded") {
    return { label: "Capacity exceeded", tone: "warning" }
  }
  if (ins.result?.status === "inserted" || ins.phase === "COMPLETED") {
    return {
      label: `Completed · [${ins.result?.updatedArray.join(", ") ?? ""}]`,
      tone: "success",
    }
  }
  return { label: ins.phase.replaceAll("_", " "), tone: "information" }
}

export function InsertionOperationInspector({
  state,
  ins,
}: {
  state: UniversalVisualizationState
  ins: ArrayInsertionVisualizationState
}) {
  const details = ins.lastOperationDetails
  const badge = formatInsertionStatusBadge(ins)
  const remainingShifts = Math.max(
    0,
    ins.originalLength - ins.insertionIndex - ins.shiftedIndices.length,
  )

  return (
    <div
      className="rabit-search-inspector-grid"
      data-testid="insertion-operation-inspector"
    >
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
            <span className="rabit-algo-kicker">Current operation</span>
            <Badge tone="information">{ins.phase.replaceAll("_", " ")}</Badge>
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
            {details?.formula ?? details?.label ?? "Ready"}
          </Text>
          <Text
            as="p"
            variant="small"
            style={{ margin: 0, color: "var(--text-secondary)" }}
          >
            {details?.detail ?? state.lastExplanation}
          </Text>
          {(ins.sourceIndex !== null || ins.destinationIndex !== null) && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.6rem",
                fontSize: "0.75rem",
                color: "var(--text-secondary)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {ins.sourceIndex !== null && (
                <span>
                  Source: <strong>[{ins.sourceIndex}]</strong>
                </span>
              )}
              {ins.destinationIndex !== null && (
                <span>
                  Destination: <strong>[{ins.destinationIndex}]</strong>
                </span>
              )}
              {details?.value !== undefined && details.value !== null && (
                <span>
                  Value: <strong>{details.value}</strong>
                </span>
              )}
            </div>
          )}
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
            <span className="rabit-algo-kicker">Storage &amp; metrics</span>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))",
              gap: "0.45rem",
              fontSize: "0.78rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <div>
              <span style={{ color: "var(--text-secondary)" }}>Shifts: </span>
              <strong>{state.metrics.shifts}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-secondary)" }}>Reads: </span>
              <strong>{state.metrics.reads}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-secondary)" }}>Writes: </span>
              <strong>{state.metrics.writes}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-secondary)" }}>Remaining: </span>
              <strong>{ins.result ? 0 : remainingShifts}</strong>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
              fontSize: "0.76rem",
              color: "var(--text-secondary)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <span>
              Length: <strong>{ins.logicalLength}</strong> / Capacity:{" "}
              <strong>{ins.capacity}</strong> (Available:{" "}
              <strong>{Math.max(0, ins.capacity - ins.logicalLength)}</strong>)
            </span>
            {state.metrics.relocationCopies > 0 && (
              <span>
                Relocations: <strong>{state.metrics.relocationCopies}</strong> (
                {state.metrics.allocationCount} alloc)
              </span>
            )}
          </div>
        </Stack>
      </InsetPanel>
    </div>
  )
}

export function ArrayInsertionVisualization({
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
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const viewOptions = useResolvedVisualizationOptions("array-insertion")

  // Strictly local simulated memory controls (never regenerate trace)
  const [baseAddress, setBaseAddress] = useState<number>(4096)
  const [elementSize, setElementSize] = useState<SimulatedElementSize>(4)
  const [addressFormat, setAddressFormat] = useState<"decimal" | "hex">(
    "decimal",
  )

  const ins = state.arrayInsertionState
  if (!ins) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Array Insertion to inspect right-to-left shifting, temporary
        duplicate slots, fixed overflow, and dynamic 2x buffer relocation.
      </p>
    )
  }

  const showDualBuffers =
    viewOptions.showRelocationDetails &&
    ins.relocation !== null &&
    !ins.relocation.committed

  const newRegionBase =
    baseAddress +
    Math.max(256, (ins.relocation?.oldCapacity ?? ins.capacity) * elementSize + 64)

  const showAddresses =
    rendererMode === "memory" ? viewOptions.showSimulatedAddresses : false

  return (
    <div
      className="rabit-sort-pipeline"
      data-testid="array-insertion-visualization"
    >
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Array Insertion visualization"
      >
        <div className="rabit-sort-stage-heading">
          <h3>
            Array Insertion ({ins.storageMode === "dynamic" ? "Dynamic 2x" : "Fixed"}{" "}
            capacity)
          </h3>
          <div className="rabit-bs-stage-actions">
            <span>
              Length <strong>{ins.logicalLength}</strong> · Capacity{" "}
              <strong>{ins.capacity}</strong>
              {ins.pendingLogicalLength > ins.logicalLength && (
                <> · Pending {ins.pendingLogicalLength}</>
              )}
            </span>
            {!insideCanvasToolbar && (
              <VisualizationViewOptions algorithmId="array-insertion" />
            )}
          </div>
        </div>

        {/* Incoming element staging pill */}
        <div
          className="rabit-insertion-incoming-bar"
          data-testid="incoming-element-staging"
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <Badge tone={ins.incomingPlaced ? "success" : "information"}>
              {ins.incomingPlaced ? "Inserted" : "Incoming element"}
            </Badge>
            <span style={{ fontSize: "0.84rem", fontVariantNumeric: "tabular-nums" }}>
              Value <strong>{ins.insertionValue}</strong> ({ins.incomingElement.id})
              {" -> "}Target index <strong>[{ins.insertionIndex}]</strong>
            </span>
          </div>
          {ins.duplicateSlotIndices.length > 0 && (
            <Badge tone="warning">
              Temporary copy in physical slots [{ins.duplicateSlotIndices.join(", ")}]
            </Badge>
          )}
        </div>

        {ins.phase === "CAPACITY_EXCEEDED" && ins.result?.status === "capacity-exceeded" && (
          <InlineMessage variant="warning" title="Capacity exceeded — non-mutating failure">
            {ins.result.reason} Original array [{ins.result.updatedArray.join(", ")}] and capacity {ins.capacity} remain untouched.
          </InlineMessage>
        )}

        {showAddresses && (
          <div
            className="rabit-memory-config-bar"
            data-testid="simulated-memory-controls"
          >
            <label className="rabit-memory-config-field">
              <span>Base address B</span>
              <Input
                type="number"
                value={String(baseAddress)}
                min={0}
                max={1048576}
                step={4}
                onChange={(e) => {
                  const parsed = Number(e.target.value)
                  if (Number.isFinite(parsed) && parsed >= 0) {
                    setBaseAddress(Math.trunc(parsed))
                  }
                }}
                aria-label="Simulated base address"
              />
            </label>

            <div className="rabit-memory-config-field">
              <span>Element size w</span>
              <SelectField
                label="Simulated element size"
                value={String(elementSize)}
                valueLabel={`${elementSize} byte${elementSize > 1 ? "s" : ""}`}
                onValueChange={(nextVal) => {
                  const num = Number(nextVal) as SimulatedElementSize
                  if (SIMULATED_ELEMENT_SIZES.includes(num)) {
                    setElementSize(num)
                  }
                }}
                options={SIMULATED_ELEMENT_SIZES.map((sz) => ({
                  value: String(sz),
                  label: `${sz} byte${sz > 1 ? "s" : ""}`,
                }))}
              />
            </div>

            <div className="rabit-memory-config-field">
              <span>Format</span>
              <div style={{ display: "flex", gap: "0.3rem" }}>
                <Button
                  size="xs"
                  variant={addressFormat === "decimal" ? "primary" : "outline"}
                  onClick={() => setAddressFormat("decimal")}
                >
                  Decimal
                </Button>
                <Button
                  size="xs"
                  variant={addressFormat === "hex" ? "primary" : "outline"}
                  onClick={() => setAddressFormat("hex")}
                >
                  Hex
                </Button>
              </div>
            </div>

            <div className="rabit-memory-formula-chip">
              <code>
                Address(A[i]) = {baseAddress} + i × {elementSize}
              </code>
            </div>
          </div>
        )}

        {showDualBuffers && ins.relocation ? (
          <div
            className="rabit-relocation-buffers"
            data-testid="relocation-dual-buffers"
          >
            <InsetPanel>
              <Stack gap={8}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                  }}
                >
                  <span className="rabit-algo-kicker">
                    OLD STORAGE · Capacity {ins.relocation.oldCapacity}
                  </span>
                  <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                    Base {baseAddress} · Relocated {ins.relocation.copiedCount}/
                    {ins.relocation.totalToCopy}
                  </span>
                </div>
                <ArrayMemoryView
                  items={slotsToNullableItems(ins.relocation.oldSlots)}
                  logicalLength={ins.logicalLength}
                  currentIndex={ins.relocation.activeSourceIndex}
                  completedIndices={ins.relocation.copiedIndices}
                  showIndices={viewOptions.showIndices}
                  showValues={viewOptions.showValues}
                  showEmptySlots={viewOptions.showEmptySlots}
                  showLogicalBoundary={viewOptions.showLogicalBoundary}
                  showCapacityBoundary={viewOptions.showCapacityBoundary}
                  showShiftPaths={false}
                  showSimulatedAddresses={showAddresses}
                  showLegend={false}
                  autoScroll={viewOptions.autoScroll}
                  baseAddress={baseAddress}
                  elementSize={elementSize}
                  addressFormat={addressFormat}
                  compact={compact}
                  emptyMessage="Old storage had 0 slots (empty zero-capacity buffer)."
                />
              </Stack>
            </InsetPanel>

            <InsetPanel>
              <Stack gap={8}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                  }}
                >
                  <span className="rabit-algo-kicker">
                    NEW STORAGE · Capacity {ins.relocation.newCapacity} (Allocated ×
                    {ins.relocation.growthFactor})
                  </span>
                  <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                    Non-overlapping region base {newRegionBase}
                  </span>
                </div>
                <ArrayMemoryView
                  items={slotsToNullableItems(ins.relocation.newSlots)}
                  logicalLength={ins.logicalLength}
                  currentIndex={ins.relocation.activeDestIndex}
                  completedIndices={ins.relocation.copiedIndices}
                  targetInsertionIndex={ins.insertionIndex}
                  showIndices={viewOptions.showIndices}
                  showValues={viewOptions.showValues}
                  showEmptySlots={viewOptions.showEmptySlots}
                  showLogicalBoundary={viewOptions.showLogicalBoundary}
                  showCapacityBoundary={viewOptions.showCapacityBoundary}
                  showShiftPaths={false}
                  showSimulatedAddresses={showAddresses}
                  autoScroll={viewOptions.autoScroll}
                  baseAddress={newRegionBase}
                  elementSize={elementSize}
                  addressFormat={addressFormat}
                  compact={compact}
                />
              </Stack>
            </InsetPanel>
          </div>
        ) : (
          <ArrayMemoryView
            items={slotsToNullableItems(ins.storage)}
            logicalLength={ins.logicalLength}
            sourceIndex={ins.sourceIndex}
            destinationIndex={ins.destinationIndex}
            targetInsertionIndex={
              ins.phase === "COMPLETED" ? null : ins.insertionIndex
            }
            shiftedIndices={ins.shiftedIndices}
            duplicateSlotIndices={ins.duplicateSlotIndices}
            completedIndices={
              ins.result?.status === "inserted" ? state.completedIndices : []
            }
            showIndices={viewOptions.showIndices}
            showValues={viewOptions.showValues}
            showEmptySlots={viewOptions.showEmptySlots}
            showShiftPaths={viewOptions.showShiftPaths}
            showLogicalBoundary={viewOptions.showLogicalBoundary}
            showCapacityBoundary={viewOptions.showCapacityBoundary}
            showSimulatedAddresses={showAddresses}
            capacityExceeded={ins.phase === "CAPACITY_EXCEEDED"}
            autoScroll={viewOptions.autoScroll}
            baseAddress={
              ins.relocation?.committed ? newRegionBase : baseAddress
            }
            elementSize={elementSize}
            addressFormat={addressFormat}
            compact={compact}
            emptyMessage={`0 allocated capacity slots (${ins.storageMode} mode). Switch to Dynamic capacity or increase capacity >= 1 to insert.`}
          />
        )}

        <InsertionOperationInspector state={state} ins={ins} />
      </section>

      {ins.history.length > 0 && onSeekStep && (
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
              <span className="rabit-algo-kicker">
                Memory &amp; shift timeline
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Click any phase or copy operation to seek trace
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {ins.history.map((entry) => (
                <Button
                  key={`${entry.stepIndex}-${entry.operation}`}
                  size="sm"
                  variant="outline"
                  onClick={() => onSeekStep(entry.stepIndex)}
                >
                  #{entry.stepIndex} {entry.operation}: {entry.source} →{" "}
                  {entry.destination} ({entry.value})
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function ArrayInsertionStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const ins = state.arrayInsertionState
  if (!ins) return null
  return (
    <InsetPanel>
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
          <span className="rabit-algo-kicker">Insertion telemetry</span>
          <Badge tone={ins.phase === "CAPACITY_EXCEEDED" ? "warning" : "information"}>
            {ins.storageMode} · C={ins.capacity}
          </Badge>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "0.4rem",
            fontSize: "0.8rem",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <div>
            Length: <strong>{ins.logicalLength}</strong>/{ins.capacity}
          </div>
          <div>
            Shifts: <strong>{state.metrics.shifts}</strong>
          </div>
          <div>
            Reads: <strong>{state.metrics.reads}</strong>
          </div>
          <div>
            Writes: <strong>{state.metrics.writes}</strong>
          </div>
        </div>
        <Text
          as="p"
          variant="small"
          style={{ margin: 0, color: "var(--text-secondary)" }}
        >
          Insert <strong>{ins.insertionValue}</strong> at [{ins.insertionIndex}]
        </Text>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayInsertionExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (params: {
    values: number[]
    capacity: number
    insertionIndex: number
    insertionValue: number
    storageMode: ArrayStorageMode
  }) => void
}) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <strong>
            Logical Length vs. Capacity &amp; Right-to-Left Copy Shifting
          </strong>
          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            Inserting at index <code>p</code> inside an array of length{" "}
            <code>n</code> moves every suffix element right by one slot starting
            at <code>i = n</code> down to <code>p + 1</code> so earlier values
            are never overwritten. Fixed capacity rejects insertion when{" "}
            <code>n == C</code>; dynamic capacity allocates{" "}
            <code>min(256, max(1, 2 × C))</code> slots, copies elements, commits
            the buffer, and then shifts.
          </Text>
          {onLoadScenario && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {ARRAY_INSERTION_SCENARIO_PRESETS.slice(0, 6).map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onLoadScenario({
                      values: [...preset.values],
                      capacity: preset.capacity,
                      insertionIndex: preset.insertionIndex,
                      insertionValue: preset.insertionValue,
                      storageMode: normalizeStorageMode(preset.storageMode),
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

export function ArrayInsertionComplexityExplorer({
  arrayLength = 5,
}: {
  arrayLength?: number
}) {
  const [n, setN] = useState(Math.max(1, arrayLength))
  const [p, setP] = useState(Math.min(2, Math.max(0, arrayLength)))
  const [mode, setMode] = useState<ArrayStorageMode>("fixed")
  const [full, setFull] = useState(false)

  const clampedP = Math.min(n, Math.max(0, p))
  const cost = computeInsertionCost(n, clampedP)
  const needsExpand = full && mode === "dynamic"
  const overflowFixed = full && mode === "fixed"
  const reads = overflowFixed ? 0 : cost.readsWithoutExpansion + (needsExpand ? n : 0)
  const writes = overflowFixed
    ? 0
    : cost.writesWithoutExpansion + (needsExpand ? n : 0)

  return (
    <InsetPanel data-testid="insertion-complexity-explorer">
      <Stack gap={12}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <strong>Insertion Operation Cost Explorer</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {[4, 5, 10, 32].map((len) => (
              <Button
                key={len}
                size="xs"
                variant={n === len ? "primary" : "outline"}
                onClick={() => {
                  setN(len)
                  setP((prev) => Math.min(prev, len))
                }}
              >
                n = {len}
              </Button>
            ))}
            <Button
              size="xs"
              variant={clampedP === 0 ? "primary" : "outline"}
              onClick={() => setP(0)}
            >
              Beg (0)
            </Button>
            <Button
              size="xs"
              variant={clampedP === Math.floor(n / 2) ? "primary" : "outline"}
              onClick={() => setP(Math.floor(n / 2))}
            >
              Mid ({Math.floor(n / 2)})
            </Button>
            <Button
              size="xs"
              variant={clampedP === n ? "primary" : "outline"}
              onClick={() => setP(n)}
            >
              End ({n})
            </Button>
            <Button
              size="xs"
              variant={full ? "primary" : "outline"}
              onClick={() => setFull((v) => !v)}
            >
              {full ? "Full (n == C)" : "Spare (n < C)"}
            </Button>
            <Button
              size="xs"
              variant={mode === "dynamic" ? "primary" : "outline"}
              onClick={() =>
                setMode((m) => (m === "fixed" ? "dynamic" : "fixed"))
              }
            >
              {mode === "dynamic" ? "Dynamic" : "Fixed"}
            </Button>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
            gap: "0.5rem",
          }}
        >
          <StatCard
            label="Shifts (n - p)"
            value={overflowFixed ? "0" : String(cost.shifts)}
            description={overflowFixed ? "Blocked (overflow)" : `Index p = ${clampedP}`}
          />
          <StatCard
            label="Reads / Writes"
            value={`${reads} / ${writes}`}
            description={needsExpand ? `+${n} relocation copies` : "No relocation"}
          />
          <StatCard
            label="Time complexity"
            value={
              overflowFixed
                ? "Θ(1) reject"
                : needsExpand
                  ? "Θ(n + 1)"
                  : clampedP === n
                    ? "Θ(1)"
                    : "Θ(n - p + 1)"
            }
            description={needsExpand ? "Geometric 2x resize" : "Spare capacity"}
          />
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayInsertionChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const score = ARRAY_INSERTION_LEARNING.knowledgeChecks.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={12} data-testid="array-insertion-challenge">
      {ARRAY_INSERTION_LEARNING.knowledgeChecks.map((q, qIdx) => {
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
                  <InlineMessage
                    variant={isCorrect ? "success" : "warning"}
                    title={isCorrect ? "Correct" : "Review the invariant"}
                  >
                    {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
      <Text variant="small" style={{ color: "var(--text-secondary)" }}>
        Score: {score} / {ARRAY_INSERTION_LEARNING.knowledgeChecks.length}
      </Text>
    </Stack>
  )
}
