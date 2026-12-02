"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  computeLinearSearchComplexityEstimate,
  LINEAR_SEARCH_MODES,
  type LinearSearchMode,
} from "@rabit/algorithm-engine"
import {
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  SelectField,
  Slider,
  Stack,
  Text,
} from "@rabit/ui"
import { useState } from "react"

export function LinearSearchComplexityExplorer({
  initialSize = 10,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(Math.max(1, Math.min(128, initialSize)))
  const [mode, setMode] = useState<LinearSearchMode>("first")

  const est = computeLinearSearchComplexityEstimate({
    n: size,
    mode,
    firstMatchIndex: 0,
  })
  const avgCmp =
    mode === "first"
      ? est.expectedSuccessfulFirstComparisons
      : est.worstCaseComparisons
  const binaryCmp = Math.max(1, Math.ceil(Math.log2(size + 1)))
  const auxSpace = mode === "all" ? "Θ(k) matches" : "Θ(1) scalar"
  const modeLabel =
    LINEAR_SEARCH_MODES.find((item) => item.id === mode)?.label ?? mode

  return (
    <Card variant="framed" data-testid="linear-search-complexity-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Interactive Complexity Explorer"
          meta={`n = ${est.n} elements`}
          helpTitle="Linear Search complexity explorer"
          helpDescription="Explore how array size n and search mode affect comparisons and auxiliary memory."
          helpContent={
            <div className="rabit-lub-help-body">
              <span>
                First-occurrence stops on the first hit (expected{" "}
                <code>(n + 1) / 2</code>); last-occurrence and all-occurrences
                scan all <code>n</code> elements.
              </span>
              <span>
                Compare linear scan comparisons directly against O(log n) Binary
                Search.
              </span>
            </div>
          }
        />
      </CardHeader>
      <CardContent>
        <Stack gap={16}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "0.85rem",
              alignItems: "end",
            }}
          >
            <Stack gap={8}>
              <label
                htmlFor="ls-size-slider"
                style={{ fontSize: "0.8rem", fontWeight: 600 }}
              >
                Array length (n): <strong>{size}</strong>
              </label>
              <Slider
                label={`Array length (n = ${size})`}
                min={1}
                max={128}
                step={1}
                value={[size]}
                onValueChange={(vals) => {
                  if (vals[0] !== undefined) setSize(vals[0])
                }}
              />
            </Stack>

            <SelectField
              label="Search mode"
              value={mode}
              valueLabel={modeLabel}
              onValueChange={(v) => setMode(v as LinearSearchMode)}
              options={LINEAR_SEARCH_MODES.map((m) => ({
                value: m.id,
                label: m.label,
              }))}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "0.65rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <InsetPanel>
              <Stack gap={4}>
                <span className="rabit-algo-kicker">Best case</span>
                <strong style={{ fontSize: "1.15rem" }}>
                  {est.bestCaseComparisons} cmp
                  {est.bestCaseComparisons === 1 ? "" : "s"}
                </strong>
                <Text
                  variant="small"
                  as="span"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {mode === "first"
                    ? "Target at a[0] (O(1))"
                    : "Full array scan required (Θ(n))"}
                </Text>
              </Stack>
            </InsetPanel>

            <InsetPanel>
              <Stack gap={4}>
                <span className="rabit-algo-kicker">Average (present)</span>
                <strong style={{ fontSize: "1.15rem" }}>
                  {Number.isInteger(avgCmp) ? avgCmp : avgCmp.toFixed(1)} cmps
                </strong>
                <Text
                  variant="small"
                  as="span"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {mode === "first"
                    ? "(n + 1) / 2 uniform expectation"
                    : "Checks every element regardless"}
                </Text>
              </Stack>
            </InsetPanel>

            <InsetPanel>
              <Stack gap={4}>
                <span className="rabit-algo-kicker">Worst case</span>
                <strong style={{ fontSize: "1.15rem" }}>
                  {est.worstCaseComparisons} cmps
                </strong>
                <Text
                  variant="small"
                  as="span"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Target absent or final position (Θ(n))
                </Text>
              </Stack>
            </InsetPanel>

            <InsetPanel>
              <Stack gap={4}>
                <span className="rabit-algo-kicker">Auxiliary space</span>
                <strong style={{ fontSize: "1.15rem" }}>{auxSpace}</strong>
                <Text
                  variant="small"
                  as="span"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Binary search comparison: ~{binaryCmp} cmps on sorted data
                </Text>
              </Stack>
            </InsetPanel>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
