import { appError } from "@rabit/foundation/contracts"
import { NextResponse } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
} from "@/features/identity/identity.server"
import {
  verificationFailureResponse,
  verifyAndAuthorizeOperation,
} from "@/features/identity/verification.server"

export async function GET() {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const rate = await enforceServerRateLimit(
    `account:export:${identity.user.id}`,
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

  const verification = await verifyAndAuthorizeOperation({
    identity,
    purpose: "export_account_data",
  })
  if (!verification.ok) {
    return verificationFailureResponse(verification)
  }

  const exportDocument = {
    exportedAt: new Date().toISOString(),
    account: {
      id: identity.user.id,
      email: identity.user.email,
      createdAt: identity.user.createdAt,
      googleConnected: identity.user.googleConnected,
    },
    profile: identity.profile,
    onboarding: identity.onboarding,
    preferences: identity.preferences,
    interests: identity.interests,
    goals: identity.goals,
    appearance: identity.appearance,
    customThemes: identity.customThemes,
    favoriteThemes: identity.favoriteThemes,
  }

  return new NextResponse(JSON.stringify(exportDocument, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rabit-account-export.json"',
      "Cache-Control": "no-store",
    },
  })
}
