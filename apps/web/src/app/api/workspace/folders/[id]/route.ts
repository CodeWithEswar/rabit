import type { Database } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import { folderUpdateSchema } from "@rabit/workspace"
import { z } from "zod"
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

const folderPatchSchema = folderUpdateSchema.and(
  z.object({ restore: z.boolean().optional() }),
)

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:folders:update", 60)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const parsed = await parseJsonBody(request, folderPatchSchema)
  if (!parsed.ok) return parsed.response

  const patch: Database["public"]["Tables"]["notebook_folders"]["Update"] = {}
  if (parsed.data.name !== undefined) patch.name = parsed.data.name
  if (parsed.data.parentFolderId !== undefined)
    patch.parent_folder_id = parsed.data.parentFolderId
  if (parsed.data.sortOrder !== undefined)
    patch.sort_order = parsed.data.sortOrder
  if (parsed.data.restore) patch.deleted_at = null

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("notebook_folders")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.userId)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  return noStoreJson({ folder: mapFolderRow(data) })
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireWorkspaceApiAuth("ws:folders:delete", 40)
  if (!auth.ok) return auth.response

  const id = parseUuidParam((await context.params).id)
  if (!id) return noStoreJson({ error: appError("VALIDATION_ERROR") }, 400)

  const permanent = new URL(request.url).searchParams.get("permanent") === "true"
  const supabase = await createSupabaseServerClient()

  if (permanent) {
    const { data, error } = await supabase
      .from("notebook_folders")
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
    .from("notebook_folders")
    .update({ deleted_at: now })
    .eq("id", id)
    .eq("user_id", auth.userId)
    .is("deleted_at", null)
    .select("*")
    .maybeSingle()

  if (error) return postgresErrorResponse(error)
  if (!data) return noStoreJson({ error: appError("NOT_FOUND") }, 404)

  await supabase
    .from("notes")
    .update({ deleted_at: now })
    .eq("folder_id", id)
    .eq("user_id", auth.userId)
    .is("deleted_at", null)

  return noStoreJson({ folder: mapFolderRow(data), permanent: false })
}
