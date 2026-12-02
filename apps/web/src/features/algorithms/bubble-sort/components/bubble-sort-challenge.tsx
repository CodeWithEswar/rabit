"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  applyUniversalEvent,
  BUBBLE_SORT_GUIDED_INPUT,
  BUBBLE_SORT_PRACTICE_QUESTIONS,
  bubbleSortAlgorithm,
  generateExecutionTrace,
  reconstructStateAtStep,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  InlineMessage,
  Input,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"

export function BubbleSortChallenge() {
  // Derive real prediction challenges directly from canonical trace on [5, 1, 4, 2, 8]
  const canonicalTrace = useMemo(() => {
    const res = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [...BUBBLE_SORT_GUIDED_INPUT] },
      { variant: "optimized" },
    )
    return res.ok ? res.trace : null
  }, [])

  const comparisonSteps = useMemo(() => {
    if (!canonicalTrace) return []
    return canonicalTrace.events
      .map((evt, idx) => ({ evt, idx }))
      .filter(({ evt }) => evt.type === "element.compare")
      .map(({ evt, idx }) => {
        if (evt.type !== "element.compare") return null
        const preState = reconstructStateAtStep(
          canonicalTrace,
          applyUniversalEvent,
          idx - 1,
        ).state
        return {
          compareIndex: idx,
          leftIndex: evt.payload.leftIndex,
          rightIndex: evt.payload.rightIndex,
          leftValue: evt.payload.leftValue,
          rightValue: evt.payload.rightValue,
          swapRequired: evt.payload.leftValue > evt.payload.rightValue,
          snapshot: preState.items.map((el) => el.value),
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  }, [canonicalTrace])

  const [challengeIdx, setChallengeIdx] = useState(0)
  const [selectedChoice, setSelectedChoice] = useState<"swap" | "keep" | null>(
    null,
  )
  const [predictionStats, setPredictionStats] = useState({
    attempts: 0,
    correct: 0,
  })

  const currentChallenge = comparisonSteps[challengeIdx]

  const submitNextStepPrediction = (choice: "swap" | "keep") => {
    if (!currentChallenge || selectedChoice !== null) return
    setSelectedChoice(choice)
    const isCorrect =
      (choice === "swap" && currentChallenge.swapRequired) ||
      (choice === "keep" && !currentChallenge.swapRequired)
    setPredictionStats((prev) => ({
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
    }))
  }

  // Pass 1 expected state challenge validated against canonical passMatrixRows[1]
  const pass1Expected = useMemo(() => {
    const row = canonicalTrace?.finalState.passMatrixRows[1]
    return row ? row.values : [1, 4, 2, 5, 8]
  }, [canonicalTrace])

  const [passGuess, setPassGuess] = useState<string[]>(() =>
    BUBBLE_SORT_GUIDED_INPUT.map((n) => String(n)),
  )
  const [passCheckResult, setPassCheckResult] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  const validatePassPrediction = () => {
    const parsed = passGuess.map((s) => Number(s.trim()))
    const matches =
      parsed.length === pass1Expected.length &&
      parsed.every((val, idx) => val === pass1Expected[idx])
    setPassCheckResult(matches ? "correct" : "incorrect")
  }

  // Practice quiz backed by BUBBLE_SORT_PRACTICE_QUESTIONS
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = BUBBLE_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16}>
      {/* 1. Next-step comparison prediction */}
      {currentChallenge && (
        <Card variant="framed">
          <CardHeader>
            <AlgorithmCardHeader
              title="Next-step prediction challenge"
              as="h3"
              meta={`Comparison ${challengeIdx + 1} of ${comparisonSteps.length}`}
              badge={
                <Badge tone="note">
                  Accuracy: {predictionStats.correct} /{" "}
                  {predictionStats.attempts}
                </Badge>
              }
              helpTitle="Next-step pair prediction"
              helpDescription="Decide whether the highlighted adjacent elements will swap on the next step of optimized Bubble Sort."
            />
          </CardHeader>
          <CardContent>
            <Stack gap={12}>
              <Cluster gap={8}>
                {currentChallenge.snapshot.map((val, idx) => {
                  const isPair =
                    idx === currentChallenge.leftIndex ||
                    idx === currentChallenge.rightIndex
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: "0.45rem 0.7rem",
                        borderRadius: "8px",
                        border: isPair
                          ? "2px solid var(--viz-state-compare)"
                          : "1px solid var(--border)",
                        background: "var(--surface-elevated)",
                        fontVariantNumeric: "tabular-nums",
                        fontWeight: 650,
                      }}
                    >
                      [{idx}] = {val}
                    </div>
                  )
                })}
              </Cluster>

              <Text variant="small" as="p" style={{ margin: 0 }}>
                What will happen when comparing{" "}
                <strong>
                  a[{currentChallenge.leftIndex}] = {currentChallenge.leftValue}
                </strong>{" "}
                and{" "}
                <strong>
                  a[{currentChallenge.rightIndex}] ={" "}
                  {currentChallenge.rightValue}
                </strong>
                ?
              </Text>

              <Cluster gap={8}>
                <Button
                  variant={selectedChoice === "swap" ? "primary" : "outline"}
                  disabled={selectedChoice !== null}
                  onClick={() => submitNextStepPrediction("swap")}
                >
                  Swap the elements
                </Button>
                <Button
                  variant={selectedChoice === "keep" ? "primary" : "outline"}
                  disabled={selectedChoice !== null}
                  onClick={() => submitNextStepPrediction("keep")}
                >
                  Keep in place
                </Button>
                {selectedChoice !== null && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSelectedChoice(null)
                      setChallengeIdx((i) => (i + 1) % comparisonSteps.length)
                    }}
                  >
                    Next comparison →
                  </Button>
                )}
              </Cluster>

              {selectedChoice !== null && (
                <InlineMessage
                  role="status"
                  variant={
                    (selectedChoice === "swap" &&
                      currentChallenge.swapRequired) ||
                    (selectedChoice === "keep" &&
                      !currentChallenge.swapRequired)
                      ? "success"
                      : "danger"
                  }
                >
                  {currentChallenge.swapRequired
                    ? `Correct decision: Swap because ${currentChallenge.leftValue} > ${currentChallenge.rightValue}.`
                    : `Correct decision: Keep in place because ${currentChallenge.leftValue} ≤ ${currentChallenge.rightValue}.`}
                </InlineMessage>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* 2. Pass state prediction challenge */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Pass output prediction"
            helpTitle="Trace Pass 1 state"
            helpDescription="Predict the exact array layout after a full left-to-right pass bubbles the largest unsorted value into place."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Starting from <code>[{BUBBLE_SORT_GUIDED_INPUT.join(", ")}]</code>
              , enter the exact array values after <strong>Pass 1</strong>{" "}
              finishes:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              {passGuess.map((val, idx) => (
                <Input
                  key={idx}
                  type="number"
                  aria-label={`Pass 1 predicted value at index ${idx}`}
                  style={{ width: "74px" }}
                  value={val}
                  onChange={(e) => {
                    const next = [...passGuess]
                    next[idx] = e.target.value
                    setPassGuess(next)
                    setPassCheckResult("idle")
                  }}
                />
              ))}
              <Button variant="primary" onClick={validatePassPrediction}>
                Check pass output
              </Button>
            </Cluster>
            {passCheckResult !== "idle" && (
              <InlineMessage
                role="status"
                variant={passCheckResult === "correct" ? "success" : "danger"}
              >
                {passCheckResult === "correct"
                  ? `Verified against canonical execution: [${pass1Expected.join(", ")}].`
                  : "Not quite — trace how the first swap moves 5 right across 1, 4, 2 and stops before 8."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* 3. Concept check quiz */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Concept questions"
            meta="Practice exploration (does not award artificial client XP)"
            badge={
              <Badge
                tone={
                  quizCorrect === BUBBLE_SORT_PRACTICE_QUESTIONS.length
                    ? "success"
                    : "note"
                }
              >
                Score: {quizCorrect} / {BUBBLE_SORT_PRACTICE_QUESTIONS.length}
              </Badge>
            }
            helpTitle="Bubble Sort concept check"
            helpDescription="Test core concepts: stability, early-exit optimization, and adjacent swap invariants."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {BUBBLE_SORT_PRACTICE_QUESTIONS.map((q, qIdx) => {
              const chosen = quizAnswers[q.id]
              return (
                <InsetPanel key={q.id}>
                  <Stack gap={8}>
                    <Text variant="card" as="h3">
                      {qIdx + 1}. {q.prompt}
                    </Text>
                    <div className="rabit-learn-preset-grid">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = chosen === oIdx
                        return (
                          <Button
                            key={oIdx}
                            size="sm"
                            variant={isSelected ? "primary" : "outline"}
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [q.id]: oIdx,
                              }))
                            }
                          >
                            {opt}
                          </Button>
                        )
                      })}
                    </div>
                    {chosen !== undefined && (
                      <InlineMessage
                        variant={
                          chosen === q.correctIndex ? "success" : "danger"
                        }
                      >
                        {chosen === q.correctIndex ? "Correct — " : "Review: "}
                        {q.explanation}
                      </InlineMessage>
                    )}
                  </Stack>
                </InsetPanel>
              )
            })}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
