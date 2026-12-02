"use client"

import {
  COMB_SHRINK_PRESETS,
  combSortAlgorithm,
  generateExecutionTrace,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

type BenchmarkPreset = "mixed" | "reverse" | "sorted" | "smallest-last"

const BENCHMARK_INPUTS: Readonly<Record<BenchmarkPreset, { label: string; values: readonly number[] }>> = {
  mixed: {
    label: "Mixed [8..2, 12..10]",
    values: [8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10],
  },
  reverse: {
    label: "Reverse [12..1]",
    values: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  },
  sorted: {
    label: "Sorted [1..12]",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  },
  "smallest-last": {
    label: "Smallest last [2..8, 1]",
    values: [2, 3, 4, 5, 6, 7, 8, 1],
  },
}

export function ShrinkFactorComparisonPanel({
  values,
  onSelectFactor,
}: {
  values?: readonly number[]
  onSelectFactor?: (factor: number, targetValues?: number[]) => void
}) {
  const [preset, setPreset] = useState<BenchmarkPreset>("mixed")
  const [useWorkspace, setUseWorkspace] = useState(Boolean(values && values.length > 0))

  const activeValues =
    useWorkspace && values && values.length > 0 ? values : BENCHMARK_INPUTS[preset].values

  const rows = useMemo(() => {
    return COMB_SHRINK_PRESETS.map(({ factor, label }) => {
      const out = generateExecutionTrace(combSortAlgorithm, {
        values: [...activeValues],
        shrinkFactor: factor,
      })
      if (!out.ok) {
        return {
          factor,
          label,
          gaps: [] as number[],
          comparisons: 0,
          swaps: 0,
          writes: 0,
          passes: 0,
          gapOnePasses: 0,
          nonAdjacentSwaps: 0,
        }
      }
      const cs = out.trace.finalState.combState!
      const m = out.trace.finalState.metrics
      return {
        factor,
        label,
        gaps: cs.executedGaps,
        comparisons: m.comparisons,
        swaps: m.swaps,
        writes: m.writes,
        passes: cs.completedPasses,
        gapOnePasses: cs.completedGapOnePasses,
        nonAdjacentSwaps: cs.nonAdjacentSwaps,
      }
    })
  }, [activeValues])

  const minCmp = Math.min(...rows.map((r) => r.comparisons))

  return (
    <Card variant="framed">
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.55rem",
            width: "100%",
          }}
        >
          <div>
            <span className="rabit-algo-kicker">Shrink-Factor Operation Comparison</span>
            <h3 style={{ margin: "0.2rem 0 0", fontSize: "1.02rem", fontWeight: 650 }}>
              Comparing Executed Passes &amp; Disorder Convergence Across Factors (n = {activeValues.length})
            </h3>
          </div>
          <Badge>No factor is universally optimal</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Stack gap={12}>
          <Cluster gap={8} style={{ flexWrap: "wrap" }}>
            {values && values.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant={useWorkspace ? "primary" : "outline"}
                onClick={() => setUseWorkspace(true)}
              >
                Workspace dataset ({values.length})
              </Button>
            )}
            {(Object.keys(BENCHMARK_INPUTS) as BenchmarkPreset[]).map((key) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={!useWorkspace && preset === key ? "primary" : "outline"}
                onClick={() => {
                  setUseWorkspace(false)
                  setPreset(key)
                }}
              >
                {BENCHMARK_INPUTS[key].label}
              </Button>
            ))}
          </Cluster>

          <div className="rabit-algo-matrix-scroll">
            <Table label="Comb Sort shrink factor comparison" className="rabit-algo-matrix-table">
              <TableHeader>
                <TableRow>
                  <TableCell header>Factor</TableCell>
                  <TableCell header>Executed Gaps</TableCell>
                  <TableCell header>Cmp</TableCell>
                  <TableCell header>Swaps</TableCell>
                  <TableCell header>Writes</TableCell>
                  <TableCell header>Passes</TableCell>
                  <TableCell header>Gap-1 Passes</TableCell>
                  <TableCell header>Gap&gt;1 Swaps</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.factor}>
                    <TableCell>
                      {onSelectFactor ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            onSelectFactor(row.factor, [...activeValues])
                          }
                        >
                          {row.factor}
                        </Button>
                      ) : (
                        <strong>{row.factor}</strong>
                      )}
                    </TableCell>
                    <TableCell>
                      <code style={{ fontSize: "0.74rem" }}>
                        [{row.gaps.slice(0, 12).join(", ")}
                        {row.gaps.length > 12 ? ", ..." : ""}]
                      </code>
                    </TableCell>
                    <TableCell>
                      <strong>{row.comparisons}</strong>
                      {row.comparisons === minCmp && activeValues.length >= 2 && (
                        <span style={{ marginLeft: "0.3rem", fontSize: "0.7rem", color: "var(--viz-state-sorted, #10b981)" }}>
                          min
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{row.swaps}</TableCell>
                    <TableCell>{row.writes}</TableCell>
                    <TableCell>{row.passes}</TableCell>
                    <TableCell>{row.gapOnePasses}</TableCell>
                    <TableCell>{row.nonAdjacentSwaps}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Operation counts above come from executing canonical Comb Sort on the identical dataset (never measured runtime or fabricated ratios).
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
