"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  ComplexityChart,
  type ComplexityChartPoint,
} from "@/components/mdx/algorithms/complexity-chart"
import {
  applyUniversalEvent,
  binarySearchAlgorithm,
  calculateFibonacciProbe,
  computeFibonacciAtIndex,
  fibonacciSearchAlgorithm,
  generateCoveringFibonacciTriple,
  generateExecutionTrace,
  GOLDEN_RATIO,
  reduceFibonacciLeft,
  reduceFibonacciRight,
  type FibonacciSearchMode,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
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
  Switch,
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

export function FibonacciSequenceExplorer({
  initialIndex = 7,
}: {
  initialIndex?: number
}) {
  const [fibIndex, setFibIndex] = useState(
    Math.max(2, Math.min(20, initialIndex)),
  )
  const [arrayLength, setArrayLength] = useState(10)
  const [showApprox, setShowApprox] = useState(true)
  const [showPartition, setShowPartition] = useState(true)

  const fibInfo = useMemo(() => computeFibonacciAtIndex(fibIndex), [fibIndex])
  const covering = useMemo(
    () => generateCoveringFibonacciTriple(arrayLength),
    [arrayLength],
  )

  const formulaHtml = useMemo(
    () =>
      renderMath(
        String.raw`F_{${fibInfo.index}} = ${fibInfo.prev2} + ${fibInfo.prev1} = ${fibInfo.value}`,
      ),
    [fibInfo],
  )

  const leftPct = (fibInfo.prev2 / Math.max(1, fibInfo.value)) * 100
  const rightPct = Math.max(0, 100 - leftPct)

  return (
    <Card variant="framed" data-testid="fibonacci-sequence-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Fibonacci Sequence & Golden-Ratio Explorer"
          meta={`F(${fibInfo.index}) = ${fibInfo.value} · Covering window for n = ${arrayLength}: ${covering.fibM}`}
          helpTitle="Golden-ratio convergence"
          helpDescription="Exact iterative integer additions satisfy F(m) = F(m - 1) + F(m - 2). As m increases, consecutive ratios F(m) / F(m - 1) converge toward phi = (1 + sqrt(5)) / 2 ≈ 1.618034."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={170} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">
                Fibonacci index: <strong>F({fibInfo.index})</strong>
              </Text>
              <Slider
                label="Fibonacci index"
                min={2}
                max={20}
                step={1}
                value={[fibInfo.index]}
                onValueChange={(v) => setFibIndex(v[0] ?? 7)}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                Array length n: <strong>{arrayLength}</strong> (covering window{" "}
                {covering.fibM})
              </Text>
              <Slider
                label="Covering array length"
                min={1}
                max={128}
                step={1}
                value={[arrayLength]}
                onValueChange={(v) => setArrayLength(v[0] ?? 10)}
              />
            </Stack>
            <Stack gap={8}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                  fontSize: "0.82rem",
                }}
              >
                <span>Show partition bar</span>
                <Switch
                  checked={showPartition}
                  aria-label="Show partition bar"
                  onCheckedChange={setShowPartition}
                />
              </label>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                  fontSize: "0.82rem",
                }}
              >
                <span>Show approximation</span>
                <Switch
                  checked={showApprox}
                  aria-label="Show golden ratio approximation"
                  onCheckedChange={setShowApprox}
                />
              </label>
            </Stack>
          </ResponsiveGrid>

          <ResponsiveGrid minimum={120} gap={8}>
            <StatCard
              label={`F(${fibInfo.index - 2})`}
              value={String(fibInfo.prev2)}
            />
            <StatCard
              label={`F(${fibInfo.index - 1})`}
              value={String(fibInfo.prev1)}
            />
            <StatCard
              label={`F(${fibInfo.index})`}
              value={String(fibInfo.value)}
            />
            <StatCard
              label={`Covering n=${arrayLength}`}
              value={`${covering.fibM} (${covering.additions} adds)`}
            />
          </ResponsiveGrid>

          <InsetPanel>
            <div dangerouslySetInnerHTML={{ __html: formulaHtml }} />
          </InsetPanel>

          {showPartition && (
            <div className="rabit-fib-partition-bar">
              <div
                className="rabit-fib-seg rabit-fib-seg--left"
                style={{ width: `${leftPct}%` }}
              >
                <span>{fibInfo.prev2}</span>
              </div>
              <div
                className="rabit-fib-seg rabit-fib-seg--right"
                style={{ width: `${rightPct}%` }}
              >
                <span>{fibInfo.prev1}</span>
              </div>
            </div>
          )}

          {showApprox && (
            <ResponsiveGrid minimum={140} gap={8}>
              <StatCard
                label="Consecutive ratio"
                value={fibInfo.ratio !== null ? fibInfo.ratio.toFixed(6) : "—"}
              />
              <StatCard
                label="Golden ratio φ"
                value={GOLDEN_RATIO.toFixed(6)}
              />
              <StatCard
                label="Difference from φ"
                value={
                  fibInfo.goldenDiff !== null
                    ? fibInfo.goldenDiff.toFixed(8)
                    : "—"
                }
              />
              <StatCard
                label="φ^m / √5 estimate"
                value={fibInfo.approximation.toFixed(2)}
              />
            </ResponsiveGrid>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

interface HypotheticalStep {
  direction: "Initial" | "Left" | "Right"
  fibM2: number
  fibM1: number
  fibM: number
}

const INITIAL_WINDOWS = [
  { value: "8", label: "Window 8 -> (3, 5, 8)" },
  { value: "13", label: "Window 13 -> (5, 8, 13)" },
  { value: "21", label: "Window 21 -> (8, 13, 21)" },
  { value: "34", label: "Window 34 -> (13, 21, 34)" },
] as const

function tripleForWindow(size: number) {
  const covering = generateCoveringFibonacciTriple(size)
  return { fibM2: covering.fibM2, fibM1: covering.fibM1, fibM: covering.fibM }
}

export function FibonacciPartitionExplorer() {
  const [windowChoice, setWindowChoice] = useState("13")
  const [history, setHistory] = useState<HypotheticalStep[]>(() => {
    const t = tripleForWindow(13)
    return [{ direction: "Initial", ...t }]
  })

  const current = history[history.length - 1] ?? {
    direction: "Initial" as const,
    ...tripleForWindow(13),
  }

  const handleSelectWindow = (next: string) => {
    setWindowChoice(next)
    const t = tripleForWindow(Number(next))
    setHistory([{ direction: "Initial", ...t }])
  }

  const canStep = current.fibM > 1
  const leftPct = (current.fibM2 / Math.max(1, current.fibM)) * 100
  const rightPct = Math.max(0, 100 - leftPct)

  const handleReduceLeft = () => {
    if (!canStep) return
    const next = reduceFibonacciLeft(current)
    setHistory((prev) => [...prev, { direction: "Left", ...next }])
  }

  const handleReduceRight = () => {
    if (!canStep) return
    const next = reduceFibonacciRight(current)
    setHistory((prev) => [...prev, { direction: "Right", ...next }])
  }

  return (
    <Card variant="framed" data-testid="fibonacci-partition-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Interactive Partition Reduction Explorer"
          meta="Hypothetical mathematical transitions — explore left vs right Fibonacci shrinking"
          helpTitle="Mathematical transition explorer"
          helpDescription="Selected Left or Right steps illustrate hypothetical window reductions on (F(m-2), F(m-1), F(m)) rather than live array comparisons."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <InlineMessage variant="information">
            Mathematical transition explorer: directions below are hypothetical
            structural reductions rather than comparisons against target values.
          </InlineMessage>

          <SelectField
            label="Initial Fibonacci window"
            value={windowChoice}
            onValueChange={handleSelectWindow}
            options={[...INITIAL_WINDOWS]}
          />

          <ResponsiveGrid minimum={110} gap={8}>
            <StatCard label="F(m−2)" value={String(current.fibM2)} />
            <StatCard label="F(m−1)" value={String(current.fibM1)} />
            <StatCard label="F(m) window" value={String(current.fibM)} />
          </ResponsiveGrid>

          <div className="rabit-fib-partition-bar">
            <div
              className="rabit-fib-seg rabit-fib-seg--left"
              style={{ width: `${leftPct}%` }}
            >
              <span>{current.fibM2}</span>
            </div>
            <div
              className="rabit-fib-seg rabit-fib-seg--right"
              style={{ width: `${rightPct}%` }}
            >
              <span>{current.fibM1}</span>
            </div>
          </div>

          <div className="rabit-algo-row">
            <Button
              size="sm"
              variant="outline"
              disabled={!canStep}
              onClick={handleReduceLeft}
            >
              Reduce left
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!canStep}
              onClick={handleReduceRight}
            >
              Reduce right
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={history.length <= 1}
              onClick={() => setHistory((prev) => prev.slice(0, -1))}
            >
              Undo
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={history.length <= 1}
              onClick={() => handleSelectWindow(windowChoice)}
            >
              Reset
            </Button>
          </div>

          <div className="rabit-fib-table-scroll">
            <Table label="Hypothetical Fibonacci window reductions">
              <TableHeader>
                <TableRow>
                  <TableCell header>Direction</TableCell>
                  <TableCell header>F(m−2)</TableCell>
                  <TableCell header>F(m−1)</TableCell>
                  <TableCell header>Window</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((row, idx) => (
                  <TableRow key={`hyp-${idx}-${row.fibM}`}>
                    <TableCell>{row.direction}</TableCell>
                    <TableCell>{row.fibM2}</TableCell>
                    <TableCell>{row.fibM1}</TableCell>
                    <TableCell>
                      <strong>{row.fibM}</strong>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function FibonacciProbeExplorer() {
  const [n, setN] = useState(10)
  const [offset, setOffset] = useState(-1)
  const [fibM2, setFibM2] = useState(5)

  const probe = useMemo(
    () =>
      calculateFibonacciProbe({
        offset: Math.min(offset, n - 2),
        fibM2,
        arrayLength: n,
      }),
    [fibM2, n, offset],
  )

  const formulaHtml = useMemo(
    () =>
      renderMath(
        String.raw`i = \min(${probe.offset} + ${probe.fibM2},\; ${probe.maxIndex}) = ${probe.clampedIndex}`,
      ),
    [probe],
  )

  return (
    <Card variant="framed" data-testid="fibonacci-probe-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Probe Calculation & Clamping Explorer"
          meta={`Inspect i = min(offset + F(m-2), n - 1)`}
          helpTitle="Why probe clamping matters"
          helpDescription="When conceptual Fibonacci window F(m) exceeds n, offset + F(m-2) can reach or exceed n. Clamping via min(..., n - 1) keeps every read strictly inside valid array bounds."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={160} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">Array length n: {n}</Text>
              <Slider
                label="Probe explorer length"
                min={2}
                max={32}
                step={1}
                value={[n]}
                onValueChange={(v) => setN(v[0] ?? 10)}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">Offset: {Math.min(offset, n - 2)}</Text>
              <Slider
                label="Probe offset"
                min={-1}
                max={Math.max(-1, n - 2)}
                step={1}
                value={[Math.min(offset, n - 2)]}
                onValueChange={(v) => setOffset(v[0] ?? -1)}
              />
            </Stack>
            <SelectField
              label="Current F(m-2)"
              value={String(fibM2)}
              onValueChange={(v) => setFibM2(Number(v))}
              options={[
                { value: "1", label: "F(m-2) = 1" },
                { value: "2", label: "F(m-2) = 2" },
                { value: "3", label: "F(m-2) = 3" },
                { value: "5", label: "F(m-2) = 5" },
                { value: "8", label: "F(m-2) = 8" },
                { value: "13", label: "F(m-2) = 13" },
              ]}
            />
          </ResponsiveGrid>

          <InsetPanel>
            <div dangerouslySetInnerHTML={{ __html: formulaHtml }} />
          </InsetPanel>

          <ResponsiveGrid minimum={120} gap={8}>
            <StatCard label="Raw index" value={String(probe.rawIndex)} />
            <StatCard label="Max valid (n−1)" value={String(probe.maxIndex)} />
            <StatCard label="Probe index" value={String(probe.clampedIndex)} />
            <StatCard
              label="Clamped?"
              value={probe.wasClamped ? "Yes (safe clamp)" : "No"}
            />
          </ResponsiveGrid>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function FibonacciSearchComplexityExplorer({
  initialSize = 32,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(Math.max(4, Math.min(128, initialSize)))
  const [targetRatio, setTargetRatio] = useState(65)
  const [present, setPresent] = useState("present")
  const [mode, setMode] = useState<FibonacciSearchMode>("any-match")
  const [distribution, setDistribution] = useState("distinct")

  const values = useMemo(() => {
    if (distribution === "duplicates") {
      return Array.from({ length: size }, (_, i) => Math.floor(i / 2) * 10 + 10)
    }
    return Array.from({ length: size }, (_, i) => (i + 1) * 10)
  }, [distribution, size])

  const targetIndex = Math.max(
    0,
    Math.min(size - 1, Math.round(((size - 1) * targetRatio) / 100)),
  )
  const target =
    present === "missing"
      ? (values[targetIndex] ?? 10) + 5
      : (values[targetIndex] ?? 10)

  const analysis = useMemo(() => {
    const fibRes = generateExecutionTrace(
      fibonacciSearchAlgorithm,
      { values, target, mode },
      { variant: mode },
    )
    const binRes = generateExecutionTrace(binarySearchAlgorithm, {
      values,
      target,
      mode: mode === "first-occurrence" ? "first" : "standard",
      implementation: "iterative",
    })
    if (!fibRes.ok || !binRes.ok) return null

    let state = fibRes.trace.initialState
    for (const evt of fibRes.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    return {
      fibTrace: fibRes.trace,
      fibState: state.fibonacciSearchState,
      binTrace: binRes.trace,
    }
  }, [mode, target, values])

  const chartData = useMemo<ComplexityChartPoint[]>(() => {
    return [8, 16, 32, 64, 128, 256, 512, 1024].map((n) => ({
      label: `n=${n}`,
      comparisons: Math.ceil(Math.log2(n + 1)),
      writesOrSwaps: generateCoveringFibonacciTriple(n).additions,
    }))
  }, [])

  return (
    <Card variant="framed" data-testid="fibonacci-complexity-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Actual Fibonacci Search Complexity Explorer"
          meta="Executes the real Fibonacci Search engine and reports reads vs initialization additions separately"
          helpTitle="Initialization vs searching operations"
          helpDescription="Fibonacci initialization additions grow Θ(log n) and occur once per search call; search-phase reads and comparisons remain bounded by Θ(log n). Compare both quantities cleanly without merging different operation classes."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={160} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">Array size: {size} elements</Text>
              <Slider
                label="Fibonacci complexity size"
                min={4}
                max={128}
                step={2}
                value={[size]}
                onValueChange={(v) => setSize(v[0] ?? 32)}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                Target position: {targetRatio}% (target = {target})
              </Text>
              <Slider
                label="Target position percentage"
                min={0}
                max={100}
                step={5}
                value={[targetRatio]}
                onValueChange={(v) => setTargetRatio(v[0] ?? 65)}
              />
            </Stack>
            <SelectField
              label="Target presence"
              value={present}
              onValueChange={setPresent}
              options={[
                { value: "present", label: "Present in array" },
                { value: "missing", label: "Missing target" },
              ]}
            />
            <SelectField
              label="Search mode"
              value={mode}
              onValueChange={(val) => setMode(val as FibonacciSearchMode)}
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
                { value: "distinct", label: "Distinct ascending" },
                { value: "duplicates", label: "Duplicate clusters" },
              ]}
            />
          </ResponsiveGrid>

          {analysis && (
            <>
              <ResponsiveGrid minimum={125} gap={8}>
                <StatCard
                  label="Fibonacci additions"
                  value={String(
                    analysis.fibTrace.finalMetrics.fibonacciAdditions,
                  )}
                />
                <StatCard
                  label="Search probes (reads)"
                  value={String(analysis.fibTrace.finalMetrics.reads)}
                />
                <StatCard
                  label="Value comparisons"
                  value={String(analysis.fibTrace.finalMetrics.comparisons)}
                />
                <StatCard
                  label="Window reductions"
                  value={String(
                    analysis.fibTrace.finalMetrics.windowReductions,
                  )}
                />
                <StatCard
                  label="Final candidate checks"
                  value={String(
                    analysis.fibTrace.finalMetrics.finalCandidateProbes,
                  )}
                />
                <StatCard
                  label="Actual result"
                  value={String(analysis.fibState?.result?.index ?? -1)}
                />
              </ResponsiveGrid>

              <InsetPanel>
                <div
                  style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}
                >
                  <Badge tone="note">
                    Fibonacci reads: {analysis.fibTrace.finalMetrics.reads} (+
                    {analysis.fibTrace.finalMetrics.fibonacciAdditions} init
                    adds)
                  </Badge>
                  <Badge tone="note">
                    Binary Search reads: {analysis.binTrace.finalMetrics.reads}
                  </Badge>
                </div>
              </InsetPanel>
            </>
          )}

          <ComplexityChart
            idPrefix="fibonacci-complexity"
            data={chartData}
            secondaryLabel="Fibonacci initialization additions"
          />
        </Stack>
      </CardContent>
    </Card>
  )
}
