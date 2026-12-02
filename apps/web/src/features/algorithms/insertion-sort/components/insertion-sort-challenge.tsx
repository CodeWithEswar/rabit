"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  INSERTION_SORT_GUIDED_INPUT,
  INSERTION_SORT_PRACTICE_QUESTIONS,
  insertionSortAlgorithm,
  reconstructStateAtStep,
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

interface InsertionSlotPuzzle {
  id: string
  label: string
  prefix: readonly { value: number; tag?: string }[]
  keyValue: number
  keyTag?: string
  correctSlot: number
  explanation: string
}

const SLOT_PUZZLES: readonly InsertionSlotPuzzle[] = [
  {
    id: "slot-mid",
    label: "Middle insertion",
    prefix: [{ value: 11 }, { value: 25 }, { value: 34 }, { value: 64 }],
    keyValue: 22,
    correctSlot: 1,
    explanation:
      "64, 34, and 25 are all strictly greater than 22 and shift right. 11 ≤ 22 stops scanning, placing key 22 at index [1].",
  },
  {
    id: "slot-dup",
    label: "Duplicate key (stability)",
    prefix: [
      { value: 12 },
      { value: 25, tag: "A" },
      { value: 25, tag: "B" },
      { value: 40 },
    ],
    keyValue: 25,
    keyTag: "C",
    correctSlot: 3,
    explanation:
      "40 > 25C shifts right, then 25B > 25C is false because Insertion Sort uses strict >. Scanning stops so 25C inserts after 25B at [3].",
  },
  {
    id: "slot-zero",
    label: "Smallest element (beginning)",
    prefix: [{ value: 14 }, { value: 28 }, { value: 39 }],
    keyValue: 5,
    correctSlot: 0,
    explanation:
      "Every predecessor in the prefix is greater than 5; j reaches -1 and key 5 inserts at index [0].",
  },
]

export function InsertionSortChallenge() {
  const canonicalTrace = useMemo(() => {
    const out = generateExecutionTrace(insertionSortAlgorithm, {
      values: [...INSERTION_SORT_GUIDED_INPUT],
    })
    return out.ok ? out.trace : null
  }, [])

  const comparisonChallenges = useMemo(() => {
    if (!canonicalTrace) return []
    return canonicalTrace.events
      .map((evt, idx) => ({ evt, idx }))
      .filter(({ evt }) => evt.type === "element.compare")
      .map(({ evt, idx }) => {
        if (evt.type !== "element.compare") return null
        const pre = reconstructStateAtStep(
          canonicalTrace,
          applyUniversalEvent,
          idx - 1,
        ).state
        const shouldShift = evt.payload.leftValue > evt.payload.rightValue
        return {
          stepIdx: idx,
          predIndex: evt.payload.leftIndex,
          predValue: evt.payload.leftValue,
          keyValue: evt.payload.rightValue,
          holeIndex: pre.holeIndex,
          shouldShift,
          slots: pre.slots,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  }, [canonicalTrace])

  // 1) Shift vs Insert prediction challenge
  const [shiftIdx, setShiftIdx] = useState(0)
  const [shiftChoice, setShiftChoice] = useState<
    "shift" | "insert" | "swap" | null
  >(null)
  const [shiftStats, setShiftStats] = useState({ attempts: 0, correct: 0 })
  const currentStepChallenge = comparisonChallenges[shiftIdx]

  const submitShiftChoice = (choice: "shift" | "insert" | "swap") => {
    if (!currentStepChallenge || shiftChoice !== null) return
    setShiftChoice(choice)
    const ok =
      (choice === "shift" && currentStepChallenge.shouldShift) ||
      (choice === "insert" && !currentStepChallenge.shouldShift)
    setShiftStats((prev) => ({
      attempts: prev.attempts + 1,
      correct: prev.correct + (ok ? 1 : 0),
    }))
  }

  // 2) Insertion-position puzzle
  const [puzzleIdx, setPuzzleIdx] = useState(0)
  const [slotPick, setSlotPick] = useState<number | null>(null)
  const currentPuzzle = SLOT_PUZZLES[puzzleIdx]!

  // 3) Pass 2 shift count & array state prediction on [5, 2, 4, 6, 1, 3]
  // Pass 1 yields [2, 5, 4, 6, 1, 3], Pass 2 inserts key=4 -> [2, 4, 5, 6, 1, 3] (1 shift)
  const pass2Row = canonicalTrace?.finalState.passMatrixRows[2]
  const expectedPass2Shifts = pass2Row?.shiftsInPass ?? 1
  const expectedPass2Array = pass2Row?.values ?? [2, 4, 5, 6, 1, 3]
  const [shiftCountGuess, setShiftCountGuess] = useState("")
  const [pass2Guess, setPass2Guess] = useState<string[]>([
    "2",
    "5",
    "4",
    "6",
    "1",
    "3",
  ])
  const [pass2Result, setPass2Result] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  const handleCheckPass2 = () => {
    const parsedShifts = Number(shiftCountGuess.trim())
    const parsedArr = pass2Guess.map((s) => Number(s.trim()))
    const ok =
      Number.isInteger(parsedShifts) &&
      parsedShifts === expectedPass2Shifts &&
      parsedArr.length === expectedPass2Array.length &&
      parsedArr.every(
        (v, i) => Number.isInteger(v) && v === expectedPass2Array[i],
      )
    setPass2Result(ok ? "correct" : "incorrect")
  }

  // 4) Complexity & stability quiz
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizAnsweredCount = Object.keys(quizAnswers).length
  const quizCorrectCount = INSERTION_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16}>
      {/* Practice 01: Shift vs Insert prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Predict shift vs insertion step"
            as="h2"
            badge={
              <Badge tone="note">
                Score: {shiftStats.correct} / {shiftStats.attempts}
              </Badge>
            }
            helpTitle="Practice 01 · Shift decision"
            helpDescription="Decide whether the compared prefix item a[j] is strictly greater than key (requiring a rightward shift) or <= key (ending the scan so key drops in)."
          />
        </CardHeader>
        <CardContent>
          {currentStepChallenge && (
            <Stack gap={12}>
              <Cluster gap={8} style={{ alignItems: "center" }}>
                {currentStepChallenge.slots.map((slot, idx) => {
                  const isPred = idx === currentStepChallenge.predIndex
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: "0.4rem 0.68rem",
                        borderRadius: "8px",
                        border: !slot
                          ? "1.5px dashed var(--border-strong)"
                          : isPred
                            ? "2px solid var(--viz-state-compare)"
                            : "1px solid var(--border)",
                        fontVariantNumeric: "tabular-nums",
                        fontWeight: isPred ? 700 : 500,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.66rem",
                          color: "var(--text-secondary)",
                          display: "block",
                        }}
                      >
                        [{idx}] {!slot ? "HOLE" : isPred ? "j" : ""}
                      </span>
                      {slot ? slot.value : "—"}
                    </div>
                  )
                })}
                <Badge tone="note">
                  Held key: {currentStepChallenge.keyValue}
                </Badge>
              </Cluster>

              <Text variant="small" as="p" style={{ margin: 0 }}>
                Held key <code>{currentStepChallenge.keyValue}</code> vs
                predecessor{" "}
                <code>
                  a[{currentStepChallenge.predIndex}] ={" "}
                  {currentStepChallenge.predValue}
                </code>
                . What should happen next?
              </Text>

              <Cluster gap={8}>
                <Button
                  size="sm"
                  variant={shiftChoice === "shift" ? "primary" : "outline"}
                  disabled={shiftChoice !== null}
                  onClick={() => submitShiftChoice("shift")}
                >
                  Shift {currentStepChallenge.predValue} one position right
                </Button>
                <Button
                  size="sm"
                  variant={shiftChoice === "insert" ? "primary" : "outline"}
                  disabled={shiftChoice !== null}
                  onClick={() => submitShiftChoice("insert")}
                >
                  Insert the key immediately
                </Button>
                <Button
                  size="sm"
                  variant={shiftChoice === "swap" ? "primary" : "outline"}
                  disabled={shiftChoice !== null}
                  onClick={() => submitShiftChoice("swap")}
                >
                  Swap the key with {currentStepChallenge.predValue}
                </Button>
                {shiftChoice !== null && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setShiftChoice(null)
                      setShiftIdx((i) => (i + 1) % comparisonChallenges.length)
                    }}
                  >
                    Next step →
                  </Button>
                )}
              </Cluster>

              {shiftChoice !== null && (
                <InlineMessage
                  role="status"
                  variant={
                    (shiftChoice === "shift" &&
                      currentStepChallenge.shouldShift) ||
                    (shiftChoice === "insert" &&
                      !currentStepChallenge.shouldShift)
                      ? "success"
                      : "warning"
                  }
                >
                  {shiftChoice === "swap"
                    ? "Incorrect — canonical Insertion Sort holds key in a variable and shifts right (1 write), avoiding 3-write swaps."
                    : currentStepChallenge.shouldShift
                      ? `Rule check: ${currentStepChallenge.predValue} > ${currentStepChallenge.keyValue}, so shift ${currentStepChallenge.predValue} right and move the hole left.`
                      : `Rule check: ${currentStepChallenge.predValue} ≤ ${currentStepChallenge.keyValue}, so stop shifting and insert ${currentStepChallenge.keyValue} into the open slot.`}
                </InlineMessage>
              )}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Practice 02: Insertion position finder (keyboard accessible) */}
      <Card variant="framed">
        <CardHeader>
          <Stack gap={8} style={{ width: "100%" }}>
            <AlgorithmCardHeader
              title={currentPuzzle.label}
              as="h2"
              helpTitle="Practice 02 · Insertion-position discovery"
              helpDescription="Find the exact stable insertion slot where all prefix items to the left are <= key and shifted elements move right."
            />
            <Cluster gap={8}>
              {SLOT_PUZZLES.map((p, idx) => (
                <Button
                  key={p.id}
                  size="sm"
                  variant={puzzleIdx === idx ? "primary" : "outline"}
                  onClick={() => {
                    setPuzzleIdx(idx)
                    setSlotPick(null)
                  }}
                >
                  Case {idx + 1}
                </Button>
              ))}
            </Cluster>
          </Stack>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Sorted prefix{" "}
              <code>
                [
                {currentPuzzle.prefix
                  .map((x) => `${x.value}${x.tag ?? ""}`)
                  .join(", ")}
                ]
              </code>
              , held key{" "}
              <code>
                {currentPuzzle.keyValue}
                {currentPuzzle.keyTag ?? ""}
              </code>
              . Select the final stable insertion index:
            </Text>

            <Cluster gap={8}>
              {Array.from(
                { length: currentPuzzle.prefix.length + 1 },
                (_, slotIdx) => (
                  <Button
                    key={slotIdx}
                    size="sm"
                    variant={slotPick === slotIdx ? "primary" : "outline"}
                    onClick={() => setSlotPick(slotIdx)}
                  >
                    Slot [{slotIdx}]
                  </Button>
                ),
              )}
            </Cluster>

            {slotPick !== null && (
              <InlineMessage
                role="status"
                variant={
                  slotPick === currentPuzzle.correctSlot ? "success" : "warning"
                }
              >
                {slotPick === currentPuzzle.correctSlot
                  ? "Correct! "
                  : `Expected slot [${currentPuzzle.correctSlot}]. `}
                {currentPuzzle.explanation}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 03: Shift count & Pass 2 prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Shift count & Pass 2 state prediction"
            helpTitle="Trace Pass 2 shifts"
            helpDescription="Count every element strictly greater than key = 4 to its left, shift them right one slot, and insert 4 into the vacated gap."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              After Pass 1 on <code>[5, 2, 4, 6, 1, 3]</code>, the array is{" "}
              <code>[2, 5, 4, 6, 1, 3]</code>. Now Pass 2 extracts{" "}
              <code>key = a[2] = 4</code>. How many elements shift right, and
              what is the resulting array?
            </Text>

            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Text variant="small" as="span">
                Shifts in Pass 2:
              </Text>
              <Input
                aria-label="Pass 2 shift count guess"
                value={shiftCountGuess}
                onChange={(e) => {
                  setPass2Result("idle")
                  setShiftCountGuess(e.target.value)
                }}
                style={{ width: "64px", textAlign: "center" }}
              />
            </Cluster>

            <Cluster gap={8} style={{ alignItems: "center" }}>
              {pass2Guess.map((cell, idx) => (
                <Input
                  key={idx}
                  aria-label={`Pass 2 predicted slot ${idx}`}
                  value={cell}
                  onChange={(e) => {
                    setPass2Result("idle")
                    setPass2Guess((prev) =>
                      prev.map((v, i) => (i === idx ? e.target.value : v)),
                    )
                  }}
                  style={{ width: "56px", textAlign: "center" }}
                />
              ))}
              <Button size="sm" variant="primary" onClick={handleCheckPass2}>
                Verify prediction
              </Button>
            </Cluster>

            {pass2Result !== "idle" && (
              <InlineMessage
                role="status"
                variant={pass2Result === "correct" ? "success" : "warning"}
              >
                {pass2Result === "correct"
                  ? `Exact match! Only 5 (> 4) shifts right (1 shift), leaving [${expectedPass2Array.join(", ")}].`
                  : "Not quite — only 5 is greater than 4 (1 shift), moving 5 to index 2 and inserting 4 at index 1."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 04: Complexity & stability knowledge check */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title={`Insertion Sort check (${quizCorrectCount}/${INSERTION_SORT_PRACTICE_QUESTIONS.length})`}
            as="h2"
            badge={
              <Badge tone="note">
                Answered: {quizAnsweredCount} /{" "}
                {INSERTION_SORT_PRACTICE_QUESTIONS.length}
              </Badge>
            }
            helpTitle="Practice 04 · Complexity assessment"
            helpDescription="Check adaptivity on nearly-sorted inputs Θ(n + d), quadratic worst-case shifting Θ(n²), and stability."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {INSERTION_SORT_PRACTICE_QUESTIONS.map((q, qIdx) => {
              const chosen = quizAnswers[q.id]
              return (
                <InsetPanel key={q.id}>
                  <Stack gap={8}>
                    <Cluster gap={8}>
                      <Badge tone="note">
                        Q{qIdx + 1} · {q.topic}
                      </Badge>
                    </Cluster>
                    <Text variant="card" as="h3">
                      {q.prompt}
                    </Text>
                    <Stack gap={4}>
                      {q.options.map((opt, optIdx) => (
                        <Button
                          key={optIdx}
                          size="sm"
                          fullWidth
                          variant={
                            chosen === optIdx
                              ? optIdx === q.correctIndex
                                ? "primary"
                                : "outline"
                              : "outline"
                          }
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
                      ))}
                    </Stack>
                    {chosen !== undefined && (
                      <InlineMessage
                        role="status"
                        variant={
                          chosen === q.correctIndex ? "success" : "warning"
                        }
                      >
                        {chosen === q.correctIndex ? "Correct — " : "Review — "}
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
