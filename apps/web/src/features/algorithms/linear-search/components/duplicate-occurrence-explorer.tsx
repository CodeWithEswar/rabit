"use client"

import {
  applyUniversalEvent,
  generateExecutionTrace,
  LINEAR_SEARCH_DUPLICATE_TARGET,
  LINEAR_SEARCH_DUPLICATE_VALUES,
  LINEAR_SEARCH_MODES,
  linearSearchAlgorithm,
  type LinearSearchMode,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useState } from "react"

function evaluateModeTrace(
  values: readonly number[],
  target: number,
  mode: LinearSearchMode,
) {
  const outcome = generateExecutionTrace(
    linearSearchAlgorithm,
    {
      values: [...values],
      target,
      mode,
    },
    { variant: mode },
  )
  if (!outcome.ok) {
    return {
      returnDisplay: "—",
      comparisons: 0,
      earlyExited: false,
    }
  }
  let state = outcome.trace.initialState
  for (const evt of outcome.trace.events) {
    state = applyUniversalEvent(state, evt)
  }
  const search = state.searchState
  const res = search?.result
  const returnDisplay =
    res?.mode === "all"
      ? `[${res.indices.join(", ")}]`
      : res
        ? String(res.index)
        : "—"

  return {
    returnDisplay,
    comparisons: outcome.trace.finalMetrics.comparisons ?? 0,
    earlyExited: Boolean(outcome.trace.finalMetrics.earlyExit),
  }
}

export function DuplicateOccurrenceExplorer({
  onLoadScenario,
}: {
  onLoadScenario?: (
    values: number[],
    target: number,
    mode: LinearSearchMode,
  ) => void
}) {
  const [target, setTarget] = useState(LINEAR_SEARCH_DUPLICATE_TARGET)

  const rows = LINEAR_SEARCH_MODES.map((m) => ({
    mode: m.id,
    label: m.label,
    ...evaluateModeTrace(LINEAR_SEARCH_DUPLICATE_VALUES, target, m.id),
  }))

  return (
    <Card variant="framed" data-testid="duplicate-occurrence-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.6rem",
            width: "100%",
          }}
        >
          <Badge tone="information">Duplicate Occurrences · Live Comparison</Badge>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              Target:
            </span>
            <Input
              type="number"
              aria-label="Duplicate explorer target value"
              value={String(target)}
              onChange={(e) => {
                const n = Number(e.target.value)
                if (Number.isInteger(n)) setTarget(n)
              }}
              style={{ width: "78px" }}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Input array:{" "}
            <code>[{LINEAR_SEARCH_DUPLICATE_VALUES.join(", ")}]</code> — comparing how{" "}
            <strong>First</strong>, <strong>Last</strong>, and <strong>All</strong> handle
            duplicate keys under actual TypeScript execution.
          </Text>

          <Table label="Linear Search duplicate occurrence comparison">
            <TableHeader>
              <TableRow>
                <TableCell header>Mode</TableCell>
                <TableCell header>Return value</TableCell>
                <TableCell header>Comparisons</TableCell>
                <TableCell header>Stopping rule</TableCell>
                {onLoadScenario && <TableCell header>Action</TableCell>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.mode}>
                  <TableCell>
                    <strong>{row.label}</strong>
                  </TableCell>
                  <TableCell>
                    <code>{row.returnDisplay}</code>
                  </TableCell>
                  <TableCell>{row.comparisons}</TableCell>
                  <TableCell>
                    <Badge tone={row.earlyExited ? "success" : "note"}>
                      {row.earlyExited ? "Early exit" : "Full traversal"}
                    </Badge>
                  </TableCell>
                  {onLoadScenario && (
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          onLoadScenario(
                            [...LINEAR_SEARCH_DUPLICATE_VALUES],
                            target,
                            row.mode,
                          )
                        }
                      >
                        Trace {row.mode}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Stack>
      </CardContent>
    </Card>
  )
}
