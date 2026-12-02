"use client"

import { Button, InsetPanel, Stack, Text } from "@rabit/ui"

interface FibonacciSearchExplanationProps {
  onSelectScenario: (
    values: number[],
    target: number,
    mode: "any-match" | "first-occurrence",
  ) => void
}

const SCENARIOS = [
  {
    id: "ascending",
    label: "Fixture A · [10..100], target 70",
    detail:
      "Covering window 13 -> (5, 8, 13), probes [4, 7, 5, 6] locating index 6 in 4 reads and 6 comparisons.",
    values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
    target: 70,
    mode: "any-match" as const,
  },
  {
    id: "final-cand",
    label: "Fixture C · Final candidate [10, 20], target 20",
    detail:
      "Main loop probes index 0 (10 < 20), shifts offset = 0, then final check tests offset + 1 = 1.",
    values: [10, 20],
    target: 20,
    mode: "any-match" as const,
  },
  {
    id: "first-occ",
    label: "Fixture D · First-occurrence [1,2,4,4,4,4,7,9]",
    detail:
      "Records provisional match at probe and reduces leftward (offset unchanged) to confirm earliest index 2.",
    values: [1, 2, 4, 4, 4, 4, 7, 9],
    target: 4,
    mode: "first-occurrence" as const,
  },
  {
    id: "clamped",
    label: "Fixture J · Clamped probe [10..60], target 100",
    detail:
      "offset + F(m-2) exceeds n - 1 = 5; safe min(raw, n - 1) clamping prevents out-of-bounds access.",
    values: [10, 20, 30, 40, 50, 60],
    target: 100,
    mode: "any-match" as const,
  },
] as const

export function FibonacciSearchExplanation({
  onSelectScenario,
}: FibonacciSearchExplanationProps) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <Text variant="body" style={{ fontWeight: 600 }}>
            How Fibonacci Search partitions sorted arrays
          </Text>
          <Text variant="small" style={{ color: "var(--text-secondary)" }}>
            Instead of halving indices with division like Binary Search,
            Fibonacci Search finds the smallest Fibonacci number F(m) ≥ n and
            probes at min(offset + F(m−2), n − 1). Smaller probes exclude
            prefixes via offset = i and shift (F(m−2), F(m−1), F(m)) → (F(m−3),
            F(m−2), F(m−1)). Larger probes (or duplicate first-occurrence
            matches) reduce leftward without advancing offset.
          </Text>
        </Stack>
      </InsetPanel>

      <InsetPanel>
        <Stack gap={8}>
          <Text variant="caption" style={{ fontWeight: 600 }}>
            Interactive walkthrough scenarios
          </Text>
          <div className="rabit-algo-preset-pills">
            {SCENARIOS.map((sc) => (
              <Button
                key={sc.id}
                size="sm"
                variant="outline"
                onClick={() =>
                  onSelectScenario([...sc.values], sc.target, sc.mode)
                }
              >
                {sc.label}
              </Button>
            ))}
          </div>
          {SCENARIOS.map((sc) => (
            <div key={`desc-${sc.id}`} style={{ fontSize: "0.78rem" }}>
              <strong>{sc.label}:</strong>{" "}
              <span style={{ color: "var(--text-secondary)" }}>
                {sc.detail}
              </span>
            </div>
          ))}
        </Stack>
      </InsetPanel>
    </Stack>
  )
}
