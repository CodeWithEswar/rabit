"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  HEAP_SORT_PRACTICE_QUESTIONS,
  heapLeftChildIndex,
  heapParentIndex,
  heapRightChildIndex,
  verifyHeapProperty,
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

const VIOLATION_SAMPLE = [90, 70, 40, 15, 30, 55, 10] as const

export function HeapSortChallenge() {
  // Challenge 1: Index prediction (i = 2, heapSize = 7 -> parent 0, left 5, right 6)
  const [parentGuess, setParentGuess] = useState("")
  const [leftGuess, setLeftGuess] = useState("")
  const [rightGuess, setRightGuess] = useState("")
  const [indexStatus, setIndexStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 2: Heap property check on [90, 70, 40, 15, 30, 55, 10]
  const [propertyChoice, setPropertyChoice] = useState<
    "max" | "min" | "both" | "neither" | null
  >(null)
  const violationReport = verifyHeapProperty(
    VIOLATION_SAMPLE,
    VIOLATION_SAMPLE.length,
    "max",
  )

  // Challenge 3: Sift-down candidate prediction (parent 17, left 9, right 35 -> right 35)
  const [candidateChoice, setCandidateChoice] = useState<
    "parent" | "left" | "right" | null
  >(null)

  // Challenge 4: Root extraction array prediction [81, 35, 68, 9, 17, 42, 23] -> [23, 35, 68, 9, 17, 42, 81]
  const [extractArrayGuess, setExtractArrayGuess] = useState("")
  const [extractHeapSizeGuess, setExtractHeapSizeGuess] = useState("")
  const [extractStatus, setExtractStatus] = useState<
    "idle" | "correct" | "incorrect"
  >("idle")

  // Challenge 5: Quiz questions
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
  const quizCorrectCount = HEAP_SORT_PRACTICE_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length

  function verifyIndices() {
    const p = heapParentIndex(2)
    const l = heapLeftChildIndex(2, 7)
    const r = heapRightChildIndex(2, 7)
    const ok =
      Number(parentGuess.trim()) === p &&
      Number(leftGuess.trim()) === l &&
      Number(rightGuess.trim()) === r
    setIndexStatus(ok ? "correct" : "incorrect")
  }

  function verifyExtraction() {
    const parsed = extractArrayGuess
      .split(/[\s,|]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
    const expected = [23, 35, 68, 9, 17, 42, 81]
    const arrMatches =
      parsed.length === expected.length &&
      parsed.every((v, idx) => v === expected[idx])
    const sizeMatches = Number(extractHeapSizeGuess.trim()) === 6
    setExtractStatus(arrMatches && sizeMatches ? "correct" : "incorrect")
  }

  return (
    <Stack gap={16}>
      {/* Practice 01: Index formula prediction */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 01 · Binary heap index prediction"
            helpTitle="0-based array heap arithmetic"
            helpDescription="Parent is floor((i - 1) / 2), left child is 2i + 1, and right child is 2i + 2."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Given selected node index <code>i = 2</code> inside active heap
              size <code>7</code>, compute its 0-based parent, left child, and
              right child indices.
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Heap parent index guess"
                value={parentGuess}
                onChange={(e) => {
                  setIndexStatus("idle")
                  setParentGuess(e.target.value)
                }}
                placeholder="parent(2)"
                style={{ width: "120px" }}
              />
              <Input
                aria-label="Heap left child index guess"
                value={leftGuess}
                onChange={(e) => {
                  setIndexStatus("idle")
                  setLeftGuess(e.target.value)
                }}
                placeholder="left(2)"
                style={{ width: "120px" }}
              />
              <Input
                aria-label="Heap right child index guess"
                value={rightGuess}
                onChange={(e) => {
                  setIndexStatus("idle")
                  setRightGuess(e.target.value)
                }}
                placeholder="right(2)"
                style={{ width: "120px" }}
              />
              <Button size="sm" variant="primary" onClick={verifyIndices}>
                Verify indices
              </Button>
            </Cluster>
            {indexStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={indexStatus === "correct" ? "success" : "warning"}
              >
                {indexStatus === "correct"
                  ? "Exact match! parent(2) = 0, left(2) = 5, right(2) = 6."
                  : "Hint: floor((2-1)/2) = 0, 2*2+1 = 5, 2*2+2 = 6."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 02: Heap property violation detection */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 02 · Heap property inspection"
            helpTitle="Max-heap & min-heap verification"
            helpDescription="Every parent node must satisfy priority ordering against both children inside active bounds [0, heapSize)."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Does array <code>[90, 70, 40, 15, 30, 55, 10]</code> represent a
              valid heap?
            </Text>
            <Cluster gap={8}>
              {(
                [
                  { id: "max", label: "Valid max-heap" },
                  { id: "min", label: "Valid min-heap" },
                  { id: "both", label: "Both" },
                  { id: "neither", label: "Neither (violation present)" },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.id}
                  size="sm"
                  variant={propertyChoice === opt.id ? "primary" : "outline"}
                  onClick={() => setPropertyChoice(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </Cluster>
            {propertyChoice !== null && (
              <InlineMessage
                role="status"
                variant={propertyChoice === "neither" ? "success" : "warning"}
              >
                {propertyChoice === "neither"
                  ? `Correct! Checker flags violating edge [${violationReport.violations[0]?.parentIndex}]=${violationReport.violations[0]?.parentValue} → [${violationReport.violations[0]?.childIndex}]=${violationReport.violations[0]?.childValue}.`
                  : `Check node [2]=40 vs child [5]=55 (and [0]=90 > [1]=70): it satisfies neither max-heap nor min-heap.`}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 03: Sift-down candidate selection */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 03 · Sift-down candidate selection (max-heap)"
            helpTitle="Selecting the swap child"
            helpDescription="During max-heap restoration, pick the larger of the left and right children before comparing against parent."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              During max-heap sift-down with <code>parent = 17</code>,{" "}
              <code>left = 9</code>, and <code>right = 35</code>, which slot
              becomes the selected swap candidate?
            </Text>
            <Cluster gap={8}>
              <Button
                size="sm"
                variant={candidateChoice === "parent" ? "primary" : "outline"}
                onClick={() => setCandidateChoice("parent")}
              >
                Parent (17)
              </Button>
              <Button
                size="sm"
                variant={candidateChoice === "left" ? "primary" : "outline"}
                onClick={() => setCandidateChoice("left")}
              >
                Left child (9)
              </Button>
              <Button
                size="sm"
                variant={candidateChoice === "right" ? "primary" : "outline"}
                onClick={() => setCandidateChoice("right")}
              >
                Right child (35)
              </Button>
            </Cluster>
            {candidateChoice !== null && (
              <InlineMessage
                role="status"
                variant={candidateChoice === "right" ? "success" : "warning"}
              >
                {candidateChoice === "right"
                  ? "Correct! 35 > 17 and 35 > 9, so right child (35) is promoted to candidate before swapping."
                  : "In max-heap mode, we promote the strictly largest node among {parent 17, left 9, right 35} -> Right child 35."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 04: Immediate post-extraction state */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 04 · Immediate root extraction state (before restoration)"
            helpTitle="Root swap & boundary shrink"
            helpDescription="Exchange root a[0] with the last active heap element a[heapSize - 1] and decrement heapSize before sifting."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small" as="p" style={{ margin: 0 }}>
              Given valid max-heap <code>[81, 35, 68, 9, 17, 42, 23]</code>,
              predict the array and active heap size immediately after swapping
              root <code>81</code> with the last element <code>23</code> and
              shrinking the boundary (before sift-down runs):
            </Text>
            <Cluster gap={8} style={{ alignItems: "center" }}>
              <Input
                aria-label="Post-extraction array prediction"
                value={extractArrayGuess}
                onChange={(e) => {
                  setExtractStatus("idle")
                  setExtractArrayGuess(e.target.value)
                }}
                placeholder="23, 35, 68, 9, 17, 42, 81"
                style={{ width: "min(100%, 260px)" }}
              />
              <Input
                aria-label="Post-extraction heap size guess"
                value={extractHeapSizeGuess}
                onChange={(e) => {
                  setExtractStatus("idle")
                  setExtractHeapSizeGuess(e.target.value)
                }}
                placeholder="heapSize"
                style={{ width: "110px" }}
              />
              <Button size="sm" variant="primary" onClick={verifyExtraction}>
                Check extraction
              </Button>
            </Cluster>
            {extractStatus !== "idle" && (
              <InlineMessage
                role="status"
                variant={extractStatus === "correct" ? "success" : "warning"}
              >
                {extractStatus === "correct"
                  ? "Verified! Array is [23, 35, 68, 9, 17, 42 | 81] with active heapSize = 6 before restoration sifts 23 downward."
                  : "Hint: Swap [0]=81 with [6]=23 -> [23, 35, 68, 9, 17, 42 | 81] and contract heapSize to 6."}
              </InlineMessage>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Practice 05: Comprehension Quiz */}
      <Card variant="framed">
        <CardHeader>
          <AlgorithmCardHeader
            title="Practice 05 · Concept verification quiz"
            badge={
              <Badge
                tone={
                  quizCorrectCount === HEAP_SORT_PRACTICE_QUESTIONS.length
                    ? "success"
                    : "note"
                }
              >
                {quizCorrectCount} / {HEAP_SORT_PRACTICE_QUESTIONS.length}{" "}
                verified
              </Badge>
            }
            helpTitle="Heap Sort concepts"
            helpDescription="Test bottom-up Floyd build complexity, in-place boundary invariants, and instability."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {HEAP_SORT_PRACTICE_QUESTIONS.map((q) => {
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
