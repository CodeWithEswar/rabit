import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  isUsernameAvailableServer,
} from "@/features/identity/identity.server"

export async function GET(request: NextRequest) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const rate = await enforceServerRateLimit(
    `username:check:${identity.user.id}`,
    40,
    60,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: appError("RATE_LIMITED", {
          retryAfter: rate.retryAfterSeconds,
        }),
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

  const candidate = request.nextUrl.searchParams.get("candidate") ?? ""
  const result = await isUsernameAvailableServer(candidate, identity.user.id)

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  })
}
