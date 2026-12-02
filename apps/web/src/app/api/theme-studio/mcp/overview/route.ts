import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse } from "next/server"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { getThemeMcpOverview } from "@/features/theme-studio/mcp/server"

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

  const overview = await getThemeMcpOverview(identity.user.id)
  return NextResponse.json(overview, {
    headers: { "Cache-Control": "no-store" },
  })
}
