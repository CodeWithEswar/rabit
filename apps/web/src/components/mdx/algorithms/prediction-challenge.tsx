"use client"

import { generateExecutionTrace } from "@rabit/algorithm-engine"
import { Button, Card, CardContent, CardHeader, InlineMessage, Input, Stack, Text } from "@rabit/ui"
import { useMemo, useState } from "react"
import { resolveValidatedAlgorithm } from "./helpers"

export function PredictionChallenge({
  algorithmId,
  sampleValues,
  prompt,
  targetMetric = "comparisons",
}: {
  algorithmId: string
  sampleValues?: readonly number[]
  prompt?: string
  targetMetric?: "comparisons" | "swaps" | "shifts" | "writes" | "passes"
}) {
  const def = useMemo(
    () => resolveValidatedAlgorithm({ algorithmId }),
    [algorithmId],
  )
  const values = useMemo(
    () =>
      sampleValues && sampleValues.length > 0
        ? [...sampleValues]
        : [5, 1, 4, 2, 8],
    [sampleValues],
  )
  const expected = useMemo(() => {
    const out = generateExecutionTrace(def, { values })
    if (!out.ok) {
      throw new Error(`PredictionChallenge trace failed for "${def.id}": ${out.message}`)
    }
    return out.trace.finalMetrics[targetMetric]
  }, [def, targetMetric, values])

  const [guess, setGuess] = useState("")
  const [status, setStatus] = useState<"idle" | "correct" | "incorrect">("idle")

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.95rem" }}>
            {def.name} — Execution Metric Prediction
          </strong>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Target: {targetMetric}
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {prompt ??
              `Predict the exact canonical number of ${targetMetric} executed by ${def.name} on [${values.join(", ")}]:`}
          </Text>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", width: "100%" }}>
            <Input
              aria-label={`${def.name} ${targetMetric} prediction`}
              placeholder={`Enter ${targetMetric} count`}
              value={guess}
              onChange={(e) => {
                setGuess(e.target.value)
                setStatus("idle")
              }}
              style={{ flex: "1 1 180px", minWidth: 0 }}
            />
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={!guess.trim()}
              onClick={() =>
                setStatus(Number(guess.trim()) === expected ? "correct" : "incorrect")
              }
              style={{ flex: "1 1 140px" }}
            >
              Verify prediction
            </Button>
          </div>
          {status !== "idle" && (
            <InlineMessage variant={status === "correct" ? "success" : "warning"}>
              {status === "correct"
                ? `Exact match — canonical ${def.name} executes ${expected} ${targetMetric} on [${values.join(", ")}].`
                : `Not yet — run [${values.join(", ")}] through the embed or check pass-by-pass operations (expected ${expected}).`}
            </InlineMessage>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
