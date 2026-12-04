"use client"

import {
  ARRAY_TRAVERSAL_CLASSIC_VALUES,
  ARRAY_TRAVERSAL_LEARNING,
  ARRAY_TRAVERSAL_SCENARIO_PRESETS,
  computeTraversalSchedule,
  normalizeTraversalDirection,
  normalizeTraversalOperation,
  SIMULATED_ELEMENT_SIZES,
  TRAVERSAL_DIRECTIONS,
  TRAVERSAL_OPERATIONS,
  type ArrayTraversalVisualizationState,
  type SimulatedElementSize,
  type TraversalDirection,
  type TraversalOperation,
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
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { ArrayMemoryView } from "./array-memory-view"

function formatAccumulatorSummary(
  traversal: ArrayTraversalVisualizationState,
): string {
  const acc = traversal.accumulator
  switch (acc.operation) {
    case "visit":
      return `${traversal.visitedCount} visited`
    case "sum":
      return `sum = ${acc.sum}`
    case "count":
      return `count = ${acc.count}`
    case "min":
      return acc.minimum === null
        ? "min = null"
        : `min = ${acc.minimum} (A[${acc.minIndex}])`
    case "max":
      return acc.maximum === null
        ? "max = null"
        : `max = ${acc.maximum} (A[${acc.maxIndex}])`
    case "average":
      if (acc.average !== null) {
        return `avg = ${Number.isInteger(acc.average) ? acc.average : acc.average.toFixed(2)}`
      }
      return acc.count > 0 ? `sum = ${acc.sum} / count = ${acc.count}` : "avg = null"
    case "count-matching":
      return `matches(${acc.target}) = ${acc.matchCount}`
  }
}

function formatFinalResultLabel(
  traversal: ArrayTraversalVisualizationState,
): string {
  const res = traversal.result
  if (!res) return "Traversing…"
  switch (res.operation) {
    case "visit":
      return `Completed · ${res.visitedCount} visited`
    case "sum":
      return `Completed · sum = ${res.sum}`
    case "count":
      return `Completed · count = ${res.count}`
    case "min":
      return res.minimum === null
        ? "Completed · min = null"
        : `Completed · min = ${res.minimum} @ [${res.minIndex}]`
    case "max":
      return res.maximum === null
        ? "Completed · max = null"
        : `Completed · max = ${res.maximum} @ [${res.maxIndex}]`
    case "average":
      return res.average === null
        ? "Completed · avg = null"
        : `Completed · avg = ${Number.isInteger(res.average) ? res.average : res.average.toFixed(2)}`
    case "count-matching":
      return `Completed · ${res.matchCount} match${res.matchCount === 1 ? "" : "es"}`
  }
}

export function TraversalOperationInspector({
  state,
  traversal,
}: {
  state: UniversalVisualizationState
  traversal: ArrayTraversalVisualizationState
}) {
  const opMeta = TRAVERSAL_OPERATIONS.find((o) => o.id === traversal.operation)
  const dirMeta = TRAVERSAL_DIRECTIONS.find((d) => d.id === traversal.direction)
  const details = traversal.lastOperationDetails
  const totalScheduled = traversal.scheduledIndices.length
  const acc = traversal.accumulator

  return (
    <div
      className="rabit-search-inspector-grid"
      data-testid="traversal-operation-inspector"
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
            <Badge tone="information">
              {dirMeta?.label ?? traversal.direction} · stride {traversal.stride}
            </Badge>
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
            {details?.formula ??
              details?.label ??
              `${opMeta?.label ?? traversal.operation} ready`}
          </Text>
          <Text
            as="p"
            variant="small"
            style={{ margin: 0, color: "var(--text-secondary)" }}
          >
            {details?.detail ?? state.lastExplanation}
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
            <span className="rabit-algo-kicker">Accumulator &amp; telemetry</span>
            <Badge tone={traversal.result ? "success" : "note"}>
              {formatFinalResultLabel(traversal)}
            </Badge>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
              gap: "0.45rem",
              fontSize: "0.78rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <div>
              <span style={{ color: "var(--text-secondary)" }}>Reads: </span>
              <strong>{state.metrics.reads}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-secondary)" }}>Visited: </span>
              <strong>
                {traversal.visitedCount}/{totalScheduled}
              </strong>
            </div>
            <div>
              <span style={{ color: "var(--text-secondary)" }}>Writes: </span>
              <strong>{state.metrics.writes}</strong>
            </div>
            <div>
              <span style={{ color: "var(--text-secondary)" }}>
                {acc.operation === "average" || acc.operation === "sum"
                  ? "Additions: "
                  : "Comparisons: "}
              </span>
              <strong>
                {acc.operation === "average" || acc.operation === "sum"
                  ? state.metrics.accumulatorAdditions
                  : state.metrics.comparisons}
              </strong>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.5rem",
              fontSize: "0.78rem",
            }}
          >
            <span>
              Live accumulator:{" "}
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {formatAccumulatorSummary(traversal)}
              </strong>
            </span>
            <span style={{ color: "var(--viz-state-done)", fontWeight: 600 }}>
              Input unchanged (read-only)
            </span>
          </div>
        </Stack>
      </InsetPanel>
    </div>
  )
}

export function ArrayTraversalVisualization({
  state,
  rendererMode = "cells",
  onSeekStep,
  compact = false,
}: {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "memory" | "bars"
  onSeekStep?: (stepIndex: number) => void
  compact?: boolean
}) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const viewOptions = useResolvedVisualizationOptions("array-traversal")

  // Strictly visualization-only memory state: never triggers trace regeneration
  const [baseAddress, setBaseAddress] = useState<number>(4096)
  const [elementSize, setElementSize] = useState<SimulatedElementSize>(4)
  const [addressFormat, setAddressFormat] = useState<"decimal" | "hex">(
    "decimal",
  )

  const traversal = state.arrayTraversalState
  if (!traversal) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
        }}
      >
        Run Array Traversal to inspect forward/reverse pointers, strided access,
        live accumulators, and simulated linear memory.
      </p>
    )
  }

  const acc = traversal.accumulator
  const minIdx = acc.operation === "min" ? acc.minIndex : null
  const maxIdx = acc.operation === "max" ? acc.maxIndex : null
  const matchedIndices =
    acc.operation === "count-matching" ? acc.matchingIndices : []
  const opMeta = TRAVERSAL_OPERATIONS.find((o) => o.id === traversal.operation)
  const showAddresses =
    rendererMode === "memory" ? true : viewOptions.showSimulatedAddresses

  return (
    <div
      className="rabit-sort-pipeline"
      data-testid="array-traversal-visualization"
    >
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Array Traversal visualization"
      >
        <div className="rabit-sort-stage-heading">
          <h3>
            {opMeta?.label ?? "Array Traversal"} (
            {traversal.direction === "reverse" ? "Reverse" : "Forward"} · stride{" "}
            {traversal.stride})
          </h3>
          <div className="rabit-bs-stage-actions">
            <span>
              Visited:{" "}
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {traversal.visitedCount}/{traversal.scheduledIndices.length}
              </strong>
              {traversal.skippedIndices.length > 0 && (
                <> · Skipped: {traversal.skippedIndices.length}</>
              )}
            </span>
            {!insideCanvasToolbar && (
              <VisualizationViewOptions algorithmId="array-traversal" />
            )}
          </div>
        </div>

        {(rendererMode === "memory" || viewOptions.showSimulatedAddresses) && (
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
              <code>Address(A[i]) = {baseAddress} + i × {elementSize}</code>
            </div>
          </div>
        )}

        {rendererMode === "bars" ? (
          <ArrayBarRenderer
            state={state}
            showIndices={viewOptions.showIndices}
            showComparison={false}
          />
        ) : (
          <ArrayMemoryView
            items={state.items}
            currentIndex={traversal.currentIndex}
            nextIndex={traversal.nextIndex}
            visitedIndices={traversal.visitedIndices}
            completedIndices={traversal.completedVisitedIndices}
            skippedIndices={traversal.skippedIndices}
            matchedIndices={matchedIndices}
            highlightMinIndex={minIdx}
            highlightMaxIndex={maxIdx}
            direction={traversal.direction}
            stride={traversal.stride}
            showIndices={viewOptions.showIndices}
            showValues={viewOptions.showValues}
            showTraversalPath={viewOptions.showTraversalPath}
            showVisitedElements={viewOptions.showVisitedElements}
            showSkippedElements={viewOptions.showSkippedElements}
            showSimulatedAddresses={showAddresses}
            autoScroll={viewOptions.autoScroll}
            baseAddress={baseAddress}
            elementSize={elementSize}
            addressFormat={addressFormat}
            compact={compact}
            emptyMessage={`Empty array [] — 0 elements scheduled. ${formatAccumulatorSummary(traversal)}, reads = 0, writes = 0.`}
          />
        )}

        <TraversalOperationInspector state={state} traversal={traversal} />
      </section>

      {traversal.history.length > 0 && onSeekStep && (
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
                Traversal visit timeline
              </span>
              <span
                style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}
              >
                Click any visited index to seek trace
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {traversal.history.map((entry) => (
                <Button
                  key={`${entry.stepIndex}-${entry.index ?? "end"}`}
                  size="sm"
                  variant={
                    entry.index === traversal.currentIndex
                      ? "primary"
                      : "outline"
                  }
                  onClick={() => onSeekStep(entry.stepIndex)}
                >
                  #{entry.stepIndex}{" "}
                  {entry.index !== null ? `A[${entry.index}]=${entry.value}` : "done"}
                  {" · "}
                  {entry.accumulatorSummary}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function ArrayTraversalStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const traversal = state.arrayTraversalState
  if (!traversal) return null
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
          <span className="rabit-algo-kicker">Traversal telemetry</span>
          <Badge tone={traversal.result ? "success" : "information"}>
            {traversal.direction} · s={traversal.stride}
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
            Operation: <strong>{traversal.operation}</strong>
          </div>
          <div>
            Reads: <strong>{state.metrics.reads}</strong>
          </div>
          <div>
            Visited:{" "}
            <strong>
              {traversal.visitedCount}/{traversal.scheduledIndices.length}
            </strong>
          </div>
          <div>
            Writes: <strong>{state.metrics.writes}</strong>
          </div>
        </div>
        <Text
          as="p"
          variant="small"
          style={{
            margin: 0,
            color: "var(--text-secondary)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatAccumulatorSummary(traversal)}
        </Text>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayTraversalExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (params: {
    values: number[]
    direction: TraversalDirection
    stride: number
    operation: TraversalOperation
    target?: number
  }) => void
}) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <strong>Read-Only Contiguous &amp; Strided Traversal</strong>
          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            Array Traversal walks valid 0-based indices using pointer updates{" "}
            <code>i += stride</code> (forward from <code>0</code>) or{" "}
            <code>i -= stride</code> (reverse from <code>n - 1</code>) and reads
            every scheduled slot exactly once with zero array writes. Unlike
            Linear Search, matching-value count never stops early.
          </Text>
          {onLoadScenario && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {ARRAY_TRAVERSAL_SCENARIO_PRESETS.slice(0, 6).map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onLoadScenario({
                      values: [...preset.values],
                      direction: normalizeTraversalDirection(preset.direction),
                      stride: preset.stride ?? 1,
                      operation: normalizeTraversalOperation(preset.operation),
                      target: preset.target,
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

export function ArrayTraversalComplexityExplorer({
  arrayLength = ARRAY_TRAVERSAL_CLASSIC_VALUES.length,
}: {
  arrayLength?: number
}) {
  const [n, setN] = useState(arrayLength)
  const [stride, setStride] = useState(1)
  const [direction, setDirection] = useState<TraversalDirection>("forward")

  const schedule = computeTraversalSchedule(n, direction, stride)
  const reads = schedule.visitedCount

  return (
    <InsetPanel data-testid="traversal-complexity-explorer">
      <Stack gap={12}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.6rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <strong>Traversal Cost &amp; Coverage Explorer</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {[0, 6, 12, 32, 64].map((len) => (
              <Button
                key={len}
                size="xs"
                variant={n === len ? "primary" : "outline"}
                onClick={() => setN(len)}
              >
                n = {len}
              </Button>
            ))}
            {[1, 2, 3, 4].map((s) => (
              <Button
                key={s}
                size="xs"
                variant={stride === s ? "primary" : "outline"}
                onClick={() => setStride(s)}
              >
                stride {s}
              </Button>
            ))}
            <Button
              size="xs"
              variant={direction === "reverse" ? "primary" : "outline"}
              onClick={() =>
                setDirection((d) => (d === "forward" ? "reverse" : "forward"))
              }
            >
              {direction === "forward" ? "Forward" : "Reverse"}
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
            label="Visited elements k"
            value={`${reads}`}
            description="ceil(n / s)"
          />
          <StatCard
            label="Skipped indices"
            value={`${schedule.skippedCount}`}
            description={`${Math.round(schedule.coverageRatio * 100)}% coverage`}
          />
          <StatCard
            label="Array reads / writes"
            value={`${reads} / 0`}
            description="Read-only pass"
          />
          <StatCard
            label="Time / Space"
            value="Θ(ceil(n/s)) / Θ(1)"
            description="Linear for constant s"
          />
        </div>
        <Text
          as="p"
          variant="small"
          style={{ margin: 0, color: "var(--text-secondary)" }}
        >
          First 8 visited indices:{" "}
          <code>
            [
            {schedule.scheduledIndices.slice(0, 8).join(", ")}
            {schedule.scheduledIndices.length > 8 ? ", …" : ""}]
          </code>
        </Text>
      </Stack>
    </InsetPanel>
  )
}

export function ArrayTraversalChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const score = ARRAY_TRAVERSAL_LEARNING.knowledgeChecks.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={12} data-testid="array-traversal-challenge">
      {ARRAY_TRAVERSAL_LEARNING.knowledgeChecks.map((q, qIdx) => {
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
        Score: {score} / {ARRAY_TRAVERSAL_LEARNING.knowledgeChecks.length}
      </Text>
    </Stack>
  )
}
