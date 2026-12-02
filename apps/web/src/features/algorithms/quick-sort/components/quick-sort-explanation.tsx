"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  ResponsiveGrid,
  Stack,
  Text,
} from "@rabit/ui"
import Link from "next/link"

export function QuickSortExplanation({
  onLoadGuidedWalkthrough,
  onLoadMedianOfThreeDemo,
  onLoadAllEqualDemo,
  onLoadStabilityDemo,
  onLoadWorstCaseDemo,
}: {
  onLoadGuidedWalkthrough: () => void
  onLoadMedianOfThreeDemo: () => void
  onLoadAllEqualDemo: () => void
  onLoadStabilityDemo: () => void
  onLoadWorstCaseDemo: () => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Pivot selection, partition boundaries [lo, i) / [i, j), and input-dependent recursion"
            as="h2"
            helpTitle="In-place Lomuto divide-and-conquer"
            helpDescription="Select a pivot inside [lo, hi), partition smaller/equal keys left via i++, lock the pivot at index p = i, and recurse on [lo, p) and [p + 1, hi)."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{
                margin: 0,
                color: "var(--text-secondary)",
                lineHeight: 1.65,
              }}
            >
              Canonical Lomuto Quick Sort selects a pivot inside half-open
              subrange <code>[lo, hi)</code>, moves it to <code>hi - 1</code>{" "}
              when necessary, scans <code>j</code> across{" "}
              <code>[lo, hi - 1)</code> comparing <code>a[j] &lt;= pivot</code>,
              swaps qualifying elements to boundary <code>i++</code>, and
              finally locks the pivot into index <code>p = i</code>. Because{" "}
              <code>[p]</code> now occupies its final sorted position,
              subsequent recursion excludes it via <code>[lo, p)</code> and{" "}
              <code>[p + 1, hi)</code>.
            </Text>

            <div className="rabit-learn-preset-grid">
              <Button
                size="sm"
                variant="primary"
                onClick={onLoadGuidedWalkthrough}
              >
                Guided [42, 17, 68, 9, 35, 81, 23, 56]
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={onLoadMedianOfThreeDemo}
              >
                Median-of-three walkthrough
              </Button>
              <Button size="sm" variant="outline" onClick={onLoadAllEqualDemo}>
                All-equal degeneration [4, 4, 4, 4]
              </Button>
              <Button size="sm" variant="outline" onClick={onLoadStabilityDemo}>
                Instability demo [2, 2, 1]
              </Button>
              <Button size="sm" variant="outline" onClick={onLoadWorstCaseDemo}>
                Worst-case ascending [1..8]
              </Button>
              <Button asChild size="sm" variant="ghost">
                <Link href="/docs/algorithms/sorting/fundamentals">
                  Sorting fundamentals docs
                </Link>
              </Button>
            </div>
          </Stack>
        </CardContent>
      </Card>

      <ResponsiveGrid minimum={250} gap={12}>
        <Card variant="raised">
          <CardHeader>
            <Cluster gap={8}>
              <Badge tone="note">Partition vs sorted</Badge>
            </Cluster>
          </CardHeader>
          <CardContent>
            <Text
              variant="small"
              as="p"
              style={{
                margin: 0,
                color: "var(--text-secondary)",
                lineHeight: 1.55,
              }}
            >
              Partitioning guarantees every value in <code>[lo, p)</code> is at
              most <code>pivot</code> and every value in{" "}
              <code>[p + 1, hi)</code> is strictly greater — neither child range
              is internally sorted yet.
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Cluster gap={8}>
              <Badge tone="note">Why Quick Sort is unstable</Badge>
            </Cluster>
          </CardHeader>
          <CardContent>
            <Text
              variant="small"
              as="p"
              style={{
                margin: 0,
                color: "var(--text-secondary)",
                lineHeight: 1.55,
              }}
            >
              Long-distance swaps across boundary <code>i</code> can reorder
              equal keys (for instance <code>[2A, 2B, 1]</code> with pivot{" "}
              <code>1</code> swaps <code>2A</code> past <code>2B</code>, ending
              at <code>[1, 2B, 2A]</code>).
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Cluster gap={8}>
              <Badge tone="note">Duplicate-key degeneration</Badge>
            </Cluster>
          </CardHeader>
          <CardContent>
            <Text
              variant="small"
              as="p"
              style={{
                margin: 0,
                color: "var(--text-secondary)",
                lineHeight: 1.55,
              }}
            >
              Even a random pivot cannot rescue two-way <code>&lt;=</code>{" "}
              Lomuto partitioning on all-equal arrays <code>[4, 4, 4, 4]</code>:
              every scan passes <code>&lt;= pivot</code>, yielding linear
              recursion depth. Three-way (Dutch National Flag) partitioning
              solves duplicates conceptually in Θ(n).
            </Text>
          </CardContent>
        </Card>
      </ResponsiveGrid>
    </Stack>
  )
}
