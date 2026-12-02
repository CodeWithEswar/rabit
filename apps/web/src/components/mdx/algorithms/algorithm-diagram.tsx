import { Card, CardContent, CardHeader, Stack, Text } from "@rabit/ui"
import { resolveValidatedAlgorithm } from "./helpers"

export function AlgorithmDiagram({
  algorithmId,
  title,
  stages,
}: {
  algorithmId: string
  title?: string
  stages: readonly { label: string; detail: string }[]
}) {
  const def = resolveValidatedAlgorithm({ algorithmId })

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.98rem" }}>
            {title ?? `${def.name} Execution Pipeline`}
          </strong>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            {def.complexity.strategy ?? def.category}
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
            gap: "0.65rem",
          }}
        >
          {stages.map((stage, index) => (
            <div
              key={stage.label}
              style={{
                padding: "0.75rem",
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: "var(--surface)",
              }}
            >
              <Stack gap={4}>
                <Text variant="caption" as="span" style={{ color: "var(--text-secondary)", fontWeight: 600 }}>
                  Phase {index + 1}
                </Text>
                <strong style={{ fontSize: "0.88rem" }}>{stage.label}</strong>
                <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {stage.detail}
                </Text>
              </Stack>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
