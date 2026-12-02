import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
} from "@/features/identity/identity.server"
import {
  verificationFailureResponse,
  verifyAndAuthorizeOperation,
} from "@/features/identity/verification.server"
import {
  getAuthorizedConnectionDetail,
  revokeConnectionGrant,
} from "@/features/mcp/mcp.server"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params
  const detail = await getAuthorizedConnectionDetail(identity.user.id, id)
  if (!detail) {
    return NextResponse.json(
      { error: appError("NOT_FOUND") },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } })
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const { id } = await context.params
  const rate = await enforceServerRateLimit(
    `mcp:revoke:${identity.user.id}`,
    20,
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

  const verification = await verifyAndAuthorizeOperation({
    identity,
    purpose: "security_update",
    resourceKey: `mcp:revoke:${id}`,
  })
  if (!verification.ok) {
    return verificationFailureResponse(verification)
  }

  const result = await revokeConnectionGrant({
    userId: identity.user.id,
    grantIdOrClientId: id,
    requestId: request.headers.get("x-request-id") ?? undefined,
  })

  if (!result.found) {
    return NextResponse.json(
      { error: appError("NOT_FOUND") },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
}
