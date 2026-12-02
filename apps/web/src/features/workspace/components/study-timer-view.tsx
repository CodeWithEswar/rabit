"use client"

import { Button, Input, SelectField, Textarea, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  computeLiveStudyElapsedSeconds,
  computeRemainingCountdownSeconds,
  formatStudyDuration,
  isStudySessionPotentiallyAbandoned,
  type NotebookRecord,
  type StudySessionRecord,
  type StudySessionType,
} from "@rabit/workspace"
import { useEffect, useMemo, useState } from "react"
import type { ConfirmedRewardEvent } from "@rabit/progression"
import { EmptyState } from "@/components/feedback"
import { useRewards } from "@/features/learning/rewards/reward-provider"
import { WorkspaceShell } from "./workspace-shell"

const DURATION_PRESETS = [15, 25, 45, 60] as const

const SESSION_MODE_COPY: Record<
  StudySessionType,
  { label: string; hint: string }
> = {
  countdown: {
    label: "Countdown timer",
    hint: "Fixed target interval with live progress dial and timestamp persistence.",
  },
  pomodoro: {
    label: "Pomodoro",
    hint: "Deep-work focus block paired with a structured recovery break interval.",
  },
  stopwatch: {
    label: "Open stopwatch",
    hint: "Unbounded elapsed timer synced across reloads and tab switches.",
  },
}

type StudyPendingAction =
  | null
  | "start"
  | "pause"
  | "resume"
  | "complete"
  | "cancel"
  | "cap"

const DIAL_RADIUS = 76
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS

export function StudyTimerView({
  initialActiveSession,
  initialSessions,
  notebooks,
  articleTitles,
  defaultArticleKey = null,
  defaultSubjectKey = null,
  readOnlyFixture = false,
}: {
  initialActiveSession: StudySessionRecord | null
  initialSessions: StudySessionRecord[]
  notebooks: NotebookRecord[]
  articleTitles: Record<string, { title: string; href: string; subjectKey: string }>
  defaultArticleKey?: string | null
  defaultSubjectKey?: string | null
  readOnlyFixture?: boolean
}) {
  const { triggerConfirmedRewards } = useRewards()
  const [activeSession, setActiveSession] = useState(initialActiveSession)
  const [sessions, setSessions] = useState(initialSessions)
  const [sessionType, setSessionType] = useState<StudySessionType>("countdown")
  const [presetMinutes, setPresetMinutes] = useState(25)
  const [breakMinutes, setBreakMinutes] = useState(5)
  const [subjectKey, setSubjectKey] = useState(defaultSubjectKey ?? "")
  const [reflection, setReflection] = useState("")
  const [focusMode, setFocusMode] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [pendingAction, setPendingAction] = useState<StudyPendingAction>(null)
  const busy = pendingAction !== null

  useEffect(() => {
    if (!activeSession || activeSession.status !== "active") return
    const timer = setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => clearInterval(timer)
  }, [activeSession])

  const liveElapsed = activeSession
    ? computeLiveStudyElapsedSeconds(activeSession, nowMs)
    : 0
  const remaining = activeSession
    ? computeRemainingCountdownSeconds(activeSession, nowMs)
    : null
  const potentiallyAbandoned = activeSession
    ? isStudySessionPotentiallyAbandoned(activeSession, nowMs)
    : false

  const logEntries = useMemo(
    () =>
      sessions.filter(
        (s) => s.status === "completed" || s.status === "cancelled",
      ),
    [sessions],
  )
  const completedEntries = useMemo(
    () => sessions.filter((s) => s.status === "completed"),
    [sessions],
  )
  const totalLoggedSeconds = useMemo(
    () =>
      completedEntries.reduce((sum, s) => sum + s.activeDurationSeconds, 0),
    [completedEntries],
  )

  const handleStart = async () => {
    if (readOnlyFixture || busy) return
    setPendingAction("start")
    try {
      const res = await fetch("/api/workspace/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionType,
          presetMinutes: sessionType === "stopwatch" ? null : presetMinutes,
          breakMinutes: sessionType === "pomodoro" ? breakMinutes : null,
          subjectKey: subjectKey.trim() || null,
          articleKey: defaultArticleKey,
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as { session: StudySessionRecord }
        setActiveSession(json.session)
        setNowMs(Date.now())
        toast.success("Study session started")
      } else {
        const err = (await res.json()) as { error?: { message?: string } }
        toast.error(err.error?.message ?? "Could not start study session")
      }
    } finally {
      setPendingAction(null)
    }
  }

  const handleTransition = async (
    action: "pause" | "resume" | "complete" | "cancel",
    overrideMinutes?: number,
    originEl?: HTMLElement | null,
  ) => {
    if (readOnlyFixture || !activeSession || busy) return
    setPendingAction(overrideMinutes !== undefined ? "cap" : action)
    try {
      const res = await fetch(`/api/workspace/study/${activeSession.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reflection:
            action === "complete" && reflection.trim()
              ? reflection.trim()
              : undefined,
          overrideDurationSeconds:
            overrideMinutes !== undefined
              ? Math.max(0, Math.round(overrideMinutes * 60))
              : undefined,
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as {
          session: StudySessionRecord
          rewards?: ConfirmedRewardEvent[]
        }
        if (action === "pause" || action === "resume") {
          setActiveSession(json.session)
          setNowMs(Date.now())
        } else {
          setActiveSession(null)
          setFocusMode(false)
          setReflection("")
          setSessions((prev) => [
            json.session,
            ...prev.filter((s) => s.id !== json.session.id),
          ])
          if (action === "complete" && json.rewards && json.rewards.length > 0) {
            triggerConfirmedRewards(json.rewards, originEl)
          }
          toast.success(
            action === "complete"
              ? "Study session saved"
              : "Study session cancelled",
          )
        }
      }
    } finally {
      setPendingAction(null)
    }
  }

  const targetTotalSeconds = activeSession
    ? (activeSession.presetMinutes ?? 0) * 60
    : sessionType === "stopwatch"
      ? 0
      : presetMinutes * 60
  const dialProgress = activeSession
    ? targetTotalSeconds > 0 && remaining !== null
      ? Math.max(0, Math.min(1, remaining / targetTotalSeconds))
      : (liveElapsed % 60) / 60
    : 1
  const dialDashOffset = DIAL_CIRCUMFERENCE * (1 - dialProgress)
  const dialFormattedTime = activeSession
    ? remaining !== null
      ? formatStudyDuration(remaining)
      : formatStudyDuration(liveElapsed)
    : sessionType === "stopwatch"
      ? "00:00"
      : `${String(presetMinutes).padStart(2, "0")}:00`

  return (
    <WorkspaceShell
      title="Study sessions"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Study sessions" },
      ]}
      notebooks={notebooks}
      forceFocusMode={focusMode}
      onExitFocus={() => setFocusMode(false)}
      actions={
        activeSession && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setFocusMode((v) => !v)}
          >
            {focusMode ? "Exit focus" : "Focus mode"}
          </Button>
        )
      }
    >
      <div className="rabit-ws-stack">
        {/* Summary KPI Strip */}
        <div className="rabit-ws-study-metrics">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Focused time</span>
              <div className="rabit-ws-kpi-value">
                {formatStudyDuration(totalLoggedSeconds + liveElapsed)}
              </div>
              <div className="rabit-ws-kpi-label">Recorded study duration</div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Completed</span>
              <div className="rabit-ws-kpi-value">{completedEntries.length}</div>
              <div className="rabit-ws-kpi-label">Saved focus sessions</div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Sync state</span>
              <div
                className="rabit-ws-kpi-value"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.45rem",
                }}
              >
                {busy && (
                  <Icon
                    name="loading"
                    size={20}
                    className="ui-loader-icon"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {busy
                    ? "Syncing…"
                    : activeSession
                      ? activeSession.status === "active"
                        ? "Live"
                        : "Paused"
                      : "Standby"}
                </span>
              </div>
              <div className="rabit-ws-kpi-label">Authoritative timestamps</div>
            </div>
          </div>
        </div>

        {/* Main Focus Console */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-study-console">
              {/* Architectural Clock / Progress Dial */}
              <div className="rabit-ws-study-stage">
                <div className="rabit-ws-study-ring-wrap">
                  <svg
                    className="rabit-ws-study-ring-svg"
                    viewBox="0 0 176 176"
                    aria-hidden="true"
                  >
                    <circle
                      className="rabit-ws-study-ring-track"
                      cx="88"
                      cy="88"
                      r={DIAL_RADIUS}
                    />
                    <circle
                      className="rabit-ws-study-ring-progress"
                      cx="88"
                      cy="88"
                      r={DIAL_RADIUS}
                      strokeDasharray={DIAL_CIRCUMFERENCE}
                      strokeDashoffset={dialDashOffset}
                    />
                  </svg>

                  <div className="rabit-ws-study-ring-center">
                    <span className="rabit-ws-kicker">
                      {activeSession
                        ? `${activeSession.sessionType} · ${activeSession.status}`
                        : SESSION_MODE_COPY[sessionType].label}
                    </span>
                    <div
                      className="rabit-ws-study-dial-time"
                      data-testid="study-timer-readout"
                    >
                      {dialFormattedTime}
                    </div>
                  </div>
                </div>

                <p className="rabit-ws-subtitle" style={{ margin: 0, fontSize: "0.8rem" }}>
                  {activeSession
                    ? `Active logged: ${formatStudyDuration(liveElapsed)}${
                        activeSession.subjectKey
                          ? ` · ${activeSession.subjectKey}`
                          : ""
                      }`
                    : sessionType === "pomodoro"
                      ? `${presetMinutes}m focus · ${breakMinutes}m break`
                      : sessionType === "countdown"
                        ? `${presetMinutes}m countdown goal`
                        : "Counts upward from 00:00"}
                </p>
              </div>

              {/* Right / Bottom Configuration or Live Controls */}
              <div className="rabit-ws-study-controls">
                {activeSession ? (
                  <>
                    <div>
                      <span className="rabit-ws-kicker">Live session</span>
                      <h1 className="rabit-ws-title">
                        {activeSession.subjectKey
                          ? activeSession.subjectKey
                          : "Focus session in progress"}
                      </h1>
                      <p className="rabit-ws-subtitle">
                        Safe to reload or switch tabs—elapsed time is computed
                        from server timestamps.
                      </p>
                    </div>

                    {potentiallyAbandoned && (
                      <div className="rabit-ws-bevel" role="alert">
                        <div className="rabit-ws-bevel-inner rabit-ws-hero">
                          <span style={{ fontSize: "0.84rem" }}>
                            Timer open over 4 hours. Cap duration to{" "}
                            {activeSession.presetMinutes ?? 60}m?
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            loading={pendingAction === "cap"}
                            loadingText="Saving…"
                            onClick={() =>
                              void handleTransition(
                                "complete",
                                activeSession.presetMinutes ?? 60,
                              )
                            }
                          >
                            Save capped duration
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="rabit-ws-study-field">
                      <label
                        htmlFor="study-reflection-input"
                        className="rabit-ws-study-field-label"
                      >
                        Session reflection (optional)
                      </label>
                      <Textarea
                        id="study-reflection-input"
                        rows={2}
                        disabled={busy}
                        value={reflection}
                        onChange={(e) => setReflection(e.target.value)}
                        placeholder="What clicked, or what needs review next..."
                      />
                    </div>

                    <div className="rabit-ws-study-actions">
                      <Button
                        variant="primary"
                        disabled={busy}
                        loading={pendingAction === "complete"}
                        loadingText="Saving…"
                        leading={<Icon name="check" size={16} />}
                        onClick={(e) =>
                          void handleTransition(
                            "complete",
                            undefined,
                            e.currentTarget,
                          )
                        }
                      >
                        Complete session
                      </Button>
                      {activeSession.status === "active" ? (
                        <Button
                          variant="outline"
                          disabled={busy}
                          loading={pendingAction === "pause"}
                          loadingText="Pausing…"
                          leading={<Icon name="pause" size={16} />}
                          onClick={() => void handleTransition("pause")}
                        >
                          Pause
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          disabled={busy}
                          loading={pendingAction === "resume"}
                          loadingText="Resuming…"
                          leading={<Icon name="play" size={16} />}
                          onClick={() => void handleTransition("resume")}
                        >
                          Resume
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        disabled={busy}
                        loading={pendingAction === "cancel"}
                        loadingText="Discarding…"
                        leading={<Icon name="stop" size={16} />}
                        onClick={() => void handleTransition("cancel")}
                      >
                        Discard
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="rabit-ws-kicker">Focus setup</span>
                      <h1 className="rabit-ws-title">Start a focus session</h1>
                      <p className="rabit-ws-subtitle">
                        Authoritative timestamps persist across reloads, tab
                        closes, and pauses.
                      </p>
                    </div>

                    {sessionType !== "stopwatch" && (
                      <div
                        className="rabit-ws-study-presets"
                        role="group"
                        aria-label="Quick duration presets"
                      >
                        {DURATION_PRESETS.map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            className="rabit-ws-study-preset-btn"
                            data-active={presetMinutes === mins ? "true" : undefined}
                            onClick={() => setPresetMinutes(mins)}
                          >
                            {mins}m
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="rabit-ws-study-form-grid">
                      <div className="rabit-ws-study-field rabit-ws-study-field-full">
                        <span className="rabit-ws-study-field-label">
                          Timer mode
                        </span>
                        <SelectField
                          label="Session timer mode"
                          value={sessionType}
                          valueLabel={SESSION_MODE_COPY[sessionType].label}
                          disabled={busy}
                          onValueChange={(value) =>
                            setSessionType(value as StudySessionType)
                          }
                          options={[
                            {
                              value: "countdown",
                              label: "Countdown timer",
                              description: "Target focus block with countdown dial",
                            },
                            {
                              value: "pomodoro",
                              label: "Pomodoro",
                              description: "Focus sprint + structured break",
                            },
                            {
                              value: "stopwatch",
                              label: "Open stopwatch",
                              description: "Track open-ended study time",
                            },
                          ]}
                        />
                      </div>

                      {sessionType !== "stopwatch" && (
                        <div
                          className={`rabit-ws-study-field ${
                            sessionType === "countdown"
                              ? "rabit-ws-study-field-full"
                              : ""
                          }`}
                        >
                          <label
                            htmlFor="study-focus-minutes"
                            className="rabit-ws-study-field-label"
                          >
                            Focus duration (min)
                          </label>
                          <Input
                            id="study-focus-minutes"
                            type="number"
                            min={1}
                            max={180}
                            value={presetMinutes}
                            onChange={(e) =>
                              setPresetMinutes(
                                Math.max(1, Math.min(180, Number(e.target.value) || 25)),
                              )
                            }
                            aria-label="Focus duration minutes"
                          />
                        </div>
                      )}

                      {sessionType === "pomodoro" && (
                        <div className="rabit-ws-study-field">
                          <label
                            htmlFor="study-break-minutes"
                            className="rabit-ws-study-field-label"
                          >
                            Break (min)
                          </label>
                          <Input
                            id="study-break-minutes"
                            type="number"
                            min={1}
                            max={60}
                            value={breakMinutes}
                            onChange={(e) =>
                              setBreakMinutes(
                                Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                              )
                            }
                            aria-label="Break duration minutes"
                          />
                        </div>
                      )}

                      <div className="rabit-ws-study-field rabit-ws-study-field-full">
                        <label
                          htmlFor="study-subject-tag"
                          className="rabit-ws-study-field-label"
                        >
                          Subject or topic tag (optional)
                        </label>
                        <Input
                          id="study-subject-tag"
                          value={subjectKey}
                          onChange={(e) => setSubjectKey(e.target.value)}
                          placeholder="e.g. Binary Search, Graphs"
                          aria-label="Subject key"
                        />
                      </div>
                    </div>

                    <div style={{ paddingTop: "0.15rem" }}>
                      <Button
                        variant="primary"
                        disabled={busy}
                        loading={pendingAction === "start"}
                        loadingText="Starting…"
                        className="rabit-ws-study-cta-btn"
                        leading={<Icon name="play" size={16} />}
                        onClick={() => void handleStart()}
                      >
                        Start timer
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Session Log */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-section-head" style={{ marginBottom: 0 }}>
              <h2 className="rabit-ws-section-title">
                <Icon name="clock" size={16} />
                Session log
              </h2>
              {logEntries.length > 0 && (
                <span className="rabit-ws-study-badge">
                  {logEntries.length} total
                </span>
              )}
            </div>

            {logEntries.length === 0 ? (
              <EmptyState
                layout="compact"
                illustration="no-progress"
                title="No completed sessions yet"
                description="Completed sessions and optional reflections will appear here once you finish a focus block."
              />
            ) : (
              <div className="rabit-ws-list">
                {logEntries.map((s) => (
                  <div key={s.id} className="rabit-ws-study-log-row">
                    <div className="rabit-ws-row-meta" style={{ flex: "1 1 200px" }}>
                      <strong style={{ whiteSpace: "normal" }}>
                        {s.articleKey
                          ? (articleTitles[s.articleKey]?.title ?? s.articleKey)
                          : (s.subjectKey ?? "General study")}
                      </strong>
                      <small style={{ whiteSpace: "normal" }}>
                        {new Date(s.startedAt).toLocaleString()}
                        {s.reflection ? ` — “${s.reflection}”` : ""}
                      </small>
                    </div>

                    <div className="rabit-ws-pill-row">
                      <span className="rabit-ws-study-badge">
                        {formatStudyDuration(s.activeDurationSeconds)}
                      </span>
                      <span className="rabit-ws-study-badge">
                        {s.sessionType}
                      </span>
                      <span className="rabit-ws-study-badge">{s.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  )
}
