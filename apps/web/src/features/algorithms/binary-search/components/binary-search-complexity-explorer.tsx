"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BINARY_SEARCH_MODES,
  binarySearchAlgorithm,
  computeBinarySearchTheoreticalMetrics,
  generateExecutionTrace,
  type BinarySearchImplementation,
  type BinarySearchMode,
} from "@rabit/algorithm-engine"
import {
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  SelectField,
  Slider,
  Stack,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

export function BinarySearchComplexityExplorer({
  initialSize = 16,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(Math.max(4, Math.min(4096, initialSize)))
  const [mode, setMode] = useState<BinarySearchMode>("standard")
  const [impl, setImpl] = useState<BinarySearchImplementation>("iterative")

  const metrics = computeBinarySearchTheoreticalMetrics(size, mode, impl)

  const measuredRun = useMemo(() => {
    const sampleSize = Math.min(128, size)
    const sortedValues = Array.from(
      { length: sampleSize },
      (_, i) => (i + 1) * 3,
    )
    const target = sortedValues[Math.floor((sampleSize * 3) / 4)] ?? 0
    const effectiveImpl: BinarySearchImplementation =
      mode === "standard" ? impl : "iterative"
    const res = generateExecutionTrace(binarySearchAlgorithm, {
      values: sortedValues,
      target,
      mode,
      implementation: effectiveImpl,
    })
    if (!res.ok) return null
    return {
      sampleSize,
      probes: res.trace.finalMetrics.probes ?? 0,
      comparisons: res.trace.finalMetrics.comparisons ?? 0,
      peakDepth: res.trace.finalMetrics.maxRecursionDepth ?? 0,
    }
  }, [size, mode, impl])

  const modeLabel =
    BINARY_SEARCH_MODES.find((m) => m.id === mode)?.label ?? mode

  return (
    <Card variant="framed" data-testid="binary-search-complexity-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Logarithmic Complexity Explorer"
          meta={`n = ${metrics.n.toLocaleString()} sorted elements`}
          helpTitle="Why Binary Search scales logarithmically"
          helpDescription="Each comparison eliminates roughly half the remaining interval, keeping worst-case probes within floor(log2 n) + 1."
          helpContent={
            <div className="rabit-lub-help-body">
              <span>
                Compare iterative O(1) auxiliary space against recursive
                call-stack depth <code>O(log n)</code>.
              </span>
            </div>
          }
        />
      </CardHeader>
      <CardContent>
        <Stack gap={16}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "0.85rem",
              alignItems: "end",
            }}
          >
            <Stack gap={8}>
              <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                Sorted array size (n): <strong>{size.toLocaleString()}</strong>
              </label>
              <Slider
                label={`Sorted array size n = ${size}`}
                min={1}
                max={4096}
                step={1}
                value={[size]}
                onValueChange={(vals) => {
                  if (vals[0] !== undefined) setSize(vals[0])
                }}
              />
            </Stack>

            <SelectField
              label="Search mode"
              value={mode}
              valueLabel={modeLabel}
              onValueChange={(val) => {
                const next = val as BinarySearchMode
                setMode(next)
                if (next !== "standard" && impl === "recursive") {
                  setImpl("iterative")
                }
              }}
              options={BINARY_SEARCH_MODES.map((m) => ({
                value: m.id,
                label: m.label,
              }))}
            />

            <SelectField
              label="Implementation"
              value={mode === "standard" ? impl : "iterative"}
              valueLabel={
                mode === "standard" && impl === "recursive"
                  ? "Recursive call stack"
                  : "Iterative loop"
              }
              onValueChange={(val) =>
                setImpl(val as BinarySearchImplementation)
              }
              options={[
                { value: "iterative", label: "Iterative loop" },
                ...(mode === "standard"
                  ? [{ value: "recursive", label: "Recursive call stack" }]
                  : []),
              ]}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "0.65rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <InsetPanel>
              <Stack gap={4}>
                <span className="rabit-algo-kicker">
                  Binary Search max probes
                </span>
                <strong style={{ fontSize: "1.15rem" }}>
                  {metrics.maxProbes} probe{metrics.maxProbes === 1 ? "" : "s"}
                </strong>
                <Text
                  variant="small"
                  as="span"
                  style={{ color: "var(--text-secondary)" }}
                >
                  floor(log2({metrics.n})) + 1
                  {mode === "all" ? " (×2 boundaries)" : ""}
                </Text>
              </Stack>
            </InsetPanel>

            <InsetPanel>
              <Stack gap={4}>
                <span className="rabit-algo-kicker">
                  Linear Search worst case
                </span>
                <strong style={{ fontSize: "1.15rem" }}>
                  {metrics.linearWorstProbes.toLocaleString()} probes
                </strong>
                <Text
                  variant="small"
                  as="span"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {metrics.probeReductionPercent.toFixed(1)}% fewer probes (
                  {metrics.speedupFactor.toFixed(1)}×)
                </Text>
              </Stack>
            </InsetPanel>

            <InsetPanel>
              <Stack gap={4}>
                <span className="rabit-algo-kicker">Auxiliary space</span>
                <strong style={{ fontSize: "1.15rem" }}>
                  {metrics.auxiliarySpace}
                </strong>
                <Text
                  variant="small"
                  as="span"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Excludes optional O(n) sorting preprocessing
                </Text>
              </Stack>
            </InsetPanel>

            {measuredRun && (
              <InsetPanel>
                <Stack gap={4}>
                  <span className="rabit-algo-kicker">
                    Measured run (n = {measuredRun.sampleSize})
                  </span>
                  <strong style={{ fontSize: "1.15rem" }}>
                    {measuredRun.probes} probes · {measuredRun.comparisons} cmp
                  </strong>
                  <Text
                    variant="small"
                    as="span"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {impl === "recursive" && mode === "standard"
                      ? `Peak call depth: ${measuredRun.peakDepth}`
                      : "Executed via @rabit/algorithm-engine"}
                  </Text>
                </Stack>
              </InsetPanel>
            )}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
