"use client"

import { type GapSequenceStrategy } from "@rabit/algorithm-engine"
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
import { StabilityDemonstrationPanel } from "./stability-demonstration"

export function ShellSortExplanation({
  onLoadScenario,
}: {
  onLoadScenario: (values: number[], strategy: GapSequenceStrategy, customGaps?: number[]) => void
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
              <span className="rabit-algo-kicker">Diminishing-Increment Sorting</span>
              <h2 style={{ margin: "0.2rem 0 0", fontSize: "1.12rem", fontWeight: 680 }}>
                How Shell Sort Accelerates Insertion Sort Without Auxiliary Buffers
              </h2>
            </div>
            <Badge>Θ(1) space · Shifts only</Badge>
          </div>
        </CardHeader>

        <CardContent>
          <Stack gap={12}>
            <Cluster gap={8} style={{ flexWrap: "wrap" }}>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => onLoadScenario([8, 3, 7, 1, 5, 6, 4, 2], "shell")}
              >
                Guided [8, 3, 7, 1, 5, 6, 4, 2]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([8, 7, 6, 5, 4, 3, 2, 1], "knuth")}
              >
                Reverse + Knuth
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([9, 2, 7, 4, 5, 1, 8, 3], "custom", [1])}
              >
                Custom [1] = Insertion Sort
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([2, 2, 1, 3], "shell")}
              >
                Instability [2, 2, 1, 3]
              </Button>
            </Cluster>

            <ResponsiveGrid minimum={220} gap={12}>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="information">1 · Breaking Adjacent Bottlenecks</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Standard Insertion Sort moves a small key left by only 1 slot per shift,
                    requiring Ω(n²) steps when tiny items sit near the tail. Gap passes h &gt; 1
                    leapfrog distant inversions in O(n / h) shifts.
                  </Text>
                </Stack>
              </InsetPanel>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge>2 · Interleaved Congruence Loops</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Running <code>i = gap .. n - 1</code> sequentially processes congruence groups{" "}
                    <code>G_r = &#123;i | i mod gap = r&#125;</code> in lockstep inside the same
                    array, preserving the shift-only held key and single logical hole model.
                  </Text>
                </Stack>
              </InsetPanel>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">3 · H-Sorted Guarantees Final h = 1</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Once an array is k-sorted, subsequent passes with smaller gaps preserve prior
                    k-sortedness while tightening local order, leaving the final h = 1 Insertion
                    Sort pass nearly shift-free.
                  </Text>
                </Stack>
              </InsetPanel>
            </ResponsiveGrid>
          </Stack>
        </CardContent>
      </Card>

      <StabilityDemonstrationPanel
        onLoadInstabilityDemo={() => onLoadScenario([2, 2, 1, 3], "shell")}
      />
    </Stack>
  )
}
