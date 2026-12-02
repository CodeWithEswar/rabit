import { collectionCreateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapCollectionRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:collections:list", 120)
  if (!auth.ok) return auth.response

  const includeArchived =
    new URL(request.url).searchParams.get("archived") === "true"

  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("collections")
    .select("*, collection_items(count)")
    .eq("user_id", auth.userId)
    .is("deleted_at", null)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false })

  if (!includeArchived) query = query.is("archived_at", null)

  const { data, error } = await query
  if (error) return postgresErrorResponse(error)

  const collections = (data ?? []).map((c) =>
    mapCollectionRow(
      c,
      Array.isArray(c.collection_items)
        ? (c.collection_items[0]?.count ?? 0)
        : 0,
    ),
  )
  return noStoreJson({ collections })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:collections:create", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, collectionCreateSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("collections")
    .insert({
      user_id: auth.userId,
      name: parsed.data.name,
      description: parsed.data.description,
      icon_key: parsed.data.iconKey,
      color_key: parsed.data.colorKey,
      is_pinned: parsed.data.isPinned,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)
  return noStoreJson({ collection: mapCollectionRow(data, 0) }, 201)
}
