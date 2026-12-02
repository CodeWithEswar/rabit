import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse } from "next/server"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { probeMcpServerHealth } from "@/features/mcp/mcp.server"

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

  const health = await probeMcpServerHealth()
  return NextResponse.json(health, { headers: { "Cache-Control": "no-store" } })
}
