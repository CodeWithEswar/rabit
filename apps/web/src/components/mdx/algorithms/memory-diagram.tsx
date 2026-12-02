import { Card, CardContent, CardHeader, InsetPanel, ResponsiveGrid, Stack, Text } from "@rabit/ui"
import { resolveValidatedAlgorithm } from "./helpers"

export interface MemorySlotGroup {
  name: string
  role: string
  values: readonly (string | number)[]
  note?: string
}

export function MemoryDiagram({
  algorithmId,
  blocks,
}: {
  algorithmId: string
  blocks: readonly MemorySlotGroup[]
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
            {def.name} — Logical Storage Architecture
          </strong>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Kernel aux: {def.complexity.auxiliarySpace}
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={220} gap={12}>
            {blocks.map((block) => (
              <InsetPanel key={block.name}>
                <Stack gap={8}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      gap: "0.4rem",
                      alignItems: "center",
                    }}
                  >
                    <strong style={{ fontSize: "0.86rem" }}>{block.name}</strong>
                    <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                      {block.role}
                    </Text>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {block.values.map((val, idx) => (
                      <code
                        key={`${block.name}-${idx}`}
                        style={{
                          padding: "0.18rem 0.45rem",
                          borderRadius: 6,
                          border: "1px solid var(--border)",
                          background: "var(--surface)",
                          fontSize: "0.8rem",
                        }}
                      >
                        {String(val)}
                      </code>
                    ))}
                  </div>
                  {block.note && (
                    <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                      {block.note}
                    </Text>
                  )}
                </Stack>
              </InsetPanel>
            ))}
          </ResponsiveGrid>
          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Note: Textbook auxiliary space counts algorithm storage above (excluding Rabit’s initial safe working copy and visualization event log).
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
