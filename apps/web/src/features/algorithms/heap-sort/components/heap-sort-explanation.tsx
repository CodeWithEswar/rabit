"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  HEAP_SORT_DUPLICATE_INPUT,
  HEAP_SORT_GUIDED_INPUT,
  HEAP_SORT_METRIC_FIXTURE_INPUT,
  HEAP_SORT_STABILITY_INPUT,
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

const EXPLANATION_SECTIONS = [
  {
    title: "1. Complete binary tree mapped directly onto an array",
    body: "With 0-based indexing, slot i maps cleanly to parent floor((i - 1) / 2), left child 2i + 1, and right child 2i + 2. Unlike a Binary Search Tree, a binary heap enforces only parent-child priority (a[parent] >= a[child] for max-heap, <= for min-heap) and requires zero auxiliary pointer objects.",
  },
  {
    title: "2. Floyd bottom-up construction in O(n), not O(n log n)",
    body: "Leaves in [floor(n / 2), n) satisfy heap order vacuously. Starting from internal node floor(n / 2) - 1 down to 0, each iterative sift-down works only across small subtree heights near the bottom. Summing (nodes at height h) × h yields geometric linear work O(n), whereas n repeated top-down insertions cost O(n log n).",
  },
  {
    title: "3. Root extraction and dynamic heap boundary [0, heapSize)",
    body: "After construction, the root a[0] holds the active extreme. Swapping a[0] with the final active slot a[heapSize - 1], contracting heapSize--, and locking [heapSize, n) isolates the sorted suffix forever before restoring [0, heapSize) from root 0. The final remaining element at [0] locks in without a swap.",
  },
  {
    title: "4. Stability & strict early-exit duplicate behavior",
    body: "Long-range root extraction swaps reorder equal keys ([2A, 2B, 1] sorts to [1, 2B, 2A]), making Heap Sort unstable. However, using strict priority comparisons avoids redundant swaps on equal-value children, yielding Theta(n) sift work on all-equal arrays and Theta(n log n) guaranteed worst-case bounds on distinct inputs.",
  },
] as const

export function HeapSortExplanation({
  onLoadGuidedInput,
}: {
  onLoadGuidedInput?: (values: number[], variant?: string) => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Heap construction, candidate selection, and sorted-suffix extraction"
            as="h2"
            helpTitle="Floyd construction & iterative sift-down"
            helpDescription="Build a valid binary heap bottom-up in O(n) time, then repeatedly extract the extreme root and sift down inside [0, heapSize)."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {onLoadGuidedInput && (
              <div className="rabit-learn-preset-grid">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    onLoadGuidedInput([...HEAP_SORT_GUIDED_INPUT], "max")
                  }
                >
                  Guided [42, 17, 68, 9, 35, 81, 23]
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadGuidedInput(
                      [...HEAP_SORT_METRIC_FIXTURE_INPUT],
                      "max",
                    )
                  }
                >
                  Build demo [4, 10, 3, 5, 1]
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadGuidedInput([...HEAP_SORT_GUIDED_INPUT], "min")
                  }
                >
                  Min-heap mode (desc)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadGuidedInput([...HEAP_SORT_STABILITY_INPUT], "max")
                  }
                >
                  Instability [2, 2, 1]
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadGuidedInput([...HEAP_SORT_DUPLICATE_INPUT], "max")
                  }
                >
                  All-equal [4, 4, 4, 4]
                </Button>
              </div>
            )}

            <Text
              variant="small"
              as="p"
              style={{
                margin: 0,
                color: "var(--text-secondary)",
                lineHeight: 1.55,
              }}
            >
              Heap Sort combines the guaranteed Θ(n log n) worst-case time bound
              of Merge Sort with the in-place Θ(1) storage efficiency of Quick
              Sort’s array memory, trading stability and cache locality for
              deterministic worst-case protection.
            </Text>
          </Stack>
        </CardContent>
      </Card>

      <ResponsiveGrid minimum={260} gap={12}>
        {EXPLANATION_SECTIONS.map((sec) => (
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
                  lineHeight: 1.5,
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
            title="Related documentation & next steps"
            meta="Compare Floyd bottom-up construction with Quick Sort partitioning and Merge Sort buffers."
            helpTitle="Related sorting labs"
            helpDescription="Compare Heap Sort's guaranteed Θ(n log n) in-place behavior with Quick Sort and Merge Sort."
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
              <Link href="/algorithms/sorting/quick-sort">Quick Sort lab</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/algorithms/sorting/merge-sort">Merge Sort lab</Link>
            </Button>
          </Cluster>
        </CardContent>
      </Card>
    </Stack>
  )
}
