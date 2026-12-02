"use client"

import type { CombPassSummary, CombSortState } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"

const PASS_WINDOW_SIZE = 32

export function CombPassHistoryPanel({
  combState,
  onSeekStep,
}: {
  combState: CombSortState
  onSeekStep?: (stepIndex: number) => void
}) {
  const rows: readonly CombPassSummary[] = combState.passHistory

  if (rows.length === 0) {
    return (
      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
        Completed Comb Sort passes record executed gap, comparisons (n - gap), swaps, adjacent/nonadjacent counts, and convergence checks here.
      </p>
    )
  }

  const start = Math.max(0, rows.length - PASS_WINDOW_SIZE)
  const visibleRows = rows.slice(start)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}>
        <span className="rabit-algo-kicker">Comb Sort pass history</span>
        {rows.length > PASS_WINDOW_SIZE && (
          <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
            Showing latest {PASS_WINDOW_SIZE} of {rows.length} passes
          </span>
        )}
      </div>
      <div className="rabit-algo-matrix-scroll">
        <Table label="Completed Comb Sort passes" className="rabit-algo-matrix-table">
          <TableHeader>
            <TableRow>
              <TableCell header>Pass</TableCell>
              <TableCell header>Gap</TableCell>
              <TableCell header>Cmp</TableCell>
              <TableCell header>Swaps</TableCell>
              <TableCell header>Writes</TableCell>
              <TableCell header>Gap&gt;1 Swaps</TableCell>
              <TableCell header>After</TableCell>
              <TableCell header>Status</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row.passIndex}>
                <TableCell>
                  {onSeekStep ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onSeekStep(row.stepIndex)}
                    >
                      Pass {row.passIndex}
                    </Button>
                  ) : (
                    <strong>Pass {row.passIndex}</strong>
                  )}
                </TableCell>
                <TableCell>
                  <strong>{row.gap}</strong>
                </TableCell>
                <TableCell>{row.comparisons}</TableCell>
                <TableCell>{row.swaps}</TableCell>
                <TableCell>{row.writes}</TableCell>
                <TableCell>{row.nonAdjacentSwaps}</TableCell>
                <TableCell>
                  <code style={{ fontSize: "0.74rem" }}>
                    [{row.valuesAfter.slice(0, 10).join(", ")}
                    {row.valuesAfter.length > 10 ? ", ..." : ""}]
                  </code>
                </TableCell>
                <TableCell>
                  <Badge
                    tone={
                      row.gap === 1 && !row.swappedInPass
                        ? "success"
                        : row.gap === 1
                          ? "warning"
                          : "information"
                    }
                  >
                    {row.gap === 1 && !row.swappedInPass
                      ? "Converged ✓"
                      : row.swappedInPass
                        ? "Swapped"
                        : "Reduce gap"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
