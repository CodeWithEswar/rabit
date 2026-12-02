import { toAlgorithmDocumentationMapping } from "@rabit/algorithm-engine"
import {
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  ResponsiveGrid,
  Stack,
  Text,
} from "@rabit/ui"
import { resolveValidatedAlgorithm } from "./helpers"

export function ComplexityCard({
  algorithmId,
}: {
  algorithmId: string
}) {
  const def = resolveValidatedAlgorithm({ algorithmId })
  const c = def.complexity
  const meta = toAlgorithmDocumentationMapping(def)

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
          <strong style={{ fontSize: "1rem" }}>
            {def.name} — Verified Complexity Profile
          </strong>
          <Text
            variant="caption"
            as="span"
            style={{ color: meta.stable ? "var(--success)" : "var(--warning)", fontWeight: 600 }}
          >
            {meta.stable ? "Stable" : "Unstable"}
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={170} gap={12}>
            <InsetPanel>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Best-case time
              </Text>
              <div style={{ fontWeight: 700, marginTop: "0.2rem" }}>{c.bestTime ?? "—"}</div>
            </InsetPanel>
            <InsetPanel>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Average / expected time
              </Text>
              <div style={{ fontWeight: 700, marginTop: "0.2rem" }}>{c.averageTime ?? "—"}</div>
            </InsetPanel>
            <InsetPanel>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Worst-case time
              </Text>
              <div style={{ fontWeight: 700, marginTop: "0.2rem" }}>{c.worstTime ?? "—"}</div>
            </InsetPanel>
            <InsetPanel>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                Auxiliary space
              </Text>
              <div style={{ fontWeight: 700, marginTop: "0.2rem" }}>{c.auxiliarySpace ?? "—"}</div>
            </InsetPanel>
          </ResponsiveGrid>

          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {meta.inPlace ? "In-place kernel" : "Auxiliary allocation"} ·{" "}
            {meta.adaptive ? "Adaptive" : "Non-adaptive"} ·{" "}
            {meta.recursive ? "Recursive" : "Iterative"} ·{" "}
            {meta.comparisonBased ? "Comparison model" : "Non-comparison"}
          </Text>

          {c.assumptions && c.assumptions.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--text-secondary)" }}>
              {c.assumptions.map((note) => (
                <li key={note} style={{ fontSize: "0.84rem" }}>
                  {note}
                </li>
              ))}
            </ul>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
