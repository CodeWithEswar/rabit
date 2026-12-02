"use client"

import { EXPONENTIAL_SEARCH_PRACTICE_QUESTIONS } from "@rabit/algorithm-engine"
import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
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

export function ExponentialSearchChallenge() {
  const [selectedByQ, setSelectedByQ] = useState<Record<string, number>>({})

  const solvedCount = EXPONENTIAL_SEARCH_PRACTICE_QUESTIONS.filter(
    (q) => selectedByQ[q.id] === q.correctIndex,
  ).length

  return (
    <Card variant="framed" data-testid="exponential-search-challenge">
      <CardHeader>
        <AlgorithmCardHeader
          title="Exponential Search Prediction Challenges"
          meta={`${solvedCount}/${EXPONENTIAL_SEARCH_PRACTICE_QUESTIONS.length} verified`}
          helpTitle="Practice & invariant challenges"
          helpDescription="Predict expansion stopping bounds, out-of-bounds clamping, candidate intervals, first-occurrence duplicate narrowing, and position-sensitive complexity."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          {EXPONENTIAL_SEARCH_PRACTICE_QUESTIONS.map((q, qIdx) => {
            const chosen = selectedByQ[q.id]
            const hasAnswered = chosen !== undefined
            const correct = chosen === q.correctIndex

            return (
              <div key={q.id} className="rabit-interp-challenge-item">
                <div className="rabit-interp-challenge-heading">
                  <span>Question {qIdx + 1}</span>
                  {hasAnswered && (
                    <Badge tone={correct ? "success" : "danger"}>
                      {correct ? "Correct" : "Try again"}
                    </Badge>
                  )}
                </div>
                <Text variant="small" className="rabit-interp-challenge-prompt">
                  {q.prompt}
                </Text>
                <div className="rabit-interp-challenge-options">
                  {q.choices.map((choice, cIdx) => (
                    <Button
                      key={choice}
                      type="button"
                      size="sm"
                      variant={chosen === cIdx ? "primary" : "outline"}
                      aria-pressed={chosen === cIdx}
                      onClick={() =>
                        setSelectedByQ((prev) => ({ ...prev, [q.id]: cIdx }))
                      }
                    >
                      {choice}
                    </Button>
                  ))}
                </div>
                {hasAnswered && (
                  <InlineMessage variant={correct ? "success" : "warning"} role="status">
                    <span>{q.explanation}</span>
                  </InlineMessage>
                )}
              </div>
            )
          })}
        </Stack>
      </CardContent>
    </Card>
  )
}
