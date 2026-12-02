import {
  achievementShowcaseSchema,
  progressionPreferencesSchema,
  streakPreferencesSchema,
} from "@rabit/progression"
import { z } from "zod"
import { parseJsonBody, postgresErrorResponse } from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const learningPrefsPatchSchema = z.object({
  ...progressionPreferencesSchema.shape,
  ...streakPreferencesSchema.partial().shape,
  ...achievementShowcaseSchema.partial().shape,
})

export async function PATCH(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:prefs:update", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, learningPrefsPatchSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()

  if (
    parsed.data.motionPreference !== undefined ||
    parsed.data.publicProfileEnabled !== undefined ||
    parsed.data.publicShowLevel !== undefined ||
    parsed.data.publicShowRank !== undefined ||
    parsed.data.publicShowStreaks !== undefined ||
    parsed.data.publicShowRoadmaps !== undefined
  ) {
    const { error } = await supabase.rpc("progression_update_preferences", {
      p_motion_preference: parsed.data.motionPreference,
      p_public_profile_enabled: parsed.data.publicProfileEnabled,
      p_public_show_level: parsed.data.publicShowLevel,
      p_public_show_rank: parsed.data.publicShowRank,
      p_public_show_streaks: parsed.data.publicShowStreaks,
      p_public_show_roadmaps: parsed.data.publicShowRoadmaps,
    })
    if (error) return postgresErrorResponse(error)
  }

  if (parsed.data.showcasedKeys !== undefined) {
    const uniqueKeys = Array.from(new Set(parsed.data.showcasedKeys)).slice(0, 6)
    const { error } = await supabase.rpc("progression_set_achievement_showcase", {
      p_keys: uniqueKeys,
    })
    if (error) return postgresErrorResponse(error)
  }

  if (parsed.data.restDays !== undefined && hasSupabaseAdminConfig()) {
    const cleanDays = Array.from(new Set(parsed.data.restDays)).slice(0, 2)
    const admin = createSupabaseAdminClient()
    const { error } = await admin.from("user_streaks").upsert(
      {
        user_id: auth.userId,
        rest_days: cleanDays,
      },
      { onConflict: "user_id" },
    )
    if (error) return postgresErrorResponse(error)
  }

  return noStoreJson({ updated: true })
}
