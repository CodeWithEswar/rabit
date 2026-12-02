"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  COCKTAIL_SORT_PRACTICE_QUESTIONS,
  cocktailShakerSortAlgorithm,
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

export function CocktailSortChallenge() {
  // Challenge 1: Direction prediction (Forward sweep finished with swaps & open bounds -> Backward)
  const [dirAnswer, setDirAnswer] = useState<string | null>(null)

  // Challenge 2: Boundary prediction (left=1, right=6, forward sweep finished with swaps -> left=1, right=5)
  const [boundsAnswer, setBoundsAnswer] = useState<string | null>(null)

  // Challenge 3: Backward comparison indices when i=4 -> [3, 4]
  const [cmpGuess, setCmpGuess] = useState("")
  const [cmpStatus, setCmpStatus] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  )

  // Challenge 4: Stability ordering on [3A, 1, 3B, 2] -> 1, 2, 3A, 3B
  const [stabGuess, setStabGuess] = useState("")
  const [stabStatus, setStabStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 5: Reverse-sorted n = 10 -> 45 comparisons, 45 swaps, 90 writes
  const [revCmp, setRevCmp] = useState("")
  const [revSwaps, setRevSwaps] = useState("")
  const [revWrites, setRevWrites] = useState("")
  const [revStatus, setRevStatus] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  )

  // Conceptual MCQs
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = COCKTAIL_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16}>
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Direction & Boundary Prediction"
            helpTitle="Sweep direction & boundary contraction"
            helpDescription="Predict the next sweep direction and which inclusive endpoint contracts after a swap-filled pass."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              1) Forward sweep completes with <code>swapped = true</code> while
              active range still contains multiple items. Which sweep direction
              executes next?
            </Text>
            <Cluster gap={8}>
              {["Forward", "Backward", "Early exit"].map((opt) => (
                <Button
                  key={opt}
                  type="button"
                  size="sm"
                  variant={dirAnswer === opt ? "primary" : "outline"}
                  onClick={() => setDirAnswer(opt)}
                >
                  {opt}
                </Button>
              ))}
            </Cluster>
            {dirAnswer && (
              <InlineMessage
                variant={dirAnswer === "Backward" ? "success" : "warning"}
              >
                {dirAnswer === "Backward"
                  ? "Correct — a swapped forward pass contracts right and reverses to Backward."
                  : "Think again: after contraction left < right triggers a direction reversal to Backward."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              2) Active bounds start at <code>left = 1, right = 6</code>.
              Forward sweep finishes with at least one swap. What are the
              updated boundaries?
            </Text>
            <Cluster gap={8} style={{ flexWrap: "wrap" }}>
              {[
                "Left = 2, Right = 6",
                "Left = 1, Right = 5",
                "Left = 2, Right = 5",
                "Left = 0, Right = 7",
              ].map((opt) => (
                <Button
                  key={opt}
                  type="button"
                  size="sm"
                  variant={boundsAnswer === opt ? "primary" : "outline"}
                  onClick={() => setBoundsAnswer(opt)}
                >
                  {opt}
                </Button>
              ))}
            </Cluster>
            {boundsAnswer && (
              <InlineMessage
                variant={
                  boundsAnswer === "Left = 1, Right = 5" ? "success" : "warning"
                }
              >
                {boundsAnswer === "Left = 1, Right = 5"
                  ? "Exact match — forward sweeps settle the maximum at right (6) and decrement right--."
                  : "After a forward sweep, only the right boundary shrinks inward: right becomes 5 while left stays 1."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Backward Comparison Pair & Stability"
            helpTitle="Backward sweep & tie-breaking"
            helpDescription="Trace which adjacent pair is checked on a backward pass and verify why equal values keep their relative order."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              In a <strong>backward sweep</strong> at index <code>i = 4</code>,
              which two array indices are compared as{" "}
              <code>a[left] &gt; a[right]</code>?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Backward comparison indices guess"
                placeholder="e.g. 3, 4"
                value={cmpGuess}
                onChange={(e) => setCmpGuess(e.target.value)}
                style={{ maxWidth: 160 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const nums = cmpGuess
                    .split(/[\s,and&]+/)
                    .filter(Boolean)
                    .map(Number)
                  setCmpStatus(
                    nums.length === 2 && nums[0] === 3 && nums[1] === 4
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify pair
              </Button>
            </Cluster>
            {cmpStatus !== "idle" && (
              <InlineMessage
                variant={cmpStatus === "correct" ? "success" : "warning"}
              >
                {cmpStatus === "correct"
                  ? "Correct! Backward loop checks a[i - 1] > a[i], comparing indices 3 and 4."
                  : "Enter the adjacent predecessor and current index in ascending order (i - 1, i)."}
              </InlineMessage>
            )}

            <Text
              variant="small"
              as="p"
              style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)" }}
            >
              For tagged input <code>[3A, 1, 3B, 2]</code>, enter the finalized
              identity sequence (e.g. <code>1, 2, 3A, 3B</code>):
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Stability sequence guess"
                placeholder="1, 2, 3A, 3B"
                value={stabGuess}
                onChange={(e) => setStabGuess(e.target.value)}
                style={{ maxWidth: 210 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const traceOut = generateExecutionTrace(
                    cocktailShakerSortAlgorithm,
                    {
                      values: [3, 1, 3, 2],
                    },
                  )
                  const expectedTokens = traceOut.ok
                    ? traceOut.trace.finalState.items.map((item) =>
                        item.value === 3
                          ? item.initialIndex === 0
                            ? "3A"
                            : "3B"
                          : String(item.value),
                      )
                    : ["1", "2", "3A", "3B"]
                  const userTokens = stabGuess
                    .toUpperCase()
                    .split(/[\s,[\]]+/)
                    .filter(Boolean)
                  setStabStatus(
                    userTokens.length === expectedTokens.length &&
                      userTokens.every((t, i) => t === expectedTokens[i])
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify stability
              </Button>
            </Cluster>
            {stabStatus !== "idle" && (
              <InlineMessage
                variant={stabStatus === "correct" ? "success" : "warning"}
              >
                {stabStatus === "correct"
                  ? "Verified against live execution: strict adjacent comparisons preserve 3A before 3B!"
                  : "Check equal-key relative order: strict `>` never swaps 3A past 3B."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Reverse-Sorted Complexity Check (n = 10)"
            helpTitle="Worst-case inversion arithmetic"
            helpDescription="Every inverted pair requires a swap; compute exact comparisons, swaps, and 2x array writes."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              For a reverse-sorted array of{" "}
              <strong>10 distinct elements</strong>, enter exact comparisons,
              swaps, and array writes:
            </Text>
            <Cluster gap={8} style={{ flexWrap: "wrap", alignItems: "center" }}>
              <Input
                aria-label="Reverse n=10 comparisons"
                placeholder="Comparisons"
                value={revCmp}
                onChange={(e) => setRevCmp(e.target.value)}
                style={{ maxWidth: 130 }}
              />
              <Input
                aria-label="Reverse n=10 swaps"
                placeholder="Swaps"
                value={revSwaps}
                onChange={(e) => setRevSwaps(e.target.value)}
                style={{ maxWidth: 120 }}
              />
              <Input
                aria-label="Reverse n=10 writes"
                placeholder="Writes"
                value={revWrites}
                onChange={(e) => setRevWrites(e.target.value)}
                style={{ maxWidth: 120 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const ok =
                    Number(revCmp.trim()) === 45 &&
                    Number(revSwaps.trim()) === 45 &&
                    Number(revWrites.trim()) === 90
                  setRevStatus(ok ? "correct" : "incorrect")
                }}
              >
                Verify bounds
              </Button>
            </Cluster>
            {revStatus !== "idle" && (
              <InlineMessage
                variant={revStatus === "correct" ? "success" : "warning"}
              >
                {revStatus === "correct"
                  ? "Exact match! 10 * 9 / 2 = 45 comparisons = 45 inversions/swaps, and 2 * 45 = 90 writes."
                  : "Compute n(n - 1) / 2 comparisons & swaps, with 2 writes per adjacent swap."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 04 · Bidirectional Concept Quiz"
            meta={`Score: ${quizCorrect}/${COCKTAIL_SORT_PRACTICE_QUESTIONS.length}`}
            helpTitle="Cocktail Shaker Sort quiz"
            helpDescription="Review bidirectional sweeping, turtle mitigation, early termination, and stability guarantees."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={16}>
            {COCKTAIL_SORT_PRACTICE_QUESTIONS.map((q) => {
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
