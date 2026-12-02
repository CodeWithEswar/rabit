import { removeFactorSchema } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import {
  verificationFailureResponse,
  verifyAndAuthorizeOperation,
} from "@/features/identity/verification.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function DELETE(request: NextRequest) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const rate = await enforceServerRateLimit(
    `security:factors:${identity.user.id}`,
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
  const parsed = removeFactorSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const { factorId } = parsed.data
  const targetFactor = identity.factors.find((item) => item.id === factorId)
  if (!targetFactor) {
    return NextResponse.json(
      { error: appError("NOT_FOUND") },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    )
  }

  const verifiedCount = identity.factors.filter(
    (item) => item.factorType === "totp" && item.status === "verified",
  ).length
  if (targetFactor.status === "verified" && verifiedCount <= 1) {
    return NextResponse.json(
      {
        error: {
          ...appError("FORBIDDEN"),
          message:
            "Two-factor authentication is mandatory for all Rabit accounts. Enroll a replacement authenticator before removing this factor.",
        },
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    )
  }

  const purpose = "remove_factor"

  const verification =
    targetFactor.status === "unverified"
      ? { ok: true as const }
      : await verifyAndAuthorizeOperation({
          identity,
          purpose,
          resourceKey: factorId,
        })
  if (!verification.ok) {
    return verificationFailureResponse(verification)
  }

  const requestId = request.headers.get("x-request-id") ?? undefined
  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.mfa.unenroll({ factorId })
  if (error) {
    return NextResponse.json(
      {
        error: {
          ...appError("FORBIDDEN"),
          message: error.message || "Unable to remove authenticator factor.",
        },
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    )
  }

  const auditEvents = [
    recordSecurityEvent({
      userId: identity.user.id,
      eventType: "mfa.unenrolled",
      outcome: "success",
      requestId,
      metadata: {
        remainingVerifiedFactors: Math.max(
          0,
          verifiedCount - (targetFactor.status === "verified" ? 1 : 0),
        ),
      },
    }),
  ]
  if (targetFactor.status !== "unverified") {
    auditEvents.unshift(
      recordSecurityEvent({
        userId: identity.user.id,
        eventType: "verification.grant_consumed",
        outcome: "success",
        requestId,
        metadata: { purpose },
      }),
    )
  }
  await Promise.all(auditEvents)

  return NextResponse.json(
    { removed: true, purpose },
    { headers: { "Cache-Control": "no-store" } },
  )
}
