"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  computeTheoreticalCountingSortMetrics,
  COUNTING_VS_COMPARISON_ROWS,
  countingSortAlgorithm,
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

export function CountingComplexityExplorer() {
  const [n, setN] = useState(32)
  const [rangeK, setRangeK] = useState(16)
  const [offsetMin, setOffsetMin] = useState(-4)
  const [distribution, setDistribution] = useState<
    "random" | "ascending" | "descending" | "all-equal"
  >("random")

  const generatedValues = useMemo(() => {
    const safeHigh = offsetMin + Math.max(1, rangeK) - 1
    if (distribution === "all-equal") {
      return Array.from({ length: n }, () => offsetMin)
    }
    const base = generatePresetArray({
      preset: distribution,
      length: n,
      minValue: offsetMin,
      maxValue: safeHigh,
      seed: 42,
    })
    // Ensure both min and max extremes are exercised so effective span matches rangeK
    if (base.length >= 2 && distribution === "random") {
      base[0] = offsetMin
      base[base.length - 1] = safeHigh
    }
    return base
  }, [distribution, n, offsetMin, rangeK])

  const liveRun = useMemo(() => {
    const out = generateExecutionTrace(
      countingSortAlgorithm,
      { values: generatedValues },
      { seed: 42, variant: "stable-prefix" },
    )
    if (!out.ok) return null
    const cs = out.trace.finalState.countingState
    return {
      n: out.trace.finalState.items.length,
      k: cs?.range ?? 0,
      rangeComparisons: out.trace.finalMetrics.rangeComparisons,
      freqIncrements: out.trace.finalMetrics.frequencyIncrements,
      prefixUpdates: out.trace.finalMetrics.prefixUpdates,
      outputWrites: out.trace.finalMetrics.outputWrites,
      countWrites: out.trace.finalMetrics.countBufferWrites,
      auxSlots: out.trace.finalMetrics.auxiliaryStorageUnits,
    }
  }, [generatedValues])

  const theoretical = useMemo(
    () => computeTheoreticalCountingSortMetrics(n, liveRun?.k ?? rangeK),
    [liveRun?.k, n, rangeK],
  )

  const complexityMathHtml = useMemo(
    () =>
      katex.renderToString(
        String.raw`\Theta(n + k) = \Theta(${n} + ${liveRun?.k ?? rangeK}) \quad\text{with ratio }\frac{k}{n}=${theoretical.rangeToInputRatio.toFixed(2)}\times`,
        { throwOnError: false, displayMode: true },
      ),
    [liveRun?.k, n, rangeK, theoretical.rangeToInputRatio],
  )

  const inputPct = liveRun
    ? (liveRun.n / Math.max(1, liveRun.n + liveRun.auxSlots)) * 100
    : 33
  const countPct = liveRun
    ? (liveRun.k / Math.max(1, liveRun.n + liveRun.auxSlots)) * 100
    : 33
  const outputPct = Math.max(0, 100 - inputPct - countPct)

  return (
    <Stack gap={16}>
      <Card variant="framed" data-testid="counting-complexity-explorer">
        <CardHeader>
          <AlgorithmCardHeader
            title="Counting Sort complexity across input size n, range k, and signed offsets"
            as="h3"
            badge={
              <Badge
                tone={theoretical.rangeToInputRatio > 2 ? "warning" : "success"}
              >
                k / n = {theoretical.rangeToInputRatio.toFixed(2)}×
              </Badge>
            }
            helpTitle="Range & memory explorer"
            helpDescription="Inspect how key span k = max - min + 1 scales the count array size relative to input size n, and watch when k/n makes dense counting expensive."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-learn-preset-grid">
              {(
                ["random", "ascending", "descending", "all-equal"] as const
              ).map((dist) => (
                <Button
                  key={dist}
                  size="sm"
                  variant={distribution === dist ? "primary" : "outline"}
                  onClick={() => setDistribution(dist)}
                >
                  {dist === "all-equal"
                    ? "All equal"
                    : dist.charAt(0).toUpperCase() + dist.slice(1)}
                </Button>
              ))}
            </div>

            <ResponsiveGrid minimum={190} gap={12}>
              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Input size (n)</span>
                  <Badge tone="note">{n}</Badge>
                </div>
                <Slider
                  label="Counting Sort input size n"
                  min={4}
                  max={64}
                  step={2}
                  value={[n]}
                  onValueChange={(next) => {
                    if (next[0] !== undefined) setN(next[0])
                  }}
                />
              </div>
              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Numeric range (k)</span>
                  <Badge tone="note">{rangeK}</Badge>
                </div>
                <Slider
                  label="Counting Sort numeric range k"
                  min={2}
                  max={48}
                  step={1}
                  value={[rangeK]}
                  onValueChange={(next) => {
                    if (next[0] !== undefined) setRangeK(next[0])
                  }}
                />
              </div>
              <div className="rabit-learn-slider-field">
                <div className="rabit-learn-slider-head">
                  <span>Minimum signed offset</span>
                  <Badge tone="note">{offsetMin}</Badge>
                </div>
                <Slider
                  label="Counting Sort negative offset minimum"
                  min={-15}
                  max={5}
                  step={1}
                  value={[offsetMin]}
                  onValueChange={(next) => {
                    if (next[0] !== undefined) setOffsetMin(next[0])
                  }}
                />
              </div>
            </ResponsiveGrid>

            {liveRun && (
              <>
                <ResponsiveGrid minimum={175} gap={12}>
                  <StatCard
                    label="Auxiliary slots (n + k)"
                    value={liveRun.auxSlots}
                    description={`${liveRun.k} count + ${liveRun.n} output`}
                  />
                  <StatCard
                    label="Range / input ratio"
                    value={`${theoretical.rangeToInputRatio.toFixed(2)}×`}
                    description={`k=${liveRun.k} vs n=${liveRun.n}`}
                  />
                  <StatCard
                    label="Count buffer writes"
                    value={liveRun.countWrites}
                    description={`${liveRun.freqIncrements} freq + ${liveRun.prefixUpdates} prefix + ${liveRun.outputWrites} cursor + init`}
                  />
                  <StatCard
                    label="Output / range cmp"
                    value={`${liveRun.outputWrites} / ${liveRun.rangeComparisons}`}
                    description="0 sorting swaps"
                  />
                </ResponsiveGrid>

                <InsetPanel>
                  <Stack gap={8}>
                    <Cluster
                      gap={8}
                      style={{
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Badge tone="note">Logical buffer distribution</Badge>
                      <Text variant="small" as="span">
                        Input {liveRun.n} · Count {liveRun.k} · Output{" "}
                        {liveRun.n} slots
                      </Text>
                    </Cluster>
                    <div
                      style={{
                        height: "10px",
                        borderRadius: "999px",
                        background: "var(--surface-elevated)",
                        overflow: "hidden",
                        display: "flex",
                      }}
                    >
                      <div
                        style={{
                          width: `${inputPct}%`,
                          background: "var(--viz-state-key, #8b5cf6)",
                        }}
                      />
                      <div
                        style={{
                          width: `${countPct}%`,
                          background: "var(--viz-state-shift, #f59e0b)",
                        }}
                      />
                      <div
                        style={{
                          width: `${outputPct}%`,
                          background: "var(--viz-state-done, #22c55e)",
                        }}
                      />
                    </div>
                  </Stack>
                </InsetPanel>
              </>
            )}

            <InsetPanel>
              <Stack gap={8}>
                <div
                  style={{ overflowX: "auto" }}
                  dangerouslySetInnerHTML={{ __html: complexityMathHtml }}
                />
                <Text
                  variant="small"
                  as="p"
                  style={{ margin: 0, color: "var(--text-secondary)" }}
                >
                  {theoretical.rangeToInputRatio > 2
                    ? "Sparse range detected (k > 2n): dense count allocation and zero-fill prefix passes dominate total work even when input size n is small."
                    : "Compact range (k ≤ 2n): Counting Sort runs in linear work proportional to n with zero physical swaps and guaranteed stability."}
                </Text>
              </Stack>
            </InsetPanel>
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <Cluster gap={8}>
            <Badge tone="note">Counting Sort vs comparison sorting</Badge>
          </Cluster>
        </CardHeader>
        <CardContent>
          <Table
            label="Counting Sort vs comparison sorting comparison matrix"
            className="rabit-algo-matrix-table"
            striped
          >
            <TableHeader>
              <TableRow>
                <TableCell header>Property</TableCell>
                <TableCell header>Counting Sort</TableCell>
                <TableCell header>Heap Sort</TableCell>
                <TableCell header>Merge Sort</TableCell>
                <TableCell header>Quick Sort</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COUNTING_VS_COMPARISON_ROWS.map((row) => (
                <TableRow key={row.property}>
                  <TableCell>{row.property}</TableCell>
                  <TableCell>
                    <strong>{row.counting}</strong>
                  </TableCell>
                  <TableCell>{row.heap}</TableCell>
                  <TableCell>{row.merge}</TableCell>
                  <TableCell>{row.quick}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Stack>
  )
}
