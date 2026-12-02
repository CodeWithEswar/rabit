"use client"

import type { PublicAptitudeQuestion } from "@rabit/aptitude-engine"
import {
  Alert,
  Button,
  Combobox,
  DropdownMenu,
  IconButton,
  Popover,
  Collapsible,
  Dialog,
  Input,
  InsetPanel,
  Progress,
  RadioGroup,
  SelectField,
  Sheet,
  Stack,
  Switch,
  Text,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react"
import {
  useLocalStorageValue,
  writeLocalStorageJson,
} from "../hooks/use-client-media-storage"
import type {
  PracticeMode,
  PracticeResultSummary,
} from "../services/practice.server"
import { KatexMath } from "../components/aptitude-math"

const DIFFICULTIES = [
  { value: "all", label: "All difficulties" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

const MODES = [
  {
    value: "learning",
    label: "Learning",
    description: "Use hints and check answers as you go.",
  },
  {
    value: "topic-practice",
    label: "Topic practice",
    description: "Use hints and review answers at the end.",
  },
  {
    value: "timed-assessment",
    label: "Timed assessment",
    description: "Work against the clock. Hints are off.",
  },
] as const

type PracticeField = { id: string; label: string }

interface PracticeWorkspaceProps {
  topicTitle: string
  lessonOptions: readonly { value: string; label: string }[]
  endpoint: string
  historyKey: string
  guidedFields?: readonly PracticeField[]
  initialLessonId?: string
}

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

interface StoredPracticeAttempt {
  id: string
  at: string
  mode: PracticeMode
  scorePercent: number
  correctCount: number
  totalQuestions: number
  incorrectQuestionIds: string[]
}

export function AptitudePracticeWorkspace({
  topicTitle,
  lessonOptions,
  endpoint,
  historyKey,
  guidedFields = [],
  initialLessonId = "all",
}: PracticeWorkspaceProps) {
  const initialFocus = lessonOptions.some(
    ({ value }) => value === initialLessonId,
  )
    ? initialLessonId
    : "all"
  const [stage, setStage] = useState<"config" | "active" | "results">("config")
  const [lessonId, setLessonId] = useState(initialFocus)
  const [difficulty, setDifficulty] = useState("all")
  const [mode, setMode] = useState<PracticeMode>("learning")
  const [questionCount, setQuestionCount] = useState("10")
  const [timerEnabled, setTimerEnabled] = useState(false)
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("10")
  const [onlyIncorrect, setOnlyIncorrect] = useState(false)
  const rawHistory = useLocalStorageValue(historyKey, "[]")
  const previouslyIncorrectIds = useMemo(() => {
    try {
      const history = JSON.parse(rawHistory) as StoredPracticeAttempt[]
      if (!Array.isArray(history)) return []
      const inc = new Set<string>()
      for (const h of history) {
        if (Array.isArray(h.incorrectQuestionIds)) {
          for (const qid of h.incorrectQuestionIds) inc.add(qid)
        }
      }
      return [...inc]
    } catch {
      return []
    }
  }, [rawHistory])

  const [questions, setQuestions] = useState<PublicAptitudeQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [subAnswers, setSubAnswers] = useState<
    Record<string, Record<string, string>>
  >({})
  const [flagged, setFlagged] = useState<Record<string, boolean>>({})
  const [revealedHints, setRevealedHints] = useState<Record<string, number>>({})
  const [learningFeedback, setLearningFeedback] = useState<
    Record<
      string,
      {
        correct: boolean
        feedback: string
        solutionSummary: string
      }
    >
  >({})
  const [scratchpadText, setScratchpadText] = useState("")
  const [navSheetOpen, setNavSheetOpen] = useState(false)
  const [scratchSheetOpen, setScratchSheetOpen] = useState(false)
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const submitting = useRef(false)
  const autoSubmitted = useRef(false)
  const [summary, setSummary] = useState<PracticeResultSummary | null>(null)

  // Effective timed state: Timed Assessment always enables countdown
  const effectiveTimerActive = mode === "timed-assessment" || timerEnabled
  const limitSec = Math.max(60, (Number(timeLimitMinutes) || 10) * 60)

  const submitAll = async () => {
    if (questions.length === 0 || submitting.current) return
    submitting.current = true
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          mode,
          questionIds: questions.map((q) => q.id),
          submissions: questions.map((q) => ({
            questionId: q.id,
            response: answers[q.id] ?? "",
            subResponses: subAnswers[q.id],
          })),
          elapsedSeconds,
        }),
      })
      const json = (await res.json()) as {
        summary?: PracticeResultSummary
        error?: string
      }
      if (!res.ok || !json.summary) {
        throw new Error(json.error ?? "Failed to grade practice session.")
      }
      setSummary(json.summary)
      setStage("results")
      setSubmitDialogOpen(false)

      // Persist genuine session history in browser storage for Practice History / Retry Incorrect
      try {
        const incorrectIds = json.summary.items
          .filter((i) => !i.correct)
          .map((i) => i.questionId)
        const existingRaw = window.localStorage.getItem(historyKey)
        const existing: StoredPracticeAttempt[] = existingRaw
          ? (JSON.parse(existingRaw) as StoredPracticeAttempt[])
          : []
        const updated: StoredPracticeAttempt[] = [
          {
            id: `att-${Date.now()}`,
            at: new Date().toISOString(),
            mode,
            scorePercent: json.summary.totalScorePercent,
            correctCount: json.summary.correctCount,
            totalQuestions: json.summary.totalQuestions,
            incorrectQuestionIds: incorrectIds,
          },
          ...(Array.isArray(existing) ? existing : []),
        ].slice(0, 20)
        writeLocalStorageJson(historyKey, updated)
      } catch {
        // Ignore storage write error
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Submission failed.")
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  const submitOnTimeout = useEffectEvent(() => {
    if (autoSubmitted.current || loading) return
    autoSubmitted.current = true
    void submitAll()
  })

  useEffect(() => {
    if (stage !== "active") return
    const timer = window.setInterval(
      () => setElapsedSeconds((seconds) => seconds + 1),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [stage])

  useEffect(() => {
    if (
      stage === "active" &&
      effectiveTimerActive &&
      elapsedSeconds >= limitSec
    ) {
      submitOnTimeout()
    }
  }, [stage, effectiveTimerActive, elapsedSeconds, limitSec, loading])
  const startSession = async (overrideQuestionIds?: readonly string[]) => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          lessonId,
          difficulty,
          count: Number(questionCount) || 10,
          seed: 20262401,
          mode,
          questionIds: overrideQuestionIds
            ? [...overrideQuestionIds]
            : onlyIncorrect && previouslyIncorrectIds.length > 0
              ? previouslyIncorrectIds
              : undefined,
        }),
      })
      const json = (await res.json()) as {
        questions?: PublicAptitudeQuestion[]
        error?: string
      }
      if (!res.ok || !json.questions || json.questions.length === 0) {
        throw new Error(
          json.error ?? "No eligible questions found for selected filters.",
        )
      }
      autoSubmitted.current = false
      setScratchpadText("")
      setQuestions(json.questions)
      setCurrentIdx(0)
      setAnswers({})
      setSubAnswers({})
      setFlagged({})
      setRevealedHints({})
      setLearningFeedback({})
      setElapsedSeconds(0)
      setSummary(null)
      setStage("active")
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not start session.",
      )
    } finally {
      setLoading(false)
    }
  }

  const checkCurrentLearning = async () => {
    const q = questions[currentIdx]
    if (!q) return
    setErrorMsg(null)
    setLoading(true)
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check",
          mode,
          questionId: q.id,
          response: answers[q.id] ?? "",
          subResponses: subAnswers[q.id],
        }),
      })
      const json = (await res.json()) as {
        evaluation?: { correct: boolean; feedback: string }
        solutionSummary?: string
      }
      const evaluation = json.evaluation
      if (!res.ok || !evaluation)
        throw new Error("Could not check your answer. Try again.")
      setLearningFeedback((prev) => ({
        ...prev,
        [q.id]: { ...evaluation, solutionSummary: json.solutionSummary ?? "" },
      }))
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not check your answer.",
      )
    } finally {
      setLoading(false)
    }
  }

  if (stage === "config") {
    return (
      <InsetPanel
        className="rabit-apt-panel apt-practice-setup"
        data-testid="apt-practice-config"
      >
        <header className="apt-practice-heading">
          <span className="rabit-apt-meta">{topicTitle}</span>
          <h1>Set up your practice</h1>
          <p>Choose a lesson and how you want to practice.</p>
        </header>

        <div className="apt-practice-fields">
          <div className="apt-practice-field">
            <span>Lesson focus</span>
            <Combobox
              label="Lesson focus"
              size="sm"
              value={lessonId}
              onValueChange={setLessonId}
              options={[
                { value: "all", label: "All lessons" },
                ...lessonOptions,
              ]}
            />
          </div>
          <div className="apt-practice-field">
            <span>Practice mode</span>
            <SelectField
              label="Practice mode"
              size="sm"
              value={mode}
              onValueChange={(value) => setMode(value as PracticeMode)}
              options={MODES}
            />
          </div>
          <div className="apt-practice-field">
            <span>Difficulty</span>
            <SelectField
              label="Difficulty"
              size="sm"
              value={difficulty}
              onValueChange={setDifficulty}
              options={DIFFICULTIES}
            />
          </div>
          <div className="apt-practice-field">
            <span>Question count</span>
            <SelectField
              label="Question count"
              size="sm"
              value={questionCount}
              onValueChange={setQuestionCount}
              options={[4, 10, 15, 20].map((count) => ({
                value: String(count),
                label: `${count} questions`,
              }))}
            />
          </div>
        </div>

        <p className="rabit-apt-meta">
          {MODES.find((option) => option.value === mode)?.description}
        </p>
        {errorMsg && <Alert title="Could not start practice">{errorMsg}</Alert>}
        <div className="apt-practice-setup-footer">
          <Popover
            align="end"
            className="apt-practice-options"
            trigger={
              <Button size="sm" variant="secondary">
                <Icon name="settings" size={16} />
                Session options
              </Button>
            }
          >
            <Stack gap={12}>
              <label className="apt-practice-switch">
                <span>Countdown timer</span>
                <Switch
                  checked={effectiveTimerActive}
                  onCheckedChange={setTimerEnabled}
                  disabled={mode === "timed-assessment"}
                />
              </label>
              {effectiveTimerActive && (
                <div className="apt-practice-field">
                  <span>Time limit</span>
                  <SelectField
                    size="sm"
                    label="Time limit"
                    value={timeLimitMinutes}
                    onValueChange={setTimeLimitMinutes}
                    options={[5, 10, 20, 30].map((minutes) => ({
                      value: String(minutes),
                      label: `${minutes} minutes`,
                    }))}
                  />
                </div>
              )}
              <label className="apt-practice-switch">
                <span>Retry incorrect ({previouslyIncorrectIds.length})</span>
                <Switch
                  checked={onlyIncorrect}
                  onCheckedChange={setOnlyIncorrect}
                  disabled={previouslyIncorrectIds.length === 0}
                />
              </label>
            </Stack>
          </Popover>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void startSession()}
            disabled={loading}
            data-testid="apt-practice-start-btn"
          >
            <Icon name="play" size={16} />
            {loading ? "Loading questions…" : "Start practice"}
          </Button>
        </div>
      </InsetPanel>
    )
  }

  if (stage === "results" && summary) {
    const incorrectIds = summary.items
      .filter((item) => !item.correct)
      .map((item) => item.questionId)
    const metrics = [
      { label: "Correct", value: summary.correctCount },
      { label: "Incorrect", value: summary.incorrectCount },
      { label: "Unanswered", value: summary.unansweredCount },
      {
        label: "Attempt accuracy",
        value:
          summary.attemptedAccuracyPercent === null
            ? "—"
            : `${summary.attemptedAccuracyPercent}%`,
      },
      { label: "Time taken", value: formatTime(summary.elapsedSeconds) },
    ]
    const breakdown = [
      ...summary.byDifficulty.map((item) => ({
        ...item,
        label: item.difficulty,
      })),
      ...summary.byLesson.map((item) => ({
        ...item,
        label:
          lessonOptions.find((option) => option.value === item.lessonId)
            ?.label ?? item.lessonId,
      })),
    ]

    return (
      <Stack gap={16} data-testid="apt-practice-results">
        <InsetPanel className="rabit-apt-panel apt-practice-setup">
          <header className="apt-practice-heading">
            <span className="rabit-apt-meta">Practice results</span>
            <h2>{summary.totalScorePercent}%</h2>
            <p>
              {summary.correctCount} of {summary.totalQuestions} questions
              correct
            </p>
          </header>
          <dl className="apt-practice-metrics">
            {metrics.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {breakdown.length > 0 && (
            <Collapsible label="Score breakdown">
              <dl className="apt-practice-breakdown">
                {breakdown.map(({ label, correct, total }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {correct}/{total}
                    </dd>
                  </div>
                ))}
              </dl>
            </Collapsible>
          )}
          {errorMsg && (
            <Alert title="Could not start practice">{errorMsg}</Alert>
          )}
          <div className="apt-practice-setup-footer">
            {incorrectIds.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                disabled={loading}
                onClick={() => void startSession(incorrectIds)}
              >
                <Icon name="refresh" size={16} />
                Retry missed
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              disabled={loading}
              onClick={() => {
                setErrorMsg(null)
                setStage("config")
              }}
            >
              New session
            </Button>
          </div>
        </InsetPanel>

        <section
          aria-labelledby="apt-practice-review"
          className="apt-practice-review"
        >
          <h2 id="apt-practice-review">Review answers</h2>
          {summary.items.map((item, index) => (
            <Collapsible
              key={item.questionId}
              label={`Question ${index + 1} · ${item.correct ? "Correct" : item.attempted ? "Incorrect" : "Unanswered"}`}
            >
              <Stack gap={8}>
                <strong>{item.statement}</strong>
                <Text variant="small">
                  {item.evaluation.feedback} · {item.solutionSummary}
                </Text>
                {item.solutionSteps.length > 0 && (
                  <ol className="apt-practice-solution">
                    {item.solutionSteps.map((step) => (
                      <li key={step.id}>
                        <strong>{step.title}</strong>
                        <p>{step.explanation}</p>
                        {step.latex && (
                          <div className="rabit-apt-math-box">
                            <KatexMath latex={step.latex} />
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </Stack>
            </Collapsible>
          ))}
        </section>
      </Stack>
    )
  }

  const question = questions[currentIdx]
  if (!question) return null

  const answeredCount = questions.filter(({ id }) =>
    Boolean(answers[id]?.trim()),
  ).length
  const index = currentIdx + 1
  const remainingTime = Math.max(0, limitSec - elapsedSeconds)
  const displayedTime = effectiveTimerActive ? remainingTime : elapsedSeconds
  const hintCount = revealedHints[question.id] ?? 0
  const feedback = learningFeedback[question.id]
  const isMarked = Boolean(flagged[question.id])
  const canUseHints = mode !== "timed-assessment"
  const goToQuestion = (next: number) => {
    setCurrentIdx(next)
    setNavSheetOpen(false)
  }
  const updateAnswer = (value: string) => {
    setAnswers((previous) => ({ ...previous, [question.id]: value }))
    setLearningFeedback((previous) => {
      if (!previous[question.id]) return previous
      const next = { ...previous }
      delete next[question.id]
      return next
    })
  }

  const navigator = (
    <div className="rabit-apt-qnav-grid">
      {questions.map(({ id }, position) => {
        const current = position === currentIdx
        const answered = Boolean(answers[id]?.trim())
        const marked = Boolean(flagged[id])
        return (
          <Button
            key={id}
            size="sm"
            variant={current ? "primary" : answered ? "secondary" : "ghost"}
            className="rabit-apt-qnav-pill"
            onClick={() => goToQuestion(position)}
            aria-current={current ? "step" : undefined}
            aria-label={`Question ${position + 1}, ${answered ? "answered" : "unanswered"}${marked ? ", marked" : ""}`}
          >
            {position + 1}
            {marked && (
              <Icon name="pin" size={12} className="apt-practice-pin" />
            )}
          </Button>
        )
      })}
    </div>
  )

  return (
    <div className="rabit-apt-practice-shell" data-testid="apt-practice-active">
      <InsetPanel className="rabit-apt-panel apt-practice-question">
        <div className="apt-practice-session-header">
          <div className="apt-practice-status">
            <strong>
              Question {index} of {questions.length}
            </strong>
            <span className="rabit-apt-meta">{answeredCount} answered</span>
          </div>
          <div className="apt-practice-tools">
            <span
              className="apt-practice-clock"
              data-urgent={
                (effectiveTimerActive && remainingTime <= 60) || undefined
              }
              aria-label={`${formatTime(displayedTime)} ${effectiveTimerActive ? "remaining" : "elapsed"}`}
            >
              <Icon name="clock" size={16} />
              {formatTime(displayedTime)}
            </span>
            {isMarked && (
              <Icon name="pin" size={12} aria-label="Marked for review" />
            )}
            <DropdownMenu
              align="end"
              trigger={
                <IconButton label="Practice tools">
                  <Icon name="more" size={16} />
                </IconButton>
              }
              actions={[
                {
                  id: "questions",
                  label: "Jump to question",
                  icon: <Icon name="list" size={16} />,
                  onSelect: () => setNavSheetOpen(true),
                },
                {
                  id: "scratchpad",
                  label: "Scratchpad",
                  icon: <Icon name="note" size={16} />,
                  onSelect: () => setScratchSheetOpen(true),
                },
                {
                  id: "review",
                  label: isMarked ? "Remove review mark" : "Mark for review",
                  icon: <Icon name="pin" size={16} />,
                  onSelect: () =>
                    setFlagged((previous) => ({
                      ...previous,
                      [question.id]: !isMarked,
                    })),
                },
              ]}
            />
          </div>
        </div>

        <Progress
          value={answeredCount}
          max={questions.length}
          label={`Answered ${answeredCount} of ${questions.length} questions`}
        />

        <div className="apt-practice-prompt">
          <h2 id="apt-practice-question">{question.statement}</h2>
          {question.options && question.options.length > 0 ? (
            <RadioGroup
              aria-labelledby="apt-practice-question"
              value={answers[question.id] ?? ""}
              onValueChange={updateAnswer}
              options={question.options.map((option) => ({
                value:
                  question.type === "true-false"
                    ? String(option.label.toLowerCase() === "true")
                    : option.id,
                label: option.label,
              }))}
            />
          ) : (
            <Stack gap={8}>
              {question.type === "multi-step-guided" &&
                guidedFields.length > 0 && (
                  <Collapsible label="Optional working">
                    <div className="apt-practice-fields">
                      {guidedFields.map(({ id, label }) => (
                        <label key={id} className="apt-practice-field">
                          <span>{label}</span>
                          <Input
                            value={subAnswers[question.id]?.[id] ?? ""}
                            onChange={(event) =>
                              setSubAnswers((previous) => ({
                                ...previous,
                                [question.id]: {
                                  ...previous[question.id],
                                  [id]: event.target.value,
                                },
                              }))
                            }
                          />
                        </label>
                      ))}
                    </div>
                  </Collapsible>
                )}
              <label className="apt-practice-field">
                <span>Your answer</span>
                <Input
                  value={answers[question.id] ?? ""}
                  onChange={(event) => updateAnswer(event.target.value)}
                  placeholder={
                    question.type === "unit-numeric" ||
                    question.type === "multi-step-guided"
                      ? "Include a unit, e.g. 20 m/s"
                      : "Enter a number or fraction"
                  }
                />
              </label>
            </Stack>
          )}
        </div>

        <div className="apt-practice-actions">
          {mode === "learning" && (
            <Button
              size="sm"
              variant="secondary"
              disabled={!answers[question.id]?.trim() || loading}
              onClick={() => void checkCurrentLearning()}
            >
              Check answer
            </Button>
          )}
          {canUseHints && hintCount < question.hints.length && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                setRevealedHints((previous) => ({
                  ...previous,
                  [question.id]: hintCount + 1,
                }))
              }
            >
              {hintCount === 0 ? "Show hint" : "Next hint"}
            </Button>
          )}
        </div>

        {canUseHints && hintCount > 0 && (
          <ul className="apt-practice-hints">
            {question.hints.slice(0, hintCount).map((hint, position) => (
              <li key={position}>
                <strong>Hint {position + 1}:</strong> {hint}
              </li>
            ))}
          </ul>
        )}
        {feedback && (
          <Alert title={feedback.correct ? "Correct" : "Incorrect"}>
            <Stack gap={4}>
              <span>{feedback.feedback}</span>
              <span>{feedback.solutionSummary}</span>
            </Stack>
          </Alert>
        )}
        {errorMsg && <Alert title="Practice error">{errorMsg}</Alert>}

        <div className="apt-practice-footer">
          <div
            className="apt-practice-actions"
            aria-label="Question navigation"
            role="group"
          >
            <IconButton
              label="Previous question"
              disabled={index === 1}
              onClick={() => goToQuestion(currentIdx - 1)}
            >
              <Icon name="arrow-left" size={16} />
            </IconButton>
            <IconButton
              label="Next question"
              disabled={index === questions.length}
              onClick={() => goToQuestion(currentIdx + 1)}
            >
              <Icon name="arrow" size={16} />
            </IconButton>
          </div>
          <Dialog
            open={submitDialogOpen}
            onOpenChange={setSubmitDialogOpen}
            title="Submit practice answers?"
            description={`You’ve answered ${answeredCount} of ${questions.length} questions.`}
            trigger={
              <Button
                variant="primary"
                size="sm"
                disabled={loading}
                data-testid="apt-practice-submit-trigger"
              >
                Submit answers
              </Button>
            }
          >
            <div className="apt-practice-confirm">
              {errorMsg && (
                <Alert title="Could not submit practice">{errorMsg}</Alert>
              )}
              <div className="apt-practice-actions">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSubmitDialogOpen(false)}
                >
                  Keep practicing
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={loading}
                  onClick={() => void submitAll()}
                  data-testid="apt-practice-confirm-submit"
                >
                  {loading ? "Grading…" : "Confirm submit"}
                </Button>
              </div>
            </div>
          </Dialog>
        </div>
      </InsetPanel>

      <InsetPanel className="rabit-apt-panel apt-practice-navigator">
        <h2>Questions</h2>
        {navigator}
      </InsetPanel>
      <Sheet
        open={navSheetOpen}
        onOpenChange={setNavSheetOpen}
        side="bottom"
        title="Jump to question"
      >
        {navigator}
      </Sheet>
      <Sheet
        open={scratchSheetOpen}
        onOpenChange={setScratchSheetOpen}
        side="bottom"
        title="Scratchpad"
      >
        <textarea
          className="apt-practice-scratchpad"
          aria-label="Practice scratchpad"
          value={scratchpadText}
          onChange={(event) => setScratchpadText(event.target.value)}
          placeholder="Work through the problem here…"
          rows={6}
        />
      </Sheet>
    </div>
  )
}
