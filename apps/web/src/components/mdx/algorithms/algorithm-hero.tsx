import { toAlgorithmDocumentationMapping } from "@rabit/algorithm-engine"
import { Badge, Button, Card, CardContent, Cluster, Stack, Text } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { resolveDocPaths, resolveValidatedAlgorithm } from "./helpers"

export function AlgorithmHero({
  algorithmId,
  readingTimeMinutes,
  preset,
}: {
  algorithmId: string
  readingTimeMinutes?: number
  preset?: string
}) {
  const def = resolveValidatedAlgorithm({ algorithmId, preset })
  const meta = toAlgorithmDocumentationMapping(def)
  const paths = resolveDocPaths(def, { preset })

  const difficultyLabel =
    def.difficulty.charAt(0).toUpperCase() + def.difficulty.slice(1)

  return (
    <Card
      variant="framed"
      style={{ marginBlock: "1rem" }}
      aria-label={`${def.name} overview card`}
    >
      <CardContent style={{ padding: "1rem 1.15rem" }}>
        <Stack gap={12}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "0.75rem",
            }}
          >
            <Stack gap={4} style={{ flex: "1 1 260px", minWidth: 0 }}>
              <span
                style={{
                  fontSize: "0.72rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--text-secondary)",
                  fontWeight: 600,
                }}
              >
                {def.category} · {meta.strategy}
              </span>
              <strong style={{ fontSize: "1.12rem", color: "var(--foreground)" }}>
                {def.name}
              </strong>
              <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                {def.description}
              </Text>
            </Stack>

            <div className="rabit-docs-cta-single">
              <Button asChild size="sm" variant="primary" style={{ whiteSpace: "nowrap" }}>
                <Link
                  href={paths.visualizationPath}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.4rem",
                    whiteSpace: "nowrap",
                    textDecoration: "none",
                  }}
                >
                  <Icon name="play" size={16} />
                  <span>Open Algorithm Lab</span>
                </Link>
              </Button>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.55rem",
              paddingTop: "0.2rem",
              borderTop: "1px solid var(--border)",
            }}
          >
            <Cluster gap={8} style={{ flexWrap: "wrap" }}>
              <Badge>{difficultyLabel}</Badge>
              <Badge
                tone={
                  def.category === "searching" || def.category === "arrays"
                    ? "information"
                    : meta.stable
                      ? "success"
                      : "warning"
                }
              >
                {def.id === "dutch-national-flag"
                  ? "Three-Way In-Place Partitioning · Loop Invariants · Quick Sort"
                  : def.id === "kadane"
                  ? "Dynamic Programming · Prefix Elimination · Circular"
                  : def.id === "sliding-window"
                  ? "Fixed · Variable · Frequency Maps · Monotonic Deque"
                  : def.id === "two-pointers"
                  ? "Opposite Direction · Same Direction · Fast & Slow"
                  : def.id === "difference-array"
                  ? "Discrete Differences · Θ(1) Boundary Updates & 2D Rectangles"
                  : def.id === "suffix-sum"
                  ? "Reverse Sweep · Equilibrium, Partitions & Product Except Self"
                  : def.id === "prefix-sum"
                  ? "Preprocessing · Θ(1) Range Queries & 2D Prefix"
                  : def.id === "array-rotation"
                  ? "Cyclic shift · In-place & Aux buffer"
                  : def.id === "array-reversal"
                  ? "Two pointers · In-place & Out-of-place"
                  : def.id === "array-deletion"
                  ? "Capacity-aware · Shift & Compaction"
                  : def.id === "array-insertion"
                  ? "Capacity-aware · Copy-shift"
                  : def.id === "array-traversal"
                    ? "Read-only · Sequential / Strided"
                  : def.id === "hash-based-search"
                    ? "Unsorted · Direct bucket hashing"
                    : def.id === "jump-search"
                      ? "Sorted · Block search"
                      : def.id === "binary-search"
                        ? "Sorted · Divide & conquer"
                        : def.category === "searching"
                          ? `Sorted · ${meta.strategy}`
                          : meta.stable
                            ? "Stable"
                            : "Unstable"}
              </Badge>
            </Cluster>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              {meta.inPlace ? "In-place" : def.id === "hash-based-search" ? "Hash table" : "Aux buffer"} ·{" "}
              {def.id === "dutch-national-flag"
                ? "Three-pointer [low, mid, high] partitioning, self-swap skips, signed pivots & 3-way Quick Sort"
                : def.id === "kadane"
                ? "Maximum/minimum subarray, Θ(n) DP table, Θ(1) scalar optimization & circular T - m"
                : def.id === "sliding-window"
                ? "Rolling sums, Unicode substring windows, pattern coverage & circular deque"
                : def.id === "two-pointers"
                ? "Sorted pair/3Sum search, compaction, rainwater & Floyd cycle detection"
                : def.id === "difference-array"
                ? "Boundary cancellation, deferred prefix reconstruction, coverage & 4-corner matrices"
                : def.id === "suffix-sum"
                ? "Padded/inclusive/exclusive suffix, O(1) queries & bidirectional apps"
                : def.id === "prefix-sum"
                ? "Inclusive/exclusive build, O(1) queries & hash-map subarrays"
                : def.id === "array-rotation"
                ? "Reversal, GCD juggling & modular mapping"
                : def.id === "array-reversal"
                ? "Bidirectional swaps & recursion"
                : def.id === "array-deletion"
                ? "Left shift, R/W compaction & shrink"
                : def.id === "array-insertion"
                ? "Copy-shift insertion"
                : def.id === "array-traversal"
                  ? "Non-mutating traversal"
                : def.id === "jump-search"
                  ? "Block jumps + linear scan"
                  : def.id === "binary-search"
                    ? "Interval halving"
                    : def.category === "searching"
                      ? meta.strategy
                      : meta.comparisonBased
                        ? "Comparison"
                        : "Non-comparison"}{" "}
              · Best {def.complexity.bestTime ?? "—"} · Worst{" "}
              {def.complexity.worstTime ?? "—"} · Aux{" "}
              {def.complexity.auxiliarySpace ?? "O(1)"}
              {readingTimeMinutes !== undefined ? ` · ${readingTimeMinutes} min read` : ""}
            </Text>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
