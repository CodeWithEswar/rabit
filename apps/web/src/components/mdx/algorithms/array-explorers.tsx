"use client"

import { ArrayMemoryView } from "@/features/algorithms/arrays/components/array-memory-view"
import {
  ARRAY_TRAVERSAL_CLASSIC_VALUES,
  ARRAY_INSERTION_CLASSIC_VALUES,
  ARRAY_DELETION_CLASSIC_VALUES,
  arrayDeletionAlgorithm,
  compareRepeatedDeletionVsCompaction,
  computeIndexedDeletionCost,
  computeInsertionCost,
  computeReferenceTraversalResult,
  computeSimulatedAddress,
  computeTraversalSchedule,
  generateExecutionTrace,
  incorrectLeftToRightShiftDemo,
  incorrectRightToLeftShiftDemo,
  parseNumericArrayText,
  SIMULATED_ELEMENT_SIZES,
  simulateDynamicCapacityOperations,
  simulateDynamicGrowthSequence,
  type ArrayItemState,
  type ArrayStorageMode,
  type ShrinkPolicy,
  type SimulatedElementSize,
  type TraversalDirection,
  type TraversalOperation,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  InsetPanel,
  Stack,
  StatCard,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

const CLASSIC_ITEMS: ArrayItemState[] = ARRAY_TRAVERSAL_CLASSIC_VALUES.map(
  (value, initialIndex) => ({
    id: `doc-el-${initialIndex}`,
    value,
    initialIndex,
  }),
)

export function ArrayMemoryAddressExplorer({
  initialBaseAddress = 4096,
  initialElementSize = 4,
}: {
  initialBaseAddress?: number
  initialElementSize?: SimulatedElementSize
}) {
  const [baseAddress, setBaseAddress] = useState(initialBaseAddress)
  const [elementSize, setElementSize] =
    useState<SimulatedElementSize>(initialElementSize)
  const [format, setFormat] = useState<"decimal" | "hex">("decimal")
  const [selectedIndex, setSelectedIndex] = useState(2)

  const activeAddress = computeSimulatedAddress({
    baseAddress,
    index: selectedIndex,
    elementSize,
  })

  return (
    <Card variant="framed" data-testid="array-memory-address-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Contiguous Memory &amp; Address Formula Explorer
          </strong>
          <Badge tone="information">
            Address(A[{selectedIndex}]) ={" "}
            {format === "hex" ? activeAddress.hex : activeAddress.decimal}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-memory-config-bar">
            <label className="rabit-memory-config-field">
              <span>Base address B</span>
              <Input
                type="number"
                value={String(baseAddress)}
                min={0}
                max={1048576}
                step={4}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  if (Number.isFinite(val) && val >= 0) {
                    setBaseAddress(Math.trunc(val))
                  }
                }}
                aria-label="Explorer base address"
              />
            </label>

            <div className="rabit-memory-config-field">
              <span>Element size w</span>
              <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                {SIMULATED_ELEMENT_SIZES.map((sz) => (
                  <Button
                    key={sz}
                    size="xs"
                    variant={elementSize === sz ? "primary" : "outline"}
                    onClick={() => setElementSize(sz)}
                  >
                    {sz}B
                  </Button>
                ))}
              </div>
            </div>

            <div className="rabit-memory-config-field">
              <span>Address format</span>
              <div style={{ display: "flex", gap: "0.3rem" }}>
                <Button
                  size="xs"
                  variant={format === "decimal" ? "primary" : "outline"}
                  onClick={() => setFormat("decimal")}
                >
                  Decimal
                </Button>
                <Button
                  size="xs"
                  variant={format === "hex" ? "primary" : "outline"}
                  onClick={() => setFormat("hex")}
                >
                  Hex
                </Button>
              </div>
            </div>
          </div>

          <ArrayMemoryView
            items={CLASSIC_ITEMS}
            currentIndex={selectedIndex}
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
            showIndices
            showValues
            showSimulatedAddresses
            showTraversalPath={false}
            showVisitedElements={false}
            showSkippedElements={false}
            baseAddress={baseAddress}
            elementSize={elementSize}
            addressFormat={format}
            compact
          />

          <InsetPanel>
            <Stack gap={8}>
              <Text
                as="p"
                variant="small"
                style={{
                  margin: 0,
                  fontFamily: "var(--studio-font-code, monospace)",
                }}
              >
                Address(A[{selectedIndex}]) = {baseAddress} + {selectedIndex} ×{" "}
                {elementSize} = {activeAddress.decimal} ({activeAddress.hex})
              </Text>
              <Text
                as="p"
                variant="small"
                style={{ margin: 0, color: "var(--text-secondary)" }}
              >
                Notice why O(1) random access works in contiguous typed buffers:
                computing base + index × width takes constant arithmetic, not
                scanning from index 0. (In JavaScript, Arrays are high-level
                dynamic objects rather than raw fixed-width memory structs.)
              </Text>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function TraversalStrideExplorer({
  initialValues = ARRAY_TRAVERSAL_CLASSIC_VALUES,
}: {
  initialValues?: readonly number[]
}) {
  const [direction, setDirection] = useState<TraversalDirection>("forward")
  const [stride, setStride] = useState(2)
  const [operation, setOperation] = useState<TraversalOperation>("sum")

  const schedule = useMemo(
    () => computeTraversalSchedule(initialValues.length, direction, stride),
    [initialValues.length, direction, stride],
  )
  const result = useMemo(
    () =>
      computeReferenceTraversalResult(
        initialValues,
        direction,
        stride,
        operation,
      ),
    [initialValues, direction, stride, operation],
  )

  const items: ArrayItemState[] = useMemo(
    () =>
      initialValues.map((value, initialIndex) => ({
        id: `stride-doc-${initialIndex}`,
        value,
        initialIndex,
      })),
    [initialValues],
  )

  const resultSummary =
    result.operation === "sum"
      ? `${result.sum}`
      : result.operation === "min"
        ? result.minimum === null
          ? "null"
          : `${result.minimum}`
        : result.operation === "max"
          ? result.maximum === null
            ? "null"
            : `${result.maximum}`
          : result.operation === "average"
            ? result.average === null
              ? "null"
              : Number.isInteger(result.average)
                ? `${result.average}`
                : result.average.toFixed(2)
            : `${schedule.visitedCount}`

  return (
    <Card variant="framed" data-testid="traversal-stride-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Direction &amp; Stride Traversal Explorer
          </strong>
          <Badge tone="information">
            {direction === "forward" ? "Forward" : "Reverse"} · stride {stride}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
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
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              <Button
                size="xs"
                variant={direction === "forward" ? "primary" : "outline"}
                onClick={() => setDirection("forward")}
              >
                Forward
              </Button>
              <Button
                size="xs"
                variant={direction === "reverse" ? "primary" : "outline"}
                onClick={() => setDirection("reverse")}
              >
                Reverse
              </Button>
            </div>

            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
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
            </div>

            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {(["sum", "min", "max", "average", "visit"] as const).map((op) => (
                <Button
                  key={op}
                  size="xs"
                  variant={operation === op ? "primary" : "outline"}
                  onClick={() => setOperation(op)}
                >
                  {op}
                </Button>
              ))}
            </div>
          </div>

          <ArrayMemoryView
            items={items}
            completedIndices={schedule.scheduledIndices}
            skippedIndices={schedule.skippedIndices}
            direction={direction}
            stride={stride}
            showIndices
            showValues
            showVisitedElements
            showSkippedElements
            showTraversalPath
            showSimulatedAddresses={false}
            compact
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
              gap: "0.5rem",
            }}
          >
            <StatCard
              label="Visit order"
              value={`[${schedule.scheduledIndices.join(", ")}]`}
              description={`${schedule.visitedCount} of ${items.length} elements`}
            />
            <StatCard
              label="Skipped indices"
              value={
                schedule.skippedIndices.length > 0
                  ? `[${schedule.skippedIndices.join(", ")}]`
                  : "None"
              }
              description={`${schedule.skippedCount} skipped`}
            />
            <StatCard
              label="Result"
              value={resultSummary}
              description={`Operation: ${operation}`}
            />
            <StatCard
              label="Reads / Writes"
              value={`${schedule.visitedCount} / 0`}
              description="Read-only scan"
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function InsertionCostExplorer({
  initialLength = 10,
  initialIndex = 3,
}: {
  initialLength?: number
  initialIndex?: number
}) {
  const [n, setN] = useState(initialLength)
  const [p, setP] = useState(initialIndex)
  const [hasSpareCapacity, setHasSpareCapacity] = useState(true)
  const [storageMode, setStorageMode] = useState<ArrayStorageMode>("fixed")

  const clampedP = Math.min(n, Math.max(0, p))
  const cost = computeInsertionCost(n, clampedP)
  const needsExpand = !hasSpareCapacity && storageMode === "dynamic"
  const blockedFixed = !hasSpareCapacity && storageMode === "fixed"
  const relocationCopies = needsExpand ? n : 0
  const resultingCapacity = blockedFixed
    ? n
    : needsExpand
      ? Math.min(256, Math.max(1, 2 * n))
      : Math.max(n + 1, n + 3)

  const reads = blockedFixed ? 0 : cost.readsWithoutExpansion + relocationCopies
  const writes = blockedFixed
    ? 0
    : cost.writesWithoutExpansion + relocationCopies

  return (
    <Card variant="framed" data-testid="insertion-cost-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Insertion Cost Explorer (S = n − p)
          </strong>
          <Badge tone={blockedFixed ? "warning" : "information"}>
            {blockedFixed
              ? "Overflow in Fixed mode"
              : needsExpand
                ? `Resizing C -> ${resultingCapacity}`
                : `S = ${n} - ${clampedP} = ${cost.shifts}`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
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
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {[4, 5, 10, 20].map((len) => (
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
            </div>

            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {[0, Math.floor(n / 2), n].map((targetIdx, idx) => (
                <Button
                  key={`${targetIdx}-${idx}`}
                  size="xs"
                  variant={clampedP === targetIdx ? "primary" : "outline"}
                  onClick={() => setP(targetIdx)}
                >
                  {idx === 0
                    ? "Beginning (0)"
                    : idx === 1
                      ? `Middle (${targetIdx})`
                      : `End (${n})`}
                </Button>
              ))}
              {n === 10 && (
                <Button
                  size="xs"
                  variant={clampedP === 3 ? "primary" : "outline"}
                  onClick={() => setP(3)}
                >
                  p = 3
                </Button>
              )}
            </div>

            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              <Button
                size="xs"
                variant={hasSpareCapacity ? "primary" : "outline"}
                onClick={() => setHasSpareCapacity((v) => !v)}
              >
                {hasSpareCapacity ? "Spare capacity (n < C)" : "Full (n == C)"}
              </Button>
              <Button
                size="xs"
                variant={storageMode === "dynamic" ? "primary" : "outline"}
                onClick={() =>
                  setStorageMode((m) => (m === "fixed" ? "dynamic" : "fixed"))
                }
              >
                {storageMode === "dynamic" ? "Dynamic 2x" : "Fixed"}
              </Button>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
              gap: "0.5rem",
            }}
          >
            <StatCard
              label="Shifts"
              value={blockedFixed ? "0" : String(cost.shifts)}
              description={blockedFixed ? "No shifts on overflow" : `S = ${n} - ${clampedP}`}
            />
            <StatCard
              label="Reads"
              value={String(reads)}
              description={needsExpand ? `${cost.shifts} shift + ${n} reloc` : "Suffix copy reads"}
            />
            <StatCard
              label="Writes"
              value={String(writes)}
              description={blockedFixed ? "Non-mutating failure" : "Shifts + reloc + insert"}
            />
            <StatCard
              label="Resulting capacity"
              value={String(resultingCapacity)}
              description={
                needsExpand ? `${relocationCopies} relocation copies` : "No allocation"
              }
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function DynamicGrowthExplorer({
  initialAppends = 17,
}: {
  initialAppends?: number
}) {
  const [appends, setAppends] = useState(initialAppends)
  const sim = useMemo(() => simulateDynamicGrowthSequence(appends), [appends])

  return (
    <Card variant="framed" data-testid="dynamic-growth-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Dynamic Growth &amp; Amortized Append Simulator
          </strong>
          <Badge tone="information">
            {appends} appends · C = {sim.finalCapacity}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
            {[4, 8, 16, 17, 32, 64].map((count) => (
              <Button
                key={count}
                size="xs"
                variant={appends === count ? "primary" : "outline"}
                onClick={() => setAppends(count)}
              >
                m = {count} appends
              </Button>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
              gap: "0.5rem",
            }}
          >
            <StatCard
              label="Final capacity"
              value={String(sim.finalCapacity)}
              description={`${sim.allocations} allocations from C=0`}
            />
            <StatCard
              label="Relocation copies"
              value={String(sim.totalRelocationCopies)}
              description="Geometric sum < 2m"
            />
            <StatCard
              label="Total element writes"
              value={String(sim.totalElementWrites)}
              description="Excludes empty slot init"
            />
            <StatCard
              label="Avg writes / append"
              value={sim.averageWritesPerAppend.toFixed(2)}
              description="Amortized Θ(1)"
            />
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.3rem",
              fontSize: "0.74rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {sim.steps
              .filter((s) => s.relocated)
              .map((s) => (
                <Badge key={s.appendIndex} tone="note">
                  Append #{s.appendIndex}: {s.oldCapacity} → {s.newCapacity} (copied{" "}
                  {s.relocationCopies})
                </Badge>
              ))}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ShiftDirectionComparison() {
  const demo = useMemo(
    () =>
      incorrectLeftToRightShiftDemo(ARRAY_INSERTION_CLASSIC_VALUES, 2, 35),
    [],
  )

  return (
    <Card variant="framed" data-testid="shift-direction-comparison">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Why Shifting Starts From the Right (Insert 35 @ index 2)
          </strong>
          <Badge tone="information">Teaching Comparison</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "0.75rem",
          }}
        >
          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Correct (Right to left)</strong>
                <Badge tone="success">Preserved</Badge>
              </div>
              {demo.correctSteps.map((s) => (
                <div key={s.stepNumber} style={{ fontSize: "0.76rem", fontVariantNumeric: "tabular-nums" }}>
                  <code>{s.operation}</code> → [
                  {s.slots.map((x) => (x === null ? "_" : x)).join(", ")}]
                </div>
              ))}
            </Stack>
          </InsetPanel>

          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Incorrect (Left to right)</strong>
                <Badge tone="warning">
                  Lost {demo.overwrittenValues.join(", ")}
                </Badge>
              </div>
              {demo.incorrectSteps.map((s) => (
                <div key={s.stepNumber} style={{ fontSize: "0.76rem", fontVariantNumeric: "tabular-nums" }}>
                  <code>{s.operation}</code> → [
                  {s.slots.map((x) => (x === null ? "_" : x)).join(", ")}]
                </div>
              ))}
            </Stack>
          </InsetPanel>
        </div>
      </CardContent>
    </Card>
  )
}

export function DeletionShiftDirectionComparison() {
  const demo = useMemo(
    () => incorrectRightToLeftShiftDemo(ARRAY_DELETION_CLASSIC_VALUES, 1),
    [],
  )

  return (
    <Card variant="framed" data-testid="deletion-shift-direction-comparison">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Why Deletion Shifting Starts From the Left (Delete index 1)
          </strong>
          <Badge tone="information">Teaching Comparison</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "0.75rem",
          }}
        >
          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Correct (Left to right)</strong>
                <Badge tone="success">Preserved</Badge>
              </div>
              {demo.correctSteps.map((s) => (
                <div key={s.stepNumber} style={{ fontSize: "0.76rem", fontVariantNumeric: "tabular-nums" }}>
                  <code>{s.operation}</code> → [
                  {s.slots.map((x) => (x === null ? "_" : x)).join(", ")}]
                </div>
              ))}
            </Stack>
          </InsetPanel>

          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Incorrect (Right to left)</strong>
                <Badge tone="warning">
                  Corrupted suffix
                </Badge>
              </div>
              {demo.incorrectSteps.map((s) => (
                <div key={s.stepNumber} style={{ fontSize: "0.76rem", fontVariantNumeric: "tabular-nums" }}>
                  <code>{s.operation}</code> → [
                  {s.slots.map((x) => (x === null ? "_" : x)).join(", ")}]
                </div>
              ))}
            </Stack>
          </InsetPanel>
        </div>
      </CardContent>
    </Card>
  )
}

export function DeletionCostExplorer({
  initialLength = 10,
  initialIndex = 3,
  initialCapacity = 16,
}: {
  initialLength?: number
  initialIndex?: number
  initialCapacity?: number
}) {
  const [n, setN] = useState(Math.max(1, initialLength))
  const [p, setP] = useState(Math.min(initialLength - 1, Math.max(0, initialIndex)))
  const [cap, setCap] = useState(Math.max(initialLength, initialCapacity))
  const [storageMode, setStorageMode] = useState<ArrayStorageMode>("dynamic")
  const [shrinkPolicy, setShrinkPolicy] = useState<ShrinkPolicy>("quarter-full")

  const clampedP = Math.min(n - 1, Math.max(0, p))
  const effCap = Math.max(n, cap)
  const cost = computeIndexedDeletionCost({
    n,
    p: clampedP,
    capacity: effCap,
    storageMode,
    shrinkPolicy,
  })
  const totalReads = cost.readsWithoutShrink + cost.relocationCopies
  const totalWrites = cost.writesWithoutShrink + cost.relocationCopies

  return (
    <Card variant="framed" data-testid="deletion-cost-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Indexed Deletion Cost &amp; Shrink Explorer
          </strong>
          <Badge tone="information">
            S = {n} - {clampedP} - 1 = {cost.shifts}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {[5, 10, 16].map((len) => (
              <Button
                key={len}
                size="xs"
                variant={n === len ? "primary" : "outline"}
                onClick={() => {
                  setN(len)
                  setP((prev) => Math.min(prev, len - 1))
                  setCap((prev) => Math.max(prev, len))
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
            {[n, 16, 32, 64].map((cOpt) => (
              <Button
                key={`cap-${cOpt}`}
                size="xs"
                variant={effCap === cOpt ? "primary" : "outline"}
                onClick={() => setCap(cOpt)}
              >
                C = {cOpt}
              </Button>
            ))}
            <Button
              size="xs"
              variant={storageMode === "dynamic" ? "primary" : "outline"}
              onClick={() =>
                setStorageMode((m) => (m === "fixed" ? "dynamic" : "fixed"))
              }
            >
              {storageMode === "dynamic" ? "Dynamic" : "Fixed"}
            </Button>
            {storageMode === "dynamic" && (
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

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
              gap: "0.5rem",
            }}
          >
            <StatCard
              label="Shifts"
              value={String(cost.shifts)}
              description="S = n - p - 1"
            />
            <StatCard
              label="Element reads"
              value={String(totalReads)}
              description="1 removed + S shifts (+ reloc)"
            />
            <StatCard
              label="Element writes / Clears"
              value={`${totalWrites} / 1`}
              description="Clears exclude value writes"
            />
            <StatCard
              label="Length / Capacity"
              value={`${cost.finalLength} / ${cost.targetCapacity}`}
              description={
                cost.shouldShrink
                  ? `Shrinks (${cost.relocationCopies} copies)`
                  : `Occupancy ${cost.occupancyPercentAfter}%`
              }
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function CompactionExplorer({
  initialValues = [4, 7, 4, 9, 4, 2],
  initialTarget = 4,
}: {
  initialValues?: readonly number[]
  initialTarget?: number
}) {
  const [rawArray, setRawArray] = useState(initialValues.join(", "))
  const [targetText, setTargetText] = useState(String(initialTarget))
  const [stepCursor, setStepCursor] = useState<number>(999)

  const parsedArr = useMemo(
    () =>
      parseNumericArrayText(rawArray, {
        minLength: 0,
        maxLength: 20,
        minValue: -999999,
        maxValue: 999999,
        integerOnly: true,
      }),
    [rawArray],
  )
  const parsedTarget = Number(targetText.trim())
  const validTarget =
    targetText.trim() !== "" &&
    Number.isFinite(parsedTarget) &&
    Number.isInteger(parsedTarget)

  const traceOutcome = useMemo(() => {
    if (!parsedArr.ok || !validTarget) return null
    const values = parsedArr.values
    return generateExecutionTrace(arrayDeletionAlgorithm, {
      values,
      capacity: Math.max(values.length, 4),
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      operation: { kind: "value", value: parsedTarget, occurrence: "all" },
    })
  }, [parsedArr, parsedTarget, validTarget])

  const events =
    traceOutcome && traceOutcome.ok ? traceOutcome.trace.events : []
  const clampedStep =
    events.length === 0 ? 0 : Math.min(stepCursor, events.length - 1)
  const finalState =
    traceOutcome && traceOutcome.ok ? traceOutcome.trace.finalState : null
  const activeEvent = events[clampedStep]

  const finalDel = finalState?.arrayDeletionState
  const activeStepInfo = finalDel?.history[clampedStep]

  return (
    <Card variant="framed" data-testid="compaction-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Canonical Stable Compaction Explorer (Read / Write Pointers)
          </strong>
          {finalDel && (
            <Badge tone="success">
              Result: [{finalDel.result?.updatedArray.join(", ") ?? ""}]
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-memory-config-bar">
            <label className="rabit-memory-config-field" style={{ flex: "1 1 200px" }}>
              <span>Array values</span>
              <Input
                value={rawArray}
                onChange={(e) => {
                  setRawArray(e.target.value)
                  setStepCursor(999)
                }}
                aria-label="Compaction explorer array"
              />
            </label>
            <label className="rabit-memory-config-field">
              <span>Remove target</span>
              <Input
                type="number"
                value={targetText}
                onChange={(e) => {
                  setTargetText(e.target.value)
                  setStepCursor(999)
                }}
                aria-label="Compaction explorer target"
              />
            </label>
          </div>

          {finalDel && finalState && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                  gap: "0.5rem",
                }}
              >
                <StatCard
                  label="Removed"
                  value={String(finalDel.result?.removedCount ?? 0)}
                  description={`Indices [${finalDel.result?.originalRemovedIndices.join(", ") ?? ""}]`}
                />
                <StatCard
                  label="Retained"
                  value={String(finalDel.logicalLength)}
                  description={`Out of ${finalDel.originalLength}`}
                />
                <StatCard
                  label="Compaction writes"
                  value={String(finalState.metrics.compactionWrites)}
                  description="Self-writes skipped"
                />
                <StatCard
                  label="Slot clears"
                  value={String(finalState.metrics.slotClears)}
                  description="Trailing slots emptied"
                />
              </div>

              {events.length > 0 && (
                <InsetPanel>
                  <Stack gap={8}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}>
                      <span style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                        Step {clampedStep + 1} / {events.length}:{" "}
                        {activeEvent?.explanation.summary ?? ""}
                      </span>
                      <div style={{ display: "flex", gap: "0.3rem" }}>
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={clampedStep <= 0}
                          onClick={() => setStepCursor(Math.max(0, clampedStep - 1))}
                        >
                          Prev
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={clampedStep >= events.length - 1}
                          onClick={() =>
                            setStepCursor(Math.min(events.length - 1, clampedStep + 1))
                          }
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                    {activeStepInfo && (
                      <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                        Phase: <code>{activeStepInfo.phase}</code> · R ={" "}
                        <strong>{activeStepInfo.readIndex}</strong> · W ={" "}
                        <strong>{activeStepInfo.writeIndex}</strong> · Op ={" "}
                        <code>{activeStepInfo.operation}</code>
                      </div>
                    )}
                  </Stack>
                </InsetPanel>
              )}
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function RepeatedDeletionComparison() {
  const [distribution, setDistribution] = useState<
    "all-matching" | "alternating" | "sparse"
  >("alternating")
  const [length, setLength] = useState(12)

  const sampleValues = useMemo(() => {
    if (distribution === "all-matching") {
      return Array.from({ length }, () => 4)
    }
    if (distribution === "alternating") {
      return Array.from({ length }, (_, idx) => (idx % 2 === 0 ? 4 : 7))
    }
    return Array.from({ length }, (_, idx) => (idx === 0 ? 4 : idx * 3 + 1))
  }, [distribution, length])

  const row = useMemo(
    () => compareRepeatedDeletionVsCompaction(sampleValues, 4),
    [sampleValues],
  )

  return (
    <Card variant="framed" data-testid="repeated-deletion-comparison">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Repeated Indexed Deletion vs. Single-Pass Compaction (Target = 4)
          </strong>
          <Badge tone="success">
            {row.writeReductionPercent}% fewer value writes
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {(
              [
                ["all-matching", "All matching"],
                ["alternating", "Alternating matches"],
                ["sparse", "First element only"],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                size="xs"
                variant={distribution === key ? "primary" : "outline"}
                onClick={() => setDistribution(key)}
              >
                {label}
              </Button>
            ))}
            {[6, 12, 24].map((len) => (
              <Button
                key={len}
                size="xs"
                variant={length === len ? "primary" : "outline"}
                onClick={() => setLength(len)}
              >
                n = {len}
              </Button>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "0.5rem",
            }}
          >
            <StatCard
              label="Repeated shifts / writes"
              value={`${row.repeatedShifts} shifts · ${row.repeatedWrites} writes`}
              description="O(n^2) quadratic worst-case shifting"
            />
            <StatCard
              label="Compaction writes"
              value={`${row.compactionWrites} writes`}
              description={`${row.compactionReads} scan reads · ${row.compactionClears} clears`}
            />
            <StatCard
              label="Surviving elements"
              value={`${row.remainingLength} kept (${row.removedCount} removed)`}
              description="Shrinking disabled for fair shift comparison"
            />
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function CapacityShrinkingExplorer() {
  const [ops, setOps] = useState<("append" | "delete-last")[]>([
    "append",
    "append",
    "append",
    "append",
    "append",
  ])
  const [shrinkEnabled, setShrinkEnabled] = useState(true)

  const summary = useMemo(
    () =>
      simulateDynamicCapacityOperations(ops, {
        initialCapacity: 0,
        initialLength: 0,
        shrinkPolicy: shrinkEnabled ? "quarter-full" : "disabled",
      }),
    [ops, shrinkEnabled],
  )

  const occupancyPct =
    summary.finalCapacity === 0
      ? 0
      : Math.round((summary.finalLength / summary.finalCapacity) * 100)

  return (
    <Card variant="framed" data-testid="capacity-shrinking-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.95rem" }}>
            Dynamic Growth &amp; Quarter-Full Shrinking Simulator
          </strong>
          <Badge tone="information">
            Length {summary.finalLength} / Capacity {summary.finalCapacity} ({occupancyPct}%)
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            <Button
              size="xs"
              variant="primary"
              disabled={summary.finalLength >= 64}
              onClick={() => setOps((prev) => [...prev, "append"])}
            >
              + Append element
            </Button>
            <Button
              size="xs"
              variant="outline"
              disabled={summary.finalLength <= 0}
              onClick={() => setOps((prev) => [...prev, "delete-last"])}
            >
              - Delete last
            </Button>
            <Button
              size="xs"
              variant={shrinkEnabled ? "primary" : "outline"}
              onClick={() => setShrinkEnabled((v) => !v)}
            >
              {shrinkEnabled ? "Quarter-full shrink: ON" : "Shrink: OFF"}
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() =>
                setOps(["append", "append", "append", "append", "append"])
              }
            >
              Reset (n=5, C=8)
            </Button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
              gap: "0.5rem",
            }}
          >
            <StatCard
              label="Length / Capacity"
              value={`${summary.finalLength} / ${summary.finalCapacity}`}
              description={`Occupancy ${occupancyPct}%`}
            />
            <StatCard
              label="Expansions / Shrinks"
              value={`${summary.expansions} / ${summary.shrinks}`}
              description={`${summary.allocations} allocations`}
            />
            <StatCard
              label="Relocation copies"
              value={String(summary.totalRelocationCopies)}
              description="Across all resize steps"
            />
            <StatCard
              label="Slot clears"
              value={String(summary.totalSlotClears)}
              description="Tail clears on delete"
            />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {summary.steps
              .filter((s) => s.resized)
              .map((s) => (
                <Badge
                  key={s.operationIndex}
                  tone={s.resizeDirection === "shrink" ? "success" : "information"}
                >
                  Op #{s.operationIndex} ({s.kind}): C {s.oldCapacity} →{" "}
                  {s.newCapacity} ({s.relocationCopies} copies)
                </Badge>
              ))}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}


