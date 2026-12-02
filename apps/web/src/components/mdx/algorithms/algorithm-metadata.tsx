import { toAlgorithmDocumentationMapping } from "@rabit/algorithm-engine"
import { Badge, Text } from "@rabit/ui"
import { resolveValidatedAlgorithm } from "./helpers"

export function AlgorithmMetadata({ algorithmId }: { algorithmId: string }) {
  const def = resolveValidatedAlgorithm({ algorithmId })
  const meta = toAlgorithmDocumentationMapping(def)
  const difficultyLabel =
    def.difficulty.charAt(0).toUpperCase() + def.difficulty.slice(1)

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0.5rem",
        marginBlock: "0.75rem",
      }}
    >
      <Badge tone={meta.stable ? "success" : "warning"}>
        {meta.stable ? "Stable" : "Unstable"}
      </Badge>
      <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
        {def.category} · {difficultyLabel} · {meta.strategy} ·{" "}
        {meta.comparisonBased ? "Comparison-based" : "Distribution / Positional"} ·{" "}
        {meta.adaptive ? "Adaptive" : "Non-adaptive"}
      </Text>
    </div>
  )
}
