"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  RADIX_SORT_ALL_ZEROS_INPUT,
  RADIX_SORT_BINARY_INPUT,
  RADIX_SORT_DEFAULT_INPUT,
  RADIX_SORT_HEX_INPUT,
  RADIX_SORT_MIXED_DIGITS_INPUT,
  RADIX_SORT_POWER_INPUT,
  type InputPresetId,
} from "@rabit/algorithm-engine"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  ResponsiveGrid,
  Stack,
  Text,
} from "@rabit/ui"

export function RadixSortExplanation({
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
            title="Digit-by-digit positional sorting without comparing elements"
            as="h2"
            helpTitle="How LSD Radix Sort works"
            helpDescription="Process one positional digit column at a time from units (exp = 1) upward, relying on stable Counting Sort passes so earlier column ordering survives."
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
              Least Significant Digit (LSD) Radix Sort scans the maximum integer
              first to find how many positional columns{" "}
              <code>d = {"⌊log_b(max)⌋"} + 1</code> exist in base <code>b</code>
              . Instead of comparing whole numbers against one another, it runs
              one stable Counting Sort pass per column from units (
              <code>exp = 1</code>) up to the most significant digit (
              <code>exp = b^(d-1)</code>).
            </Text>

            <ResponsiveGrid minimum={220} gap={12}>
              <Card variant="raised">
                <CardHeader>
                  <Text variant="card" as="h3">
                    1. Why Stability Is Mandatory
                  </Text>
                </CardHeader>
                <CardContent>
                  <Text
                    variant="small"
                    as="p"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    Sorting the tens column preserves the ordering already built
                    on the units column whenever two keys share the same tens
                    digit (for instance <code>170</code> vs <code>75</code> vs{" "}
                    <code>90</code>).
                  </Text>
                </CardContent>
              </Card>
              <Card variant="raised">
                <CardHeader>
                  <Text variant="card" as="h3">
                    2. Reuse Counting Sort (0..b-1)
                  </Text>
                </CardHeader>
                <CardContent>
                  <Text
                    variant="small"
                    as="p"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    Each pass only needs a fixed <code>count[0..b-1]</code>{" "}
                    buffer of size <code>b</code> instead of Counting
                    Sort&apos;s huge <code>max - min + 1</code> allocation.
                  </Text>
                </CardContent>
              </Card>
              <Card variant="raised">
                <CardHeader>
                  <Text variant="card" as="h3">
                    3. O(1) Reference Buffer Swaps
                  </Text>
                </CardHeader>
                <CardContent>
                  <Text
                    variant="small"
                    as="p"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    After placing every item right-to-left into{" "}
                    <code>output</code>, working and output references swap in{" "}
                    <code>O(1)</code> so the next pass reads cleanly without
                    extra copies.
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
            <AlgorithmCardHeader
              title="Guided Scenarios & Edge Cases"
              helpTitle="Radix Sort test presets"
              helpDescription="Switch between base-10, binary, hexadecimal, mixed-width, and power-of-base presets to watch multi-pass digit stability."
            />
          </CardHeader>
          <CardContent>
            <div className="rabit-learn-preset-grid">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "classic-radix",
                    [...RADIX_SORT_DEFAULT_INPUT],
                    "base-10",
                  )
                }
              >
                Classic CLRS [170, 45, 75, 90, 802, 24, 2, 66]
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "mixed-digits",
                    [...RADIX_SORT_MIXED_DIGITS_INPUT],
                    "base-10",
                  )
                }
              >
                Mixed digit widths
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "power-of-base",
                    [...RADIX_SORT_POWER_INPUT],
                    "base-10",
                  )
                }
              >
                Powers of base
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "binary-demo",
                    [...RADIX_SORT_BINARY_INPUT],
                    "base-2",
                  )
                }
              >
                Binary bit-width (Base 2)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "hex-demo",
                    [...RADIX_SORT_HEX_INPUT],
                    "base-16",
                  )
                }
              >
                Hex nibbles (Base 16)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario(
                    "all-zeros",
                    [...RADIX_SORT_ALL_ZEROS_INPUT],
                    "base-10",
                  )
                }
              >
                All zeros (d = 0)
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </Stack>
  )
}
