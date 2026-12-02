"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  COUNTING_SORT_PRACTICE_QUESTIONS,
  mapValueToCountIndex,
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

export function CountingSortChallenge() {
  // Challenge 1: Frequency prediction on [3, 1, 3, 2, 1] -> [2, 1, 2]
  const [freqGuess, setFreqGuess] = useState("")
  const [freqStatus, setFreqStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 2: Prefix sum on [2, 1, 3, 0, 2] -> [2, 3, 6, 6, 8]
  const [prefixGuess, setPrefixGuess] = useState("")
  const [prefixStatus, setPrefixStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 3: Negative offset index (min = -5, val = -2 -> 3)
  const [offsetGuess, setOffsetGuess] = useState("")
  const [offsetStatus, setOffsetStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 4: Output position prediction (key 3, min 1, count = [1, 3, 5, 6] -> countIndex 2, outputIndex 4)
  const [countIdxGuess, setCountIdxGuess] = useState("")
  const [outputPosChoice, setOutputPosChoice] = useState<number | null>(null)

  // Challenge 5: Quiz answers
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrectCount = COUNTING_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  function parseCsvInts(raw: string): number[] {
    return raw
      .split(/[\s,[\]]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
  }

  return (
    <Stack gap={16}>
      {/* Practice 01: Frequency prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Frequency array prediction"
            helpTitle="Counting frequencies"
            helpDescription="Tally each key value using offset j = value - min so keys map into 0..k-1 count buckets."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              For input <code>[3, 1, 3, 2, 1]</code> (keys <code>1, 2, 3</code>{" "}
              with <code>min = 1</code>), compute the 3-element frequency array:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Frequency array guess"
                value={freqGuess}
                onChange={(e) => {
                  setFreqStatus("idle")
                  setFreqGuess(e.target.value)
                }}
                placeholder="e.g. 2, 1, 2"
                style={{ width: "min(100%, 165px)" }}
              />
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  const parsed = parseCsvInts(freqGuess)
                  const ok =
                    parsed.length === 3 &&
                    parsed[0] === 2 &&
                    parsed[1] === 1 &&
                    parsed[2] === 2
                  setFreqStatus(ok ? "correct" : "incorrect")
                }}
              >
                Verify frequencies
              </Button>
            </Cluster>
            {freqStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={freqStatus === "correct" ? "success" : "warning"}
              >
                {freqStatus === "correct"
                  ? "Verified! Keys [1, 2, 3] appear [2, 1, 2] times respectively (sum = 5)."
                  : "Hint: Key 1 occurs twice, key 2 occurs once, key 3 occurs twice -> [2, 1, 2]."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 02: Prefix sum prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Cumulative prefix calculation"
            helpTitle="Prefix sum accumulation"
            helpDescription="Running sums count[j] += count[j - 1] give exact 1-based ending positions in the output array."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Transform frequency buffer <code>[2, 1, 3, 0, 2]</code> into its
              cumulative prefix array:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Prefix sum array guess"
                value={prefixGuess}
                onChange={(e) => {
                  setPrefixStatus("idle")
                  setPrefixGuess(e.target.value)
                }}
                placeholder="e.g. 2, 3, 6, 6, 8"
                style={{ width: "min(100%, 190px)" }}
              />
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  const parsed = parseCsvInts(prefixGuess)
                  const expected = [2, 3, 6, 6, 8]
                  const ok =
                    parsed.length === expected.length &&
                    parsed.every((v, idx) => v === expected[idx])
                  setPrefixStatus(ok ? "correct" : "incorrect")
                }}
              >
                Verify prefix
              </Button>
            </Cluster>
            {prefixStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={prefixStatus === "correct" ? "success" : "warning"}
              >
                {prefixStatus === "correct"
                  ? "Verified! Running cumulative totals are [2, 3, 6, 6, 8], ending at total n = 8."
                  : "Hint: count[j] += count[j - 1] -> [2, 2+1=3, 3+3=6, 6+0=6, 6+2=8]."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 03: Negative offset calculation */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Negative-value offset index"
            helpTitle="Signed integer offset mapping"
            helpDescription="Subtract min from every element so negative values shift into valid non-negative array indices."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              If <code>min = -5</code> and current element value is{" "}
              <code>-2</code>, calculate its non-negative count buffer index:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Negative offset index guess"
                value={offsetGuess}
                onChange={(e) => {
                  setOffsetStatus("idle")
                  setOffsetGuess(e.target.value)
                }}
                placeholder="count index"
                style={{ width: "min(100%, 140px)" }}
              />
              <Button
                size="sm"
                variant="primary"
                onClick={() =>
                  setOffsetStatus(
                    Number(offsetGuess.trim()) === mapValueToCountIndex(-2, -5)
                      ? "correct"
                      : "incorrect",
                  )
                }
              >
                Check offset
              </Button>
            </Cluster>
            {offsetStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={offsetStatus === "correct" ? "success" : "warning"}
              >
                {offsetStatus === "correct"
                  ? "Exact match! -2 - (-5) = 3."
                  : "Hint: countIndex = value - min = (-2) - (-5) = 3."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 04: Predict output position */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 04 · Predict output position"
            helpTitle="Right-to-left placement index"
            helpDescription="Look up count[value - min] during the backward pass, place at output[count[j] - 1], and decrement."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              With cumulative buffer <code>count = [1, 3, 5, 6]</code> and{" "}
              <code>minimum = 1</code>, where is current element <code>3</code>{" "}
              placed?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Output challenge count index guess"
                value={countIdxGuess}
                onChange={(e) => setCountIdxGuess(e.target.value)}
                placeholder="countIndex (e.g. 2)"
                style={{ width: "min(100%, 160px)" }}
              />
              {[2, 3, 4, 5].map((pos) => (
                <Button
                  key={pos}
                  size="sm"
                  variant={outputPosChoice === pos ? "primary" : "outline"}
                  onClick={() => setOutputPosChoice(pos)}
                >
                  Output index {pos}
                </Button>
              ))}
            </Cluster>
            {outputPosChoice !== null && (
              <InlineMessage
                role="status"
                variant={
                  outputPosChoice === 4 && Number(countIdxGuess.trim()) === 2
                    ? "success"
                    : "warning"
                }
              >
                {outputPosChoice === 4 && Number(countIdxGuess.trim()) === 2
                  ? "Exact match! countIndex = 3 - 1 = 2, count[2] = 5 -> output position = 5 - 1 = 4."
                  : "Compute j = 3 - 1 = 2, inspect count[2] = 5, then destination = 5 - 1 = 4."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 05: Stability & Concepts Quiz */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 05 · Stability & complexity verification"
            badge={
              <Badge
                tone={
                  quizCorrectCount === COUNTING_SORT_PRACTICE_QUESTIONS.length
                    ? "success"
                    : "note"
                }
              >
                {quizCorrectCount} / {COUNTING_SORT_PRACTICE_QUESTIONS.length}{" "}
                verified
              </Badge>
            }
            helpTitle="Counting Sort concepts"
            helpDescription="Test why backward iteration preserves equal-key order and when Θ(n + k) outperforms comparison sorts."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {COUNTING_SORT_PRACTICE_QUESTIONS.map((q) => {
              const chosen = quizAnswers[q.id]
              const isCorrect = chosen === q.correctIndex
              return (
                <InsetPanel key={q.id}>
                  <Stack gap={8}>
                    <Text variant="card" as="h3">
                      {q.prompt}
                    </Text>
                    <Stack gap={4}>
                      {q.options.map((opt, idx) => (
                        <Button
                          key={opt}
                          type="button"
                          size="sm"
                          fullWidth
                          variant={chosen === idx ? "primary" : "outline"}
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))
                          }
                          style={{
                            justifyContent: "flex-start",
                            textAlign: "left",
                            height: "auto",
                            paddingBlock: "0.45rem",
                            whiteSpace: "normal",
                          }}
                        >
                          {opt}
                        </Button>
                      ))}
                    </Stack>
                    {chosen !== undefined && (
                      <InlineMessage
                        variant={isCorrect ? "success" : "warning"}
                      >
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
