"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BINARY_SEARCH_CLASSIC_TARGET,
  BINARY_SEARCH_CLASSIC_VALUES,
  binarySearchAlgorithm,
  exponentialSearchAlgorithm,
  fibonacciSearchAlgorithm,
  findFirstUnsortedViolation,
  generateExecutionTrace,
  hashBasedSearchAlgorithm,
  interpolationSearchAlgorithm,
  jumpSearchAlgorithm,
  linearSearchAlgorithm,
  parseNumericArrayText,
  sortValuesAscending,
  ternarySearchAlgorithm,
} from "@rabit/algorithm-engine"
import {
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
  includeInterpolationSearch = true,
  includeExponentialSearch = true,
  includeFibonacciSearch = true,
  includeTernarySearch = true,
  includeHashSearch = true,
}: {
  initialValues?: readonly number[]
  initialTarget?: number
  includeJumpSearch?: boolean
  includeInterpolationSearch?: boolean
  includeExponentialSearch?: boolean
  includeFibonacciSearch?: boolean
  includeTernarySearch?: boolean
  includeHashSearch?: boolean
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
    const interpolationTrace = includeInterpolationSearch
      ? generateExecutionTrace(interpolationSearchAlgorithm, {
          values: [...values],
          target: parsedTarget,
          mode: "first-occurrence",
        })
      : null
    const exponentialTrace = includeExponentialSearch
      ? generateExecutionTrace(exponentialSearchAlgorithm, {
          values: [...values],
          target: parsedTarget,
          mode: "first-occurrence",
        })
      : null
    const fibonacciTrace = includeFibonacciSearch
      ? generateExecutionTrace(fibonacciSearchAlgorithm, {
          values: [...values],
          target: parsedTarget,
          mode: "first-occurrence",
        })
      : null
    const ternaryTrace = includeTernarySearch
      ? generateExecutionTrace(ternarySearchAlgorithm, {
          values: [...values],
          target: parsedTarget,
          mode: "first-occurrence",
        })
      : null
    const hashTrace = includeHashSearch
      ? generateExecutionTrace(hashBasedSearchAlgorithm, {
          values: [...values],
          target: parsedTarget,
          mode: "separate-chaining",
        })
      : null
    if (
      !linearTrace.ok ||
      !binaryTrace.ok ||
      (includeJumpSearch && (!jumpTrace || !jumpTrace.ok)) ||
      (includeInterpolationSearch &&
        (!interpolationTrace || !interpolationTrace.ok)) ||
      (includeExponentialSearch &&
        (!exponentialTrace || !exponentialTrace.ok)) ||
      (includeFibonacciSearch && (!fibonacciTrace || !fibonacciTrace.ok)) ||
      (includeTernarySearch && (!ternaryTrace || !ternaryTrace.ok)) ||
      (includeHashSearch && (!hashTrace || !hashTrace.ok))
    ) {
      return null
    }
    return {
      linear: linearTrace.trace,
      binary: binaryTrace.trace,
      jump: jumpTrace && jumpTrace.ok ? jumpTrace.trace : null,
      interpolation:
        interpolationTrace && interpolationTrace.ok
          ? interpolationTrace.trace
          : null,
      exponential:
        exponentialTrace && exponentialTrace.ok ? exponentialTrace.trace : null,
      fibonacci:
        fibonacciTrace && fibonacciTrace.ok ? fibonacciTrace.trace : null,
      ternary: ternaryTrace && ternaryTrace.ok ? ternaryTrace.trace : null,
      hash: hashTrace && hashTrace.ok ? hashTrace.trace : null,
    }
  }, [
    includeExponentialSearch,
    includeFibonacciSearch,
    includeHashSearch,
    includeInterpolationSearch,
    includeJumpSearch,
    includeTernarySearch,
    parsedArray.ok,
    parsedTarget,
    validTarget,
    values,
    violation,
  ])

  const titleLabel = comparison?.hash
    ? "Identical-Input Comparison · All 8 Searching Algorithms"
    : comparison?.ternary
      ? "Identical-Input Comparison · Linear vs Binary vs Jump vs Interpolation vs Exponential vs Fibonacci vs Ternary"
    : comparison?.fibonacci
      ? "Identical-Input Comparison · Linear vs Binary vs Jump vs Interpolation vs Exponential vs Fibonacci"
      : comparison?.exponential
        ? "Identical-Input Comparison · Linear vs Binary vs Jump vs Interpolation vs Exponential"
        : comparison?.jump && comparison?.interpolation
          ? "Identical-Input Comparison · Linear vs Binary vs Jump vs Interpolation Search"
          : comparison?.jump
            ? "Identical-Input Comparison · Linear vs Binary vs Jump Search"
            : "Identical-Input Comparison · Linear Search vs Binary Search"

  return (
    <Card variant="framed" data-testid="search-algorithm-comparison">
      <CardHeader>
        <AlgorithmCardHeader
          title={titleLabel}
          meta={`Executed on the exact same sorted input (${values.length} elements · first-occurrence contract)`}
          helpTitle="Side-by-side identical input contract"
          helpDescription="Every algorithm runs on the exact same array and target key using first-occurrence semantics so comparison and probe counts are directly comparable."
        />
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
              {violation.index} ({violation.value})). Click Sort ascending to
              align engines.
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
                  {comparison.interpolation && (
                    <TableCell header>Interpolation Search</TableCell>
                  )}
                  {comparison.exponential && (
                    <TableCell header>Exponential Search</TableCell>
                  )}
                  {comparison.fibonacci && (
                    <TableCell header>Fibonacci Search</TableCell>
                  )}
                  {comparison.ternary && (
                    <TableCell header>Ternary Search</TableCell>
                  )}
                  {comparison.hash && (
                    <TableCell header>Hash-based Search</TableCell>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>
                    <strong>Element reads / candidate probes</strong>
                  </TableCell>
                  <TableCell>
                    {comparison.linear.finalMetrics.visitedElements}
                  </TableCell>
                  <TableCell>{comparison.binary.finalMetrics.probes}</TableCell>
                  {comparison.jump && (
                    <TableCell>
                      {comparison.jump.finalMetrics.probes} (
                      {comparison.jump.finalMetrics.endpointProbes} jump +{" "}
                      {comparison.jump.finalMetrics.scanProbes} scan)
                    </TableCell>
                  )}
                  {comparison.interpolation && (
                    <TableCell>
                      {comparison.interpolation.finalMetrics.reads} reads (
                      {comparison.interpolation.finalMetrics.probes} probe +{" "}
                      {comparison.interpolation.finalMetrics.boundaryReads}{" "}
                      bound)
                    </TableCell>
                  )}
                  {comparison.exponential && (
                    <TableCell>
                      {comparison.exponential.finalMetrics.reads} reads (
                      {comparison.exponential.finalMetrics.initialProbes} init +{" "}
                      {comparison.exponential.finalMetrics.expansionProbes} exp
                      + {comparison.exponential.finalMetrics.binaryProbes} bin)
                    </TableCell>
                  )}
                  {comparison.fibonacci && (
                    <TableCell>
                      {comparison.fibonacci.finalMetrics.reads} reads (+{" "}
                      {comparison.fibonacci.finalMetrics.fibonacciAdditions}{" "}
                      init adds)
                    </TableCell>
                  )}
                  {comparison.ternary && (
                    <TableCell>
                      {comparison.ternary.finalMetrics.reads} reads (
                      {comparison.ternary.finalMetrics.iterations} iter)
                    </TableCell>
                  )}
                  {comparison.hash && (
                    <TableCell>
                      {comparison.hash.finalMetrics.bucketInspections} lookup (
                      {comparison.hash.finalMetrics.tableInsertions} build)
                    </TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Value comparisons</strong>
                  </TableCell>
                  <TableCell>
                    {comparison.linear.finalMetrics.comparisons}
                  </TableCell>
                  <TableCell>
                    {comparison.binary.finalMetrics.comparisons}
                  </TableCell>
                  {comparison.jump && (
                    <TableCell>
                      {comparison.jump.finalMetrics.comparisons}
                    </TableCell>
                  )}
                  {comparison.interpolation && (
                    <TableCell>
                      {comparison.interpolation.finalMetrics.comparisons}
                    </TableCell>
                  )}
                  {comparison.exponential && (
                    <TableCell>
                      {comparison.exponential.finalMetrics.comparisons}
                    </TableCell>
                  )}
                  {comparison.fibonacci && (
                    <TableCell>
                      {comparison.fibonacci.finalMetrics.comparisons}
                    </TableCell>
                  )}
                  {comparison.ternary && (
                    <TableCell>
                      {comparison.ternary.finalMetrics.comparisons}
                    </TableCell>
                  )}
                  {comparison.hash && (
                    <TableCell>
                      {comparison.hash.finalMetrics.comparisons}
                    </TableCell>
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
                  {comparison.interpolation && (
                    <TableCell>
                      {comparison.interpolation.events.length}
                    </TableCell>
                  )}
                  {comparison.exponential && (
                    <TableCell>
                      {comparison.exponential.events.length}
                    </TableCell>
                  )}
                  {comparison.fibonacci && (
                    <TableCell>{comparison.fibonacci.events.length}</TableCell>
                  )}
                  {comparison.ternary && (
                    <TableCell>{comparison.ternary.events.length}</TableCell>
                  )}
                  {comparison.hash && (
                    <TableCell>{comparison.hash.events.length}</TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Worst-case time</strong>
                  </TableCell>
                  <TableCell>Θ(n)</TableCell>
                  <TableCell>Θ(log n)</TableCell>
                  {comparison.jump && <TableCell>Θ(√n) for m = √n</TableCell>}
                  {comparison.interpolation && (
                    <TableCell>Θ(n) · O(log log n) uniform*</TableCell>
                  )}
                  {comparison.exponential && (
                    <TableCell>Θ(log n) · O(log(p + 2))</TableCell>
                  )}
                  {comparison.fibonacci && <TableCell>Θ(log n)</TableCell>}
                  {comparison.ternary && <TableCell>Θ(log n)</TableCell>}
                  {comparison.hash && (
                    <TableCell>Θ(1) exp · Θ(n) collision</TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Traversal strategy</strong>
                  </TableCell>
                  <TableCell>Sequential</TableCell>
                  <TableCell>Range halving</TableCell>
                  {comparison.jump && <TableCell>Block jumps + scan</TableCell>}
                  {comparison.interpolation && (
                    <TableCell>Value estimation</TableCell>
                  )}
                  {comparison.exponential && (
                    <TableCell>Doubling + Binary</TableCell>
                  )}
                  {comparison.fibonacci && (
                    <TableCell>Fibonacci partition</TableCell>
                  )}
                  {comparison.ternary && (
                    <TableCell>Three-way partition</TableCell>
                  )}
                  {comparison.hash && (
                    <TableCell>Hash bucket lookup</TableCell>
                  )}
                </TableRow>
                <TableRow>
                  <TableCell>
                    <strong>Auxiliary space</strong>
                  </TableCell>
                  <TableCell>Θ(1)</TableCell>
                  <TableCell>Θ(1)</TableCell>
                  {comparison.jump && <TableCell>Θ(1)</TableCell>}
                  {comparison.interpolation && <TableCell>Θ(1)</TableCell>}
                  {comparison.exponential && <TableCell>Θ(1)</TableCell>}
                  {comparison.fibonacci && <TableCell>Θ(1)</TableCell>}
                  {comparison.ternary && <TableCell>Θ(1)</TableCell>}
                  {comparison.hash && <TableCell>Θ(n + m)</TableCell>}
                </TableRow>
              </TableBody>
            </Table>
          )}

          <Text
            variant="caption"
            as="p"
            style={{ margin: 0, color: "var(--text-secondary)" }}
          >
            All engines execute deterministically on the exact same sorted input
            and target using first-occurrence semantics. Bounds exclude O(n)
            sorted-order validation and trace storage.
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
