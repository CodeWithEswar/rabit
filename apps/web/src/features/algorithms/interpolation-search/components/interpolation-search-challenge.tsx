"use client"

import { INTERPOLATION_SEARCH_PRACTICE_QUESTIONS } from "@rabit/algorithm-engine"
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

export function InterpolationSearchChallenge() {
  const [selectedByQ, setSelectedByQ] = useState<Record<string, number>>({})

  const solvedCount = INTERPOLATION_SEARCH_PRACTICE_QUESTIONS.filter(
    (q) => selectedByQ[q.id] === q.correctIndex,
  ).length

  return (
    <Card variant="framed" data-testid="interpolation-search-challenge">
      <CardHeader>
        <AlgorithmCardHeader
          title="Interpolation Search Prediction Challenges"
          meta={`${solvedCount}/${INTERPOLATION_SEARCH_PRACTICE_QUESTIONS.length} verified`}
          helpTitle="Practice & invariant challenges"
          helpDescription="Predict estimated positions, equal-boundary shortcuts, skewed degradation, duplicate contraction, and boundary vs probe reads."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          {INTERPOLATION_SEARCH_PRACTICE_QUESTIONS.map((q, qIdx) => {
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
