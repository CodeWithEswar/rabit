"use client"

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  Input,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useState, type ReactNode } from "react"
import { AlgorithmCardHeader } from "./algorithm-card-header"

export interface KnowledgeCheckQuestion {
  id?: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation?: ReactNode
}

function ChoiceOptionList({
  options,
  isSelected,
  onSelect,
}: {
  options: readonly string[]
  isSelected: (idx: number) => boolean
  onSelect: (idx: number) => void
}) {
  return (
    <Stack gap={8}>
      {options.map((label, idx) => (
        <Button
          key={`${idx}-${label}`}
          type="button"
          size="sm"
          variant={isSelected(idx) ? "primary" : "outline"}
          aria-pressed={isSelected(idx)}
          onClick={() => onSelect(idx)}
          style={{
            width: "100%",
            justifyContent: "flex-start",
            textAlign: "left",
            height: "auto",
            paddingBlock: "0.45rem",
            whiteSpace: "normal",
          }}
        >
          {label}
        </Button>
      ))}
    </Stack>
  )
}

export function AlgorithmKnowledgeCheck({
  question = "",
  kind = "single",
  choices = [],
  answer,
  answers,
  numericAnswer,
  explanation,
  questions,
}: {
  question?: string
  kind?: "single" | "multi" | "numeric"
  choices?: readonly string[]
  answer?: number
  answers?: readonly number[]
  numericAnswer?: number
  explanation?: ReactNode
  questions?: readonly KnowledgeCheckQuestion[]
}) {
  const [singlePick, setSinglePick] = useState<number | null>(null)
  const [multiPicks, setMultiPicks] = useState<number[]>([])
  const [multiQuestionPicks, setMultiQuestionPicks] = useState<
    Record<number, number>
  >({})
  const [numericDraft, setNumericDraft] = useState("")
  const [checked, setChecked] = useState(false)

  const hasQuestionList = Array.isArray(questions) && questions.length > 0

  if (hasQuestionList) {
    const answeredCount = questions.filter(
      (_, idx) => multiQuestionPicks[idx] !== undefined,
    ).length
    const correctCount = questions.filter(
      (q, idx) => multiQuestionPicks[idx] === q.correctIndex,
    ).length
    const allAnswered = answeredCount === questions.length

    return (
      <Card
        variant="framed"
        style={{ marginBlock: "1rem" }}
        data-testid="knowledge-check-multi"
      >
        <CardHeader>
          <AlgorithmCardHeader
            title="Knowledge Check"
            meta={
              checked
                ? `Score: ${correctCount} / ${questions.length}`
                : `${questions.length} multiple-choice question${questions.length === 1 ? "" : "s"}`
            }
            helpTitle="How Knowledge Check works"
            helpDescription="Select one option for each question, then verify your answers and read the inline explanations."
          />
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            {questions.map((item, qIdx) => {
              const picked = multiQuestionPicks[qIdx]
              const itemCorrect = picked === item.correctIndex
              return (
                <InsetPanel key={item.id ?? `${qIdx}-${item.prompt}`}>
                  <Stack gap={8}>
                    <Text
                      variant="small"
                      as="p"
                      style={{ margin: 0, fontWeight: 600 }}
                    >
                      {questions.length > 1 ? `${qIdx + 1}. ` : ""}
                      {item.prompt}
                    </Text>
                    <ChoiceOptionList
                      options={item.options}
                      isSelected={(optIdx) => picked === optIdx}
                      onSelect={(optIdx) => {
                        setChecked(false)
                        setMultiQuestionPicks((prev) => ({
                          ...prev,
                          [qIdx]: optIdx,
                        }))
                      }}
                    />
                    {checked && (
                      <InlineMessage
                        variant={itemCorrect ? "success" : "warning"}
                      >
                        {itemCorrect
                          ? (item.explanation ?? "Correct answer.")
                          : `Review the analysis above and try again.${item.explanation ? ` Hint: ${item.explanation}` : ""}`}
                      </InlineMessage>
                    )}
                  </Stack>
                </InsetPanel>
              )
            })}

            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={!allAnswered}
              onClick={() => setChecked(true)}
              style={{ width: "100%" }}
            >
              {questions.length > 1 ? "Check answers" : "Check answer"}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    )
  }

  const toggleMulti = (idx: number) => {
    setChecked(false)
    setMultiPicks((prev) =>
      prev.includes(idx)
        ? prev.filter((item) => item !== idx)
        : [...prev, idx].sort(),
    )
  }

  const isCorrect = (() => {
    if (kind === "numeric") {
      return Number(numericDraft.trim()) === numericAnswer
    }
    if (kind === "multi") {
      const expected = [...(answers ?? [])].sort()
      return (
        expected.length === multiPicks.length &&
        expected.every((val, idx) => val === multiPicks[idx])
      )
    }
    return singlePick === answer
  })()

  const modeLabel =
    kind === "numeric"
      ? "Numeric"
      : kind === "multi"
        ? "Multi-select"
        : "Multiple choice"

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <AlgorithmCardHeader
          title="Knowledge Check"
          meta={modeLabel}
          helpTitle={`Knowledge Check · ${modeLabel}`}
          helpDescription={
            kind === "numeric"
              ? "Enter your numeric result and verify it against the exact trace solution."
              : kind === "multi"
                ? "Select every option that holds, then click Check answer."
                : "Select the matching choice and click Check answer to verify."
          }
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <Text variant="small" as="p" style={{ margin: 0 }}>
            {question}
          </Text>

          {kind === "numeric" ? (
            <Input
              aria-label={question}
              placeholder="Numeric answer"
              value={numericDraft}
              onChange={(e) => {
                setNumericDraft(e.target.value)
                setChecked(false)
              }}
              style={{ width: "100%" }}
            />
          ) : (
            <ChoiceOptionList
              options={choices}
              isSelected={(idx) =>
                kind === "multi" ? multiPicks.includes(idx) : singlePick === idx
              }
              onSelect={(idx) => {
                if (kind === "multi") toggleMulti(idx)
                else {
                  setSinglePick(idx)
                  setChecked(false)
                }
              }}
            />
          )}

          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={
              kind === "numeric"
                ? !numericDraft.trim()
                : kind === "multi"
                  ? multiPicks.length === 0
                  : singlePick === null
            }
            onClick={() => setChecked(true)}
            style={{ width: "100%" }}
          >
            Check answer
          </Button>

          {checked && (
            <InlineMessage variant={isCorrect ? "success" : "warning"}>
              {isCorrect
                ? (explanation ?? "Correct answer.")
                : `Review the analysis above and try again.${explanation ? ` Hint: ${explanation}` : ""}`}
            </InlineMessage>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
