import { workspacePreferencesUpdateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapWorkspacePreferencesRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET() {
  const auth = await requireWorkspaceApiAuth("ws:prefs:read", 120)
  if (!auth.ok) return auth.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("workspace_preferences")
    .select("*")
    .eq("user_id", auth.userId)
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  return noStoreJson({
    preferences: mapWorkspacePreferencesRow(auth.userId, data ?? null),
  })
}

export async function PATCH(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:prefs:update", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, workspacePreferencesUpdateSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data: existing } = await supabase
    .from("workspace_preferences")
    .select("*")
    .eq("user_id", auth.userId)
    .maybeSingle()

  const { data, error } = await supabase
    .from("workspace_preferences")
    .upsert(
      {
        user_id: auth.userId,
        pause_reading_history:
          parsed.data.pauseReadingHistory ??
          existing?.pause_reading_history ??
          false,
        editor_mode:
          parsed.data.editorMode ?? existing?.editor_mode ?? "split",
        local_drafts_enabled:
          parsed.data.localDraftsEnabled ??
          existing?.local_drafts_enabled ??
          true,
        weekly_study_target_minutes:
          parsed.data.weeklyStudyTargetMinutes !== undefined
            ? parsed.data.weeklyStudyTargetMinutes
            : (existing?.weekly_study_target_minutes ?? null),
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)
  return noStoreJson({
    preferences: mapWorkspacePreferencesRow(auth.userId, data),
  })
}
