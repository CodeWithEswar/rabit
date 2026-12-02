"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  getGapGroups,
  parseCustomGapSequence,
  SHELL_SORT_PRACTICE_QUESTIONS,
  shellGaps,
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

export function ShellSortChallenge() {
  // Challenge 1: Predict first gap under Shell halving for n = 12 -> 6
  const [firstGapGuess, setFirstGapGuess] = useState("")
  const [firstGapStatus, setFirstGapStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 2: Trace G1 group indices for n = 8, gap = 3 -> 1, 4, 7
  const [groupGuess, setGroupGuess] = useState("")
  const [groupStatus, setGroupStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 3: Predict shift destination when j = 6, gap = 4 -> 6 (from index 2 -> 6, hole -> 2)
  const [shiftDestGuess, setShiftDestGuess] = useState("")
  const [holeAfterGuess, setHoleAfterGuess] = useState("")
  const [shiftStatus, setShiftStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 4: Custom gap sequence validation + [1] equivalence check
  const [customGapGuess, setCustomGapGuess] = useState("")
  const [customStatus, setCustomStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 5: Conceptual MCQs
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrect = SHELL_SORT_PRACTICE_QUESTIONS.filter(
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
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Predict Initial Gap"
            helpTitle="Donald Shell's halving schedule"
            helpDescription="Initial gap begins at floor(n / 2) and halves repeatedly until reaching h = 1."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              For an array of length <code>n = 12</code> using Donald
              Shell&apos;s halving schedule, what is the{" "}
              <strong>first gap</strong> processed?
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="First gap guess for n=12"
                placeholder="First gap"
                value={firstGapGuess}
                onChange={(e) => setFirstGapGuess(e.target.value)}
                style={{ maxWidth: 160 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const expected = shellGaps(12)[0]
                  setFirstGapStatus(
                    Number(firstGapGuess.trim()) === expected
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify gap
              </Button>
            </Cluster>
            {firstGapStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={firstGapStatus === "correct" ? "success" : "warning"}
              >
                {firstGapStatus === "correct"
                  ? "Correct! floor(12 / 2) = 6, giving full schedule [6, 3, 1]."
                  : "Not quite — Shell halving begins at floor(12 / 2)."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Congruence Group Membership"
            helpTitle="Gapped congruence classes"
            helpDescription="For gap h, indices belong to group G_r when index mod h == r, forming interleaved slices."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              For <code>n = 8</code> and gap <code>h = 3</code>, list the array
              indices belonging to <code>G1</code> (where{" "}
              <code>i mod 3 = 1</code>) in ascending order:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Group G1 indices guess"
                placeholder="e.g. 1, 4, 7"
                value={groupGuess}
                onChange={(e) => setGroupGuess(e.target.value)}
                style={{ maxWidth: 220 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const expected = getGapGroups(8, 3)[1] ?? []
                  const parsed = parseNums(groupGuess)
                  setGroupStatus(
                    parsed.length === expected.length &&
                      parsed.every((v, i) => v === expected[i])
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Verify indices
              </Button>
            </Cluster>
            {groupStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={groupStatus === "correct" ? "success" : "warning"}
              >
                {groupStatus === "correct"
                  ? "Exact match! G1 contains indices [1, 4, 7] separated cleanly by stride 3."
                  : "Check indices starting at remainder 1 and stepping +3 up to 7."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Long-Distance Shift Target"
            helpTitle="Gapped shift semantics"
            helpDescription="A larger element at a[j - gap] shifts by stride gap into slot j, sliding the logical hole leftward."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              With active gap <code>h = 4</code>, logical hole at{" "}
              <code>j = 6</code>, and <code>a[2] = 7 &gt; key = 4</code>: where
              is <code>7</code> shifted, and where does the hole move next?
            </Text>
            <Cluster gap={8} style={{ flexWrap: "wrap", alignItems: "center" }}>
              <Input
                aria-label="Shift destination index guess"
                placeholder="Shifted into index"
                value={shiftDestGuess}
                onChange={(e) => setShiftDestGuess(e.target.value)}
                style={{ maxWidth: 165 }}
              />
              <Input
                aria-label="Next logical hole index guess"
                placeholder="Next hole index"
                value={holeAfterGuess}
                onChange={(e) => setHoleAfterGuess(e.target.value)}
                style={{ maxWidth: 165 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const ok =
                    Number(shiftDestGuess.trim()) === 6 &&
                    Number(holeAfterGuess.trim()) === 2
                  setShiftStatus(ok ? "correct" : "incorrect")
                }}
              >
                Verify shift
              </Button>
            </Cluster>
            {shiftStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={shiftStatus === "correct" ? "success" : "warning"}
              >
                {shiftStatus === "correct"
                  ? "Spot on! a[2] moves to a[6] and j becomes 6 - 4 = 2."
                  : "Recall: a[j] = a[j - gap] fills index j (6), opening index j - gap (2)."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 04 · Insertion Sort Equivalence Sequence"
            helpTitle="Sequence [1] special case"
            helpDescription="A gap sequence of [1] runs adjacent-only comparisons, matching standard Insertion Sort step-for-step."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Enter the <strong>custom gap sequence</strong> for an 8-element
              array that makes Shell Sort execute identically (same comparisons
              &amp; shifts) to standard Insertion Sort:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Insertion equivalence gap sequence"
                placeholder="Gap list"
                value={customGapGuess}
                onChange={(e) => setCustomGapGuess(e.target.value)}
                style={{ maxWidth: 180 }}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const parsed = parseCustomGapSequence(customGapGuess, 8)
                  setCustomStatus(
                    parsed.ok &&
                      parsed.gaps.length === 1 &&
                      parsed.gaps[0] === 1
                      ? "correct"
                      : "incorrect",
                  )
                }}
              >
                Check schedule
              </Button>
            </Cluster>
            {customStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={customStatus === "correct" ? "success" : "warning"}
              >
                {customStatus === "correct"
                  ? "Verified! Gap sequence [1] reduces every loop directly to adjacent j - 1 comparisons."
                  : "Try a single valid positive gap ending at 1."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 05 · Concept Check Quiz"
            meta={`Score: ${quizCorrect}/${SHELL_SORT_PRACTICE_QUESTIONS.length}`}
            helpTitle="Shell Sort concepts"
            helpDescription="Test h-sorting invariants, instability over long strides, and gap-sequence complexity differences."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={16}>
            {SHELL_SORT_PRACTICE_QUESTIONS.map((q) => {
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
