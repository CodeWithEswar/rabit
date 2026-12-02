"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BINARY_SEARCH_DUPLICATE_VALUES,
  BINARY_SEARCH_PRACTICE_QUESTIONS,
  binarySearchFirstRef,
  binarySearchLowerBoundRef,
  binarySearchUpperBoundRef,
  computeBinarySearchMaxProbes,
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

export function BinarySearchChallenge() {
  // Challenge 1: mid = 0 + floor((9 - 0) / 2) = 4
  const [midGuess, setMidGuess] = useState("")
  const [midStatus, setMidStatus] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  )

  // Challenge 2: Max probes for n = 1024 -> floor(log2(1024)) + 1 = 11
  const [maxProbesGuess, setMaxProbesGuess] = useState("")
  const [maxProbesStatus, setMaxProbesStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 3: Occurrences = upperBound - lowerBound for target 4 on [2,4,4,4,7,9,12] -> 3
  const [countGuess, setCountGuess] = useState("")
  const [countStatus, setCountStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Concept quiz
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = BINARY_SEARCH_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16} data-testid="binary-search-challenge">
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Midpoint, Bounds & Complexity"
            helpTitle="Calculation practice"
            helpDescription="Compute overflow-safe midpoints, worst-case logarithmic probe counts, and half-open insertion multiplicities by hand."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              1) Given inclusive boundaries <code>low = 0</code> and{" "}
              <code>high = 9</code>, what is the midpoint index calculated by{" "}
              <code>low + Math.floor((high - low) / 2)</code>?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Midpoint guess for low=0 high=9"
                placeholder="Mid index"
                value={midGuess}
                onChange={(e) => setMidGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setMidStatus(
                    Number(midGuess.trim()) === 4 ? "correct" : "incorrect",
                  )
                }
              >
                Verify midpoint
              </Button>
            </Cluster>
            {midStatus !== "idle" && (
              <InlineMessage
                variant={midStatus === "correct" ? "success" : "warning"}
              >
                {midStatus === "correct"
                  ? "Exact match — 0 + floor(9 / 2) = 4 selects the lower midpoint."
                  : "Compute 0 + Math.floor((9 - 0) / 2)."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              2) How many worst-case midpoint probes does standard inclusive
              Binary Search need on a sorted array of <code>n = 1,024</code>{" "}
              elements?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Max probes for n=1024"
                placeholder="Max probes"
                value={maxProbesGuess}
                onChange={(e) => setMaxProbesGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setMaxProbesStatus(
                    Number(maxProbesGuess.trim()) ===
                      computeBinarySearchMaxProbes(1024)
                      ? "correct"
                      : "incorrect",
                  )
                }
              >
                Verify bound
              </Button>
            </Cluster>
            {maxProbesStatus !== "idle" && (
              <InlineMessage
                variant={maxProbesStatus === "correct" ? "success" : "warning"}
              >
                {maxProbesStatus === "correct"
                  ? "Correct — floor(log2(1024)) + 1 = 10 + 1 = 11 probes!"
                  : "Use P_max(n) = floor(log2(n)) + 1 for non-empty sorted input."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              3) On <code>[{BINARY_SEARCH_DUPLICATE_VALUES.join(", ")}]</code>{" "}
              with <code>target = 4</code>, compute{" "}
              <code>upperBound(4) - lowerBound(4)</code>:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Duplicate count upper minus lower"
                placeholder="Count"
                value={countGuess}
                onChange={(e) => setCountGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const lb = binarySearchLowerBoundRef(
                    BINARY_SEARCH_DUPLICATE_VALUES,
                    4,
                  )
                  const ub = binarySearchUpperBoundRef(
                    BINARY_SEARCH_DUPLICATE_VALUES,
                    4,
                  )
                  const expected = ub - lb
                  const first = binarySearchFirstRef(
                    BINARY_SEARCH_DUPLICATE_VALUES,
                    4,
                  )
                  void first
                  setCountStatus(
                    Number(countGuess.trim()) === expected
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify count
              </Button>
            </Cluster>
            {countStatus !== "idle" && (
              <InlineMessage
                variant={countStatus === "correct" ? "success" : "warning"}
              >
                {countStatus === "correct"
                  ? "Correct — lowerBound(4) = 1 and upperBound(4) = 4, giving 4 - 1 = 3 occurrences."
                  : "Find the indices of the first 4 (index 1) and the first element > 4 (index 4)."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Binary Search Knowledge Check"
            meta={`Score: ${quizCorrect} / ${BINARY_SEARCH_PRACTICE_QUESTIONS.length}`}
            helpTitle="Binary Search quiz"
            helpDescription="Check understanding of sorted preconditions, termination conditions, and half-open [low, high) contracts."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {BINARY_SEARCH_PRACTICE_QUESTIONS.map((q) => {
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
