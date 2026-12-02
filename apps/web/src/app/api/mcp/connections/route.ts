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
  listAuthorizedConnections,
  revokeAllConnectionGrants,
} from "@/features/mcp/mcp.server"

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

  const connections = await listAuthorizedConnections(identity.user.id)
  return NextResponse.json(
    {
      connections,
      activeCount: connections.filter((c) => c.status === "active").length,
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}

export async function DELETE(request: NextRequest) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const rate = await enforceServerRateLimit(
    `mcp:revoke-all:${identity.user.id}`,
    10,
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
    purpose: "revoke_sessions",
    resourceKey: "mcp:revoke_all",
  })
  if (!verification.ok) {
    return verificationFailureResponse(verification)
  }

  const result = await revokeAllConnectionGrants({
    userId: identity.user.id,
    requestId: request.headers.get("x-request-id") ?? undefined,
  })

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
}
