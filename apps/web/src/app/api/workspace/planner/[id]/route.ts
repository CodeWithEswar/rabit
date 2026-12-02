import type { Database } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import { studyTaskUpdateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  mapStudyTaskRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:planner:update", 80)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, studyTaskUpdateSchema)
  if (!parsed.ok) return parsed.response

  const patch: Database["public"]["Tables"]["study_tasks"]["Update"] = {}
  if (parsed.data.title !== undefined) patch.title = parsed.data.title
  if (parsed.data.description !== undefined)
    patch.description = parsed.data.description
  if (parsed.data.subjectKey !== undefined)
    patch.subject_key = parsed.data.subjectKey
  if (parsed.data.plannedDate !== undefined)
    patch.planned_date = parsed.data.plannedDate
  if (parsed.data.scheduledAt !== undefined)
    patch.scheduled_at = parsed.data.scheduledAt
  if (parsed.data.estimatedMinutes !== undefined)
    patch.estimated_minutes = parsed.data.estimatedMinutes
  if (parsed.data.priority !== undefined) patch.priority = parsed.data.priority
  if (parsed.data.status !== undefined) {
    patch.status = parsed.data.status
    patch.completed_at =
      parsed.data.status === "completed" ? new Date().toISOString() : null
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("study_tasks")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  if (parsed.data.status === "completed") {
    await emitWorkspaceDomainEvent(auth.userId, "study_task.completed", {
      taskId: data.id,
      subjectKey: data.subject_key,
    })
  }
  return noStoreJson({ task: mapStudyTaskRow(data) })
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:planner:delete", 60)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("study_tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("id")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ deletedId: id })
}
