"use client"

import { generateExecutionTrace } from "@rabit/algorithm-engine"
import { Button, Card, CardContent, CardHeader, InsetPanel, Stack, Text } from "@rabit/ui"
import { useMemo, useState } from "react"
import { resolveValidatedAlgorithm } from "./helpers"

const DEFAULT_DUPLICATE_INPUTS: Readonly<Record<string, readonly number[]>> = {
  "bubble-sort": [4, 2, 4, 2],
  "cocktail-shaker-sort": [4, 2, 4, 2],
  "insertion-sort": [4, 2, 4, 2],
  "merge-sort": [4, 2, 4, 2],
  "counting-sort": [4, 2, 4, 2],
  "radix-sort": [24, 14, 24, 14],
  "bucket-sort": [42, 22, 42, 22],
  "selection-sort": [2, 2, 1],
  "quick-sort": [2, 2, 1],
  "heap-sort": [2, 2, 1],
  "shell-sort": [2, 2, 1, 2],
  "comb-sort": [2, 2, 1],
}

export function StabilityDemo({
  algorithmId,
}: {
  algorithmId: string
}) {
  const def = useMemo(
    () => resolveValidatedAlgorithm({ algorithmId }),
    [algorithmId],
  )
  const initialValues = useMemo(
    () => [...(DEFAULT_DUPLICATE_INPUTS[def.id] ?? [4, 2, 4, 2])],
    [def.id],
  )
  const [showBefore, setShowBefore] = useState(false)

  const analysis = useMemo(() => {
    const out = generateExecutionTrace(def, {
      ...(typeof def.defaultInput === "object" && def.defaultInput !== null
        ? (def.defaultInput as Record<string, unknown>)
        : {}),
      values: initialValues,
    })
    if (!out.ok) {
      throw new Error(
        `Failed to run stability demo for "${def.id}": ${out.message}`,
      )
    }

    const beforeTagByValue = new Map<number, string[]>()
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    const initialTagged = out.trace.initialState.items.map((item) => {
      const seen = beforeTagByValue.get(item.value) ?? []
      const label = `${item.value}${letters[seen.length] ?? String(seen.length + 1)}`
      beforeTagByValue.set(item.value, [...seen, item.id])
      return { id: item.id, value: item.value, label, initialIndex: item.initialIndex }
    })

    const labelById = new Map(initialTagged.map((x) => [x.id, x]))
    const finalTagged = out.trace.finalState.items.map((item) => ({
      ...(labelById.get(item.id) ?? {
        id: item.id,
        value: item.value,
        label: String(item.value),
        initialIndex: item.initialIndex,
      }),
    }))

    // Detect inverted equal-value identity pairs cleanly
    let inversionDetected = false
    for (let i = 0; i < finalTagged.length; i++) {
      for (let j = i + 1; j < finalTagged.length; j++) {
        if (
          finalTagged[i]!.value === finalTagged[j]!.value &&
          finalTagged[i]!.initialIndex > finalTagged[j]!.initialIndex
        ) {
          inversionDetected = true
        }
      }
    }

    return { initialTagged, finalTagged, inversionDetected }
  }, [def, initialValues])

  const shownItems = showBefore ? analysis.initialTagged : analysis.finalTagged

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
            {def.name} — Canonical Duplicate-Key Stability Proof / Counterexample
          </strong>
          <Text
            variant="caption"
            as="span"
            style={{ color: def.complexity.stable ? "var(--success)" : "var(--warning)", fontWeight: 600 }}
          >
            {def.complexity.stable ? "Preserves tie order" : "Equal keys invert"}
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-docs-two-col">
            <Button
              type="button"
              size="sm"
              variant={showBefore ? "primary" : "outline"}
              onClick={() => setShowBefore(true)}
            >
              Initial tagged input
            </Button>
            <Button
              type="button"
              size="sm"
              variant={!showBefore ? "primary" : "outline"}
              onClick={() => setShowBefore(false)}
            >
              Final sorted output
            </Button>
          </div>

          <InsetPanel>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 92px), 1fr))",
                gap: "0.55rem",
                width: "100%",
              }}
            >
              {shownItems.map((entry, idx) => (
                <div
                  key={entry.id}
                  style={{
                    padding: "0.45rem 0.7rem",
                    borderRadius: 8,
                    border: "1px solid var(--border-strong)",
                    background: "var(--surface)",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "0.95rem", fontWeight: 700 }}>{entry.label}</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>
                    pos {idx} (orig #{entry.initialIndex})
                  </div>
                </div>
              ))}
            </div>
          </InsetPanel>

          <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {analysis.inversionDetected
              ? `Executing canonical ${def.name} on [${initialValues.join(", ")}] inverted at least one equal-value identity pair (original relative order broken).`
              : `Executing canonical ${def.name} on [${initialValues.join(", ")}] preserved original index order across all duplicate keys.`}
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
