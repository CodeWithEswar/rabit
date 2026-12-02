"use client"

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useState } from "react"

interface ChallengeQuestion {
  id: string
  prompt: string
  choices: readonly string[]
  correctIndex: number
  explanation: string
}

const QUESTIONS: readonly ChallengeQuestion[] = [
  {
    id: "fs-chal-1",
    prompt:
      "For an array of length 10, which Fibonacci number initializes the conceptual search window F(m)?",
    choices: ["8", "10", "13", "21"],
    correctIndex: 2,
    explanation:
      "The smallest Fibonacci number F(m) >= 10 is F(7) = 13, giving initial triple (fibM2 = 5, fibM1 = 8, fibM = 13).",
  },
  {
    id: "fs-chal-2",
    prompt:
      "If offset = -1 and F(m-2) = 5, what is the probe index for a 10-element array [10..100]?",
    choices: ["3", "4", "5", "6"],
    correctIndex: 1,
    explanation: "min(offset + F(m-2), n - 1) = min(-1 + 5, 9) = 4.",
  },
  {
    id: "fs-chal-3",
    prompt:
      "When the probe value is strictly greater than target, what happens to offset?",
    choices: [
      "It updates to the probe index",
      "It decreases by 1",
      "It remains unchanged",
      "It resets to -1",
    ],
    correctIndex: 2,
    explanation:
      "Left reductions exclude elements >= i using triple shift (fibM = fibM2, fibM1 = fibM1 - fibM2, fibM2 = fibM - fibM1) without altering offset.",
  },
  {
    id: "fs-chal-4",
    prompt:
      "What is the overall best-case complexity of the canonical Fibonacci Search implementation including Fibonacci initialization?",
    choices: ["Theta(1)", "Theta(log n)", "Theta(n)", "Theta(n^2)"],
    correctIndex: 1,
    explanation:
      "Even if probe 1 matches immediately, the canonical implementation always computes the covering Fibonacci triple F(m) >= n upfront using Theta(log n) additions.",
  },
]

export function FibonacciSearchChallenge() {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [checked, setChecked] = useState(false)

  const answeredCount = QUESTIONS.filter(
    (q) => selected[q.id] !== undefined,
  ).length
  const score = QUESTIONS.filter(
    (q) => selected[q.id] === q.correctIndex,
  ).length

  return (
    <Card variant="framed" data-testid="fibonacci-search-challenge">
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
          }}
        >
          <strong>Fibonacci Search Prediction Assessment</strong>
          <Badge
            tone={checked && score === QUESTIONS.length ? "success" : "note"}
          >
            {checked
              ? `Score: ${score}/${QUESTIONS.length}`
              : `${answeredCount}/${QUESTIONS.length} answered`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          {QUESTIONS.map((q, qIdx) => {
            const picked = selected[q.id]
            const correct = picked === q.correctIndex
            return (
              <InsetPanel key={q.id}>
                <Stack gap={8}>
                  <Text variant="small" style={{ fontWeight: 600 }}>
                    {qIdx + 1}. {q.prompt}
                  </Text>
                  <Stack gap={4}>
                    {q.choices.map((choice, optIdx) => (
                      <Button
                        key={`${q.id}-${optIdx}`}
                        size="sm"
                        variant={picked === optIdx ? "primary" : "outline"}
                        onClick={() => {
                          setChecked(false)
                          setSelected((prev) => ({ ...prev, [q.id]: optIdx }))
                        }}
                        style={{
                          width: "100%",
                          justifyContent: "flex-start",
                          textAlign: "left",
                          whiteSpace: "normal",
                          height: "auto",
                          paddingBlock: "0.45rem",
                        }}
                      >
                        {choice}
                      </Button>
                    ))}
                  </Stack>
                  {checked && (
                    <InlineMessage variant={correct ? "success" : "warning"}>
                      {correct ? `Correct — ${q.explanation}` : q.explanation}
                    </InlineMessage>
                  )}
                </Stack>
              </InsetPanel>
            )
          })}

          <div className="rabit-algo-row">
            <Button
              size="sm"
              variant="primary"
              disabled={answeredCount < QUESTIONS.length}
              onClick={() => setChecked(true)}
            >
              Check answers
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSelected({})
                setChecked(false)
              }}
            >
              Reset assessment
            </Button>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
