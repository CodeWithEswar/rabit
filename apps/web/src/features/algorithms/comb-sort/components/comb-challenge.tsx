"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  calculateNextCombGap,
  COMB_SORT_PRACTICE_QUESTIONS,
  combSortAlgorithm,
  generateExecutionTrace,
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

export function CombSortChallenge() {
  // Challenge 1: Next gap for gap = 12, shrinkFactor = 1.3 -> 9
  const [nextGapGuess, setNextGapGuess] = useState("")
  const [nextGapStatus, setNextGapStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 2: Comparison indices for i = 2, gap = 4 -> 2, 6
  const [pairGuess, setPairGuess] = useState("")
  const [pairStatus, setPairStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 3: Comparisons in pass for n = 12, gap = 4 -> 8
  const [cmpCountGuess, setCmpCountGuess] = useState("")
  const [cmpCountStatus, setCmpCountStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 4: Convergence assessment (gap = 3, swaps = 0)
  const [convAnswer, setConvAnswer] = useState<string | null>(null)

  // Challenge 5: Stability output on [2A, 2B, 1] at 1.3 -> 1, 2B, 2A
  const [stabGuess, setStabGuess] = useState("")
  const [stabStatus, setStabStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Concept Quiz
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = COMB_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Gap Reduction & Pair Calculation"
            helpTitle="Comb gap schedule arithmetic"
            helpDescription="Compute successive gaps via max(1, floor(gap / shrinkFactor)) and identify exact (i, i + gap) comparison pairs."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              1) Given <code>gap = 12</code> and <code>shrinkFactor = 1.3</code>
              , compute the next executed gap via{" "}
              <code>max(1, floor(12 / 1.3))</code>:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Next gap guess for 12 / 1.3"
                placeholder="Next gap"
                value={nextGapGuess}
                onChange={(e) => setNextGapGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const expected = calculateNextCombGap(12, 1.3).nextGap
                  setNextGapStatus(
                    Number(nextGapGuess.trim()) === expected
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify gap
              </Button>
            </Cluster>
            {nextGapStatus !== "idle" && (
              <InlineMessage
                variant={nextGapStatus === "correct" ? "success" : "warning"}
              >
                {nextGapStatus === "correct"
                  ? "Exact match — floor(12 / 1.3 = 9.2307...) = 9!"
                  : "Divide 12 by 1.3 and apply Math.floor."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              2) When <code>i = 2</code> and <code>gap = 4</code>, which two
              array indices are compared?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Compared pair indices for i=2 gap=4"
                placeholder="e.g. 2, 6"
                value={pairGuess}
                onChange={(e) => setPairGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const nums = pairGuess
                    .split(/[\s,and&]+/)
                    .filter(Boolean)
                    .map(Number)
                  setPairStatus(
                    nums.length === 2 && nums[0] === 2 && nums[1] === 6
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify indices
              </Button>
            </Cluster>
            {pairStatus !== "idle" && (
              <InlineMessage
                variant={pairStatus === "correct" ? "success" : "warning"}
              >
                {pairStatus === "correct"
                  ? "Correct — j = i + gap = 2 + 4 = 6, comparing indices 2 and 6."
                  : "Recall j = i + gap."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              3) For an array of length <code>12</code> at active{" "}
              <code>gap = 4</code>, how many comparisons does one full pass
              execute?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Pass comparisons for n=12 gap=4"
                placeholder="Count"
                value={cmpCountGuess}
                onChange={(e) => setCmpCountGuess(e.target.value)}
                style={{ maxWidth: 140 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setCmpCountStatus(
                    Number(cmpCountGuess.trim()) === 8
                      ? "correct"
                      : "incorrect",
                  )
                }
              >
                Verify count
              </Button>
            </Cluster>
            {cmpCountStatus !== "idle" && (
              <InlineMessage
                variant={cmpCountStatus === "correct" ? "success" : "warning"}
              >
                {cmpCountStatus === "correct"
                  ? "Spot on — every pass compares n - gap = 12 - 4 = 8 pairs."
                  : "Pairs iterate i = 0 .. n - gap - 1, giving n - gap comparisons."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Convergence & Instability Assessment"
            helpTitle="Termination & instability rules"
            helpDescription="Comb Sort cannot stop until gap reaches 1 with zero swaps, and long-gap swaps can invert equal-key order."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Active pass completes at <strong>gap = 3</strong> with{" "}
              <strong>0 swaps</strong> (shrinkFactor = 1.3). Can Comb Sort
              terminate?
            </Text>
            <Cluster gap={8} style={{ flexWrap: "wrap" }}>
              {[
                "Terminate because no swaps occurred.",
                "Reduce the gap to 2 and continue.",
                "Increase the gap to 4.",
                "Reset the gap to the array length.",
              ].map((opt) => (
                <Button
                  key={opt}
                  type="button"
                  size="sm"
                  variant={convAnswer === opt ? "primary" : "outline"}
                  onClick={() => setConvAnswer(opt)}
                >
                  {opt}
                </Button>
              ))}
            </Cluster>
            {convAnswer && (
              <InlineMessage
                variant={
                  convAnswer === "Reduce the gap to 2 and continue."
                    ? "success"
                    : "warning"
                }
              >
                {convAnswer === "Reduce the gap to 2 and continue."
                  ? "Correct — termination requires gap == 1 AND swapped == false; floor(3 / 1.3) = 2."
                  : "No — nonadjacent passes with zero swaps cannot verify adjacent order; continue shrinking until gap 1."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              Sort tagged input <code>[2A, 2B, 1]</code> with shrinkFactor =
              1.3. Enter the final tagged ordering (e.g. <code>1, 2B, 2A</code>
              ):
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Comb instability output guess"
                placeholder="1, 2B, 2A"
                value={stabGuess}
                onChange={(e) => setStabGuess(e.target.value)}
                style={{ maxWidth: 200 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const out = generateExecutionTrace(combSortAlgorithm, {
                    values: [2, 2, 1],
                    shrinkFactor: 1.3,
                  })
                  const expected = out.ok
                    ? out.trace.finalState.items.map((item) =>
                        item.value === 2
                          ? item.initialIndex === 0
                            ? "2A"
                            : "2B"
                          : String(item.value),
                      )
                    : ["1", "2B", "2A"]
                  const parsed = stabGuess
                    .toUpperCase()
                    .split(/[\s,[\]]+/)
                    .filter(Boolean)
                  setStabStatus(
                    parsed.length === expected.length &&
                      parsed.every((t, i) => t === expected[i])
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify instability
              </Button>
            </Cluster>
            {stabStatus !== "idle" && (
              <InlineMessage
                variant={stabStatus === "correct" ? "success" : "warning"}
              >
                {stabStatus === "correct"
                  ? "Verified! At gap = 2, 2A exchanges directly with 1 across 2B, resulting in [1, 2B, 2A]."
                  : "Trace Pass 1 (gap = floor(3/1.3) = 2): indices 0 and 2 swap!"}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Comb Sort Concept Quiz"
            meta={`Score: ${quizCorrect}/${COMB_SORT_PRACTICE_QUESTIONS.length}`}
            helpTitle="Comb Sort concepts"
            helpDescription="Verify shrink factor 1.3 convergence, non-adaptivity on gap > 1 passes, and stability properties."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={16}>
            {COMB_SORT_PRACTICE_QUESTIONS.map((q) => {
              const selected = quizAnswers[q.id]
              const answered = selected !== undefined
              const isCorrect = selected === q.correctIndex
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
                        flexDirection: "column",
                        gap: "0.35rem",
                      }}
                    >
                      {q.options.map((opt, idx) => (
                        <Button
                          key={opt}
                          type="button"
                          size="sm"
                          variant={selected === idx ? "primary" : "outline"}
                          style={{
                            justifyContent: "flex-start",
                            textAlign: "left",
                            height: "auto",
                            padding: "0.45rem 0.65rem",
                          }}
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))
                          }
                        >
                          {opt}
                        </Button>
                      ))}
                    </div>
                    {answered && (
                      <InlineMessage
                        variant={isCorrect ? "success" : "warning"}
                      >
                        {isCorrect ? "Correct — " : "Review: "}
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
