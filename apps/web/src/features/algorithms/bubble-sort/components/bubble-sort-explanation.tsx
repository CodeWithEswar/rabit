"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BUBBLE_SORT_GUIDED_INPUT,
  BUBBLE_SORT_STABILITY_INPUT,
} from "@rabit/algorithm-engine"
import {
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

const SECTIONS = [
  {
    title: "What is Bubble Sort?",
    body: "Bubble Sort is a comparison-based sorting algorithm that repeatedly steps through adjacent pairs of elements and exchanges any pair that is out of order.",
  },
  {
    title: "Why is it called Bubble Sort?",
    body: "During each left-to-right pass, larger values steadily drift — or 'bubble' — toward their settled position at the right end of the array.",
  },
  {
    title: "How adjacent comparisons & movement work",
    body: "Inside pass i, index j scans from 0 to n - i - 2 comparing a[j] with a[j + 1]. Only adjacent neighbors are ever compared or swapped.",
  },
  {
    title: "Why the sorted suffix grows",
    body: "After completing pass i, the largest element among indices [0 .. n - i - 1] is guaranteed to have reached index n - i - 1, expanding the settled suffix by one element per pass.",
  },
  {
    title: "How early termination works",
    body: "The optimized variant tracks boolean swapped per pass. Finishing a pass with swapped = false means no adjacent inversions remain, proving the entire array is already sorted.",
  },
  {
    title: "Why Bubble Sort is stable",
    body: "Comparisons use strict greater-than (a[j] > a[j + 1]). Equal adjacent elements never swap, preserving their initial relative order (visible on [4, 2, 4, 2]).",
  },
  {
    title: "Why Bubble Sort is in-place",
    body: "All exchanges happen inside the working array using O(1) scalar variables (i, j, swapped, temp), excluding trace history stored for visualization playback.",
  },
  {
    title: "Complexity summary",
    body: "Average and worst cases run in O(n²) comparisons. Optimized Bubble Sort achieves O(n) comparisons (n - 1) when given sorted input.",
  },
  {
    title: "Advantages, limitations & appropriate use cases",
    body: "Bubble Sort is conceptually simple and detects already sorted inputs quickly, making it ideal for small inputs or teaching sorting invariants — while O(n log n) algorithms replace it on large datasets.",
  },
  {
    title: "Common implementation mistakes",
    body: "1) Using >= instead of > breaks stability on duplicate keys. 2) Inner bound j <= n - i - 1 reads out of bounds a[n]. 3) Exiting immediately when swapped stays true in one pair instead of checking at pass end.",
  },
] as const

export function BubbleSortExplanation({
  onLoadStabilityDemo,
  onLoadGuidedWalkthrough,
}: {
  onLoadStabilityDemo: () => void
  onLoadGuidedWalkthrough: () => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Interactive demonstrations"
            helpTitle="Guided Bubble Sort scenarios"
            helpDescription="Load a canonical trace or duplicate-key stability sample directly into the interactive visualizer."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-learn-preset-grid">
              <Button
                size="sm"
                variant="primary"
                onClick={onLoadGuidedWalkthrough}
              >
                Load guided walkthrough ([{BUBBLE_SORT_GUIDED_INPUT.join(", ")}
                ])
              </Button>
              <Button size="sm" variant="outline" onClick={onLoadStabilityDemo}>
                Load stability demo ([{BUBBLE_SORT_STABILITY_INPUT.join(", ")}])
              </Button>
            </div>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Loading either demonstration runs the canonical TypeScript engine
              on the real input so you can step through stable duplicate IDs
              (#0..#3) and pass checkpoints directly.
            </Text>
          </Stack>
        </CardContent>
      </Card>

      <ResponsiveGrid minimum={260} gap={12}>
        {SECTIONS.map((sec) => (
          <Card key={sec.title} variant="raised">
            <CardHeader>
              <Text variant="card" as="h3">
                {sec.title}
              </Text>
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
                {sec.body}
              </Text>
            </CardContent>
          </Card>
        ))}
      </ResponsiveGrid>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Related CS documentation"
            helpTitle="Recommended background reading"
            helpDescription="Jump to deeper documentation articles covering sorting fundamentals, arrays, and asymptotic notation."
          />
        </CardHeader>
        <CardContent>
          <Cluster gap={8}>
            <Button asChild size="sm" variant="outline">
              <Link href="/docs/algorithms/sorting/fundamentals">
                Sorting fundamentals
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/docs/data-structures/arrays/introduction">
                Arrays
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/docs/algorithms/complexity/asymptotic-notation">
                Time & space complexity
              </Link>
            </Button>
          </Cluster>
        </CardContent>
      </Card>
    </Stack>
  )
}
