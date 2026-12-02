import "server-only"

import {
  computeOperationDigest,
  operationPolicies,
  securityPolicy,
  type AssuranceLevel,
  type VerificationChallenge,
  type VerificationPurpose,
} from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse } from "next/server"
import type { ServerIdentityContext } from "@/features/identity/types"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"

export type VerificationCheckResult =
  | {
      ok: true
      grantId: string | null
      verifiedAt: string
      consumed: boolean
      assuranceLevel: AssuranceLevel
    }
  | {
      ok: false
      status: 401 | 403 | 428 | 503
      reason:
        | "unauthenticated"
        | "session_expired"
        | "verification_required"
        | "service_unavailable"
      message: string
      challenge?: VerificationChallenge
    }

export async function issueVerificationGrantServer({
  userId,
  sessionId,
  purpose,
  resourceKey,
  assuranceLevel,
}: {
  userId: string
  sessionId: string
  purpose: VerificationPurpose
  resourceKey?: string | null
  assuranceLevel: AssuranceLevel
}) {
  if (!hasSupabaseAdminConfig()) return null
  const policy = operationPolicies[purpose]
  const ttlSeconds = policy.singleUse
    ? 120
    : securityPolicy.recentVerificationMinutes * 60
  const operationDigest = await computeOperationDigest(purpose, resourceKey)
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin.rpc("service_issue_verification_grant", {
    p_user_id: userId,
    p_session_id: sessionId,
    p_purpose: purpose,
    p_operation_digest: operationDigest,
    p_assurance_level: assuranceLevel,
    p_ttl_seconds: ttlSeconds,
  })
  if (error || !data?.[0]) return null
  return {
    grantId: data[0].grant_id,
    verifiedAt: data[0].verified_at,
    expiresAt: data[0].expires_at,
    operationDigest,
  }
}

export async function revokeSessionGrantsServer(
  userId: string,
  sessionId: string | null,
  scope: "local" | "others" | "global",
) {
  if (!hasSupabaseAdminConfig() || !sessionId) return 0
  const admin = createSupabaseAdminClient()
  const { data } = await admin.rpc("service_revoke_session_grants", {
    p_user_id: userId,
    p_session_id: sessionId,
    p_scope: scope,
  })
  return typeof data === "number" ? data : 0
}

/**
 * Authoritative server verification guard.
 * Clients cannot override the operation tier, freshness window, or assurance rules.
 */
export async function verifyAndAuthorizeOperation({
  identity,
  purpose,
  resourceKey,
}: {
  identity: ServerIdentityContext
  purpose: VerificationPurpose
  resourceKey?: string | null
}): Promise<VerificationCheckResult> {
  if (!identity.user) {
    return {
      ok: false,
      status: 401,
      reason: "unauthenticated",
      message: "Sign in to continue.",
    }
  }

  if (
    identity.state === "session_expired" ||
    identity.sessionSummary?.withinMaxLifetime === false ||
    !identity.sessionId
  ) {
    return {
      ok: false,
      status: 401,
      reason: "session_expired",
      message: "Your session has exceeded its allowed lifetime. Sign in again.",
    }
  }

  const policy = operationPolicies[purpose]
  const operationDigest = await computeOperationDigest(purpose, resourceKey)
  const verifiedTotpFactors = identity.factors.filter(
    (factor) => factor.factorType === "totp" && factor.status === "verified",
  )
  const hasEnrolledMfa = verifiedTotpFactors.length > 0

  const makeChallenge = (
    method: VerificationChallenge["method"],
    message: string,
  ): VerificationCheckResult => ({
    ok: false,
    status: 428,
    reason: "verification_required",
    message,
    challenge: {
      code: "VERIFICATION_REQUIRED",
      purpose,
      freshness: policy.freshness,
      method,
      operationDigest,
      title: policy.title,
      description: policy.description,
      confirmLabel: policy.confirmLabel,
    },
  })

  if (hasEnrolledMfa) {
    if (!hasSupabaseAdminConfig()) {
      return {
        ok: false,
        status: 503,
        reason: "service_unavailable",
        message: "Verification service is temporarily unavailable.",
      }
    }

    if (identity.currentAssurance !== "aal2") {
      return makeChallenge("totp", policy.description)
    }

    // For sensitive operations, check inactivity threshold if session has been idle too long.
    const admin = createSupabaseAdminClient()
    const { data, error } = await admin.rpc(
      "service_check_or_consume_verification_grant",
      {
        p_user_id: identity.user.id,
        p_session_id: identity.sessionId,
        p_purpose: purpose,
        p_operation_digest: policy.singleUse ? operationDigest : undefined,
        p_require_aal2: true,
        p_single_use: policy.singleUse,
      },
    )

    const grant = data?.[0]
    if (error || !grant) {
      return makeChallenge("totp", policy.description)
    }

    if (!policy.singleUse) {
      const verifiedMs = Date.parse(grant.verified_at)
      const recentWindowMs =
        securityPolicy.recentVerificationMinutes * 60 * 1000
      if (
        !Number.isFinite(verifiedMs) ||
        Date.now() - verifiedMs > recentWindowMs
      ) {
        return makeChallenge("totp", policy.description)
      }
      if (identity.sessionSummary?.withinSensitiveIdle === false) {
        return makeChallenge(
          "totp",
          "Your session was inactive past the security threshold. Verify again to continue.",
        )
      }
    }

    return {
      ok: true,
      grantId: grant.grant_id,
      verifiedAt: grant.verified_at,
      consumed: Boolean(grant.consumed_at),
      assuranceLevel: "aal2",
    }
  }

  // Account does not have TOTP MFA enrolled.
  if (policy.requireEnrolledMfa) {
    return makeChallenge(
      "mfa_enrollment_required",
      "Two-factor authentication is required for this operation. Enroll an authenticator app first.",
    )
  }

  // Require authoritative Google OAuth authentication timestamp within allowed freshness window.
  const maxAgeMs =
    policy.freshness === "fresh"
      ? 5 * 60 * 1000
      : securityPolicy.recentVerificationMinutes * 60 * 1000

  if (
    identity.recentAuthAt === null ||
    Date.now() - identity.recentAuthAt > maxAgeMs
  ) {
    return makeChallenge(
      "google_reauth",
      "Re-authenticate with Google to confirm this operation.",
    )
  }

  return {
    ok: true,
    grantId: null,
    verifiedAt: new Date(identity.recentAuthAt).toISOString(),
    consumed: false,
    assuranceLevel: "aal1",
  }
}

export function verificationFailureResponse(
  result: Extract<VerificationCheckResult, { ok: false }>,
) {
  const code =
    result.reason === "unauthenticated" || result.reason === "session_expired"
      ? "UNAUTHENTICATED"
      : result.reason === "service_unavailable"
        ? "SERVICE_UNAVAILABLE"
        : "FORBIDDEN"

  return NextResponse.json(
    {
      error: { ...appError(code), message: result.message },
      ...(result.challenge ? { verificationRequired: result.challenge } : {}),
    },
    { status: result.status, headers: { "Cache-Control": "no-store" } },
  )
}
