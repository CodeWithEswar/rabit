"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  reconstructStateAtStep,
  SELECTION_SORT_GUIDED_INPUT,
  SELECTION_SORT_PRACTICE_QUESTIONS,
  selectionSortAlgorithm,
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

export function SelectionSortChallenge() {
  const canonicalTrace = useMemo(() => {
    const res = generateExecutionTrace(selectionSortAlgorithm, {
      values: [...SELECTION_SORT_GUIDED_INPUT],
    })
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
          scannedIndex: evt.payload.leftIndex,
          minIndex: evt.payload.rightIndex,
          scannedValue: evt.payload.leftValue,
          minValue: evt.payload.rightValue,
          shouldUpdate: evt.payload.leftValue < evt.payload.rightValue,
          snapshot: preState.items.map((el) => el.value),
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  }, [canonicalTrace])

  const [challengeIdx, setChallengeIdx] = useState(0)
  const [selectedChoice, setSelectedChoice] = useState<
    "update" | "keep" | "swap-now" | null
  >(null)
  const [predictionStats, setPredictionStats] = useState({
    attempts: 0,
    correct: 0,
  })

  const currentChallenge = comparisonSteps[challengeIdx]

  const submitCandidatePrediction = (
    choice: "update" | "keep" | "swap-now",
  ) => {
    if (!currentChallenge || selectedChoice !== null) return
    setSelectedChoice(choice)
    const isCorrect =
      (choice === "update" && currentChallenge.shouldUpdate) ||
      (choice === "keep" && !currentChallenge.shouldUpdate)
    setPredictionStats((prev) => ({
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
    }))
  }

  // Pass 1 expected state validated against canonical passMatrixRows[1]
  const pass1Expected = useMemo(() => {
    const row = canonicalTrace?.finalState.passMatrixRows[1]
    return row ? row.values : [11, 25, 12, 22, 64]
  }, [canonicalTrace])

  const [minPickIndex, setMinPickIndex] = useState<number | null>(null)
  const minPickCorrect = minPickIndex === 4

  const [passGuess, setPassGuess] = useState<string[]>(() =>
    SELECTION_SORT_GUIDED_INPUT.map((n) => String(n)),
  )
  const [passCheckResult, setPassCheckResult] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  const handleCheckPass1 = () => {
    const parsed = passGuess.map((s) => Number(s.trim()))
    const valid =
      parsed.length === pass1Expected.length &&
      parsed.every(
        (val, i) => Number.isInteger(val) && val === pass1Expected[i],
      )
    setPassCheckResult(valid ? "correct" : "incorrect")
  }

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const totalQuizAnswered = Object.keys(quizAnswers).length
  const totalQuizCorrect = SELECTION_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16}>
      {/* Interactive candidate update prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Predict minIndex resolution"
            as="h2"
            badge={
              <Badge tone="note">
                Score: {predictionStats.correct} / {predictionStats.attempts}
              </Badge>
            }
            helpTitle="Practice 01 · Candidate tracking"
            helpDescription="Decide whether the current candidate updates minIndex when compared against the minimum seen so far."
          />
        </CardHeader>
        <CardContent>
          {currentChallenge && (
            <Stack gap={12}>
              <Cluster gap={8}>
                {currentChallenge.snapshot.map((val, idx) => {
                  const isScanned = idx === currentChallenge.scannedIndex
                  const isMin = idx === currentChallenge.minIndex
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: "0.45rem 0.7rem",
                        borderRadius: "8px",
                        border: isScanned
                          ? "2px solid var(--viz-state-compare)"
                          : isMin
                            ? "2px solid var(--viz-state-write)"
                            : "1px solid var(--border)",
                        fontVariantNumeric: "tabular-nums",
                        fontWeight: isScanned || isMin ? 700 : 500,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.68rem",
                          color: "var(--text-secondary)",
                          display: "block",
                        }}
                      >
                        [{idx}] {isMin ? "MIN" : isScanned ? "j" : ""}
                      </span>
                      {val}
                    </div>
                  )
                })}
              </Cluster>

              <Text variant="small" as="p" style={{ margin: 0 }}>
                Comparing scanned{" "}
                <code>
                  a[{currentChallenge.scannedIndex}] ={" "}
                  {currentChallenge.scannedValue}
                </code>{" "}
                against current minimum candidate{" "}
                <code>
                  a[{currentChallenge.minIndex}] = {currentChallenge.minValue}
                </code>
                . What happens next?
              </Text>

              <Cluster gap={8}>
                <Button
                  size="sm"
                  variant={selectedChoice === "update" ? "primary" : "outline"}
                  disabled={selectedChoice !== null}
                  onClick={() => submitCandidatePrediction("update")}
                >
                  Update minIndex = {currentChallenge.scannedIndex}
                </Button>
                <Button
                  size="sm"
                  variant={selectedChoice === "keep" ? "primary" : "outline"}
                  disabled={selectedChoice !== null}
                  onClick={() => submitCandidatePrediction("keep")}
                >
                  Keep minIndex = {currentChallenge.minIndex}
                </Button>
                <Button
                  size="sm"
                  variant={
                    selectedChoice === "swap-now" ? "primary" : "outline"
                  }
                  disabled={selectedChoice !== null}
                  onClick={() => submitCandidatePrediction("swap-now")}
                >
                  Swap elements immediately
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
                    (selectedChoice === "update" &&
                      currentChallenge.shouldUpdate) ||
                    (selectedChoice === "keep" &&
                      !currentChallenge.shouldUpdate)
                      ? "success"
                      : "warning"
                  }
                >
                  {selectedChoice === "swap-now"
                    ? "Incorrect — Selection Sort never swaps inside the inner scan loop."
                    : currentChallenge.shouldUpdate
                      ? `Correct rule: ${currentChallenge.scannedValue} < ${currentChallenge.minValue} strictly updates minIndex = ${currentChallenge.scannedIndex}.`
                      : `Correct rule: ${currentChallenge.scannedValue} >= ${currentChallenge.minValue}, so minIndex stays at ${currentChallenge.minIndex}.`}
                </InlineMessage>
              )}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Interactive minimum picker + Pass 1 array prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Minimum selection & Pass 1 state"
            helpTitle="Single exchange per pass"
            helpDescription="Identify the smallest unsorted element's index and predict the exact post-swap array after Pass 1 settles index 0."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              For Pass 1 on <code>[64, 25, 12, 22, 11]</code>: first click the
              index that finishes as final <code>minIndex</code>, then enter the
              resulting array after Pass 1 swaps slot <code>0</code> with{" "}
              <code>minIndex</code>:
            </Text>

            <Cluster gap={8} style={{ alignItems: "center" }}>
              {SELECTION_SORT_GUIDED_INPUT.map((val, idx) => (
                <Button
                  key={idx}
                  size="sm"
                  variant={minPickIndex === idx ? "primary" : "outline"}
                  onClick={() => setMinPickIndex(idx)}
                >
                  a[{idx}] = {val}
                </Button>
              ))}
              {minPickIndex !== null && (
                <InlineMessage variant={minPickCorrect ? "success" : "warning"}>
                  {minPickCorrect
                    ? "Correct: minIndex = 4 (value 11)"
                    : `a[${minPickIndex}] = ${SELECTION_SORT_GUIDED_INPUT[minPickIndex]} is not the global minimum.`}
                </InlineMessage>
              )}
            </Cluster>

            <Cluster gap={8} style={{ alignItems: "center" }}>
              {passGuess.map((val, idx) => (
                <Input
                  key={idx}
                  aria-label={`Pass 1 predicted index ${idx}`}
                  value={val}
                  onChange={(e) => {
                    const next = [...passGuess]
                    next[idx] = e.target.value
                    setPassGuess(next)
                    setPassCheckResult("idle")
                  }}
                  style={{ width: "64px", textAlign: "center" }}
                />
              ))}
              <Button size="md" variant="primary" onClick={handleCheckPass1}>
                Check Pass 1
              </Button>
            </Cluster>

            {passCheckResult !== "idle" && (
              <InlineMessage
                role="status"
                variant={passCheckResult === "correct" ? "success" : "warning"}
              >
                {passCheckResult === "correct"
                  ? `Exact match! Pass 1 swaps a[0] (64) and a[4] (11), settling [${pass1Expected.join(", ")}].`
                  : `Not yet — remember Pass 1 swaps only a[0] (64) with minimum a[4] (11).`}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Quiz questions */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Concept check"
            meta={`${totalQuizCorrect} / ${totalQuizAnswered} answered`}
            helpTitle="Selection Sort quiz"
            helpDescription="Test comparison count invariance Θ(n²), O(n) maximum swaps, and why long-range swaps break stability."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {SELECTION_SORT_PRACTICE_QUESTIONS.map((q) => {
              const chosen = quizAnswers[q.id]
              return (
                <InsetPanel key={q.id}>
                  <Stack gap={8}>
                    <Text variant="card" as="h3">
                      {q.prompt}
                    </Text>
                    <div className="rabit-learn-preset-grid">
                      {q.options.map((opt, idx) => (
                        <Button
                          key={opt}
                          size="sm"
                          variant={
                            chosen === idx
                              ? idx === q.correctIndex
                                ? "primary"
                                : "outline"
                              : "outline"
                          }
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))
                          }
                        >
                          {opt}
                        </Button>
                      ))}
                    </div>
                    {chosen !== undefined && (
                      <InlineMessage
                        variant={
                          chosen === q.correctIndex ? "success" : "warning"
                        }
                      >
                        {chosen === q.correctIndex ? "Correct: " : "Review: "}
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
