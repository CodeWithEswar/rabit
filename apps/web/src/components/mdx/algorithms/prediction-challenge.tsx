"use client"

import {
  generateExecutionTrace,
  type ArrayStorageMode,
  type DeletionOperation,
  type ShrinkPolicy,
  type TraversalDirection,
  type TraversalOperation,
} from "@rabit/algorithm-engine"
import { Button, Card, CardContent, CardHeader, InlineMessage, Input, Stack, Text } from "@rabit/ui"
import { useMemo, useState } from "react"
import { resolveValidatedAlgorithm } from "./helpers"

export function PredictionChallenge({
  algorithmId,
  sampleValues,
  sampleTarget,
  variant,
  direction,
  stride,
  operation,
  capacity,
  insertionIndex,
  insertionValue,
  deletionIndex,
  deletionOccurrence,
  shrinkPolicy,
  storageMode,
  prompt,
  targetMetric = "comparisons",
}: {
  algorithmId: string
  sampleValues?: readonly number[]
  sampleTarget?: number
  variant?: string
  direction?: TraversalDirection
  stride?: number
  operation?: TraversalOperation
  capacity?: number
  insertionIndex?: number
  insertionValue?: number
  deletionIndex?: number
  deletionOccurrence?: "first" | "all"
  shrinkPolicy?: ShrinkPolicy
  storageMode?: ArrayStorageMode
  prompt?: string
  targetMetric?:
    | "comparisons"
    | "swaps"
    | "shifts"
    | "writes"
    | "passes"
    | "probes"
    | "hashEvaluations"
    | "bucketInspections"
    | "reads"
    | "visitedElements"
    | "accumulatorAdditions"
    | "relocationCopies"
    | "allocationCount"
    | "lengthUpdates"
    | "slotClears"
    | "removedElements"
    | "compactionWrites"
}) {
  const def = useMemo(
    () => resolveValidatedAlgorithm({ algorithmId, variant }),
    [algorithmId, variant],
  )
  const values = useMemo(
    () =>
      sampleValues && sampleValues.length > 0
        ? [...sampleValues]
        : sampleValues && sampleValues.length === 0
          ? []
          : [5, 1, 4, 2, 8],
    [sampleValues],
  )
  const expected = useMemo(() => {
    const deletionOp: DeletionOperation =
      sampleTarget !== undefined
        ? {
            kind: "value",
            value: sampleTarget,
            occurrence: deletionOccurrence ?? "first",
          }
        : {
            kind: "index",
            index: deletionIndex ?? Math.floor(Math.max(0, values.length - 1) / 2),
          }

    const input =
      def.id === "array-deletion"
        ? {
            values,
            capacity: capacity ?? Math.max(8, values.length),
            storageMode: storageMode ?? variant ?? "fixed",
            shrinkPolicy: shrinkPolicy ?? "disabled",
            operation: deletionOp,
          }
        : def.id === "array-insertion"
        ? {
            values,
            capacity: capacity ?? Math.max(8, values.length),
            insertionIndex: insertionIndex ?? Math.floor(values.length / 2),
            insertionValue: insertionValue ?? 35,
            storageMode: storageMode ?? variant ?? "fixed",
          }
        : def.id === "array-traversal"
        ? {
            values,
            direction: direction ?? "forward",
            stride: stride ?? 1,
            operation: operation ?? variant ?? "sum",
            ...(sampleTarget !== undefined ? { target: sampleTarget } : {}),
          }
        : sampleTarget !== undefined
          ? { values, target: sampleTarget, ...(variant ? { mode: variant } : {}) }
          : { values }
    const out = generateExecutionTrace(def, input, variant ? { variant } : undefined)
    if (!out.ok) {
      throw new Error(`PredictionChallenge trace failed for "${def.id}": ${out.message}`)
    }
    return out.trace.finalMetrics[targetMetric]
  }, [
    capacity,
    def,
    deletionIndex,
    deletionOccurrence,
    direction,
    insertionIndex,
    insertionValue,
    operation,
    sampleTarget,
    shrinkPolicy,
    storageMode,
    stride,
    targetMetric,
    values,
    variant,
  ])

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
