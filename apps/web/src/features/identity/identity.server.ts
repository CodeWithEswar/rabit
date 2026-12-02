import "server-only"

import {
  deriveIdentityState,
  parseUserAgentSummary,
  securityEventTypes,
  securityPolicy,
  usernameSchema,
  type AssuranceLevel,
  type SecurityEventType,
  type SessionDeviceSummary,
} from "@rabit/auth"
import type { Json } from "@rabit/database"
import { log } from "@rabit/foundation/contracts"
import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { ensureUserAvatarInitialized } from "./avatar.service"
import type {
  MfaFactorSummary,
  SecurityEventRecord,
  ServerIdentityContext,
} from "./types"

function emptyContext(configured: boolean): ServerIdentityContext {
  return {
    configured,
    state: "anonymous",
    user: null,
    currentAssurance: null,
    nextAssurance: null,
    recentAuthAt: null,
    recentlyAuthenticated: false,
    sessionId: null,
    sessionSummary: null,
    lastVerifiedAt: null,
    factors: [],
    profile: null,
    onboarding: null,
    preferences: null,
    interests: [],
    goals: [],
    appearance: null,
    customThemes: [],
    favoriteThemes: { builtin: [], custom: [] },
  }
}

function resolveSuggestedDisplayName(
  user: { user_metadata?: Record<string, unknown> },
  profileDisplayName?: string | null,
): string {
  const rawMeta = user.user_metadata ?? {}
  return (
    String(
      rawMeta.full_name ??
        rawMeta.name ??
        profileDisplayName ??
        "Rabit Learner",
    )
      .trim()
      .slice(0, 80) || "Rabit Learner"
  )
}

async function loadProfileWithAvatar(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
): Promise<ServerIdentityContext["profile"]> {
  const { data } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, experience, avatar_seed, avatar_version, avatar_created_at, avatar_public_id, created_at, updated_at",
    )
    .eq("id", userId)
    .maybeSingle()

  let profile = data ?? null
  if (profile && !profile.avatar_seed) {
    const initialized = await ensureUserAvatarInitialized(userId)
    if (initialized) {
      profile = {
        ...profile,
        avatar_seed: initialized.seed,
        avatar_version: initialized.version,
        avatar_created_at: initialized.createdAt,
        avatar_public_id: initialized.publicId,
      }
    }
  }
  return profile
}

/**
 * Lightweight server loader for header account summary and avatar metadata.
 */
export async function getServerAccountSummary(): Promise<{
  authenticated: boolean
  state: ServerIdentityContext["state"]
  suggestedDisplayName: string
  profile: ServerIdentityContext["profile"]
}> {
  if (!getSupabaseConfig(publicEnv)) {
    return {
      authenticated: false,
      state: "anonymous",
      suggestedDisplayName: "Rabit Learner",
      profile: null,
    }
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return {
      authenticated: false,
      state: "anonymous",
      suggestedDisplayName: "Rabit Learner",
      profile: null,
    }
  }

  const [{ data: aal }, { data: factorList }] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ])
  const hasVerifiedMfaFactor = Boolean(
    factorList?.all?.some(
      (factor) => factor.factor_type === "totp" && factor.status === "verified",
    ) || factorList?.totp?.some((factor) => factor.status === "verified"),
  )
  const currentAssurance = (aal?.currentLevel ?? "aal1") as AssuranceLevel
  const nextAssurance = (aal?.nextLevel ?? currentAssurance) as AssuranceLevel
  const requiresMfaGate = !hasVerifiedMfaFactor || currentAssurance !== "aal2"

  const [profile, onboardingRes] = requiresMfaGate
    ? [null, null]
    : await Promise.all([
        loadProfileWithAvatar(supabase, user.id),
        supabase
          .from("user_onboarding")
          .select("completed_at")
          .eq("user_id", user.id)
          .maybeSingle(),
      ])

  const state = deriveIdentityState({
    authenticated: true,
    expired: false,
    currentAssurance,
    nextAssurance,
    hasVerifiedMfaFactor,
    onboardingCompleted: Boolean(onboardingRes?.data?.completed_at),
  })

  return {
    authenticated: true,
    state,
    suggestedDisplayName: resolveSuggestedDisplayName(
      user,
      profile?.display_name,
    ),
    profile,
  }
}

export async function getServerIdentityContext(): Promise<ServerIdentityContext> {
  if (!getSupabaseConfig(publicEnv)) {
    return emptyContext(false)
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return emptyContext(true)
  }

  const [{ data: aal }, { data: factorList }, { data: claimsResult }] =
    await Promise.all([
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      supabase.auth.mfa.listFactors(),
      supabase.auth.getClaims(),
    ])

  const sessionId =
    typeof claimsResult?.claims?.session_id === "string"
      ? claimsResult.claims.session_id
      : null

  const currentAssurance = (aal?.currentLevel ?? "aal1") as AssuranceLevel
  const nextAssurance = (aal?.nextLevel ?? currentAssurance) as AssuranceLevel
  const amrEntries = aal?.currentAuthenticationMethods ?? []
  const recentAuthAt = amrEntries.reduce<number | null>((latest, entry) => {
    const timestamp =
      typeof entry === "object" &&
      entry !== null &&
      "timestamp" in entry &&
      typeof entry.timestamp === "number"
        ? entry.timestamp * 1000
        : null
    if (!timestamp) return latest
    return latest === null ? timestamp : Math.max(latest, timestamp)
  }, null)

  const factors: MfaFactorSummary[] = (factorList?.all ?? []).map((factor) => ({
    id: factor.id,
    friendlyName: factor.friendly_name || "Authenticator app",
    factorType: factor.factor_type as MfaFactorSummary["factorType"],
    status: factor.status,
    createdAt: factor.created_at,
    updatedAt: factor.updated_at,
  }))

  const hasVerifiedMfaFactor = factors.some(
    (factor) => factor.factorType === "totp" && factor.status === "verified",
  )
  const requiresMfaGate = !hasVerifiedMfaFactor || currentAssurance !== "aal2"

  let profile: ServerIdentityContext["profile"] = null
  let onboarding: ServerIdentityContext["onboarding"] = null
  let preferences: ServerIdentityContext["preferences"] = null
  let interests: string[] = []
  let goals: string[] = []
  let appearance: ServerIdentityContext["appearance"] = null
  let customThemes: ServerIdentityContext["customThemes"] = []
  let favoriteThemes: ServerIdentityContext["favoriteThemes"] = {
    builtin: [],
    custom: [],
  }

  if (!requiresMfaGate) {
    const [
      loadedProfile,
      onboardingRes,
      preferencesRes,
      interestsRes,
      goalsRes,
      appearanceRes,
      themesRes,
      favoritesRes,
    ] = await Promise.all([
      loadProfileWithAvatar(supabase, user.id),
      supabase
        .from("user_onboarding")
        .select(
          "user_id, workflow_version, current_step, completed_steps, skipped_steps, completed_at, created_at, updated_at",
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("user_preferences")
        .select(
          "user_id, locale, timezone, daily_study_minutes, preferences_version, created_at, updated_at",
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("user_interests")
        .select("subject_key")
        .eq("user_id", user.id)
        .order("subject_key", { ascending: true }),
      supabase
        .from("user_learning_goals")
        .select("goal_key")
        .eq("user_id", user.id)
        .order("goal_key", { ascending: true }),
      supabase
        .from("user_appearance_preferences")
        .select(
          "user_id, appearance_mode, active_custom_theme_id, builtin_theme_key, system_light_theme_key, system_dark_theme_key, interface_font_key, reading_font_key, code_font_key, density, revision, updated_at",
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("user_themes")
        .select(
          "id, user_id, name, base_theme, schema_version, configuration, revision, created_at, updated_at",
        )
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(80),
      supabase
        .from("user_theme_favorites")
        .select("theme_kind, builtin_theme_key, custom_theme_id")
        .eq("user_id", user.id),
    ])

    profile = loadedProfile
    onboarding = onboardingRes.data ?? null
    preferences = preferencesRes.data ?? null
    interests = (interestsRes.data ?? []).map((row) => row.subject_key)
    goals = (goalsRes.data ?? []).map((row) => row.goal_key)
    appearance = appearanceRes.data ?? null
    customThemes = themesRes.data ?? []
    favoriteThemes = {
      builtin: (favoritesRes.data ?? [])
        .filter((row) => row.theme_kind === "builtin" && row.builtin_theme_key)
        .map((row) => row.builtin_theme_key!),
      custom: (favoritesRes.data ?? [])
        .filter((row) => row.theme_kind === "custom" && row.custom_theme_id)
        .map((row) => row.custom_theme_id!),
    }
  }

  const suggestedDisplayName = resolveSuggestedDisplayName(
    user,
    profile?.display_name,
  )

  let sessionSummary: SessionDeviceSummary | null = null
  let lastVerifiedAt: string | null = null
  if (sessionId && hasSupabaseAdminConfig()) {
    const admin = createSupabaseAdminClient()
    const [sessionRes, lastVerRes] = await Promise.all([
      admin.rpc("service_get_session_metadata", {
        p_user_id: user.id,
        p_session_id: sessionId,
      }),
      admin.rpc("service_get_last_verification", {
        p_user_id: user.id,
        p_session_id: sessionId,
      }),
    ])
    const meta = sessionRes.data?.[0]
    const lastVer = lastVerRes.data?.[0]
    if (lastVer?.verified_at) {
      lastVerifiedAt = lastVer.verified_at
    }
    if (meta) {
      const nowMs = Date.now()
      const createdMs = meta.created_at ? Date.parse(meta.created_at) : nowMs
      const activityIso = lastVerifiedAt ?? meta.updated_at ?? meta.created_at
      const activityMs = activityIso ? Date.parse(activityIso) : nowMs
      const maxLifetimeMs =
        securityPolicy.maximumSessionDays * 24 * 60 * 60 * 1000
      const idleThresholdMs =
        securityPolicy.sensitiveOperationIdleMinutes * 60 * 1000
      const parsedUa = parseUserAgentSummary(meta.user_agent)

      sessionSummary = {
        sessionId: meta.session_id,
        browser: parsedUa.browser,
        os: parsedUa.os,
        deviceCategory: parsedUa.deviceCategory,
        createdAt: meta.created_at,
        lastRefreshedAt: meta.refreshed_at ?? meta.updated_at,
        assuranceLevel: currentAssurance,
        withinMaxLifetime:
          Number.isFinite(createdMs) && nowMs - createdMs <= maxLifetimeMs,
        withinSensitiveIdle:
          Number.isFinite(activityMs) && nowMs - activityMs <= idleThresholdMs,
      }
    }
  }

  const state = deriveIdentityState({
    authenticated: true,
    expired: sessionSummary ? !sessionSummary.withinMaxLifetime : false,
    currentAssurance,
    nextAssurance,
    hasVerifiedMfaFactor,
    onboardingCompleted: Boolean(onboarding?.completed_at),
  })

  return {
    configured: true,
    state,
    user: {
      id: user.id,
      email: user.email ?? null,
      googleConnected: Boolean(
        user.identities?.some((identity) => identity.provider === "google") ||
        user.app_metadata?.provider === "google",
      ),
      suggestedDisplayName: suggestedDisplayName || "Rabit Learner",
      createdAt: user.created_at,
      lastSignInAt: user.last_sign_in_at ?? null,
    },
    currentAssurance,
    nextAssurance,
    recentAuthAt,
    recentlyAuthenticated:
      recentAuthAt !== null &&
      Date.now() - recentAuthAt <=
        securityPolicy.recentVerificationMinutes * 60 * 1000,
    sessionId,
    sessionSummary,
    lastVerifiedAt,
    factors,
    profile,
    onboarding,
    preferences,
    interests,
    goals,
    appearance,
    customThemes,
    favoriteThemes,
  }
}

export async function recordSecurityEvent({
  userId,
  eventType,
  outcome = "success",
  requestId,
  metadata = {},
}: {
  userId: string
  eventType: SecurityEventType
  outcome?: "success" | "failure" | "denied"
  requestId?: string
  metadata?: Record<string, Json | undefined>
}) {
  if (!hasSupabaseAdminConfig()) return
  try {
    const admin = createSupabaseAdminClient()
    const safeMetadata = Object.fromEntries(
      Object.entries(metadata).filter(([, value]) => value !== undefined),
    ) as Json
    await admin.rpc("service_record_security_event", {
      p_user_id: userId,
      p_event_type: eventType,
      p_outcome: outcome,
      p_request_id: requestId,
      p_metadata: safeMetadata,
    })
  } catch {
    log({
      level: "warn",
      module: "identity",
      operation: "record_security_event",
      requestId,
    })
  }
}

export async function listSecurityEvents(
  userId: string,
  limit = 25,
): Promise<SecurityEventRecord[]> {
  if (!hasSupabaseAdminConfig()) return []
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin.rpc("service_list_security_events", {
    p_user_id: userId,
    p_limit: limit,
  })
  if (error || !data) return []

  const validTypes = new Set<string>(securityEventTypes)
  return data
    .filter((row) => validTypes.has(row.event_type))
    .map((row) => ({
      id: row.id,
      eventType: row.event_type as SecurityEventType,
      outcome:
        row.outcome === "failure" || row.outcome === "denied"
          ? row.outcome
          : "success",
      requestId: row.request_id,
      metadata: row.metadata,
      occurredAt: row.occurred_at,
    }))
}

export async function enforceServerRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  if (!hasSupabaseAdminConfig()) {
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 }
  }
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin.rpc("service_check_rate_limit", {
    p_bucket_key: bucketKey,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  })
  const row = data?.[0]
  if (error || !row) {
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 }
  }
  return {
    allowed: row.allowed,
    remaining: row.remaining,
    retryAfterSeconds: row.retry_after_seconds,
  }
}

export async function isUsernameAvailableServer(
  candidate: string,
  excludeUserId?: string,
): Promise<{ valid: boolean; available: boolean; reason?: string }> {
  const parsed = usernameSchema.safeParse(candidate)
  if (!parsed.success) {
    return {
      valid: false,
      available: false,
      reason: parsed.error.issues[0]?.message ?? "Invalid username.",
    }
  }
  if (!hasSupabaseAdminConfig()) {
    const supabase = await createSupabaseServerClient()
    const { data } = await supabase
      .from("profiles")
      .select("id")
      .ilike("username", parsed.data)
      .maybeSingle()
    const takenByOther = Boolean(data && data.id !== excludeUserId)
    return { valid: true, available: !takenByOther }
  }
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin.rpc("service_check_username_available", {
    p_candidate: parsed.data,
    p_exclude_user_id: excludeUserId,
  })
  if (error) {
    return {
      valid: true,
      available: false,
      reason: "Unable to verify username.",
    }
  }
  return { valid: true, available: Boolean(data) }
}
