"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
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

export function InsertionSortExplanation({
  onLoadGuidedWalkthrough,
  onLoadNearlySortedDemo,
  onLoadStabilityDemo,
}: {
  onLoadGuidedWalkthrough: () => void
  onLoadNearlySortedDemo: () => void
  onLoadStabilityDemo: () => void
}) {
  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Key extraction, empty slot shifting, and sorted-prefix growth"
            as="h2"
            helpTitle="How Insertion Sort works"
            helpDescription="Lift key = a[i], shift larger sorted-prefix items right while scanning backward, then drop key into the vacated slot."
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
              Think of arranging numbered playing cards in your hand. The
              leftmost region starts ordered; on each pass{" "}
              <code>i = 1..n-1</code>, you lift the next card (
              <code>key = a[i]</code>) out of the array, leaving a conceptual
              empty slot behind. Scanning leftward with <code>j = i - 1</code>{" "}
              down to <code>0</code>, any card <code>a[j] &gt; key</code> shifts
              one position right into the empty slot, moving the hole left until
              you discover where <code>key</code> belongs and drop it into{" "}
              <code>a[j + 1]</code>.
            </Text>

            <div className="rabit-learn-preset-grid">
              <Button
                size="sm"
                variant="primary"
                onClick={onLoadGuidedWalkthrough}
              >
                Walkthrough [5, 2, 4, 6, 1, 3]
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={onLoadNearlySortedDemo}
              >
                Nearly sorted [1, 2, 3, 5, 4, 6, 7, 8]
              </Button>
              <Button size="sm" variant="outline" onClick={onLoadStabilityDemo}>
                Stability demo [4, 2, 4, 2]
              </Button>
            </div>
          </Stack>
        </CardContent>
      </Card>

      <ResponsiveGrid minimum={250} gap={12}>
        <Card variant="raised">
          <CardHeader>
            <Text variant="card" as="h3">
              Shifting vs swapping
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
              Instead of swapping <code>key</code> backward step-by-step (3
              writes per swap), holding <code>key</code> in a single temporary
              variable reduces each movement to <strong>1 array write</strong> (
              <code>a[j + 1] = a[j]</code>), followed by 1 final insertion
              write.
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Text variant="card" as="h3">
              Local sorted prefix (not global)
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
              After pass <code>k</code>, <code>a[0..k]</code> is sorted relative
              to itself — unlike Selection Sort, elements inside this prefix are
              not yet guaranteed final because smaller unprocessed values can
              later shift them right.
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Text variant="card" as="h3">
              Why strict &gt; keeps stability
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
              Using <code>a[j] &gt; key</code> stops shifting the moment an
              equal value is encountered, inserting <code>4B</code> immediately
              after <code>4A</code>. Changing <code>&gt;</code> to{" "}
              <code>&gt;=</code> would jump past equal keys and break stability.
            </Text>
          </CardContent>
        </Card>

        <Card variant="raised">
          <CardHeader>
            <Text variant="card" as="h3">
              Adaptiveness &amp; inversions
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
              Every rightward shift resolves exactly one inversion pair{" "}
              <code>(p &lt; q, a[p] &gt; a[q])</code>. Already ordered arrays
              require zero shifts and finish in linear <code>O(n)</code>{" "}
              comparisons.
            </Text>
          </CardContent>
        </Card>
      </ResponsiveGrid>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Common mistakes & related reading"
            helpTitle="Implementation pitfalls"
            helpDescription="Watch out for negative-index boundary guards (j >= 0), preserving final key writes, and exploring sorting fundamentals."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <ul
              style={{
                margin: 0,
                paddingLeft: "1.15rem",
                fontSize: "0.84rem",
                color: "var(--text-secondary)",
                lineHeight: 1.6,
              }}
            >
              <li>
                <strong>Indexing out of bounds:</strong> always guard{" "}
                <code>while (j &gt;= 0 &amp;&amp; a[j] &gt; key)</code> with{" "}
                <code>j &gt;= 0</code> on the left so short-circuit evaluation
                stops cleanly when inserting at index <code>0</code>.
              </li>
              <li>
                <strong>Writing key twice:</strong> under canonical execution,
                even an already ordered key (<code>0</code> shifts) still
                performs the final assignment <code>a[j + 1] = key</code>.
              </li>
              <li>
                <strong>Online insertion:</strong> because future elements are
                never inspected until their turn, Insertion Sort handles
                sequentially arriving items naturally.
              </li>
            </ul>
            <Cluster gap={8}>
              <Button asChild size="sm" variant="outline">
                <Link href="/docs/algorithms/sorting/fundamentals">
                  Sorting fundamentals docs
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
                <Link href="/algorithms/sorting/selection-sort">
                  Compare Selection Sort
                </Link>
              </Button>
            </Cluster>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
