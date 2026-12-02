"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  computeTheoreticalRadixSortMetrics,
  RADIX_VS_COMPARISON_ROWS,
  SUPPORTED_RADIX_BASES,
  type RadixBase,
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

export function RadixComplexityExplorer() {
  const [n, setN] = useState(16)
  const [maxValue, setMaxValue] = useState(9999)
  const [selectedBase, setSelectedBase] = useState<RadixBase>(10)

  const timeFormulaHtml = useMemo(
    () =>
      katex.renderToString(
        "T(n, d, b) = \\Theta\\!\\big(n + d(n + b)\\big),\\quad d = \\lceil\\log_b(\\max + 1)\\rceil",
        { throwOnError: false },
      ),
    [],
  )

  const spaceFormulaHtml = useMemo(
    () =>
      katex.renderToString("S(n, b) = 2n + b \\in \\Theta(n + b)", {
        throwOnError: false,
      }),
    [],
  )

  const baseComparisonData = useMemo(
    () =>
      SUPPORTED_RADIX_BASES.map((base) => {
        const metrics = computeTheoreticalRadixSortMetrics(n, maxValue, base)
        return {
          baseLabel: `Base ${base}`,
          base,
          passes: metrics.passes,
          timeUnits: metrics.theoreticalTimeUnits,
          auxSlots: metrics.auxiliaryStorageUnits,
        }
      }),
    [maxValue, n],
  )

  const activeMetrics = useMemo(
    () => computeTheoreticalRadixSortMetrics(n, maxValue, selectedBase),
    [maxValue, n, selectedBase],
  )

  const countingRangeSlots = maxValue + 1 + n

  return (
    <Stack gap={16}>
      {/* Asymptotic Formulas */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Parametric Time & Space Complexity"
            badge={<Badge tone="note">Base {selectedBase}</Badge>}
            helpTitle="LSD Radix Sort asymptotic formula"
            helpDescription="Total cost scales with digit pass count d = ceil(log_b(max + 1)) and work O(n + b) per stable counting pass."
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
                  Time complexity (no element comparisons during passes)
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
                  Auxiliary memory footprint (working + output + count)
                </Text>
                <div
                  style={{ marginTop: "0.35rem", overflowX: "auto" }}
                  dangerouslySetInnerHTML={{ __html: spaceFormulaHtml }}
                />
              </InsetPanel>
            </ResponsiveGrid>

            {/* Interactive Parameters */}
            <ResponsiveGrid minimum={200} gap={12}>
              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Input size (n)</span>
                  <Badge tone="note">{n}</Badge>
                </div>
                <Slider
                  label="Radix Sort input size n"
                  min={4}
                  max={64}
                  step={4}
                  value={[n]}
                  onValueChange={(next) => {
                    if (next[0] !== undefined) setN(next[0])
                  }}
                />
              </div>

              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Max key</span>
                  <Badge tone="note">{maxValue.toLocaleString()}</Badge>
                </div>
                <Cluster gap={8}>
                  {[99, 999, 9999, 999999].map((val) => (
                    <Button
                      key={val}
                      type="button"
                      size="sm"
                      variant={maxValue === val ? "primary" : "outline"}
                      onClick={() => setMaxValue(val)}
                    >
                      {val.toLocaleString()}
                    </Button>
                  ))}
                </Cluster>
              </div>

              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Focus base</span>
                  <Badge tone="note">b = {selectedBase}</Badge>
                </div>
                <Cluster gap={8}>
                  {SUPPORTED_RADIX_BASES.map((b) => (
                    <Button
                      key={b}
                      type="button"
                      size="sm"
                      variant={selectedBase === b ? "primary" : "outline"}
                      onClick={() => setSelectedBase(b)}
                    >
                      b={b}
                    </Button>
                  ))}
                </Cluster>
              </div>
            </ResponsiveGrid>

            {/* Live Readout vs Dense Counting Sort */}
            <ResponsiveGrid minimum={175} gap={12}>
              <StatCard
                label="Digit passes (d)"
                value={`${activeMetrics.passes} passes`}
              />
              <StatCard
                label="Digit extractions (2nd)"
                value={`${activeMetrics.digitExtractions} ops`}
              />
              <StatCard
                label="Radix aux slots (2n + b)"
                value={`${activeMetrics.auxiliaryStorageUnits} slots`}
              />
              <StatCard
                label="Dense Counting slots (n + k)"
                value={`${countingRangeSlots.toLocaleString()} slots`}
              />
            </ResponsiveGrid>
          </Stack>
        </CardContent>
      </Card>

      {/* Base Trade-off Chart */}
      <Card variant="framed">
        <CardHeader>
          <Cluster gap={8}>
            <Badge tone="note">
              Base Trade-Off: Passes (d) vs Bucket Cost Across Bases 2, 4, 8,
              10, 16
            </Badge>
          </Cluster>
        </CardHeader>
        <CardContent>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={baseComparisonData}
                margin={{ top: 10, right: 14, left: -6, bottom: 4 }}
              >
                <AlgorithmBarGradients idPrefix="radix-base" />
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  strokeOpacity={0.55}
                />
                <XAxis
                  dataKey="baseLabel"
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
                      formatTitle={(lbl) => ({
                        title: String(lbl ?? ""),
                        badge: `n=${n}`,
                      })}
                    />
                  )}
                />
                <Bar
                  dataKey="passes"
                  name="Digit Passes (d)"
                  fill="url(#radix-base-primary)"
                  maxBarSize={36}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="timeUnits"
                  name="Total d(n+b)+n-1 Units"
                  fill="url(#radix-base-secondary)"
                  maxBarSize={36}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Algorithm Comparison Matrix */}
      <Card variant="framed">
        <CardHeader>
          <Cluster gap={8}>
            <Badge tone="note">
              Radix Sort vs comparison &amp; counting sorts
            </Badge>
          </Cluster>
        </CardHeader>
        <CardContent>
          <Table
            label="Radix Sort complexity comparison matrix"
            className="rabit-algo-matrix-table"
            striped
          >
            <TableHeader>
              <TableRow>
                <TableCell header>Property</TableCell>
                <TableCell header>Radix Sort</TableCell>
                <TableCell header>Counting Sort</TableCell>
                <TableCell header>Merge Sort</TableCell>
                <TableCell header>Quick Sort</TableCell>
                <TableCell header>Heap Sort</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {RADIX_VS_COMPARISON_ROWS.map((row) => (
                <TableRow key={row.property}>
                  <TableCell>
                    <strong>{row.property}</strong>
                  </TableCell>
                  <TableCell>{row.radix}</TableCell>
                  <TableCell>{row.counting}</TableCell>
                  <TableCell>{row.merge}</TableCell>
                  <TableCell>{row.quick}</TableCell>
                  <TableCell>{row.heap}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Stack>
  )
}
