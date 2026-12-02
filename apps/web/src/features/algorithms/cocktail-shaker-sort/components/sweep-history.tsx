"use client"

import type { CocktailSortState, SweepSnapshot } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"

const MATRIX_WINDOW_SIZE = 32

export function SweepHistoryPanel({
  cocktailState,
  onSeekStep,
}: {
  cocktailState: CocktailSortState
  onSeekStep?: (stepIndex: number) => void
}) {
  const rows: readonly SweepSnapshot[] = cocktailState.sweepHistory

  if (rows.length === 0) {
    return (
      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
        Completed forward and backward sweeps record comparisons, swaps, writes, and boundary updates here.
      </p>
    )
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
      <span className="rabit-algo-kicker">Chronological sweep history</span>
      <div className="rabit-algo-matrix-scroll">
        <Table label="Completed Cocktail Shaker sweeps" className="rabit-algo-matrix-table">
          <TableHeader>
            <TableRow>
              <TableCell header>Sweep</TableCell>
              <TableCell header>Direction</TableCell>
              <TableCell header>Start Bounds</TableCell>
              <TableCell header>End Bounds</TableCell>
              <TableCell header>Cmp</TableCell>
              <TableCell header>Swaps</TableCell>
              <TableCell header>Writes</TableCell>
              <TableCell header>Result</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.sweepIndex}>
                <TableCell>
                  {onSeekStep ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onSeekStep(row.stepIndex)}
                    >
                      #{row.sweepIndex}
                    </Button>
                  ) : (
                    <strong>#{row.sweepIndex}</strong>
                  )}
                </TableCell>
                <TableCell>
                  <Badge tone={row.direction === "forward" ? "information" : "warning"}>
                    {row.direction === "forward" ? "Forward →" : "Backward ←"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <code>[{row.leftAtStart}..{row.rightAtStart}]</code>
                </TableCell>
                <TableCell>
                  <code>[{row.leftAfter}..{row.rightAfter}]</code>
                </TableCell>
                <TableCell>{row.comparisons}</TableCell>
                <TableCell>{row.swaps}</TableCell>
                <TableCell>{row.writes}</TableCell>
                <TableCell>
                  <Badge tone={row.terminatedEarly ? "success" : "information"}>
                    {row.terminatedEarly ? "Early exit ✓" : "Contracted"}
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

export function SweepMatrixPanel({
  cocktailState,
  onSeekStep,
}: {
  cocktailState: CocktailSortState
  onSeekStep?: (stepIndex: number) => void
}) {
  const { initialSlots, sweepHistory } = cocktailState
  const startOffset = Math.max(0, sweepHistory.length - MATRIX_WINDOW_SIZE)
  const visibleRows = sweepHistory.slice(startOffset)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}>
        <span className="rabit-algo-kicker">Sweep matrix (initial + directional snapshots)</span>
        {sweepHistory.length > MATRIX_WINDOW_SIZE && (
          <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
            Showing latest {MATRIX_WINDOW_SIZE} of {sweepHistory.length} sweeps
          </span>
        )}
      </div>

      <div className="rabit-algo-matrix-scroll">
        <Table label="Sweep state transformation matrix" className="rabit-algo-matrix-table">
          <TableHeader>
            <TableRow>
              <TableCell header>Stage</TableCell>
              <TableCell header>Active</TableCell>
              <TableCell header>Sequence with Identities</TableCell>
              <TableCell header>Metrics</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>
                <strong>Initial array</strong>
              </TableCell>
              <TableCell>
                <code>[0..{Math.max(0, initialSlots.length - 1)}]</code>
              </TableCell>
              <TableCell>
                <code style={{ fontSize: "0.75rem" }}>
                  [{initialSlots.slice(0, 12).map((s) => `${s.value}#${s.initialIndex}`).join(", ")}
                  {initialSlots.length > 12 ? ", ..." : ""}]
                </code>
              </TableCell>
              <TableCell>—</TableCell>
            </TableRow>

            {visibleRows.map((row) => (
              <TableRow key={`matrix-${row.sweepIndex}`}>
                <TableCell>
                  {onSeekStep ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onSeekStep(row.stepIndex)}
                    >
                      {row.direction === "forward"
                        ? `Forward #${row.sweepIndex}`
                        : `Backward #${row.sweepIndex}`}
                    </Button>
                  ) : row.direction === "forward" ? (
                    `Forward #${row.sweepIndex}`
                  ) : (
                    `Backward #${row.sweepIndex}`
                  )}
                </TableCell>
                <TableCell>
                  <code>[{row.leftAfter}..{row.rightAfter}]</code>
                </TableCell>
                <TableCell>
                  <code style={{ fontSize: "0.75rem" }}>
                    [
                    {row.afterValues
                      .slice(0, 12)
                      .map((v, i) => `${v}#${row.afterItemIds[i]?.replace("el-", "") ?? i}`)
                      .join(", ")}
                    {row.afterValues.length > 12 ? ", ..." : ""}]
                  </code>
                </TableCell>
                <TableCell>
                  {row.comparisons} cmp · {row.swaps} swaps
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
