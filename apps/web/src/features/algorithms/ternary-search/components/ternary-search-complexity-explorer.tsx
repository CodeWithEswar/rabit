"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  ComplexityChart,
  type ComplexityChartPoint,
} from "@/components/mdx/algorithms/complexity-chart"
import {
  applyUniversalEvent,
  binarySearchAlgorithm,
  calculateTernaryMidpoints,
  computeHypotheticalTernaryPartition,
  generateExecutionTrace,
  ternarySearchAlgorithm,
  type HypotheticalPartitionDirection,
  type TernarySearchMode,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  InsetPanel,
  ResponsiveGrid,
  SelectField,
  Slider,
  Stack,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import katex from "katex"
import "katex/dist/katex.min.css"
import { useMemo, useState } from "react"

function renderMath(tex: string): string {
  return katex.renderToString(tex, {
    displayMode: true,
    throwOnError: false,
    strict: false,
  })
}

export function TernaryMidpointExplorer() {
  const [low, setLow] = useState(0)
  const [high, setHigh] = useState(9)

  const clampedLow = Math.min(low, high)
  const calc = useMemo(
    () => calculateTernaryMidpoints(clampedLow, high),
    [clampedLow, high],
  )

  const formulaHtml = useMemo(
    () =>
      renderMath(
        String.raw`\text{third} = \left\lfloor \frac{${calc.high} - ${calc.low}}{3} \right\rfloor = ${calc.third},\quad M_1 = ${calc.low} + ${calc.third} = ${calc.mid1},\quad M_2 = ${calc.high} - ${calc.third} = ${calc.mid2}`,
      ),
    [calc],
  )

  return (
    <Card variant="framed" data-testid="ternary-midpoint-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Dual Midpoint Formula Explorer"
          meta="Adjust inclusive low and high boundaries to inspect safe integer thirds without bitwise shifts"
          helpTitle="Inclusive midpoint formulas"
          helpDescription="third = floor((high - low) / 3), mid1 = low + third, mid2 = high - third. When high - low <= 1, mid1 and mid2 coincide cleanly or bracket the two endpoints."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={170} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">
                Low index: <strong>{clampedLow}</strong>
              </Text>
              <Slider
                label="Low index"
                min={0}
                max={30}
                step={1}
                value={[clampedLow]}
                onValueChange={(v) => setLow(Math.min(high, v[0] ?? 0))}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                High index: <strong>{high}</strong>
              </Text>
              <Slider
                label="High index"
                min={0}
                max={31}
                step={1}
                value={[high]}
                onValueChange={(v) => setHigh(Math.max(clampedLow, v[0] ?? 9))}
              />
            </Stack>
          </ResponsiveGrid>

          <InsetPanel>
            <div dangerouslySetInnerHTML={{ __html: formulaHtml }} />
          </InsetPanel>

          <ResponsiveGrid minimum={110} gap={8}>
            <StatCard label="Remaining" value={String(calc.remaining)} />
            <StatCard label="Third" value={String(calc.third)} />
            <StatCard label="Midpoint 1" value={String(calc.mid1)} />
            <StatCard label="Midpoint 2" value={String(calc.mid2)} />
            <StatCard
              label="Coinciding?"
              value={calc.midpointsCoincide ? "Yes (M1=M2)" : "Distinct"}
            />
          </ResponsiveGrid>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function TernaryPartitionExplorer() {
  const [arrayLength, setArrayLength] = useState(15)
  const [low, setLow] = useState(0)
  const [high, setHigh] = useState(14)
  const [direction, setDirection] =
    useState<HypotheticalPartitionDirection>("middle")

  const safeHigh = Math.min(high, arrayLength - 1)
  const safeLow = Math.min(low, safeHigh)

  const analysis = useMemo(
    () =>
      computeHypotheticalTernaryPartition(
        arrayLength,
        safeLow,
        safeHigh,
        direction,
      ),
    [arrayLength, direction, safeHigh, safeLow],
  )

  return (
    <Card variant="framed" data-testid="ternary-partition-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Interactive Three-Way Partition Explorer"
          meta="Hypothetical mathematical transitions — explore interval lengths, non-equal rounding, and eliminated percentages"
          helpTitle="Mathematical transition explorer"
          helpDescription="Hypothetical direction selection shows structural interval arithmetic over [low, high] rather than target comparisons against live elements."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <InlineMessage variant="information">
            Mathematical transition explorer: partition selection below is a
            hypothetical interval choice, not an executed target search.
          </InlineMessage>

          <ResponsiveGrid minimum={160} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">
                Array length: <strong>{arrayLength} elements</strong>
              </Text>
              <Slider
                label="Explorer array length"
                min={3}
                max={64}
                step={1}
                value={[arrayLength]}
                onValueChange={(v) => {
                  const nextLen = v[0] ?? 15
                  setArrayLength(nextLen)
                  setHigh(nextLen - 1)
                  setLow(0)
                }}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                Low bound: <strong>{analysis.low}</strong>
              </Text>
              <Slider
                label="Partition low bound"
                min={0}
                max={Math.max(0, safeHigh)}
                step={1}
                value={[analysis.low]}
                onValueChange={(v) => setLow(v[0] ?? 0)}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                High bound: <strong>{analysis.high}</strong>
              </Text>
              <Slider
                label="Partition high bound"
                min={safeLow}
                max={Math.max(0, arrayLength - 1)}
                step={1}
                value={[analysis.high]}
                onValueChange={(v) => setHigh(v[0] ?? arrayLength - 1)}
              />
            </Stack>
            <SelectField
              label="Retain partition"
              value={direction}
              onValueChange={(val) =>
                setDirection(val as HypotheticalPartitionDirection)
              }
              options={[
                { value: "left", label: "Left [low, mid1 - 1]" },
                { value: "middle", label: "Middle [mid1 + 1, mid2 - 1]" },
                { value: "right", label: "Right [mid2 + 1, high]" },
              ]}
            />
          </ResponsiveGrid>

          <ResponsiveGrid minimum={115} gap={8}>
            <StatCard
              label="Interval length"
              value={String(analysis.intervalLength)}
            />
            <StatCard label="Third" value={String(analysis.third)} />
            <StatCard label="Midpoint 1" value={String(analysis.mid1)} />
            <StatCard label="Midpoint 2" value={String(analysis.mid2)} />
            <StatCard
              label="Left count"
              value={String(analysis.partitions.leftCount)}
            />
            <StatCard
              label="Middle count"
              value={String(analysis.partitions.middleCount)}
            />
            <StatCard
              label="Right count"
              value={String(analysis.partitions.rightCount)}
            />
            <StatCard
              label="Remaining candidates"
              value={String(analysis.remainingCandidates)}
            />
            <StatCard
              label="Eliminated elements"
              value={`${analysis.eliminatedCount} (${analysis.eliminatedPercent.toFixed(1)}%)`}
            />
          </ResponsiveGrid>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function TernarySearchComplexityExplorer({
  initialSize = 64,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(Math.max(4, Math.min(128, initialSize)))
  const [targetRatio, setTargetRatio] = useState(65)
  const [present, setPresent] = useState("present")
  const [mode, setMode] = useState<TernarySearchMode>("any-match")
  const [distribution, setDistribution] = useState("distinct")

  const values = useMemo(() => {
    if (distribution === "duplicates") {
      return Array.from({ length: size }, (_, i) => Math.floor(i / 2) * 2)
    }
    return Array.from({ length: size }, (_, i) => i * 2)
  }, [distribution, size])

  const targetIndex = Math.max(
    0,
    Math.min(size - 1, Math.round(((size - 1) * targetRatio) / 100)),
  )
  const target =
    present === "missing"
      ? (values[targetIndex] ?? 0) + 1
      : (values[targetIndex] ?? 0)

  const analysis = useMemo(() => {
    const ternRes = generateExecutionTrace(
      ternarySearchAlgorithm,
      { values, target, mode },
      { variant: mode },
    )
    const binRes = generateExecutionTrace(binarySearchAlgorithm, {
      values,
      target,
      mode: mode === "first-occurrence" ? "first" : "standard",
      implementation: "iterative",
    })
    if (!ternRes.ok || !binRes.ok) return null

    let ternState = ternRes.trace.initialState
    for (const evt of ternRes.trace.events) {
      ternState = applyUniversalEvent(ternState, evt)
    }
    return {
      ternTrace: ternRes.trace,
      ternState: ternState.ternarySearchState,
      binTrace: binRes.trace,
    }
  }, [mode, target, values])

  const chartData = useMemo<ComplexityChartPoint[]>(() => {
    return [16, 32, 64, 128, 256, 512, 1024].map((n) => ({
      label: `n=${n}`,
      comparisons: Math.ceil(Math.log2(n + 1)) * 2,
      writesOrSwaps: Math.ceil(Math.log(n + 1) / Math.log(3)) * 4,
    }))
  }, [])

  return (
    <Card variant="framed" data-testid="ternary-complexity-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Actual Binary vs Ternary Complexity Explorer"
          meta="Executes real iterative Binary Search & Ternary Search traces and compares exact reads, comparisons, and iterations"
          helpTitle="Operation counts vs iterations"
          helpDescription="Ternary Search often takes fewer partition iterations (~log_3 n vs log_2 n), while nonmatching iterations can execute up to 4 value comparisons. Actual operation counts reflect the canonical iterative kernels."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={160} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">Array size: {size} elements</Text>
              <Slider
                label="Ternary complexity array size"
                min={4}
                max={128}
                step={2}
                value={[size]}
                onValueChange={(v) => setSize(v[0] ?? 64)}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                Target position: {targetRatio}% (target = {target})
              </Text>
              <Slider
                label="Ternary target position percentage"
                min={0}
                max={100}
                step={5}
                value={[targetRatio]}
                onValueChange={(v) => setTargetRatio(v[0] ?? 65)}
              />
            </Stack>
            <SelectField
              label="Target availability"
              value={present}
              onValueChange={setPresent}
              options={[
                { value: "present", label: "Present in array" },
                { value: "missing", label: "Absent" },
              ]}
            />
            <SelectField
              label="Search mode"
              value={mode}
              onValueChange={(val) => setMode(val as TernarySearchMode)}
              options={[
                { value: "any-match", label: "Any match" },
                { value: "first-occurrence", label: "First occurrence" },
              ]}
            />
            <SelectField
              label="Distribution"
              value={distribution}
              onValueChange={setDistribution}
              options={[
                { value: "distinct", label: "Distinct even spacing" },
                { value: "duplicates", label: "Duplicate runs" },
              ]}
            />
          </ResponsiveGrid>

          {analysis && (
            <>
              <ResponsiveGrid minimum={120} gap={8}>
                <StatCard
                  label="Ternary iterations"
                  value={String(analysis.ternTrace.finalMetrics.iterations)}
                />
                <StatCard
                  label="Element reads"
                  value={String(analysis.ternTrace.finalMetrics.reads)}
                />
                <StatCard
                  label="Equality comparisons"
                  value={String(
                    analysis.ternTrace.finalMetrics.equalityComparisons,
                  )}
                />
                <StatCard
                  label="Ordering comparisons"
                  value={String(
                    analysis.ternTrace.finalMetrics.orderingComparisons,
                  )}
                />
                <StatCard
                  label="Total comparisons"
                  value={String(analysis.ternTrace.finalMetrics.comparisons)}
                />
                <StatCard
                  label="Final result"
                  value={String(analysis.ternState?.result?.index ?? -1)}
                />
              </ResponsiveGrid>

              <InsetPanel>
                <div
                  style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}
                >
                  <Badge tone="information">
                    Binary Search · Reads:{" "}
                    {analysis.binTrace.finalMetrics.reads} · Comparisons:{" "}
                    {analysis.binTrace.finalMetrics.comparisons}
                  </Badge>
                  <Badge tone="warning">
                    Ternary Search · Iterations:{" "}
                    {analysis.ternTrace.finalMetrics.iterations} · Reads:{" "}
                    {analysis.ternTrace.finalMetrics.reads} · Comparisons:{" "}
                    {analysis.ternTrace.finalMetrics.comparisons}
                  </Badge>
                </div>
              </InsetPanel>

              {analysis.ternState &&
                analysis.ternState.partitionHistory.length > 0 && (
                  <Table label="Executed Ternary partition history">
                    <TableHeader>
                      <TableRow>
                        <TableCell header>Iteration</TableCell>
                        <TableCell header>Low</TableCell>
                        <TableCell header>High</TableCell>
                        <TableCell header>M1</TableCell>
                        <TableCell header>M2</TableCell>
                        <TableCell header>Decision</TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analysis.ternState.partitionHistory.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell>{row.iteration}</TableCell>
                          <TableCell>{row.low}</TableCell>
                          <TableCell>{row.high}</TableCell>
                          <TableCell>{row.mid1}</TableCell>
                          <TableCell>{row.mid2}</TableCell>
                          <TableCell>{row.decision}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
            </>
          )}

          <ComplexityChart
            idPrefix="ternary-complexity"
            data={chartData}
            secondaryLabel="Ternary worst-case comparison bound (4*ceil(log3(n)))"
          />
        </Stack>
      </CardContent>
    </Card>
  )
}
