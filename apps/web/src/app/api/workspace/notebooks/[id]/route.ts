import type { Database } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import { notebookUpdateSchema } from "@rabit/workspace"
import { z } from "zod"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  mapNotebookRow,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const notebookPatchSchema = notebookUpdateSchema.and(
  z.object({ restore: z.boolean().optional() }),
)

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:notebooks:update", 60)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) {
    return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)
  }

  const parsed = await parseJsonBody(request, notebookPatchSchema)
  if (!parsed.ok) return parsed.response

  const patch: Database["public"]["Tables"]["notebooks"]["Update"] = {}
  if (parsed.data.name !== undefined) patch.name = parsed.data.name
  if (parsed.data.description !== undefined)
    patch.description = parsed.data.description
  if (parsed.data.iconKey !== undefined) patch.icon_key = parsed.data.iconKey
  if (parsed.data.colorKey !== undefined) patch.color_key = parsed.data.colorKey
  if (parsed.data.isFavorite !== undefined)
    patch.is_favorite = parsed.data.isFavorite
  if (parsed.data.sortOrder !== undefined)
    patch.sort_order = parsed.data.sortOrder
  if (parsed.data.archived !== undefined) {
    patch.archived_at = parsed.data.archived ? new Date().toISOString() : null
  }
  if (parsed.data.restore) {
    patch.deleted_at = null
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("notebooks")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  if (parsed.data.restore) {
    await Promise.all([
      supabase
        .from("notebook_folders")
        .update({ deleted_at: null })
        .eq("notebook_id", id)
        .eq("user_id", auth.userId),
      supabase
        .from("notes")
        .update({ deleted_at: null })
        .eq("notebook_id", id)
        .eq("user_id", auth.userId),
    ])
  }

  return noStoreJson({ notebook: mapNotebookRow(data) })
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:notebooks:delete", 40)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) {
    return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)
  }

  const permanent = new URL(request.url).searchParams.get("permanent") === "true"
  const supabase = await createSupabaseServerClient()

  if (permanent) {
    const { data, error } = await supabase
      .from("notebooks")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.userId)
      .select("id")
      .maybeSingle()
    if (error) return postgresErrorResponse(error)
    if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
    return noStoreJson({ deletedId: id, permanent: true })
  }

  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from("notebooks")
    .update({ deleted_at: now })
    .eq("id", id)
    .eq("user_id", auth.userId)
    .is("deleted_at", null)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  await Promise.all([
    supabase
      .from("notebook_folders")
      .update({ deleted_at: now })
      .eq("notebook_id", id)
      .eq("user_id", auth.userId)
      .is("deleted_at", null),
    supabase
      .from("notes")
      .update({ deleted_at: now })
      .eq("notebook_id", id)
      .eq("user_id", auth.userId)
      .is("deleted_at", null),
  ])

  return noStoreJson({ notebook: mapNotebookRow(data), permanent: false })
}
