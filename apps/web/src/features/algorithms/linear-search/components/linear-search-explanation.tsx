"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  LINEAR_SEARCH_MODES,
  LINEAR_SEARCH_PRESETS,
  type LinearSearchMode,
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

export function LinearSearchExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (
    values: number[],
    target: number,
    mode?: LinearSearchMode,
  ) => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Core Mechanism · Sequential Scanning"
            helpTitle="How sequential scanning works"
            helpDescription="Linear Search walks elements from index 0 to n - 1 without requiring a sorted input array."
            helpContent={
              <div className="rabit-lub-help-body">
                <span>
                  Only <strong>First Occurrence</strong> exits early on a match;{" "}
                  <strong>Last</strong> and <strong>All</strong> inspect the
                  full range to verify remaining positions.
                </span>
              </div>
            }
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              as="p"
              variant="small"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Linear Search inspects index <code>0, 1, ..., n - 1</code> in
              strict sequential order, testing <code>a[i] === target</code> at
              every position. Unlike Binary Search, it requires{" "}
              <strong>no preconditions on array ordering</strong>.
            </Text>

            <InsetPanel>
              <Stack gap={8}>
                <strong style={{ fontSize: "0.84rem" }}>Loop Invariant</strong>
                <Text
                  as="p"
                  variant="small"
                  style={{ margin: 0, color: "var(--text-secondary)" }}
                >
                  At the start of iteration <code>i</code> in{" "}
                  <strong>First Occurrence</strong> mode, none of the elements
                  in the checked prefix <code>a[0 .. i - 1]</code> equal{" "}
                  <code>target</code>. When <code>a[i] === target</code>, the
                  loop terminates immediately because index <code>i</code> is
                  guaranteed to be the smallest matching index.
                </Text>
              </Stack>
            </InsetPanel>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.65rem",
              }}
            >
              {LINEAR_SEARCH_MODES.map((m) => (
                <InsetPanel key={m.id}>
                  <Stack gap={4}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.4rem",
                      }}
                    >
                      <strong style={{ fontSize: "0.84rem" }}>{m.label}</strong>
                      <Badge tone={m.earlyTermination ? "success" : "note"}>
                        {m.earlyTermination ? "Early exit" : "Full scan"}
                      </Badge>
                    </div>
                    <Text
                      as="p"
                      variant="small"
                      style={{ margin: 0, color: "var(--text-secondary)" }}
                    >
                      {m.description}
                    </Text>
                    <Text
                      as="span"
                      variant="small"
                      style={{
                        fontFamily: "var(--studio-font-code, monospace)",
                        fontSize: "0.72rem",
                      }}
                    >
                      Returns: {m.id === "all" ? "number[]" : "index | -1"}
                    </Text>
                  </Stack>
                </InsetPanel>
              ))}
            </div>
          </Stack>
        </CardContent>
      </Card>

      {onLoadScenario && (
        <Card variant="framed">
          <CardHeader>
            <AlgorithmCardHeader
              title="Interactive Presets · Test Edge Cases"
              helpTitle="Scenario presets"
              helpDescription="Load curated edge-case arrays into the interactive trace player, including unsorted, missing-target, and duplicate inputs."
            />
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {LINEAR_SEARCH_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadScenario(
                      [...preset.values],
                      preset.target,
                      preset.recommendedMode,
                    )
                  }
                >
                  {preset.label} (target {preset.target})
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </Stack>
  )
}
