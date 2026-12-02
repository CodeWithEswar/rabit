"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  bubbleSortAlgorithm,
  cocktailShakerSortAlgorithm,
  generateExecutionTrace,
} from "@rabit/algorithm-engine"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  InsetPanel,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

type TurtlePresetKey = "smallest-last" | "reversed" | "sorted" | "guided"

const TURTLE_PRESETS: Readonly<
  Record<
    TurtlePresetKey,
    { label: string; values: readonly number[]; note: string }
  >
> = {
  "smallest-last": {
    label: "Smallest last [2..8, 1]",
    values: [2, 3, 4, 5, 6, 7, 8, 1],
    note: "Item 1 starts at index 7 (turtle): forward sweep carries 8 to index 7 while backward sweep returns 1 directly to index 0 in sweep #2.",
  },
  reversed: {
    label: "Reversed [8..1]",
    values: [8, 7, 6, 5, 4, 3, 2, 1],
    note: "Maximally inverted input: both Bubble Sort and Cocktail Shaker Sort execute identical Θ(n²) adjacent comparisons and swaps.",
  },
  sorted: {
    label: "Sorted [1..8]",
    values: [1, 2, 3, 4, 5, 6, 7, 8],
    note: "Both exit after the first forward pass (n - 1 = 7 comparisons, 0 swaps) thanks to swapped = false early termination.",
  },
  guided: {
    label: "Guided [5, 1, 4, 2, 8]",
    values: [5, 1, 4, 2, 8],
    note: "Forward sweep settles 8 at [4]; backward sweep settles 1 at [0]; forward sweep #2 terminates early on 0 swaps.",
  },
}

export function TurtleDemonstrationPanel({
  onLoadPreset,
}: {
  onLoadPreset?: (values: number[]) => void
}) {
  const [preset, setPreset] = useState<TurtlePresetKey>("smallest-last")
  const config = TURTLE_PRESETS[preset]

  const comparison = useMemo(() => {
    const bubbleOut = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [...config.values] },
      { variant: "optimized" },
    )
    const cocktailOut = generateExecutionTrace(cocktailShakerSortAlgorithm, {
      values: [...config.values],
    })
    const bm = bubbleOut.ok ? bubbleOut.trace.finalState.metrics : null
    const cm = cocktailOut.ok ? cocktailOut.trace.finalState.metrics : null
    const cState = cocktailOut.ok
      ? cocktailOut.trace.finalState.cocktailState
      : null
    const minItemId = `el-${config.values.indexOf(Math.min(...config.values))}`
    const turtleRecord = cState?.movementByItemId[minItemId]
    return { bm, cm, cState, turtleRecord }
  }, [config.values])

  return (
    <Card variant="framed">
      <CardHeader>
        <AlgorithmCardHeader
          title="Bubble Sort vs Cocktail Shaker Sort on Smallest-Last & Symmetry Datasets"
          as="h3"
          meta="Rabbit & Turtle Behaviour · Actual Trace Counts"
          helpTitle="Informal traversal intuition"
          helpDescription="Large elements ('rabbits') move right rapidly in both algorithms, while small trailing values ('turtles') crawl leftward slowly under unidirectional Bubble Sort but jump in one backward sweep in Cocktail Shaker Sort."
        />
      </CardHeader>

      <CardContent>
        <Stack gap={12}>
          <Cluster gap={8} style={{ flexWrap: "wrap" }}>
            {(Object.keys(TURTLE_PRESETS) as TurtlePresetKey[]).map((key) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={preset === key ? "primary" : "outline"}
                onClick={() => setPreset(key)}
              >
                {TURTLE_PRESETS[key].label}
              </Button>
            ))}
            {onLoadPreset && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onLoadPreset([...config.values])}
              >
                Load into workbench &rarr;
              </Button>
            )}
          </Cluster>

          <Text
            variant="small"
            as="p"
            style={{ margin: 0, color: "var(--text-secondary)" }}
          >
            <strong>Rabbits</strong> (large elements near the front) travel
            rapidly right in one forward sweep; <strong>turtles</strong> (small
            elements near the tail) creep only 1 slot leftward per forward
            Bubble Sort sweep, whereas Cocktail Shaker Sort&apos;s backward
            sweep carries them left in a single pass. {config.note}
          </Text>

          <div className="rabit-algo-matrix-scroll">
            <Table
              label="Bubble Sort vs Cocktail Shaker Sort trace metrics"
              className="rabit-algo-matrix-table"
            >
              <TableHeader>
                <TableRow>
                  <TableCell header>Metric</TableCell>
                  <TableCell header>Optimized Bubble Sort</TableCell>
                  <TableCell header>Cocktail Shaker Sort</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>Comparisons</TableCell>
                  <TableCell>
                    <strong>{comparison.bm?.comparisons ?? "—"}</strong>
                  </TableCell>
                  <TableCell>
                    <strong>{comparison.cm?.comparisons ?? "—"}</strong>
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Adjacent swaps</TableCell>
                  <TableCell>{comparison.bm?.swaps ?? "—"}</TableCell>
                  <TableCell>{comparison.cm?.swaps ?? "—"}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Array writes</TableCell>
                  <TableCell>{comparison.bm?.writes ?? "—"}</TableCell>
                  <TableCell>{comparison.cm?.writes ?? "—"}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Completed passes / sweeps</TableCell>
                  <TableCell>{comparison.bm?.completedPasses ?? "—"}</TableCell>
                  <TableCell>
                    {comparison.cState?.completedSweeps ?? "—"}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          {comparison.turtleRecord && (
            <InsetPanel>
              <div
                style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}
              >
                Minimum element <strong>{comparison.turtleRecord.value}</strong>{" "}
                (initial index{" "}
                <code>[{comparison.turtleRecord.initialIndex}]</code>): executed{" "}
                <strong>{comparison.turtleRecord.backwardMoves}</strong>{" "}
                leftward move(s) and{" "}
                <strong>{comparison.turtleRecord.forwardMoves}</strong>{" "}
                rightward move(s).
              </div>
            </InsetPanel>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
