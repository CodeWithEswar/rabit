"use client"

import {
  applyUniversalEvent,
  GAP_STRATEGY_INFO,
  generateExecutionTrace,
  reconstructStateAtStep,
  shellSortAlgorithm,
  validateGapSequence,
  type GapSequenceStrategy,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  Slider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

export function GapSequenceComparisonPanel({
  values,
  customGaps,
  onSelectStrategy,
}: {
  values: readonly number[]
  customGaps?: readonly number[]
  onSelectStrategy?: (strategy: GapSequenceStrategy, gaps?: number[]) => void
}) {
  const [sharedStep, setSharedStep] = useState(0)

  const runs = useMemo(() => {
    const strategies: GapSequenceStrategy[] = ["shell", "knuth", "hibbard", "ciura"]
    if (customGaps && customGaps.length > 0 && validateGapSequence(customGaps, values.length).ok) {
      strategies.push("custom")
    }

    return strategies.map((strategy) => {
      const outcome = generateExecutionTrace(
        shellSortAlgorithm,
        strategy === "custom" ? { values: [...values], gaps: [...customGaps!] } : { values: [...values] },
        { variant: strategy, seed: 1337 },
      )
      if (!outcome.ok) {
        return {
          strategy,
          label: GAP_STRATEGY_INFO[strategy].shortLabel,
          gaps: [] as number[],
          totalSteps: 0,
          comparisons: 0,
          shifts: 0,
          writes: 0,
          totalShiftDistance: 0,
          maxShiftDistance: 0,
          previewValues: [...values],
          trace: null,
        }
      }
      const trace = outcome.trace
      const final = trace.finalState
      return {
        strategy,
        label: GAP_STRATEGY_INFO[strategy].shortLabel,
        gaps: final.shellState?.gapSequence ?? [],
        totalSteps: trace.events.length,
        comparisons: final.metrics.comparisons,
        shifts: final.metrics.shifts,
        writes: final.metrics.writes,
        totalShiftDistance: final.metrics.totalShiftDistance,
        maxShiftDistance: final.metrics.maxShiftDistance,
        previewValues: final.items.map((i) => i.value),
        trace,
      }
    })
  }, [customGaps, values])

  const maxStep = Math.max(0, ...runs.map((r) => Math.max(0, r.totalSteps - 1)))
  const clampedStep = Math.min(sharedStep, maxStep)

  return (
    <Card variant="framed">
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.65rem",
            width: "100%",
          }}
        >
          <div>
            <span className="rabit-algo-kicker">Gap-Sequence Comparison Matrix</span>
            <h3 style={{ margin: "0.2rem 0 0", fontSize: "1.02rem", fontWeight: 650 }}>
              Real Execution Metrics on Current Dataset (n = {values.length})
            </h3>
          </div>
          <Badge>Same deterministic array</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Stack gap={16}>
          <div className="rabit-algo-matrix-scroll">
            <Table label="Shell Sort gap strategy metrics comparison" className="rabit-algo-matrix-table">
              <TableHeader>
                <TableRow>
                  <TableCell header>Strategy</TableCell>
                  <TableCell header>Gap Sequence</TableCell>
                  <TableCell header>Passes</TableCell>
                  <TableCell header>Comparisons</TableCell>
                  <TableCell header>Shifts</TableCell>
                  <TableCell header>Writes</TableCell>
                  <TableCell header>Shift Dist</TableCell>
                  <TableCell header>Step {clampedStep + 1}</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => {
                  const snap = run.trace
                    ? reconstructStateAtStep(run.trace, applyUniversalEvent, clampedStep)
                    : null
                  const activeGap = snap?.state.shellState?.currentGap
                  const snapDone = snap?.state.phase === "completed"
                  return (
                    <TableRow key={run.strategy}>
                      <TableCell>
                        {onSelectStrategy ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              onSelectStrategy(
                                run.strategy,
                                run.strategy === "custom" ? run.gaps : undefined,
                              )
                            }
                          >
                            {run.label}
                          </Button>
                        ) : (
                          <strong>{run.label}</strong>
                        )}
                      </TableCell>
                      <TableCell>
                        <code style={{ fontSize: "0.75rem" }}>[{run.gaps.join(", ")}]</code>
                      </TableCell>
                      <TableCell>{run.gaps.length}</TableCell>
                      <TableCell>{run.comparisons}</TableCell>
                      <TableCell>{run.shifts}</TableCell>
                      <TableCell>{run.writes}</TableCell>
                      <TableCell>{run.totalShiftDistance}</TableCell>
                      <TableCell>
                        <Badge tone={snapDone ? "success" : "information"}>
                          {snapDone
                            ? "Sorted ✓"
                            : activeGap !== null && activeGap !== undefined
                              ? `h = ${activeGap} (${snap?.state.metrics.comparisons ?? 0} cmp)`
                              : "Ready"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "0.85rem",
            }}
          >
            <div style={{ flex: "1 1 260px" }}>
              <Slider
                label={`Synchronized race clock: step ${clampedStep + 1} / ${maxStep + 1}`}
                min={0}
                max={Math.max(1, maxStep)}
                step={1}
                value={[clampedStep]}
                onValueChange={(next) => {
                  if (next[0] !== undefined) setSharedStep(next[0])
                }}
              />
            </div>
            <Cluster gap={8}>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSharedStep(0)}
              >
                Reset clock
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSharedStep(maxStep)}
              >
                Finish all
              </Button>
            </Cluster>
          </div>

          <Text variant="caption" style={{ color: "var(--text-secondary)", margin: 0 }}>
            Fewer total passes or better coprime spacing (like Knuth / Ciura) typically shrink total
            work as n grows, while custom <code>[1]</code> isolates pure Insertion Sort cost.
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
