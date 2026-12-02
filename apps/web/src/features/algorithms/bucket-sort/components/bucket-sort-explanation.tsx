"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BUCKET_SORT_GUIDED_INPUT,
  BUCKET_SORT_STABILITY_INPUT,
  BUCKET_SORT_WORST_CASE_INPUT,
  generatePresetArray,
  type InputPresetId,
} from "@rabit/algorithm-engine"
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

export function BucketSortExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (
    presetId: InputPresetId,
    values: number[],
    variant?: string,
  ) => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Partition the integer domain into k ordered buckets, sort locally, then collect"
            as="h2"
            helpTitle="How Equal-Width Bucket Sort works"
            helpDescription="Three-phase scatter-sort-gather workflow: map elements to equal-width buckets, Insertion Sort each bucket locally, and concatenate."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{
                margin: 0,
                lineHeight: 1.6,
                color: "var(--text-secondary)",
              }}
            >
              Equal-width integer Bucket Sort scans the inclusive range{" "}
              <code>range = max - min + 1</code> and assigns each integer using
              exact arithmetic <code>floor((value - min) * k / range)</code>.
              Once items arrive in encounter order, each bucket of size &ge; 2
              runs nested stable Insertion Sort (<code>bucket[j] &gt; key</code>
              ), preserving duplicate identity ordering when buckets{" "}
              <code>B0 .. B(k-1)</code> are collected sequentially.
            </Text>

            <ResponsiveGrid minimum={220} gap={12}>
              <Card variant="raised">
                <CardHeader>
                  <Text variant="card" as="h3">
                    1. Non-Overlapping Inclusive Domains
                  </Text>
                </CardHeader>
                <CardContent>
                  <Text
                    variant="small"
                    as="p"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    Ceiling division yields clean disjoint bucket boundaries;
                    when <code>k &gt; range</code>, surplus buckets cleanly show{" "}
                    <code>Empty domain</code> and never receive elements.
                  </Text>
                </CardContent>
              </Card>
              <Card variant="raised">
                <CardHeader>
                  <Text variant="card" as="h3">
                    2. Reused Insertion Sort Kernel
                  </Text>
                </CardHeader>
                <CardContent>
                  <Text
                    variant="small"
                    as="p"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    Instead of maintaining duplicate local code or calling{" "}
                    <code>Array.sort</code>, each nested sort emits real key
                    extraction, comparison, rightward shift, and insertion
                    events.
                  </Text>
                </CardContent>
              </Card>
              <Card variant="raised">
                <CardHeader>
                  <Text variant="card" as="h3">
                    3. Normalized Floating-Point Variant Note
                  </Text>
                </CardHeader>
                <CardContent>
                  <Text
                    variant="small"
                    as="p"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    Textbook floating-point Bucket Sort assumes keys normalized
                    in <code>[0, 1)</code> mapped by <code>floor(k * x)</code>.
                    This workspace executes the canonical signed integer variant
                    across <code>[-999,999, 999,999]</code>.
                  </Text>
                </CardContent>
              </Card>
            </ResponsiveGrid>
          </Stack>
        </CardContent>
      </Card>

      {onLoadScenario ? (
        <Card variant="framed">
          <CardHeader>
            <Cluster gap={8}>
              <Badge tone="note">Guided Walkthroughs &amp; Edge Cases</Badge>
            </Cluster>
          </CardHeader>
          <CardContent>
            <div className="rabit-learn-preset-grid">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "classic-bucket",
                    [...BUCKET_SORT_GUIDED_INPUT],
                    "buckets-5",
                  )
                }
              >
                Guided [42, 12, 78, 35, 91, 24, 63, 17] (k=5)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "high-duplicates",
                    [...BUCKET_SORT_STABILITY_INPUT],
                    "buckets-4",
                  )
                }
              >
                Stability Demo [42A, 12A, 42B, ...]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "single-bucket",
                    [...BUCKET_SORT_WORST_CASE_INPUT],
                    "buckets-1",
                  )
                }
              >
                Worst Case k=1 [5, 4, 3, 2, 1]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "clustered",
                    generatePresetArray({
                      preset: "clustered",
                      length: 14,
                      minValue: -20,
                      maxValue: 80,
                      seed: 91,
                    }),
                    "buckets-5",
                  )
                }
              >
                Clustered Distribution
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario("all-equal", [7, 7, 7], "buckets-5")
                }
              >
                Empty-Domain Check [7, 7, 7] (k=5)
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </Stack>
  )
}
