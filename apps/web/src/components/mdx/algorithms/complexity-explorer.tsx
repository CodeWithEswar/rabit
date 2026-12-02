"use client"

import {
  createSeededRng,
  generateExecutionTrace,
} from "@rabit/algorithm-engine"
import {
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  ResponsiveGrid,
  Slider,
  Stack,
  StatCard,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"
import { ComplexityChart } from "./complexity-chart"
import { resolveValidatedAlgorithm } from "./helpers"

export function ComplexityExplorer({
  algorithmId,
  initialSize = 16,
  maxSize = 64,
}: {
  algorithmId?: string
  initialSize?: number
  maxSize?: number
}) {
  const def = useMemo(
    () =>
      algorithmId
        ? resolveValidatedAlgorithm({ algorithmId })
        : null,
    [algorithmId],
  )
  const [n, setN] = useState(() => Math.max(4, Math.min(maxSize, initialSize)))

  const mathGrowth = useMemo(() => {
    const log2 = Math.max(1, Math.round(Math.log2(Math.max(2, n))))
    return {
      constant: 1,
      logarithmic: log2,
      linear: n,
      linearithmic: n * log2,
      quadratic: n * n,
      triangular: Math.floor((n * (n - 1)) / 2),
    }
  }, [n])

  const empirical = useMemo(() => {
    if (!def) return null
    const rng = createSeededRng(20113 + n)
    const sorted = Array.from({ length: n }, (_, i) => i + 1)
    const random = Array.from({ length: n }, () => Math.floor(rng() * (n * 2)) + 1)
    const reversed = Array.from({ length: n }, (_, i) => n - i)

    const cases =
      def.id === "binary-search"
        ? [
            { label: "Sorted (best midpoint)", values: sorted, target: sorted[Math.floor((n - 1) / 2)] ?? 1 },
            { label: "Sorted (upper quartile)", values: sorted, target: sorted[Math.floor((n * 3) / 4)] ?? 1 },
            { label: "Sorted (absent)", values: sorted, target: n * 2 + 5 },
          ]
        : [
            { label: "Sorted", values: sorted },
            { label: "Seeded random", values: random },
            { label: "Reversed", values: reversed },
          ]

    return cases.map((item) => {
      const { label, values } = item
      const out = generateExecutionTrace(
        def,
        def.id === "binary-search"
          ? {
              values,
              target: (item as { target?: number }).target ?? 1,
              mode: "standard",
              implementation: "iterative",
            }
          : def.id === "linear-search"
            ? {
                values,
                target: values[Math.floor(values.length / 2)] ?? 1,
                mode: "first",
              }
            : def.id === "bucket-sort"
              ? { values: values.map((v) => Math.max(1, Math.min(99, v))) }
              : { values },
        { limits: { maxTraceEvents: 15_000 } },
      )
      if (!out.ok) {
        return { label, comparisons: 0, writesOrSwaps: 0 }
      }
      const m = out.trace.finalMetrics
      return {
        label,
        comparisons: m.comparisons ?? m.reads ?? 0,
        writesOrSwaps: (m.swaps ?? 0) > 0 ? (m.swaps ?? 0) : (m.writes ?? 0),
      }
    })
  }, [def, n])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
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
          <strong style={{ fontSize: "1rem" }}>
            {def ? `${def.name} — Interactive Complexity & Empirical Explorer` : "Asymptotic Growth & Operation Explorer"}
          </strong>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            {def ? `${def.complexity.averageTime} avg` : "Mathematical growth functions"}
          </Text>
        </div>
      </CardHeader>

      <CardContent>
        <Stack gap={16}>
          <div>
            <Text variant="caption" as="p" style={{ margin: "0 0 0.35rem", color: "var(--text-secondary)" }}>
              Input size <strong>n = {n}</strong>
            </Text>
            <Slider
              label={`Input size n = ${n}`}
              min={4}
              max={maxSize}
              step={2}
              value={[n]}
              onValueChange={(next) => {
                if (next[0] !== undefined) setN(next[0])
              }}
            />
          </div>

          <ResponsiveGrid minimum={130} gap={12}>
            <StatCard label="O(1)" value="1" description="Constant" />
            <StatCard label="O(log n)" value={String(mathGrowth.logarithmic)} description="Logarithmic (base 2)" />
            <StatCard label="O(n)" value={String(mathGrowth.linear)} description="Linear" />
            <StatCard label="O(n log n)" value={String(mathGrowth.linearithmic)} description="Linearithmic" />
            <StatCard label="O(n²)" value={String(mathGrowth.quadratic)} description="Quadratic" />
          </ResponsiveGrid>

          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Theoretical growth values above represent asymptotic operation scaling for reference n = {n} (triangular pairs n(n-1)/2 = {mathGrowth.triangular}), not wall-clock execution timings.
          </Text>

          {empirical && (
            <>
              <ComplexityChart
                data={empirical}
                idPrefix={`mdx-exp-${def?.id ?? "generic"}`}
                secondaryLabel={
                  empirical.some((r) => r.writesOrSwaps > 0) ? "Swaps / Writes" : "Writes"
                }
              />
              <InsetPanel>
                <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Chart bars reflect actual canonical operation counts executed by <code>{def?.id}</code> at <code>n = {n}</code>.
                </Text>
              </InsetPanel>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
