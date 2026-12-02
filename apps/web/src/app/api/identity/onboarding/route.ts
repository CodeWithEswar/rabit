import {
  bioSchema,
  displayNameSchema,
  experienceSchema,
  isMfaGateState,
  onboardingCompletionSchema,
  onboardingStepSchema,
  usernameSchema,
} from "@rabit/auth"
import { appError } from "@rabit/foundation/contracts"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const partialStepSchema = z.object({
  currentStep: onboardingStepSchema,
  completedSteps: z.array(onboardingStepSchema),
  skippedSteps: z.array(
    z.enum(["experience", "interests", "goals", "appearance"]),
  ),
  displayName: displayNameSchema.optional(),
  username: usernameSchema.optional(),
  bio: bioSchema.optional(),
  experience: experienceSchema.nullable().optional(),
  interests: z.array(z.string()).max(12).optional(),
  goals: z.array(z.string()).max(7).optional(),
  dailyStudyMinutes: z
    .union([z.literal(0), z.literal(15), z.literal(30), z.literal(60)])
    .nullable()
    .optional(),
})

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
  const parsed = partialStepSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const supabase = await createSupabaseServerClient()
  const uid = identity.user.id
  const data = parsed.data

  if (
    data.displayName !== undefined ||
    data.username !== undefined ||
    data.bio !== undefined ||
    data.experience !== undefined
  ) {
    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        ...(data.displayName !== undefined
          ? { display_name: data.displayName }
          : {}),
        ...(data.username !== undefined ? { username: data.username } : {}),
        ...(data.bio !== undefined ? { bio: data.bio || null } : {}),
        ...(data.experience !== undefined
          ? { experience: data.experience }
          : {}),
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

  if (data.dailyStudyMinutes !== undefined) {
    await supabase.from("user_preferences").upsert(
      {
        user_id: uid,
        daily_study_minutes: data.dailyStudyMinutes,
      },
      { onConflict: "user_id" },
    )
  }

  if (data.interests !== undefined) {
    await supabase.from("user_interests").delete().eq("user_id", uid)
    if (data.interests.length > 0) {
      await supabase.from("user_interests").insert(
        Array.from(new Set(data.interests)).map((subject_key) => ({
          user_id: uid,
          subject_key,
        })),
      )
    }
  }

  if (data.goals !== undefined) {
    await supabase.from("user_learning_goals").delete().eq("user_id", uid)
    if (data.goals.length > 0) {
      await supabase.from("user_learning_goals").insert(
        Array.from(new Set(data.goals)).map((goal_key) => ({
          user_id: uid,
          goal_key,
        })),
      )
    }
  }

  const { error: stepError } = await supabase.from("user_onboarding").upsert(
    {
      user_id: uid,
      current_step: data.currentStep,
      completed_steps: Array.from(new Set(data.completedSteps)),
      skipped_steps: Array.from(new Set(data.skippedSteps)),
    },
    { onConflict: "user_id" },
  )

  if (stepError) {
    return NextResponse.json(
      { error: appError("UNKNOWN_ERROR") },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(
    { saved: true },
    { headers: { "Cache-Control": "no-store" } },
  )
}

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

  const rate = await enforceServerRateLimit(
    `onboarding:complete:${identity.user.id}`,
    12,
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
  const parsed = onboardingCompletionSchema.safeParse(body)
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "root")
      if (key !== "root") {
        fieldErrors[key] = [issue.message]
      }
    }
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR", { fieldErrors }) },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const supabase = await createSupabaseServerClient()
  const uid = identity.user.id
  const values = parsed.data

  // Remove deselected interests and goals under RLS before atomic completion RPC.
  await Promise.all([
    supabase.from("user_interests").delete().eq("user_id", uid),
    supabase.from("user_learning_goals").delete().eq("user_id", uid),
  ])

  const { data: completedAt, error } = await supabase.rpc(
    "complete_onboarding",
    {
      p_display_name: values.displayName,
      p_username: values.username,
      p_bio: values.bio || undefined,
      p_experience: values.experience ?? undefined,
      p_interests: values.interests,
      p_goals: values.goals,
      p_daily_study_minutes: values.dailyStudyMinutes ?? undefined,
      p_completed_steps: values.completedSteps,
      p_skipped_steps: values.skippedSteps,
    },
  )

  if (error) {
    if (error.code === "23505") {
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
      { error: appError("UNKNOWN_ERROR") },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  await recordSecurityEvent({
    userId: uid,
    eventType: "onboarding.completed",
    outcome: "success",
    requestId: request.headers.get("x-request-id") ?? undefined,
  })

  return NextResponse.json(
    { completedAt },
    { headers: { "Cache-Control": "no-store" } },
  )
}
