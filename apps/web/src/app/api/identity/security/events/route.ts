import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  listSecurityEvents,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import { revokeSessionGrantsServer } from "@/features/identity/verification.server"

const observableEventSchema = z.object({
  eventType: z.enum([
    "auth.signout",
    "mfa.enrolled",
    "mfa.verified",
    "mfa.unenrolled",
    "session.revoked_others",
    "session.revoked_all",
  ]),
  outcome: z.enum(["success", "failure", "denied"]).default("success"),
})

export async function GET() {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }
  if (isMfaGateState(identity.state)) {
    return NextResponse.json(
      { error: appError("FORBIDDEN") },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    )
  }

  const events = await listSecurityEvents(identity.user.id, 25)
  return NextResponse.json(
    { events },
    { headers: { "Cache-Control": "no-store" } },
  )
}

export async function POST(request: NextRequest) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const rate = await enforceServerRateLimit(
    `security:events:${identity.user.id}`,
    30,
    60,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: appError("RATE_LIMITED", { retryAfter: rate.retryAfterSeconds }),
      },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    )
  }

  const body = await request.json().catch(() => null)
  const parsed = observableEventSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  if (
    isMfaGateState(identity.state) &&
    parsed.data.eventType !== "mfa.verified" &&
    parsed.data.eventType !== "mfa.enrolled" &&
    parsed.data.eventType !== "auth.signout"
  ) {
    return NextResponse.json(
      { error: appError("FORBIDDEN") },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    )
  }

  if (parsed.data.eventType === "auth.signout") {
    await revokeSessionGrantsServer(
      identity.user.id,
      identity.sessionId,
      "local",
    )
  }

  await recordSecurityEvent({
    userId: identity.user.id,
    eventType: parsed.data.eventType,
    outcome: parsed.data.outcome,
    requestId: request.headers.get("x-request-id") ?? undefined,
  })

  return NextResponse.json(
    { recorded: true },
    { headers: { "Cache-Control": "no-store" } },
  )
}
