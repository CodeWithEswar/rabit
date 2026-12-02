"use client"

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  InsetPanel,
  ResponsiveGrid,
  Stack,
  Text,
} from "@rabit/ui"
import { CombInstabilityDemonstration } from "./instability-demonstration"

export function CombSortExplanation({
  onLoadScenario,
}: {
  onLoadScenario: (values: number[], shrinkFactor?: number) => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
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
            <div>
              <span className="rabit-algo-kicker">Shrinking-Gap Exchange Sort</span>
              <h2 style={{ margin: "0.2rem 0 0", fontSize: "1.12rem", fontWeight: 680 }}>
                Eliminating Turtles Dynamically Before Final Gap-1 Convergence
              </h2>
            </div>
            <Badge tone="warning">Unstable · Non-adaptive · Θ(1) aux</Badge>
          </div>
        </CardHeader>

        <CardContent>
          <Stack gap={12}>
            <Cluster gap={8} style={{ flexWrap: "wrap" }}>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => onLoadScenario([8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10], 1.3)}
              >
                Guided 12-item (k=1.3)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([2, 3, 4, 5, 6, 7, 8, 1], 1.3)}
              >
                Smallest-last [2..8, 1]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([1, 2, 3, 4, 5], 1.3)}
              >
                Sorted [1..5] (no early exit at gap &gt; 1)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([2, 2, 1], 1.3)}
              >
                Instability [2A, 2B, 1]
              </Button>
            </Cluster>

            <ResponsiveGrid minimum={220} gap={12}>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="information">1 · Shrinking Gap Floor Math</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Starting at <code>gap = n</code>, each pass computes{" "}
                    <code>gap = max(1, floor(gap / shrinkFactor))</code>. Comparing indices{" "}
                    <code>i</code> and <code>i + gap</code> sweeps small turtles left by{" "}
                    <code>gap</code> positions at once.
                  </Text>
                </Stack>
              </InsetPanel>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge>2 · Comb Sort vs Shell Sort</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Comb Sort performs a single forward exchange sweep at each gap and finishes via
                    repeated adjacent gap-1 passes, whereas Shell Sort runs full backward gapped
                    insertion shifts per gap.
                  </Text>
                </Stack>
              </InsetPanel>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">3 · Mandatory Gap-1 Convergence</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Zero swaps at <code>gap &gt; 1</code> never finishes sorting. Termination occurs
                    strictly when <code>gap == 1</code> AND a complete pass records{" "}
                    <code>swapped == false</code>.
                  </Text>
                </Stack>
              </InsetPanel>
            </ResponsiveGrid>
          </Stack>
        </CardContent>
      </Card>

      <CombInstabilityDemonstration
        onLoadInstabilityDemo={() => onLoadScenario([2, 2, 1], 1.3)}
      />
    </Stack>
  )
}
