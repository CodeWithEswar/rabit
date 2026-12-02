import {
  identityVerificationSubmitSchema,
  isMfaGateState,
  operationPolicies,
} from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import { issueVerificationGrantServer } from "@/features/identity/verification.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const rate = await enforceServerRateLimit(
    `identity:verify:${identity.user.id}`,
    10,
    300,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: appError("RATE_LIMITED", { retryAfter: rate.retryAfterSeconds }),
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    )
  }

  const body = await request.json().catch(() => null)
  const parsed = identityVerificationSubmitSchema.safeParse(body)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message
    return NextResponse.json(
      {
        error: {
          ...appError("VALIDATION_ERROR"),
          message: firstIssue ?? "Enter a valid 6-digit authenticator code.",
        },
      },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const { purpose, factorId, code, resourceKey } = parsed.data
  const requestId = request.headers.get("x-request-id") ?? undefined
  const policy = operationPolicies[purpose]

  if (isMfaGateState(identity.state) && purpose !== "new_session") {
    return NextResponse.json(
      {
        error: {
          ...appError("FORBIDDEN"),
          message: "Complete session sign-in verification first.",
        },
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    )
  }

  const factor = identity.factors.find((item) => item.id === factorId)
  if (!factor || factor.factorType !== "totp") {
    return NextResponse.json(
      {
        error: {
          ...appError("NOT_FOUND"),
          message: "Selected authenticator factor was not found.",
        },
      },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    )
  }

  const supabase = await createSupabaseServerClient()
  const wasUnverifiedEnrollment = factor.status === "unverified"
  const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  })

  if (verifyError) {
    await recordSecurityEvent({
      userId: identity.user.id,
      eventType: "mfa.challenge_failed",
      outcome: "failure",
      requestId,
      metadata: { purpose },
    })
    return NextResponse.json(
      {
        error: {
          ...appError("VALIDATION_ERROR"),
          message: "Verification code was incorrect or expired. Try again.",
        },
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    )
  }

  const { data: claimsAfter } = await supabase.auth.getClaims()
  const sessionId =
    (typeof claimsAfter?.claims?.session_id === "string"
      ? claimsAfter.claims.session_id
      : null) ?? identity.sessionId

  if (!sessionId) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const grant = await issueVerificationGrantServer({
    userId: identity.user.id,
    sessionId,
    purpose,
    resourceKey,
    assuranceLevel: "aal2",
  })

  if (!grant) {
    return NextResponse.json(
      { error: appError("SERVICE_UNAVAILABLE", { requestId }) },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    )
  }

  await recordSecurityEvent({
    userId: identity.user.id,
    eventType: wasUnverifiedEnrollment
      ? "mfa.enrolled"
      : purpose === "new_session"
        ? "mfa.verified"
        : "verification.completed",
    outcome: "success",
    requestId,
    metadata: { purpose, freshness: policy.freshness },
  })

  return NextResponse.json(
    {
      verified: true,
      purpose,
      grantId: grant.grantId,
      verifiedAt: grant.verifiedAt,
      expiresAt: grant.expiresAt,
      operationDigest: grant.operationDigest,
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}
