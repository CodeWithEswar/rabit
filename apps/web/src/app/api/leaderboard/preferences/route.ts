import { z } from "zod"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const participation = z.object({ joined: z.boolean() }).strict()

export async function PATCH(request: Request) {
  const auth = await requireWorkspaceApiAuth("leaderboard:participation", 20)
  if (!auth.ok) return auth.response
  const parsed = await parseJsonBody(request, participation)
  if (!parsed.ok) return parsed.response
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.rpc("leaderboard_set_participation", {
    p_joined: parsed.data.joined,
  })
  if (error) return postgresErrorResponse(error)
  return noStoreJson({ joined: data })
}
