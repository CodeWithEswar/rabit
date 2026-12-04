import type { AccessDecision, Actor } from "@rabit/foundation/contracts"

export type IdentityState =
  | "anonymous"
  | "authenticating"
  | "mfa_enrollment_required"
  | "mfa_verification_required"
  | "mfa_enrolling"
  | "mfa_verifying"
  | "mfa_required"
  | "recovery_required"
  | "onboarding_required"
  | "authenticated"
  | "session_expired"

export const mfaGateStates = [
  "mfa_enrollment_required",
  "mfa_verification_required",
  "mfa_enrolling",
  "mfa_verifying",
  "mfa_required",
  "recovery_required",
] as const

export function isMfaGateState(
  state: IdentityState | null | undefined,
): boolean {
  return Boolean(state && (mfaGateStates as readonly string[]).includes(state))
}

export function isMfaEnrollmentState(
  state: IdentityState | null | undefined,
): boolean {
  return state === "mfa_enrollment_required" || state === "mfa_enrolling"
}

export type AssuranceLevel = "aal1" | "aal2"

export type McpTokenAudience = "rabit-web" | "rabit-mcp"

export type IdentityActor = Actor & {
  assurance: AssuranceLevel
  onboardingCompleted: boolean
  recentAuthAt?: number
  audience: McpTokenAudience
}

export type IdentityContextInput = {
  authenticated: boolean
  expired?: boolean
  currentAssurance: AssuranceLevel | null
  nextAssurance: AssuranceLevel | null
  hasVerifiedMfaFactor?: boolean
  onboardingCompleted: boolean
  recoveryRequired?: boolean
}

/** Derive authoritative identity state from validated server auth, MFA, & onboarding status. */
export function deriveIdentityState(
  input: IdentityContextInput,
): IdentityState {
  if (input.expired) return "session_expired"
  if (!input.authenticated) return "anonymous"
  if (input.recoveryRequired) return "recovery_required"
  const hasVerifiedFactor =
    input.hasVerifiedMfaFactor ??
    (input.nextAssurance === "aal2" || input.currentAssurance === "aal2")
  if (!hasVerifiedFactor) {
    return "mfa_enrollment_required"
  }
  if (input.currentAssurance !== "aal2") {
    return "mfa_verification_required"
  }
  if (!input.onboardingCompleted) return "onboarding_required"
  return "authenticated"
}

export function authorizeIdentity(
  actor: IdentityActor | null,
  capability: string,
  options: {
    requireAal2?: boolean
    maxAuthAgeSeconds?: number
    nowMs?: number
  } = {},
): AccessDecision {
  if (!actor) return { allowed: false, reason: "unauthenticated" }
  if (options.requireAal2 && actor.assurance !== "aal2") {
    return { allowed: false, reason: "forbidden" }
  }
  if (
    options.maxAuthAgeSeconds !== undefined &&
    actor.recentAuthAt !== undefined &&
    ((options.nowMs ?? Date.now()) - actor.recentAuthAt) / 1000 >
      options.maxAuthAgeSeconds
  ) {
    return { allowed: false, reason: "forbidden" }
  }
  return actor.capabilities.includes(capability)
    ? { allowed: true }
    : { allowed: false, reason: "forbidden" }
}

const allowedInternalPrefixes = [
  "/",
  "/docs",
  "/workspace",
  "/learning",
  "/leaderboard",
  "/design-system",
  "/onboarding",
  "/settings/account",
  "/settings/security",
  "/settings/appearance",
  "/settings/mcp",
  "/auth/verify",
  "/oauth/consent",
] as const

/** Strictly sanitize internal redirect destinations to prevent open redirects. */
export function sanitizeInternalPath(
  candidate: string | null | undefined,
  fallback = "/docs",
): string {
  if (!candidate) return fallback
  const trimmed = candidate.trim()
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    Array.from(trimmed).some((ch) => {
      const code = ch.charCodeAt(0)
      return code < 32 || code === 127
    })
  ) {
    return fallback
  }
  try {
    const parsed = new URL(trimmed, "https://rabit.local")
    if (parsed.origin !== "https://rabit.local") return fallback
    const normalized = parsed.pathname + parsed.search + parsed.hash
    if (
      parsed.pathname === "/auth" ||
      parsed.pathname.startsWith("/auth/callback")
    ) {
      return fallback
    }
    const allowed = allowedInternalPrefixes.some((prefix) =>
      prefix === "/"
        ? parsed.pathname === "/"
        : parsed.pathname === prefix ||
          parsed.pathname.startsWith(prefix + "/"),
    )
    return allowed ? normalized : fallback
  } catch {
    return fallback
  }
}

export const reservedUsernames = [
  "admin",
  "administrator",
  "api",
  "appearance",
  "account",
  "auth",
  "callback",
  "docs",
  "help",
  "login",
  "logout",
  "me",
  "moderator",
  "null",
  "onboarding",
  "profile",
  "rabit",
  "register",
  "root",
  "security",
  "settings",
  "signin",
  "signup",
  "staff",
  "support",
  "system",
  "undefined",
  "verify",
] as const

export const reservedUsernameSet = new Set<string>(reservedUsernames)

export const onboardingStepOrder = [
  "profile",
  "experience",
  "interests",
  "goals",
  "appearance",
] as const

export type OnboardingStepId = (typeof onboardingStepOrder)[number]

export const experienceLevels = [
  {
    value: "beginner",
    label: "Beginner",
    description:
      "Starting with core programming concepts, fundamentals, and guided walkthroughs.",
  },
  {
    value: "intermediate",
    label: "Intermediate",
    description:
      "Comfortable writing code and building deeper intuition for algorithms and systems.",
  },
  {
    value: "advanced",
    label: "Advanced",
    description:
      "Focusing on distributed architecture, performance tradeoffs, and formal depth.",
  },
] as const

export const interestCatalog = [
  { key: "getting-started", label: "Getting started", published: true },
  { key: "authoring", label: "Technical authoring", published: true },
  { key: "data-structures", label: "Data structures", published: false },
  { key: "algorithms", label: "Algorithms", published: false },
  { key: "programming", label: "Programming", published: false },
  { key: "databases", label: "Databases", published: false },
  { key: "operating-systems", label: "Operating systems", published: false },
  { key: "computer-networks", label: "Computer networks", published: false },
  { key: "system-design", label: "System design", published: false },
  {
    key: "artificial-intelligence",
    label: "Artificial intelligence",
    published: false,
  },
  {
    key: "software-engineering",
    label: "Software engineering",
    published: false,
  },
  { key: "cybersecurity", label: "Cybersecurity", published: false },
] as const

export const learningGoalsCatalog = [
  { key: "cs-fundamentals", label: "Computer science fundamentals" },
  { key: "interview-prep", label: "Technical interview preparation" },
  { key: "problem-solving", label: "Problem solving" },
  { key: "system-design", label: "System design" },
  { key: "practical-projects", label: "Practical projects" },
  { key: "exam-prep", label: "Examination preparation" },
  { key: "exploring-tech", label: "Exploring new technologies" },
] as const

export const studyTargetOptions = [
  { value: "15", label: "15 minutes / day" },
  { value: "30", label: "30 minutes / day" },
  { value: "60", label: "60 minutes / day" },
  { value: "0", label: "Flexible schedule" },
] as const

export const securityPolicy = {
  requireMandatoryMfa: true,
  allowDisableMfa: false,
  requireMfaOnNewSession: true,
  recentVerificationMinutes: 15,
  sensitiveOperationIdleMinutes: 30,
  maximumSessionDays: 7,
  freshVerificationForCriticalActions: true,
  allowEmailOtpVerification: false,
  allowSmsOtpVerification: false,
} as const

export const verificationPurposes = [
  "new_session",
  "security_update",
  "disable_mfa",
  "remove_factor",
  "regenerate_recovery_codes",
  "revoke_sessions",
  "export_account_data",
  "delete_account",
  "authorize_mcp",
  "grant_permissions",
] as const

export type VerificationPurpose = (typeof verificationPurposes)[number]
export type VerificationFreshness = "recent" | "fresh"
export type VerificationTier = "session" | "sensitive" | "critical"
export type VerificationMethod =
  "totp" | "google_reauth" | "mfa_enrollment_required"

export interface VerificationRequest {
  purpose: VerificationPurpose
  freshness: VerificationFreshness
}

export type OperationPolicy = {
  purpose: VerificationPurpose
  tier: VerificationTier
  freshness: VerificationFreshness
  singleUse: boolean
  /** Whether AAL2 TOTP is strictly mandatory even when no MFA factor is enrolled yet. */
  requireEnrolledMfa: boolean
  title: string
  description: string
  confirmLabel: string
}

export const operationPolicies: Record<VerificationPurpose, OperationPolicy> = {
  new_session: {
    purpose: "new_session",
    tier: "session",
    freshness: "fresh",
    singleUse: false,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Enter the 6-digit verification code from your authenticator application to continue signing in.",
    confirmLabel: "Verify and continue",
  },
  security_update: {
    purpose: "security_update",
    tier: "sensitive",
    freshness: "recent",
    singleUse: false,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Confirm with your authenticator application before changing account security settings.",
    confirmLabel: "Verify and continue",
  },
  disable_mfa: {
    purpose: "disable_mfa",
    tier: "critical",
    freshness: "fresh",
    singleUse: true,
    requireEnrolledMfa: true,
    title: "Mandatory two-factor protection",
    description:
      "Two-factor authentication is required for all Rabit accounts and cannot be disabled.",
    confirmLabel: "Verify and continue",
  },
  remove_factor: {
    purpose: "remove_factor",
    tier: "critical",
    freshness: "fresh",
    singleUse: true,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Enter a fresh authenticator code before removing this authenticator factor.",
    confirmLabel: "Verify and continue",
  },
  regenerate_recovery_codes: {
    purpose: "regenerate_recovery_codes",
    tier: "critical",
    freshness: "fresh",
    singleUse: true,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Enter a fresh authenticator code to manage two-factor recovery options.",
    confirmLabel: "Verify and continue",
  },
  revoke_sessions: {
    purpose: "revoke_sessions",
    tier: "sensitive",
    freshness: "recent",
    singleUse: false,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Confirm with your authenticator application to sign out active sessions on other devices.",
    confirmLabel: "Verify and continue",
  },
  export_account_data: {
    purpose: "export_account_data",
    tier: "sensitive",
    freshness: "recent",
    singleUse: false,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Confirm with your authenticator application before exporting your personal Rabit account data.",
    confirmLabel: "Verify and export",
  },
  delete_account: {
    purpose: "delete_account",
    tier: "critical",
    freshness: "fresh",
    singleUse: true,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Fresh authenticator verification is required before permanently deleting your Rabit account.",
    confirmLabel: "Verify and continue",
  },
  authorize_mcp: {
    purpose: "authorize_mcp",
    tier: "critical",
    freshness: "fresh",
    singleUse: true,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Confirm with your authenticator application before authorizing an MCP client connection.",
    confirmLabel: "Authorize connection",
  },
  grant_permissions: {
    purpose: "grant_permissions",
    tier: "sensitive",
    freshness: "recent",
    singleUse: false,
    requireEnrolledMfa: true,
    title: "Verify your identity",
    description:
      "Confirm with your authenticator application before granting sensitive application permissions.",
    confirmLabel: "Verify and continue",
  },
}

export type VerificationChallenge = {
  code: "VERIFICATION_REQUIRED"
  purpose: VerificationPurpose
  freshness: VerificationFreshness
  method: VerificationMethod
  operationDigest: string
  title: string
  description: string
  confirmLabel: string
}

export type SessionDeviceSummary = {
  sessionId: string
  browser: string
  os: string
  deviceCategory: "Desktop" | "Mobile" | "Tablet" | "Unknown"
  createdAt: string | null
  lastRefreshedAt: string | null
  assuranceLevel: AssuranceLevel
  withinMaxLifetime: boolean
  withinSensitiveIdle: boolean
}

/** Canonical descriptive device metadata parsed from User-Agent (non-authoritative). */
export function parseUserAgentSummary(
  userAgent: string | null | undefined,
): Pick<SessionDeviceSummary, "browser" | "os" | "deviceCategory"> {
  if (!userAgent) {
    return {
      browser: "Unknown browser",
      os: "Unknown OS",
      deviceCategory: "Unknown",
    }
  }
  const ua = userAgent.toLowerCase()

  let browser = "Browser"
  if (ua.includes("edg/")) browser = "Microsoft Edge"
  else if (ua.includes("firefox/")) browser = "Firefox"
  else if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera"
  else if (ua.includes("chrome/") || ua.includes("crios/")) browser = "Chrome"
  else if (ua.includes("safari/") && !ua.includes("chrome/")) browser = "Safari"

  let os = "Unknown OS"
  if (ua.includes("windows")) os = "Windows"
  else if (ua.includes("iphone") || ua.includes("ipad")) os = "iOS"
  else if (ua.includes("android")) os = "Android"
  else if (ua.includes("mac os x") || ua.includes("macintosh")) os = "macOS"
  else if (ua.includes("linux")) os = "Linux"

  let deviceCategory: SessionDeviceSummary["deviceCategory"] = "Desktop"
  if (ua.includes("ipad") || ua.includes("tablet")) deviceCategory = "Tablet"
  else if (
    ua.includes("mobile") ||
    ua.includes("iphone") ||
    ua.includes("android")
  ) {
    deviceCategory = "Mobile"
  }

  return { browser, os, deviceCategory }
}

/** Deterministic canonical operation binding key (digest or bounded token). */
export async function computeOperationDigest(
  purpose: VerificationPurpose,
  resourceKey?: string | null,
): Promise<string> {
  const canonical = resourceKey ? `${purpose}:${resourceKey}` : purpose
  const encoded = new TextEncoder().encode(canonical)
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded)
  const bytes = Array.from(new Uint8Array(hashBuffer))
  return bytes.map((b) => b.toString(16).padStart(2, "0")).join("")
}

export const securityEventTypes = [
  "account.created",
  "session.established",
  "auth.signin",
  "auth.signout",
  "onboarding.completed",
  "mfa.enrolled",
  "mfa.verified",
  "mfa.challenge_failed",
  "mfa.unenrolled",
  "verification.completed",
  "verification.grant_consumed",
  "verification.expired",
  "session.revoked_others",
  "session.revoked_all",
  "recovery.initiated",
  "recovery.completed",
  "account.deletion_requested",
  "account.deleted",
  "avatar.initialized",
  "avatar.backfilled",
  "mcp.authorization.requested",
  "mcp.authorization.approved",
  "mcp.authorization.denied",
  "mcp.authorization.revoked",
  "mcp.authorization.revoked_all",
  "mcp.preferences.updated",
  "mcp.scope.denied",
  "mcp.operation.approved",
  "mcp.operation.executed",
  "mcp.rate_limit.exceeded",
  "theme.preview.created",
  "theme.proposal.submitted",
  "theme.proposal.approved",
  "theme.proposal.rejected",
  "theme.proposal.expired",
  "theme.applied",
  "theme.revision.created",
  "theme.revision.restored",
  "theme.deleted",
  "mcp.appearance_policy.updated",
  "note.created",
  "note.updated",
  "note.deleted",
  "bookmark.added",
  "bookmark.removed",
  "highlight.created",
  "article.started",
  "article.completed",
  "study_session.started",
  "study_session.completed",
  "study_task.completed",
  "xp.earned",
  "level.advanced",
  "rank.advanced",
  "achievement.unlocked",
  "roadmap.enrolled",
  "roadmap.milestone_completed",
  "roadmap.completed",
  "objective.completed",
  "streak.milestone_reached",
  "revision.reviewed",
] as const

export type SecurityEventType = (typeof securityEventTypes)[number]

export const securityEventLabels: Record<SecurityEventType, string> = {
  "account.created": "Account initialized",
  "session.established": "New session established",
  "auth.signin": "Signed in with Google",
  "auth.signout": "Signed out",
  "onboarding.completed": "Onboarding completed",
  "mfa.enrolled": "Authenticator app enrolled",
  "mfa.verified": "Two-factor challenge verified",
  "mfa.challenge_failed": "Verification challenge failed",
  "mfa.unenrolled": "Authenticator app removed",
  "verification.completed": "Identity verification completed",
  "verification.grant_consumed": "Critical verification grant consumed",
  "verification.expired": "Verification window expired",
  "session.revoked_others": "Other sessions signed out",
  "session.revoked_all": "All sessions signed out",
  "recovery.initiated": "Account recovery initiated",
  "recovery.completed": "Account recovery completed",
  "account.deletion_requested": "Account deletion requested",
  "account.deleted": "Account deleted",
  "avatar.initialized": "Geometric avatar initialized",
  "avatar.backfilled": "Geometric avatar backfilled",
  "mcp.authorization.requested": "MCP access requested",
  "mcp.authorization.approved": "MCP access approved",
  "mcp.authorization.denied": "MCP access denied",
  "mcp.authorization.revoked": "MCP access revoked",
  "mcp.authorization.revoked_all": "All MCP connections revoked",
  "mcp.preferences.updated": "MCP preferences updated",
  "mcp.scope.denied": "MCP scope denied",
  "mcp.operation.approved": "MCP operation approved",
  "mcp.operation.executed": "MCP operation executed",
  "mcp.rate_limit.exceeded": "MCP rate limit reached",
  "theme.preview.created": "Theme preview created",
  "theme.proposal.submitted": "Theme change proposal submitted",
  "theme.proposal.approved": "Theme change proposal approved",
  "theme.proposal.rejected": "Theme change proposal rejected",
  "theme.proposal.expired": "Theme change proposal expired",
  "theme.applied": "Appearance configuration applied",
  "theme.revision.created": "Theme revision recorded",
  "theme.revision.restored": "Theme revision restored",
  "theme.deleted": "Custom theme deleted",
  "mcp.appearance_policy.updated": "MCP appearance policy updated",
  "note.created": "Workspace note created",
  "note.updated": "Workspace note updated",
  "note.deleted": "Workspace note deleted",
  "bookmark.added": "Bookmark saved",
  "bookmark.removed": "Bookmark removed",
  "highlight.created": "Article highlight saved",
  "article.started": "Topic study started",
  "article.completed": "Topic marked complete",
  "study_session.started": "Study session started",
  "study_session.completed": "Study session completed",
  "study_task.completed": "Study task completed",
  "xp.earned": "Experience points earned",
  "level.advanced": "Level unlocked",
  "rank.advanced": "Developer rank advanced",
  "achievement.unlocked": "Achievement badge unlocked",
  "roadmap.enrolled": "Roadmap enrolled",
  "roadmap.milestone_completed": "Roadmap milestone completed",
  "roadmap.completed": "Roadmap completed",
  "objective.completed": "Learning objective completed",
  "streak.milestone_reached": "Study streak milestone reached",
  "revision.reviewed": "Spaced revision completed",
}
