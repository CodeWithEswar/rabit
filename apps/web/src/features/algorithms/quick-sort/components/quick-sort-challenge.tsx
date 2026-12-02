"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  QUICK_SORT_CHALLENGE_INPUT,
  QUICK_SORT_PRACTICE_QUESTIONS,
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
import { useState } from "react"

export function QuickSortChallenge() {
  // Challenge 1: Median-of-three pivot prediction on [42, 17, 68, 9, 35, 81, 23, 56]
  // first [0] = 42, middle [3] = 9, last [7] = 56 -> sorted candidates {9, 42, 56} -> median is 42
  const [medianGuess, setMedianGuess] = useState("")
  const [medianStatus, setMedianStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 2: First partition prediction on [8, 3, 7, 2, 5], pivot = 5
  const [partGuess, setPartGuess] = useState("")
  const [pivotIdxGuess, setPivotIdxGuess] = useState("")
  const [partStatus, setPartStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 3: Pointer decision on a[j] = 2 <= pivot 5 when i = 1, j = 3
  const [pointerChoice, setPointerChoice] = useState<
    "swap-advance" | "keep-scan" | null
  >(null)

  // Challenge 4: Quiz assessment
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrectCount = QUICK_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16}>
      {/* Practice 01: Median-of-three candidate prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Median-of-three pivot prediction"
            helpTitle="Median-of-three pivot choice"
            helpDescription="Inspect the first, middle, and last elements and select their median value to guard against sorted worst-case splits."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              For root range <code>[0, 8)</code> on{" "}
              <code>[42, 17, 68, 9, 35, 81, 23, 56]</code>, the candidate
              indices are <code>first=[0]=42</code>, <code>middle=[3]=9</code>,{" "}
              <code>last=[7]=56</code>. Which median value is selected?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Median-of-three pivot value guess"
                value={medianGuess}
                onChange={(e) => {
                  setMedianStatus("idle")
                  setMedianGuess(e.target.value)
                }}
                placeholder="Enter median value"
                style={{ width: "160px" }}
              />
              <Button
                size="sm"
                variant="primary"
                onClick={() =>
                  setMedianStatus(
                    Number(medianGuess.trim()) === 42 ? "correct" : "incorrect",
                  )
                }
              >
                Verify pivot
              </Button>
            </Cluster>
            {medianStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={medianStatus === "correct" ? "success" : "warning"}
              >
                {medianStatus === "correct"
                  ? "Exact match! Ordering {9, 42, 56} selects first candidate [0] = 42 as the median pivot."
                  : "Hint: Sort candidates {9, 42, 56} mentally — the middle value of {42, 9, 56} is 42."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 02: Lomuto Partition Prediction [8, 3, 7, 2, 5] */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · First-partition prediction challenge"
            helpTitle="Lomuto partitioning"
            helpDescription="Scan elements against pivot = 5; items <= pivot shift into the left [lo, i) region before the pivot locks at index i."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Given <code>[{QUICK_SORT_CHALLENGE_INPUT.join(", ")}]</code> with
              last-element pivot <code>5</code> and Lomuto partitioning, predict
              the partitioned array and finalized pivot index:
            </Text>
            <div className="rabit-learn-preset-grid">
              {[
                "[2, 3, 5, 7, 8]",
                "[3, 2, 5, 8, 7]",
                "[3, 2, 5, 7, 8]",
                "[8, 3, 2, 5, 7]",
              ].map((choice) => (
                <Button
                  key={choice}
                  size="sm"
                  variant={partGuess === choice ? "primary" : "outline"}
                  onClick={() => {
                    setPartStatus("idle")
                    setPartGuess(choice)
                  }}
                >
                  {choice}
                </Button>
              ))}
            </div>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  fontSize: "0.8rem",
                }}
              >
                <span>Final pivot index:</span>
                <Input
                  aria-label="Predicted final pivot index"
                  value={pivotIdxGuess}
                  onChange={(e) => {
                    setPartStatus("idle")
                    setPivotIdxGuess(e.target.value)
                  }}
                  style={{ width: "64px", textAlign: "center" }}
                />
              </label>
              <Button
                size="sm"
                variant="primary"
                onClick={() =>
                  setPartStatus(
                    partGuess === "[3, 2, 5, 8, 7]" &&
                      Number(pivotIdxGuess.trim()) === 2
                      ? "correct"
                      : "incorrect",
                  )
                }
              >
                Verify partition
              </Button>
            </Cluster>
            {partStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={partStatus === "correct" ? "success" : "warning"}
              >
                {partStatus === "correct"
                  ? "Exact match! Swapping 3 and 2 into the left prefix leaves [3, 2, 5, 8, 7] with pivot 5 locked at index 2."
                  : "Not quite — trace j=0..3: 3<=5 swaps with 8 -> [3, 8, 7, 2, 5], 2<=5 swaps with 8 -> [3, 2, 7, 8, 5], then final swap(2, 4) -> [3, 2, 5, 8, 7] at index 2."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 03: Pointer movement check */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Pointer decision check"
            helpTitle="Lomuto pointer advancement"
            helpDescription="When a[j] <= pivot, swap a[i] and a[j] and increment partition boundary i; otherwise increment scan cursor j only."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Mid-partition state: array is <code>[3, 8, 7, 2, 5]</code>, pivot
              = <code>5</code>, boundary <code>i = 1</code>, scan{" "}
              <code>j = 3</code> (<code>a[3] = 2</code>). What executes next?
            </Text>
            <Cluster gap={8}>
              <Button
                size="sm"
                variant={
                  pointerChoice === "swap-advance" ? "primary" : "outline"
                }
                onClick={() => setPointerChoice("swap-advance")}
              >
                Swap a[1] and a[3], advance i to 2 and j to 4
              </Button>
              <Button
                size="sm"
                variant={pointerChoice === "keep-scan" ? "primary" : "outline"}
                onClick={() => setPointerChoice("keep-scan")}
              >
                Skip swap, keep i = 1, and advance j only
              </Button>
            </Cluster>
            {pointerChoice !== null && (
              <InlineMessage
                role="status"
                variant={
                  pointerChoice === "swap-advance" ? "success" : "warning"
                }
              >
                {pointerChoice === "swap-advance"
                  ? "Correct! 2 <= 5 is True and i != j (1 != 3), so swap indices 1 and 3 and advance boundary i to 2 before moving j."
                  : "Check the condition: 2 <= 5 succeeds, so 2 belongs inside the left partition [lo, i) via swap(1, 3)."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 04: Assessment quiz */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Invariants, complexity, stability & duplicates"
            as="h2"
            badge={
              <Badge
                tone={
                  quizCorrectCount === QUICK_SORT_PRACTICE_QUESTIONS.length
                    ? "success"
                    : "note"
                }
              >
                Score: {quizCorrectCount} /{" "}
                {QUICK_SORT_PRACTICE_QUESTIONS.length}
              </Badge>
            }
            helpTitle="Practice 04 · Quick Sort comprehension check"
            helpDescription="Test pivot selection trade-offs, quadratic worst cases on equal keys, and O(log n) vs O(n) call-stack depth."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {QUICK_SORT_PRACTICE_QUESTIONS.map((q, qIdx) => {
              const chosen = quizAnswers[q.id]
              const hasAnswered = chosen !== undefined
              const isCorrect = chosen === q.correctIndex
              return (
                <InsetPanel key={q.id}>
                  <Stack gap={8}>
                    <Text variant="card" as="h3">
                      {qIdx + 1}. {q.prompt}
                    </Text>
                    <Stack gap={4}>
                      {q.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx
                        return (
                          <Button
                            key={opt}
                            size="sm"
                            fullWidth
                            variant={selected ? "primary" : "outline"}
                            style={{
                              justifyContent: "flex-start",
                              height: "auto",
                              paddingBlock: "0.45rem",
                              textAlign: "left",
                              whiteSpace: "normal",
                            }}
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [q.id]: optIdx,
                              }))
                            }
                          >
                            {opt}
                          </Button>
                        )
                      })}
                    </Stack>
                    {hasAnswered && (
                      <InlineMessage
                        variant={isCorrect ? "success" : "warning"}
                      >
                        {isCorrect ? "Correct — " : "Review — "}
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
