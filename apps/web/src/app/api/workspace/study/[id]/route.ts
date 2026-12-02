import type { Database } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import { studySessionTransitionSchema } from "@rabit/workspace"
import { processLearningActivityEvent } from "@/features/learning/services/progression.server"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
  workspaceApiError,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  mapStudySessionRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:study:transition", 80)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, studySessionTransitionSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()

  if (parsed.data.action === "update_meta") {
    const patch: Database["public"]["Tables"]["study_sessions"]["Update"] = {}
    if (parsed.data.reflection !== undefined)
      patch.reflection = parsed.data.reflection
    if (parsed.data.subjectKey !== undefined)
      patch.subject_key = parsed.data.subjectKey
    if (parsed.data.overrideDurationSeconds !== undefined) {
      patch.active_duration_seconds = parsed.data.overrideDurationSeconds
      patch.is_manual_override = true
    }

    const { data, error } = await supabase
      .from("study_sessions")
      .update(patch)
      .eq("id", id)
      .eq("user_id", auth.userId)
      .select("*")
      .maybeSingle()

    if (error) return postgresErrorResponse(error)
    if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
    return noStoreJson({ session: mapStudySessionRow(data) })
  }

  const { data, error } = await supabase.rpc(
    "workspace_transition_study_session",
    {
      p_session_id: id,
      p_action: parsed.data.action,
      p_reflection: parsed.data.reflection ?? undefined,
      p_override_duration_seconds:
        parsed.data.overrideDurationSeconds ?? undefined,
    },
  )

  if (error) {
    if (error.message?.includes("NOT_FOUND:")) {
      return noStoreJson({ error: appError("NOT_FOUND") }, 404)
    }
    if (error.message?.includes("INVALID_TRANSITION:")) {
      return noStoreJson(
        { error: workspaceApiError("CONFLICT", error.message) },
        409,
      )
    }
    return postgresErrorResponse(error)
  }

  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  let rewards: Awaited<ReturnType<typeof processLearningActivityEvent>> = []

  if (parsed.data.action === "complete") {
    await emitWorkspaceDomainEvent(auth.userId, "study_session.completed", {
      sessionId: data.id,
      durationSeconds: data.active_duration_seconds,
      subjectKey: data.subject_key,
    })
    rewards = await processLearningActivityEvent(auth.userId, {
      type: "study_session.completed",
      sessionId: data.id,
      activeDurationSeconds: data.active_duration_seconds,
      isManualOverride: Boolean(data.is_manual_override),
    })
  }

  return noStoreJson({ session: mapStudySessionRow(data), rewards })
}
