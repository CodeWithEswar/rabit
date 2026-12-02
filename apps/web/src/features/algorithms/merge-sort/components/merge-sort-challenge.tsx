"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import { MERGE_SORT_PRACTICE_QUESTIONS } from "@rabit/algorithm-engine"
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

export function MergeSortChallenge() {
  // 1) Half-open midpoint puzzle: lo = 2, hi = 9 -> mid = 5, Left [2, 5), Right [5, 9)
  const [midGuess, setMidGuess] = useState("")
  const [leftHiGuess, setLeftHiGuess] = useState("")
  const [rightLoGuess, setRightLoGuess] = useState("")
  const [splitResult, setSplitResult] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  const checkMidpoint = () => {
    const m = Number(midGuess.trim())
    const lh = Number(leftHiGuess.trim())
    const rl = Number(rightLoGuess.trim())
    const ok = m === 5 && lh === 5 && rl === 5
    setSplitResult(ok ? "correct" : "incorrect")
  }

  // 2) Interactive Merge Prediction Challenge (Section 04 + Section 70 stability tie!)
  const [leftItems] = useState([
    { id: "cL0", val: 12, tag: "" },
    { id: "cL1", val: 25, tag: "A" },
    { id: "cL2", val: 64, tag: "" },
  ])
  const [rightItems] = useState([
    { id: "cR0", val: 11, tag: "" },
    { id: "cR1", val: 25, tag: "B" },
    { id: "cR2", val: 90, tag: "" },
  ])
  const [iPtr, setIPtr] = useState(0)
  const [jPtr, setJPtr] = useState(0)
  const [mergedOut, setMergedOut] = useState<string[]>([])
  const [mergeFeedback, setMergeFeedback] = useState<string | null>(null)
  const [mergeOkCount, setMergeOkCount] = useState(0)

  const leftRem = leftItems.slice(iPtr)
  const rightRem = rightItems.slice(jPtr)
  const mergeComplete = leftRem.length === 0 && rightRem.length === 0

  const handlePredictPick = (side: "left" | "right") => {
    if (mergeComplete) return
    const lHead = leftItems[iPtr]
    const rHead = rightItems[jPtr]

    // Expected canonical pick (left <= right; or whichever side still has elements)
    let expectedSide: "left" | "right"
    if (lHead && rHead) {
      expectedSide = lHead.val <= rHead.val ? "left" : "right"
    } else {
      expectedSide = lHead ? "left" : "right"
    }

    if (side !== expectedSide) {
      if (lHead && rHead && lHead.val === rHead.val) {
        setMergeFeedback(
          `Tie stability rule: both heads equal 25 — select left (${lHead.val}${lHead.tag}) before right (${rHead.val}${rHead.tag}) so relative order is preserved.`,
        )
      } else {
        setMergeFeedback(
          `Not quite — compare current heads (${lHead?.val ?? "exhausted"} vs ${rHead?.val ?? "exhausted"}) and choose the ${expectedSide} head.`,
        )
      }
      return
    }

    const picked = expectedSide === "left" ? lHead! : rHead!
    setMergedOut((prev) => [...prev, `${picked.val}${picked.tag}`])
    if (expectedSide === "left") setIPtr((p) => p + 1)
    else setJPtr((p) => p + 1)
    setMergeOkCount((c) => c + 1)
    setMergeFeedback(
      lHead && rHead && lHead.val === rHead.val
        ? `Correct tie choice! Selected left ${picked.val}${picked.tag} via left[i] <= right[j] to maintain stability.`
        : `Correct! Moved ${picked.val}${picked.tag} from ${expectedSide} buffer to merged output.`,
    )
  }

  // 3) Quiz assessment
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrectCount = MERGE_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  return (
    <Stack gap={16}>
      {/* Practice 01: Midpoint & half-open split */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Half-open [lo, hi) split calculation"
            helpTitle="Calculating half-open midpoints"
            helpDescription="Split [lo, hi) at mid = lo + floor((hi - lo) / 2) into left [lo, mid) and right [mid, hi)."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Given subrange <code>[lo = 2, hi = 9)</code>, calculate{" "}
              <code>mid = lo + floor((hi - lo) / 2)</code> and the child
              boundaries:
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  fontSize: "0.8rem",
                }}
              >
                <span>mid =</span>
                <Input
                  aria-label="Midpoint value guess"
                  value={midGuess}
                  onChange={(e) => {
                    setSplitResult("idle")
                    setMidGuess(e.target.value)
                  }}
                  style={{ width: "60px", textAlign: "center" }}
                />
              </label>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  fontSize: "0.8rem",
                }}
              >
                <span>Left [2, hi):</span>
                <Input
                  aria-label="Left child hi bound"
                  value={leftHiGuess}
                  onChange={(e) => {
                    setSplitResult("idle")
                    setLeftHiGuess(e.target.value)
                  }}
                  style={{ width: "60px", textAlign: "center" }}
                />
              </label>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  fontSize: "0.8rem",
                }}
              >
                <span>Right [lo, 9):</span>
                <Input
                  aria-label="Right child lo bound"
                  value={rightLoGuess}
                  onChange={(e) => {
                    setSplitResult("idle")
                    setRightLoGuess(e.target.value)
                  }}
                  style={{ width: "60px", textAlign: "center" }}
                />
              </label>
              <Button size="sm" variant="primary" onClick={checkMidpoint}>
                Verify split
              </Button>
            </Cluster>
            {splitResult !== "idle" && (
              <InlineMessage
                role="status"
                variant={splitResult === "correct" ? "success" : "warning"}
              >
                {splitResult === "correct"
                  ? "Exact match! mid = 2 + floor(7 / 2) = 5 -> Left [2, 5) (3 items) and Right [5, 9) (4 items)."
                  : "Hint: hi - lo = 7, floor(7 / 2) = 3, so mid = 2 + 3 = 5. Left is [2, 5) and Right is [5, 9)."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 02: Interactive Merge & Stability Tie Challenge */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Step through merging [12, 25A, 64] + [11, 25B, 90]"
            as="h2"
            badge={
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setIPtr(0)
                  setJPtr(0)
                  setMergedOut([])
                  setMergeFeedback(null)
                  setMergeOkCount(0)
                }}
              >
                Reset merge
              </Button>
            }
            helpTitle="Practice 02 · Interactive merge & tie stability"
            helpDescription="When head values are equal (25A vs 25B), always pull from the left buffer first (left[i] <= right[j]) to preserve stability."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-merge-buffers-grid">
              <div className="rabit-merge-buffer-card" data-side="left">
                <span className="rabit-algo-kicker">
                  Left buffer (i = {iPtr})
                </span>
                <div className="rabit-merge-buffer-cells">
                  {leftItems.map((el, idx) => (
                    <div
                      key={el.id}
                      className="rabit-merge-slot"
                      data-state={
                        idx === iPtr
                          ? "head"
                          : idx < iPtr
                            ? "consumed"
                            : "ready"
                      }
                    >
                      <div className="rabit-merge-slot-box">
                        {el.val}
                        {el.tag}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rabit-merge-buffer-card" data-side="right">
                <span className="rabit-algo-kicker">
                  Right buffer (j = {jPtr})
                </span>
                <div className="rabit-merge-buffer-cells">
                  {rightItems.map((el, idx) => (
                    <div
                      key={el.id}
                      className="rabit-merge-slot"
                      data-state={
                        idx === jPtr
                          ? "head"
                          : idx < jPtr
                            ? "consumed"
                            : "ready"
                      }
                    >
                      <div className="rabit-merge-slot-box">
                        {el.val}
                        {el.tag}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div
              style={{ fontSize: "0.82rem", fontFamily: "var(--font-mono)" }}
            >
              Merged output: [{mergedOut.join(", ")}] ({mergeOkCount}/6 placed)
            </div>

            <Cluster gap={8}>
              <Button
                size="sm"
                variant="outline"
                disabled={mergeComplete || iPtr >= leftItems.length}
                onClick={() => handlePredictPick("left")}
              >
                Pick Left head (
                {leftItems[iPtr]
                  ? `${leftItems[iPtr]!.val}${leftItems[iPtr]!.tag}`
                  : "exhausted"}
                )
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={mergeComplete || jPtr >= rightItems.length}
                onClick={() => handlePredictPick("right")}
              >
                Pick Right head (
                {rightItems[jPtr]
                  ? `${rightItems[jPtr]!.val}${rightItems[jPtr]!.tag}`
                  : "exhausted"}
                )
              </Button>
            </Cluster>

            {mergeFeedback && (
              <InlineMessage
                role="status"
                variant={
                  mergeFeedback.startsWith("Correct") ? "success" : "warning"
                }
              >
                {mergeFeedback}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 03: Quiz Assessment */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title={`Merge Sort assessment (${quizCorrectCount}/${MERGE_SORT_PRACTICE_QUESTIONS.length})`}
            as="h2"
            helpTitle="Practice 03 · Recurrence & complexity check"
            helpDescription="Review divide-and-conquer recurrence T(n) = 2T(n/2) + Θ(n), O(n) auxiliary merge memory, and stability."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {MERGE_SORT_PRACTICE_QUESTIONS.map((q, qIdx) => {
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
