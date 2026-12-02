import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { normalizeMcpError } from "@rabit/mcp-core"
import { NextResponse, type NextRequest } from "next/server"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import {
  verificationFailureResponse,
  verifyAndAuthorizeOperation,
} from "@/features/identity/verification.server"
import { mcpExplorerExecuteRequestSchema } from "@/features/mcp/contracts"
import {
  executeConsoleProtocolRequest,
  getConsoleCapabilitiesSummary,
} from "@/features/mcp/mcp.server"

export async function POST(request: NextRequest) {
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
  const parsed = mcpExplorerExecuteRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID()

  // Enforce confirmation & step-up verification policy when a write capability is ever added.
  if (parsed.data.kind === "tool") {
    const { registry } = await getConsoleCapabilitiesSummary(identity.user.id)
    const tool = registry.findTool(parsed.data.name)
    if (tool && tool.policy.operation === "write") {
      const verification = await verifyAndAuthorizeOperation({
        identity,
        purpose: "security_update",
        resourceKey: `mcp:write:${tool.name}`,
      })
      if (!verification.ok) {
        return verificationFailureResponse(verification)
      }
    }
  }

  try {
    const result = await executeConsoleProtocolRequest({
      identity,
      payload: parsed.data,
      requestId,
      signal: request.signal,
    })
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    })
  } catch (err) {
    const normalized = normalizeMcpError(err, requestId)
    return NextResponse.json(
      {
        error: {
          ...appError(normalized.code, { requestId }),
          message: normalized.message,
        },
      },
      { status: normalized.status, headers: { "Cache-Control": "no-store" } },
    )
  }
}
