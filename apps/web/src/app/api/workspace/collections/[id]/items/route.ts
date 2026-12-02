import { appError } from "@rabit/foundation/contracts"
import { collectionItemAddSchema } from "@rabit/workspace"
import { z } from "zod"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapCollectionItemRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const reorderSchema = z.object({
  orderedItemIds: z.array(z.string().uuid()).min(1).max(300),
})

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:collections:items", 60)
  if (!auth.ok) return auth.response

  const collectionId = parseUuidParam((await context.params).id)
  if (!collectionId)
    return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, collectionItemAddSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  const { count } = await supabase
    .from("collection_items")
    .select("id", { count: "exact", head: true })
    .eq("collection_id", collectionId)
    .eq("user_id", auth.userId)

  const { data, error } = await supabase
    .from("collection_items")
    .insert({
      user_id: auth.userId,
      collection_id: collectionId,
      item_type: parsed.data.itemType,
      item_key: parsed.data.itemKey,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      href: parsed.data.href,
      sort_order: count ?? 0,
    })
    .select("*")
    .single()

  if (error || !data) return postgresErrorResponse(error)
  return noStoreJson({ item: mapCollectionItemRow(data) }, 201)
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:collections:reorder", 60)
  if (!auth.ok) return auth.response

  const collectionId = parseUuidParam((await context.params).id)
  if (!collectionId)
    return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, reorderSchema)
  if (!parsed.ok) return parsed.response

  const supabase = await createSupabaseServerClient()
  await Promise.all(
    parsed.data.orderedItemIds.map((itemId, index) =>
      supabase
        .from("collection_items")
        .update({ sort_order: index })
        .eq("id", itemId)
        .eq("collection_id", collectionId)
        .eq("user_id", auth.userId),
    ),
  )

  return noStoreJson({ updated: parsed.data.orderedItemIds.length })
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:collections:remove_item", 60)
  if (!auth.ok) return auth.response

  const collectionId = parseUuidParam((await context.params).id)
  const itemIdParam = new URL(request.url).searchParams.get("itemId")
  const itemId = itemIdParam ? parseUuidParam(itemIdParam) : null
  if (!collectionId || !itemId) {
    return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("collection_items")
    .delete()
    .eq("id", itemId)
    .eq("collection_id", collectionId)
    .eq("user_id", auth.userId)
    .select("id")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ deletedId: itemId })
}
