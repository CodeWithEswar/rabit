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
import { approveAndCommitProposal } from "@/features/theme-studio/mcp/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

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
    `theme-mcp:approve:${identity.user.id}`,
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

  // Check if proposal is destructive so fresh step-up verification applies
  const supabase = await createSupabaseServerClient()
  const { data: meta } = await supabase
    .from("theme_change_proposals")
    .select("operation")
    .eq("id", id)
    .eq("user_id", identity.user.id)
    .maybeSingle()

  if (meta?.operation === "delete_theme") {
    const verification = await verifyAndAuthorizeOperation({
      identity,
      purpose: "grant_permissions",
      resourceKey: `theme-mcp:proposal:${id}:delete`,
    })
    if (!verification.ok) {
      return verificationFailureResponse(verification)
    }
  }

  const outcome = await approveAndCommitProposal(identity.user.id, id)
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
