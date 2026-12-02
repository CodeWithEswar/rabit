"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  COUNTING_SORT_DUPLICATE_INPUT,
  COUNTING_SORT_GUIDED_INPUT,
  COUNTING_SORT_NEGATIVE_INPUT,
  COUNTING_SORT_STABILITY_INPUT,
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
import Link from "next/link"

const EXPLANATION_SECTIONS = [
  {
    badge: "Non-comparison",
    title: "1. Distribution sorting without element comparisons",
    body: "Unlike comparison sorts (Θ(n log n) lower bound), Counting Sort never compares two elements to determine relative order. It scans min and max in Θ(n), maps integer keys directly into count slots j = value - min, and achieves Θ(n + k) time whenever keys come from a compact integer range k = max - min + 1.",
  },
  {
    badge: "Signed offset",
    title: "2. Negative-value offset indexing (value - min)",
    body: "Arrays require non-negative indices [0, k). Subtracting the minimum value maps signed integers cleanly without mutating the input array. For [-3, 2, -1, 0, -3], min = -3 maps -3 -> index 0, -1 -> index 2, and 2 -> index 5.",
  },
  {
    badge: "Prefix sums",
    title: "3. Cumulative prefix sums & output intervals",
    body: "Running count[j] += count[j - 1] from j = 1 to k - 1 converts each cell from a key frequency into the cumulative count of elements <= key. Every non-empty key therefore owns an exact contiguous output slice [previousCumulative, currentCumulative - 1].",
  },
  {
    badge: "Stability",
    title: "4. Right-to-left stable placement & range guard",
    body: "Scanning input right-to-left from i = n - 1 down to 0 places the last occurrence of a key at position = count[j] - 1 and decrements count[j]--. Thus equal keys preserve their exact original ordering ([2A, 1A, 2B, 1B, 2C] -> [1A, 1B, 2A, 2B, 2C]). Dense allocation k > 256 is rejected before memory allocation (precursor to multi-pass Radix Sort).",
  },
] as const

export function CountingSortExplanation({
  onLoadPresetInput,
}: {
  onLoadPresetInput?: (values: number[]) => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Three synchronized buffers: input, count/prefix, and stable output"
            as="h2"
            helpTitle="Distribution sorting & stable prefix placement"
            helpDescription="Counting Sort avoids pairwise comparisons by tallying key frequencies, scanning prefix sums, and placing elements right-to-left for stability."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {onLoadPresetInput && (
              <div className="rabit-learn-preset-grid">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    onLoadPresetInput([...COUNTING_SORT_GUIDED_INPUT])
                  }
                >
                  Guided [4, 2, 2, 8, 3, 3, 1]
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadPresetInput([...COUNTING_SORT_NEGATIVE_INPUT])
                  }
                >
                  Signed [-3, 2, -1, 0, -3]
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadPresetInput([...COUNTING_SORT_STABILITY_INPUT])
                  }
                >
                  Stability [2, 1, 2, 1, 2]
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onLoadPresetInput([...COUNTING_SORT_DUPLICATE_INPUT])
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
              Notice that dense range k = max - min + 1 measures the integer
              span rather than distinct key count: [1, 100] has only n = 2
              elements but k = 100 count slots.
            </Text>
          </Stack>
        </CardContent>
      </Card>

      <ResponsiveGrid minimum={260} gap={12}>
        {EXPLANATION_SECTIONS.map((sec) => (
          <Card key={sec.title} variant="raised">
            <CardHeader>
              <Stack gap={8}>
                <Cluster gap={8}>
                  <Badge tone="note">{sec.badge}</Badge>
                </Cluster>
                <Text variant="card" as="h3">
                  {sec.title}
                </Text>
              </Stack>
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
            title="Related documentation & next steps"
            meta="Counting Sort's reusable stable bucket/prefix passes form the core digit subroutine for upcoming Radix Sort."
            helpTitle="Next topics"
            helpDescription="Explore Radix Sort and comparison sorting labs to contrast linear-time distribution passes against O(n log n) comparison bounds."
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
              <Link href="/algorithms/sorting/radix-sort">Radix Sort lab</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/algorithms/sorting/merge-sort">Merge Sort lab</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/algorithms/sorting/heap-sort">Heap Sort lab</Link>
            </Button>
          </Cluster>
        </CardContent>
      </Card>
    </Stack>
  )
}
