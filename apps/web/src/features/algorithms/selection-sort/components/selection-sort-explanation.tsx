"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  SELECTION_SORT_GUIDED_INPUT,
  SELECTION_SORT_INSTABILITY_INPUT,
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
    title: "What is Selection Sort?",
    body: "Selection Sort is an in-place comparison sorting algorithm that divides the array into a growing settled prefix at the front and an unsorted suffix across the remaining indices.",
  },
  {
    title: "Why it is called Selection Sort",
    body: "On every pass, the algorithm scans the entire unsorted remainder to explicitly select the single smallest candidate value before performing at most one placement exchange.",
  },
  {
    title: "Prefix & suffix partitioning",
    body: "During pass i, indices [0 .. i - 1] form the finalized sorted prefix, while indices [i .. n - 1] hold unsorted values waiting to compete for slot i.",
  },
  {
    title: "Minimum-candidate discovery",
    body: "At the start of pass i, minIndex is initialized to i. Scanner index j marches through i + 1..n - 1, updating minIndex = j only when a[j] < a[minIndex] holds strictly.",
  },
  {
    title: "Long-distance swaps & O(n) write bound",
    body: "Unlike Bubble Sort's repeated adjacent nudges, Selection Sort defers writes until scanning completes, executing at most one swap per pass (n - 1 swaps maximum).",
  },
  {
    title: "Skipping unnecessary self-swaps",
    body: "When a[i] is already the smallest element in [i .. n - 1], minIndex remains equal to i and canonical implementations skip the swap entirely.",
  },
  {
    title: "Why Selection Sort is non-adaptive",
    body: "No comparison result shortens subsequent scans. Even on an already sorted input, proving no smaller element hides ahead still checks all n(n - 1) / 2 pairs.",
  },
  {
    title: "Why array Selection Sort is unstable",
    body: "Swapping a[i] directly with a[minIndex] can leap over equal duplicate values in between. On [2#0, 2#1, 1], swapping slot 0 and slot 2 yields [1, 2#1, 2#0].",
  },
  {
    title: "In-place O(1) memory behavior",
    body: "Canonical Selection Sort operates directly inside the input array using only scalar variables (i, j, minIndex, temp) — O(1) auxiliary space excluding visualization history.",
  },
  {
    title: "Complexity summary",
    body: "Best, average, and worst time are all Θ(n²) with n(n - 1) / 2 comparisons, while total swaps stay O(n) (0 best case, n - 1 worst case).",
  },
  {
    title: "Selection Sort vs Bubble Sort",
    body: "Use Selection Sort over Bubble Sort when memory writes (EEPROM, flash, large struct copies) cost much more than comparisons; prefer Optimized Bubble Sort when nearly sorted early termination matters or stability is required.",
  },
  {
    title: "Common implementation mistakes",
    body: "1) Initializing minIndex to 0 instead of i corrupts settled prefix slots. 2) Swapping inside the inner loop turns Selection Sort into naive Exchange Sort and breaks the O(n) swap bound. 3) Using <= instead of < skips equal keys unnecessarily.",
  },
] as const

export function SelectionSortExplanation({
  onLoadInstabilityDemo,
  onLoadGuidedWalkthrough,
}: {
  onLoadInstabilityDemo: () => void
  onLoadGuidedWalkthrough: () => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Interactive demonstrations"
            helpTitle="Guided Selection Sort scenarios"
            helpDescription="Load a canonical trace or tagged duplicate sample into the visualizer to observe minIndex scans and instability swaps."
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
                Load guided walkthrough [
                {SELECTION_SORT_GUIDED_INPUT.join(", ")}]
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={onLoadInstabilityDemo}
              >
                Load instability demo [
                {SELECTION_SORT_INSTABILITY_INPUT.join(", ")}]
              </Button>
            </div>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Duplicate identity tags (<code>#0</code>, <code>#1</code>) appear
              on duplicate values so you can watch how the long-distance swap
              reverses <code>2 #0</code> past <code>2 #1</code>.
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
                  lineHeight: 1.55,
                  color: "var(--text-secondary)",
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
            title="Related documentation"
            helpTitle="Recommended background reading"
            helpDescription="Explore sorting fundamentals, array indexing, and asymptotic growth articles in the Knowledge Library."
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
                Arrays &amp; indexing
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/docs/algorithms/complexity/asymptotic-notation">
                Asymptotic notation
              </Link>
            </Button>
          </Cluster>
        </CardContent>
      </Card>
    </Stack>
  )
}
