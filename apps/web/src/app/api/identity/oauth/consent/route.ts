import { isMfaGateState } from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { isScopeEnabled } from "@rabit/mcp-core"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import {
  verificationFailureResponse,
  verifyAndAuthorizeOperation,
} from "@/features/identity/verification.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const consentSchema = z.object({
  authorizationId: z.string().trim().min(1).max(200),
  decision: z.enum(["allow", "deny"]),
  scopes: z.array(z.string().trim().min(1).max(64)).max(20).default([]),
})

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
  const parsed = consentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const { authorizationId, decision, scopes } = parsed.data
  const supabase = await createSupabaseServerClient()

  const { data: details, error: detailsError } =
    await supabase.auth.oauth.getAuthorizationDetails(authorizationId)

  if (detailsError || !details || !("client" in details) || !details.client) {
    return NextResponse.json(
      { error: appError("NOT_FOUND") },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    )
  }

  if (decision === "deny") {
    const { data: denyData, error: denyErr } =
      await supabase.auth.oauth.denyAuthorization(authorizationId, {
        skipBrowserRedirect: true,
      })

    await recordSecurityEvent({
      userId: identity.user.id,
      eventType: "mcp.authorization.denied",
      outcome: "denied",
      metadata: {
        clientId: details.client.id,
        clientName: details.client.name ?? "",
      },
    })

    if (denyErr || !denyData?.redirect_url) {
      return NextResponse.json(
        { error: appError("UNKNOWN_ERROR") },
        { status: 500, headers: { "Cache-Control": "no-store" } },
      )
    }

    return NextResponse.json(
      { redirectUrl: denyData.redirect_url },
      { headers: { "Cache-Control": "no-store" } },
    )
  }

  const approvedScopes = scopes.filter((scope) => isScopeEnabled(scope))
  if (approvedScopes.length === 0 || approvedScopes.length !== scopes.length) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const verification = await verifyAndAuthorizeOperation({
    identity,
    purpose: "authorize_mcp",
    resourceKey: details.client.id,
  })
  if (!verification.ok) {
    return verificationFailureResponse(verification)
  }

  if (hasSupabaseAdminConfig()) {
    const admin = createSupabaseAdminClient()
    const { error: grantErr } = await admin.rpc("service_upsert_mcp_grant", {
      p_user_id: identity.user.id,
      p_client_id: details.client.id,
      p_authorization_id: authorizationId,
      p_client_name: details.client.name ?? "MCP Client",
      p_scopes: approvedScopes,
    })
    if (grantErr) {
      return NextResponse.json(
        { error: appError("UNKNOWN_ERROR") },
        { status: 500, headers: { "Cache-Control": "no-store" } },
      )
    }
  }

  const { data: approveData, error: approveErr } =
    await supabase.auth.oauth.approveAuthorization(authorizationId, {
      skipBrowserRedirect: true,
    })

  if (approveErr || !approveData?.redirect_url) {
    return NextResponse.json(
      { error: appError("UNKNOWN_ERROR") },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  await recordSecurityEvent({
    userId: identity.user.id,
    eventType: "mcp.authorization.approved",
    outcome: "success",
    metadata: {
      clientId: details.client.id,
      clientName: details.client.name ?? "",
      scopes: approvedScopes,
    },
  })

  return NextResponse.json(
    { redirectUrl: approveData.redirect_url },
    { headers: { "Cache-Control": "no-store" } },
  )
}
