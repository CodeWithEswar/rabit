"use client"

import { Button, Card, CardContent, CardHeader, InlineMessage, Input, Stack, Text } from "@rabit/ui"
import { useState, type ReactNode } from "react"

export function AlgorithmKnowledgeCheck({
  question,
  kind = "single",
  choices = [],
  answer,
  answers,
  numericAnswer,
  explanation,
}: {
  question: string
  kind?: "single" | "multi" | "numeric"
  choices?: readonly string[]
  answer?: number
  answers?: readonly number[]
  numericAnswer?: number
  explanation?: ReactNode
}) {
  const [singlePick, setSinglePick] = useState<number | null>(null)
  const [multiPicks, setMultiPicks] = useState<number[]>([])
  const [numericDraft, setNumericDraft] = useState("")
  const [checked, setChecked] = useState(false)

  const toggleMulti = (idx: number) => {
    setChecked(false)
    setMultiPicks((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx].sort(),
    )
  }

  const isCorrect = (() => {
    if (kind === "numeric") {
      return Number(numericDraft.trim()) === numericAnswer
    }
    if (kind === "multi") {
      const expected = [...(answers ?? [])].sort()
      return (
        expected.length === multiPicks.length &&
        expected.every((val, idx) => val === multiPicks[idx])
      )
    }
    return singlePick === answer
  })()

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "0.45rem" }}>
          <strong style={{ fontSize: "0.95rem" }}>Knowledge Check</strong>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            {kind === "numeric" ? "Numeric" : kind === "multi" ? "Multi-select" : "Multiple choice"}
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <Text variant="small" as="p" style={{ margin: 0 }}>
            {question}
          </Text>

          {kind === "numeric" ? (
            <Input
              aria-label={question}
              placeholder="Numeric answer"
              value={numericDraft}
              onChange={(e) => {
                setNumericDraft(e.target.value)
                setChecked(false)
              }}
              style={{ width: "100%" }}
            />
          ) : (
            <Stack gap={8}>
              {choices.map((label, idx) => {
                const selected =
                  kind === "multi" ? multiPicks.includes(idx) : singlePick === idx
                return (
                  <Button
                    key={`${idx}-${label}`}
                    type="button"
                    size="sm"
                    variant={selected ? "primary" : "outline"}
                    onClick={() => {
                      if (kind === "multi") toggleMulti(idx)
                      else {
                        setSinglePick(idx)
                        setChecked(false)
                      }
                    }}
                    style={{ width: "100%", justifyContent: "flex-start", textAlign: "left", height: "auto", paddingBlock: "0.45rem", whiteSpace: "normal" }}
                  >
                    {label}
                  </Button>
                )
              })}
            </Stack>
          )}

          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={
              kind === "numeric"
                ? !numericDraft.trim()
                : kind === "multi"
                  ? multiPicks.length === 0
                  : singlePick === null
            }
            onClick={() => setChecked(true)}
            style={{ width: "100%" }}
          >
            Check answer
          </Button>

          {checked && (
            <InlineMessage variant={isCorrect ? "success" : "warning"}>
              {isCorrect
                ? (explanation ?? "Correct answer.")
                : `Review the analysis above and try again.${explanation ? ` Hint: ${explanation}` : ""}`}
            </InlineMessage>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
