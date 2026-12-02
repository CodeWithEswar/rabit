"use client"

import { BinarySearchComplexityExplorer } from "@/features/algorithms/binary-search/components/binary-search-complexity-explorer"
import { LowerUpperBoundExplorer } from "@/features/algorithms/binary-search/components/lower-upper-bound-explorer"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import { DuplicateOccurrenceExplorer } from "@/features/algorithms/linear-search/components/duplicate-occurrence-explorer"
import { LinearSearchComplexityExplorer } from "@/features/algorithms/linear-search/components/linear-search-complexity-explorer"
import { JumpSearchComplexityExplorer } from "@/features/algorithms/jump-search/components/jump-search-complexity-explorer"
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
          <strong style={{ fontSize: "0.96rem" }}>
            Best vs Average vs Worst Position Explorer
          </strong>
          <Badge tone={found ? "success" : "warning"}>
            {found
              ? `Found at [${resultIndex}] · ${comparisons} cmp`
              : `Not found (-1) · ${comparisons} cmp`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {POSITION_CASES.map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={item.id === selectedId ? "primary" : "outline"}
                onClick={() => setSelectedId(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {LINEAR_SEARCH_CLASSIC_VALUES.map((val, idx) => {
              const visited = found
                ? idx <= resultIndex
                : true
              const matched = found && resultIndex === idx
              return (
                <div
                  key={`pos-${idx}`}
                  style={{
                    minWidth: "52px",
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
                  <div style={{ fontSize: "0.66rem", color: "var(--text-secondary)" }}>
                    [{idx}]
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{val}</div>
                  <div style={{ fontSize: "0.62rem", color: "var(--text-secondary)" }}>
                    {matched ? "match" : visited ? "miss" : "skipped"}
                  </div>
                </div>
              )
            })}
          </div>

          <InsetPanel>
            <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Searching <code>[{LINEAR_SEARCH_CLASSIC_VALUES.join(", ")}]</code> for{" "}
              <code>target = {active.target}</code> performs{" "}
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
