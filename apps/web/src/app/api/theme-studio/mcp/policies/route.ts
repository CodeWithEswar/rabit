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
import { updateAppearancePolicySchema } from "@/features/theme-studio/mcp/contracts"
import { updateAppearancePolicyServer } from "@/features/theme-studio/mcp/server"

export async function PATCH(request: NextRequest) {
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

  const rate = await enforceServerRateLimit(
    `theme-mcp:policy:${identity.user.id}`,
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

  const body = await request.json().catch(() => null)
  const parsed = updateAppearancePolicySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  // Step-up MFA required before enabling automatic apply or theme deletion rights
  if (parsed.data.policyMode === "auto_low_risk" || parsed.data.allowDelete) {
    const verification = await verifyAndAuthorizeOperation({
      identity,
      purpose: "grant_permissions",
      resourceKey: `theme-mcp:policy:${parsed.data.clientId}`,
    })
    if (!verification.ok) {
      return verificationFailureResponse(verification)
    }
  }

  const updated = await updateAppearancePolicyServer(
    identity.user.id,
    parsed.data,
  )
  if (!updated) {
    return NextResponse.json(
      { error: appError("STORAGE_ERROR") },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(updated, {
    headers: { "Cache-Control": "no-store" },
  })
}
