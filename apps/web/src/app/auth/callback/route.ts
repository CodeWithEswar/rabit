import {
  deriveIdentityState,
  isMfaGateState,
  parseUserAgentSummary,
  sanitizeInternalPath,
  type AssuranceLevel,
} from "@rabit/auth"
import { NextResponse, type NextRequest } from "next/server"
import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"
import { ensureUserAvatarInitialized } from "@/features/identity/avatar.service"
import {
  enforceServerRateLimit,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"

function redirectNoStore(url: URL) {
  const response = NextResponse.redirect(url)
  response.headers.set("Cache-Control", "no-store")
  return response
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const safeNext = sanitizeInternalPath(url.searchParams.get("next"), "/docs")
  const authErrorRedirect = (code: string) => {
    const target = new URL("/auth", url.origin)
    target.searchParams.set("error", code)
    if (safeNext !== "/docs") target.searchParams.set("next", safeNext)
    return redirectNoStore(target)
  }

  if (!getSupabaseConfig(publicEnv)) {
    return authErrorRedirect("provider_unavailable")
  }

  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim()
  const rate = await enforceServerRateLimit(
    `auth:callback:${forwarded || "local"}`,
    25,
    60,
  )
  if (!rate.allowed) {
    return authErrorRedirect("exchange_failed")
  }

  const oauthError = url.searchParams.get("error")
  if (oauthError) {
    return authErrorRedirect(
      oauthError === "access_denied" ? "cancelled" : "exchange_failed",
    )
  }

  const code = url.searchParams.get("code")
  if (!code) {
    return authErrorRedirect("invalid_callback")
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  if (error || !data.user) {
    return authErrorRedirect("exchange_failed")
  }

  const user = data.user
  const admin = hasSupabaseAdminConfig() ? createSupabaseAdminClient() : null
  const [
    { data: aal },
    { data: factorList },
    onboardingRes,
    { data: claimsData },
  ] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
    admin
      ? admin
          .from("user_onboarding")
          .select("completed_at")
          .eq("user_id", user.id)
          .maybeSingle()
      : supabase
          .from("user_onboarding")
          .select("completed_at")
          .eq("user_id", user.id)
          .maybeSingle(),
    supabase.auth.getClaims(),
  ])
  const existingOnboarding = onboardingRes.data

  const sessionId =
    typeof claimsData?.claims?.session_id === "string"
      ? claimsData.claims.session_id
      : undefined
  const uaSummary = parseUserAgentSummary(request.headers.get("user-agent"))

  const currentAssurance = (aal?.currentLevel ?? "aal1") as AssuranceLevel
  const nextAssurance = (aal?.nextLevel ?? currentAssurance) as AssuranceLevel
  const hasVerifiedMfaFactor = Boolean(
    factorList?.all?.some(
      (factor) => factor.factor_type === "totp" && factor.status === "verified",
    ) || factorList?.totp?.some((factor) => factor.status === "verified"),
  )
  const requiresMfa = !hasVerifiedMfaFactor || currentAssurance !== "aal2"

  // Ensure baseline identity records exist idempotently even for pre-migration users.
  let isNewAccount = false
  if (admin) {
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle()

    if (!existingProfile) {
      isNewAccount = true
      const rawMeta = user.user_metadata ?? {}
      const displayName = String(
        rawMeta.full_name ?? rawMeta.name ?? "Rabit Learner",
      )
        .trim()
        .slice(0, 80)

      await Promise.all([
        admin
          .from("profiles")
          .upsert(
            { id: user.id, display_name: displayName || "Rabit Learner" },
            { onConflict: "id", ignoreDuplicates: true },
          ),
        admin
          .from("user_onboarding")
          .upsert(
            { user_id: user.id },
            { onConflict: "user_id", ignoreDuplicates: true },
          ),
        admin
          .from("user_preferences")
          .upsert(
            { user_id: user.id },
            { onConflict: "user_id", ignoreDuplicates: true },
          ),
        admin
          .from("user_appearance_preferences")
          .upsert(
            { user_id: user.id },
            { onConflict: "user_id", ignoreDuplicates: true },
          ),
      ])
    } else {
      const createdRecently = Date.now() - Date.parse(user.created_at) < 120_000
      if (createdRecently && !existingOnboarding?.completed_at) {
        isNewAccount = true
      }
    }
    if (!requiresMfa) {
      await ensureUserAvatarInitialized(user.id)
    }
  }

  if (isNewAccount) {
    await recordSecurityEvent({
      userId: user.id,
      eventType: "account.created",
      outcome: "success",
      metadata: { provider: "google" },
    })
  }

  await Promise.all([
    recordSecurityEvent({
      userId: user.id,
      eventType: "session.established",
      outcome: "success",
      metadata: {
        provider: "google",
        sessionId,
        browser: uaSummary.browser,
        os: uaSummary.os,
        deviceCategory: uaSummary.deviceCategory,
      },
    }),
    recordSecurityEvent({
      userId: user.id,
      eventType: "auth.signin",
      outcome: "success",
      metadata: {
        provider: "google",
        assurance: currentAssurance,
        mfaPending: requiresMfa,
      },
    }),
  ])

  const state = deriveIdentityState({
    authenticated: true,
    currentAssurance,
    nextAssurance,
    hasVerifiedMfaFactor,
    onboardingCompleted: Boolean(existingOnboarding?.completed_at),
  })

  if (isMfaGateState(state)) {
    const verifyUrl = new URL("/auth/verify", url.origin)
    if (safeNext !== "/docs") verifyUrl.searchParams.set("next", safeNext)
    return redirectNoStore(verifyUrl)
  }

  if (state === "onboarding_required") {
    const onboardingUrl = new URL("/onboarding", url.origin)
    if (safeNext !== "/docs") onboardingUrl.searchParams.set("next", safeNext)
    return redirectNoStore(onboardingUrl)
  }

  return redirectNoStore(new URL(safeNext, url.origin))
}
