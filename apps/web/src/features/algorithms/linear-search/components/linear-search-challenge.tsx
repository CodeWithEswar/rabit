"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  generateExecutionTrace,
  LINEAR_SEARCH_DUPLICATE_VALUES,
  LINEAR_SEARCH_PRACTICE_QUESTIONS,
  linearSearchAlgorithm,
  linearSearchLast,
} from "@rabit/algorithm-engine"
import {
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
import { useState } from "react"

export function LinearSearchChallenge() {
  const [absentGuess, setAbsentGuess] = useState("")
  const [absentStatus, setAbsentStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  const [lastMatchGuess, setLastMatchGuess] = useState("")
  const [lastMatchStatus, setLastMatchStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  const [firstCmpGuess, setFirstCmpGuess] = useState("")
  const [firstCmpStatus, setFirstCmpStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = LINEAR_SEARCH_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16} data-testid="linear-search-challenge">
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Execution Verification"
            helpTitle="Trace calculation practice"
            helpDescription="Verify comparison counts, duplicate-key index contracts, and early-termination behavior by hand before checking against the trace."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              1) How many element comparisons does Linear Search perform when
              searching an array of <code>25</code> integers for an absent
              target?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Absent target comparisons for n=25"
                placeholder="Comparisons"
                value={absentGuess}
                onChange={(e) => setAbsentGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setAbsentStatus(
                    Number(absentGuess.trim()) === 25 ? "correct" : "incorrect",
                  )
                }
              >
                Check count
              </Button>
            </Cluster>
            {absentStatus !== "idle" && (
              <InlineMessage
                variant={absentStatus === "correct" ? "success" : "warning"}
              >
                {absentStatus === "correct"
                  ? "Exact match — when the target is absent, every element [0..24] must be verified (n = 25 comparisons)."
                  : "Hint: Without sorting order guarantees, an absent key cannot be ruled out early."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              2) Given{" "}
              <code>[{LINEAR_SEARCH_DUPLICATE_VALUES.join(", ")}]</code> and{" "}
              <code>target = 5</code>, what 0-based index does{" "}
              <strong>Last Occurrence</strong> return?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Last occurrence index guess"
                placeholder="Index"
                value={lastMatchGuess}
                onChange={(e) => setLastMatchGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const expected = linearSearchLast(
                    LINEAR_SEARCH_DUPLICATE_VALUES,
                    5,
                  )
                  setLastMatchStatus(
                    Number(lastMatchGuess.trim()) === expected
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify index
              </Button>
            </Cluster>
            {lastMatchStatus !== "idle" && (
              <InlineMessage
                variant={lastMatchStatus === "correct" ? "success" : "warning"}
              >
                {lastMatchStatus === "correct"
                  ? "Correct — latestMatchIndex updates at 1, then 3, then finally index 5."
                  : "Check the rightmost position where value 5 appears."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              3) On the same array and <code>target = 5</code>, how many
              comparisons does <strong>First Occurrence</strong> need before
              exiting early?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="First occurrence comparisons guess"
                placeholder="Comparisons"
                value={firstCmpGuess}
                onChange={(e) => setFirstCmpGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const outcome = generateExecutionTrace(
                    linearSearchAlgorithm,
                    {
                      values: [...LINEAR_SEARCH_DUPLICATE_VALUES],
                      target: 5,
                      mode: "first",
                    },
                  )
                  const expected = outcome.ok
                    ? (outcome.trace.finalMetrics.comparisons ?? 2)
                    : 2
                  setFirstCmpStatus(
                    Number(firstCmpGuess.trim()) === expected
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify comparisons
              </Button>
            </Cluster>
            {firstCmpStatus !== "idle" && (
              <InlineMessage
                variant={firstCmpStatus === "correct" ? "success" : "warning"}
              >
                {firstCmpStatus === "correct"
                  ? "Correct — index 0 (12 != 5) and index 1 (5 == 5) total 2 comparisons before returning."
                  : "Count index 0 and index 1 before early termination."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Concept Quiz"
            meta={`Score: ${quizCorrect} / ${LINEAR_SEARCH_PRACTICE_QUESTIONS.length}`}
            helpTitle="Linear Search concept quiz"
            helpDescription="Test conceptual understanding of unsorted precondition rules, worst-case bounds, and mode contracts."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {LINEAR_SEARCH_PRACTICE_QUESTIONS.map((q) => {
              const selected = quizAnswers[q.id]
              const answered = selected !== undefined
              const correct = selected === q.correctIndex
              return (
                <InsetPanel key={q.id}>
                  <Stack gap={8}>
                    <Text
                      variant="small"
                      as="p"
                      style={{ margin: 0, fontWeight: 600 }}
                    >
                      {q.prompt}
                    </Text>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "0.45rem",
                      }}
                    >
                      {q.choices.map((opt, idx) => (
                        <Button
                          key={opt}
                          size="sm"
                          variant={selected === idx ? "primary" : "outline"}
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))
                          }
                        >
                          {opt}
                        </Button>
                      ))}
                    </div>
                    {answered && (
                      <InlineMessage variant={correct ? "success" : "warning"}>
                        {correct
                          ? `Correct — ${q.explanation}`
                          : `Not quite — ${q.explanation}`}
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
