import { z } from "zod"
import { parseJsonBody, postgresErrorResponse } from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const seenSchema = z.object({
  notificationIds: z.array(z.string().uuid()).min(1).max(50),
})

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:rewards:seen", 90)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, seenSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.rpc("progression_mark_rewards_seen", {
    p_ids: parsed.data.notificationIds,
  })
  if (error) return postgresErrorResponse(error)

  return noStoreJson({ markedCount: data ?? 0 })
}
