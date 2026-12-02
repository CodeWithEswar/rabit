import { postgresErrorResponse } from "@/features/workspace/services/api-helpers"
import {
  mapProposalRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET() {
  const auth = await requireWorkspaceApiAuth("ws:proposals:list", 60)
  if (!auth.ok) return auth.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("workspace_mutation_proposals")
    .select("*")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) return postgresErrorResponse(error)
  return noStoreJson({ proposals: (data ?? []).map(mapProposalRow) })
}
