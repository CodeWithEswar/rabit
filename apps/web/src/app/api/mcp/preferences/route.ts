import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { mcpPreferencesSchema } from "@/features/mcp/contracts"
import {
  getMcpPreferences,
  updateMcpPreferences,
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

  const preferences = await getMcpPreferences(identity.user.id)
  return NextResponse.json(preferences, {
    headers: { "Cache-Control": "no-store" },
  })
}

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

  const body = await request.json().catch(() => null)
  const parsed = mcpPreferencesSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const updated = await updateMcpPreferences(
    identity.user.id,
    parsed.data,
    request.headers.get("x-request-id") ?? undefined,
  )

  return NextResponse.json(updated, {
    headers: { "Cache-Control": "no-store" },
  })
}
