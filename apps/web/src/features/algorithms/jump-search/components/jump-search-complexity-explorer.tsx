"use client"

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
      : Number.isInteger(parsedCustom) && parsedCustom >= 1 && parsedCustom <= length
        ? parsedCustom
        : autoStep

  const sortedSample = useMemo(
    () => Array.from({ length }, (_, idx) => (idx + 1) * 5),
    [length],
  )

  const targetValue = useMemo(() => {
    if (length === 0) return 0
    if (targetPosMode === "beginning") return sortedSample[0]!
    if (targetPosMode === "middle") return sortedSample[Math.floor(length * 0.4)]!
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

  // Optimization curve over discrete m = 1..Math.min(length, 48)
  const optData = useMemo(() => {
    const optN = Math.max(16, length)
    const points: {
      m: number
      jumpCost: number
      scanCost: number
      combined: number
    }[] = []
    const maxM = Math.min(optN, 40)
    for (let m = 1; m <= maxM; m++) {
      points.push({
        m,
        jumpCost: optN / m,
        scanCost: m,
        combined: optN / m + m,
      })
    }
    const maxY = Math.max(...points.map((p) => p.combined), 1)
    return { optN, maxM, maxY, points }
  }, [length])

  const chartW = 540
  const chartH = 190
  const padL = 36
  const padR = 16
  const padT = 16
  const padB = 28
  const innerW = chartW - padL - padR
  const innerH = chartH - padT - padB
  const toX = (m: number) =>
    padL + ((m - 1) / Math.max(1, optData.maxM - 1)) * innerW
  const toY = (val: number) => padT + innerH - (val / optData.maxY) * innerH

  const pathFor = (pick: (p: (typeof optData.points)[number]) => number) =>
    optData.points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.m).toFixed(1)} ${toY(pick(p)).toFixed(1)}`)
      .join(" ")

  return (
    <Stack gap={16} data-testid="jump-search-complexity-explorer">
      {/* Interactive Block Partition & Actual Execution Complexity */}
      <Card variant="framed">
        <CardHeader>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
              width: "100%",
            }}
          >
            <strong>Block Partition &amp; Jump-Size Optimization Explorer</strong>
            <Badge tone="information">
              Worst-case: Θ(n/m + m) · Θ(√n) for m ≈ √n
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr))",
                gap: "0.75rem",
                alignItems: "end",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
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
                      setCustomStepText(String(Math.max(1, Math.floor(Math.sqrt(nextLen)))))
                    }
                  }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                  Jump strategy
                </span>
                <SelectField
                  label="Explorer jump strategy"
                  value={strategy}
                  valueLabel={strategy === "automatic" ? `Automatic (√n = ${autoStep})` : "Custom step"}
                  onValueChange={(v) => setStrategy(v as JumpStrategy)}
                  options={[
                    { value: "automatic", label: `Automatic (√n = ${autoStep})` },
                    { value: "custom", label: "Custom integer step" },
                  ]}
                />
              </div>

              <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem", fontSize: "0.75rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>
                  {strategy === "automatic" ? "Derived jump size" : `Custom step (1..${length})`}
                </span>
                <Input
                  type="number"
                  aria-label="Explorer jump size"
                  min={1}
                  max={length}
                  readOnly={strategy === "automatic"}
                  value={strategy === "automatic" ? String(autoStep) : customStepText}
                  onChange={(e) => setCustomStepText(e.target.value)}
                />
              </label>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                  Target query position
                </span>
                <SelectField
                  label="Target query position"
                  value={targetPosMode}
                  valueLabel={targetPosMode}
                  onValueChange={(v) => setTargetPosMode(v as typeof targetPosMode)}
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
                <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                  THEORETICAL BLOCK BOUND
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                  ceil({length}/{effectiveStep}) = {bounds.endpointBound}
                </div>
              </InsetPanel>
              <InsetPanel>
                <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                  THEORETICAL SCAN BOUND
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                  m = {bounds.scanBound}
                </div>
              </InsetPanel>
              <InsetPanel>
                <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                  COMBINED UPPER BOUND
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                  {bounds.combinedBound} (min {bounds.minimumDiscreteBound})
                </div>
              </InsetPanel>
              <InsetPanel>
                <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                  ACTUAL ENGINE PROBES
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                  {execution
                    ? `${execution.finalMetrics.endpointProbes} + ${execution.finalMetrics.scanProbes} = ${execution.finalMetrics.probes}`
                    : "n/a"}
                </div>
              </InsetPanel>
              <InsetPanel>
                <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                  ACTUAL COMPARISONS
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                  {execution ? execution.finalMetrics.comparisons : "n/a"}
                </div>
              </InsetPanel>
            </div>

            {/* Block Partition Preview (bounded cleanly up to first 16 blocks) */}
            <InsetPanel>
              <Stack gap={8}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", fontSize: "0.75rem" }}>
                  <strong>Block Partitioning ({blocks.length} blocks)</strong>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Final block length: {blocks[blocks.length - 1]?.length ?? 0}
                  </span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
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
              <Stack gap={8}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0.4rem", fontSize: "0.75rem" }}>
                  <strong>
                    Continuous Optimization Curves (n = {optData.optN}): f(m) = n/m + m
                  </strong>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Minimized near √n = {Math.sqrt(optData.optN).toFixed(2)} (auto {autoStep})
                  </span>
                </div>
                <svg
                  className="rabit-js-curve-svg"
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  role="img"
                  aria-label="Continuous optimization curve showing jump cost n/m, scan cost m, and combined cost n/m + m"
                >
                  <line
                    x1={padL}
                    y1={padT + innerH}
                    x2={chartW - padR}
                    y2={padT + innerH}
                    stroke="var(--border)"
                  />
                  <line
                    x1={padL}
                    y1={padT}
                    x2={padL}
                    y2={padT + innerH}
                    stroke="var(--border)"
                  />

                  <path
                    d={pathFor((p) => p.jumpCost)}
                    fill="none"
                    stroke="var(--viz-state-pivot, #8b5cf6)"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                  <path
                    d={pathFor((p) => p.scanCost)}
                    fill="none"
                    stroke="var(--viz-state-compare, #f59e0b)"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                  <path
                    d={pathFor((p) => p.combined)}
                    fill="none"
                    stroke="var(--viz-state-active, #3b82f6)"
                    strokeWidth={2.5}
                  />

                  {/* Current chosen m marker */}
                  {effectiveStep <= optData.maxM && (
                    <g>
                      <line
                        x1={toX(effectiveStep)}
                        y1={padT}
                        x2={toX(effectiveStep)}
                        y2={padT + innerH}
                        stroke="var(--viz-state-sorted, #10b981)"
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={toX(effectiveStep)}
                        cy={toY(optData.optN / effectiveStep + effectiveStep)}
                        r={4.5}
                        fill="var(--viz-state-sorted, #10b981)"
                      />
                    </g>
                  )}

                  <text x={padL} y={chartH - 6} fontSize={10} fill="currentColor">
                    m = 1
                  </text>
                  <text
                    x={toX(Math.min(optData.maxM, autoStep))}
                    y={chartH - 6}
                    fontSize={10}
                    textAnchor="middle"
                    fill="currentColor"
                  >
                    auto m={autoStep}
                  </text>
                  <text
                    x={chartW - padR}
                    y={chartH - 6}
                    fontSize={10}
                    textAnchor="end"
                    fill="currentColor"
                  >
                    m = {optData.maxM}
                  </text>
                </svg>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8rem", fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                  <span>Blue solid: f(m) = n/m + m</span>
                  <span>Violet dashed: Jump cost n/m</span>
                  <span>Amber dashed: Scan cost m</span>
                  <span>Green dot: Active m = {effectiveStep}</span>
                </div>
                <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                  Curves depict the smooth approximation f(m) = n/m + m; cards above report exact discrete
                  integer block counts and live engine trace operations.
                </Text>
              </Stack>
            </InsetPanel>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
