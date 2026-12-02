import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { mcpActivityQuerySchema } from "@/features/mcp/contracts"
import { getMcpUsageSummary, queryMcpActivity } from "@/features/mcp/mcp.server"

export async function GET(request: NextRequest) {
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

  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries())
  const parsed = mcpActivityQuerySchema.safeParse(rawParams)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const [{ events, totalCount }, usage] = await Promise.all([
    queryMcpActivity(identity.user.id, parsed.data),
    getMcpUsageSummary(identity.user.id, parsed.data.days),
  ])

  return NextResponse.json(
    { events, totalCount, usage },
    { headers: { "Cache-Control": "no-store" } },
  )
}
