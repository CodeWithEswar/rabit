"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BINARY_SEARCH_MODES,
  BINARY_SEARCH_PRESETS,
  type BinarySearchMode,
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

export function BinarySearchExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (
    values: number[],
    target: number,
    mode?: BinarySearchMode,
  ) => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Divide & Conquer · Interval Halving"
            helpTitle="Interval halving & overflow safety"
            helpDescription="Binary Search requires a monotonic sorted array and halves the active search bounds after each midpoint check."
            helpContent={
              <div className="rabit-lub-help-body">
                <span>
                  Inclusive <code>[low, high]</code> handles point matches
                  cleanly, while half-open <code>[low, high)</code> unifies
                  lower/upper insertion bounds.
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
              Binary Search inspects the midpoint of a sorted search range and
              eliminates at least half of the remaining elements whenever{" "}
              <code>a[mid] !== target</code>.
            </Text>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                gap: "0.75rem",
              }}
            >
              <InsetPanel>
                <Stack gap={8}>
                  <strong style={{ fontSize: "0.84rem" }}>
                    Overflow-safe midpoint arithmetic
                  </strong>
                  <Text
                    as="p"
                    variant="small"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    Always write <code>low + Math.floor((high - low) / 2)</code>{" "}
                    instead of <code>(low + high) / 2</code>. Subtracting first
                    avoids fixed-width 32-bit integer overflow when{" "}
                    <code>low + high</code> exceeds <code>INT_MAX</code>.
                  </Text>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <strong style={{ fontSize: "0.84rem" }}>
                    Inclusive [low, high] vs Half-open [low, high)
                  </strong>
                  <Text
                    as="p"
                    variant="small"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    Standard, First, and Last modes inspect closed bounds{" "}
                    <code>[0, n - 1]</code> (looping <code>low &lt;= high</code>
                    ). Lower Bound and Upper Bound use half-open{" "}
                    <code>[0, n)</code> so insertion index <code>n</code> after
                    the final element is naturally representable.
                  </Text>
                </Stack>
              </InsetPanel>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.65rem",
              }}
            >
              {BINARY_SEARCH_MODES.map((m) => (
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
                      <Badge
                        tone={
                          m.convention === "half-open" ? "information" : "note"
                        }
                      >
                        {m.convention === "half-open"
                          ? "[low, high)"
                          : "[low, high]"}
                      </Badge>
                    </div>
                    <Text
                      as="p"
                      variant="small"
                      style={{ margin: 0, color: "var(--text-secondary)" }}
                    >
                      {m.description}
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
              title="Sorted Presets · Edge Cases & Boundaries"
              helpTitle="Sorted scenario presets"
              helpDescription="Load pre-configured sorted inputs into the interactive trace player to inspect duplicates, absent keys, and boundary indices."
            />
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {BINARY_SEARCH_PRESETS.map((preset) => (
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
