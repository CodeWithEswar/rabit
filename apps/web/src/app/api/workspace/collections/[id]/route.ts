import type { Database } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import { collectionUpdateSchema } from "@rabit/workspace"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapCollectionItemRow,
  mapCollectionRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:collections:read", 120)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const supabase = await createSupabaseServerClient()
  const [colRes, itemsRes] = await Promise.all([
    supabase
      .from("collections")
      .select("*")
      .eq("id", id)
      .eq("user_id", auth.userId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("collection_items")
      .select("*")
      .eq("collection_id", id)
      .eq("user_id", auth.userId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ])

  if (colRes.error) return postgresErrorResponse(colRes.error)
  if (!colRes.data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  const items = (itemsRes.data ?? []).map(mapCollectionItemRow)
  return noStoreJson({
    collection: mapCollectionRow(colRes.data, items.length),
    items,
  })
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:collections:update", 60)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, collectionUpdateSchema)
  if (!parsed.ok) return parsed.response

  const patch: Database["public"]["Tables"]["collections"]["Update"] = {}
  if (parsed.data.name !== undefined) patch.name = parsed.data.name
  if (parsed.data.description !== undefined)
    patch.description = parsed.data.description
  if (parsed.data.iconKey !== undefined) patch.icon_key = parsed.data.iconKey
  if (parsed.data.colorKey !== undefined) patch.color_key = parsed.data.colorKey
  if (parsed.data.isPinned !== undefined) patch.is_pinned = parsed.data.isPinned
  if (parsed.data.isFavorite !== undefined)
    patch.is_favorite = parsed.data.isFavorite
  if (parsed.data.archived !== undefined) {
    patch.archived_at = parsed.data.archived ? new Date().toISOString() : null
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("collections")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .is("deleted_at", null)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ collection: mapCollectionRow(data) })
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:collections:delete", 40)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("collections")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("id")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ deletedId: id })
}
