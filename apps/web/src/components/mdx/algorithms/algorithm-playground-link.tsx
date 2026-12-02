import { Button, Card, CardContent, Stack, Text } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { resolveDocPaths, resolveValidatedAlgorithm } from "./helpers"

export function AlgorithmPlaygroundLink({
  algorithmId,
  preset,
  variant,
  label = "Open full Algorithm Lab",
}: {
  algorithmId: string
  preset?: string
  variant?: string
  label?: string
}) {
  const def = resolveValidatedAlgorithm({ algorithmId, preset, variant })
  const paths = resolveDocPaths(def, { preset, variant })

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardContent
        style={{
          padding: "0.9rem 1.05rem",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
        }}
      >
        <Stack gap={4} style={{ flex: "1 1 240px", minWidth: 0 }}>
          <strong style={{ fontSize: "0.95rem", color: "var(--foreground)" }}>
            Explore {def.name} interactively
          </strong>
          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Inspect reversible step checkpoints, custom datasets, 7-language synchronized code, and live comparisons.
          </Text>
        </Stack>
        <div className="rabit-docs-cta-group">
          <Button asChild size="sm" variant="primary">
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
              <span>{label}</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link
              href="/docs/algorithms/sorting/comparison-guide"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                whiteSpace: "nowrap",
                textDecoration: "none",
              }}
            >
              <span>Compare algorithms</span>
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
