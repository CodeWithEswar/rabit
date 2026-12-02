import { toAlgorithmDocumentationMapping } from "@rabit/algorithm-engine"
import { Badge, Card, CardContent, ResponsiveGrid, Stack, Text } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import {
  resolveDocPaths,
  resolveValidatedAlgorithm,
  SORTING_RELATED_MAP,
} from "./helpers"

export function RelatedAlgorithms({
  algorithmId,
  relatedIds,
}: {
  algorithmId: string
  relatedIds?: readonly string[]
}) {
  const def = resolveValidatedAlgorithm({ algorithmId })
  const targets = (relatedIds ?? SORTING_RELATED_MAP[def.id] ?? []).map((id) =>
    resolveValidatedAlgorithm({ algorithmId: id }),
  )
  if (!targets.length) return null

  return (
    <div style={{ marginBlock: "1rem" }}>
      <ResponsiveGrid minimum={220} gap={12}>
        {targets.map((target) => {
          const meta = toAlgorithmDocumentationMapping(target)
          const paths = resolveDocPaths(target)
          return (
            <Card key={target.id} variant="framed">
              <CardContent
                style={{
                  padding: "0.85rem 1rem",
                  flex: "1 1 auto",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <Stack gap={8} style={{ flex: "1 1 auto" }}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.45rem",
                    }}
                  >
                    <strong style={{ fontSize: "0.95rem" }}>{target.name}</strong>
                    <Badge
                      tone={
                        target.category === "searching"
                          ? "information"
                          : target.complexity.stable
                            ? "success"
                            : "warning"
                      }
                      style={{ flexShrink: 0, whiteSpace: "nowrap" }}
                    >
                      {target.category === "searching"
                        ? target.difficulty
                        : target.complexity.stable
                          ? "Stable"
                          : "Unstable"}
                    </Badge>
                  </div>
                  <Text
                    variant="caption"
                    as="p"
                    style={{ margin: 0, color: "var(--text-secondary)" }}
                  >
                    {meta.strategy} · Avg {target.complexity.averageTime ?? "—"} · Aux{" "}
                    {target.complexity.auxiliarySpace ?? "O(1)"}
                  </Text>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      flexWrap: "wrap",
                      fontSize: "0.8rem",
                      marginTop: "auto",
                      paddingTop: "0.2rem",
                    }}
                  >
                    <Link
                      href={paths.documentationPath}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.28rem",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <span>Read guide</span>
                      <Icon name="arrow" size={12} />
                    </Link>
                    <Link
                      href={paths.visualizationPath}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        whiteSpace: "nowrap",
                      }}
                    >
                      Open Lab
                    </Link>
                  </div>
                </Stack>
              </CardContent>
            </Card>
          )
        })}
      </ResponsiveGrid>
    </div>
  )
}
