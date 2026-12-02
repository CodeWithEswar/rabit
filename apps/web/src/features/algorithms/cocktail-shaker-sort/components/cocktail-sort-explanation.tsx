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
import { TurtleDemonstrationPanel } from "./turtle-demonstration"

export function CocktailSortExplanation({
  onLoadScenario,
}: {
  onLoadScenario: (values: number[]) => void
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
              <span className="rabit-algo-kicker">Bidirectional Adjacent Exchange</span>
              <h2 style={{ margin: "0.2rem 0 0", fontSize: "1.12rem", fontWeight: 680 }}>
                How Dual Shrinking Boundaries &amp; Reversed Sweeps Work
              </h2>
            </div>
            <Badge tone="success">Stable · Θ(1) space · Adaptive</Badge>
          </div>
        </CardHeader>

        <CardContent>
          <Stack gap={12}>
            <Cluster gap={8} style={{ flexWrap: "wrap" }}>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => onLoadScenario([5, 1, 4, 2, 8])}
              >
                Guided [5, 1, 4, 2, 8]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([2, 3, 4, 5, 6, 7, 8, 1])}
              >
                Smallest-last turtle [2..8, 1]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([4, 2, 4, 2])}
              >
                Stability [4A, 2A, 4B, 2B]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([5, 4, 3, 2, 1])}
              >
                Reverse worst [5, 4, 3, 2, 1]
              </Button>
            </Cluster>

            <ResponsiveGrid minimum={220} gap={12}>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="information">1 · Inclusive Boundaries [left, right]</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Forward sweeps carry the active maximum right to <code>right</code>, then
                    contract <code>right--</code>. Backward sweeps carry the active minimum left to{" "}
                    <code>left</code>, then contract <code>left++</code>.
                  </Text>
                </Stack>
              </InsetPanel>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">2 · Strict Ascending Stability</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Both sweeps test strict <code>leftVal &gt; rightVal</code> without flipping the
                    inequality during backward traversal, so equal identities like{" "}
                    <code>4A, 4B</code> never swap across each other.
                  </Text>
                </Stack>
              </InsetPanel>
              <InsetPanel>
                <Stack gap={8}>
                  <Badge>3 · Educational vs Production Role</Badge>
                  <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Cocktail Shaker Sort cures unidirectional turtle stalls on small or nearly
                    sorted arrays, though general production sorting still relies on{" "}
                    <code>Θ(n log n)</code> hybrids like Timsort or Introsort.
                  </Text>
                </Stack>
              </InsetPanel>
            </ResponsiveGrid>
          </Stack>
        </CardContent>
      </Card>

      <TurtleDemonstrationPanel onLoadPreset={onLoadScenario} />
    </Stack>
  )
}
