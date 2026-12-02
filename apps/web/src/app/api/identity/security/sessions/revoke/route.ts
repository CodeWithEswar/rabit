import { revokeSessionsSchema } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import {
  revokeSessionGrantsServer,
  verificationFailureResponse,
  verifyAndAuthorizeOperation,
} from "@/features/identity/verification.server"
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
    `security:sessions:${identity.user.id}`,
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
  const parsed = revokeSessionsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const verification = await verifyAndAuthorizeOperation({
    identity,
    purpose: "revoke_sessions",
  })
  if (!verification.ok) {
    return verificationFailureResponse(verification)
  }

  const { scope } = parsed.data
  const requestId = request.headers.get("x-request-id") ?? undefined
  const supabase = await createSupabaseServerClient()

  if (scope === "global") {
    await recordSecurityEvent({
      userId: identity.user.id,
      eventType: "session.revoked_all",
      outcome: "success",
      requestId,
    })
    await revokeSessionGrantsServer(
      identity.user.id,
      identity.sessionId,
      "global",
    )
    const { error } = await supabase.auth.signOut({ scope: "global" })
    if (error) {
      return NextResponse.json(
        { error: appError("UNKNOWN_ERROR") },
        { status: 500, headers: { "Cache-Control": "no-store" } },
      )
    }
    return NextResponse.json(
      { revoked: true, scope },
      { headers: { "Cache-Control": "no-store" } },
    )
  }

  const { error } = await supabase.auth.signOut({ scope: "others" })
  if (error) {
    return NextResponse.json(
      { error: appError("UNKNOWN_ERROR") },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  await revokeSessionGrantsServer(
    identity.user.id,
    identity.sessionId,
    "others",
  )
  await recordSecurityEvent({
    userId: identity.user.id,
    eventType: "session.revoked_others",
    outcome: "success",
    requestId,
  })

  return NextResponse.json(
    { revoked: true, scope },
    { headers: { "Cache-Control": "no-store" } },
  )
}
