import {
  accountPreferencesUpdateSchema,
  accountProfileUpdateSchema,
  deleteAccountSchema,
  isMfaGateState,
} from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  enforceServerRateLimit,
  getServerAccountSummary,
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import {
  revokeSessionGrantsServer,
  verificationFailureResponse,
  verifyAndAuthorizeOperation,
} from "@/features/identity/verification.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const accountPatchSchema = z.object({
  profile: accountProfileUpdateSchema.optional(),
  preferences: accountPreferencesUpdateSchema.optional(),
})

export async function GET() {
  const identity = await getServerAccountSummary()
  if (!identity.authenticated) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(
    {
      authenticated: true,
      state: identity.state,
      profile: !identity.profile
        ? null
        : {
            displayName:
              identity.profile.display_name || identity.suggestedDisplayName,
            username: identity.profile.username,
            avatarSeed: identity.profile.avatar_seed,
            avatarVersion: identity.profile.avatar_version ?? 1,
            avatarPublicId: identity.profile.avatar_public_id,
          },
    },
    { headers: { "Cache-Control": "no-store" } },
  )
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
  const parsed = accountPatchSchema.safeParse(body)
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[1] ?? issue.path[0] ?? "root")
      if (key !== "root") fieldErrors[key] = [issue.message]
    }
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR", { fieldErrors }) },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const supabase = await createSupabaseServerClient()
  const uid = identity.user.id

  if (parsed.data.profile) {
    const p = parsed.data.profile
    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        display_name: p.displayName,
        username: p.username,
        bio: p.bio || null,
        experience: p.experience,
      })
      .eq("id", uid)

    if (profileError) {
      if (profileError.code === "23505") {
        return NextResponse.json(
          {
            error: appError("CONFLICT", {
              fieldErrors: { username: ["That username is already taken."] },
            }),
          },
          { status: 409, headers: { "Cache-Control": "no-store" } },
        )
      }
      return NextResponse.json(
        { error: appError("VALIDATION_ERROR") },
        { status: 422, headers: { "Cache-Control": "no-store" } },
      )
    }
  }

  if (parsed.data.preferences) {
    const prefs = parsed.data.preferences
    const { error: prefError } = await supabase.from("user_preferences").upsert(
      {
        user_id: uid,
        daily_study_minutes: prefs.dailyStudyMinutes,
      },
      { onConflict: "user_id" },
    )
    if (prefError) {
      return NextResponse.json(
        { error: appError("UNKNOWN_ERROR") },
        { status: 500, headers: { "Cache-Control": "no-store" } },
      )
    }

    await supabase.from("user_interests").delete().eq("user_id", uid)
    if (prefs.interests.length > 0) {
      await supabase
        .from("user_interests")
        .insert(
          prefs.interests.map((subject_key) => ({ user_id: uid, subject_key })),
        )
    }

    await supabase.from("user_learning_goals").delete().eq("user_id", uid)
    if (prefs.goals.length > 0) {
      await supabase
        .from("user_learning_goals")
        .insert(prefs.goals.map((goal_key) => ({ user_id: uid, goal_key })))
    }
  }

  return NextResponse.json(
    { updated: true },
    { headers: { "Cache-Control": "no-store" } },
  )
}

export async function DELETE(request: NextRequest) {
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
    `account:delete:${identity.user.id}`,
    5,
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

  const body = await request.json().catch(() => null)
  const parsed = deleteAccountSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: appError("VALIDATION_ERROR", {
          fieldErrors: { confirmation: ["Type DELETE to confirm."] },
        }),
      },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const verification = await verifyAndAuthorizeOperation({
    identity,
    purpose: "delete_account",
    resourceKey: identity.user.id,
  })
  if (!verification.ok) {
    return verificationFailureResponse(verification)
  }

  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json(
      { error: appError("SERVICE_UNAVAILABLE") },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    )
  }

  const requestId = request.headers.get("x-request-id") ?? undefined
  await Promise.all([
    verification.consumed
      ? recordSecurityEvent({
          userId: identity.user.id,
          eventType: "verification.grant_consumed",
          outcome: "success",
          requestId,
          metadata: { purpose: "delete_account" },
        })
      : Promise.resolve(),
    recordSecurityEvent({
      userId: identity.user.id,
      eventType: "account.deletion_requested",
      outcome: "success",
      requestId,
    }),
  ])

  await revokeSessionGrantsServer(
    identity.user.id,
    identity.sessionId,
    "global",
  )

  const admin = createSupabaseAdminClient()
  const { error: deleteError } = await admin.auth.admin.deleteUser(
    identity.user.id,
  )
  if (deleteError) {
    await recordSecurityEvent({
      userId: identity.user.id,
      eventType: "account.deleted",
      outcome: "failure",
      requestId,
    })
    return NextResponse.json(
      { error: appError("SERVICE_UNAVAILABLE", { requestId }) },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  await recordSecurityEvent({
    userId: identity.user.id,
    eventType: "account.deleted",
    outcome: "success",
    requestId,
  })

  const supabase = await createSupabaseServerClient()
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined)

  return NextResponse.json(
    { deleted: true },
    { headers: { "Cache-Control": "no-store" } },
  )
}
