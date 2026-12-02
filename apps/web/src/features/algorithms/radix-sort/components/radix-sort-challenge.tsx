"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import { RADIX_SORT_PRACTICE_QUESTIONS } from "@rabit/algorithm-engine"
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

export function RadixSortChallenge() {
  // Challenge 1: Extract digits from 802 in Base 10
  const [unitsGuess, setUnitsGuess] = useState("")
  const [tensGuess, setTensGuess] = useState("")
  const [hundredsGuess, setHundredsGuess] = useState("")
  const [extractStatus, setExtractStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 2: Predict Pass 1 output on [170, 45, 75, 90, 802, 24, 2, 66]
  const [pass1Guess, setPass1Guess] = useState("")
  const [pass1Status, setPass1Status] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 3: Compute d for max = 255 in Base 2 & Base 16
  const [base2Passes, setBase2Passes] = useState("")
  const [base16Passes, setBase16Passes] = useState("")
  const [baseStatus, setBaseStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 4: Conceptual quiz
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = RADIX_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  function parseNums(raw: string): number[] {
    return raw
      .split(/[\s,[\]]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
  }

  return (
    <Stack gap={16}>
      {/* Challenge 1 */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Positional Digit Extraction"
            helpTitle="Positional digit extraction"
            helpDescription="Compute floor(key / exp) % base for units (exp=1), tens (exp=10), and hundreds (exp=100)."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Given key <strong>802</strong> in Base 10, evaluate{" "}
              <code>floor(802 / exp) % 10</code> at each pass:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Units digit exp=1"
                placeholder="exp=1"
                value={unitsGuess}
                onChange={(e) => setUnitsGuess(e.target.value)}
                style={{ maxWidth: 110 }}
              />
              <Input
                aria-label="Tens digit exp=10"
                placeholder="exp=10"
                value={tensGuess}
                onChange={(e) => setTensGuess(e.target.value)}
                style={{ maxWidth: 110 }}
              />
              <Input
                aria-label="Hundreds digit exp=100"
                placeholder="exp=100"
                value={hundredsGuess}
                onChange={(e) => setHundredsGuess(e.target.value)}
                style={{ maxWidth: 110 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const ok =
                    unitsGuess.trim() === "2" &&
                    tensGuess.trim() === "0" &&
                    hundredsGuess.trim() === "8"
                  setExtractStatus(ok ? "correct" : "incorrect")
                }}
              >
                Verify digits
              </Button>
            </Cluster>
            {extractStatus !== "idle" ? (
              <InlineMessage
                role="status"
                variant={extractStatus === "correct" ? "success" : "warning"}
              >
                {extractStatus === "correct"
                  ? "Correct: Units = 2, Tens = 0, Hundreds = 8."
                  : "Try again: divide by 1, 10, 100 then take modulo 10."}
              </InlineMessage>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Challenge 2 */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Predict Pass 1 (Units Column) Order"
            helpTitle="Units-column stable ordering"
            helpDescription="Group numbers stably by their least-significant digit without scrambling items that share the same digit."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Enter the stable order after Pass 1 (<code>exp = 1</code>) on{" "}
              <code>170, 45, 75, 90, 802, 24, 2, 66</code>:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Pass 1 predicted sequence"
                placeholder="170, 90, 802, 2, 24, 45, 75, 66"
                value={pass1Guess}
                onChange={(e) => setPass1Guess(e.target.value)}
                style={{ minWidth: "min(100%, 240px)", flex: 1 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const parsed = parseNums(pass1Guess)
                  const expected = [170, 90, 802, 2, 24, 45, 75, 66]
                  const ok =
                    parsed.length === expected.length &&
                    parsed.every((v, idx) => v === expected[idx])
                  setPass1Status(ok ? "correct" : "incorrect")
                }}
              >
                Check Pass 1
              </Button>
            </Cluster>
            {pass1Status !== "idle" ? (
              <InlineMessage
                role="status"
                variant={pass1Status === "correct" ? "success" : "warning"}
              >
                {pass1Status === "correct"
                  ? "Verified! Notice 170 stays before 90 (units=0) and 802 stays before 2 (units=2)."
                  : "Not quite: group stably by units digit 0 -> 2 -> 4 -> 5 -> 6."}
              </InlineMessage>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Challenge 3 */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Radix Base Pass Count (max = 255)"
            helpTitle="Counting passes across bases"
            helpDescription="Higher radix bases shrink pass count d = ceil(log_b(max + 1)) at the cost of a wider count table."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              How many passes <code>d</code> does value <strong>255</strong>{" "}
              take in Base 2 vs Base 16?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Passes in Base 2"
                placeholder="Base 2 passes"
                value={base2Passes}
                onChange={(e) => setBase2Passes(e.target.value)}
                style={{ maxWidth: 135 }}
              />
              <Input
                aria-label="Passes in Base 16"
                placeholder="Base 16 passes"
                value={base16Passes}
                onChange={(e) => setBase16Passes(e.target.value)}
                style={{ maxWidth: 135 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setBaseStatus(
                    base2Passes.trim() === "8" && base16Passes.trim() === "2"
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify passes
              </Button>
            </Cluster>
            {baseStatus !== "idle" ? (
              <InlineMessage
                role="status"
                variant={baseStatus === "correct" ? "success" : "warning"}
              >
                {baseStatus === "correct"
                  ? "Correct: 255 is 11111111 in binary (8 passes) and FF in hex (2 passes)."
                  : "Hint: 2^8 - 1 = 255 (8 bits), and 16^2 - 1 = 255 (2 hex digits)."}
              </InlineMessage>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Challenge 4: Conceptual Quiz */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Concept Mastery Check"
            badge={
              <Badge
                tone={
                  quizCorrect === RADIX_SORT_PRACTICE_QUESTIONS.length
                    ? "success"
                    : "note"
                }
              >
                {quizCorrect}/{RADIX_SORT_PRACTICE_QUESTIONS.length} verified
              </Badge>
            }
            helpTitle="Radix Sort concepts"
            helpDescription="Test why LSD requires stability per digit pass, base trade-offs, and non-negative integer handling."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {RADIX_SORT_PRACTICE_QUESTIONS.map((question, qIdx) => {
              const chosen = quizAnswers[question.id]
              const answered = chosen !== undefined
              const isCorrect = chosen === question.correctIndex
              return (
                <InsetPanel key={question.id}>
                  <Stack gap={8}>
                    <Text variant="card" as="h3">
                      {qIdx + 1}. {question.prompt}
                    </Text>
                    <Stack gap={4}>
                      {question.options.map((opt, optIdx) => {
                        const isPicked = chosen === optIdx
                        return (
                          <Button
                            key={optIdx}
                            type="button"
                            size="sm"
                            fullWidth
                            variant={isPicked ? "primary" : "outline"}
                            style={{
                              justifyContent: "flex-start",
                              textAlign: "left",
                              height: "auto",
                              paddingBlock: "0.45rem",
                              whiteSpace: "normal",
                            }}
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [question.id]: optIdx,
                              }))
                            }
                          >
                            {opt}
                          </Button>
                        )
                      })}
                    </Stack>
                    {answered ? (
                      <InlineMessage
                        variant={isCorrect ? "success" : "warning"}
                      >
                        {isCorrect ? "Correct: " : "Review: "}
                        {question.explanation}
                      </InlineMessage>
                    ) : null}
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
