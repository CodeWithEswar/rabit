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
    id: "ts-chal-1",
    prompt: "For low = 0 and high = 9, what are the two midpoint indices?",
    choices: ["2 and 7", "3 and 6", "4 and 5", "3 and 7"],
    correctIndex: 1,
    explanation:
      "third = floor((9 - 0) / 3) = 3, giving mid1 = 0 + 3 = 3 and mid2 = 9 - 3 = 6.",
  },
  {
    id: "ts-chal-2",
    prompt:
      "If the target exceeds the second midpoint value (target > a[mid2]), which boundary changes?",
    choices: [
      "low becomes mid2 + 1",
      "high becomes mid1 - 1",
      "Both boundaries reset",
      "low becomes mid1",
    ],
    correctIndex: 0,
    explanation:
      "All elements at or before mid2 are strictly less than target, so the retained right partition updates low = mid2 + 1 while keeping high.",
  },
  {
    id: "ts-chal-3",
    prompt: "What is the worst-case time complexity of Ternary Search?",
    choices: ["Theta(n)", "Theta(n^2)", "Theta(log n)", "Theta(1)"],
    correctIndex: 2,
    explanation:
      "Each continuing step eliminates a constant fraction of candidates: T(n) = Theta(log_3 n) = Theta(log n) (or <= 2/3 retained on first-occurrence second-midpoint hits).",
  },
  {
    id: "ts-chal-4",
    prompt: "Is Ternary Search always faster than Binary Search?",
    choices: [
      "Yes, because it has three partitions",
      "No, because operation counts and comparison costs differ",
    ],
    correctIndex: 1,
    explanation:
      "Ternary Search uses fewer iterations (~log_3 n) but can perform up to 4 value comparisons per nonmatching iteration versus 2 in Binary Search (log_2 n).",
  },
]

export function TernarySearchChallenge() {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [checked, setChecked] = useState(false)

  const answeredCount = QUESTIONS.filter(
    (q) => selected[q.id] !== undefined,
  ).length
  const score = QUESTIONS.filter(
    (q) => selected[q.id] === q.correctIndex,
  ).length

  return (
    <Card variant="framed" data-testid="ternary-search-challenge">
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
          <strong>Ternary Search assessment</strong>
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
