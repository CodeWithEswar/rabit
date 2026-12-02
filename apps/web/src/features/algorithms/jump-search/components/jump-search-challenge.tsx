"use client"

import { JUMP_SEARCH_PRACTICE_QUESTIONS } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  Stack,
  Text,
} from "@rabit/ui"
import { useState } from "react"

export function JumpSearchChallenge({
  onComplete,
}: {
  onComplete?: (score: number, total: number) => void
}) {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [submitted, setSubmitted] = useState(false)

  const total = JUMP_SEARCH_PRACTICE_QUESTIONS.length
  const answeredCount = Object.keys(selected).length
  const score = JUMP_SEARCH_PRACTICE_QUESTIONS.filter(
    (q) => selected[q.id] === q.correctIndex,
  ).length

  const handleSubmit = () => {
    setSubmitted(true)
    if (score === total) {
      onComplete?.(score, total)
    }
  }

  return (
    <Card variant="framed" data-testid="jump-search-challenge">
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
          <strong>Jump Search Prediction Challenges</strong>
          <Badge tone={submitted && score === total ? "success" : "information"}>
            {submitted ? `${score} / ${total} verified` : `${answeredCount} / ${total} answered`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={16}>
          {JUMP_SEARCH_PRACTICE_QUESTIONS.map((q, idx) => {
            const choice = selected[q.id]
            const isCorrect = submitted && choice === q.correctIndex
            const isWrong = submitted && choice !== undefined && choice !== q.correctIndex
            return (
              <div
                key={q.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  paddingBottom: "0.75rem",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <Text variant="small">
                  <strong>Q{idx + 1}.</strong> {q.prompt}
                </Text>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                  {q.choices.map((opt, optIdx) => (
                    <Button
                      key={opt}
                      size="sm"
                      variant={choice === optIdx ? "primary" : "outline"}
                      onClick={() => {
                        setSubmitted(false)
                        setSelected((prev) => ({ ...prev, [q.id]: optIdx }))
                      }}
                    >
                      {opt}
                    </Button>
                  ))}
                </div>
                {submitted && (isCorrect || isWrong) && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    {q.explanation}
                  </InlineMessage>
                )}
              </div>
            )
          })}

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <Button
              size="sm"
              variant="primary"
              disabled={answeredCount < total}
              onClick={handleSubmit}
            >
              Verify answers
            </Button>
            {submitted && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelected({})
                  setSubmitted(false)
                }}
              >
                Reset quiz
              </Button>
            )}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
