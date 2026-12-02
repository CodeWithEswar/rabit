"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  BUCKET_SORT_PRACTICE_QUESTIONS,
  computeBucketBoundaries,
  getBucketIndex,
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

export function BucketSortChallenge() {
  // Challenge 1 (Section 61): val=63, min=12, max=91 (range=80), k=5 -> 3
  const [mapGuess, setMapGuess] = useState("")
  const [mapStatus, setMapStatus] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  )

  // Challenge 2 (Section 62): min=0, max=99 (range=100), k=5 -> Bucket 2 = 40..59
  const [rangeLow, setRangeLow] = useState("")
  const [rangeHigh, setRangeHigh] = useState("")
  const [rangeStatus, setRangeStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 3 (Section 63): [42, 12, 78, 35, 91, 24, 63, 17] -> Bucket 0 = [12, 24, 17]
  const [b0Guess, setB0Guess] = useState("")
  const [b0Status, setB0Status] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  )

  // Challenge 4 (Section 64): Bucket 0 [12, 24, 17] -> next shifted = 24, final = [12, 17, 24]
  const [shiftedGuess, setShiftedGuess] = useState("")
  const [finalLocalGuess, setFinalLocalGuess] = useState("")
  const [localStatus, setLocalStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 5 (Section 65): Quiz
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = BUCKET_SORT_PRACTICE_QUESTIONS.filter(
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
      {/* Challenge 1: Bucket Mapping */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Bucket Mapping Formula"
            helpTitle="Equal-width bucket index calculation"
            helpDescription="Use floor((value - min) * k / range) to map integers cleanly into 0..k-1 buckets."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Given Value = <strong>63</strong>, Minimum = <strong>12</strong>,
              Maximum = <strong>91</strong>, Buckets = <strong>5</strong>,
              compute <code>floor((63 - 12) * 5 / 80)</code>:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Destination bucket guess"
                placeholder="Bucket index (0..4)"
                value={mapGuess}
                onChange={(e) => setMapGuess(e.target.value)}
                style={{ maxWidth: 180 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const expected = getBucketIndex(63, 12, 80, 5)
                  setMapStatus(
                    Number(mapGuess.trim()) === expected
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify bucket
              </Button>
            </Cluster>
            {mapStatus !== "idle" ? (
              <InlineMessage
                role="status"
                variant={mapStatus === "correct" ? "success" : "warning"}
              >
                {mapStatus === "correct"
                  ? "Verified! floor(51 * 5 / 80) = floor(255 / 80) = 3 (Bucket 3)."
                  : "Try again: (63 - 12) * 5 = 255; floor(255 / 80)."}
              </InlineMessage>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Challenge 2: Range Partition Boundaries */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Inclusive Bucket Boundaries"
            helpTitle="Bucket boundary partitioning"
            helpDescription="Compute exact inclusive integer lower and upper bounds for each equal-width partition."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              With Minimum = <strong>0</strong>, Maximum = <strong>99</strong>{" "}
              (range = 100), and <strong>5</strong> equal-width buckets, what
              are the inclusive bounds of Bucket 2?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Bucket 2 lower bound guess"
                placeholder="Lower bound"
                value={rangeLow}
                onChange={(e) => setRangeLow(e.target.value)}
                style={{ maxWidth: 130 }}
              />
              <Input
                aria-label="Bucket 2 upper bound guess"
                placeholder="Upper bound"
                value={rangeHigh}
                onChange={(e) => setRangeHigh(e.target.value)}
                style={{ maxWidth: 130 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const bounds = computeBucketBoundaries(0, 100, 5)[2]!
                  const ok =
                    Number(rangeLow.trim()) === bounds.lowerBound &&
                    Number(rangeHigh.trim()) === bounds.upperBound
                  setRangeStatus(ok ? "correct" : "incorrect")
                }}
              >
                Verify range
              </Button>
            </Cluster>
            {rangeStatus !== "idle" ? (
              <InlineMessage
                role="status"
                variant={rangeStatus === "correct" ? "success" : "warning"}
              >
                {rangeStatus === "correct"
                  ? "Exact match! Bucket 2 spans 40–59."
                  : "Not quite: 5 equal slices over 100 values are 20 integers wide starting at index 0."}
              </InlineMessage>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Challenge 3: Encounter-Order Distribution */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Distribution Encounter Order"
            helpTitle="Encounter-order stability"
            helpDescription="Scatter elements into their target buckets left-to-right to preserve initial relative ordering of duplicates."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Distribute <code>[42, 12, 78, 35, 91, 24, 63, 17]</code> across 5
              buckets (B0 covers <strong>12–27</strong>). Enter B0 in encounter
              order before sorting:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Bucket 0 encounter order guess"
                placeholder="12, 24, 17"
                value={b0Guess}
                onChange={(e) => setB0Guess(e.target.value)}
                style={{ minWidth: "min(100%, 200px)", flex: 1 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const parsed = parseNums(b0Guess)
                  const expected = [12, 24, 17]
                  const ok =
                    parsed.length === expected.length &&
                    parsed.every((v, idx) => v === expected[idx])
                  setB0Status(ok ? "correct" : "incorrect")
                }}
              >
                Check B0
              </Button>
            </Cluster>
            {b0Status !== "idle" ? (
              <InlineMessage
                role="status"
                variant={b0Status === "correct" ? "success" : "warning"}
              >
                {b0Status === "correct"
                  ? "Verified! B0 preserves encounter order [12, 24, 17]."
                  : "Hint: scan left-to-right for values between 12 and 27."}
              </InlineMessage>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Challenge 4: Local Insertion Sort */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 04 · Local Insertion Sort on Bucket 0 [12, 24, 17]"
            helpTitle="Per-bucket local sorting"
            helpDescription="Each bucket is refined locally using Insertion Sort before concatenating all buckets back in order."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              When inserting key <strong>17</strong> into prefix{" "}
              <code>[12, 24]</code>, which element shifts right and what is
              B0&apos;s final sorted order?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Shifted local element guess"
                placeholder="Shifted element"
                value={shiftedGuess}
                onChange={(e) => setShiftedGuess(e.target.value)}
                style={{ maxWidth: 150 }}
              />
              <Input
                aria-label="Final local bucket order guess"
                placeholder="12, 17, 24"
                value={finalLocalGuess}
                onChange={(e) => setFinalLocalGuess(e.target.value)}
                style={{ maxWidth: 190 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const parsed = parseNums(finalLocalGuess)
                  const ok =
                    shiftedGuess.trim() === "24" &&
                    parsed.length === 3 &&
                    parsed[0] === 12 &&
                    parsed[1] === 17 &&
                    parsed[2] === 24
                  setLocalStatus(ok ? "correct" : "incorrect")
                }}
              >
                Verify local sort
              </Button>
            </Cluster>
            {localStatus !== "idle" ? (
              <InlineMessage
                role="status"
                variant={localStatus === "correct" ? "success" : "warning"}
              >
                {localStatus === "correct"
                  ? "Verified! 24 > 17 shifts right so 17 inserts into local[1], yielding [12, 17, 24]."
                  : "Hint: compare key 17 backward against 24 first, then 12."}
              </InlineMessage>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Challenge 5: Conceptual Quiz */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Concept Mastery Check"
            badge={
              <Badge
                tone={
                  quizCorrect === BUCKET_SORT_PRACTICE_QUESTIONS.length
                    ? "success"
                    : "note"
                }
              >
                {quizCorrect}/{BUCKET_SORT_PRACTICE_QUESTIONS.length} verified
              </Badge>
            }
            helpTitle="Bucket Sort concepts"
            helpDescription="Verify asymptotic distribution assumptions, uniform vs skewed bucket load, and stability."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {BUCKET_SORT_PRACTICE_QUESTIONS.map((q, idx) => {
              const chosen = quizAnswers[q.id]
              const answered = chosen !== undefined
              const isCorrect = chosen === q.correctIndex
              return (
                <InsetPanel key={q.id}>
                  <Stack gap={8}>
                    <Text variant="card" as="h3">
                      {idx + 1}. {q.prompt}
                    </Text>
                    <Stack gap={4}>
                      {q.options.map((opt, optIdx) => (
                        <Button
                          key={optIdx}
                          type="button"
                          size="sm"
                          fullWidth
                          variant={chosen === optIdx ? "primary" : "outline"}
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
                              [q.id]: optIdx,
                            }))
                          }
                        >
                          {opt}
                        </Button>
                      ))}
                    </Stack>
                    {answered ? (
                      <InlineMessage
                        variant={isCorrect ? "success" : "warning"}
                      >
                        {isCorrect ? "Correct: " : "Review: "}
                        {q.explanation}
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
