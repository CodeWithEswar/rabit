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
                {def.id === "array-deletion"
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
              {def.id === "array-deletion"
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
