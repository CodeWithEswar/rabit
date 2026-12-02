"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  buildJumpBlocks,
  computeAutomaticJumpSize,
  computeJumpTheoreticalBounds,
  generateExecutionTrace,
  jumpSearchAlgorithm,
  type JumpStrategy,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  Input,
  InsetPanel,
  SelectField,
  Slider,
  Stack,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { ALGO_CHART_AXIS_TICK } from "../../components/algorithm-chart-tooltip"

interface JumpOptimizationDatum {
  m: number
  jumpCost: number
  scanCost: number
  combined: number
  discreteWorst: number
}

function JumpCurveTooltip({
  active,
  payload,
  autoStep,
  effectiveStep,
  minCost,
}: {
  active?: boolean
  payload?: readonly { payload?: JumpOptimizationDatum }[]
  autoStep: number
  effectiveStep: number
  minCost: number
}) {
  const datum = payload?.[0]?.payload
  if (!active || !datum) return null

  const isAuto = datum.m === autoStep
  const isActive = datum.m === effectiveStep
  const delta = datum.combined - minCost
  const badge =
    isAuto && isActive
      ? "Active · Optimal √n"
      : isAuto
        ? "Optimal √n"
        : isActive
          ? "Active step"
          : `+${delta.toFixed(2)} vs min`

  return (
    <div
      style={{
        minWidth: 215,
        padding: "0.62rem 0.78rem",
        borderRadius: "var(--radius-md, 10px)",
        border: "1px solid var(--border-strong, var(--border))",
        background:
          "color-mix(in srgb, var(--popover, var(--surface-elevated)) 95%, transparent)",
        backdropFilter: "blur(10px)",
        boxShadow: "var(--shadow-elevated, 0 12px 28px rgba(0, 0, 0, 0.2))",
        color: "var(--foreground)",
        display: "flex",
        flexDirection: "column",
        gap: "0.42rem",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.6rem",
          paddingBottom: "0.34rem",
          borderBottom: "1px solid var(--border)",
          fontSize: "0.76rem",
          fontWeight: 650,
        }}
      >
        <span>Jump step m = {datum.m}</span>
        <span
          style={{
            fontSize: "0.66rem",
            fontWeight: 600,
            padding: "0.1rem 0.42rem",
            borderRadius: "999px",
            background:
              isAuto || isActive
                ? "color-mix(in srgb, var(--viz-state-done, #10b981) 14%, var(--surface))"
                : "var(--surface-recessed, var(--surface))",
            border:
              isAuto || isActive
                ? "1px solid color-mix(in srgb, var(--viz-state-done, #10b981) 45%, var(--border))"
                : "1px solid var(--border)",
            color:
              isAuto || isActive
                ? "var(--foreground)"
                : "var(--text-secondary)",
          }}
        >
          {badge}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.26rem",
          fontSize: "0.74rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.85rem",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              color: "var(--text-secondary)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: "999px",
                background: "var(--viz-state-active, #3b82f6)",
              }}
            />
            Combined f(m) = n/m + m
          </span>
          <strong>{datum.combined.toFixed(2)}</strong>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.85rem",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              color: "var(--text-secondary)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: "999px",
                background: "var(--viz-state-pivot, #8b5cf6)",
              }}
            />
            Jump cost (n / m)
          </span>
          <strong>{datum.jumpCost.toFixed(2)}</strong>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.85rem",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              color: "var(--text-secondary)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: "999px",
                background: "var(--viz-state-compare, #f59e0b)",
              }}
            />
            Scan cost (m)
          </span>
          <strong>{datum.scanCost}</strong>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.85rem",
            marginTop: "0.14rem",
            paddingTop: "0.28rem",
            borderTop: "1px dashed var(--border)",
          }}
        >
          <span style={{ color: "var(--text-secondary)" }}>
            Discrete bound ⌈n/m⌉ + m
          </span>
          <strong>{datum.discreteWorst} probes</strong>
        </div>
      </div>
    </div>
  )
}

export function JumpSearchComplexityExplorer() {
  const [length, setLength] = useState(16)
  const [strategy, setStrategy] = useState<JumpStrategy>("automatic")
  const [customStepText, setCustomStepText] = useState("4")
  const [targetPosMode, setTargetPosMode] = useState<
    "beginning" | "middle" | "end" | "absent"
  >("middle")

  const autoStep = computeAutomaticJumpSize(length) ?? 1
  const parsedCustom = Number(customStepText.trim())
  const effectiveStep =
    strategy === "automatic"
      ? autoStep
      : Number.isInteger(parsedCustom) &&
          parsedCustom >= 1 &&
          parsedCustom <= length
        ? parsedCustom
        : autoStep

  const sortedSample = useMemo(
    () => Array.from({ length }, (_, idx) => (idx + 1) * 5),
    [length],
  )

  const targetValue = useMemo(() => {
    if (length === 0) return 0
    if (targetPosMode === "beginning") return sortedSample[0]!
    if (targetPosMode === "middle")
      return sortedSample[Math.floor(length * 0.4)]!
    if (targetPosMode === "end") return sortedSample[length - 1]!
    return sortedSample[length - 1]! + 3
  }, [length, sortedSample, targetPosMode])

  const execution = useMemo(() => {
    const res = generateExecutionTrace(jumpSearchAlgorithm, {
      values: sortedSample,
      target: targetValue,
      strategy,
      customJumpSize: strategy === "custom" ? effectiveStep : undefined,
    })
    return res.ok ? res.trace : null
  }, [effectiveStep, sortedSample, strategy, targetValue])

  const bounds = useMemo(
    () => computeJumpTheoreticalBounds(length, effectiveStep),
    [effectiveStep, length],
  )
  const blocks = useMemo(
    () => buildJumpBlocks(length, effectiveStep),
    [effectiveStep, length],
  )

  // Optimization curve over discrete m = 1..Math.min(optN, 40)
  const optData = useMemo(() => {
    const optN = Math.max(4, length)
    const points: JumpOptimizationDatum[] = []
    const maxM = Math.min(optN, 40)
    for (let m = 1; m <= maxM; m++) {
      const jumpCost = Number((optN / m).toFixed(2))
      const scanCost = m
      points.push({
        m,
        jumpCost,
        scanCost,
        combined: Number((optN / m + m).toFixed(2)),
        discreteWorst: Math.ceil(optN / m) + m,
      })
    }
    const minCost = points.reduce(
      (best, p) => Math.min(best, p.combined),
      Infinity,
    )
    const activePoint = points.find((p) => p.m === effectiveStep) ?? null
    const autoPoint = points.find((p) => p.m === autoStep) ?? null
    return { optN, maxM, points, minCost, activePoint, autoPoint }
  }, [autoStep, effectiveStep, length])

  return (
    <Stack gap={16} data-testid="jump-search-complexity-explorer">
      {/* Interactive Block Partition & Actual Execution Complexity */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Block Partition & Jump-Size Optimization Explorer"
            helpTitle="Why m = floor(√n) balances comparisons"
            helpDescription="Jump Search pays at most ceil(n / m) block hops plus m linear comparisons in the winning block: Θ(n/m + m), minimized at Θ(√n) when m ≈ √n."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr))",
                gap: "0.75rem",
                alignItems: "end",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.3rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Array length n = <strong>{length}</strong>
                </span>
                <Slider
                  label="Array length"
                  aria-label="Complexity explorer array size"
                  min={4}
                  max={100}
                  value={[length]}
                  onValueChange={(vals) => {
                    const nextLen = vals[0] ?? 16
                    setLength(nextLen)
                    if (Number(customStepText) > nextLen) {
                      setCustomStepText(
                        String(Math.max(1, Math.floor(Math.sqrt(nextLen)))),
                      )
                    }
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Jump strategy
                </span>
                <SelectField
                  label="Explorer jump strategy"
                  value={strategy}
                  valueLabel={
                    strategy === "automatic"
                      ? `Automatic (√n = ${autoStep})`
                      : "Custom step"
                  }
                  onValueChange={(v) => setStrategy(v as JumpStrategy)}
                  options={[
                    {
                      value: "automatic",
                      label: `Automatic (√n = ${autoStep})`,
                    },
                    { value: "custom", label: "Custom integer step" },
                  ]}
                />
              </div>

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem",
                  fontSize: "0.75rem",
                }}
              >
                <span style={{ color: "var(--text-secondary)" }}>
                  {strategy === "automatic"
                    ? "Derived jump size"
                    : `Custom step (1..${length})`}
                </span>
                <Input
                  type="number"
                  aria-label="Explorer jump size"
                  min={1}
                  max={length}
                  readOnly={strategy === "automatic"}
                  value={
                    strategy === "automatic" ? String(autoStep) : customStepText
                  }
                  onChange={(e) => setCustomStepText(e.target.value)}
                />
              </label>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Target query position
                </span>
                <SelectField
                  label="Target query position"
                  value={targetPosMode}
                  valueLabel={targetPosMode}
                  onValueChange={(v) =>
                    setTargetPosMode(v as typeof targetPosMode)
                  }
                  options={[
                    { value: "beginning", label: "Beginning (idx 0)" },
                    { value: "middle", label: "Middle (~40%)" },
                    { value: "end", label: "Final index (n - 1)" },
                    { value: "absent", label: "Absent (> max)" },
                  ]}
                />
              </div>
            </div>

            {/* Theoretical Bounds vs Actual Engine Execution Counts */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(9.5rem, 1fr))",
                gap: "0.55rem",
              }}
            >
              <InsetPanel>
                <div
                  style={{
                    fontSize: "0.68rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  THEORETICAL BLOCK BOUND
                </div>
                <div
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  ceil({length}/{effectiveStep}) = {bounds.endpointBound}
                </div>
              </InsetPanel>
              <InsetPanel>
                <div
                  style={{
                    fontSize: "0.68rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  THEORETICAL SCAN BOUND
                </div>
                <div
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  m = {bounds.scanBound}
                </div>
              </InsetPanel>
              <InsetPanel>
                <div
                  style={{
                    fontSize: "0.68rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  COMBINED UPPER BOUND
                </div>
                <div
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {bounds.combinedBound} (min {bounds.minimumDiscreteBound})
                </div>
              </InsetPanel>
              <InsetPanel>
                <div
                  style={{
                    fontSize: "0.68rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  ACTUAL ENGINE PROBES
                </div>
                <div
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {execution
                    ? `${execution.finalMetrics.endpointProbes} + ${execution.finalMetrics.scanProbes} = ${execution.finalMetrics.probes}`
                    : "n/a"}
                </div>
              </InsetPanel>
              <InsetPanel>
                <div
                  style={{
                    fontSize: "0.68rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  ACTUAL COMPARISONS
                </div>
                <div
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {execution ? execution.finalMetrics.comparisons : "n/a"}
                </div>
              </InsetPanel>
            </div>

            {/* Block Partition Preview (bounded cleanly up to first 16 blocks) */}
            <InsetPanel>
              <Stack gap={8}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    fontSize: "0.75rem",
                  }}
                >
                  <strong>Block Partitioning ({blocks.length} blocks)</strong>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Final block length: {blocks[blocks.length - 1]?.length ?? 0}
                  </span>
                </div>
                <div
                  style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}
                >
                  {blocks.slice(0, 12).map((b) => (
                    <Badge key={b.index} tone="note">
                      B{b.index}: [{b.start}, {b.end}) · ep={b.endpoint}
                    </Badge>
                  ))}
                  {blocks.length > 12 && (
                    <Badge tone="note">+{blocks.length - 12} more blocks</Badge>
                  )}
                </div>
              </Stack>
            </InsetPanel>

            {/* Optimization Curve: f(m) = n/m + m */}
            <InsetPanel>
              <Stack gap={12}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.45rem",
                    fontSize: "0.76rem",
                  }}
                >
                  <strong>
                    Continuous Optimization Curves (n = {optData.optN}): f(m) =
                    n/m + m
                  </strong>
                  <Badge tone="success">
                    Minimized near √n = {Math.sqrt(optData.optN).toFixed(2)}{" "}
                    (auto m = {autoStep})
                  </Badge>
                </div>

                <div
                  data-testid="jump-search-recharts-curve"
                  style={{
                    width: "100%",
                    height: 256,
                    minWidth: 0,
                    borderRadius: "var(--radius-md, 10px)",
                    border: "1px solid var(--border)",
                    background: "var(--surface)",
                    padding: "0.75rem 0.65rem 0.45rem 0.25rem",
                  }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={optData.points}
                      margin={{ top: 18, right: 16, left: 0, bottom: 4 }}
                      style={{ cursor: "pointer" }}
                      onClick={(state) => {
                        const clickedM = Number(state?.activeLabel)
                        if (
                          Number.isInteger(clickedM) &&
                          clickedM >= 1 &&
                          clickedM <= length
                        ) {
                          setStrategy("custom")
                          setCustomStepText(String(clickedM))
                        }
                      }}
                    >
                      <defs>
                        <linearGradient
                          id="js-opt-combined-fill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="var(--viz-state-active, #3b82f6)"
                            stopOpacity={0.24}
                          />
                          <stop
                            offset="100%"
                            stopColor="var(--viz-state-active, #3b82f6)"
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                        strokeOpacity={0.65}
                        vertical={false}
                      />

                      <XAxis
                        dataKey="m"
                        tick={ALGO_CHART_AXIS_TICK}
                        stroke="var(--border-strong)"
                        tickLine={false}
                        minTickGap={22}
                        tickFormatter={(val) => `m=${val}`}
                      />
                      <YAxis
                        tick={ALGO_CHART_AXIS_TICK}
                        stroke="var(--border-strong)"
                        tickLine={false}
                        axisLine={false}
                        width={38}
                      />

                      <Tooltip
                        cursor={{
                          stroke: "var(--border-strong)",
                          strokeDasharray: "4 4",
                          strokeWidth: 1.25,
                        }}
                        content={
                          <JumpCurveTooltip
                            autoStep={autoStep}
                            effectiveStep={effectiveStep}
                            minCost={optData.minCost}
                          />
                        }
                      />

                      <Legend
                        wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }}
                        iconType="plainline"
                      />

                      {optData.autoPoint && autoStep !== effectiveStep && (
                        <ReferenceLine
                          x={autoStep}
                          stroke="var(--text-secondary)"
                          strokeDasharray="4 4"
                          strokeOpacity={0.75}
                          label={{
                            value: `√n=${autoStep}`,
                            position: "top",
                            fill: "var(--text-secondary)",
                            fontSize: 10,
                          }}
                        />
                      )}

                      {optData.activePoint && (
                        <ReferenceLine
                          x={effectiveStep}
                          stroke="var(--viz-state-sorted, #10b981)"
                          strokeDasharray="4 3"
                          strokeWidth={1.6}
                          label={{
                            value:
                              effectiveStep === autoStep
                                ? `active · √n (${effectiveStep})`
                                : `active m=${effectiveStep}`,
                            position: "top",
                            fill: "var(--viz-state-sorted, #10b981)",
                            fontSize: 10,
                            fontWeight: 600,
                          }}
                        />
                      )}

                      <Area
                        type="monotone"
                        dataKey="combined"
                        name="Combined f(m) = n/m + m"
                        stroke="var(--viz-state-active, #3b82f6)"
                        strokeWidth={2.75}
                        fill="url(#js-opt-combined-fill)"
                        dot={false}
                        activeDot={{
                          r: 5.5,
                          fill: "var(--viz-state-active, #3b82f6)",
                          stroke: "var(--surface)",
                          strokeWidth: 2,
                        }}
                        isAnimationActive={false}
                      />

                      <Line
                        type="monotone"
                        dataKey="jumpCost"
                        name="Jump cost (n/m)"
                        stroke="var(--viz-state-pivot, #8b5cf6)"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={false}
                        activeDot={{
                          r: 4.5,
                          fill: "var(--viz-state-pivot, #8b5cf6)",
                          stroke: "var(--surface)",
                          strokeWidth: 1.5,
                        }}
                        isAnimationActive={false}
                      />

                      <Line
                        type="monotone"
                        dataKey="scanCost"
                        name="Scan cost (m)"
                        stroke="var(--viz-state-compare, #f59e0b)"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={false}
                        activeDot={{
                          r: 4.5,
                          fill: "var(--viz-state-compare, #f59e0b)",
                          stroke: "var(--surface)",
                          strokeWidth: 1.5,
                        }}
                        isAnimationActive={false}
                      />

                      {optData.autoPoint && autoStep !== effectiveStep && (
                        <ReferenceDot
                          x={optData.autoPoint.m}
                          y={optData.autoPoint.combined}
                          r={4.5}
                          fill="var(--surface)"
                          stroke="var(--viz-state-active, #3b82f6)"
                          strokeWidth={2}
                        />
                      )}

                      {optData.activePoint && (
                        <ReferenceDot
                          x={optData.activePoint.m}
                          y={optData.activePoint.combined}
                          r={6}
                          fill="var(--viz-state-sorted, #10b981)"
                          stroke="var(--surface)"
                          strokeWidth={2}
                        />
                      )}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                <Text
                  variant="caption"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Hover any step size <code>m</code> to compare continuous{" "}
                  <code>f(m) = n/m + m</code> against exact discrete probe
                  bounds <code>⌈n/m⌉ + m</code>, or click a point on the chart
                  to inspect that custom jump size.
                </Text>
              </Stack>
            </InsetPanel>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
