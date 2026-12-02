"use client"

import {
  experienceLevels,
  experienceStepSchema,
  goalsStepSchema,
  interestCatalog,
  interestsStepSchema,
  learningGoalsCatalog,
  onboardingStepOrder,
  profileStepSchema,
  type OnboardingStepId,
} from "@rabit/auth"
import { useConfirmation } from "@rabit/foundation/interactions"
import { advanceWorkflow, type WorkflowStep } from "@rabit/foundation/workflow"
import {
  Avatar,
  Button,
  FormField,
  InlineMessage,
  Input,
  Loader,
  SegmentedControl,
  SelectField,
  Textarea,
  toast,
} from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { appearanceOptions } from "@/config/theme"
import {
  IdentityCard,
  IdentityFormActions,
  IdentityProgress,
} from "@/features/identity/components/identity-layout"
import { IdentityShell } from "@/features/identity/components/identity-shell"
import type { OnboardingDraftValues } from "@/features/identity/types"
import { useAppearance } from "@/hooks/use-appearance"
import { fonts } from "@/lib/theme/fonts"
import { builtInThemes, editable, preset } from "@/lib/theme/presets"
import { findTheme, selectedTheme } from "@/lib/theme/storage"
import {
  savePersonalTheme,
  selectLibraryTheme,
  useThemeStudio,
} from "@/lib/theme/store"

const stepLabels = [
  "Profile",
  "Experience",
  "Interests",
  "Goals",
  "Appearance",
] as const

const stepCopy: Record<
  OnboardingStepId,
  { title: string; subtitle: string; optional: boolean }
> = {
  profile: {
    title: "Set up your profile",
    subtitle: "Choose how you appear across Rabit.",
    optional: false,
  },
  experience: {
    title: "Experience level",
    subtitle: "Calibrate guide depth to your current background.",
    optional: true,
  },
  interests: {
    title: "Topics of interest",
    subtitle: "Select subjects you want prioritized in your workspace.",
    optional: true,
  },
  goals: {
    title: "Learning goals",
    subtitle: "Choose what you are building toward and your daily pace.",
    optional: true,
  },
  appearance: {
    title: "Appearance & typography",
    subtitle: "Tune colors, fonts, and reading density. Changes preview live.",
    optional: true,
  },
}

const interestIcons: Record<(typeof interestCatalog)[number]["key"], IconName> =
  {
    "getting-started": "bookmark",
    authoring: "book",
    "data-structures": "folder",
    algorithms: "code",
    programming: "terminal",
    databases: "folder",
    "operating-systems": "settings",
    "computer-networks": "share",
    "system-design": "brain",
    "artificial-intelligence": "brain",
    "software-engineering": "code",
    cybersecurity: "shield",
  }

const studyTargetSegments = [
  { value: "15", label: "15m / day" },
  { value: "30", label: "30m / day" },
  { value: "60", label: "60m / day" },
  { value: "0", label: "Flexible" },
] as const

const curatedPresetIds = new Set([
  "rabit-black",
  "rabit-white",
  "rabit-obsidian",
  "rabit-graphite",
  "rabit-carbon",
  "rabit-silver",
  "rabit-midnight",
])

type DensityOption = "compact" | "comfortable" | "spacious"

type UsernameStatus = {
  state: "idle" | "checking" | "available" | "unavailable" | "invalid"
  message: string
}

export function OnboardingWorkflow({
  initialDraft,
  nextPath,
  initialDensity,
}: {
  initialDraft: OnboardingDraftValues
  nextPath: string
  initialDensity: DensityOption
}) {
  const router = useRouter()
  const { confirm, dialog: confirmDialog } = useConfirmation()
  const { preference, resolved, setPreference } = useAppearance()
  const library = useThemeStudio((state) => state.library)

  const [values, setValues] = useState<OnboardingDraftValues>(initialDraft)
  const [density, setDensity] = useState<DensityOption>(initialDensity)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>(() =>
    initialDraft.username
      ? { state: "available", message: "Username is available." }
      : { state: "idle", message: "" },
  )

  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const currentIndex = Math.max(
    0,
    onboardingStepOrder.indexOf(values.currentStep),
  )

  const curatedThemes = useMemo(
    () => builtInThemes.filter((item) => curatedPresetIds.has(item.id)),
    [],
  )

  const interfaceFontOptions = useMemo(
    () =>
      fonts
        .filter((f) => f.category === "sans")
        .slice(0, 12)
        .map((f) => ({ value: f.id, label: f.name })),
    [],
  )

  const readingFontOptions = useMemo(
    () =>
      fonts
        .filter((f) => f.category === "sans" || f.category === "serif")
        .slice(0, 14)
        .map((f) => ({ value: f.id, label: f.name })),
    [],
  )

  const codeFontOptions = useMemo(
    () =>
      fonts
        .filter((f) => f.category === "mono")
        .slice(0, 12)
        .map((f) => ({ value: f.id, label: f.name })),
    [],
  )

  const activeTheme = selectedTheme(
    library,
    preference,
    resolved === "light" ? "light" : "dark",
  )

  const currentInterfaceFont =
    activeTheme?.fonts?.interface?.family ?? "geist-sans"
  const currentReadingFont = activeTheme?.fonts?.reading?.family ?? "geist-sans"
  const currentCodeFont = activeTheme?.fonts?.code?.family ?? "geist-mono"

  useEffect(() => {
    return () => {
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current)
      abortRef.current?.abort()
    }
  }, [])

  function updateWorkspaceFont(
    role: "interface" | "reading" | "code",
    fontId: string,
  ) {
    const tone = resolved === "light" ? "light" : "dark"
    const base =
      findTheme(library, library.active) ??
      preset(tone === "light" ? "rabit-white" : "rabit-black")!
    const draftBase = preset(base.id)
      ? editable(base, `${base.name} Custom`)
      : structuredClone(base)

    const nextTheme = {
      ...draftBase,
      fonts: {
        ...draftBase.fonts,
        [role]: { ...draftBase.fonts?.[role], family: fontId },
      },
    }
    try {
      savePersonalTheme(nextTheme)
    } catch {
      toast.error("Unable to save custom font pairing.")
    }
  }

  function scheduleUsernameCheck(candidate: string) {
    if (checkTimerRef.current) clearTimeout(checkTimerRef.current)
    abortRef.current?.abort()

    const trimmed = candidate.trim().toLowerCase()
    if (!trimmed) {
      setUsernameStatus({ state: "idle", message: "" })
      return
    }

    setUsernameStatus({
      state: "checking",
      message: "Checking availability…",
    })

    checkTimerRef.current = setTimeout(async () => {
      const controller = new AbortController()
      abortRef.current = controller
      try {
        const res = await fetch(
          `/api/identity/username?candidate=${encodeURIComponent(trimmed)}`,
          { cache: "no-store", signal: controller.signal },
        )
        const payload = (await res.json()) as {
          valid?: boolean
          available?: boolean
          reason?: string
        }
        if (controller.signal.aborted) return
        if (!payload.valid) {
          setUsernameStatus({
            state: "invalid",
            message: payload.reason ?? "Enter a valid username.",
          })
          return
        }
        if (!payload.available) {
          setUsernameStatus({
            state: "unavailable",
            message: payload.reason ?? "That username is already taken.",
          })
          return
        }
        setUsernameStatus({
          state: "available",
          message: "Username is available.",
        })
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return
        setUsernameStatus({ state: "idle", message: "" })
      }
    }, 280)
  }

  async function verifyUsernameNow(candidate: string): Promise<boolean> {
    const trimmed = candidate.trim().toLowerCase()
    const parsed = profileStepSchema.safeParse({
      displayName: values.displayName,
      username: trimmed,
      bio: values.bio,
    })

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "root")
        if (!nextErrors[key]) nextErrors[key] = issue.message
      }
      setFieldErrors(nextErrors)
      return false
    }

    try {
      const res = await fetch(
        `/api/identity/username?candidate=${encodeURIComponent(trimmed)}`,
        { cache: "no-store" },
      )
      const payload = (await res.json()) as {
        valid?: boolean
        available?: boolean
        reason?: string
      }
      if (!payload.valid || !payload.available) {
        const reason =
          payload.reason ?? "Choose a different available username."
        setFieldErrors({ username: reason })
        setUsernameStatus({
          state: payload.valid ? "unavailable" : "invalid",
          message: reason,
        })
        return false
      }
    } catch {
      setFormError("Could not verify username availability. Try again.")
      return false
    }

    setFieldErrors({})
    return true
  }

  const workflowDefinition: WorkflowStep<OnboardingDraftValues>[] = useMemo(
    () => [
      {
        id: "profile",
        title: "Profile",
        validate: async (draft) => verifyUsernameNow(draft.username),
      },
      {
        id: "experience",
        title: "Experience",
        optional: true,
        validate: (draft) =>
          experienceStepSchema.safeParse({ experience: draft.experience })
            .success,
      },
      {
        id: "interests",
        title: "Interests",
        optional: true,
        validate: (draft) =>
          interestsStepSchema.safeParse({ interests: draft.interests }).success,
      },
      {
        id: "goals",
        title: "Goals",
        optional: true,
        validate: (draft) =>
          goalsStepSchema.safeParse({
            goals: draft.goals,
            dailyStudyMinutes: draft.dailyStudyMinutes,
          }).success,
      },
      {
        id: "appearance",
        title: "Appearance",
        optional: true,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values.displayName, values.bio],
  )

  async function persistProgress(nextDraft: OnboardingDraftValues) {
    const res = await fetch("/api/identity/onboarding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextDraft),
    })

    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as {
        error?: {
          message?: string
          fieldErrors?: Record<string, string[]>
        }
      } | null
      const usernameErr = payload?.error?.fieldErrors?.username?.[0]
      if (usernameErr) {
        setFieldErrors({ username: usernameErr })
        throw new Error(usernameErr)
      }
      throw new Error(
        payload?.error?.message ?? "Unable to save onboarding progress.",
      )
    }
  }

  async function persistAppearanceSnapshot() {
    const activeId = library.active
    const isUuid =
      !!activeId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        activeId,
      )
    const activeCustom =
      activeId && library.themes.some((t) => t.id === activeId)
        ? library.themes.find((t) => t.id === activeId)
        : undefined
    const mode =
      preference === "light" || preference === "dark" || preference === "system"
        ? preference
        : "dark"

    await fetch("/api/identity/appearance", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        preferences: {
          appearanceMode: mode,
          activeCustomThemeId: isUuid ? activeId : null,
          builtinThemeKey: activeId && !activeCustom ? activeId : null,
          systemLightThemeKey: library.system.light,
          systemDarkThemeKey: library.system.dark,
          interfaceFontKey: activeCustom?.fonts?.interface?.family ?? null,
          readingFontKey: activeCustom?.fonts?.reading?.family ?? null,
          codeFontKey: activeCustom?.fonts?.code?.family ?? null,
          density,
          expectedRevision: 1,
        },
        customThemes: activeCustom ? [activeCustom] : [],
        favoriteBuiltins: library.favorites.filter((id) =>
          builtInThemes.some((item) => item.id === id),
        ),
        force: true,
      }),
    }).catch(() => undefined)
  }

  async function completeOnboarding(nextDraft: OnboardingDraftValues) {
    setSubmitting(true)
    setFormError("")
    try {
      const res = await fetch("/api/identity/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: nextDraft.displayName,
          username: nextDraft.username.trim().toLowerCase(),
          bio: nextDraft.bio,
          experience: nextDraft.experience,
          interests: nextDraft.interests,
          goals: nextDraft.goals,
          dailyStudyMinutes: nextDraft.dailyStudyMinutes,
          completedSteps: nextDraft.completedSteps,
          skippedSteps: nextDraft.skippedSteps,
        }),
      })

      const payload = (await res.json().catch(() => null)) as {
        error?: {
          message?: string
          fieldErrors?: Record<string, string[]>
        }
      } | null

      if (!res.ok) {
        const usernameErr = payload?.error?.fieldErrors?.username?.[0]
        if (usernameErr) {
          setFieldErrors({ username: usernameErr })
          setValues((prev) => ({ ...prev, currentStep: "profile" }))
        }
        setFormError(
          payload?.error?.message ?? "Unable to complete setup. Try again.",
        )
        setSubmitting(false)
        return
      }

      await persistAppearanceSnapshot()
      toast.success("Your Rabit workspace is ready.")
      router.replace(nextPath)
      router.refresh()
    } catch {
      setFormError("Unable to complete setup. Check your connection and retry.")
      setSubmitting(false)
    }
  }

  async function handleStepAdvance(skip = false) {
    if (submitting) return
    setFormError("")
    setFieldErrors({})

    const current = values.currentStep
    const decision = await advanceWorkflow(
      workflowDefinition,
      current,
      values,
      {
        skip,
      },
    )
    if (decision.status === "invalid") return

    const completedSteps = skip
      ? values.completedSteps
      : Array.from(new Set([...values.completedSteps, current]))

    const skippedSteps =
      skip && current !== "profile"
        ? Array.from(new Set([...values.skippedSteps, current]))
        : values.skippedSteps.filter((step) => step !== current)

    if (decision.status === "complete") {
      await completeOnboarding({
        ...values,
        completedSteps,
        skippedSteps,
      })
      return
    }

    if (decision.status !== "next") return

    const nextDraft: OnboardingDraftValues = {
      ...values,
      currentStep: decision.id as OnboardingStepId,
      completedSteps,
      skippedSteps,
    }

    setSubmitting(true)
    try {
      await persistProgress(nextDraft)
      setValues(nextDraft)
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save progress.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleBack() {
    if (submitting || currentIndex <= 0) return
    setFormError("")
    setFieldErrors({})
    const previousStep = onboardingStepOrder[currentIndex - 1]!
    setValues((prev) => ({ ...prev, currentStep: previousStep }))
  }

  async function handleMobileHeaderBack() {
    if (submitting) return
    if (currentIndex > 0) {
      handleBack()
      return
    }
    const hasUnsaved =
      values.displayName !== initialDraft.displayName ||
      values.username !== initialDraft.username ||
      values.bio !== initialDraft.bio
    if (hasUnsaved) {
      const leave = await confirm({
        title: "Leave onboarding?",
        description:
          "Your latest profile changes have not been saved yet. Leave onboarding for now?",
        confirmLabel: "Leave",
      })
      if (!leave) return
    }
    router.push("/docs")
  }

  function toggleArraySelection(key: "interests" | "goals", itemKey: string) {
    setValues((prev) => {
      const existing = prev[key]
      const exists = existing.includes(itemKey)
      return {
        ...prev,
        [key]: exists
          ? existing.filter((entry) => entry !== itemKey)
          : [...existing, itemKey],
      }
    })
  }

  const copy = stepCopy[values.currentStep]
  const isFinalStep = currentIndex === onboardingStepOrder.length - 1

  return (
    <IdentityShell
      authenticated
      mobileTitle={stepLabels[currentIndex]}
      mobileSubtitle={`${currentIndex + 1} of ${onboardingStepOrder.length}`}
      onMobileBack={() => void handleMobileHeaderBack()}
    >
      <main className="identity-split-main">
        <IdentityCard scene={values.currentStep} showBrandHeader={false}>
          <div className="identity-onboarding-form">
            <IdentityProgress
              current={currentIndex}
              total={onboardingStepOrder.length}
              stepLabel={stepLabels[currentIndex]!}
            />

            <div className="identity-step-heading">
              <h1>{copy.title}</h1>
              <p>{copy.subtitle}</p>
            </div>

            {formError && (
              <InlineMessage variant="danger" role="alert">
                {formError}
              </InlineMessage>
            )}

            {values.currentStep === "profile" && (
              <div className="identity-form-stack">
                <div className="identity-onboarding-avatar">
                  <Avatar
                    seed={values.avatarSeed}
                    version={values.avatarVersion}
                    name={values.displayName || "Rabit Learner"}
                    size="xl"
                    shape="rounded"
                    decorative
                  />
                  <div className="identity-onboarding-avatar-copy">
                    <strong>
                      {values.displayName || "Your Rabit identity"}
                    </strong>
                    <span>
                      @{values.username ? values.username : "username"}
                    </span>
                  </div>
                </div>

                <FormField
                  id="onboarding-display-name"
                  label="Display name"
                  required
                  error={fieldErrors.displayName}
                >
                  {(props) => (
                    <Input
                      {...props}
                      value={values.displayName}
                      maxLength={80}
                      placeholder="Your name"
                      onChange={(event) =>
                        setValues((prev) => ({
                          ...prev,
                          displayName: event.target.value,
                        }))
                      }
                    />
                  )}
                </FormField>

                <FormField
                  id="onboarding-username"
                  label="Username"
                  required
                  error={fieldErrors.username}
                  description="3-30 lowercase letters, numbers, or underscores."
                >
                  {(props) => (
                    <div
                      className="identity-form-stack"
                      style={{ gap: "0.4rem" }}
                    >
                      <Input
                        {...props}
                        value={values.username}
                        maxLength={30}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        placeholder="Choose a username"
                        onChange={(event) => {
                          const nextUsername = event.target.value
                            .toLowerCase()
                            .replace(/\s+/g, "")
                          setFieldErrors((prev) => {
                            const next = { ...prev }
                            delete next.username
                            return next
                          })
                          setValues((prev) => ({
                            ...prev,
                            username: nextUsername,
                          }))
                          scheduleUsernameCheck(nextUsername)
                        }}
                      />
                      {usernameStatus.state !== "idle" &&
                        !fieldErrors.username && (
                          <span
                            className="identity-username-status"
                            data-state={usernameStatus.state}
                            role="status"
                          >
                            {usernameStatus.state === "checking" && (
                              <Loader size="xs" />
                            )}
                            {usernameStatus.state === "available" && (
                              <Icon name="check" size={12} />
                            )}
                            <span>{usernameStatus.message}</span>
                          </span>
                        )}
                    </div>
                  )}
                </FormField>

                <FormField
                  id="onboarding-bio"
                  label="Short bio (optional)"
                  error={fieldErrors.bio}
                >
                  {(props) => (
                    <Textarea
                      {...props}
                      rows={3}
                      maxLength={280}
                      showCount
                      value={values.bio}
                      placeholder="What are you learning or building?"
                      onChange={(event) =>
                        setValues((prev) => ({
                          ...prev,
                          bio: event.target.value,
                        }))
                      }
                    />
                  )}
                </FormField>
              </div>
            )}

            {values.currentStep === "experience" && (
              <div
                className="identity-choice-list"
                role="group"
                aria-label="Experience level"
              >
                {experienceLevels.map((item) => {
                  const selected = values.experience === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      className="identity-choice-row"
                      aria-pressed={selected}
                      onClick={() =>
                        setValues((prev) => ({
                          ...prev,
                          experience: selected ? null : item.value,
                        }))
                      }
                    >
                      <div className="identity-choice-copy">
                        <strong>{item.label}</strong>
                        <span>{item.description}</span>
                      </div>
                      <span
                        className="identity-selection-indicator"
                        aria-hidden="true"
                      >
                        {selected && <Icon name="check" size={12} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {values.currentStep === "interests" && (
              <div
                className="identity-selection-grid"
                role="group"
                aria-label="Topics of interest"
              >
                {interestCatalog.map((topic) => {
                  const selected = values.interests.includes(topic.key)
                  return (
                    <button
                      key={topic.key}
                      type="button"
                      className="identity-grid-option"
                      aria-pressed={selected}
                      onClick={() =>
                        toggleArraySelection("interests", topic.key)
                      }
                    >
                      <span className="identity-grid-option-label">
                        <Icon name={interestIcons[topic.key]} size={16} />
                        <span>{topic.label}</span>
                      </span>
                      {selected && <Icon name="check" size={12} />}
                    </button>
                  )
                })}
              </div>
            )}

            {values.currentStep === "goals" && (
              <div className="identity-form-stack">
                <div
                  className="identity-choice-list"
                  role="group"
                  aria-label="Learning goals"
                >
                  {learningGoalsCatalog.map((goal) => {
                    const selected = values.goals.includes(goal.key)
                    return (
                      <button
                        key={goal.key}
                        type="button"
                        className="identity-choice-row"
                        aria-pressed={selected}
                        onClick={() => toggleArraySelection("goals", goal.key)}
                      >
                        <div className="identity-choice-copy">
                          <strong>{goal.label}</strong>
                        </div>
                        <span
                          className="identity-selection-indicator"
                          aria-hidden="true"
                        >
                          {selected && <Icon name="check" size={12} />}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="identity-form-stack" style={{ gap: "0.45rem" }}>
                  <span className="ui-label">Daily study pace</span>
                  <SegmentedControl
                    label="Daily study pace"
                    options={studyTargetSegments}
                    value={
                      values.dailyStudyMinutes !== null
                        ? String(values.dailyStudyMinutes)
                        : "0"
                    }
                    onValueChange={(nextValue) =>
                      setValues((prev) => ({
                        ...prev,
                        dailyStudyMinutes: Number(nextValue) as
                          0 | 15 | 30 | 60,
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {values.currentStep === "appearance" && (
              <div className="identity-form-stack">
                <div className="identity-form-stack" style={{ gap: "0.45rem" }}>
                  <span className="ui-label">Color mode</span>
                  <div className="identity-action-group">
                    {appearanceOptions.map((option) => (
                      <Button
                        key={option.value}
                        type="button"
                        size="sm"
                        variant={
                          preference === option.value ? "primary" : "outline"
                        }
                        leading={<Icon name={option.icon} size={16} />}
                        onClick={() => {
                          useThemeStudio.getState().preview(null)
                          if (option.value !== "system")
                            selectLibraryTheme(null)
                          setPreference(option.value)
                        }}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="identity-form-stack" style={{ gap: "0.45rem" }}>
                  <span className="ui-label">Theme preset</span>
                  <div className="identity-selection-grid">
                    {curatedThemes.map((item) => {
                      const selected = library.active === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="identity-grid-option"
                          aria-pressed={selected}
                          onClick={() => {
                            useThemeStudio.getState().preview(null)
                            setPreference(item.appearance)
                            selectLibraryTheme(item.id)
                          }}
                        >
                          <span>{item.name}</span>
                          {selected && <Icon name="check" size={12} />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="identity-font-grid">
                  <FormField id="onboarding-font-ui" label="Interface">
                    {(props) => (
                      <SelectField
                        id={props.id}
                        label="Interface font"
                        size="sm"
                        options={interfaceFontOptions}
                        value={currentInterfaceFont}
                        onValueChange={(fontId) =>
                          updateWorkspaceFont("interface", fontId)
                        }
                      />
                    )}
                  </FormField>

                  <FormField id="onboarding-font-reading" label="Reading">
                    {(props) => (
                      <SelectField
                        id={props.id}
                        label="Reading font"
                        size="sm"
                        options={readingFontOptions}
                        value={currentReadingFont}
                        onValueChange={(fontId) =>
                          updateWorkspaceFont("reading", fontId)
                        }
                      />
                    )}
                  </FormField>

                  <FormField id="onboarding-font-code" label="Code">
                    {(props) => (
                      <SelectField
                        id={props.id}
                        label="Code font"
                        size="sm"
                        options={codeFontOptions}
                        value={currentCodeFont}
                        onValueChange={(fontId) =>
                          updateWorkspaceFont("code", fontId)
                        }
                      />
                    )}
                  </FormField>
                </div>

                <div className="identity-form-stack" style={{ gap: "0.45rem" }}>
                  <span className="ui-label">Reading density</span>
                  <SegmentedControl
                    label="Reading density"
                    options={[
                      { value: "compact", label: "Compact" },
                      { value: "comfortable", label: "Comfortable" },
                      { value: "spacious", label: "Spacious" },
                    ]}
                    value={density}
                    onValueChange={(val) => setDensity(val as DensityOption)}
                  />
                </div>

                <div className="identity-appearance-preview">
                  <div className="identity-step-meta">
                    <span>Live preview ({resolved ?? "dark"})</span>
                    <Link
                      href="/settings/appearance"
                      className="identity-muted-link"
                    >
                      Theme Studio
                    </Link>
                  </div>
                  <div className="identity-appearance-preview-sample">
                    <strong>Binary search invariants</strong>
                    <p>Structured visual hierarchy for focused reading.</p>
                    <code>O(log n) worst-case lookup</code>
                  </div>
                </div>
              </div>
            )}

            <IdentityFormActions
              canGoBack={currentIndex > 0}
              onBack={handleBack}
              canSkip={copy.optional}
              onSkip={() => void handleStepAdvance(true)}
              primaryLabel={isFinalStep ? "Finish setup" : "Continue"}
              pendingLabel={isFinalStep ? "Completing setup…" : "Saving…"}
              loading={submitting}
              onPrimary={() => void handleStepAdvance(false)}
            />
          </div>
        </IdentityCard>
        {confirmDialog}
      </main>
    </IdentityShell>
  )
}
