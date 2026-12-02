import { folderCreateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapFolderRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:folders:list", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const rawNotebookId = searchParams.get("notebookId")
  const notebookId = rawNotebookId ? parseUuidParam(rawNotebookId) : null
  const includeDeleted = searchParams.get("trash") === "true"

  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("notebook_folders")
    .select("*")
    .eq("user_id", auth.userId)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (notebookId) query = query.eq("notebook_id", notebookId)
  query = includeDeleted
    ? query.not("deleted_at", "is", null)
    : query.is("deleted_at", null)

  const { data, error } = await query
  if (error) return postgresErrorResponse(error)
  return noStoreJson({ folders: (data ?? []).map(mapFolderRow) })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:folders:create", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, folderCreateSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("notebook_folders")
    .insert({
      user_id: auth.userId,
      notebook_id: parsed.data.notebookId,
      parent_folder_id: parsed.data.parentFolderId,
      name: parsed.data.name,
      sort_order: parsed.data.sortOrder,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)
  return noStoreJson({ folder: mapFolderRow(data) }, 201)
}
