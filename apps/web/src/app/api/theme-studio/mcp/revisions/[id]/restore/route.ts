import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
} from "@/features/identity/identity.server"
import { restoreRevisionServer } from "@/features/theme-studio/mcp/server"

export async function POST(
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
  const rate = await enforceServerRateLimit(
    `theme-mcp:restore:${identity.user.id}`,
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

  const outcome = await restoreRevisionServer(identity.user.id, id)
  if (!outcome.ok) {
    return NextResponse.json(
      { error: { code: outcome.code, message: outcome.message } },
      { status: outcome.status, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(outcome, {
    headers: { "Cache-Control": "no-store" },
  })
}
