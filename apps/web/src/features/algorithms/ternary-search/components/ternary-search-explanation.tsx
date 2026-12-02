"use client"

import { Button, InsetPanel, Stack, Text } from "@rabit/ui"

interface TernarySearchExplanationProps {
  onSelectScenario: (
    values: number[],
    target: number,
    mode: "any-match" | "first-occurrence",
  ) => void
}

const SCENARIOS = [
  {
    id: "right",
    label: "Fixture A · Right partition [10..100], target 80",
    detail:
      "Divides [0, 9] into M1=3 (40) & M2=6 (70), selects right [7, 9], then matches M1=7 in 2 iterations, 3 reads, 5 comparisons.",
    values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
    target: 80,
    mode: "any-match" as const,
  },
  {
    id: "middle",
    label: "Fixture D · Middle partition [10..100], target 50",
    detail:
      "Excludes both outer halves plus M1 & M2, isolating [4, 5] -> M1=4 matches in 3 reads, 5 comparisons.",
    values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
    target: 50,
    mode: "any-match" as const,
  },
  {
    id: "first-occ",
    label: "Fixture F · First-occurrence [1,2,4,4,4,4,7,9]",
    detail:
      "Records provisional match at M1/M2 and continues searching strictly before it without linear scanning -> index 2.",
    values: [1, 2, 4, 4, 4, 4, 7, 9],
    target: 4,
    mode: "first-occurrence" as const,
  },
  {
    id: "singleton",
    label: "Fixture I · Coinciding miss [42], target 50",
    detail:
      "When M1 === M2 === 0 fails equality, terminates cleanly after 1 read and 1 comparison without duplicate reads.",
    values: [42],
    target: 50,
    mode: "any-match" as const,
  },
] as const

export function TernarySearchExplanation({
  onSelectScenario,
}: TernarySearchExplanationProps) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <Text variant="body" style={{ fontWeight: 600 }}>
            Exact-value three-way partitioning
          </Text>
          <Text variant="small" style={{ color: "var(--text-secondary)" }}>
            Over an ascending sorted array, iterative Ternary Search splits
            [low, high] using third = floor((high − low) / 3) into M1 = low +
            third and M2 = high − third. If target differs from both midpoints,
            at most one third of candidates survives (up to 4 value comparisons
            per iteration). Note: this exact-value algorithm differs from
            unimodal extremum optimization.
          </Text>
        </Stack>
      </InsetPanel>

      <Stack gap={8}>
        {SCENARIOS.map((s) => (
          <InsetPanel key={s.id}>
            <Stack gap={8}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                }}
              >
                <strong style={{ fontSize: "0.85rem" }}>{s.label}</strong>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onSelectScenario([...s.values], s.target, s.mode)
                  }
                >
                  Load trace
                </Button>
              </div>
              <Text
                variant="caption"
                style={{ color: "var(--text-secondary)" }}
              >
                {s.detail}
              </Text>
            </Stack>
          </InsetPanel>
        ))}
      </Stack>
    </Stack>
  )
}
