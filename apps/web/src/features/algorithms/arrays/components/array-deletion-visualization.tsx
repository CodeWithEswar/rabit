"use client"

import {
  ARRAY_DELETION_LEARNING,
  ARRAY_DELETION_SCENARIO_PRESETS,
  computeIndexedDeletionCost,
  normalizeDeletionStorageMode,
  normalizeShrinkPolicy,
  SIMULATED_ELEMENT_SIZES,
  slotsToNullableItems,
  type ArrayDeletionVisualizationState,
  type ArrayStorageMode,
  type DeletionOperation,
  type ShrinkPolicy,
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

function formatDeletionStatusBadge(
  del: ArrayDeletionVisualizationState,
): { label: string; tone: "information" | "success" | "warning" } {
  if (del.phase === "NOT_FOUND" || del.result?.status === "not-found") {
    return {
      label: `Not found · [${del.result?.updatedArray.join(", ") ?? del.originalValues.join(", ")}]`,
      tone: "warning",
    }
  }
  if (del.result?.status === "deleted" || del.phase === "COMPLETED") {
    return {
      label: `Completed · [${del.result?.updatedArray.join(", ") ?? ""}]`,
      tone: "success",
    }
  }
  return { label: del.phase.replaceAll("_", " "), tone: "information" }
}

export function RemovedElementInspector({
  del,
}: {
  del: ArrayDeletionVisualizationState
}) {
  const isMulti =
    del.operation.kind === "value" && del.operation.occurrence === "all"

  return (
    <InsetPanel data-testid="removed-element-inspector">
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
          <span className="rabit-algo-kicker">Removed element inspector</span>
          <Badge tone={del.removedElements.length > 0 ? "warning" : "note"}>
            {isMulti
              ? `Removed count: ${del.removedElements.length}`
              : del.removedElements.length > 0
                ? "Captured outside active storage"
                : "Awaiting removal capture"}
          </Badge>
        </div>

        {del.removedElements.length === 0 ? (
          <Text
            as="p"
            variant="small"
            style={{ margin: 0, color: "var(--text-secondary)" }}
          >
            {del.phase === "NOT_FOUND"
              ? "Target value was absent — 0 elements removed."
              : "No elements captured outside active storage at this step."}
          </Text>
        ) : (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.45rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {del.removedElements.map((rec) => (
              <div
                key={`${rec.element.id}-${rec.originalIndex}`}
                className="rabit-var-chip"
                data-updated="true"
                data-testid={`removed-item-${rec.originalIndex}`}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    fontSize: "0.72rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  <span>Orig [{rec.originalIndex}]</span>
                  <code>{rec.element.id}</code>
                </div>
                <strong style={{ fontSize: "0.92rem" }}>
                  Value {rec.element.value}
                </strong>
              </div>
            ))}
          </div>
        )}
      </Stack>
    </InsetPanel>
  )
}

export function DeletionOperationInspector({
  state,
  del,
}: {
  state: UniversalVisualizationState
  del: ArrayDeletionVisualizationState
}) {
  const details = del.lastOperationDetails
  const badge = formatDeletionStatusBadge(del)
  const occupancyPct =
    del.capacity === 0 ? 100 : Math.round((del.logicalLength / del.capacity) * 100)

  return (
    <div
      className="rabit-search-inspector-grid"
      data-testid="deletion-operation-inspector"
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
            <Badge tone="information">{del.phase.replaceAll("_", " ")}</Badge>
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
          {(del.readIndex !== null ||
            del.writeIndex !== null ||
            del.sourceIndex !== null ||
            del.destinationIndex !== null) && (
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
              {del.readIndex !== null && (
                <span>
                  Read: <strong>[{del.readIndex}]</strong>
                </span>
              )}
              {del.writeIndex !== null && (
                <span>
                  Write: <strong>[{del.writeIndex}]</strong>
                </span>
              )}
              {del.sourceIndex !== null && (
                <span>
                  Source: <strong>[{del.sourceIndex}]</strong>
                </span>
              )}
              {del.destinationIndex !== null && (
                <span>
                  Destination: <strong>[{del.destinationIndex}]</strong>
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
              gridTemplateColumns: "1fr 1fr",
              gap: "0.4rem",
              fontSize: "0.78rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <div>
              Shifts: <strong>{state.metrics.shifts}</strong>
            </div>
            <div>
              Reads: <strong>{state.metrics.reads}</strong>
            </div>
            <div>
              Writes: <strong>{state.metrics.writes}</strong>
            </div>
            <div>
              Cleared: <strong>{state.metrics.slotClears}</strong>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              Length: <strong>{del.logicalLength}</strong> / Capacity:{" "}
              <strong>{del.capacity}</strong> (Occupancy:{" "}
              <strong>{occupancyPct}%</strong>)
            </div>
          </div>
        </Stack>
      </InsetPanel>
    </div>
  )
}

export function ArrayDeletionVisualization({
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
  const viewOptions = useResolvedVisualizationOptions("array-deletion")

  const [baseAddress, setBaseAddress] = useState<number>(4096)
  const [elementSize, setElementSize] = useState<SimulatedElementSize>(4)
  const [addressFormat, setAddressFormat] = useState<"decimal" | "hex">(
    "decimal",
  )

  const del = state.arrayDeletionState
  if (!del) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Array Deletion to inspect left shifting, first-occurrence search,
        stable read/write compaction, trailing slot clearing, and dynamic shrinking.
      </p>
    )
  }

  const isCompaction =
    del.operation.kind === "value" && del.operation.occurrence === "all"
  const isFirstSearch =
    del.operation.kind === "value" && del.operation.occurrence === "first"

  const showDualBuffers =
    viewOptions.showRelocationDetails &&
    del.relocation !== null &&
    !del.relocation.committed

  const newRegionBase =
    baseAddress +
    Math.max(256, (del.relocation?.oldCapacity ?? del.capacity) * elementSize + 64)

  const showAddresses =
    rendererMode === "memory" ? viewOptions.showSimulatedAddresses : false

  const opSummaryLabel =
    del.operation.kind === "index"
      ? `Delete index [${del.operation.index}]`
      : del.operation.occurrence === "first"
        ? `Delete first ${del.operation.value}`
        : `Compact all != ${del.operation.value}`

  return (
    <div
      className="rabit-sort-pipeline"
      data-testid="array-deletion-visualization"
    >
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Array Deletion visualization"
      >
        <div className="rabit-sort-stage-heading">
          <h3>
            Array Deletion (
            {del.storageMode === "dynamic"
              ? `Dynamic · shrink ${del.shrinkPolicy}`
              : "Fixed capacity"}
            )
          </h3>
          <div className="rabit-bs-stage-actions">
            <span>
              Length <strong>{del.logicalLength}</strong> · Capacity{" "}
              <strong>{del.capacity}</strong> ·{" "}
              <Badge tone="information">{opSummaryLabel}</Badge>
            </span>
            {!insideCanvasToolbar && (
              <VisualizationViewOptions algorithmId="array-deletion" />
            )}
          </div>
        </div>

        {/* Compaction R/W pointer and retained prefix summary */}
        {isCompaction && (
          <div
            className="rabit-insertion-incoming-bar"
            data-testid="compaction-pointer-summary"
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <Badge tone="information">Stable Read/Write Compaction</Badge>
              <span style={{ fontSize: "0.82rem", fontVariantNumeric: "tabular-nums" }}>
                R = <strong>{del.readIndex ?? "—"}</strong> · W ={" "}
                <strong>{del.writeIndex ?? 0}</strong> · Retained prefix{" "}
                <strong>[0..{Math.max(0, del.retainedPrefixLength - 1)}]</strong>{" "}
                ({del.retainedPrefixLength} kept)
              </span>
            </div>
            {del.duplicateSlotIndices.length > 0 && (
              <Badge tone="warning">
                Temp duplicate refs in slots [{del.duplicateSlotIndices.join(", ")}]
              </Badge>
            )}
          </div>
        )}

        {!isCompaction && del.duplicateSlotIndices.length > 0 && (
          <div
            className="rabit-insertion-incoming-bar"
            data-testid="duplicate-reference-banner"
          >
            <span style={{ fontSize: "0.82rem" }}>
              Copy-based left shifting in progress — source element remains temporarily
              visible until overwritten or cleared.
            </span>
            <Badge tone="warning">
              Temp copy in physical slots [{del.duplicateSlotIndices.join(", ")}]
            </Badge>
          </div>
        )}

        {del.phase === "NOT_FOUND" && del.result?.status === "not-found" && (
          <InlineMessage variant="warning" title="Target not found — array unchanged">
            {isFirstSearch || isCompaction
              ? `Scanned ${state.metrics.comparisons} element(s); target ${
                  del.operation.kind === "value" ? del.operation.value : ""
                } was absent, so 0 shifts, 0 writes, 0 clears, and 0 shrinks ran.`
              : "Array remained unchanged."}
          </InlineMessage>
        )}

        {del.shrinkStatus === "shrunk" && (
          <InlineMessage
            variant="success"
            title="Quarter-full shrink committed"
          >
            {del.shrinkReason ??
              `Occupancy crossed 4n <= C: storage relocated into capacity ${del.capacity}.`}
          </InlineMessage>
        )}

        {del.shrinkStatus === "failed" && (
          <InlineMessage
            variant="warning"
            title="Optional shrink skipped after allocation failure"
          >
            {del.shrinkReason}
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

        {showDualBuffers && del.relocation ? (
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
                    OLD STORAGE · Capacity {del.relocation.oldCapacity}
                  </span>
                  <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                    Base {baseAddress} · Relocated {del.relocation.copiedCount}/
                    {del.relocation.totalToCopy}
                  </span>
                </div>
                <ArrayMemoryView
                  items={slotsToNullableItems(del.relocation.oldSlots)}
                  logicalLength={del.logicalLength}
                  currentIndex={del.relocation.activeSourceIndex}
                  completedIndices={del.relocation.copiedIndices}
                  clearedIndices={del.clearedIndices}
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
                    NEW STORAGE · Capacity {del.relocation.newCapacity} (Shrunken)
                  </span>
                  <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                    Non-overlapping region base {newRegionBase}
                  </span>
                </div>
                <ArrayMemoryView
                  items={slotsToNullableItems(del.relocation.newSlots)}
                  logicalLength={del.logicalLength}
                  currentIndex={del.relocation.activeDestIndex}
                  completedIndices={del.relocation.copiedIndices}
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
            items={slotsToNullableItems(del.storage)}
            logicalLength={del.logicalLength}
            currentIndex={del.activeSearchIndex}
            sourceIndex={del.sourceIndex}
            destinationIndex={del.destinationIndex}
            readIndex={del.readIndex}
            writeIndex={del.writeIndex}
            retainedPrefixLength={isCompaction ? del.retainedPrefixLength : null}
            clearedIndices={del.clearedIndices}
            shiftedIndices={del.shiftedIndices}
            duplicateSlotIndices={del.duplicateSlotIndices}
            completedIndices={
              del.result?.status === "deleted" ? state.completedIndices : []
            }
            showIndices={viewOptions.showIndices}
            showValues={viewOptions.showValues}
            showEmptySlots={viewOptions.showEmptySlots}
            showShiftPaths={viewOptions.showShiftPaths}
            showReadWritePointers={
              isCompaction && viewOptions.showReadWritePointers
            }
            showRetainedPrefix={
              isCompaction && viewOptions.showRetainedPrefix
            }
            showLogicalBoundary={viewOptions.showLogicalBoundary}
            showCapacityBoundary={viewOptions.showCapacityBoundary}
            showSimulatedAddresses={showAddresses}
            autoScroll={viewOptions.autoScroll}
            baseAddress={
              del.relocation?.committed ? newRegionBase : baseAddress
            }
            elementSize={elementSize}
            addressFormat={addressFormat}
            compact={compact}
            emptyMessage={`Logical length 0 within capacity ${del.capacity}. Value deletion safely finds 0 items; indexed deletion requires n >= 1.`}
          />
        )}

        {viewOptions.showRemovedElements && (
          <RemovedElementInspector del={del} />
        )}

        <DeletionOperationInspector state={state} del={del} />
      </section>

      {del.history.length > 0 && onSeekStep && (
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
                Deletion &amp; compaction timeline
              </span>
              <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                Click any phase or operation to seek trace
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {del.history.map((entry) => (
                <Button
                  key={`${entry.stepIndex}-${entry.operation}-${entry.writeIndex}`}
                  size="sm"
                  variant="outline"
                  onClick={() => onSeekStep(entry.stepIndex)}
                >
                  #{entry.stepIndex} {entry.operation} ({entry.readIndex} →{" "}
                  {entry.writeIndex})
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function ArrayDeletionStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const del = state.arrayDeletionState
  if (!del) return null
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
          <span className="rabit-algo-kicker">Deletion telemetry</span>
          <Badge tone={del.phase === "NOT_FOUND" ? "warning" : "information"}>
            {del.storageMode} · C={del.capacity}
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
            Length: <strong>{del.logicalLength}</strong>/{del.capacity}
          </div>
          <div>
            Shifts: <strong>{state.metrics.shifts}</strong>
          </div>
          <div>
            Reads / Writes: <strong>{state.metrics.reads}</strong> /{" "}
            <strong>{state.metrics.writes}</strong>
          </div>
          <div>
            Cleared / Removed: <strong>{state.metrics.slotClears}</strong> /{" "}
            <strong>{state.metrics.removedElements}</strong>
          </div>
        </div>
        <Text
          as="p"
          variant="small"
          style={{ margin: 0, color: "var(--text-secondary)" }}
        >
          {del.operation.kind === "index"
            ? `Delete index [${del.operation.index}]`
            : `Delete ${del.operation.occurrence} occurrence of ${del.operation.value}`}
        </Text>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayDeletionExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (params: {
    values: number[]
    capacity: number
    operation: DeletionOperation
    storageMode: ArrayStorageMode
    shrinkPolicy: ShrinkPolicy
  }) => void
}) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <strong>
            Left Shifting, Read/Write Compaction &amp; Quarter-Full Shrinking
          </strong>
          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            Indexed deletion reads the removed element, shifts suffix items
            leftward from <code>p</code> up to <code>n - 2</code>, clears{" "}
            <code>A[n - 1] = EMPTY</code>, and updates logical length. Deleting
            all occurrences scans once with independent read and write pointers
            in <code>Θ(n)</code>, avoiding <code>O(n^2)</code> repeated shifts.
          </Text>
          {onLoadScenario && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {ARRAY_DELETION_SCENARIO_PRESETS.slice(0, 6).map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onLoadScenario({
                      values: [...preset.values],
                      capacity: preset.capacity,
                      operation: { ...preset.operation },
                      storageMode: normalizeDeletionStorageMode(
                        preset.storageMode,
                      ),
                      shrinkPolicy: normalizeShrinkPolicy(preset.shrinkPolicy),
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

export function ArrayDeletionComplexityExplorer({
  arrayLength = 5,
}: {
  arrayLength?: number
}) {
  const [n, setN] = useState(Math.max(1, arrayLength))
  const [p, setP] = useState(Math.min(2, Math.max(0, arrayLength - 1)))
  const [capacity, setCapacity] = useState(Math.max(8, arrayLength))
  const [mode, setMode] = useState<ArrayStorageMode>("fixed")
  const [shrinkPolicy, setShrinkPolicy] = useState<ShrinkPolicy>("disabled")

  const clampedP = Math.min(n - 1, Math.max(0, p))
  const effCap = Math.max(n, capacity)
  const cost = computeIndexedDeletionCost({
    n,
    p: clampedP,
    capacity: effCap,
    storageMode: mode,
    shrinkPolicy,
  })
  const reads = cost.readsWithoutShrink + cost.relocationCopies
  const writes = cost.writesWithoutShrink + cost.relocationCopies

  return (
    <InsetPanel data-testid="deletion-complexity-explorer">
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
          <strong>Deletion Operation Cost Explorer</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {[4, 5, 10, 32].map((len) => (
              <Button
                key={len}
                size="xs"
                variant={n === len ? "primary" : "outline"}
                onClick={() => {
                  setN(len)
                  setP((prev) => Math.min(prev, len - 1))
                  setCapacity((prev) => Math.max(prev, len))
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
              variant={clampedP === n - 1 ? "primary" : "outline"}
              onClick={() => setP(n - 1)}
            >
              End ({n - 1})
            </Button>
            <Button
              size="xs"
              variant={mode === "dynamic" ? "primary" : "outline"}
              onClick={() =>
                setMode((m) => {
                  const next = m === "fixed" ? "dynamic" : "fixed"
                  if (next === "fixed") setShrinkPolicy("disabled")
                  return next
                })
              }
            >
              {mode === "dynamic" ? "Dynamic" : "Fixed"}
            </Button>
            {mode === "dynamic" && (
              <Button
                size="xs"
                variant={shrinkPolicy === "quarter-full" ? "primary" : "outline"}
                onClick={() =>
                  setShrinkPolicy((sp) =>
                    sp === "quarter-full" ? "disabled" : "quarter-full",
                  )
                }
              >
                {shrinkPolicy === "quarter-full"
                  ? "Shrink: 4n <= C"
                  : "Shrink: Off"}
              </Button>
            )}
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
            label="Shifts (n - p - 1)"
            value={String(cost.shifts)}
            description={`Index p = ${clampedP}`}
          />
          <StatCard
            label="Reads / Writes / Clears"
            value={`${reads} / ${writes} / 1`}
            description={
              cost.shouldShrink
                ? `+${cost.relocationCopies} shrink copies`
                : "No resize"
            }
          />
          <StatCard
            label="Capacity result"
            value={`${cost.finalLength} / ${cost.targetCapacity}`}
            description={
              cost.shouldShrink
                ? `Shrunk ${effCap} -> ${cost.targetCapacity}`
                : "Capacity unchanged"
            }
          />
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayDeletionChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const score = ARRAY_DELETION_LEARNING.knowledgeChecks.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={12} data-testid="array-deletion-challenge">
      {ARRAY_DELETION_LEARNING.knowledgeChecks.map((q, qIdx) => {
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
        Score: {score} / {ARRAY_DELETION_LEARNING.knowledgeChecks.length}
      </Text>
    </Stack>
  )
}
