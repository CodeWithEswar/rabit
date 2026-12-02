"use client"

import {
  mapCountIndexToValue,
  mapValueToCountIndex,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { useState } from "react"
import {
  ALGO_CHART_AXIS_TICK,
  ALGO_CHART_CURSOR,
  AlgorithmBarGradients,
  AlgorithmChartTooltip,
} from "../../components/algorithm-chart-tooltip"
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

export type CountingVisualViewMode =
  "full" | "histogram" | "prefix" | "placement"

type HistogramDatasetMode = "frequencies" | "cumulative" | "cursors"

const PHASE_STEPS = [
  { id: "scanning-range", code: "1", label: "Range" },
  { id: "counting-frequencies", code: "2", label: "Count" },
  { id: "calculating-prefix-sums", code: "3", label: "Prefix" },
  { id: "placing-elements", code: "4", label: "Place" },
  { id: "completed", code: "5", label: "Done" },
] as const

export function CountingPipelineCanvas({
  state,
  mode = "full",
}: {
  state: UniversalVisualizationState
  mode?: CountingVisualViewMode
}) {
  const [countLabelMode, setCountLabelMode] = useState<"value" | "index">(
    "value",
  )
  const [histogramMode, setHistogramMode] =
    useState<HistogramDatasetMode>("frequencies")
  const [hoveredKeyIndex, setHoveredKeyIndex] = useState<number | null>(null)

  const cs = state.countingState
  if (!cs) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Counting Sort buffers initialize once integer keys are staged.
      </p>
    )
  }

  const n = cs.input.length
  if (n === 0) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Empty input [] — returns [] immediately with zero count or output
        allocations.
      </p>
    )
  }

  const minVal = cs.min ?? 0
  const maxVal = cs.max ?? minVal
  const rangeK = cs.range
  const isHistogramVisible = mode === "full" || mode === "histogram"
  const isPrefixVisible = mode === "full" || mode === "prefix"
  const isPlacementVisible = mode === "full" || mode === "placement"

  // Determine effective histogram series strictly respecting canonical vs metadata state
  const effectiveHistogramSource: HistogramDatasetMode =
    cs.phase === "counting-frequencies" || cs.phase === "initializing-counts"
      ? "frequencies"
      : cs.phase === "calculating-prefix-sums" && histogramMode === "cursors"
        ? "cumulative"
        : histogramMode

  const histogramValues: number[] = cs.counts.map((c, idx) => {
    if (effectiveHistogramSource === "frequencies") {
      return cs.originalFrequencies[idx] ?? c
    }
    if (effectiveHistogramSource === "cumulative") {
      return cs.completedPrefixSnapshot.length === cs.counts.length
        ? (cs.completedPrefixSnapshot[idx] ?? c)
        : c
    }
    return c
  })

  const histogramChartData = histogramValues.map((val, idx) => ({
    keyLabel: String(mapCountIndexToValue(idx, minVal)),
    bufIdx: idx,
    value: val,
    active: cs.countIndex === idx || hoveredKeyIndex === idx,
    zero: val === 0,
  }))

  const inspectedSlot =
    hoveredKeyIndex ?? cs.countIndex ?? (cs.counts.length > 0 ? 0 : null)
  const inspectedKeyVal =
    inspectedSlot !== null && cs.min !== null
      ? mapCountIndexToValue(inspectedSlot, cs.min)
      : null
  const operation = cs.lastPlacementNote
    ? `Placement: ${cs.lastPlacementNote}`
    : cs.lastPrefixEquation
      ? `Prefix sum: ${cs.lastPrefixEquation}`
      : cs.lastMappingNote
        ? `Offset mapping: ${cs.lastMappingNote}`
        : null

  return (
    <div
      className="rabit-sort-pipeline"
      role="region"
      aria-label="Counting Sort synchronized buffers and histogram"
    >
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Counting Sort setup"
      >
        <div className="rabit-sort-stage-heading">
          <h3>Counting Sort</h3>
          <span>
            {n} values · {cs.distinctCount} distinct
          </span>
        </div>

        <ol
          className="rabit-sort-phases"
          aria-label="Counting Sort phase progress"
          role="list"
        >
          {PHASE_STEPS.map((step) => {
            const active =
              cs.phase === step.id ||
              (step.id === "scanning-range" &&
                (cs.phase === "ready" || cs.phase === "initializing-counts")) ||
              (step.id === "placing-elements" &&
                cs.phase === "allocating-output")
            return (
              <li key={step.id} aria-current={active ? "step" : undefined}>
                <span aria-hidden="true">{step.code}</span>
                {step.label}
              </li>
            )
          })}
        </ol>

        {rangeK > 0 && (
          <div className="rabit-sort-stage-facts">
            <span>
              Keys [{minVal}..{maxVal}]
            </span>
            <span>{rangeK} count slots</span>
            {rangeK > n * 2 && (
              <span>{(rangeK / n).toFixed(1)}× sparse range</span>
            )}
          </div>
        )}

        {operation && (
          <p
            className="rabit-sort-operation"
            data-testid="counting-equation-bar"
          >
            {operation}
          </p>
        )}
      </section>

      {/* 1. Original Input Buffer (Read-only responsive grid) */}
      <div className="rabit-algo-card rabit-sort-stage">
        <div className="rabit-radix-section-head">
          <span className="rabit-algo-section-kicker">
            Input array · {n} {n === 1 ? "slot" : "slots"}
          </span>
          <span className="rabit-radix-section-sub">
            Stable placement scans right to left.
          </span>
        </div>

        <div className="rabit-counting-grid" data-testid="counting-input-row">
          {cs.input.map((el, idx) => {
            const isActive = cs.inputIndex === idx
            const isProcessedInFreq =
              cs.phase === "counting-frequencies" &&
              idx < cs.processedInputCount
            return (
              <div key={el.id} className="rabit-counting-cell-col">
                <div
                  className="rabit-heap-array-cell rabit-counting-cell-box"
                  data-role={
                    isActive
                      ? "parent"
                      : isProcessedInFreq
                        ? "comparing"
                        : "default"
                  }
                  aria-label={`Input slot ${idx}, value ${el.value}, original index #${el.initialIndex}`}
                >
                  <span style={{ fontSize: "0.94rem", fontWeight: 700 }}>
                    {el.value}
                  </span>
                  <span style={{ fontSize: "0.64rem", opacity: 0.68 }}>
                    #{el.initialIndex}
                  </span>
                </div>
                <div className="rabit-counting-cell-meta">
                  <span>[{idx}]</span>
                  {(isActive || isProcessedInFreq) && (
                    <span>{isActive ? "Active" : "Counted"}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2. Count / Prefix / Placement Cursor Buffer + Recharts Histogram */}
      {cs.counts.length > 0 && (
        <div className="rabit-algo-card rabit-sort-stage">
          <div className="rabit-radix-section-head">
            <span className="rabit-algo-section-kicker">
              Count Array ({cs.countSemanticMode.replace("-", " ")} · k ={" "}
              {rangeK})
            </span>

            <div
              className="rabit-counting-segmented-2"
              role="group"
              aria-label="Count label mode"
            >
              <button
                type="button"
                className="rabit-radix-base-btn"
                data-active={countLabelMode === "value" ? "true" : "false"}
                aria-pressed={countLabelMode === "value"}
                onClick={() => setCountLabelMode("value")}
              >
                Keys [{minVal}..{maxVal}]
              </button>
              <button
                type="button"
                className="rabit-radix-base-btn"
                data-active={countLabelMode === "index" ? "true" : "false"}
                aria-pressed={countLabelMode === "index"}
                onClick={() => setCountLabelMode("index")}
              >
                Indices [0..{rangeK - 1}]
              </button>
            </div>
          </div>

          <div
            className="rabit-counting-grid"
            data-testid="counting-count-row"
            data-dense={cs.counts.length > 32 || undefined}
            data-native-scrollbar="compact"
            role={cs.counts.length > 32 ? "region" : undefined}
            aria-label={
              cs.counts.length > 32 ? "Count buffer slots" : undefined
            }
            tabIndex={cs.counts.length > 32 ? 0 : undefined}
          >
            {cs.counts.map((cVal, cIdx) => {
              const keyVal = mapCountIndexToValue(cIdx, minVal)
              const isTargetCount = cs.countIndex === cIdx
              const isPrefixLeft = cs.activePrefixLeftIndex === cIdx
              const isPrefixRight = cs.activePrefixRightIndex === cIdx
              const isInspected = inspectedSlot === cIdx

              let role = "default"
              let tag = ""
              if (isPrefixLeft) {
                role = "swapping"
                tag = "PREV"
              } else if (isPrefixRight) {
                role = "parent"
                tag = "+CURR"
              } else if (isTargetCount) {
                role = "comparing"
                tag =
                  cs.countSemanticMode === "placement-cursors"
                    ? "CURSOR"
                    : "MAP"
              }

              return (
                <div key={cIdx} className="rabit-counting-cell-col">
                  <button
                    type="button"
                    className="rabit-heap-array-cell rabit-counting-cell-box"
                    data-role={role}
                    data-inspected={isInspected ? "true" : undefined}
                    onClick={() =>
                      setHoveredKeyIndex((cur) => (cur === cIdx ? null : cIdx))
                    }
                    onMouseEnter={() => setHoveredKeyIndex(cIdx)}
                    onMouseLeave={() => setHoveredKeyIndex(null)}
                    aria-label={`Count buffer index ${cIdx}, represented key ${keyVal}, value ${cVal}`}
                  >
                    <span style={{ fontSize: "0.94rem", fontWeight: 700 }}>
                      {cVal}
                    </span>
                    <span style={{ fontSize: "0.62rem", opacity: 0.72 }}>
                      {countLabelMode === "value"
                        ? `key ${keyVal}`
                        : `idx ${cIdx}`}
                    </span>
                  </button>
                  <div className="rabit-counting-cell-meta">
                    <span>
                      {countLabelMode === "value"
                        ? `idx ${cIdx}`
                        : `key ${keyVal}`}
                    </span>
                    {tag && <span>{tag}</span>}
                  </div>
                </div>
              )
            })}
          </div>

          {inspectedSlot !== null && inspectedKeyVal !== null && (
            <div
              className="rabit-heap-boundary-legend"
              data-testid="counting-offset-mapper"
            >
              <span>
                Mapping:{" "}
                <strong>
                  {inspectedKeyVal} - ({minVal}) ={" "}
                  {mapValueToCountIndex(inspectedKeyVal, minVal)}
                </strong>
              </span>
              <span>·</span>
              <span>
                Freq:{" "}
                <strong>{cs.originalFrequencies[inspectedSlot] ?? 0}</strong>
              </span>
              {cs.completedPrefixSnapshot.length > 0 && (
                <>
                  <span>·</span>
                  <span>
                    Prefix sum:{" "}
                    <strong>
                      {cs.completedPrefixSnapshot[inspectedSlot] ?? 0}
                    </strong>
                  </span>
                </>
              )}
            </div>
          )}

          {/* Premium Responsive Recharts Histogram */}
          {isHistogramVisible && (
            <div className="rabit-counting-histogram-wrap">
              <div className="rabit-radix-section-head">
                <span className="rabit-algo-kicker">
                  Frequency Histogram ({effectiveHistogramSource})
                </span>
                <div
                  className="rabit-counting-segmented-3"
                  role="group"
                  aria-label="Histogram dataset mode"
                >
                  {(
                    [
                      { id: "frequencies", label: "Frequencies" },
                      { id: "cumulative", label: "Prefix sums" },
                      { id: "cursors", label: "Cursors" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="rabit-radix-base-btn"
                      data-active={
                        effectiveHistogramSource === opt.id ? "true" : "false"
                      }
                      aria-pressed={effectiveHistogramSource === opt.id}
                      onClick={() => setHistogramMode(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                data-testid="counting-histogram"
                role="img"
                aria-label={`Counting Sort ${effectiveHistogramSource} histogram across ${rangeK} keys`}
                style={{ width: "100%", height: 185 }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={histogramChartData}
                    margin={{ top: 12, right: 12, left: -16, bottom: 2 }}
                  >
                    <AlgorithmBarGradients idPrefix="counting-hist" />
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--border)"
                      strokeDasharray="3 3"
                      strokeOpacity={0.55}
                    />
                    <XAxis
                      dataKey="keyLabel"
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
                            title: `Key ${String(lbl ?? "")}`,
                            badge:
                              typeof datum?.bufIdx === "number"
                                ? `count[${datum.bufIdx}]`
                                : undefined,
                          })}
                        />
                      )}
                    />
                    <Bar
                      dataKey="value"
                      name={
                        effectiveHistogramSource === "frequencies"
                          ? "Frequency"
                          : effectiveHistogramSource === "cumulative"
                            ? "Prefix sum"
                            : "Placement cursor"
                      }
                      maxBarSize={44}
                      radius={[6, 6, 0, 0]}
                    >
                      {histogramChartData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            entry.active
                              ? "url(#counting-hist-highlight)"
                              : entry.zero
                                ? "url(#counting-hist-muted)"
                                : "url(#counting-hist-primary)"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Prefix Intervals Table (when prefix completes or in prefix mode) */}
      {isPrefixVisible && cs.keyIntervals.length > 0 && (
        <div
          className="rabit-algo-card rabit-sort-stage"
          data-testid="counting-intervals-panel"
        >
          <span className="rabit-algo-kicker">
            Derived Output Intervals (From Prefix Sums)
          </span>
          <div
            className="rabit-counting-intervals"
            data-native-scrollbar="compact"
          >
            <table className="rabit-algo-complexity-table">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Idx</th>
                  <th>Freq</th>
                  <th>Prefix</th>
                  <th>Output range</th>
                </tr>
              </thead>
              <tbody>
                {cs.keyIntervals.map((interval) => (
                  <tr key={interval.countIndex}>
                    <td>
                      <strong>{interval.keyValue}</strong>
                    </td>
                    <td>[{interval.countIndex}]</td>
                    <td>{interval.frequency}</td>
                    <td>{interval.cumulativeAfter}</td>
                    <td>
                      {interval.start !== null && interval.end !== null
                        ? `[${interval.start}, ${interval.end}] (${interval.frequency})`
                        : "Empty (0)"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Stable Output Buffer (responsive wrapping grid) */}
      {isPlacementVisible && (
        <div className="rabit-algo-card rabit-sort-stage">
          <div className="rabit-radix-section-head">
            <span className="rabit-algo-section-kicker">
              Stable Output Buffer ({cs.placedElementCount} / {n} placed)
            </span>
            <span className="rabit-radix-section-sub">
              Dashed slots await placement; #index confirms duplicate stability.
            </span>
          </div>

          {cs.output.length > 0 ? (
            <div
              className="rabit-counting-grid"
              data-testid="counting-output-row"
            >
              {cs.output.map((slot, oIdx) => {
                const isDestination =
                  cs.outputIndex === oIdx && cs.phase === "placing-elements"
                return (
                  <div key={oIdx} className="rabit-counting-cell-col">
                    <div
                      className="rabit-heap-array-cell rabit-counting-cell-box"
                      data-role={
                        slot
                          ? "finalized"
                          : isDestination
                            ? "swapping"
                            : "default"
                      }
                      data-empty-slot={!slot ? "true" : undefined}
                      aria-label={
                        slot
                          ? `Output index ${oIdx}, value ${slot.value}, original identity #${slot.initialIndex}`
                          : `Output index ${oIdx}, empty unfilled slot`
                      }
                    >
                      {slot ? (
                        <>
                          <span
                            style={{ fontSize: "0.94rem", fontWeight: 700 }}
                          >
                            {slot.value}
                          </span>
                          <span style={{ fontSize: "0.64rem", opacity: 0.72 }}>
                            #{slot.initialIndex}
                          </span>
                        </>
                      ) : (
                        <span style={{ fontSize: "0.94rem", opacity: 0.4 }}>
                          ·
                        </span>
                      )}
                    </div>
                    <div className="rabit-counting-cell-meta">
                      <span>[{oIdx}]</span>
                      <span>
                        {slot
                          ? isDestination
                            ? "Placed"
                            : "Done"
                          : isDestination
                            ? "Target"
                            : "Empty"}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p
              style={{
                margin: 0,
                fontSize: "0.78rem",
                color: "var(--text-secondary)",
              }}
            >
              Output buffer allocates after prefix sums complete.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
