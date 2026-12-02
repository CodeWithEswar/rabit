"use client"

import {
  BUCKET_MAX_COUNT,
  BUCKET_MIN_COUNT,
  BUCKET_SORT_GUIDED_INPUT,
  BUCKET_SORT_STABILITY_INPUT,
  BUCKET_SORT_WORST_CASE_INPUT,
  computeAutoBucketCount,
  computeDistributionAnalysis,
  formatBucketBoundaryLabel,
  generatePresetArray,
  type BucketState,
  type InputPresetId,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Button, DropdownMenu } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  ALGO_CHART_AXIS_TICK,
  ALGO_CHART_CURSOR,
  AlgorithmBarGradients,
  AlgorithmChartTooltip,
} from "../../components/algorithm-chart-tooltip"

export type BucketVisualViewMode =
  | "full"
  | "partition"
  | "distribution"
  | "density"
  | "local-sort"
  | "collection"

const BUCKET_PHASE_STEPS = [
  { id: "scanning-range", code: "01", label: "Range" },
  { id: "partitioning-range", code: "02", label: "Partition" },
  { id: "distributing", code: "03", label: "Distribute" },
  { id: "sorting-buckets", code: "04", label: "Local Sort" },
  { id: "collecting", code: "05", label: "Collect" },
  { id: "completed", code: "06", label: "Done" },
] as const

const BUCKET_COUNTS = Array.from(
  { length: BUCKET_MAX_COUNT - BUCKET_MIN_COUNT + 1 },
  (_, index) => BUCKET_MIN_COUNT + index,
)

const BUCKET_PREVIEW_SIZE = 4

function BucketVessel({
  bucket,
  active,
  selected,
  onToggle,
}: {
  bucket: BucketState
  active: boolean
  selected: boolean
  onToggle: () => void
}) {
  const itemCount = bucket.elements.filter((item) => item !== null).length
  const range = formatBucketBoundaryLabel(bucket)
  const remaining = bucket.elements.length - BUCKET_PREVIEW_SIZE

  return (
    <button
      type="button"
      className="rabit-bucket-card"
      aria-pressed={selected}
      aria-label={`${bucket.id}, ${range}, ${itemCount} ${itemCount === 1 ? "item" : "items"}, ${bucket.status}`}
      data-status={bucket.status}
      data-active={active || undefined}
      data-selected={selected || undefined}
      onClick={onToggle}
    >
      <span className="rabit-bucket-card-head">
        <strong>{bucket.id}</strong>
        <span className="rabit-bucket-status-pill">{bucket.status}</span>
      </span>
      <span className="rabit-bucket-vessel">
        <span className="rabit-bucket-vessel-rim" aria-hidden="true" />
        <span className="rabit-bucket-elements-list">
          {bucket.elements.length === 0 && (
            <span className="rabit-bucket-empty-label">
              {bucket.emptyDomain ? "Empty domain" : "No items"}
            </span>
          )}
          {bucket.elements.slice(0, BUCKET_PREVIEW_SIZE).map((slot, index) =>
            slot ? (
              <span key={slot.id} className="rabit-bucket-token">
                {slot.value}
                <sup>#{slot.initialIndex}</sup>
              </span>
            ) : (
              <span key={`hole-${index}`} className="rabit-bucket-hole-pill">
                Hole
              </span>
            ),
          )}
          {remaining > 0 && (
            <span className="rabit-bucket-token">+{remaining}</span>
          )}
        </span>
      </span>
      <span className="rabit-bucket-card-meta">
        <span>{range}</span>
        <span>
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </span>
    </button>
  )
}

export function BucketPipelineCanvas({
  state,
  mode = "full",
  onSelectVariant,
  onLoadDataset,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  mode?: BucketVisualViewMode
  onSelectVariant?: (variantId: string) => void
  onLoadDataset?: (
    presetId: InputPresetId,
    values: number[],
    variantId?: string,
  ) => void
  onSeekStep?: (stepIndex: number) => void
}) {
  const [selectedInspectBucketIdx, setSelectedInspectBucketIdx] = useState<
    number | null
  >(null)

  const bs = state.bucketState
  if (!bs) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Bucket Sort buffers initialize once integer keys are staged.
      </p>
    )
  }

  const n = bs.input.length
  const autoK = computeAutoBucketCount(n)
  const bucketCountLabel = `${bs.bucketCount} ${bs.bucketCount === 1 ? "bucket" : "buckets"}`
  const selectedCountLabel =
    bs.configMode === "auto" ? `Auto (${autoK})` : bucketCountLabel
  const analysis = computeDistributionAnalysis(bs.buckets, bs.distributedCount)

  const selectedBucket =
    selectedInspectBucketIdx === null
      ? undefined
      : bs.buckets[selectedInspectBucketIdx]
  const activeIndex =
    bs.nestedExecution?.context.bucketIndex ?? bs.activeBucketIndex
  const inspectedBucket =
    selectedBucket ?? (activeIndex === null ? null : bs.buckets[activeIndex])
  const inspectedExecution =
    bs.nestedExecution?.context.bucketIndex === inspectedBucket?.index
      ? bs.nestedExecution
      : null
  const mapping =
    bs.phase === "distributing" &&
    bs.mappingEquation &&
    bs.mappedBucketIndex !== null
      ? `${bs.mappingEquation} → B${bs.mappedBucketIndex}`
      : null
  const stageMessage =
    bs.nestedExecution?.lastLocalSummary ??
    mapping ??
    bs.collectionSummary ??
    state.lastExplanation

  const densityChartData = bs.buckets.map((bucket) => ({
    label: bucket.id,
    count: bucket.elements.filter((el) => el !== null).length,
    range: formatBucketBoundaryLabel(bucket),
    active: bs.activeBucketIndex === bucket.index,
  }))

  const showPartition =
    mode === "full" || mode === "partition" || mode === "distribution"
  const showDistribution =
    mode === "full" || mode === "distribution" || mode === "local-sort"
  const showDensity = mode === "full" || mode === "density"
  const showLocal =
    mode === "full" ||
    mode === "local-sort" ||
    Boolean(selectedBucket && (showPartition || showDistribution))
  const showCollection = mode === "full" || mode === "collection"

  return (
    <div className="rabit-sort-pipeline">
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Bucket Sort controls"
      >
        <div className="rabit-sort-stage-heading">
          <h3>Bucket setup</h3>
          <span>
            {n} values · {bucketCountLabel}
          </span>
        </div>

        {(onSelectVariant || onLoadDataset) && (
          <div className="rabit-sort-controls">
            {onSelectVariant && (
              <div className="rabit-sort-control">
                <span>Bucket count</span>
                <DropdownMenu
                  trigger={
                    <Button
                      className="rabit-sort-menu-trigger"
                      variant="outline"
                      aria-label={`Bucket count, ${selectedCountLabel}`}
                      trailing={<Icon name="chevron" size={16} />}
                    >
                      {selectedCountLabel}
                    </Button>
                  }
                  actions={[
                    {
                      id: "auto",
                      label: `Auto (${autoK})`,
                      checked: bs.configMode === "auto",
                      onSelect: () => onSelectVariant("auto"),
                    },
                    ...BUCKET_COUNTS.map((count) => ({
                      id: String(count),
                      label: count === 1 ? "1 bucket" : `${count} buckets`,
                      checked:
                        bs.configMode === "manual" && bs.bucketCount === count,
                      onSelect: () => onSelectVariant(`buckets-${count}`),
                    })),
                  ]}
                />
              </div>
            )}
            {onLoadDataset && (
              <div className="rabit-sort-control">
                <span>Dataset</span>
                <DropdownMenu
                  trigger={
                    <Button
                      className="rabit-sort-menu-trigger"
                      variant="outline"
                      trailing={<Icon name="chevron" size={16} />}
                    >
                      Load preset
                    </Button>
                  }
                  actions={[
                    {
                      id: "classic-bucket",
                      label: "Classic",
                      onSelect: () =>
                        onLoadDataset(
                          "classic-bucket",
                          [...BUCKET_SORT_GUIDED_INPUT],
                          "buckets-5",
                        ),
                    },
                    {
                      id: "uniform",
                      label: "Uniform",
                      onSelect: () =>
                        onLoadDataset(
                          "uniform",
                          generatePresetArray({
                            preset: "uniform",
                            length: 16,
                            minValue: 0,
                            maxValue: 99,
                            seed: 2026,
                          }),
                          "auto",
                        ),
                    },
                    {
                      id: "clustered",
                      label: "Clustered",
                      onSelect: () =>
                        onLoadDataset(
                          "clustered",
                          generatePresetArray({
                            preset: "clustered",
                            length: 14,
                            minValue: 0,
                            maxValue: 100,
                            seed: 77,
                          }),
                          "buckets-5",
                        ),
                    },
                    {
                      id: "high-duplicates",
                      label: "Stability",
                      onSelect: () =>
                        onLoadDataset(
                          "high-duplicates",
                          [...BUCKET_SORT_STABILITY_INPUT],
                          "buckets-4",
                        ),
                    },
                    {
                      id: "single-bucket",
                      label: "Single bucket",
                      onSelect: () =>
                        onLoadDataset(
                          "single-bucket",
                          [...BUCKET_SORT_WORST_CASE_INPUT],
                          "buckets-1",
                        ),
                    },
                  ]}
                />
              </div>
            )}
          </div>
        )}

        <ol
          className="rabit-sort-phases"
          aria-label="Bucket Sort phases"
          role="list"
        >
          {BUCKET_PHASE_STEPS.map((phase) => {
            const active =
              bs.phase === phase.id ||
              (phase.id === "partitioning-range" &&
                bs.phase === "allocating-buckets")
            return (
              <li key={phase.id} aria-current={active ? "step" : undefined}>
                <span aria-hidden="true">{phase.code}</span>
                {phase.label}
              </li>
            )
          })}
        </ol>

        {stageMessage && (
          <p className="rabit-sort-operation">{stageMessage}</p>
        )}
      </section>

      {/* Stage 1: Numeric Range Partition & Mapping Inspector */}
      {showPartition && bs.buckets.length > 0 ? (
        <section
          aria-label="Range partition boundaries"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "0.4rem",
            }}
          >
            <span className="rabit-algo-section-kicker">
              Equal-Width Integer Domain Partitioning [{bs.minValue}..
              {bs.maxValue}]
            </span>
            {mapping ? (
              <span className="rabit-algo-badge">{bs.mappingEquation}</span>
            ) : null}
          </div>

          <div className="rabit-bucket-partition-strip">
            {bs.buckets.map((bucket) => {
              const isMapped = bs.mappedBucketIndex === bucket.index
              const isSelected = selectedInspectBucketIdx === bucket.index
              return (
                <button
                  key={bucket.id}
                  type="button"
                  className="rabit-bucket-range-segment"
                  aria-pressed={isSelected}
                  data-active={isMapped ? "true" : "false"}
                  data-empty-domain={bucket.emptyDomain ? "true" : "false"}
                  data-selected={isSelected ? "true" : "false"}
                  onClick={() =>
                    setSelectedInspectBucketIdx((prev) =>
                      prev === bucket.index ? null : bucket.index,
                    )
                  }
                >
                  <span className="rabit-bucket-range-id">{bucket.id}</span>
                  <span className="rabit-bucket-range-bounds">
                    {formatBucketBoundaryLabel(bucket)}
                  </span>
                  <span className="rabit-bucket-range-occ">
                    n={bucket.elements.filter((x) => x !== null).length}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* Stage 2: Original Input + Bucket Grid */}
      {showDistribution ? (
        <section
          aria-label="Input array and bucket grid"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "0.4rem",
            }}
          >
            <span className="rabit-algo-section-kicker">
              Bucket distribution
            </span>
            <span
              style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}
            >
              Select a bucket to inspect its values.
            </span>
          </div>

          {/* Original Read-Only Input Strip */}
          <div className="rabit-bucket-input-strip">
            {bs.input.map((item, idx) => {
              const isCurrentInput = bs.activeInputIndex === idx
              const alreadyDistributed =
                bs.distributedCount > idx ||
                bs.phase === "sorting-buckets" ||
                bs.phase === "collecting" ||
                bs.phase === "completed"
              return (
                <div
                  key={item.id}
                  className="rabit-bucket-input-chip"
                  data-active={isCurrentInput ? "true" : "false"}
                  data-distributed={alreadyDistributed ? "true" : "false"}
                >
                  <span className="rabit-bucket-chip-val">{item.value}</span>
                  <sup style={{ opacity: 0.72 }}>#{item.initialIndex}</sup>
                </div>
              )
            })}
          </div>

          {/* Dynamic Bucket Grid */}
          {bs.buckets.length > 0 ? (
            <div className="rabit-bucket-grid">
              {bs.buckets.map((bucket) => (
                <BucketVessel
                  key={bucket.id}
                  bucket={bucket}
                  active={bs.activeBucketIndex === bucket.index}
                  selected={selectedBucket?.index === bucket.index}
                  onToggle={() =>
                    setSelectedInspectBucketIdx((previous) =>
                      previous === bucket.index ? null : bucket.index,
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <p
              style={{
                margin: 0,
                fontSize: "0.78rem",
                color: "var(--text-secondary)",
              }}
            >
              Buckets allocate dynamically once min and max range bounds are
              computed.
            </p>
          )}
        </section>
      ) : null}

      {/* Stage 3: Nested Insertion Sort Workspace & Bucket Detail Inspector */}
      {showLocal && inspectedBucket ? (
        <section
          aria-label="Nested local Insertion Sort workspace"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.45rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                flexWrap: "wrap",
              }}
            >
              <span className="rabit-algo-section-kicker">
                Local insertion sort · {inspectedBucket.id}
              </span>
              {inspectedExecution ? (
                <span className="rabit-algo-badge">
                  Pass {inspectedExecution.activeLocalPass}/
                  {inspectedExecution.totalLocalPasses}
                </span>
              ) : (
                <span className="rabit-algo-badge">
                  {inspectedBucket.status}
                </span>
              )}
            </div>

            {inspectedExecution?.heldKey && (
              <div
                className="rabit-bucket-held-key"
                data-testid="bucket-local-held-key"
              >
                <span>HELD KEY</span>
                <strong>
                  {inspectedExecution.heldKey.value}
                  <sup>#{inspectedExecution.heldKey.initialIndex}</sup>
                </strong>
              </div>
            )}
          </div>

          {(() => {
            const targetBucket = inspectedBucket

            if (targetBucket.elements.length < 2) {
              return (
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {targetBucket.id} ({formatBucketBoundaryLabel(targetBucket)})
                  holds {targetBucket.elements.length} element(s):{" "}
                  <strong>No local sorting required</strong>.
                </p>
              )
            }

            const activeCmp = inspectedExecution?.comparingIndices ?? null
            const activeShift = inspectedExecution?.activeShiftIndices ?? null
            const holeIdx = inspectedExecution?.holeIndex ?? null

            return (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.55rem",
                }}
              >
                <div className="rabit-bucket-slot-grid">
                  {targetBucket.elements.map((slot, lIdx) => {
                    const isSortedPrefix =
                      lIdx < targetBucket.sortedPrefixLength && holeIdx !== lIdx
                    const isCmp =
                      activeCmp !== null &&
                      (activeCmp[0] === lIdx || activeCmp[1] === lIdx)
                    const isShifted =
                      activeShift !== null && activeShift[1] === lIdx
                    const isHole = slot === null || holeIdx === lIdx

                    return (
                      <div
                        key={`local-${targetBucket.id}-${lIdx}`}
                        className="rabit-bucket-local-slot"
                        data-hole={isHole ? "true" : "false"}
                        data-comparing={isCmp ? "true" : "false"}
                        data-shifted={isShifted ? "true" : "false"}
                        data-sorted={isSortedPrefix ? "true" : "false"}
                      >
                        <span style={{ fontSize: "0.66rem", opacity: 0.72 }}>
                          local[{lIdx}]
                        </span>
                        {slot ? (
                          <strong style={{ fontSize: "0.95rem" }}>
                            {slot.value}
                            <sup style={{ fontSize: "0.65rem", opacity: 0.72 }}>
                              #{slot.initialIndex}
                            </sup>
                          </strong>
                        ) : (
                          <span
                            style={{
                              fontSize: "0.74rem",
                              fontStyle: "italic",
                              color: "var(--accent-primary)",
                            }}
                          >
                            empty hole
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.6rem",
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  <span>Local comparisons: {targetBucket.comparisons}</span>
                  <span>Local shifts: {targetBucket.shifts}</span>
                  <span>Local insertions: {targetBucket.insertions}</span>
                  <span>
                    Encounter order:{" "}
                    {targetBucket.initialDistributionOrder
                      .map((x) => `${x.value}#${x.initialIndex}`)
                      .join(", ")}
                  </span>
                </div>

                {targetBucket.passHistory.length > 0 && onSeekStep ? (
                  <div
                    style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}
                  >
                    {targetBucket.passHistory.map((p) => (
                      <button
                        key={`${targetBucket.id}-pass-${p.stepIndex}`}
                        type="button"
                        className="rabit-algo-chip-btn"
                        onClick={() => onSeekStep(p.stepIndex)}
                      >
                        Pass {p.passNumber}: ins {p.keyValue} @ [
                        {p.insertionIndex}]
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })()}
        </section>
      ) : null}

      {/* Stage 4: Distribution Density Histogram (Element Counts) */}
      {showDensity && bs.buckets.length > 0 ? (
        <section
          aria-label="Bucket density histogram"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "0.4rem",
            }}
          >
            <span className="rabit-algo-section-kicker">
              Bucket Occupancy Density (Element Counts n_i)
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              <span className="rabit-algo-badge">
                Avg n/k: {analysis.averageOccupancy}
              </span>
              <span className="rabit-algo-badge">
                Max: {analysis.maxOccupancy}
              </span>
              <span className="rabit-algo-badge">
                Variance: {analysis.occupancyVariance}
              </span>
              <span className="rabit-algo-badge">
                Worst-case cmp bound: {analysis.worstCaseLocalComparisonsBound}
              </span>
            </div>
          </div>

          <div style={{ width: "100%", height: 175 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={densityChartData}
                margin={{ top: 10, right: 12, left: -14, bottom: 2 }}
              >
                <AlgorithmBarGradients idPrefix="bucket-density" />
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  strokeOpacity={0.55}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={ALGO_CHART_AXIS_TICK}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={ALGO_CHART_AXIS_TICK}
                />
                <Tooltip
                  cursor={ALGO_CHART_CURSOR}
                  content={({ active, label, payload }) => (
                    <AlgorithmChartTooltip
                      active={active}
                      label={label}
                      payload={payload}
                      formatTitle={(lbl, datum) => ({
                        title: `Bucket ${String(lbl ?? "")}`,
                        badge:
                          typeof datum?.range === "string"
                            ? datum.range
                            : undefined,
                      })}
                    />
                  )}
                />
                <Bar
                  dataKey="count"
                  name="Occupancy"
                  maxBarSize={44}
                  radius={[6, 6, 0, 0]}
                >
                  {densityChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.active
                          ? "url(#bucket-density-highlight)"
                          : "url(#bucket-density-primary)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      ) : null}

      {/* Stage 5: Ordered Output Collection */}
      {showCollection ? (
        <section
          aria-label="Ordered bucket collection output"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "0.4rem",
            }}
          >
            <span className="rabit-algo-section-kicker">
              Ordered Collection Output ({bs.collectedCount}/{n})
            </span>
            {bs.phase === "completed" ? (
              <span
                className="rabit-algo-badge"
                style={{ color: "var(--accent-primary)", fontWeight: 650 }}
              >
                Global order & stability verified
              </span>
            ) : null}
          </div>

          <div className="rabit-bucket-slot-grid">
            {Array.from({ length: n }, (_, idx) => {
              const slot = bs.output[idx]
              const isJustCollected = bs.activeOutputIndex === idx
              return (
                <div
                  key={`bucket-out-${idx}`}
                  className="rabit-radix-output-slot"
                  data-filled={slot ? "true" : "false"}
                  data-active={isJustCollected ? "true" : "false"}
                >
                  <div className="rabit-radix-element-top">
                    <span>out[{idx}]</span>
                    {slot ? (
                      <span className="rabit-radix-origin-tag">
                        #{slot.initialIndex}
                      </span>
                    ) : null}
                  </div>
                  {slot ? (
                    <div className="rabit-radix-decimal-value">
                      {slot.value}
                    </div>
                  ) : (
                    <div
                      style={{
                        fontSize: "0.74rem",
                        color: "var(--text-tertiary)",
                        padding: "0.35rem 0",
                      }}
                    >
                      empty
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ) : null}
    </div>
  )
}
