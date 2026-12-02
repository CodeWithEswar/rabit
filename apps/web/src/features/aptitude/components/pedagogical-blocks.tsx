"use client"

import {
  evaluateAptitudeAnswer,
  findAptitudeLesson,
  findAptitudeTopic,
  findCommonMistakeById,
  findFormulaById,
  findShortcutById,
  findTsdQuestionById,
  findWorkedExampleById,
  type EvaluationOutcome,
} from "@rabit/aptitude-engine"
import {
  Alert,
  Badge,
  Button,
  Collapsible,
  Input,
  InsetPanel,
  Panel,
  RadioGroup,
  Stack,
  Text,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useState } from "react"
import { KatexMath } from "./aptitude-math"

export function AptitudeTopicHero({
  topicId = "time-speed-distance",
}: {
  topicId?: string
}) {
  const topic = findAptitudeTopic(topicId)
  if (!topic) return null

  return (
    <InsetPanel className="rabit-apt-panel" data-testid="apt-topic-hero">
      <Stack gap={12}>
        <header className="rabit-apt-page-intro">
          <h2 className="rabit-apt-section-title">{topic.title}</h2>
          <p>{topic.description}</p>
        </header>
        <p className="rabit-apt-meta">
          {topic.lessonIds.length} lessons · Beginner to advanced
        </p>
      </Stack>
    </InsetPanel>
  )
}

export function LearningObjectives({ lessonId }: { lessonId: string }) {
  const lesson = findAptitudeLesson(lessonId)
  if (!lesson) return null

  return (
    <InsetPanel
      className="rabit-apt-panel"
      data-testid={`apt-objectives-${lesson.id}`}
    >
      <Stack gap={8}>
        <strong>Learning objectives</strong>
        <ul
          style={{
            margin: 0,
            paddingInlineStart: "1.2rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
          }}
        >
          {lesson.objectives.map((obj) => (
            <li key={obj} style={{ fontSize: "0.9rem" }}>
              {obj}
            </li>
          ))}
        </ul>
      </Stack>
    </InsetPanel>
  )
}

export function WorkedExample({ exampleId }: { exampleId: string }) {
  const example = findWorkedExampleById(exampleId)
  if (!example) return null
  const formula = findFormulaById(example.formulaId)

  return (
    <Panel
      variant="raised"
      className="rabit-apt-panel rabit-apt-study-card"
      data-testid={`worked-example-${example.id}`}
    >
      <header className="rabit-apt-study-heading">
        <span className="rabit-apt-meta">
          Worked example · {example.difficulty}
        </span>
        <strong>{example.title}</strong>
      </header>
      <p>{example.statement}</p>
      <dl className="rabit-apt-example-data">
        <div>
          <dt>Given</dt>
          <dd>{example.given.join(" · ")}</dd>
        </div>
        <div>
          <dt>Find</dt>
          <dd>{example.required}</dd>
        </div>
      </dl>
      <Collapsible
        label="Reveal step-by-step worked solution"
        className="rabit-apt-card-disclosure"
      >
        <Stack gap={12}>
          {formula && (
            <p className="rabit-apt-meta">
              Formula: <strong>{formula.title}</strong>
            </p>
          )}
          <ol className="rabit-apt-example-steps">
            {example.steps.map((step) => (
              <li key={step.id}>
                <strong>{step.title}</strong>
                <p>{step.explanation}</p>
                {step.latex && <KatexMath latex={step.latex} display />}
              </li>
            ))}
          </ol>
          <div className="rabit-apt-example-answer">
            <Icon name="check" size={16} />
            <strong>
              Final Answer: {example.answer.isApproximate ? "≈ " : ""}
              {example.answer.formatted}
              {example.answer.value.isFraction
                ? ` (exact: ${example.answer.value.exactString})`
                : ""}
            </strong>
          </div>
          <p className="rabit-apt-meta">Verification: {example.verification}</p>
          {example.alternativeMethod && (
            <p className="rabit-apt-meta">
              Alternative method: {example.alternativeMethod}
            </p>
          )}
        </Stack>
      </Collapsible>
    </Panel>
  )
}

export function ShortcutTechnique({ techniqueId }: { techniqueId: string }) {
  const tech = findShortcutById(techniqueId)
  if (!tech) return null

  return (
    <InsetPanel className="rabit-apt-panel" data-testid={`shortcut-${tech.id}`}>
      <Stack gap={8}>
        <div className="rabit-apt-panel-head">
          <Stack gap={4}>
            <span className="rabit-algo-kicker">Shortcut Technique</span>
            <Text variant="small" style={{ fontWeight: 600, margin: 0 }}>
              {tech.title}
            </Text>
          </Stack>
        </div>
        <Text
          variant="small"
          style={{ color: "var(--text-secondary)", margin: 0 }}
        >
          {tech.summary}
        </Text>
        <KatexMath latex={tech.latex} display />
        <Text variant="small" style={{ margin: 0 }}>
          <strong>Conditions:</strong> {tech.conditions.join(" ")}
        </Text>
        <Text variant="small" style={{ margin: 0 }}>
          <strong>Valid Example:</strong> {tech.example.prompt} →{" "}
          <code>{tech.example.calculation}</code> ={" "}
          <strong>{tech.example.result}</strong>
        </Text>
        <Alert title="Counterexample (Do not misapply)">
          {tech.counterexample.prompt} — Applying the shortcut yields{" "}
          <em>{tech.counterexample.wrongAttempt}</em>, which fails because{" "}
          {tech.counterexample.whyWrong} Exact result:{" "}
          <strong>{tech.counterexample.correctResult}</strong>.
        </Alert>
      </Stack>
    </InsetPanel>
  )
}

export function CommonMistake({ mistakeId }: { mistakeId: string }) {
  const item = findCommonMistakeById(mistakeId)
  if (!item) return null

  return (
    <InsetPanel
      className="rabit-apt-panel"
      data-testid={`common-mistake-${item.id}`}
    >
      <Stack gap={8}>
        <div className="rabit-apt-panel-head">
          <span className="rabit-algo-kicker">Common Mistake</span>
          <Badge tone="warning">{item.title}</Badge>
        </div>
        <Text variant="small" style={{ margin: 0 }}>
          <strong>Misconception:</strong> {item.misconception}
        </Text>
        <Text
          variant="small"
          style={{ color: "var(--text-secondary)", margin: 0 }}
        >
          <strong>Correction:</strong> {item.correction}
        </Text>
        <div className="rabit-apt-controls-grid">
          <InsetPanel className="rabit-apt-panel">
            <Badge tone="danger">Incorrect</Badge>
            <Text variant="small" style={{ margin: "0.35rem 0 0" }}>
              {item.incorrectExample}
            </Text>
          </InsetPanel>
          <InsetPanel className="rabit-apt-panel">
            <Badge tone="success">Correct</Badge>
            <Text variant="small" style={{ margin: "0.35rem 0 0" }}>
              {item.correctExample}
            </Text>
          </InsetPanel>
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function KnowledgeCheck({ questionId }: { questionId: string }) {
  const question = findTsdQuestionById(questionId)
  const [response, setResponse] = useState("")
  const [outcome, setOutcome] = useState<EvaluationOutcome | null>(null)
  const [hintStep, setHintStep] = useState(0)

  if (!question) return null

  const checkAnswer = () => {
    setOutcome(
      evaluateAptitudeAnswer(question, {
        questionId: question.id,
        response,
      }),
    )
  }

  return (
    <Panel
      variant="raised"
      className="rabit-apt-panel rabit-apt-study-card"
      data-testid={`apt-kc-${question.id}`}
    >
      <header className="rabit-apt-study-heading">
        <span className="rabit-apt-meta">
          Knowledge check · {question.difficulty}
        </span>
      </header>
      <p>{question.statement}</p>

      {question.options && question.options.length > 0 ? (
        <RadioGroup
          aria-label={question.statement}
          value={response}
          onValueChange={(val) => {
            setResponse(val)
            setOutcome(null)
          }}
          options={question.options.map((o) => ({
            value:
              question.type === "true-false"
                ? String(o.label.toLowerCase() === "true")
                : o.id,
            label: o.label,
          }))}
        />
      ) : (
        <Input
          value={response}
          onChange={(e) => {
            setResponse(e.target.value)
            setOutcome(null)
          }}
          placeholder="Enter answer (e.g. 150 km or 3/2)"
          aria-label="Knowledge check answer"
        />
      )}

      <div className="apt-practice-actions">
        <Button
          size="sm"
          variant="primary"
          onClick={checkAnswer}
          disabled={!response.trim()}
        >
          Check answer
        </Button>
        {hintStep < 3 && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setHintStep((s) => Math.min(3, s + 1))}
          >
            {hintStep === 0 ? "Show hint" : "Next hint"}
          </Button>
        )}
      </div>

      {hintStep > 0 && (
        <Collapsible
          label={`Hints (${hintStep}/3 revealed)`}
          defaultOpen
          className="rabit-apt-card-disclosure"
        >
          <Stack gap={4}>
            {question.hints.slice(0, hintStep).map((hint, idx) => (
              <Text
                key={idx}
                variant="small"
                style={{ margin: 0, color: "var(--text-secondary)" }}
              >
                Hint {idx + 1}: {hint}
              </Text>
            ))}
          </Stack>
        </Collapsible>
      )}

      {outcome && (
        <Alert
          title={outcome.correct ? "Correct" : "Try again"}
          data-testid={`apt-kc-feedback-${question.id}`}
        >
          <Stack gap={4}>
            <span>{outcome.feedback}</span>
            <span style={{ color: "var(--text-secondary)" }}>
              {question.solutionSummary}
            </span>
          </Stack>
        </Alert>
      )}
    </Panel>
  )
}

export function PracticeLink({
  topicId = "time-speed-distance",
  lessonId,
}: {
  topicId?: string
  lessonId?: string
}) {
  const topic = findAptitudeTopic(topicId)
  if (!topic?.published) return null
  const practiceHref = `${topic.href}/practice`
  const href = lessonId
    ? `${practiceHref}?lesson=${encodeURIComponent(lessonId)}`
    : practiceHref

  return (
    <Panel
      variant="raised"
      className="rabit-apt-panel rabit-apt-study-card rabit-apt-practice-cta"
    >
      <div className="rabit-apt-study-heading">
        <strong>Practice this topic</strong>
        <p className="rabit-apt-meta">
          Try guided questions or take a timed assessment.
        </p>
      </div>
      <Button asChild variant="primary" size="sm">
        <Link href={href}>
          <Icon name="task" size={16} />
          <span>Open practice</span>
        </Link>
      </Button>
    </Panel>
  )
}
