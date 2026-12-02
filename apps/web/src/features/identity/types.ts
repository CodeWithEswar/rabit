import type {
  AssuranceLevel,
  IdentityState,
  OnboardingStepId,
  SecurityEventType,
  SessionDeviceSummary,
} from "@rabit/auth"
import type { Database, Json } from "@rabit/database"

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]
export type OnboardingRow =
  Database["public"]["Tables"]["user_onboarding"]["Row"]
export type PreferencesRow =
  Database["public"]["Tables"]["user_preferences"]["Row"]
export type AppearancePreferencesRow =
  Database["public"]["Tables"]["user_appearance_preferences"]["Row"]
export type UserThemeRow = Database["public"]["Tables"]["user_themes"]["Row"]

export type MfaFactorSummary = {
  id: string
  friendlyName: string
  factorType: "totp" | "phone" | "webauthn"
  status: "verified" | "unverified"
  createdAt: string
  updatedAt: string
}

export type SecurityEventRecord = {
  id: string
  eventType: SecurityEventType
  outcome: "success" | "failure" | "denied"
  requestId: string | null
  metadata: Json
  occurredAt: string
}

export type ServerIdentityContext = {
  configured: boolean
  state: IdentityState
  user: {
    id: string
    email: string | null
    googleConnected: boolean
    suggestedDisplayName: string
    createdAt: string
    lastSignInAt: string | null
  } | null
  currentAssurance: AssuranceLevel | null
  nextAssurance: AssuranceLevel | null
  recentAuthAt: number | null
  recentlyAuthenticated: boolean
  sessionId: string | null
  sessionSummary: SessionDeviceSummary | null
  lastVerifiedAt: string | null
  factors: MfaFactorSummary[]
  profile: ProfileRow | null
  onboarding: OnboardingRow | null
  preferences: PreferencesRow | null
  interests: string[]
  goals: string[]
  appearance: AppearancePreferencesRow | null
  customThemes: UserThemeRow[]
  favoriteThemes: {
    builtin: string[]
    custom: string[]
  }
}

export type OnboardingDraftValues = {
  currentStep: OnboardingStepId
  completedSteps: OnboardingStepId[]
  skippedSteps: ("experience" | "interests" | "goals" | "appearance")[]
  displayName: string
  username: string
  bio: string
  experience: "beginner" | "intermediate" | "advanced" | null
  interests: string[]
  goals: string[]
  dailyStudyMinutes: 0 | 15 | 30 | 60 | null
  avatarSeed?: string | null
  avatarVersion?: number
}
