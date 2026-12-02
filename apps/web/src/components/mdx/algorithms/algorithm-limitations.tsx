import { Callout } from "@rabit/ui"
import {
  ALGORITHM_LIMITATIONS_MAP,
  resolveValidatedAlgorithm,
} from "./helpers"

export function AlgorithmLimitations({
  algorithmId,
}: {
  algorithmId: string
}) {
  const def = resolveValidatedAlgorithm({ algorithmId })
  const notes = ALGORITHM_LIMITATIONS_MAP[def.id] ?? def.complexity.assumptions ?? []
  if (!notes.length) return null

  return (
    <Callout
      variant="warning"
      role="note"
      title={`Practical constraints for ${def.name}`}
      style={{ marginBlock: "0.9rem" }}
    >
      <ul style={{ margin: "0.35rem 0 0", paddingLeft: "1.2rem" }}>
        {notes.map((item) => (
          <li key={item} style={{ fontSize: "0.86rem" }}>
            {item}
          </li>
        ))}
      </ul>
    </Callout>
  )
}
