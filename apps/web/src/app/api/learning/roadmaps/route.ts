import { appError } from "@rabit/foundation/contracts"
import { findRoadmapById, roadmapActionSchema } from "@rabit/progression"
import { recordSecurityEvent } from "@/features/identity/identity.server"
import { parseJsonBody, postgresErrorResponse } from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:roadmap:mutate", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, roadmapActionSchema)
  if (!parsed.ok) return parsed.response

  const roadmap = findRoadmapById(parsed.data.roadmapId)
  if (!roadmap) {
    return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  }

  const supabase = await createSupabaseServerClient()
  const now = new Date().toISOString()

  if (parsed.data.action === "enroll" || parsed.data.action === "restart") {
    const { data, error } = await supabase
      .from("user_roadmap_enrollments")
      .upsert(
        {
          user_id: auth.userId,
          roadmap_id: roadmap.id,
          roadmap_version: roadmap.version,
          status: "active",
          target_date:
            parsed.data.targetDate === undefined ? null : parsed.data.targetDate,
          paused_at: null,
          enrolled_at: now,
        },
        { onConflict: "user_id,roadmap_id" },
      )
      .select("*")
      .single()

    if (error || !data) return postgresErrorResponse(error)

    await recordSecurityEvent({
      userId: auth.userId,
      eventType: "roadmap.enrolled",
      outcome: "success",
      metadata: { roadmapId: roadmap.id, action: parsed.data.action },
    })

    return noStoreJson({
      enrollment: {
        roadmapId: data.roadmap_id,
        status: data.status,
        targetDate: data.target_date,
        enrolledAt: data.enrolled_at,
        completedAt: data.completed_at,
      },
    })
  }

  const patch: {
    status?: string
    paused_at?: string | null
    target_date?: string | null
  } = {}

  if (parsed.data.action === "pause") {
    patch.status = "paused"
    patch.paused_at = now
  } else if (parsed.data.action === "resume") {
    patch.status = "active"
    patch.paused_at = null
  } else if (parsed.data.action === "archive") {
    patch.status = "archived"
  } else if (parsed.data.action === "set_target") {
    patch.target_date = parsed.data.targetDate ?? null
  }

  const { data, error } = await supabase
    .from("user_roadmap_enrollments")
    .update(patch)
    .eq("user_id", auth.userId)
    .eq("roadmap_id", roadmap.id)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  return noStoreJson({
    enrollment: {
      roadmapId: data.roadmap_id,
      status: data.status,
      targetDate: data.target_date,
      enrolledAt: data.enrolled_at,
      completedAt: data.completed_at,
    },
  })
}
