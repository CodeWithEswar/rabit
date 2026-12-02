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

export function MergeSortExplanation({
  onLoadGuidedWalkthrough,
  onLoadUnevenSplitDemo,
  onLoadStabilityDemo,
}: {
  onLoadGuidedWalkthrough: () => void
  onLoadUnevenSplitDemo: () => void
  onLoadStabilityDemo: () => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Half-open recursive splitting, call-stack descent, and auxiliary merging"
            as="h2"
            helpTitle="Divide-and-conquer strategy"
            helpDescription="Recursively split half-open intervals [lo, hi) at mid, wait for sorted halves, and merge stably with temporary left/right buffers."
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
              Canonical top-down Merge Sort divides a half-open subrange{" "}
              <code>[lo, hi)</code> at{" "}
              <code>mid = lo + floor((hi - lo) / 2)</code> into{" "}
              <code>[lo, mid)</code> and <code>[mid, hi)</code>. Execution
              proceeds depth-first: each parent frame waits on the call stack
              until both child ranges finish, then allocates temporary
              left/right buffers, compares their heads using{" "}
              <code>left[i] &lt;= right[j]</code> for stability, writes sorted
              elements back into <code>a[k]</code>, and releases temporary
              storage.
            </Text>

            <div className="rabit-learn-preset-grid">
              <Button
                size="sm"
                variant="primary"
                onClick={onLoadGuidedWalkthrough}
              >
                Guided [38, 27, 43, 3, 9, 82, 10, 15]
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={onLoadUnevenSplitDemo}
              >
                Uneven split [7, 3, 9, 1, 5, 2, 8]
              </Button>
              <Button size="sm" variant="outline" onClick={onLoadStabilityDemo}>
                Stability [4, 2, 4, 2]
              </Button>
            </div>
          </Stack>
        </CardContent>
      </Card>

      <ResponsiveGrid minimum={250} gap={12}>
        <Card variant="raised">
          <CardHeader>
            <Badge tone="note">Half-open [lo, hi) convention</Badge>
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
              <code>lo</code> is inclusive, <code>hi</code> is exclusive, so
              slice length is simply <code>hi - lo</code> and consecutive
              subranges <code>[lo, mid)</code> and <code>[mid, hi)</code> touch
              seamlessly without overlap or +1/-1 ambiguity.
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Badge tone="note">Auxiliary buffers vs in-place</Badge>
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
              Merging copies <code>m = hi - lo</code> elements into temporary
              left/right buffers before writing back to{" "}
              <code>a[lo..hi - 1]</code>, separating auxiliary-buffer writes
              from main-array writes cleanly (peak Θ(n)).
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Badge tone="note">Stable tie rule (&lt;=)</Badge>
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
              Every element in the left buffer originally preceded every element
              in the right buffer. Picking the left buffer on equal ties (
              <code>4A &lt;= 4B</code>) preserves original duplicate ordering.
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Badge tone="note">Common implementation bugs</Badge>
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
              Forgetting base case <code>hi - lo &lt;= 1</code> (infinite
              recursion on empty/length-1 arrays), forgetting tail remainder
              loops, or using <code>&lt;</code> instead of <code>&lt;=</code>{" "}
              (breaking stability).
            </Text>
          </CardContent>
        </Card>
      </ResponsiveGrid>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Related documentation"
            helpTitle="Recommended background reading"
            helpDescription="Compare Merge Sort's guaranteed Θ(n log n) recurrence with sorting fundamentals and Insertion Sort."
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
                Arrays guide
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/docs/algorithms/complexity/asymptotic-notation">
                Asymptotic notation
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/algorithms/sorting/insertion-sort">
                Compare Insertion Sort
              </Link>
            </Button>
          </Cluster>
        </CardContent>
      </Card>
    </Stack>
  )
}
