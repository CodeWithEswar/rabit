"use client"

import type { GapPassSnapshot, ShellSortState } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"

export function GapPassHistoryPanel({
  shellState,
  onSeekStep,
}: {
  shellState: ShellSortState
  onSeekStep?: (stepIndex: number) => void
}) {
  const rows: readonly GapPassSnapshot[] = shellState.passHistory

  if (rows.length === 0) {
    return (
      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
        Completed gap passes record h-sorted snapshots, comparisons, shifts, and shift distances here.
      </p>
    )
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
      <span className="rabit-algo-kicker">Gap-pass history</span>
      <div className="rabit-algo-matrix-scroll">
        <Table label="Completed gap pass snapshots" className="rabit-algo-matrix-table">
          <TableHeader>
            <TableRow>
              <TableCell header>Gap h</TableCell>
              <TableCell header>Cmp</TableCell>
              <TableCell header>Shifts</TableCell>
              <TableCell header>Writes</TableCell>
              <TableCell header>Total dist</TableCell>
              <TableCell header>Snapshot</TableCell>
              <TableCell header>Invariant</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={`${row.passIndex}-${row.gap}`}>
                <TableCell>
                  {onSeekStep ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onSeekStep(row.stepIndex)}
                    >
                      h = {row.gap}
                    </Button>
                  ) : (
                    <strong>h = {row.gap}</strong>
                  )}
                </TableCell>
                <TableCell>{row.comparisons}</TableCell>
                <TableCell>{row.shifts}</TableCell>
                <TableCell>{row.writes}</TableCell>
                <TableCell>{row.totalShiftDistance}</TableCell>
                <TableCell>
                  <code style={{ fontSize: "0.75rem" }}>
                    [{row.values.slice(0, 12).join(", ")}
                    {row.values.length > 12 ? ", ..." : ""}]
                  </code>
                </TableCell>
                <TableCell>
                  <Badge tone={row.gapSortedVerified ? "success" : "warning"}>
                    {row.gapSortedVerified ? `${row.gap}-sorted ✓` : "Unverified"}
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
