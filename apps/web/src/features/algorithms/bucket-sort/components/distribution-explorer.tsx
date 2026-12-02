"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BUCKET_VS_COMPARISON_ROWS,
  bucketSortAlgorithm,
  computeDistributionAnalysis,
  generateExecutionTrace,
  generatePresetArray,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  InsetPanel,
  ResponsiveGrid,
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
import {
  Bar,
  BarChart,
  CartesianGrid,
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

export function BucketDistributionExplorer() {
  const [n, setN] = useState(20)
  const [bucketCount, setBucketCount] = useState(5)
  const [distribution, setDistribution] = useState<
    "uniform" | "clustered" | "skewed" | "descending"
  >("uniform")
  const [seed, setSeed] = useState(42)

  const timeFormulaHtml = useMemo(
    () =>
      katex.renderToString(
        "\\mathbb{E}[T(n, k)] = \\Theta\\!\\left(n + k + \\frac{n^2}{k}\\right),\\quad T_{\\text{worst}} = \\Theta(n^2 + k)",
        { throwOnError: false },
      ),
    [],
  )

  const spaceFormulaHtml = useMemo(
    () =>
      katex.renderToString("S(n, k) = 2n + k \\in \\Theta(n + k)", {
        throwOnError: false,
      }),
    [],
  )

  const values = useMemo(
    () =>
      generatePresetArray({
        preset: distribution,
        length: n,
        minValue: 0,
        maxValue: 99,
        seed,
      }),
    [distribution, n, seed],
  )

  const activeTrace = useMemo(() => {
    const out = generateExecutionTrace(
      bucketSortAlgorithm,
      { values, bucketCount },
      { variant: `buckets-${bucketCount}`, seed },
    )
    return out.ok ? out.trace : null
  }, [bucketCount, seed, values])

  const analysis = useMemo(() => {
    const bs = activeTrace?.finalState.bucketState
    if (!bs) return null
    return computeDistributionAnalysis(bs.buckets, values.length)
  }, [activeTrace, values.length])

  const multiBucketComparison = useMemo(() => {
    return [1, 2, 4, 8, 16, 32].map((k) => {
      const out = generateExecutionTrace(
        bucketSortAlgorithm,
        { values, bucketCount: k },
        { variant: `buckets-${k}`, seed },
      )
      if (!out.ok) {
        return {
          label: `${k} bkt`,
          k,
          localComparisons: 0,
          shifts: 0,
          maxOccupancy: 0,
        }
      }
      return {
        label: `k=${k}`,
        k,
        localComparisons: out.trace.finalMetrics.localComparisons,
        shifts: out.trace.finalMetrics.shifts,
        maxOccupancy: out.trace.finalMetrics.maxBucketOccupancy,
      }
    })
  }, [seed, values])

  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Distribution Performance & Asymptotic Analysis"
            badge={
              <Badge tone="note">
                n = {n} · k = {bucketCount}
              </Badge>
            }
            helpTitle="Bucket Sort distribution & complexity"
            helpDescription="Uniform inputs spread into roughly equal buckets yielding Θ(n + k); clustered inputs concentrate in one bucket and degrade toward Θ(n²)."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <ResponsiveGrid minimum={260} gap={12}>
              <InsetPanel>
                <Text
                  variant="small"
                  as="p"
                  style={{ margin: 0, color: "var(--text-tertiary)" }}
                >
                  Time complexity (actual: Theta(n + k + I))
                </Text>
                <div
                  style={{ marginTop: "0.35rem", overflowX: "auto" }}
                  dangerouslySetInnerHTML={{ __html: timeFormulaHtml }}
                />
              </InsetPanel>
              <InsetPanel>
                <Text
                  variant="small"
                  as="p"
                  style={{ margin: 0, color: "var(--text-tertiary)" }}
                >
                  Auxiliary memory (bucket descriptors + elements + output)
                </Text>
                <div
                  style={{ marginTop: "0.35rem", overflowX: "auto" }}
                  dangerouslySetInnerHTML={{ __html: spaceFormulaHtml }}
                />
              </InsetPanel>
            </ResponsiveGrid>

            {/* Interactive Distribution Controls */}
            <ResponsiveGrid minimum={200} gap={12}>
              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Distribution</span>
                  <Badge tone="note">{distribution}</Badge>
                </div>
                <Cluster gap={8}>
                  {(
                    ["uniform", "clustered", "skewed", "descending"] as const
                  ).map((dist) => (
                    <Button
                      key={dist}
                      type="button"
                      size="sm"
                      variant={distribution === dist ? "primary" : "outline"}
                      onClick={() => setDistribution(dist)}
                    >
                      {dist}
                    </Button>
                  ))}
                </Cluster>
              </div>

              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Input size (n)</span>
                  <Badge tone="note">{n}</Badge>
                </div>
                <Slider
                  label="Bucket Sort distribution input size n"
                  min={4}
                  max={48}
                  step={4}
                  value={[n]}
                  onValueChange={(next) => {
                    if (next[0] !== undefined) setN(next[0])
                  }}
                />
              </div>

              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Buckets (k) &amp; seed</span>
                  <Badge tone="note">k = {bucketCount}</Badge>
                </div>
                <Slider
                  label="Bucket Sort bucket count k"
                  min={1}
                  max={16}
                  step={1}
                  value={[bucketCount]}
                  onValueChange={(next) => {
                    if (next[0] !== undefined) setBucketCount(next[0])
                  }}
                />
                <Cluster gap={8}>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSeed((s) => s + 17)}
                  >
                    New seed ({seed})
                  </Button>
                </Cluster>
              </div>
            </ResponsiveGrid>

            {activeTrace && analysis ? (
              <ResponsiveGrid minimum={165} gap={12}>
                <StatCard
                  label="Local comparisons"
                  value={activeTrace.finalMetrics.localComparisons}
                />
                <StatCard
                  label="Local shifts (I)"
                  value={activeTrace.finalMetrics.shifts}
                />
                <StatCard label="Max occupancy" value={analysis.maxOccupancy} />
                <StatCard
                  label="Occupancy variance"
                  value={analysis.occupancyVariance}
                />
                <StatCard
                  label="Worst-case cmp bound"
                  value={analysis.worstCaseLocalComparisonsBound}
                />
              </ResponsiveGrid>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Same Input, Different Bucket Counts */}
      <Card variant="framed">
        <CardHeader>
          <Cluster gap={8}>
            <Badge tone="note">
              Same Input ({n} items, {distribution}) Across Bucket Counts k =
              1..32
            </Badge>
          </Cluster>
        </CardHeader>
        <CardContent>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={multiBucketComparison}
                margin={{ top: 10, right: 14, left: -6, bottom: 4 }}
              >
                <AlgorithmBarGradients idPrefix="bucket-comp" />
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
                        title: `Buckets ${String(lbl ?? "")}`,
                        badge:
                          typeof datum?.maxOccupancy === "number"
                            ? `max ${datum.maxOccupancy}`
                            : undefined,
                      })}
                    />
                  )}
                />
                <Bar
                  dataKey="localComparisons"
                  name="Local Comparisons"
                  fill="url(#bucket-comp-primary)"
                  maxBarSize={36}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="shifts"
                  name="Local Shifts"
                  fill="url(#bucket-comp-highlight)"
                  maxBarSize={36}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Distribution Comparison Table */}
      <Card variant="framed">
        <CardHeader>
          <Cluster gap={8}>
            <Badge tone="note">
              Bucket Sort vs linear &amp; comparison sorting
            </Badge>
          </Cluster>
        </CardHeader>
        <CardContent>
          <Table
            label="Bucket Sort algorithm comparison matrix"
            className="rabit-algo-matrix-table"
            striped
          >
            <TableHeader>
              <TableRow>
                <TableCell header>Property</TableCell>
                <TableCell header>Bucket Sort</TableCell>
                <TableCell header>Counting Sort</TableCell>
                <TableCell header>Radix Sort</TableCell>
                <TableCell header>Merge Sort</TableCell>
                <TableCell header>Insertion Sort</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {BUCKET_VS_COMPARISON_ROWS.map((row) => (
                <TableRow key={row.property}>
                  <TableCell>
                    <strong>{row.property}</strong>
                  </TableCell>
                  <TableCell>{row.bucket}</TableCell>
                  <TableCell>{row.counting}</TableCell>
                  <TableCell>{row.radix}</TableCell>
                  <TableCell>{row.merge}</TableCell>
                  <TableCell>{row.insertion}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Stack>
  )
}
