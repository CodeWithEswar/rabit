"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import { BinarySearchComplexityExplorer } from "@/features/algorithms/binary-search/components/binary-search-complexity-explorer"
import { LowerUpperBoundExplorer } from "@/features/algorithms/binary-search/components/lower-upper-bound-explorer"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { DuplicateOccurrenceExplorer } from "@/features/algorithms/linear-search/components/duplicate-occurrence-explorer"
import { LinearSearchComplexityExplorer } from "@/features/algorithms/linear-search/components/linear-search-complexity-explorer"
import { JumpSearchComplexityExplorer } from "@/features/algorithms/jump-search/components/jump-search-complexity-explorer"
import { InterpolationSearchComplexityExplorer } from "@/features/algorithms/interpolation-search/components/interpolation-search-complexity-explorer"
import { InterpolationFormulaExplorer } from "@/features/algorithms/interpolation-search/components/interpolation-formula-explorer"
import {
  CandidateRangeExplorer as ExponentialCandidateRangeExplorer,
  ExponentialSearchComplexityExplorer,
} from "@/features/algorithms/exponential-search/components/exponential-search-complexity-explorer"
import {
  FibonacciPartitionExplorer,
  FibonacciProbeExplorer,
  FibonacciSearchComplexityExplorer,
  FibonacciSequenceExplorer,
} from "@/features/algorithms/fibonacci-search/components/fibonacci-search-complexity-explorer"
import {
  TernaryMidpointExplorer,
  TernaryPartitionExplorer,
  TernarySearchComplexityExplorer,
} from "@/features/algorithms/ternary-search/components/ternary-search-complexity-explorer"
import {
  generateExecutionTrace,
  LINEAR_SEARCH_CLASSIC_VALUES,
  linearSearchAlgorithm,
  linearSearchFirst,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  SelectField,
  Stack,
  Text,
} from "@rabit/ui"
import { useState } from "react"

const POSITION_CASES = [
  {
    id: "best",
    label: "Target at beginning [0]",
    target: LINEAR_SEARCH_CLASSIC_VALUES[0],
  },
  {
    id: "middle",
    label: "Target in middle [3]",
    target: LINEAR_SEARCH_CLASSIC_VALUES[3],
  },
  {
    id: "end",
    label: "Target at end [6]",
    target: LINEAR_SEARCH_CLASSIC_VALUES[6],
  },
  { id: "absent", label: "Target absent (99)", target: 99 },
] as const

export function SearchPositionExplorer() {
  const [selectedId, setSelectedId] =
    useState<(typeof POSITION_CASES)[number]["id"]>("middle")
  const active =
    POSITION_CASES.find((item) => item.id === selectedId) ?? POSITION_CASES[1]

  const resultIndex = linearSearchFirst(
    LINEAR_SEARCH_CLASSIC_VALUES,
    active.target,
  )
  const found = resultIndex >= 0
  const traceRes = generateExecutionTrace(linearSearchAlgorithm, {
    values: [...LINEAR_SEARCH_CLASSIC_VALUES],
    target: active.target,
    mode: "first",
  })
  const comparisons = traceRes.ok
    ? (traceRes.trace.finalMetrics.comparisons ?? 0)
    : LINEAR_SEARCH_CLASSIC_VALUES.length

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <AlgorithmCardHeader
          title="Best vs Average vs Worst Position Explorer"
          badge={
            <Badge tone={found ? "success" : "warning"}>
              {found
                ? `Found at [${resultIndex}] · ${comparisons} cmp`
                : `Not found (-1) · ${comparisons} cmp`}
            </Badge>
          }
          helpTitle="Best, average, and worst search positions"
          helpDescription="Inspect how target placement changes comparison count in a sequential scan: 1 at index [0], ~n/2 mid-array, and n checks at the tail or when absent."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-search-pos-desktop">
            {POSITION_CASES.map((item) => (
              <Button
                key={item.id}
                size="sm"
                fullWidth
                variant={item.id === selectedId ? "primary" : "outline"}
                onClick={() => setSelectedId(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <div className="rabit-search-pos-mobile">
            <SelectField
              label="Target position case"
              value={selectedId}
              valueLabel={active.label}
              onValueChange={(value) =>
                setSelectedId(value as (typeof POSITION_CASES)[number]["id"])
              }
              options={POSITION_CASES.map((item) => ({
                value: item.id,
                label: item.label,
              }))}
            />
          </div>

          <div className="rabit-search-pos-array">
            {LINEAR_SEARCH_CLASSIC_VALUES.map((val, idx) => {
              const visited = found ? idx <= resultIndex : true
              const matched = found && resultIndex === idx
              return (
                <div
                  key={`pos-${idx}`}
                  style={{
                    minWidth: 0,
                    padding: "0.4rem 0.55rem",
                    borderRadius: "8px",
                    border: matched
                      ? "1.5px solid var(--viz-state-done)"
                      : visited
                        ? "1px solid var(--border-strong)"
                        : "1px dashed var(--border)",
                    background: matched
                      ? "color-mix(in srgb, var(--viz-state-done) 16%, var(--surface))"
                      : visited
                        ? "var(--surface)"
                        : "transparent",
                    textAlign: "center",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.66rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    [{idx}]
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>
                    {val}
                  </div>
                  <div
                    style={{
                      fontSize: "0.62rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {matched ? "match" : visited ? "miss" : "skipped"}
                  </div>
                </div>
              )
            })}
          </div>

          <InsetPanel>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Searching <code>[{LINEAR_SEARCH_CLASSIC_VALUES.join(", ")}]</code>{" "}
              for <code>target = {active.target}</code> performs{" "}
              <strong>{comparisons}</strong>{" "}
              {comparisons === 1 ? "comparison" : "comparisons"} and returns{" "}
              <code>{resultIndex}</code>.
            </Text>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function SearchComplexityDocsExplorer() {
  return <LinearSearchComplexityExplorer initialSize={10} />
}

export function DuplicateOccurrenceDocsExplorer() {
  return <DuplicateOccurrenceExplorer />
}

export function BinarySearchComplexityDocsExplorer() {
  return <BinarySearchComplexityExplorer initialSize={1024} />
}

export function LowerUpperBoundDocsExplorer() {
  return <LowerUpperBoundExplorer />
}

export function LinearVsBinaryDocsComparison() {
  return <SearchAlgorithmComparison />
}

export function JumpSearchComplexityDocsExplorer() {
  return <JumpSearchComplexityExplorer />
}

export function DistributionExplorer() {
  return <InterpolationSearchComplexityExplorer />
}

export function InterpolationFormulaDocsExplorer() {
  return <InterpolationFormulaExplorer />
}

export function InterpolationSearchComplexityDocsExplorer() {
  return <InterpolationSearchComplexityExplorer />
}

export function ExpansionSequenceExplorer() {
  return <ExponentialSearchComplexityExplorer initialSize={32} />
}

export function CandidateRangeExplorer() {
  return <ExponentialCandidateRangeExplorer />
}

export {
  FibonacciPartitionExplorer,
  FibonacciProbeExplorer,
  FibonacciSequenceExplorer,
}

export function FibonacciSearchComplexityDocsExplorer() {
  return <FibonacciSearchComplexityExplorer initialSize={32} />
}

export { TernaryMidpointExplorer, TernaryPartitionExplorer }

export function TernarySearchComplexityDocsExplorer() {
  return <TernarySearchComplexityExplorer initialSize={64} />
}
