import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
} from "@/features/identity/identity.server"
import { rejectProposalServer } from "@/features/theme-studio/mcp/server"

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
    `theme-mcp:reject:${identity.user.id}`,
    40,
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

  const rejected = await rejectProposalServer(identity.user.id, id)
  if (!rejected) {
    return NextResponse.json(
      { error: appError("NOT_FOUND") },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(
    { ok: true, proposal: rejected },
    { headers: { "Cache-Control": "no-store" } },
  )
}
