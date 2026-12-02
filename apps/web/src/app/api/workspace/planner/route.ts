import { studyTaskCreateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapStudyTaskRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:planner:list", 120)
  if (!auth.ok) return auth.response

  const status = new URL(request.url).searchParams.get("status")?.trim() || null
  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("study_tasks")
    .select("*")
    .eq("user_id", auth.userId)
    .order("planned_date", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(250)

  if (status) query = query.eq("status", status)

  const { data, error } = await query
  if (error) return postgresErrorResponse(error)
  return noStoreJson({ tasks: (data ?? []).map(mapStudyTaskRow) })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:planner:create", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, studyTaskCreateSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("study_tasks")
    .insert({
      user_id: auth.userId,
      title: parsed.data.title,
      description: parsed.data.description,
      subject_key: parsed.data.subjectKey,
      article_key: parsed.data.articleKey,
      note_id: parsed.data.noteId,
      planned_date: parsed.data.plannedDate,
      scheduled_at: parsed.data.scheduledAt,
      estimated_minutes: parsed.data.estimatedMinutes,
      priority: parsed.data.priority,
      status: "pending",
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)
  return noStoreJson({ task: mapStudyTaskRow(data) }, 201)
}
