import { notebookCreateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapNotebookRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:notebooks:list", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const includeArchived = searchParams.get("archived") === "true"
  const includeDeleted = searchParams.get("trash") === "true"

  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("notebooks")
    .select("*")
    .eq("user_id", auth.userId)
    .order("sort_order", { ascending: true })
    .order("updated_at", { ascending: false })

  if (includeDeleted) {
    query = query.not("deleted_at", "is", null)
  } else {
    query = query.is("deleted_at", null)
    if (!includeArchived) {
      query = query.is("archived_at", null)
    }
  }

  const { data, error } = await query
  if (error) return postgresErrorResponse(error)
  return noStoreJson({ notebooks: (data ?? []).map(mapNotebookRow) })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:notebooks:create", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, notebookCreateSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("notebooks")
    .insert({
      user_id: auth.userId,
      name: parsed.data.name,
      description: parsed.data.description,
      icon_key: parsed.data.iconKey,
      color_key: parsed.data.colorKey,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)
  return noStoreJson({ notebook: mapNotebookRow(data) }, 201)
}
