import {
  isMfaGateState,
  onboardingStepOrder,
  sanitizeInternalPath,
  type OnboardingStepId,
} from "@rabit/auth"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { OnboardingWorkflow } from "@/features/identity/components/onboarding-workflow"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import type { OnboardingDraftValues } from "@/features/identity/types"
import "@/features/identity/identity.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Complete your setup",
  description: "Personalize your Rabit profile, learning goals, and workspace.",
}

const optionalStepSet = new Set([
  "experience",
  "interests",
  "goals",
  "appearance",
])

function normalizeStep(value: string | undefined): OnboardingStepId {
  return onboardingStepOrder.includes(value as OnboardingStepId)
    ? (value as OnboardingStepId)
    : "profile"
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const safeNext = sanitizeInternalPath(next, "/docs")
  const identity = await getServerIdentityContext()

  if (identity.state === "anonymous" || identity.state === "session_expired") {
    redirect(
      `/auth?next=${encodeURIComponent(`/onboarding?next=${encodeURIComponent(safeNext)}`)}`,
    )
  }

  if (isMfaGateState(identity.state)) {
    redirect(
      `/auth/verify?next=${encodeURIComponent(`/onboarding?next=${encodeURIComponent(safeNext)}`)}`,
    )
  }

  if (identity.state === "authenticated") {
    redirect(safeNext)
  }

  const completedSteps = (identity.onboarding?.completed_steps ?? []).filter(
    (step): step is OnboardingStepId =>
      onboardingStepOrder.includes(step as OnboardingStepId),
  )

  const skippedSteps = (identity.onboarding?.skipped_steps ?? []).filter(
    (step): step is "experience" | "interests" | "goals" | "appearance" =>
      optionalStepSet.has(step),
  )

  const exp = identity.profile?.experience
  const experience =
    exp === "beginner" || exp === "intermediate" || exp === "advanced"
      ? exp
      : null

  const dailyStudy = identity.preferences?.daily_study_minutes
  const dailyStudyMinutes =
    dailyStudy === 0 ||
    dailyStudy === 15 ||
    dailyStudy === 30 ||
    dailyStudy === 60
      ? dailyStudy
      : null

  const initialDraft: OnboardingDraftValues = {
    currentStep: normalizeStep(identity.onboarding?.current_step),
    completedSteps,
    skippedSteps,
    displayName:
      identity.profile?.display_name?.trim() ||
      identity.user?.suggestedDisplayName ||
      "",
    username: identity.profile?.username ?? "",
    bio: identity.profile?.bio ?? "",
    experience,
    interests: identity.interests,
    goals: identity.goals,
    dailyStudyMinutes,
    avatarSeed: identity.profile?.avatar_seed ?? null,
    avatarVersion: identity.profile?.avatar_version ?? 1,
  }

  const rawDensity = identity.appearance?.density
  const initialDensity =
    rawDensity === "compact" ||
    rawDensity === "comfortable" ||
    rawDensity === "spacious"
      ? rawDensity
      : "comfortable"

  return (
    <OnboardingWorkflow
      initialDraft={initialDraft}
      nextPath={safeNext}
      initialDensity={initialDensity}
    />
  )
}
