import { appError } from "@rabit/foundation/contracts"
import { objectiveActionSchema } from "@rabit/progression"
import { parseJsonBody, postgresErrorResponse } from "@/features/workspace/services/api-helpers"
import {
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function PATCH(request: Request) {
  const auth = await requireWorkspaceApiAuth("learning:objectives:mutate", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, objectiveActionSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.rpc("progression_dismiss_objective", {
    p_objective_id: parsed.data.objectiveId,
  })

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ dismissed: true })
}
