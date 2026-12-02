"use client"

import {
  BINARY_SEARCH_CLASSIC_TARGET,
  BINARY_SEARCH_CLASSIC_VALUES,
  binarySearchAlgorithm,
  findFirstUnsortedViolation,
  generateExecutionTrace,
  jumpSearchAlgorithm,
  linearSearchAlgorithm,
  parseNumericArrayText,
  sortValuesAscending,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  Input,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

export function SearchAlgorithmComparison({
  initialValues = BINARY_SEARCH_CLASSIC_VALUES,
  initialTarget = BINARY_SEARCH_CLASSIC_TARGET,
  includeJumpSearch = true,
}: {
  initialValues?: readonly number[]
  initialTarget?: number
  includeJumpSearch?: boolean
}) {
  const [rawArray, setRawArray] = useState(() =>
    sortValuesAscending(initialValues).join(", "),
  )
  const [rawTarget, setRawTarget] = useState(String(initialTarget))

  const parsedArray = useMemo(
    () =>
      parseNumericArrayText(rawArray, {
        minLength: 0,
        maxLength: 128,
        minValue: -999999,
        maxValue: 999999,
        integerOnly: true,
      }),
    [rawArray],
  )
  const values = useMemo(
    () => (parsedArray.ok ? parsedArray.values : []),
    [parsedArray],
  )
  const violation = parsedArray.ok ? findFirstUnsortedViolation(values) : null
  const parsedTarget = Number(rawTarget.trim())
  const validTarget =
    rawTarget.trim() !== "" && Number.isSafeInteger(parsedTarget)

  const comparison = useMemo(() => {
    if (!parsedArray.ok || violation || !validTarget) return null
    const linearTrace = generateExecutionTrace(linearSearchAlgorithm, {
      values: [...values],
      target: parsedTarget,
      mode: "first",
    })
    const binaryTrace = generateExecutionTrace(binarySearchAlgorithm, {
      values: [...values],
      target: parsedTarget,
      mode: "first",
      implementation: "iterative",
    })
    const jumpTrace = includeJumpSearch
      ? generateExecutionTrace(jumpSearchAlgorithm, {
          values: [...values],
          target: parsedTarget,
          strategy: "automatic",
        })
      : null
    if (
      !linearTrace.ok ||
      !binaryTrace.ok ||
      (includeJumpSearch && (!jumpTrace || !jumpTrace.ok))
    ) {
      return null
    }
    return {
      linear: linearTrace.trace,
      binary: binaryTrace.trace,
      jump: jumpTrace && jumpTrace.ok ? jumpTrace.trace : null,
    }
  }, [
    includeJumpSearch,
    parsedArray.ok,
    parsedTarget,
    validTarget,
    values,
    violation,
  ])

  const titleLabel = comparison?.jump
    ? "Identical-Input Comparison · Linear vs Binary vs Jump Search"
    : "Identical-Input Comparison · Linear Search vs Binary Search"

  return (
    <Card variant="framed" data-testid="search-algorithm-comparison">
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
          <Badge tone="information">{titleLabel}</Badge>
          <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
            Executed on the exact same sorted input ({values.length} elements · first-occurrence contract)
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) auto auto",
              gap: "0.5rem",
              alignItems: "end",
            }}
          >
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.25rem",
                fontSize: "0.78rem",
              }}
            >
              <span>Shared sorted array</span>
              <Input
                aria-label="Comparison sorted array"
                value={rawArray}
                onChange={(e) => setRawArray(e.target.value)}
              />
            </label>
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.25rem",
                fontSize: "0.78rem",
              }}
            >
              <span>Target</span>
              <Input
                type="number"
                aria-label="Comparison target"
                value={rawTarget}
                onChange={(e) => setRawTarget(e.target.value)}
                style={{ width: "86px" }}
              />
            </label>
            {violation && parsedArray.ok && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setRawArray(sortValuesAscending(values).join(", "))
                }
              >
                Sort ascending
              </Button>
            )}
          </div>

          {!parsedArray.ok && (
            <InlineMessage variant="warning">{parsedArray.error}</InlineMessage>
          )}
          {parsedArray.ok && violation && (
            <InlineMessage variant="warning">
              Identical-input comparison requires sorted input (index{" "}
              {violation.previousIndex} ({violation.previousValue}) &gt; index{" "}
              {violation.index} ({violation.value})). Click Sort ascending to align engines.
            </InlineMessage>
          )}

          {comparison && (
            <Table label={titleLabel}>
              <TableHeader>
                <TableRow>
                  <TableCell header>Metric</TableCell>
                  <TableCell header>Linear Search</TableCell>
                  <TableCell header>Binary Search</TableCell>
                  {comparison.jump && <TableCell header>Jump Search</TableCell>}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>
                    <strong>Element probes / reads</strong>
                  </TableCell>
                  <TableCell>{comparison.linear.finalMetrics.visitedElements}</TableCell>
                  <TableCell>{comparison.binary.finalMetrics.probes}</TableCell>
                  {comparison.jump && (
                    <TableCell>
                      {comparison.jump.finalMetrics.probes} ({comparison.jump.finalMetrics.endpointProbes} jump + {comparison.jump.finalMetrics.scanProbes} scan)
                    </TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Value comparisons</strong>
                  </TableCell>
                  <TableCell>{comparison.linear.finalMetrics.comparisons}</TableCell>
                  <TableCell>{comparison.binary.finalMetrics.comparisons}</TableCell>
                  {comparison.jump && (
                    <TableCell>{comparison.jump.finalMetrics.comparisons}</TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Trace steps</strong>
                  </TableCell>
                  <TableCell>{comparison.linear.events.length}</TableCell>
                  <TableCell>{comparison.binary.events.length}</TableCell>
                  {comparison.jump && (
                    <TableCell>{comparison.jump.events.length}</TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Worst-case time</strong>
                  </TableCell>
                  <TableCell>Θ(n)</TableCell>
                  <TableCell>Θ(log n)</TableCell>
                  {comparison.jump && <TableCell>Θ(√n) for m = √n</TableCell>}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Traversal strategy</strong>
                  </TableCell>
                  <TableCell>Sequential</TableCell>
                  <TableCell>Range halving</TableCell>
                  {comparison.jump && <TableCell>Block jumps + scan</TableCell>}
                </TableRow>
              </TableBody>
            </Table>
          )}

          <Text
            variant="caption"
            as="p"
            style={{ margin: 0, color: "var(--text-secondary)" }}
          >
            All engines execute deterministically on the exact same sorted input and target using
            first-occurrence semantics. Bounds exclude O(n) sorted-order validation and trace storage.
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
