import { studySessionStartSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  postgresErrorResponse,
  workspaceApiError,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  mapStudySessionRow,
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET() {
  const auth = await requireWorkspaceApiAuth("ws:study:list", 120)
  if (!auth.ok) return auth.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("user_id", auth.userId)
    .order("started_at", { ascending: false })
    .limit(100)

  if (error) return postgresErrorResponse(error)

  const sessions = (data ?? []).map(mapStudySessionRow)
  const activeSession =
    sessions.find((s) => s.status === "active" || s.status === "paused") ?? null

  return noStoreJson({
    activeSession,
    sessions,
    articleTitles: resolveArticleMetaMap(),
  })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:study:start", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, studySessionStartSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data: existingActive } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("user_id", auth.userId)
    .in("status", ["active", "paused"])
    .maybeSingle()

  if (existingActive) {
    return noStoreJson(
      {
        error: workspaceApiError(
          "CONFLICT",
          "An active or paused study session already exists. Finish or resume it before starting another.",
        ),
        activeSession: mapStudySessionRow(existingActive),
      },
      409,
    )
  }

  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from("study_sessions")
    .insert({
      user_id: auth.userId,
      subject_key: parsed.data.subjectKey,
      article_key: parsed.data.articleKey,
      note_id: parsed.data.noteId,
      session_type: parsed.data.sessionType,
      preset_minutes:
        parsed.data.sessionType === "stopwatch" ? null : parsed.data.presetMinutes,
      break_minutes:
        parsed.data.sessionType === "pomodoro" ? parsed.data.breakMinutes : null,
      status: "active",
      started_at: now,
      last_resumed_at: now,
      active_duration_seconds: 0,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)

  await Promise.all([
    supabase.from("study_session_intervals").insert({
      user_id: auth.userId,
      session_id: data.id,
      started_at: now,
    }),
    emitWorkspaceDomainEvent(auth.userId, "study_session.started", {
      sessionId: data.id,
      sessionType: data.session_type,
      subjectKey: data.subject_key,
    }),
  ])

  return noStoreJson({ session: mapStudySessionRow(data) }, 201)
}
